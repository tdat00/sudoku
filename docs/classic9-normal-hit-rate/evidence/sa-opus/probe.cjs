#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch probe for S-AV14 (classic9 Normal hit rate). Read-only on the repository: it loads the engine
 * sources of generator/tests/node-runner.js (SOURCE_FILES, in that order, up to the variants) into this process,
 * optionally applies an in-memory patch (never written to disk), and generates puzzles exactly as the manual batch of
 * generator/tests/manual/difficulty.test.js does:
 *
 *   SG.digger.generate(SG.variants.get('classic9').build({}, null), level, SG.rng.create(seed), options)
 *
 * Usage (from Q:\git\sudoku, through the timing lock helper):
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/probe.cjs --out=<new .json> [--level=normal]
 *        [--from=7000] [--count=100] [--diag] [--check] [--quiet] [--patch=<p>[;<p>...]]
 *
 * --diag adds the generator's own checkpoints (onCheckpoint: every dig sample, keeper improvement and local-search
 * result, with quality, score, level, clues, hardest technique and exactness) and the reference floor certificate of
 * the returned puzzle (SG.difficulty.certifyFloor). Without --diag the call is the plain call of the test (options {}),
 * so its times are comparable to the batch. --check runs the per-puzzle assertions of the batch (I1, I2/I3/I6, I5,
 * the technique set, I7, the symmetry pattern) and the unit minimum on every returned puzzle, after its timing.
 * --quiet prints only the misses, the invariant failures and the summary.
 *
 * Patches (in memory only; several separated by ';'):
 *   attempts=<n>        options.maxAttempts = n
 *   tries=<n>           options.digTries = n
 *   allowance=<n|inf>   SG.digger.SHALLOW_SEARCH_RATINGS = n (inf: Infinity)
 *   minClues=<n>        SG.difficulty.TABLE row of the level: minClues = n
 *   guidedStart=<x>     digger.js text: const GUIDED_START = x
 *   candidates=<n>      digger.js text: const GUIDED_CANDIDATES = n
 *   npTier              nakedPair counts as a tier technique of Normal (floor without nakedPair; spec and requiredOf)
 *   netSwap             digger.js text: the local search proposes a swap whose removal alone would break the clue
 *                       floor or the unit minimum, checking both on the net candidate (swap draws only)
 *   netSwapAll          as netSwap, and a pure-removal draw at the floor becomes a swap too
 * Exit 0 when the record was written, 2 for a usage error.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const GEN = path.join(REPO, 'generator');
const LAST_ENGINE_FILE = 'js/variants/wordoku.js';

function readSource(abs) {
  return fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '');
}

