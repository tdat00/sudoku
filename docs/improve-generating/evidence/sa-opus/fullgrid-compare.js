'use strict';
// SA-Opus cross-review experiment: how many jigsaw9 generation grids (and layouts) each full-grid restart
// schedule changes, on every jigsaw9 MS18c request seed (310 seeds x 8 attempts), and their total time.
//   ref          the source (threshold 4050 for restarts 0..49, then unlimited)
//   tailLuby     the source up to restart 49, then threshold x luby(k) (S7-tail)
//   lubyDefault  threshold x luby(k) from the first restart (Luby with the existing base)
//   const200     200 for every restart of generation grids (SA-Astra's control; layout checks untouched)
//   luby200      200 x luby(k) for generation grids (Neon's B2; layout checks untouched)
// Layouts are built once with the reference schedule and once with tailLuby applied to every caller (the
// layout check of jigsaw.js included), to show whether S7-tail changes any layout.
// Usage: node fullgrid-compare.js [maxSeeds]
const fs = require('fs');
const path = require('path');
const { load } = require('./lib/engine.js');

const patches = {
  'js/engine/full-grid.js': [
    ['        maxBacktracks: unlimited ? Infinity : threshold\n',
      '        maxBacktracks: SG.__fgLimit ? SG.__fgLimit(attempt, threshold, maxRestarts) : ' +
      '(unlimited ? Infinity : threshold)\n']
  ]
};
const { SG } = load({ global: true, patches });

function luby(i) {
  let k = 1;
  while ((1 << k) - 1 < i) k++;
  if (i === (1 << k) - 1) return 1 << (k - 1);
  return luby(i - (1 << (k - 1)) + 1);
}
const SCHEDULES = {
  ref: null,
  tailLuby: function (a, t, m) { return a < m ? t : t * luby(a - m + 1); },
  lubyDefault: function (a, t) { return t * luby(a + 1); },
  const200: function () { return 200; },
  luby200: function (a) { return 200 * luby(a + 1); }
};

const j = require(path.resolve(__dirname, '..', '..', '..', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
  'qualification-v3.json'));
const seeds = [];
j.cells.filter((c) => c.variant === 'jigsaw9').forEach((c) => c.requests.forEach((r) => seeds.push(r.seed)));
const maxSeeds = Number(process.argv[2] || seeds.length);
const used = seeds.slice(0, maxSeeds);

const def = SG.variants.get('jigsaw9');
let layoutDiff = 0;
const models = [];
SG.__fgLimit = null;
for (const seed of used) {
  const rng = SG.rng.create(seed);
  models.push({ seed: seed, rng: rng, model: def.build({}, rng.fork('model')) });
}
SG.__fgLimit = SCHEDULES.tailLuby;
for (const m of models) {
  const other = def.build({}, SG.rng.create(m.seed).fork('model'));
  if (Array.prototype.join.call(other.layout.cellRegion, '') !== Array.prototype.join.call(m.model.layout.cellRegion, '')) {
    layoutDiff++;
  }
}

const out = { seeds: used.length, gridsPerSchedule: used.length * 8, layoutDiffUnderTailLuby: layoutDiff, schedules: {} };
const reference = new Map();
for (const name of Object.keys(SCHEDULES)) {
  SG.__fgLimit = SCHEDULES[name];
  let changed = 0;
  let ms = 0;
  let maxMs = 0;
  const t0 = performance.now();
  for (const m of models) {
    for (let a = 1; a <= 8; a++) {
      const s = performance.now();
      const grid = SG.fullGrid.generate(m.model, m.rng.fork('grid#' + a), null, { stepEvents: false }).join('');
      const d = performance.now() - s;
      ms += d;
      if (d > maxMs) maxMs = d;
      const key = m.seed + '#' + a;
      if (name === 'ref') reference.set(key, grid);
      else if (reference.get(key) !== grid) changed++;
    }
  }
  out.schedules[name] = { changedGrids: changed, changedShare: +(100 * changed / (used.length * 8)).toFixed(1),
    totalMs: +ms.toFixed(0), maxGridMs: +maxMs.toFixed(1), wallMs: +(performance.now() - t0).toFixed(0) };
  console.log(name + ' ' + JSON.stringify(out.schedules[name]));
}
console.log('layouts changed by tailLuby applied to every caller: ' + layoutDiff + ' of ' + used.length);
const file = path.join(__dirname, 'logs', 'fullgrid-compare-jigsaw9.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote logs/fullgrid-compare-jigsaw9.json');
