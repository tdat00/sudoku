#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check for T06 option (a) (Q-c9n-pub-1), file-only: the time references of the manual selections of
 * the three gained cells. (1) Calibration: for every per-level selection that T03 ran (MANUAL-T03, the seconds of
 * docs/classic9-normal-hit-rate/evidence/T03/runs.txt), the ratio of its seconds to count x the mean request time of
 * its cell in the T04 record; (2) for the three gained cells, the bootstrap distribution (100,000 draws, mulberry32
 * with a fixed seed) of the sum of count request times of the T04 record, against the bound ceil(1.5 x ref + 30) of
 * ref = C x count x mean, C the largest ratio of (1) among the selections whose estimate is at least 5 s.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/option-a/calibration.cjs
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const q = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/classic9-normal-hit-rate/evidence/T04/qualification.json'), 'utf8'));
const runs = fs.readFileSync(path.join(REPO, 'docs/classic9-normal-hit-rate/evidence/T03/runs.txt'), 'utf8').split(/\r?\n/);
const t03 = {};
runs.forEach((l) => {
  const m = /^C9N-T03-(\S+) exit=(\d+) seconds=([\d.]+)$/.exec(l.trim());
  if (m) t03[m[1]] = Number(m[3]);
});
const mean = (v, l) => {
  const c = q.cells.find((x) => x.variant === v && x.level === l);
  return c.requests.reduce((s, r) => s + r.ms, 0) / c.requests.length;
};
const rows = [];
function add(label, v, l, n) {
  if (!(label in t03)) throw new Error('no T03 line for ' + label);
  const est = n * mean(v, l) / 1000;
  rows.push({ label: label, cell: v + '/' + l, n: n, seconds: t03[label], est: est, ratio: t03[label] / est });
}
['veryEasy', 'easy', 'normal'].forEach((l) => add('killer-' + l, 'killer', l, 20));
['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare'].forEach((l) => add('jigsaw-' + l, 'jigsaw9', l, 20));
add('jigsaw-hell2', 'jigsaw9', 'hell2', 8);
['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'].forEach((l) => add('wordoku-' + l, 'wordoku', l, 20));
['diagonalX', 'hyper'].forEach((id) => {
  ['veryEasy', 'normal', 'hard', 'master', 'nightmare'].forEach((l) => add('extra-regions-' + id + '-' + l, id, l, 20));
  add('extra-regions-' + id + '-hell2', id, 'hell2', 8);
});
console.log('(1) MANUAL-T03 seconds against count x the T04 mean request time');
rows.forEach((r) => console.log('  C9N-T03-' + r.label.padEnd(34) + ' ' + r.cell.padEnd(20) + ' n ' + String(r.n).padStart(2) +
  '  seconds ' + r.seconds.toFixed(3).padStart(8) + '  estimate ' + r.est.toFixed(3).padStart(8) + '  ratio ' + r.ratio.toFixed(3)));
const big = rows.filter((r) => r.est >= 5);
const C = Math.max.apply(null, big.map((r) => r.ratio));
console.log('  selections with an estimate of at least 5 s: ' + big.length + '; ratios ' +
  Math.min.apply(null, big.map((r) => r.ratio)).toFixed(3) + ' to ' + C.toFixed(3) + '; C = ' + C.toFixed(3));
let s = 12345;
// mulberry32 (32-bit integer arithmetic through Math.imul: no precision loss)
const rnd = () => {
  s = (s + 0x6D2B79F5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
console.log('(2) the gained cells: bootstrap of the sum of n request times of the T04 record (100,000 draws)');
[['diagonalX', 'easy', 20], ['jigsaw9', 'expert', 20], ['wordoku', 'normal', 20], ['diagonalX', 'easy', 3],
  ['jigsaw9', 'expert', 3], ['wordoku', 'normal', 3]].forEach(([v, l, n]) => {
  const ms = q.cells.find((x) => x.variant === v && x.level === l).requests.map((r) => r.ms);
  const sums = [];
  for (let k = 0; k < 100000; k++) {
    let t = 0;
    for (let i = 0; i < n; i++) t += ms[Math.floor(rnd() * ms.length)];
    sums.push(t / 1000);
  }
  sums.sort((a, b) => a - b);
  const p999 = sums[Math.floor(0.999 * sums.length)];
  const ref = Math.round(C * n * mean(v, l)) / 1000;
  const bound = Math.ceil(1.5 * ref + 30);
  console.log('  ' + (v + '/' + l).padEnd(16) + ' n ' + String(n).padStart(2) + '  mean ' + mean(v, l).toFixed(1).padStart(7) +
    ' ms  sum: p99.9 ' + p999.toFixed(1).padStart(6) + ' s, max ' + sums[sums.length - 1].toFixed(1).padStart(6) +
    ' s  ref ' + ref.toFixed(3) + ' s  bound ' + bound + ' s  C x p99.9 ' + (C * p999).toFixed(1) + ' s  covered: ' +
    (bound >= C * p999));
});
