'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const cp = require('child_process');
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const feature = path.join(repo, 'docs', 'classic9-normal-hit-rate');
const opus = path.join(feature, 'evidence', 'sa-opus');
function read(root, rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}
function fingerprint(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
const hashes = read(opus, path.join('hashes', 'netswap-a.json')).combos
  .concat(read(opus, path.join('hashes', 'netswap-killer-hard.json')).combos);
const qualified = read(repo, path.join('generator', 'tests', 'artifacts', 'improve-generating-v5',
  'evidence', 'T22b', 'qualification.json'));
const offered = new Set(qualified.cells.filter(c => c.summary.verdict === 'offered')
  .map(c => c.variant + '/' + c.level));
const changedOffered = hashes.filter(c => c.seeds.some(r => !r.same) && offered.has(c.key))
  .map(c => c.key).sort();
const gpKeys = changedOffered.concat('diagonalX/normal').sort();
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(repo, 'generator', 'tests', 'fixtures', 'perf-helper.js'), 'utf8'),
  context);
const targets = context.SG.fixtures.perfTools.PERF_TARGETS;
function p95(rows) {
  const times = rows.map(r => r.ms).sort((a, b) => a - b);
  return times[Math.ceil(times.length * 0.95) - 1];
}
const indicative = ['diagonalX-normal', 'classic9-normal', 'classic6-hard'].map(cell => {
  const before = read(opus, path.join('qualification', cell + '-baseline.json'));
  const after = read(opus, path.join('qualification', cell + '-netswap.json'));
  return { cell, n: before.rows.length, baselineP95Ms: p95(before.rows), candidateP95Ms: p95(after.rows) };
});
const wireBase = read(opus, path.join('wires', 'baseline.json'));
const wireNet = read(opus, path.join('wires', 'netswap.json'));
const ownWire = read(__dirname, 'cross-killer.json');
const ownPaths = ownWire.differences.map(d => ({ path: d.path, saved: d.before, fresh: d.after }));
const qOpus = read(opus, path.join('qualification', 'classic9-normal-netswap.json'));
const qAstra = read(__dirname, 'net-swap-qualification40.json');
const report = fs.readFileSync(path.join(feature, 'report.md'), 'utf8');
const plan = fs.readFileSync(path.join(feature, 'plan.md'), 'utf8');
const out = {
  meta: {
    fileOnly: true, command: ['node', path.relative(repo, __filename)],
    head: cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(),
    reportHash: fingerprint(path.join(feature, 'report.md')),
    planHash: fingerprint(path.join(feature, 'plan.md'))
  },
  gp: {
    changedOfferedKeys: changedOffered, selectedCount: gpKeys.length,
    cells: gpKeys.map(key => {
      const [variant, level] = key.split('/');
      return { key, targetMs: targets[variant][level] };
    }),
    indicativeSerial40: indicative,
    note: 'The six offered changed hash cells plus diagonalX Normal form a targeted subset, not all GP coverage'
  },
  wires: {
    budgetMs: wireNet.budgetMs,
    baseline: wireBase.wires.map(w => ({ id: w.id, differences: w.differences })),
    candidate: wireNet.wires.map(w => ({ id: w.id, differences: w.differences })),
    g09PathsMatchIndependentRun: JSON.stringify(wireNet.wires.find(w => w.id === 'G09').paths) ===
      JSON.stringify(ownPaths)
  },
  qualificationReferenceShape: {
    opusN: qOpus.rows.length, astraN: qAstra.rows.length,
    opusHasGivens: qOpus.rows.every(r => Object.hasOwn(r, 'givens')),
    opusHasWork: qOpus.rows.every(r => Object.hasOwn(r, 'work')),
    astraHasGivens: qAstra.rows.every(r => Object.hasOwn(r, 'givens')),
    astraHasWork: qAstra.rows.every(r => Object.hasOwn(r, 'work'))
  },
  testInventory: {
    manualSuites: fs.readdirSync(path.join(repo, 'generator', 'tests', 'manual'))
      .filter(n => n.endsWith('.test.js')).sort(),
    multigridQuickExists: fs.existsSync(path.join(repo, 'generator', 'tests', 'suites', 'multigrid.test.js')),
    multiGridManualExists: fs.existsSync(path.join(repo, 'generator', 'tests', 'manual', 'multi-grid.test.js'))
  },
  draftFlags: {
    reportPromisesBothQuickSets: report.includes('common checks in every option: both quick sets'),
    planMakesPlayerQuickConditional: plan.includes("The Generator quick set is green (the Player's if a shared file changes"),
    reportPermitsImplementationAfterOnlyScopeAnswer:
      report.includes('implementation of the engine change itself can start once Q-c9n-1 is answered'),
    planRequiresBothAnswersBeforeImplementation: plan.includes('Owner answers Q-c9n-1 and Q-c9n-2; plan final'),
    newDecisionRowsCiteBaseCommit: (plan.match(/\| SA-Opus, SA-Astra \| 2026-11-29 \| `78153fcb` \|/g) || []).length
  }
};
fs.writeFileSync(path.join(__dirname, 'draft-check.json'),
  JSON.stringify(out, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
console.log(JSON.stringify(out, null, 2));
