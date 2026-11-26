'use strict';
// SA-Opus experiment A: per-finder self time, stage timings and the shares that bound the audit items
// (N4 reuse, N7 guided-pool distribution, N8 local-search abort, B1 bounded-objective abort, N6 models),
// on one MS18c request. In-memory instrumentation only (source patches in a vm context); no repository file
// changes. Usage: node profile.js <variant/level> <seed> [<seed> ...]
const fs = require('fs');
const path = require('path');
const { load, puzzleText, sha, offerLevel } = require('./lib/engine.js');

const P = 'SG.__prof';
const patches = {
  'js/engine/digger.js': [
    ['      const report = SG.logicalSolver.solve(model, givens, options);\n      if (!report.solved) {\n' +
      '        oracle.reason = \'techniques\';',
    '      const __t0 = performance.now();\n      const report = SG.logicalSolver.solve(model, givens, options);\n' +
      '      ' + P + '.stageA.n++; ' + P + '.stageA.ms += performance.now() - __t0;\n' +
      '      if (!report.solved) {\n        oracle.reason = \'techniques\';'],
    ['      let report;\n      try {\n        report = SG.logicalSolver.solve(model, givens, options);\n' +
      '      } catch (err) {\n        if (!(err instanceof SG.errors.GenerationError) || err.code !== OBJECTIVE_GUARD_CODE) ' +
      'throw err;\n        return REFUSED_TECHNIQUES;\n      }\n      if (!report.solved) return REFUSED_TECHNIQUES;\n' +
      '      const score = SG.difficulty.classify(report, model).score;\n' +
      '      if (!(score < spec.max)) return REFUSED_TOO_HARD;\n',
    '      let report; const __t0 = performance.now(); const __B = ' + P + '.bounded;\n      try {\n' +
      '        report = SG.logicalSolver.solve(model, givens, options);\n      } catch (err) {\n' +
      '        if (!(err instanceof SG.errors.GenerationError) || err.code !== OBJECTIVE_GUARD_CODE) throw err;\n' +
      '        __B.guard.n++; __B.guard.ms += performance.now() - __t0;\n        return REFUSED_TECHNIQUES;\n      }\n' +
      '      if (!report.solved) { __B.stuck.n++; __B.stuck.ms += performance.now() - __t0; return REFUSED_TECHNIQUES; }\n' +
      '      const score = SG.difficulty.classify(report, model).score;\n' +
      '      if (!(score < spec.max)) { __B.tooHard.n++; __B.tooHard.ms += performance.now() - __t0; ' +
      'return REFUSED_TOO_HARD; }\n      __B.ok.n++; __B.ok.ms += performance.now() - __t0;\n'],
    ['      let bestObjective = null;\n',
      '      let bestObjective = null;\n      const __pd = []; ' + P + '.pools.push({ proposal: proposal, d: __pd });\n'],
    ['        const objectiveResult = objective(givens, solution, group, ctx.budget, stats);\n',
      '        const __t0 = performance.now();\n' +
      '        const objectiveResult = objective(givens, solution, group, ctx.budget, stats);\n' +
      '        __pd.push(performance.now() - __t0);\n'],
    ['      current = objective(givens, solution, [], ctx.budget, stats);\n',
      '      const __t1 = performance.now();\n      current = objective(givens, solution, [], ctx.budget, stats);\n' +
      '      ' + P + '.guidedStart.n++; ' + P + '.guidedStart.ms += performance.now() - __t1;\n'],
    ['        seen.rating = rateCounted(candModel, cand, budget, caps);\n',
      '        const __t0 = performance.now(); const __kd = keeper !== null ? keeper.distance : Infinity;\n' +
      '        seen.rating = rateCounted(candModel, cand, budget, caps);\n' +
      '        { const __r = seen.rating; const __ms = performance.now() - __t0; const __L = ' + P + '.local;\n' +
      '          __L.n++; __L.ms += __ms; if (__r !== null && __kd < 1000 && (__r.solved !== true || ' +
      '__r.score >= spec.max)) { __L.abortable.n++; __L.abortable.ms += __ms; } }\n']
  ],
  '../core/js/engine/tech-chain.js': [
    ['    const built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit: spec.workLimit });\n',
      '    const __t0 = performance.now();\n' +
      '    const built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit: spec.workLimit });\n' +
      '    { const __C = ' + P + '.chain; const __k = \'build:\' + spec.id; __C[__k] = (__C[__k] || 0) + ' +
      'performance.now() - __t0; if (!built.complete) __C[\'capped:\' + spec.id] = (__C[\'capped:\' + spec.id] || 0) + 1; }\n'],
    ['      const adjacency = searchAdjacency(model, state, ctx, graph);\n',
      '      const __t0 = performance.now();\n      const adjacency = searchAdjacency(model, state, ctx, graph);\n' +
      '      { const __C = ' + P + '.chain; const __k = \'adj:\' + spec.id; __C[__k] = (__C[__k] || 0) + ' +
      'performance.now() - __t0; }\n'],
    ['        found = singletonFallback(model, state, ctx, spec, fallback);\n',
      '        const __t0 = performance.now();\n        found = singletonFallback(model, state, ctx, spec, fallback);\n' +
      '        { const __C = ' + P + '.chain; const __k = \'fallback:\' + spec.id; __C[__k] = (__C[__k] || 0) + ' +
      'performance.now() - __t0; }\n']
  ]
};

