'use strict';

const H = require('.\\engine-loader.cjs');
const assert = require('node:assert/strict');
const patchInputPath = H.path.join(H.OUT, 'cross-opus-patch-input.json');
const patchInput = JSON.parse(H.fs.readFileSync(patchInputPath, 'utf8'));

function opusTransform(name) {
  const patches = patchInput.patches[name];
  if (!patches) throw new Error('Unpinned patch: ' + name);
  return function (file, text) {
    const key = H.path.relative(H.path.join(H.ROOT, 'generator'), H.path.join(H.ROOT, file))
      .split(H.path.sep).join('/');
    for (const [needle, replacement] of patches[key] || []) text = H.replaceOnce(text, needle, replacement);
    return text;
  };
}

function finderCall(SG, model, state, id, failAt, options) {
  let checks = 0;
  const records = [];
  const ctx = SG.techniques.createContext(model, {
    budget: {
      tick() {},
      check() {
        checks++;
        if (checks === failAt) throw new SG.errors.GenerationError('budget.exceeded', { ordinal: checks });
      }
    },
    onPatternWork(record) { records.push(H.plain(record)); }
  });
  let finding = null;
  let error = null;
  try {
    finding = options ? SG.chainSearch.groupedForcing(model, state, ctx, options)
      : SG.techniques.get(id).find(model, state, ctx);
  } catch (err) {
    error = { code: err.code, message: err.message };
  }
  return { checks, finding: H.plain(finding), error, records };
}

function n4Cases(transform) {
  const SG = H.load(transform, null, true).SG;
  const model = SG.variants.get('classic4').build({});
  const state = SG.model.initState(model);
  const rows = [];
  for (const failAt of [1, 2, 3, 4, Infinity]) {
    if (SG.__n4) SG.__n4.entry = null;
    const prime = finderCall(SG, model, state, 'forcingChain', Infinity);
    const cachedBefore = SG.__n4 ? H.plain({
      complete: SG.__n4.entry?.built.complete, capHit: SG.__n4.entry?.built.capHit,
      work: SG.__n4.entry?.built.work, checks: SG.__n4.entry?.built.checks
    }) : null;
    const probe = finderCall(SG, model, state, 'forcingChainLong', failAt);
    rows.push({ failAt: Number.isFinite(failAt) ? failAt : null, prime, cachedBefore, probe });
  }
  if (SG.__n4) SG.__n4.entry = null;
  const opts = { id: 'localCapProbe', minLength: 1, maxLength: 4, workLimit: 1, groupLimit: 4096,
    fallback: false };
  const prime = finderCall(SG, model, state, null, Infinity, opts);
  const hitsBefore = SG.__n4?.hits || 0;
  const probe = finderCall(SG, model, state, null, Infinity, opts);
  return { rows, cappedReplay: { prime, probe,
    cacheHitIncrease: (SG.__n4?.hits || 0) - hitsBefore,
    cachedComplete: SG.__n4?.entry?.built.complete,
    cachedCapHit: SG.__n4?.entry?.built.capHit } };
}

function alsShape(transform) {
  const SG = H.load(transform, null, true).SG;
  const model = SG.variants.get('classic4').build({});
  const state = SG.model.initState(model);
  state.candidates[0] = 3;
  const ctx = SG.techniques.createContext(model, {});
  const work = SG.alsPatterns.createWork();
  const result = SG.alsPatterns.enumerate(model, state, ctx, work, { cells: 1 });
  return { work: H.plain(work), result: H.plain(result), keys: Object.keys(result.records[0]) };
}

function budgetRequest(name, limit) {
  const SG = H.load(name === 'none' ? null : opusTransform(name), null, true).SG;
  const config = { variantId: 'classic9', difficulty: 'nightmare', seed: 3781267577, trace: 'off' };
  const budget = SG.budget.create({ nodes: limit, ms: 120000 });
  let wire = null;
  let error = null;
  const started = performance.now();
  try { wire = H.canonicalResult(SG, SG.pipeline.run(config, null, budget)); }
  catch (err) { error = { code: err.code, args: H.plain(err.i18nArgs || {}) }; }
  return { patch: name, config, limit, ms: performance.now() - started, error, checks: budget.nodes,
    exact: wire && wire.exact, digest: wire && H.hash(JSON.stringify(wire)) };
}

