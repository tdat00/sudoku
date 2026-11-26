'use strict';

const H = require('.\\engine-loader.cjs');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const opus = H.path.join(H.ROOT, 'docs', 'improve-generating', 'evidence', 'sa-opus');
const log = (name) => H.path.join(opus, 'logs', name);
const read = (file) => JSON.parse(H.fs.readFileSync(file, 'utf8'));

function stable(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(stable);
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
}
function compare(aName, bName, fields) {
  const a = read(log(aName));
  const b = read(log(bName));
  const key = (r) => r.key + ':' + r.seed;
  const keysA = a.map(key).sort();
  const keysB = b.map(key).sort();
  const bMap = new Map(b.map((r) => [key(r), r]));
  const equalKeys = JSON.stringify(keysA) === JSON.stringify(keysB);
  const chosen = (r) => fields ? Object.fromEntries(fields.map((f) => [f, r.same[f]])) : r.same;
  const differences = a.filter((r) => !bMap.has(key(r)) ||
    JSON.stringify(stable(chosen(r))) !== JSON.stringify(stable(chosen(bMap.get(key(r)))))).map(key);
  return { aName, bName, aRows: a.length, bRows: b.length, equalKeys,
    duplicateA: new Set(keysA).size !== keysA.length, duplicateB: new Set(keysB).size !== keysB.length,
    differences, fields: fields || 'all recorded same fields' };
}
const comparisons = [
  compare('ab-n1-A.json', 'ab-n1-B.json'),
  compare('ab-n1-A.json', 'ab-n123-B.json'),
  compare('ab-n1-A.json', 'ab-n1234-B.json'),
  compare('ab-n6-A.json', 'ab-n6-B.json'),
  compare('ab-n1-A.json', 'ab-b1-B.json',
    ['puzzle', 'rating', 'exact', 'attempts', 'work', 'warnings', 'target'])
];
assert(comparisons.every((c) => c.equalKeys && !c.duplicateA && !c.duplicateB && c.differences.length === 0));
const b1 = read(log('b1-profile.json'));
const frozen = read(H.path.join(H.ROOT, 'docs', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
  'qualification-v3.json'));
const priorCensus = read(log('fullgrid-census-jigsaw9-classic9-mega12-mega16-diagonalX-hyper-killer-' +
  'greaterThan-samurai-sohei-butterfly-flower-wordoku.json'));
const census = Object.values(priorCensus.variants).map((r) => {
  const requests = frozen.cells.filter((c) => c.variant === r.variant).flatMap((c) => c.requests);
  const expected = requests.length * r.attemptsPerSeed;
  assert.equal(r.grids, expected);
  return { variant: r.variant, sourceRequests: requests.length, expected, recordedGrids: r.grids,
    tailCount: r.tailCount, backtracksMax: r.backtracksMax, restartsMax: r.restartsMax };
});

const a = [
  { key: 'synthetic-a', seed: 1, wallMs: 1, same: { checks: 1, puzzle: 'a' } },
  { key: 'synthetic-b', seed: 2, wallMs: 1, same: { checks: 1, puzzle: 'b' } }
];
H.write('cross-comparator-A.json', a);
H.write('cross-comparator-missing.json', [a[0]]);
H.write('cross-comparator-different.json', [Object.assign({}, a[0], {
  same: { checks: 1, puzzle: 'different' }
}), a[1]]);
const comparator = ['missing', 'different'].map((test) => {
  const ran = cp.spawnSync(process.execPath, [
    H.path.join(opus, 'ab-compare.js'),
    H.path.join(H.OUT, 'cross-comparator-A.json'),
    H.path.join(H.OUT, 'cross-comparator-' + test + '.json')
  ], { encoding: 'utf8' });
  return { test, exit: ran.status, stdout: ran.stdout, stderr: ran.stderr };
});
assert(comparator.every((c) => c.exit === 0));

const historical = cp.execFileSync('git', ['show', '477cd53:docs/improve-generating/clarifications.md'],
  { encoding: 'utf8' }).replace(/\r\n/g, '\n').split('\n');
const q04Start = historical.findIndex((line) => line.startsWith('## IG-S-Q04:'));
const q05Start = historical.findIndex((line) => line.startsWith('## IG-S-Q05:'));
const original = H.path.join(H.ROOT, 'docs', 'improve-generating', 'sa-astra', 'round-1-analysis.md');
const originalSha256 = H.hash(H.fs.readFileSync(original));
assert.equal(originalSha256, '289068f204e97ee07d96cd595df7af66a0de970f12745f2baf98adb220bb5f49');
const data = {
  command: process.argv, fileOnly: true, originalAnalysisSha256: originalSha256,
  comparisons,
  b1: { requests: b1.length, inBandSolves: b1.reduce((n, r) => n + r.classes.ok.n, 0),
    wouldCutInBand: b1.reduce((n, r) => n + r.classes.ok.abortable, 0) },
  census, potentialGridForks: census.reduce((n, r) => n + r.recordedGrids, 0),
  sourceRequests: census.reduce((n, r) => n + r.sourceRequests, 0),
  highRateCells: frozen.cells.filter((c) =>
    c.summary.verdict !== 'offered' && c.summary.rate >= 0.9 && c.summary.p95 > c.budget)
    .map((c) => ({ key: c.variant + '/' + c.level, hits: c.summary.hits, n: c.summary.n,
      percent: 100 * c.summary.rate })),
  comparator,
  q04: { commit: '477cd53', path: 'docs\\improve-generating\\clarifications.md',
    firstLine: q04Start + 1, lastLine: q05Start, text: historical.slice(q04Start, q05Start).join('\n') },
  notes: [
    'No generator, quick/heavy test, qualification or timing benchmark runs in this file-only reconciliation.',
    'Synthetic comparator inputs are self-test data, not measurements or production puzzle evidence.',
    'Recorded A/B cohorts are complete and equal for their selected fields; the comparator shortcomings',
    'do not retroactively imply a missing item in these specific recorded cohorts.'
  ]
};
H.write('cross-records.json', data);
console.log(JSON.stringify({
  comparisons, b1: data.b1, potentialGridForks: data.potentialGridForks,
  sourceRequests: data.sourceRequests, comparator, q04Lines: [q04Start + 1, q05Start],
  originalAnalysisUnchanged: true
}, null, 2));
