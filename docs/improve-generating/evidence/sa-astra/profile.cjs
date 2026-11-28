'use strict';

const H = require('.\\engine-loader.cjs');
const requests = {
  classic: { variantId: 'classic9', difficulty: 'nightmare', seed: 3781267577, trace: 'off' },
  jigsaw: { variantId: 'jigsaw9', difficulty: 'nightmare', seed: 3236444067, trace: 'off' },
  greater: { variantId: 'greaterThan', difficulty: 'nightmare', seed: 743661144, trace: 'off' },
  greaterSlow: { variantId: 'greaterThan', difficulty: 'nightmare', seed: 676550668, trace: 'off' },
  mega: { variantId: 'mega16', difficulty: 'nightmare', seed: 2403627244, trace: 'off' },
  sohei: { variantId: 'sohei', difficulty: 'nightmare', seed: 4010337793, trace: 'off' },
  killer: { variantId: 'killer', difficulty: 'hell2', seed: 2090100668, trace: 'off' },
  hell: { variantId: 'classic9', difficulty: 'hell1', seed: 3777041142, trace: 'off' }
};
const label = process.argv[2];
const direct = process.argv[3] === 'direct';
const config = requests[label];
if (!config) throw new Error('Use a named request: ' + Object.keys(requests).join(','));
const privateNames = {
  'tech-chain.js': ['constructGraph', 'searchAdjacency', 'scanGrouped', 'refutes'],
  'tech-als.js': ['enumerate', 'xzSearch', 'sdcGeometry', 'sdcSearch'],
  'tech-subset.js': ['leftoverChoice', 'leftoverConclusion']
};
function transform(file, text) {
  const names = privateNames[H.path.basename(file)];
  return names ? H.wrapPrivate(text, names) : text;
}
const native = H.load(null, null, direct);
H.allowLevel(native.SG, config.variantId, config.difficulty);
let started = performance.now();
const nativeResult = native.SG.pipeline.run(config, null, native.SG.budget.create({ ms: 120000 }));
const nativeMs = performance.now() - started;
const instrumented = H.load(transform, null, direct);
const SG = instrumented.SG;
H.allowLevel(SG, config.variantId, config.difficulty);
const finders = {};
const internals = {};
const calls = [];
let currentFinder = null;
let modelCount = 0;
let modelMs = 0;
const originalCreate = SG.model.create;
SG.model.create = function (spec) {
  const at = performance.now();
  try { return originalCreate(spec); }
  finally { modelMs += performance.now() - at; modelCount++; }
};
SG.__profilePrivate = function (name, fn, args) {
  const at = performance.now();
  try { return fn.apply(null, args); }
  finally {
    const elapsed = performance.now() - at;
    const key = currentFinder + '/' + name;
    const row = internals[key] || (internals[key] = { calls: 0, ms: 0 });
    row.calls++;
    row.ms += elapsed;
    if (name === 'refutes' && currentFinder === 'nishioDeep' && args[4] === 1 && args[5] === 0) {
      const duplicate = internals['nishioDeep/topLevelDepth1'] ||
        (internals['nishioDeep/topLevelDepth1'] = { calls: 0, ms: 0 });
      duplicate.calls++;
      duplicate.ms += elapsed;
    }
  }
};
const saved = [];
const savedModels = [];
const modelIds = new WeakMap();
const positions = {};
const captureIds = ['finnedSwordfish', 'finnedXWing', 'alsXz', 'lawOfLeftovers'];
const previous = {};
const pairs = { forcingChainLong: 'forcingChain', sueDeCoq: 'alsXz', nishioDeep: 'nishio' };
const sameState = {};
function snapshot(model, state) {
  return { model, state, candidates: Array.from(state.candidates), value: Array.from(state.value),
    unsolvedCount: state.unsolvedCount };
}
function same(s, model, state) {
  return s && s.model === model && s.state === state && s.unsolvedCount === state.unsolvedCount &&
    s.candidates.every((v, i) => v === state.candidates[i] && s.value[i] === state.value[i]);
}
function save(id, model, state, finding) {
  const key = id;
  const counts = positions[key] || (positions[key] = { none: 0, found: 0 });
  const category = finding ? 'found' : 'none';
  if (counts[category] >= (finding ? 4 : 8)) return;
  counts[category]++;
  let modelId = modelIds.get(model);
  if (modelId === undefined) {
    modelId = savedModels.length;
    modelIds.set(model, modelId);
    savedModels.push(H.plain(SG.pipeline.toWire({ model }).model));
  }
  saved.push({ id, modelId, candidates: Array.from(state.candidates), value: Array.from(state.value),
    unsolvedCount: state.unsolvedCount, finding: H.plain(finding || null) });
}
SG.techniques.list().forEach((def) => {
  const reference = def.find;
  SG.techniques.unregister(def.id);
  SG.techniques.register(Object.assign({}, def, {
    find(model, state, ctx) {
      const row = finders[def.id] || (finders[def.id] = { calls: 0, ms: 0, found: 0, cap: 0 });
      const older = pairs[def.id] ? previous[pairs[def.id]] : null;
      const unchanged = pairs[def.id] ? same(older, model, state) : false;
      if (Object.values(pairs).includes(def.id)) previous[def.id] = snapshot(model, state);
      const outer = currentFinder;
      currentFinder = def.id;
      let workRecord = null;
      const opts = Object.assign({}, ctx.options, { onPatternWork(record) {
        workRecord = H.plain(record);
        if (typeof ctx.options.onPatternWork === 'function') ctx.options.onPatternWork(record);
      } });
      const context = Object.assign({}, ctx, { options: opts });
      const at = performance.now();
      let found;
      try { found = reference(model, state, context); }
      finally {
        const elapsed = performance.now() - at;
        row.ms += elapsed;
        row.calls++;
        if (found) row.found++;
        if (workRecord && (workRecord.capHit || workRecord.grouped && workRecord.grouped.stop)) row.cap++;
        if (pairs[def.id]) {
          const paired = sameState[def.id] ||
            (sameState[def.id] = { calls: 0, unchanged: 0, unchangedMs: 0 });
          paired.calls++;
          if (unchanged) { paired.unchanged++; paired.unchangedMs += elapsed; }
        }
        if (def.id === 'forcingChain' || def.id === 'forcingChainLong') {
          calls.push({ id: def.id, unchanged: Boolean(unchanged), work: workRecord });
        }
        currentFinder = outer;
      }
      if (captureIds.includes(def.id)) save(def.id, model, state, found);
      return found;
    }
  }));
});
started = performance.now();
const result = SG.pipeline.run(config, null, SG.budget.create({ ms: 120000 }));
const profileMs = performance.now() - started;
const before = H.canonicalResult(native.SG, nativeResult);
const after = H.canonicalResult(SG, result);
const parity = JSON.stringify(before) === JSON.stringify(after);
Object.values(finders).forEach((r) => { r.sharePercent = 100 * r.ms / profileMs; });
const out = {
  identity: H.identity(), config, loader: direct ? 'runInThisContext' : 'isolated-vm',
  command: process.argv, nativeMs, profileMs, parity,
  nativeDigest: H.hash(JSON.stringify(before)), instrumentedDigest: H.hash(JSON.stringify(after)),
  attempts: result.attempts, exact: result.exact, score: result.rating.score,
  work: H.plain(result.work), timings: H.plain(result.timings),
  modelCount, modelMs, finders, internals, sameState,
  groupedCalls: calls,
  capture: { models: savedModels.length, states: saved.length, counts: positions },
  notes: [
    'Profile clocks include instrumentation; timings and shares are observations, not deterministic invariants.',
    'Private times are inclusive and nested. Do not sum overlapping functions.',
    'The native/instrumented digest includes model, rating, work, dig log, config and target; excludes timings.'
  ]
};
const suffix = label + (direct ? '-direct' : '');
H.write('profile-' + suffix + '.json', out);
H.write('states-' + suffix + '.json', { config, models: savedModels, states: saved });
console.log(JSON.stringify({
  config, nativeMs, profileMs, parity, attempts: result.attempts, exact: result.exact,
  modelCount, modelMs, states: saved.length,
  top: Object.entries(finders).sort((a, b) => b[1].ms - a[1].ms).slice(0, 4)
}));
if (!parity) process.exitCode = 1;
