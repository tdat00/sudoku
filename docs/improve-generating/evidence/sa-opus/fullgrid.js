'use strict';
// SA-Opus experiment: the full-grid tail (S7 / Neon's B2). In-memory schedule variants of full-grid.js:
//   ref       the source: threshold (variant's, else 50 * cells) for restarts 0..49, then unlimited
//   luby200   Neon's proposal: 200 * luby(k) from the first restart (changes every grid that restarts)
//   tailLuby  the source up to restart 49, then threshold * luby(k - 49) instead of unlimited (changes only
//             the grids that reach restart 50)
// Modes: node fullgrid.js sav11 <capMs>      jigsaw9 seed 1111 (S-AV11), attempts 1..8, each schedule
//        node fullgrid.js census <capMs>     every jigsaw9 MS18c request seed (all levels), attempts 1..8,
//                                            reference schedule: restarts, backtracks, ms; tail cases listed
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
  luby200: function (attempt) { return 200 * luby(attempt + 1); },
  tailLuby: function (attempt, threshold, maxRestarts) {
    return attempt < maxRestarts ? threshold : threshold * luby(attempt - maxRestarts + 1);
  }
};

function modelOf(seed, variant) {
  const rng = SG.rng.create(seed);
  return { model: SG.variants.get(variant || 'jigsaw9').build({}, rng.fork('model')), rng: rng };
}

function grid(model, rng, attempt, capMs) {
  const stats = {};
  const budget = SG.budget.create({ ms: capMs, now: () => performance.now() });
  const t0 = performance.now();
  let capped = false;
  let solution = null;
  try {
    solution = SG.fullGrid.generate(model, rng.fork('grid#' + attempt), budget, { stepEvents: false, stats: stats });
  } catch (err) {
    if (err && err.code === 'budget.exceeded') capped = true;
    else throw err;
  }
  return { attempt, ms: +(performance.now() - t0).toFixed(1), capped, restarts: stats.restarts,
    searches: stats.attempts, backtracks: stats.backtracks, grid: solution ? solution.join('').slice(0, 18) : null };
}

const mode = process.argv[2];
const capMs = Number(process.argv[3] || 5000);
const out = { mode, capMs, rows: [] };
if (mode === 'sav11') {
  const { model, rng } = modelOf(1111);
  for (const name of Object.keys(SCHEDULES)) {
    SG.__fgLimit = SCHEDULES[name];
    let total = 0;
    for (let a = 1; a <= 8; a++) {
      const r = grid(model, rng, a, name === 'ref' && a === 4 ? capMs : 20000);
      r.schedule = name;
      total += r.ms;
      out.rows.push(r);
      console.log(JSON.stringify(r));
    }
    console.log(name + ' total ' + total.toFixed(1) + ' ms');
  }
} else if (mode === 'census') {
  SG.__fgLimit = null;
  const variants = (process.argv[4] || 'jigsaw9').split(',');
  const j = require(path.resolve(__dirname, '..', '..', '..', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
    'qualification-v3.json'));
  out.variants = {};
  const t0 = performance.now();
  for (const variant of variants) {
    const seeds = [];
    j.cells.filter((c) => c.variant === variant).forEach((c) => c.requests.forEach((r) => seeds.push(r.seed)));
    const attempts = SG.digger.defaultMaxAttempts(SG.variants.cellCountOf(SG.variants.get(variant)));
    const restarts = [];
    const backtracks = [];
    const tail = [];
    let grids = 0;
    let totalMs = 0;
    let maxMs = 0;
    for (const seed of seeds) {
      const { model, rng } = modelOf(seed, variant);
      for (let a = 1; a <= attempts; a++) {
        const r = grid(model, rng, a, capMs);
        grids++;
        totalMs += r.ms;
        maxMs = Math.max(maxMs, r.ms);
        restarts.push(r.capped ? Infinity : r.restarts);
        backtracks.push(r.capped ? Infinity : r.backtracks);
        if (r.capped || r.restarts >= 50) tail.push(Object.assign({ seed }, r));
      }
      if (performance.now() - t0 > 450000) break;
    }
    const q = (arr, p) => {
      const s = arr.slice().sort((x, y) => x - y);
      return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)];
    };
    const summary = { variant, seeds: seeds.length, attemptsPerSeed: attempts, grids, totalMs: +totalMs.toFixed(0),
      maxMs: +maxMs.toFixed(1), restartsP50: q(restarts, 0.5), restartsP99: q(restarts, 0.99),
      restartsMax: q(restarts, 1), backtracksP99: q(backtracks, 0.99), backtracksMax: q(backtracks, 1),
      tailCount: tail.length, tail: tail };
    out.variants[variant] = summary;
    console.log(JSON.stringify(summary));
  }
}
const file = path.join(__dirname, 'logs', 'fullgrid-' + mode + (mode === 'census' ? '-' +
  (process.argv[4] || 'jigsaw9').replace(/,/g, '-') : '') + '.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote ' + path.relative(__dirname, file));