function sourceList() {
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(readSource(path.join(GEN, 'tests', 'node-runner.js')));
  if (!match) throw new Error('cannot find SOURCE_FILES in generator/tests/node-runner.js');
  const all = (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  const end = all.indexOf(LAST_ENGINE_FILE);
  if (end === -1) throw new Error('no ' + LAST_ENGINE_FILE + ' in SOURCE_FILES');
  // The wordoku variant reads the isogram lists at generation time; load them too.
  return all.slice(0, end + 1).concat(all.filter((rel) => rel.indexOf('assets/wordlists/') === 0));
}

function parsePatches(text) {
  const out = [];
  if (!text) return out;
  text.split(';').filter((s) => s !== '').forEach((item) => {
    const m = /^([A-Za-z]+)(?:=(.+))?$/.exec(item);
    if (!m) throw new Error('bad patch ' + item);
    out.push({ name: m[1], value: m[2] === undefined ? null : m[2] });
  });
  return out;
}

// The proposal block of the local search (runLocalSearch in digger.js), as it is at 78153fcb.
const SWAP_ANCHOR = [
  '        const kind = rng.next();',
  '        const full = groups.filter(function (g) { return isFull(g, cand); });',
  '        if (kind < 0.9 && full.length > 0) {',
  '          removed = full[rng.int(full.length)];',
  '          if (clues - removed.length < ctx.minClues ||',
  '              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit))) {',
  '            stats.skipped++;',
  '            continue;',
  '          }',
  '          for (let i = 0; i < removed.length; i++) cand[removed[i]] = 0;',
  '        }',
  '        if (additions && (kind >= 0.45 || removed === null)) {',
  '          const empty = groups.filter(function (g) { return g !== removed && isEmpty(g, cand); });',
  '          if (empty.length > 0) {',
  '            added = empty[rng.int(empty.length)];',
  '            for (let i = 0; i < added.length; i++) cand[added[i]] = solution[added[i]];',
  '          }',
  '        }',
  '        if (removed === null && added === null) {',
  '          stats.skipped++;',
  '          continue;',
  '        }'
].join('\n');

// The same block where a removal that breaks the clue floor (or the unit minimum) on its own is still proposed as
// a swap when an empty group is added in the same move, and the floors are checked on the net candidate. MODE
// 'swap': only a draw that was a swap already (0.45 <= kind < 0.9); 'all': every removal draw at the floor.
function swapReplacement(mode) {
  return [
    '        const kind = rng.next();',
    '        let netCheck = false;',
    '        const full = groups.filter(function (g) { return isFull(g, cand); });',
    '        if (kind < 0.9 && full.length > 0) {',
    '          removed = full[rng.int(full.length)];',
    '          const floorHit = clues - removed.length < ctx.minClues ||',
    '              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit));',
    '          const swap = additions && (' + (mode === 'all' ? 'true' : 'kind >= 0.45') + ');',
    '          if (floorHit && !swap) {',
    '            stats.skipped++;',
    '            continue;',
    '          }',
    '          for (let i = 0; i < removed.length; i++) cand[removed[i]] = 0;',
    '          if (floorHit) netCheck = true;',
    '        }',
    '        if (additions && (kind >= 0.45 || removed === null || netCheck)) {',
    '          const empty = groups.filter(function (g) { return g !== removed && isEmpty(g, cand); });',
    '          if (empty.length > 0) {',
    '            added = empty[rng.int(empty.length)];',
    '            for (let i = 0; i < added.length; i++) cand[added[i]] = solution[added[i]];',
    '          }',
    '        }',
    '        if (netCheck) {',
    '          let n = 0;',
    '          for (let c = 0; c < cand.length; c++) if (cand[c] !== 0) n++;',
    '          let ok = added !== null && n >= ctx.minClues;',
    '          for (let u = 0; ok && ctx.minCluesPerUnit > 0 && u < model.units.length; u++) {',
    '            let k = 0;',
    '            const unit = model.units[u];',
    '            for (let j = 0; j < unit.length; j++) if (cand[unit[j]] !== 0) k++;',
    '            if (k < ctx.minCluesPerUnit) ok = false;',
    '          }',
    '          if (!ok) {',
    '            stats.skipped++;',
    '            continue;',
    '          }',
    '        }',
    '        if (removed === null && added === null) {',
    '          stats.skipped++;',
    '          continue;',
    '        }'
  ].join('\n');
}

function textPatch(rel, code, patches) {
  if (rel !== 'js/engine/digger.js') return code;
  let out = code.replace(/\r\n/g, '\n');
  patches.forEach((p) => {
    if (p.name === 'netSwap' || p.name === 'netSwapAll') {
      if (out.split(SWAP_ANCHOR).length !== 2) throw new Error(p.name + ': anchor not found exactly once');
      out = out.replace(SWAP_ANCHOR, swapReplacement(p.name === 'netSwapAll' ? 'all' : 'swap'));
    }
  });
  patches.forEach((p) => {
    if (p.name === 'guidedStart') {
      const next = out.replace('const GUIDED_START = 0.47;', 'const GUIDED_START = ' + Number(p.value) + ';');
      if (next === out) throw new Error('guidedStart: anchor not found');
      out = next;
    } else if (p.name === 'candidates') {
      const next = out.replace('const GUIDED_CANDIDATES = 32;', 'const GUIDED_CANDIDATES = ' + Number(p.value) + ';');
      if (next === out) throw new Error('candidates: anchor not found');
      out = next;
    }
  });
  return out;
}

function loadEngine(patches) {
  const hash = crypto.createHash('sha256');
  const files = sourceList();
  files.forEach((rel) => {
    const abs = path.join(GEN, rel);
    const text = readSource(abs);
    hash.update(rel + '\0' + text.replace(/\r\n/g, '\n'));
    vm.runInThisContext(textPatch(rel, text, patches), { filename: abs });
  });
  return { SG: globalThis.SG, files: files.length, sourceHash: hash.digest('hex') };
}

function applyRuntimePatches(SG, patches, level, options) {
  const D = SG.difficulty;
  patches.forEach((p) => {
    if (p.name === 'attempts') options.maxAttempts = Number(p.value);
    else if (p.name === 'tries') options.digTries = Number(p.value);
    else if (p.name === 'allowance') SG.digger.SHALLOW_SEARCH_RATINGS = p.value === 'inf' ? Infinity : Number(p.value);
    else if (p.name === 'minClues') D.TABLE[D.levelIndex(level)].minClues = Number(p.value);
    else if (p.name === 'npTier') {
      // Normal's floor without nakedPair: nakedPair becomes a tier technique of Normal.
      const spec = D.spec;
      const requiredOf = D.requiredOf;
      D.spec = function (lv, model) {
        const s = spec(lv, model);
        if (lv === 'normal') {
          s.floorTechniques = s.floorTechniques.filter((id) => id !== 'nakedPair');
          if (s.tierTechniques.indexOf('nakedPair') === -1) s.tierTechniques = ['nakedPair'].concat(s.tierTechniques);
        }
        return s;
      };
      D.requiredOf = function (rating, lv, model) {
        const v = requiredOf(rating, lv, model);
        if (lv === 'normal' && v !== null && v.required === false) {
          const counts = rating.techniqueCounts || {};
          if (counts.nakedPair > 0) return { required: true, vacuous: false, floorLevel: v.floorLevel };
        }
        return v;
      };
    } else if (['guidedStart', 'candidates', 'netSwap', 'netSwapAll'].indexOf(p.name) === -1) {
      throw new Error('unknown patch ' + p.name);
    }
  });
}

function clueCount(givens) {
  let n = 0;
  for (let i = 0; i < givens.length; i++) if (givens[i] !== 0) n++;
  return n;
}

function digest(givens) {
  return crypto.createHash('sha256').update(Array.from(givens).join('')).digest('hex').slice(0, 16);
}

// The per-puzzle assertions of the classic9 batch of difficulty.test.js (I1, I2/I3/I6, I5, the technique set, I7,
// the rotational-180 pattern) plus the unit minimum; returns the list of failed checks (empty: all hold).
function invariantFailures(SG, model, level, spec, p) {
  const D = SG.difficulty;
  const fails = [];
  const n = model.cellCount;
  if (SG.dfs.countSolutions(model, p.givens, 2) !== 1) fails.push('I1 unique');
  if (p.warnings.indexOf('digger.unsoundTechnique') !== -1) fails.push('I1 unsound');
  if (!SG.model.isSolution(model, p.solution)) fails.push('I2 solution');
  for (let c = 0; c < n; c++) {
    if (p.givens[c] !== 0 && p.givens[c] !== p.solution[c]) { fails.push('I3 cell ' + c); break; }
  }
  if (clueCount(p.givens) !== p.clues) fails.push('clues field');
  if (p.clues < spec.minClues) fails.push('I6 minClues');
  const solved = SG.dfs.solve(model, p.givens);
  if (!solved || Array.from(solved).join() !== Array.from(p.solution).join()) fails.push('I2 dfs solve');
  if (p.rating.solved !== true) fails.push('I5 solved');
  if (!p.exact) {
    if (p.warnings.indexOf('difficulty.approximate') === -1) fails.push('I5 approximate');
    if ((p.warnings.indexOf('difficulty.shallow') !== -1) !== (p.achieved === level)) fails.push('I5 shallow');
  } else {
    if (p.achieved !== level) fails.push('I5 achieved');
    if (p.warnings.indexOf('difficulty.approximate') !== -1) fails.push('I5 warning');
    const rating = D.rate(model, p.givens);
    if (rating.score !== p.rating.score) fails.push('I5 score');
    if (!(rating.score >= spec.min && rating.score < spec.max)) fails.push('I5 band');
    const req = D.requiredOf(rating, level, model);
    if (!req || req.required !== true) fails.push('I5 required');
    if (!spec.proposal) {
      const within = SG.logicalSolver.solve(model, p.givens, {
        allowedTechniques: spec.allowedTechniques, collectSteps: false, assumeUniqueness: true
      }).solved;
      if (!within) fails.push('technique set');
    }
  }
  const report = SG.logicalSolver.solve(model, p.givens, { collectSteps: true });
  if (!report.solved) fails.push('I7 solved');
  else {
    report.steps.forEach((step) => {
      step.placements.forEach((pl) => { if (p.solution[pl[0]] !== pl[1]) fails.push('I7 placement'); });
      step.eliminations.forEach((el) => { if (p.solution[el[0]] === el[1]) fails.push('I7 elimination'); });
    });
  }
  for (let c = 0; c < n; c++) {
    if ((p.givens[c] === 0) !== (p.givens[n - 1 - c] === 0)) { fails.push('symmetry ' + c); break; }
  }
  model.units.forEach((unit, u) => {
    let k = 0;
    for (let j = 0; j < unit.length; j++) if (p.givens[unit[j]] !== 0) k++;
    if (k < spec.minCluesPerUnit) fails.push('unit ' + u);
  });
  return fails;
}

function countsOf(rating) {
  const out = {};
  Object.keys(rating.techniqueCounts || {}).forEach((id) => {
    if (rating.techniqueCounts[id] > 0) out[id] = rating.techniqueCounts[id];
  });
  return out;
}

function workOf(work) {
  return (work || []).map((w) => ({
    ratings: w.ratings,
    proposals: w.proposals,
    local: w.localSearches.map((l) => ({
      ratings: l.ratings, proposals: l.proposals, firstShallowAt: l.firstShallowAt,
      shallowRatings: l.shallowRatings, capHit: l.capHit
    }))
  }));
}

function main(argv) {
  let out = null;
  let level = 'normal';
  let from = 7000;
  let count = 100;
  let diag = false;
  let check = false;
  let quiet = false;
  let patchText = '';
  argv.forEach((arg) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(arg))) out = m[1];
    else if ((m = /^--level=(\w+)$/.exec(arg))) level = m[1];
    else if ((m = /^--from=(\d+)$/.exec(arg))) from = Number(m[1]);
    else if ((m = /^--count=(\d+)$/.exec(arg))) count = Number(m[1]);
    else if (arg === '--diag') diag = true;
    else if (arg === '--check') check = true;
    else if (arg === '--quiet') quiet = true;
    else if ((m = /^--patch=(.*)$/.exec(arg))) patchText = m[1];
    else throw new Error('unknown argument ' + arg);
  });
  if (!out || !(count >= 1)) throw new Error('usage: probe.cjs --out=<new .json> [--level] [--from] [--count] [--diag] [--patch]');
  const abs = path.resolve(process.cwd(), out);
  if (fs.existsSync(abs)) throw new Error(out + ': exists already');
  const patches = parsePatches(patchText);
  const engine = loadEngine(patches);
  const SG = engine.SG;
  const D = SG.difficulty;
  const options = {};
  applyRuntimePatches(SG, patches, level, options);
  const model9 = SG.variants.get('classic9').build({}, null);
  const spec = D.spec(level, model9);
  const record = {
    schema: 1,
    tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/probe.cjs',
    argv: argv.slice(),
    startedAt: new Date().toISOString(),
    node: process.version,
    machine: { platform: os.platform(), cpu: os.cpus().length ? String(os.cpus()[0].model).trim() : null,
      cores: os.cpus().length },
    sourceHash: engine.sourceHash,
    sourceFiles: engine.files,
    level: level,
    patches: patches,
    options: Object.assign({}, options),
    allowance: SG.digger.SHALLOW_SEARCH_RATINGS,
    spec: { min: spec.min, max: spec.max, minClues: spec.minClues, minCluesPerUnit: spec.minCluesPerUnit,
      floor: spec.floorTechniques, tier: spec.tierTechniques, allowed: spec.allowedTechniques },
    call: 'SG.digger.generate(model9, level, SG.rng.create(seed), options' + (diag ? ' + onCheckpoint' : '') + ')',
    seeds: { from: from, count: count },
    rows: []
  };
  let exactCount = 0;
  let totalMs = 0;
  let invariantRows = 0;
  for (let i = 0; i < count; i++) {
    const seed = from + i;
    const cps = [];
    const opts = Object.assign({}, options);
    if (diag) {
      opts.onCheckpoint = (c) => {
        const r = c.puzzle.rating;
        cps.push({
          a: c.attempt, rank: c.sourceRank, ord: c.ordinal, q: c.quality, score: r.score, level: r.level,
          exact: c.puzzle.exact, clues: clueCount(c.puzzle.givens), hardest: r.hardestTechnique,
          target: c.puzzle.target === null ? null : Math.round(c.puzzle.target * 10) / 10
        });
      };
    }
    const t0 = process.hrtime.bigint();
    const p = SG.digger.generate(model9, level, SG.rng.create(seed), opts);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    totalMs += ms;
    if (p.exact === true) exactCount++;
    const row = {
      seed: seed, exact: p.exact, achieved: p.achieved, score: p.rating.score, clues: p.clues,
      attempts: p.attempts, samples: p.samples, ms: Math.round(ms * 10) / 10, warnings: p.warnings,
      hardest: p.rating.hardestTechnique, counts: countsOf(p.rating), empties: p.rating.empties,
      target: p.target === null ? null : Math.round(p.target * 10) / 10, digest: digest(p.givens),
      work: workOf(p.work)
    };
    if (diag) {
      row.checkpoints = cps;
      const cert = D.certifyFloor(model9, p.givens, level, null);
      row.floorRequired = cert.required;
      row.floorUnsolved = cert.unsolvedCount;
    }
    if (check) {
      row.invariantFailures = invariantFailures(SG, model9, level, spec, p);
      if (row.invariantFailures.length > 0) invariantRows++;
    }
    record.rows.push(row);
    if (!quiet || !p.exact || (check && row.invariantFailures.length > 0)) {
      console.log(seed + ' exact=' + p.exact + ' achieved=' + p.achieved + ' score=' + p.rating.score + ' clues=' +
        p.clues + ' attempts=' + p.attempts + ' samples=' + p.samples + ' ms=' + Math.round(ms) + ' hardest=' +
        p.rating.hardestTechnique + (p.warnings.length ? ' warnings=' + p.warnings.join(',') : '') +
        (check && row.invariantFailures.length ? ' INVARIANT ' + row.invariantFailures.join(',') : ''));
    }
  }
  const times = record.rows.map((r) => r.ms).sort((a, b) => a - b);
  record.summary = {
    requests: count, exact: exactCount, totalMs: Math.round(totalMs), medianMs: times[times.length >> 1],
    p95Ms: times[Math.min(times.length - 1, Math.ceil(0.95 * times.length) - 1)], maxMs: times[times.length - 1],
    attemptsAll: record.rows.reduce((s, r) => s + r.attempts, 0),
    fullAttempts: record.rows.filter((r) => r.attempts === (options.maxAttempts || 8)).length,
    shallow: record.rows.filter((r) => !r.exact && r.achieved === level).length,
    offBand: record.rows.filter((r) => !r.exact && r.achieved !== level).length,
    invariantRows: check ? invariantRows : null
  };
  record.endedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { encoding: 'utf8', flag: 'wx' });
  console.log('SUMMARY ' + JSON.stringify(record.summary));
  return 0;
}

module.exports = {
  loadEngine: loadEngine, parsePatches: parsePatches, applyRuntimePatches: applyRuntimePatches,
  invariantFailures: invariantFailures, digest: digest, clueCount: clueCount, textPatch: textPatch,
  readSource: readSource
};

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(String(err && err.stack || err));
    process.exitCode = 2;
  }
}
