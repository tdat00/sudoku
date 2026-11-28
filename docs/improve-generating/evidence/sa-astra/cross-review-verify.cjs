'use strict';

const H = require('.\\engine-loader.cjs');
const assert = require('node:assert/strict');
const read = (name) => JSON.parse(H.fs.readFileSync(H.path.join(H.OUT, name), 'utf8'));
const analysis = H.path.join(H.ROOT, 'docs', 'improve-generating', 'sa-astra', 'round-1-analysis.md');
const review = H.path.join(H.ROOT, 'docs', 'improve-generating', 'sa-astra', 'round-1-cross-review.md');
const analysisHash = H.hash(H.fs.readFileSync(analysis));
assert.equal(analysisHash, '289068f204e97ee07d96cd595df7af66a0de970f12745f2baf98adb220bb5f49');
const probe = read('cross-contracts-pinned.json');
const third = probe.n4.compared.find((row) => row.failAt === 3);
assert.equal(third.candidate.cachedBefore.complete, true);
assert.equal(third.reference.probe.records[0].grouped.construction, 256);
assert.equal(third.candidate.probe.records[0].grouped.construction, 0);
assert.deepEqual(probe.n3.baseline.keys, ['cells', 'digits', 'occurrences']);
assert.deepEqual(probe.n3.candidate.keys, ['cells', 'digits', 'occurrences', 'mask']);
assert.equal(probe.b1.baseline.error.code, 'budget.exceeded');
assert.equal(probe.b1.candidate.error, null);
assert.equal(probe.b1.candidate.checks, 245620);
assert.equal(probe.patchInputSha256, H.hash(H.fs.readFileSync(H.path.join(H.OUT, 'cross-opus-patch-input.json'))));
const census = read('cross-census.json');
assert(census.complete && census.allEqual);
assert.equal(census.potentialGridForks, 21978);
assert.equal(census.modelPairs, 3969);
assert.equal(census.rows.length, 13);
assert(census.rows.every((row) => row.grids === row.seeds * row.attempts &&
  row.referenceHash === row.candidateHash && row.modelMatches === row.seeds));
const tail = read('cross-tail.json');
assert(tail.traceParity && tail.parity.every((row) => row.equal));
assert(tail.pipeline.exact && tail.pipeline.unique === 1 && tail.pipeline.canonicalReratingEqual);
assert(tail.pipeline.modelEqualToNativeLayout && tail.pipeline.ms < 120000);
const archive = read('cross-tail-archive.json');
assert(archive.archivedPuzzleEqual);
assert.equal(archive.digest, 'ce02aeaf5d2fdefa47df447f2b8f7057b5816607e9acf0140f8cb15c39550a2e');
const normal = read('cross-n6-normal.json');
assert(normal.parity && normal.baseline.models === 57667 && normal.candidate.models === 1);
const originalRestarts = read('restarts.json');
const unchangedEarlyLubyForks = [2, 3, 7, 8];
for (const attempt of unchangedEarlyLubyForks) {
  const before = originalRestarts.rows.find((row) => row.policy === 'reference' && row.attempt === attempt);
  const after = originalRestarts.rows.find((row) => row.policy === 'luby' &&
    row.attempt === attempt && !row.trace);
  assert(before.solutionDigest && before.solutionDigest === after.solutionDigest);
}
const records = read('cross-records.json');
assert(records.comparisons.every((row) => row.equalKeys && !row.duplicateA &&
  !row.duplicateB && row.differences.length === 0));
assert.equal(records.b1.inBandSolves, 10007);
assert.equal(records.b1.wouldCutInBand, 0);
assert(records.comparator.every((row) => row.exit === 0));
const names = H.fs.readdirSync(H.OUT).filter((name) =>
  name.startsWith('cross-') && name !== 'cross-review-verification.json').sort();
const receipts = [];
for (const name of names.filter((file) => file.endsWith('.txt'))) {
  const text = H.fs.readFileSync(H.path.join(H.OUT, name), 'utf8');
  for (const match of text.matchAll(/^(SA-Astra-cross-\S+) exit=(\d+) seconds=([\d.]+)/gm)) {
    receipts.push({ task: match[1], exit: Number(match[2]), seconds: Number(match[3]), file: name });
  }
}
assert.equal(receipts.length, 6);
assert(receipts.every((r) => r.exit === 0));
const seconds = Math.round(receipts.reduce((n, r) => n + r.seconds, 0) * 1000) / 1000;
assert.equal(seconds, 56.244);
const manifest = names.map((name) => H.path.join(H.OUT, name)).concat(review).map((file) => {
  const bytes = H.fs.readFileSync(file);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert(!(bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191), 'BOM: ' + file);
  assert(!/(?<!\r)\n/.test(text) && text.endsWith('\r\n'), 'Line endings: ' + file);
  assert(!/[ \t]+\r?$/m.test(text), 'Trailing whitespace: ' + file);
  if (file.endsWith('.json')) JSON.parse(text);
  return { file: H.path.relative(H.ROOT, file), bytes: bytes.length, sha256: H.hash(bytes) };
});
const data = {
  fileOnly: true, originalAnalysisUnchanged: true, originalAnalysisSha256: analysisHash,
  counterexamplesConfirmed: true, fullGridPairsEqual: 21978, modelsEqual: 3969,
  sav11ArchivedPuzzleEqual: true, n6NormalParity: true, unchangedEarlyLubyForks,
  receipts, lockedSeconds: seconds, manifest
};
H.write('cross-review-verification.json', data);
console.log(JSON.stringify({
  originalAnalysisUnchanged: true, counterexamplesConfirmed: true, fullGridPairsEqual: 21978,
  sav11ArchivedPuzzleEqual: true, filesValidated: manifest.length, lockedSeconds: seconds
}, null, 2));
