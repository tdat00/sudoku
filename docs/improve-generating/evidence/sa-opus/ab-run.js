'use strict';
// SA-Opus A/B parity run: generates MS18c requests on the reference engine or on a prototype patch (main
// context, one engine per process) and records everything an equal-result change must keep: the puzzle,
// the rating, exact, attempts, the work counters, the dig log, the number of budget checks of the request,
// and per technique the sequence of its Findings (digest), its null calls and, for the bounded finders, the
// sequence of their pattern-work records (work, capHit, retained). Usage:
//   node ab-run.js --patch=<none|n1> --out=<file.json> <variant/level:seed> [...]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { load, puzzleText, sha, offerLevel } = require('./lib/engine.js');
const { patchesOf } = require('./lib/patches.js');

const args = process.argv.slice(2);
const patchName = (args.find((a) => a.startsWith('--patch=')) || '--patch=none').slice(8);
const outFile = (args.find((a) => a.startsWith('--out=')) || '').slice(6);
const items = args.filter((a) => !a.startsWith('--'));

const { SG } = load({ global: true, patches: patchesOf(patchName) });

// Digests: one running SHA-256 per technique id over its Findings in call order, and one per bounded finder
// over its pattern-work records.
let finding = {};
let nulls = {};
let records = {};
let recordCount = {};
let workSum = {};
function hashUpdate(table, id, text) {
  if (!table[id]) table[id] = crypto.createHash('sha256');
  table[id].update(text);
  table[id].update('\n');
}

SG.techniques.list().forEach(function (def) {
  const inner = def.find;
  const id = def.id;
  SG.techniques.unregister(id);
  SG.techniques.register({
    id: id, group: def.group, baseCost: def.baseCost, order: def.order, i18nKey: def.i18nKey,
    variantScope: def.variantScope ? def.variantScope.slice() : null, assumesUniqueness: def.assumesUniqueness,
    find: function (model, state, ctx) {
      const out = inner(model, state, ctx);
      if (out === null || out === undefined) nulls[id] = (nulls[id] || 0) + 1;
      else hashUpdate(finding, id, JSON.stringify(out));
      return out;
    }
  });
});

function observer(r) {
  const text = r.work + ',' + r.limit + ',' + r.capHit + ',' + r.retained +
    (r.grouped ? ',' + JSON.stringify(r.grouped) + ',' + JSON.stringify(r.fallback) + ',' + r.domain : '');
  hashUpdate(records, r.id, text);
  recordCount[r.id] = (recordCount[r.id] || 0) + 1;
  workSum[r.id] = (workSum[r.id] || 0) + r.work;
}
const solve = SG.logicalSolver.solve;
SG.logicalSolver.solve = function (model, givens, options) {
  const opts = Object.assign({}, options || {}, { onPatternWork: observer });
  return solve(model, givens, opts);
};

function digestOf(table) {
  const out = {};
  Object.keys(table).sort().forEach((id) => { out[id] = table[id].digest('hex').slice(0, 16); });
  return out;
}

// The regression hash of tests/fixtures/perf-helper.js (hash64 of serialize), to compare with
// tests/fixtures/regression.js for the pinned (combination, seed) pairs.
function hash64(text) {
  let out = '';
  [0x811c9dc5, 0x2545f491].forEach(function (offset) {
    let h = offset >>> 0;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    out += ('00000000' + h.toString(16)).slice(-8);
  });
  return out;
}

const results = [];
for (const item of items) {
  const [key, seedText] = item.split(':');
  const [variant, level] = key.split('/');
  const seed = Number(seedText);
  if (SG.variants.get(variant).difficultySupport.indexOf(level) === -1) offerLevel(SG, variant, level);
  finding = {};
  nulls = {};
  records = {};
  recordCount = {};
  workSum = {};
  const budget = SG.budget.create({});
  const t0 = performance.now();
  const r = SG.pipeline.run({ variantId: variant, difficulty: level, seed: seed, trace: 'off' }, null, budget);
  const wallMs = performance.now() - t0;
  const rec = {
    key, seed, patch: patchName, wallMs: +wallMs.toFixed(1), regressionHash: hash64(puzzleText(r)),
    timings: Object.fromEntries(Object.entries(r.timings).map(([k, v]) => [k, +v.toFixed(1)])),
    same: {
      puzzle: sha(puzzleText(r)),
      exact: r.exact,
      attempts: r.attempts,
      rating: { level: r.rating.level, score: r.rating.score, counts: r.rating.techniqueCounts },
      work: r.work,
      digLog: sha(JSON.stringify(r.digLog)),
      warnings: r.warnings,
      target: r.target,
      checks: budget.nodes,
      findings: digestOf(finding),
      nulls: nulls,
      records: digestOf(records),
      recordCount: recordCount,
      workSum: workSum
    }
  };
  results.push(rec);
  console.log(JSON.stringify({ key, seed, patch: patchName, wallMs: rec.wallMs, exact: r.exact, attempts: r.attempts,
    checks: budget.nodes, puzzle: rec.same.puzzle }));
}
if (outFile) {
  fs.writeFileSync(path.resolve(outFile), JSON.stringify(results, null, 1).replace(/\n/g, '\r\n') + '\r\n');
  console.log('wrote ' + outFile);
}
