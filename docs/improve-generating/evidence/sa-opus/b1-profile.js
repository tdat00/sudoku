'use strict';
// SA-Opus experiment: Neon's B1 (predictive abort of the bounded objective). For every bounded solve of the
// guided dig, the solver loop computes before each tech.find the score that one more application of that
// technique would give at least, minNext = round(V + P' + 0.25 P' log2(1 + (W + w) / P')), P' = max(P, w);
// the first time minNext >= spec.max is the abort point. Records, per outcome class, how much solve time
// lies after the abort point (what B1 would save) and checks soundness: no solve that ends inside the band
// (kind 'bounded') may ever reach an abort point. In-memory only. Usage:
//   node b1-profile.js <variant/level:seed> [...]
const fs = require('fs');
const path = require('path');
const { load, offerLevel } = require('./lib/engine.js');

const patches = {
  '../core/js/engine/logical-solver.js': [
    ['        const before = debug ? SG.model.cloneState(state) : null;\n',
      '        const __H = SG.__b1;\n' +
      '        if (__H !== undefined && __H.active && __H.at === null) {\n' +
      '          const __w = __H.weights[tech.id]; const __p = Math.max(__H.P, __w);\n' +
      '          if (Math.round(__H.V + __p + 0.25 * __p * Math.log2(1 + (__H.W + __w) / __p)) >= __H.max) ' +
      '{ __H.at = performance.now(); __H.atTech = tech.id; }\n        }\n' +
      '        const before = debug ? SG.model.cloneState(state) : null;\n'],
    ['      const first = counts[index]++ === 0;\n',
      '      const first = counts[index]++ === 0;\n' +
      '      if (SG.__b1 !== undefined && SG.__b1.active) { const __w = SG.__b1.weights[tech.id]; SG.__b1.W += __w; ' +
      'if (__w > SG.__b1.P) SG.__b1.P = __w; }\n']
  ],
  'js/engine/digger.js': [
    ['      let report;\n      try {\n        report = SG.logicalSolver.solve(model, givens, options);\n' +
      '      } catch (err) {\n        if (!(err instanceof SG.errors.GenerationError) || err.code !== OBJECTIVE_GUARD_CODE) ' +
      'throw err;\n        return REFUSED_TECHNIQUES;\n      }\n      if (!report.solved) return REFUSED_TECHNIQUES;\n' +
      '      const score = SG.difficulty.classify(report, model).score;\n' +
      '      if (!(score < spec.max)) return REFUSED_TOO_HARD;\n',
    '      let report; let __E = 0; for (let __c = 0; __c < givens.length; __c++) if (givens[__c] === 0) __E++;\n' +
      '      const __H = SG.__b1; __H.active = true; __H.at = null; __H.atTech = null; __H.P = 0; __H.W = 0;\n' +
      '      __H.V = 80 * __E / (__E + 40); __H.max = spec.max; const __t0 = performance.now();\n' +
      '      function __done(kind) { const __t1 = performance.now(); __H.active = false; const C = __H.classes[kind];\n' +
      '        C.n++; C.ms += __t1 - __t0; if (__H.at !== null) { C.abortable++; C.saved += __t1 - __H.at;\n' +
      '        __H.atTechs[__H.atTech] = (__H.atTechs[__H.atTech] || 0) + 1; } }\n' +
      '      try {\n        report = SG.logicalSolver.solve(model, givens, options);\n' +
      '      } catch (err) {\n        if (!(err instanceof SG.errors.GenerationError) || err.code !== OBJECTIVE_GUARD_CODE) ' +
      '{ __H.active = false; throw err; }\n        __done(\'guard\');\n        return REFUSED_TECHNIQUES;\n      }\n' +
      '      if (!report.solved) { __done(\'stuck\'); return REFUSED_TECHNIQUES; }\n' +
      '      const score = SG.difficulty.classify(report, model).score;\n' +
      '      if (!(score < spec.max)) { __done(\'tooHard\'); return REFUSED_TOO_HARD; }\n      __done(\'ok\');\n']
  ]
};

const items = process.argv.slice(2);
const { SG } = load({ global: true, patches });
const out = [];
for (const item of items) {
  const [key, seedText] = item.split(':');
  const [variant, level] = key.split('/');
  offerLevel(SG, variant, level);
  const cls = () => ({ n: 0, ms: 0, abortable: 0, saved: 0 });
  SG.__b1 = { active: false, at: null, atTech: null, P: 0, W: 0, V: 0, max: 0, weights: SG.difficulty.WEIGHTS,
    classes: { ok: cls(), tooHard: cls(), stuck: cls(), guard: cls() }, atTechs: {} };
  const t0 = performance.now();
  const r = SG.pipeline.run({ variantId: variant, difficulty: level, seed: Number(seedText), trace: 'off' }, null);
  const wall = performance.now() - t0;
  const c = SG.__b1.classes;
  const saved = c.tooHard.saved + c.stuck.saved + c.guard.saved;
  const rec = { key, seed: Number(seedText), wallMs: +wall.toFixed(1), exact: r.exact, attempts: r.attempts,
    classes: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(1),
      abortable: v.abortable, savedMs: +v.saved.toFixed(1) }])),
    unsound: c.ok.abortable, savedMs: +saved.toFixed(1), savedShare: +(100 * saved / wall).toFixed(1),
    abortAtTechnique: SG.__b1.atTechs };
  out.push(rec);
  console.log(JSON.stringify(rec));
}
const file = path.join(__dirname, 'logs', 'b1-profile.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
console.log('wrote logs/b1-profile.json');