function freshProf() {
  return {
    stageA: { n: 0, ms: 0 }, guidedStart: { n: 0, ms: 0 }, pools: [], chain: {},
    bounded: { ok: { n: 0, ms: 0 }, tooHard: { n: 0, ms: 0 }, stuck: { n: 0, ms: 0 }, guard: { n: 0, ms: 0 } },
    local: { n: 0, ms: 0, abortable: { n: 0, ms: 0 } }
  };
}

function instrument(SG) {
  const self = {};
  const calls = {};
  const dup = { nishioNullMs: 0, nishioDeepAfterNull: 0 };
  let lastNishioNull = -1;
  SG.techniques.list().forEach(function (def) {
    const inner = def.find;
    const id = def.id;
    self[id] = 0;
    calls[id] = 0;
    SG.techniques.unregister(id);
    SG.techniques.register({
      id: id, group: def.group, baseCost: def.baseCost, order: def.order, i18nKey: def.i18nKey,
      variantScope: def.variantScope ? def.variantScope.slice() : null, assumesUniqueness: def.assumesUniqueness,
      find: function (model, state, ctx) {
        const t0 = performance.now();
        let out;
        try {
          out = inner(model, state, ctx);
        } finally {
          const ms = performance.now() - t0;
          self[id] += ms;
          calls[id]++;
          if (id === 'nishio') lastNishioNull = out === null ? ms : -1;
          if (id === 'nishioDeep') {
            if (lastNishioNull >= 0) {
              dup.nishioNullMs += lastNishioNull;
              dup.nishioDeepAfterNull++;
            }
            lastNishioNull = -1;
          }
        }
        return out;
      }
    });
  });
  const create = SG.model.create;
  const models = { n: 0, ms: 0 };
  SG.model.create = function () {
    const t0 = performance.now();
    try { return create.apply(this, arguments); } finally { models.n++; models.ms += performance.now() - t0; }
  };
  const rate = SG.difficulty.rate;
  const rates = { n: 0, ms: 0 };
  SG.difficulty.rate = function () {
    const t0 = performance.now();
    try { return rate.apply(this, arguments); } finally { rates.n++; rates.ms += performance.now() - t0; }
  };
  const count = SG.dfs.countSolutions;
  const dfs = { n: 0, ms: 0 };
  SG.dfs.countSolutions = function () {
    const t0 = performance.now();
    try { return count.apply(this, arguments); } finally { dfs.n++; dfs.ms += performance.now() - t0; }
  };
  const solve = SG.logicalSolver.solve;
  const solves = { n: 0, ms: 0 };
  SG.logicalSolver.solve = function () {
    const t0 = performance.now();
    try { return solve.apply(this, arguments); } finally { solves.n++; solves.ms += performance.now() - t0; }
  };
  return { self, calls, dup, models, rates, dfs, solves };
}

// Greedy list scheduling of each pool on `lanes` workers in pool order (the earliest free lane takes the
// next candidate): the ideal makespan, no message or start-up cost.
function makespan(pools, lanes) {
  let total = 0;
  let serial = 0;
  for (const p of pools) {
    const free = new Array(lanes).fill(0);
    for (const d of p.d) {
      let k = 0;
      for (let i = 1; i < lanes; i++) if (free[i] < free[k]) k = i;
      free[k] += d;
      serial += d;
    }
    total += Math.max.apply(null, free.concat([0]));
  }
  return { serial, parallel: total };
}

