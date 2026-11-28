// SA-Opus scratch check (Q-IG5-11, 2026-11-28): reads T21's candidate records and lists every candidate whose
// canonical solve used the deep step (`nishioDeep`, the Hell 1 tier's technique, 2,600 points), with its band and
// score, and for the single-step ones the other work against `xMax` (the room for other work below 3,599.5).
// File-only. Run from Q:\git\sudoku: node docs/improve-generating/evidence/sa-opus/t21-hell1/deep-steps.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const dir = path.join('generator', 'tests', 'artifacts', 'improve-generating-v5', 'evidence', 'T21');
const variantOf = {};
const deep = [];
for (let k = 1; k <= 5; k++) {
  const records = fs.readFileSync(path.join(dir, 'diag-' + k + '.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean)
    .map((line) => JSON.parse(line));
  records.filter((r) => r.kind === 'request').forEach((r) => { variantOf[r.request] = r.variant; });
  records.filter((r) => r.kind === 'candidate' && r.nishioDeep >= 1).forEach((r) => deep.push(r));
}
const bands = {};
deep.forEach((r) => { bands[r.band] = (bands[r.band] || 0) + 1; });
const variants = {};
deep.forEach((r) => { variants[variantOf[r.request]] = (variants[variantOf[r.request]] || 0) + 1; });
const scores = deep.map((r) => r.score);
console.log('candidates with nishioDeep >= 1: ' + deep.length + '; bands ' + JSON.stringify(bands) +
  '; variants ' + JSON.stringify(variants) + '; scores ' + Math.min(...scores) + ' to ' + Math.max(...scores));
const single = deep.filter((r) => r.nishioDeep === 1);
const other = single.map((r) => r.otherWeight);
const room = single.map((r) => r.xMax);
console.log('nishioDeep = 1: ' + single.length + '; fits ' + single.filter((r) => r.fits).length + '; otherWeight ' +
  Math.min(...other) + ' to ' + Math.max(...other) + '; xMax ' + Math.min(...room).toFixed(1) + ' to ' +
  Math.max(...room).toFixed(1) + '; ratio ' + (Math.min(...other) / Math.max(...room)).toFixed(1) + ' to ' +
  (Math.max(...other) / Math.min(...room)).toFixed(1));
single.forEach((r) => console.log('  request ' + r.request + ' (' + variantOf[r.request] + '): score ' + r.score +
  ', nishio ' + r.nishio + ', otherWeight ' + r.otherWeight + ', xMax ' + r.xMax.toFixed(1)));
