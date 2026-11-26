'use strict';

const H = require('.\\engine-loader.cjs');
const K = require('.\\kernel-transforms.cjs');
const configs = {
  sohei: { variantId: 'sohei', difficulty: 'nightmare', seed: 4010337793, trace: 'off' },
  jigsaw: { variantId: 'jigsaw9', difficulty: 'nightmare', seed: 3236444067, trace: 'off' },
  greaterSlow: { variantId: 'greaterThan', difficulty: 'nightmare', seed: 676550668, trace: 'off' }
};
const label = process.argv[2];
const config = configs[label];
if (!config) throw new Error('Choose sohei, jigsaw or greaterSlow');
const patches = ['fish', 'leftovers', 'als'].map((name) => K.transform(name, false));
const combined = (file, text) => patches.reduce((value, patch) => patch(file, value), text);

function run(transform) {
  const SG = H.load(transform, null, true).SG;
  H.allowLevel(SG, config.variantId, config.difficulty);
  let current = 0;
  SG.techniques.list().forEach((def, index) => {
    SG.techniques.unregister(def.id);
    SG.techniques.register(Object.assign({}, def, {
      find(model, state, ctx) {
        const outer = current;
        current = index + 1;
        try { return def.find(model, state, ctx); }
        finally { current = outer; }
      }
    }));
  });
  let checks = 0;
  let checkHash = 0x811c9dc5;
  const budget = SG.budget.create({ ms: 120000 });
  const referenceCheck = budget.check;
  budget.check = function () {
    checks++;
    checkHash = Math.imul((checkHash ^ current) >>> 0, 16777619) >>> 0;
    referenceCheck();
  };
  const cpu = process.cpuUsage();
  const start = performance.now();
  const result = SG.pipeline.run(config, null, budget);
  const ms = performance.now() - start;
  const used = process.cpuUsage(cpu);
  const wire = H.canonicalResult(SG, result);
  return {
    ms, cpuMs: (used.user + used.system) / 1000, checks, checkHash: checkHash.toString(16),
    digest: H.hash(JSON.stringify(wire)), exact: result.exact, attempts: result.attempts,
    timings: H.plain(result.timings), work: H.plain(result.work), wire
  };
}
const baseline = run(null);
const candidate = run(combined);
const parity = JSON.stringify(baseline.wire) === JSON.stringify(candidate.wire) &&
  baseline.checks === candidate.checks && baseline.checkHash === candidate.checkHash;
const out = {
  identity: H.identity(), command: process.argv, config, parity, baseline, candidate,
  wallRatio: baseline.ms / candidate.ms, cpuRatio: baseline.cpuMs / candidate.cpuMs,
  notes: [
    'N1 + charge-replaying N2 geometry + conservative N3 peer/mask independent prototypes, in memory only.',
    'Canonical wire excludes timings; includes model, rating, work, dig log, config and target.',
    'Parent check transcript is a finder-tag rolling hash, not a proof of every nested check site.',
    'One cold pair, reference first; not a confidence interval, kernel gate or qualification result.'
  ]
};
H.write('request-pair-' + label + '.json', out);
console.log(JSON.stringify({
  config, parity, baselineMs: baseline.ms, candidateMs: candidate.ms, wallRatio: out.wallRatio,
  cpuRatio: out.cpuRatio, baselineChecks: baseline.checks, candidateChecks: candidate.checks,
  checkHash: [baseline.checkHash, candidate.checkHash]
}));
if (!parity) process.exitCode = 1;