function resetCounters(ins) {
  Object.keys(ins.self).forEach((id) => { ins.self[id] = 0; ins.calls[id] = 0; });
  ins.dup.nishioNullMs = 0;
  ins.dup.nishioDeepAfterNull = 0;
  ins.models.n = 0;
  ins.models.ms = 0;
  ins.rates.n = 0;
  ins.rates.ms = 0;
  ins.dfs.n = 0;
  ins.dfs.ms = 0;
  ins.solves.n = 0;
  ins.solves.ms = 0;
}

function main() {
  const args = process.argv.slice(2);
  // items: <variant/level:seed>
  const items = args.filter((a) => !a.startsWith('--'));
  const label = (args.find((a) => a.startsWith('--label=')) || '--label=run').slice(8);
  const out = [];
  const { SG } = load({ global: true, patches });
  SG.__prof = freshProf();
  const ins = instrument(SG);
  for (const item of items) {
    const [key, seedText] = item.split(':');
    const seed = Number(seedText);
    const [variant, level] = key.split('/');
    SG.__prof = freshProf();
    resetCounters(ins);
    offerLevel(SG, variant, level);
    const budget = SG.budget.create({});
    const t0 = performance.now();
    const result = SG.pipeline.run({ variantId: variant, difficulty: level, seed: seed, trace: 'off' }, null, budget);
    const wall = performance.now() - t0;
    const prof = SG.__prof;
    const finderMs = Object.values(ins.self).reduce((a, b) => a + b, 0);
    const shares = Object.keys(ins.self).filter((id) => ins.self[id] > 0)
      .map((id) => ({ id, ms: +ins.self[id].toFixed(1), share: +(100 * ins.self[id] / wall).toFixed(1),
        calls: ins.calls[id] }))
      .sort((a, b) => b.ms - a.ms);
    const guided = makespan(prof.pools.filter((p) => !p.proposal), 4);
    const guidedProp = makespan(prof.pools.filter((p) => p.proposal), 4);
    const rec = {
      key, seed, wallMs: +wall.toFixed(1), exact: result.exact, achieved: result.rating.level,
      score: result.rating.score, attempts: result.attempts, timings: result.timings,
      work: result.work.map((w) => ({ ratings: w.ratings, proposals: w.proposals, ls: w.localSearches.length })),
      checks: budget.nodes, puzzle: sha(puzzleText(result)),
      finderSelfMs: +finderMs.toFixed(1), finderShare: +(100 * finderMs / wall).toFixed(1),
      top: shares.slice(0, 14),
      chain: Object.fromEntries(Object.entries(prof.chain).map(([k, v]) => [k, +(+v).toFixed(1)])),
      nishioDup: { ms: +ins.dup.nishioNullMs.toFixed(1), calls: ins.dup.nishioDeepAfterNull },
      models: { n: ins.models.n, ms: +ins.models.ms.toFixed(1) },
      rates: { n: ins.rates.n, ms: +ins.rates.ms.toFixed(1) },
      dfs: { n: ins.dfs.n, ms: +ins.dfs.ms.toFixed(1) }, solves: { n: ins.solves.n, ms: +ins.solves.ms.toFixed(1) },
      stageA: { n: prof.stageA.n, ms: +prof.stageA.ms.toFixed(1) },
      guidedStart: { n: prof.guidedStart.n, ms: +prof.guidedStart.ms.toFixed(1) },
      guidedPools: { pools: prof.pools.filter((p) => !p.proposal).length, serialMs: +guided.serial.toFixed(1),
        ideal4Ms: +guided.parallel.toFixed(1) },
      proposalPools: { pools: prof.pools.filter((p) => p.proposal).length, serialMs: +guidedProp.serial.toFixed(1),
        ideal4Ms: +guidedProp.parallel.toFixed(1) },
      bounded: Object.fromEntries(Object.entries(prof.bounded).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(1) }])),
      local: { n: prof.local.n, ms: +prof.local.ms.toFixed(1), abortable: { n: prof.local.abortable.n,
        ms: +prof.local.abortable.ms.toFixed(1) } }
    };
    out.push(rec);
    console.log(JSON.stringify({ key, seed, wallMs: rec.wallMs, exact: rec.exact, attempts: rec.attempts,
      dig: Math.round(result.timings.dig), extra: Math.round(result.timings.extraStructure),
      fullGrid: Math.round(result.timings.fullGrid), top5: rec.top.slice(0, 6).map((t) => t.id + ' ' + t.share + '%').join(', ') }));
  }
  const file = path.join(__dirname, 'logs', 'profile-' + label + '.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
  console.log('wrote ' + path.relative(process.cwd(), file));
}

main();
