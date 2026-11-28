'use strict';
// SA-Opus cross-review: for the 20 regression seeds (perf-helper SEEDS), which jigsaw9 generation grids
// grid#1..grid#8 change under the 200-based schedules (Neon's B2, SA-Astra's control) and under S7-tail.
// The pinned jigsaw9 combinations are normal and master; a request uses grids 1..attempts, so a changed
// grid#1 changes that seed's request for both levels. Usage: node fullgrid-regression-seeds.js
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
  tailLuby: function (a, t, m) { return a < m ? t : t * luby(a - m + 1); },
  const200: function () { return 200; },
  luby200: function (a) { return 200 * luby(a + 1); }
};
const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946];
const def = SG.variants.get('jigsaw9');
const out = { seeds: SEEDS.length, grid1Changed: {}, anyGridChanged: {}, seedsWithChangedGrid1: {} };
SG.__fgLimit = null;
const models = SEEDS.map((seed) => {
  const rng = SG.rng.create(seed);
  return { seed, rng, model: def.build({}, rng.fork('model')) };
});
const ref = new Map();
for (const m of models) {
  for (let a = 1; a <= 8; a++) {
    ref.set(m.seed + '#' + a, SG.fullGrid.generate(m.model, m.rng.fork('grid#' + a), null, { stepEvents: false }).join(''));
  }
}
for (const name of Object.keys(SCHEDULES)) {
  SG.__fgLimit = SCHEDULES[name];
  let g1 = 0;
  let any = 0;
  const changedSeeds = [];
  for (const m of models) {
    for (let a = 1; a <= 8; a++) {
      const grid = SG.fullGrid.generate(m.model, m.rng.fork('grid#' + a), null, { stepEvents: false }).join('');
      if (grid !== ref.get(m.seed + '#' + a)) {
        any++;
        if (a === 1) {
          g1++;
          changedSeeds.push(m.seed);
        }
      }
    }
  }
  out.grid1Changed[name] = g1;
  out.anyGridChanged[name] = any;
  out.seedsWithChangedGrid1[name] = changedSeeds;
  console.log(name + ': grid#1 changed for ' + g1 + ' of 20 seeds ' + JSON.stringify(changedSeeds) +
    '; any of 160 grids changed: ' + any);
}
fs.writeFileSync(path.join(__dirname, 'logs', 'fullgrid-regression-seeds.json'),
  JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote logs/fullgrid-regression-seeds.json');
