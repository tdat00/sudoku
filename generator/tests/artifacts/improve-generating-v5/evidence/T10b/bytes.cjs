'use strict';

// T10b byte measurement: the size of the stored history entry (without its id) of five replay fixtures and of
// two generated results; `x100` is 100 of the largest, to compare with the 2 MB stop of plan 4.5.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const HARNESS = path.join(REPO, 'generator', 'tests', 'artifacts', 'improve-generating-v5');
const load = require(path.join(HARNESS, 'lib', 'load.cjs'));

const SG = load.loadEngine({ source: 'tree' }).SG;
[
  'generator/js/ui/cache.js',
  'generator/js/ui/history.js',
  'generator/tests/fixtures/replay-wire.js'
].forEach((file) => {
  const full = path.join(REPO, file);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
});

function entryBytes(result) {
  const entry = SG.history.entryOf(result);
  if (entry === null || entry.kind !== 'stored') throw new Error('not a stored entry');
  const body = Object.assign({}, entry);
  delete body.id;
  return Buffer.byteLength(JSON.stringify(body));
}

const rows = [];
['G09', 'G10', 'G11', 'G12', 'G13'].forEach((name) => {
  const result = SG.replay.fromPlainWire(SG.fixtures.replayWire[name]);
  result.generatorVersion = 1;
  result.timed = false;
  result.config = Object.assign({}, result.config, { generatorVersion: 1 });
  rows.push([name, entryBytes(result)]);
});
[['classic9', 'veryEasy'], ['mega16', 'veryEasy']].forEach((pair) => {
  const request = { variantId: pair[0], difficulty: pair[1], seed: 1, trace: 'off' };
  rows.push([pair[0] + '/' + pair[1], entryBytes(SG.pipeline.run(request, null))]);
});

const max = Math.max.apply(null, rows.map((row) => row[1]));
const lines = rows.map((row) => row[0] + ' ' + row[1]);
lines.push('max ' + max + ' x100 ' + max * 100);
console.log(lines.join('\n'));
fs.writeFileSync(path.join(__dirname, 'bytes.txt'), lines.join('\r\n') + '\r\n');
