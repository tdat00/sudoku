'use strict';

const H = require('.\\engine-loader.cjs');
const native = H.load(null, null, true).SG;
const seed = 1111;
const model = native.variants.get('jigsaw9').build({}, native.rng.create(seed).fork('model'));
const modelWire = H.plain(native.pipeline.toWire({ model }).model);
const policyLimit = 200000;

function transform(policy) {
  return function (file, text) {
    if (H.path.basename(file) !== 'full-grid.js') return text;
    text = H.replaceOnce(text, '  function generate(model, rng, budget, options) {',
      `  function astraLuby(index) {
    let k = 1;
    while (Math.pow(2, k) - 1 < index) k++;
    return index === Math.pow(2, k) - 1 ? Math.pow(2, k - 1)
      : astraLuby(index - Math.pow(2, k - 1) + 1);
  }
  function generate(model, rng, budget, options) {`);
    text = H.replaceOnce(text, '      const unlimited = attempt >= maxRestarts;',
      `      if (stats.backtracks >= ${policyLimit}) {
        throw fail('astra.fullGridUnknown', { backtracks: stats.backtracks });
      }
      const astraLimit = Math.min(200 * ${policy === 'luby' ? 'astraLuby(attempt + 1)' : '1'},
        ${policyLimit} - stats.backtracks - 1);`);
    text = H.replaceOnce(text, 'maxBacktracks: unlimited ? Infinity : threshold',
      'maxBacktracks: astraLimit');
    return text.replace(/limit: threshold/g, 'limit: astraLimit');
  };
}

function run(SG, attempt, policy, trace) {
  const search = SG.dfs.searchFrom;
  const searchCalls = [];
  SG.dfs.searchFrom = function (m, state, options) {
    const row = { maxBacktracks: Number.isFinite(options.maxBacktracks) ? options.maxBacktracks : 'Infinity' };
    searchCalls.push(row);
    try {
      const result = search(m, state, options);
      row.backtracks = result.backtracks;
      row.aborted = result.aborted;
      row.found = result.found;
      return result;
    } catch (err) {
      row.error = err.code || err.message;
      throw err;
    }
  };
  let eventCount = 0;
  const emit = trace ? SG.events.createEmitter('full', function () { eventCount++; }) : undefined;
  const stats = {};
  const budget = SG.budget.create({ ms: policy === 'reference' ? 3000 : 10000 });
  let error = null;
  let result = null;
  const started = performance.now();
  try {
    result = SG.fullGrid.generate(model, SG.rng.create(seed).fork('grid#' + attempt), budget,
      { stats, stepEvents: false, emit });
  } catch (err) {
    error = { code: err.code, args: H.plain(err.i18nArgs || {}) };
  } finally {
    SG.dfs.searchFrom = search;
  }
  return {
    attempt, policy, trace: Boolean(trace), ms: performance.now() - started, error, stats,
    budgetChecks: budget.nodes,
    solutionValid: result === null ? null : SG.model.isSolution(model, result),
    solutionDigest: result === null ? null : H.hash(JSON.stringify(Array.from(result))),
    eventCount, searchCalls
  };
}
const rows = [];
for (let a = 1; a <= 8; a++) rows.push(run(native, a, 'reference', false));
const luby = H.load(transform('luby'), null, true).SG;
for (let a = 1; a <= 8; a++) rows.push(run(luby, a, 'luby', false));
const constant = H.load(transform('constant'), null, true).SG;
for (let a = 1; a <= 8; a++) rows.push(run(constant, a, 'constant200', false));
const traced = run(luby, 4, 'luby', true);
rows.push(traced);
const plain = rows.find((r) => r.policy === 'luby' && r.attempt === 4 && !r.trace);
const traceParity = plain.solutionDigest === traced.solutionDigest &&
  JSON.stringify(plain.stats) === JSON.stringify(traced.stats) && plain.budgetChecks === traced.budgetChecks;
const out = {
  identity: H.identity(), command: process.argv,
  seed, modelDigest: H.hash(JSON.stringify(modelWire)), model: modelWire,
  scope: 'Same frozen v1 layout, eight grid forks only; not a new whole-request or population qualification.',
  ceilings: { perReferenceGridMs: 3000, perPrototypeGridMs: 10000, prototypeTotalBacktracks: policyLimit },
  rows, traceParity,
  notes: [
    'Failed guesses are counted with the existing > maxBacktracks comparison, so an exhausted restart uses limit+1.',
    'The final total permits no additional failed guess beyond 200000.',
    'The native fourth grid is censored at 3 seconds, not measured at 335 seconds.',
    'Changing global fullGrid also changes Jigsaw layout solvability checks; this frozen-layout experiment excludes that.'
  ]
};
H.write('restarts.json', out);
console.log(JSON.stringify({
  traceParity,
  rows: rows.map(({ attempt, policy, trace, ms, error, stats, solutionValid }) =>
    ({ attempt, policy, trace, ms, error: error && error.code, stats, solutionValid }))
}, null, 2));
if (!traceParity || rows.some((r) => r.policy !== 'reference' && (r.error || !r.solutionValid))) {
  process.exitCode = 1;
}
