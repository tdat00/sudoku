#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check (break-tasks, S-AV14), read-only: a second scan (seeds with an empty centre, unit minimums) for the focused quick tests that task T02a
 * adds to generator/tests/suites/pipeline.test.js, run on the engine of the tree (`--patch=none`) and with the
 * measured rule in memory (`--patch=netSwap`), to fix the inputs and the expected values of the tests.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/tests-precheck.cjs --patch=none|netSwap
 *        --out=<new .json>
 *
 * The seam is the one of the MS05b1 tests: a registered dig strategy returns a real puzzle with a scripted rating
 * (SHALLOW: Normal, 250, no tier technique), SG.difficulty.rate is replaced by a script that records every call,
 * SG.digger.SHALLOW_SEARCH_RATINGS bounds the search; one attempt, one sample, SG.rng.create(11).
 */
const fs = require('fs');
const path = require('path');
const probe = require('../probe.cjs');

const argv = process.argv.slice(2);
const patchArg = (argv.find((a) => a.indexOf('--patch=') === 0) || '').slice(8);
const outArg = (argv.find((a) => a.indexOf('--out=') === 0) || '').slice(6);
if (!['none', 'netSwap'].includes(patchArg) || !outArg) throw new Error('usage: --patch=none|netSwap --out=<json>');
const out = path.resolve(process.cwd(), outArg);
if (fs.existsSync(out)) throw new Error(out + ': exists already');

const engine = probe.loadEngine(patchArg === 'netSwap' ? [{ name: 'netSwap', value: null }] : []);
const SG = engine.SG;
const Z = SG.digger;
const D = SG.difficulty;
const model9 = SG.variants.get('classic9').build({}, null);
const SPEC = D.spec('normal', model9);
const SEED = 11;
const BASIC = { nakedSingle: 40, hiddenSingleBox: 8, pointing: 3, nakedPair: 2 };
const SHALLOW = {
  level: 'normal', score: 250, rawScore: 250, hardestTechnique: 'nakedSingle', hardestGroup: 'basic',
  confidence: 1, solved: true, empties: 50, techniqueCounts: BASIC, ratingVersion: D.RATING_VERSION
};

function cluesOf(g) {
  let n = 0;
  for (let i = 0; i < g.length; i++) if (g[i] !== 0) n++;
  return n;
}

function unitCounts(g) {
  return model9.units.map((unit) => Array.from(unit).filter((c) => g[c] !== 0).length);
}

