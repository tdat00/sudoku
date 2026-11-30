#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check for T06 option (a) (Q-c9n-pub-1), file-only: a conditional empirical-resampling assessment of
 * the newly registered manual checks of the three gained cells, by resampling the 40 requests of each cell of the
 * T04 record (100,000 draws of 20, mulberry32 with a fixed seed). The manual corpora use other seeds (diagonalX easy 10100-10119,
 * jigsaw9 expert 1100-1119, wordoku normal 300-319), other options and a serial process; the qualification ran four
 * workers. CV6: the statistic of each suite (extra-regions and wordoku: the 19th of 20, nearest rank; jigsaw: the
 * 20th, `Math.floor(0.95 x 20)`) against the retained budget x 2 (the default time factor). Hit rate: Jigsaw and Wordoku
 * assert at least 18 of 20 exact (I5); extra-regions has no per-level rate (its aggregate over the offered levels is
 * above 0.85). The fractions are not calibrated failure probabilities for the fixed manual seeds, trace/options and
 * host conditions (review 2, second pass): they support investigating the risk; the actual tests decide.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/option-a/outcome-assessment.cjs
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const q = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/classic9-normal-hit-rate/evidence/T04/qualification.json'), 'utf8'));
let s = 20261130;
// mulberry32 (32-bit integer arithmetic through Math.imul: no precision loss)
const rnd = () => {
  s = (s + 0x6D2B79F5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const cases = [
  { v: 'diagonalX', l: 'easy', budget: 200, rank: 19, rate: false },
  { v: 'jigsaw9', l: 'expert', budget: 900, rank: 20, rate: true },
  { v: 'wordoku', l: 'normal', budget: 250, rank: 19, rate: true }
];
cases.forEach((c) => {
  const cell = q.cells.find((x) => x.variant === c.v && x.level === c.l);
  const ms = cell.requests.map((r) => r.ms);
  const hits = cell.requests.filter((r) => r.exact === true).length;
  const limit = 2 * c.budget;
  let over = 0;
  for (let k = 0; k < 100000; k++) {
    const draw = [];
    for (let i = 0; i < 20; i++) draw.push(ms[Math.floor(rnd() * ms.length)]);
    draw.sort((a, b) => a - b);
    if (!(draw[c.rank - 1] < limit)) over++;
  }
  const above = ms.filter((x) => !(x < limit)).length;
  let line = c.v + '/' + c.l + ': CV6 limit ' + limit + ' ms (budget ' + c.budget + ' x 2); ' + above + ' of 40 T04 requests at or above it; fraction of surrogate resamples whose ' +
    c.rank + 'th of 20 is at or above it: ' + (over / 100000).toFixed(3);
  if (c.rate) {
    const p = hits / 40;
    let ok = 0;
    for (let k = 18; k <= 20; k++) {
      let comb = 1;
      for (let j = 0; j < k; j++) comb = comb * (20 - j) / (j + 1);
      ok += comb * Math.pow(p, k) * Math.pow(1 - p, 20 - k);
    }
    line += '; I5: T04 exact ' + hits + ' of 40, binomial share of at least 18 of 20 at p = ' + p.toFixed(3) + ': ' + ok.toFixed(3);
  } else {
    line += '; no per-level rate (T04 exact ' + hits + ' of 40)';
  }
  console.log(line);
});