function contracts() {
  const baseline = n4Cases(null);
  const candidate = n4Cases(opusTransform('n4'));
  const compared = baseline.rows.map((row, i) => ({
    failAt: row.failAt, equal: JSON.stringify(row.probe) === JSON.stringify(candidate.rows[i].probe),
    reference: row, candidate: candidate.rows[i]
  }));
  const n3 = { baseline: alsShape(null), candidate: alsShape(opusTransform('n3')) };
  const limit = patchInput.baselineChecks - 1;
  const b1 = { baseline: budgetRequest('none', limit), candidate: budgetRequest('b1', limit) };
  const data = {
    identity: H.identity(), command: process.argv,
    patchInputSha256: H.hash(H.fs.readFileSync(patchInputPath)),
    n4: { compared, referenceCappedReplay: baseline.cappedReplay, candidateCappedReplay: candidate.cappedReplay },
    n3, b1,
    notes: [
      'Original Opus patches are loaded read-only and applied only in memory.',
      'N4 tests prime a real registered short finder and call the long finder on the same blank classic4 state.',
      'The parent failure is transient, at the exact named check ordinal. No production or quick test is edited.',
      'B1 is tested at one fixed caller node budget; it need not preserve E0, but its universal E1 claim is tested.'
    ]
  };
  H.write('cross-contracts-pinned.json', data);
  console.log(JSON.stringify({
    n4: compared.map((r) => ({ failAt: r.failAt, equal: r.equal,
      sourceArtifact: r.candidate.cachedBefore,
      reference: r.reference.probe.records[0], candidate: r.candidate.probe.records[0] })),
    n4CappedReplay: candidate.cappedReplay,
    n3Keys: [n3.baseline.keys, n3.candidate.keys],
    b1
  }, null, 2));
  assert(compared.some((r) => !r.equal));
  assert.deepEqual(n3.baseline.keys, ['cells', 'digits', 'occurrences']);
  assert.notDeepEqual(n3.baseline.keys, n3.candidate.keys);
  assert.equal(b1.baseline.error?.code, 'budget.exceeded');
  assert.equal(b1.candidate.error, null);
}

function luby(index) {
  let k = 1;
  while (Math.pow(2, k) - 1 < index) k++;
  return index === Math.pow(2, k) - 1 ? Math.pow(2, k - 1)
    : luby(index - Math.pow(2, k - 1) + 1);
}

function tailTransform(file, text) {
  if (H.path.basename(file) !== 'full-grid.js') return text;
  text = H.replaceOnce(text, '    for (let attempt = 0; ; attempt++) {\n',
    `    for (let attempt = 0; ; attempt++) {
      if (stats.backtracks >= 2500000) throw fail('fullGrid.unknown', { work: stats.backtracks });
`);
  text = H.replaceOnce(text, '        maxBacktracks: unlimited ? Infinity : threshold',
    `        maxBacktracks: Math.min(unlimited ? threshold * SG.__crossLuby(attempt - maxRestarts + 1)
          : threshold, 2500000 - stats.backtracks - 1)`);
  return text.replace(/limit: threshold/g, 'limit: searchOptions.maxBacktracks');
}

function fullGridRow(SG, model, attempt, trace) {
  let events = 0;
  const stats = {};
  const budget = SG.budget.create({ ms: 20000 });
  const em = trace ? SG.events.createEmitter('full', () => { events++; }) : undefined;
  const start = performance.now();
  const solution = SG.fullGrid.generate(model, SG.rng.create(1111).fork('grid#' + attempt), budget,
    { stats, stepEvents: false, emit: em });
  return { attempt, trace, ms: performance.now() - start, stats, checks: budget.nodes, events,
    valid: SG.model.isSolution(model, solution), digest: H.hash(JSON.stringify(Array.from(solution))) };
}

