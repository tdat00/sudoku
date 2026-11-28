'use strict';

const H = require('.\\engine-loader.cjs');
const K = require('.\\kernel-transforms.cjs');
const kind = process.argv[2];
if (!['fish', 'als', 'leftovers'].includes(kind)) throw new Error('Choose fish, als or leftovers');
const ids = kind === 'fish' ? ['finnedSwordfish', 'finnedXWing']
  : kind === 'als' ? ['alsXz', 'sueDeCoq'] : ['lawOfLeftovers'];
const baseline = H.load(K.transform('reference', true), null, true).SG;
const candidate = H.load(K.transform(kind, true), null, true).SG;
const rows = [];
const stateFiles = H.fs.readdirSync(H.OUT).filter((name) => /^states-.*-direct\.json$/.test(name)).sort();
for (const name of stateFiles) {
  const captured = JSON.parse(H.fs.readFileSync(H.path.join(H.OUT, name)));
  const models = captured.models.map((wire) => baseline.model.create(wire));
  captured.states.forEach((s, index) => {
    if (ids.includes(s.id)) rows.push({ name, index, id: s.id, model: models[s.modelId], data: s });
  });
}
if (kind === 'fish') {
  for (const variant of ['classic4', 'classic6', 'classic9', 'mega12', 'mega16', 'samurai', 'sohei']) {
    const model = baseline.variants.get(variant).build({});
    const state = baseline.model.initState(model);
    for (const id of ids) rows.push({ name: 'blank-' + variant, index: 0, id, model, data: state,
      limited: true });
  }
}
function call(SG, row, limit, failAt, errorCode) {
  let checks = 0;
  const sites = [];
  const records = [];
  SG.__recordCheck = function (site, work) { sites.push({ site, work }); };
  const budget = {
    check() {
      checks++;
      if (checks === failAt) throw new SG.errors.GenerationError(errorCode || 'budget.exceeded', {});
    },
    tick() {}
  };
  const ctx = SG.techniques.createContext(row.model, {
    budget, onPatternWork(record) { records.push(H.plain(record)); }
  });
  const state = { candidates: Int32Array.from(row.data.candidates), value: Int32Array.from(row.data.value),
    unsolvedCount: row.data.unsolvedCount };
  const before = JSON.stringify(H.plain(state));
  let finding = null;
  let error = null;
  try {
    const opts = limit === undefined ? undefined : { workLimit: limit };
    if (kind === 'fish') finding = SG.fishSearch[row.id](row.model, state, ctx, opts);
    else if (kind === 'als') finding = SG.alsPatterns.findXz(row.model, state, ctx, opts);
    else finding = SG.leftoverPatterns.find(row.model, state, ctx, opts);
  } catch (err) {
    error = { code: err.code || null, message: err.code ? null : err.message };
  }
  return { finding: H.plain(finding), error, records, sites, checks,
    mutated: before !== JSON.stringify(H.plain(state)) };
}
const mismatches = [];
let cases = 0;
let positives = 0;
let caps = 0;
let failures = 0;
function compare(row, limit, failAt, errorCode) {
  const a = call(baseline, row, limit, failAt, errorCode);
  const b = call(candidate, row, limit, failAt, errorCode);
  cases++;
  if (a.finding) positives++;
  if (a.records.some((r) => r.capHit)) caps++;
  if (failAt <= a.checks) failures++;
  if (JSON.stringify(a) !== JSON.stringify(b) || a.mutated || b.mutated) {
    mismatches.push({ name: row.name, index: row.index, id: row.id, limit, failAt, errorCode, a, b });
  }
  return a;
}
for (const row of rows) {
  const full = compare(row, row.limited ? 513 : undefined, Infinity);
  const work = full.records[0] ? full.records[0].work : 0;
  const limits = Array.from(new Set([0, 1, 255, 256, 257, Math.max(0, work - 1), work, work + 1]));
  for (const limit of limits) compare(row, limit, Infinity);
  const stops = Array.from(new Set([1, 2, 3, full.checks])).filter((n) => n > 0 && n <= full.checks);
  for (const at of stops) {
    compare(row, row.limited ? 513 : undefined, at, 'budget.exceeded');
    compare(row, row.limited ? 513 : undefined, at, 'budget.cancelled');
  }
}
const perfA = H.load(K.transform('reference', false), null, true).SG;
const perfB = H.load(K.transform(kind, false), null, true).SG;
function kernelTime(SG, orderedRows) {
  let found = 0;
  const start = performance.now();
  for (const row of orderedRows) {
    const ctx = SG.techniques.createContext(row.model, {});
    const state = { candidates: Int32Array.from(row.data.candidates), value: Int32Array.from(row.data.value),
      unsolvedCount: row.data.unsolvedCount };
    if (SG.techniques.get(row.id).find(row.model, state, ctx)) found++;
  }
  return { ms: performance.now() - start, found };
}
const real = rows.filter((r) => !r.limited);
kernelTime(perfA, real);
kernelTime(perfB, real);
const times = [];
for (let repeat = 0; repeat < 3; repeat++) {
  const aFirst = repeat % 2 === 0;
  let a, b;
  if (aFirst) { a = kernelTime(perfA, real); b = kernelTime(perfB, real); }
  else { b = kernelTime(perfB, real); a = kernelTime(perfA, real); }
  times.push({ aFirst, a, b, ratio: a.ms / b.ms });
}
const result = {
  identity: H.identity(), command: process.argv, kind, sourceStates: stateFiles,
  rows: rows.length, realRows: real.length, cases, positives, cappedCases: caps, injectedFailures: failures,
  mismatches, times,
  notes: [
    'Finding, complete work record, check sites/order/count, thrown code, and state non-mutation compared.',
    'Set-based fin feasibility, charge-replaying Leftovers geometry, or conservative ALS peer/mask prototype.',
    'These are independent prototypes, not Neon artifacts; no production implementation or release gate.',
    'Warm microbenchmarks only. No inference of request p95 or browser speed.'
  ]
};
H.write('parity-' + kind + '.json', result);
console.log(JSON.stringify({ kind, rows: rows.length, cases, positives, caps, failures,
  mismatches: mismatches.length, times }, null, 2));
if (mismatches.length) process.exitCode = 1;