function scenario(name, digFloor, extra, allowance, seed) {
  let base = null;
  const calls = [];
  const checks = [];
  const checks29 = [];
  const realRate = D.rate;
  const realCount = SG.dfs.countSolutions;
  const realAllowance = Z.SHALLOW_SEARCH_RATINGS;
  D.rate = function (model, givens) {
    calls.push(Int32Array.from(givens));
    return SHALLOW;
  };
  SG.dfs.countSolutions = function (model, givens, limit, slice) {
    if (slice !== undefined) checks.push(cluesOf(givens));
    if (slice !== undefined && cluesOf(givens) === 29) checks29.push(Int32Array.from(givens));
    return realCount.apply(this, arguments);
  };
  Z.SHALLOW_SEARCH_RATINGS = allowance;
  let result;
  try {
    result = Z.generate(model9, 'normal', SG.rng.create(seed === undefined ? SEED : seed), Object.assign({
      strategy: function (model, solution, level, rng, o) {
        const dug = Z.dig(model, solution, rng.fork('base'), { minClues: digFloor });
        base = dug.givens;
        return { givens: dug.givens, clues: dug.clues, stats: dug.stats, rating: SHALLOW };
      },
      maxAttempts: 1, digTries: 1
    }, extra));
  } finally {
    D.rate = realRate;
    SG.dfs.countSolutions = realCount;
    Z.SHALLOW_SEARCH_RATINGS = realAllowance;
  }
  const minClues = extra.minClues !== undefined ? extra.minClues : SPEC.minClues;
  const minPer = extra.minCluesPerUnit !== undefined ? extra.minCluesPerUnit : SPEC.minCluesPerUnit;
  const baseUnits = unitCounts(base);
  const baseClues = cluesOf(base);
  const rated = calls.map((g) => {
    const removed = [];
    const added = [];
    for (let c = 0; c < 81; c++) {
      if (base[c] !== 0 && g[c] === 0) removed.push(c);
      if (base[c] === 0 && g[c] !== 0) added.push(c);
    }
    const after = baseUnits.slice();
    removed.forEach((c) => model9.cellUnits[c].forEach((u) => { after[u]--; }));
    const touched = new Set();
    removed.forEach((c) => model9.cellUnits[c].forEach((u) => touched.add(u)));
    const crossing = removed.length > 0 && (baseClues - removed.length < minClues ||
      (minPer > 0 && Array.from(touched).some((u) => after[u] < minPer)));
    const units = unitCounts(g);
    return {
      clues: cluesOf(g), removed: removed.length, added: added.length, centre: g[40] !== 0,
      type: removed.length === 0 ? 'addition' : added.length === 0 ? 'removal' : 'swap',
      crossing: crossing, unitsOk: units.every((k) => k >= minPer)
    };
  });
  const tally = {};
  rated.forEach((r) => {
    const key = r.type + (r.crossing ? '-crossing' : '') + ':' + r.clues + (r.unitsOk ? '' : ':unitLow');
    tally[key] = (tally[key] || 0) + 1;
  });
  return {
    name: name, digFloor: digFloor, extra: extra, allowance: allowance, minClues: minClues, minPerUnit: minPer,
    base: { clues: baseClues, centre: base[40] !== 0, minUnit: Math.min.apply(null, baseUnits),
      unitsBelow: baseUnits.filter((k) => k < minPer).length, digest: probe.digest(base) },
    exact: result.exact, search: result.work[0].localSearches[0] || null,
    ratedCount: rated.length, tally: tally,
    swapsRated: rated.filter((r) => r.type === 'swap').length,
    crossingSwapsRated: rated.filter((r) => r.type === 'swap' && r.crossing).length,
    crossingSwapsUnitLow: rated.filter((r) => r.type === 'swap' && r.crossing && !r.unitsOk).length,
    ratedBelowFloor: rated.filter((r) => r.clues < minClues).length,
    checkedBelowFloor: checks.filter((k) => k < minClues).length,
    checked29: checks29.length,
    checked29p4c: checks29.filter((g) => g[40] !== 0 && cluesOf(base) === 30 && base[40] === 0).length,
    additionsRated: rated.filter((r) => r.type === 'addition').length,
    nonCrossingMovesRated: rated.filter((r) => r.type !== 'addition' && !r.crossing).length,
    legacyLowRated: rated.filter((r) => !r.crossing && !r.unitsOk).length,
    centreForPair: rated.filter((r) => r.type === 'swap' && r.removed === 1 && r.added === 2).length,
    pairForCentre: rated.filter((r) => r.type === 'swap' && r.removed === 2 && r.added === 1).length
  };
}

const record = { patch: patchArg, sourceHash: engine.sourceHash, scenarios: [] };
[[29, 400, 20000], [30, 400, 20000], [29, 40, 4000], [30, 40, 4000]].forEach((c) => {
  record.scenarios.push(scenario('p4c-floor' + c[0] + '-a' + c[1], 29, { generatorVersion: 3, maxProposals: c[2],
    minClues: c[0] }, c[1], 1));
});
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { flag: 'wx' });
record.scenarios.forEach((s) => {
  console.log(s.name + ' base=' + s.base.clues + (s.base.centre ? 'c' : '') + ' ' + s.base.digest + ' rated=' +
    s.ratedCount + ' swaps=' + s.swapsRated + ' crossSwaps=' + s.crossingSwapsRated + ' belowFloor=' +
    s.ratedBelowFloor + ' checkedBelow=' + s.checkedBelowFloor + ' checked29=' + s.checked29 + ' checked29p4c=' +
    s.checked29p4c + ' add=' + s.additionsRated + ' p4c=' + s.pairForCentre + ' c4p=' + s.centreForPair + ' tally=' +
    JSON.stringify(s.tally) + ' search=' + JSON.stringify(s.search));
});
