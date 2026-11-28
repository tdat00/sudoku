'use strict';

const H = require('.\\engine-loader.cjs');
const assert = require('node:assert/strict');
const SG = H.load(function (file, text) {
  if (H.path.basename(file) !== 'full-grid.js') return text;
  text = H.replaceOnce(text, '    for (let attempt = 0; ; attempt++) {\n',
    `    for (let attempt = 0; ; attempt++) {
      if (stats.backtracks >= 2500000) throw fail('fullGrid.unknown', { work: stats.backtracks });
`);
  return H.replaceOnce(text, '        maxBacktracks: unlimited ? Infinity : threshold',
    `        maxBacktracks: Math.min(unlimited ? threshold * SG.__crossLuby(attempt - maxRestarts + 1)
          : threshold, 2500000 - stats.backtracks - 1)`);
}, null, true).SG;
SG.__crossLuby = function luby(i) {
  let k = 1;
  while (Math.pow(2, k) - 1 < i) k++;
  return i === Math.pow(2, k) - 1 ? Math.pow(2, k - 1) : luby(i - Math.pow(2, k - 1) + 1);
};
const archivedPath = H.path.join(H.ROOT, 'docs', 'difficulty-v3', 'evidence', 'MS18e', 'profile',
  's-av11', 'record-1.json');
const archived = JSON.parse(H.fs.readFileSync(archivedPath, 'utf8'));
H.allowLevel(SG, 'jigsaw9', 'expert');
const started = performance.now();
const result = SG.pipeline.run(archived.request, null, SG.budget.create({ ms: 120000 }));
const ms = performance.now() - started;
const digest = H.hash(Array.from(result.givens).join(',') + '|' + Array.from(result.solution).join(','));
const data = {
  identity: H.identity(), command: process.argv,
  archivedPath: H.path.relative(H.ROOT, archivedPath), archivedSha256: H.hash(H.fs.readFileSync(archivedPath)),
  digestDefinition: 'generator\\tests\\artifacts\\difficulty-v3\\MS18e\\profile-s-av11.cjs:92',
  archivedOutcome: archived.result.outcome, ms, digest,
  archivedPuzzleEqual: digest === archived.result.outcome.puzzleDigest,
  wire: H.canonicalResult(SG, result),
  note: 'Additional archive-identity question only; not a retry of the native 342-second request or a speed gate.'
};
H.write('cross-tail-archive.json', data);
console.log(JSON.stringify({
  ms, digest, archivedPuzzleEqual: data.archivedPuzzleEqual, exact: result.exact,
  attempts: result.attempts, score: result.rating.score
}, null, 2));
assert(data.archivedPuzzleEqual);