function tail() {
  const native = H.load(null, null, true).SG;
  const model = native.variants.get('jigsaw9').build({}, native.rng.create(1111).fork('model'));
  const before = [];
  for (const a of [1, 2, 3, 5, 6, 7, 8]) before.push(fullGridRow(native, model, a, false));
  const SG = H.load(tailTransform, null, true).SG;
  SG.__crossLuby = luby;
  const rows = [];
  for (let a = 1; a <= 8; a++) rows.push(fullGridRow(SG, model, a, false));
  const trace = fullGridRow(SG, model, 4, true);
  const parity = before.map((b) => {
    const a = rows.find((r) => r.attempt === b.attempt);
    return { attempt: b.attempt, equal: a.digest === b.digest &&
      a.checks === b.checks && JSON.stringify(a.stats) === JSON.stringify(b.stats) };
  });
  H.allowLevel(SG, 'jigsaw9', 'expert');
  const cfg = { variantId: 'jigsaw9', difficulty: 'expert', seed: 1111, trace: 'off' };
  const start = performance.now();
  const result = SG.pipeline.run(cfg, null, SG.budget.create({ ms: 120000 }));
  const pipelineMs = performance.now() - start;
  const unique = SG.dfs.countSolutions(result.model, result.givens, 2, SG.budget.create({ ms: 20000 }));
  const rerated = SG.difficulty.rate(result.model, result.givens);
  const pipeline = {
    cfg, ms: pipelineMs, exact: result.exact, attempts: result.attempts,
    score: result.rating.score, achieved: result.rating.level, warnings: result.warnings,
    timings: H.plain(result.timings), work: H.plain(result.work),
    modelEqualToNativeLayout: JSON.stringify(H.plain(SG.pipeline.toWire(result).model)) ===
      JSON.stringify(H.plain(native.pipeline.toWire({ model }).model)),
    unique, canonicalReratingEqual: JSON.stringify(H.plain(rerated)) === JSON.stringify(H.plain(result.rating)),
    digest: H.hash(JSON.stringify(H.canonicalResult(SG, result)))
  };
  const row4 = rows.find((r) => r.attempt === 4);
  const traceParity = trace.digest === row4.digest && trace.checks === row4.checks &&
    JSON.stringify(trace.stats) === JSON.stringify(row4.stats);
  H.write('cross-tail.json', {
    identity: H.identity(), command: process.argv, before, rows, trace, parity, traceParity, pipeline,
    totalBacktrackCap: 2500000,
    notes: [
      'Independent tail-only policy: first 50 internal attempts unchanged, then threshold times Luby.',
      'A 2.5 million failed-guess cap is exercised only as an unbound candidate here, not selected policy.',
      'Native exceptional grid 4 is not rerun; its 3-second and Opus 150-second censoring are retained.',
      'Full solution digests and complete pipeline outcome are tested, not just 18-character grid prefixes.'
    ]
  });
  console.log(JSON.stringify({ parity, row4, traceParity, pipeline }, null, 2));
  assert(parity.every((r) => r.equal));
  assert(traceParity);
  assert.equal(unique, 1);
  assert(pipeline.canonicalReratingEqual && pipeline.exact && pipelineMs < 120000);
}

function normalPair() {
  const cfg = { variantId: 'greaterThan', difficulty: 'normal', seed: 2999932227, trace: 'off' };
  function run(patch) {
    const SG = H.load(patch ? opusTransform(patch) : null, null, true).SG;
    H.allowLevel(SG, cfg.variantId, cfg.difficulty);
    let models = 0;
    const create = SG.model.create;
    SG.model.create = function (spec) { models++; return create(spec); };
    const budget = SG.budget.create({ ms: 120000 });
    const cpu = process.cpuUsage();
    const at = performance.now();
    const result = SG.pipeline.run(cfg, null, budget);
    const ms = performance.now() - at;
    const used = process.cpuUsage(cpu);
    return { ms, cpuMs: (used.user + used.system) / 1000, models, checks: budget.nodes,
      exact: result.exact, attempts: result.attempts, wire: H.canonicalResult(SG, result) };
  }
  const baseline = run(null);
  const candidate = run('n6');
  const parity = JSON.stringify(baseline.wire) === JSON.stringify(candidate.wire) &&
    baseline.checks === candidate.checks;
  const data = { identity: H.identity(), command: process.argv, cfg, baseline, candidate, parity,
    ratio: baseline.ms / candidate.ms,
    note: 'One fitting-seed pair, reference first; not a p95, gate or browser result.' };
  H.write('cross-n6-normal.json', data);
  console.log(JSON.stringify({ parity, ratio: data.ratio,
    referenceMs: baseline.ms, candidateMs: candidate.ms, models: [baseline.models, candidate.models],
    checks: [baseline.checks, candidate.checks] }, null, 2));
  assert(parity);
}

const mode = process.argv[2];
if (mode === 'contracts') contracts();
else if (mode === 'tail') tail();
else if (mode === 'n6') normalPair();
else throw new Error('Choose contracts, tail or n6');
