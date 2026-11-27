'use strict';
// SA-Opus pack check (read-only, no generation): the T21 self-test arithmetic and the hidden-level behaviour.
const { load } = require('../lib/engine.js');
const SG = load({}).SG;
const S = SG.logicalSolver.SCORING;
const base = SG.techniques.get('nishioDeep').baseCost;
const s = base * S.firstUseMultiplier + 40 * S.emptyCellBonus;
const model = SG.classicModel.build(9);
const report = { solved: true, status: 'solved', techniqueCounts: { nishioDeep: 1 }, score: s };
const rating = SG.difficulty.classify(report, model);
const parts = SG.difficulty.breakdown(report.techniqueCounts, rating.empties);
const spec = SG.difficulty.spec('hell1', null);
let modelSpecError = null;
try { SG.difficulty.spec('hell1', model); } catch (e) { modelSpecError = e.code; }
const support = SG.variants.get('classic9').difficultySupport.slice();
console.log(JSON.stringify({ s, empties: rating.empties, level: rating.level, score: rating.score,
  parts: { empty: parts.empty, peak: parts.peak, work: parts.work, unrounded: parts.unrounded, score: parts.score },
  hell1: { min: spec.min, max: spec.max }, modelSpecError, classic9HasHell1: support.indexOf('hell1') !== -1,
  xMax40: 2600 * (2 ** ((spec.max - 0.5 - 40 - 2600) / 650) - 2) }));
