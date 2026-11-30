#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch check for ruling T06-SP2 (classic9-normal-hit-rate T06), named item N15. Read-only on the
 * repository: it loads the engine of the working tree (the SOURCE_FILES of generator/tests/node-runner.js up to the
 * variants, as probe.cjs does) and replays, outside the test runner, the assertions of the existing manual tests whose
 * input the publication of T06 widens. Those tests keep their names, so the 17 newly registered tests of MANUAL-T06
 * do not include them.
 *
 *   --part=A (no generation, no rating, no timing):
 *     A1 manual/difficulty.test.js "offers in every variant exactly the levels the qualification published"
 *     A2 manual/difficulty.test.js "agrees with the list that the variant registry validates difficultySupport
 *        against" (its support part)
 *     A3 manual/difficulty.test.js "Greater-Than and the 9x9 hybrids keep the derived floor of veryEasy and easy and
 *        scale the rest"
 *     A4 manual/variants.test.js CV0 of diagonalX, jigsaw9 and wordoku
 *     A5 manual/variants.test.js CV7 of diagonalX, jigsaw9 and wordoku
 *   --part=B (generates puzzles: run it through the timing lock):
 *     B1 manual/variants.test.js CV4, CV5 and CV6 (sanity), restricted to the three published cells (diagonalX easy,
 *        jigsaw9 expert, wordoku normal): the requests of the sweep (seeds 1-3, SG.pipeline.run, trace off, budget
 *        240 s). The other levels' requests are unchanged by the support-only diff.
 *     B2 manual/extra-regions.test.js "diagonalX: most puzzles reach the level that was asked for (the rest carry the
 *        approximate warning)": the corpus of the suite for every offered level of diagonalX (seeds 10000 + 100 li + i,
 *        20 per level, 8 for hell2), the exact share over the offered levels (> 0.85), with and without Easy.
 *
 * Usage (from Q:\git\sudoku): node docs/classic9-normal-hit-rate/evidence/sa-opus/t06-sp2/widened-checks.cjs
 *   --part=A|B --out=<new .json>
 * Exit 0 when every replayed assertion holds, 1 when one fails, 2 for a usage error.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const GEN = path.join(REPO, 'generator');
const LAST_ENGINE_FILE = 'js/variants/wordoku.js';
const LOCALE_FILES = ['js/ui/i18n.js', 'js/ui/locale.en.js', 'js/ui/locale.vi.js'];
const CELLS = [['diagonalX', 'easy'], ['jigsaw9', 'expert'], ['wordoku', 'normal']];
const SWEEP_HEAVY = ['samurai', 'sohei', 'flower', 'mega16', 'butterfly'];
const SANITY_MS = 60000;
const ER_LEVELS = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell1', 'hell2'];
const ER_PER_LEVEL = { hell2: 8 };

function readSource(abs) {
  return fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '');
}

function sourceList() {
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(readSource(path.join(GEN, 'tests', 'node-runner.js')));
  if (!match) throw new Error('cannot find SOURCE_FILES in generator/tests/node-runner.js');
  const all = (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  const end = all.indexOf(LAST_ENGINE_FILE);
  if (end === -1) throw new Error('no ' + LAST_ENGINE_FILE + ' in SOURCE_FILES');
  return all.slice(0, end + 1).concat(all.filter((rel) => rel.indexOf('assets/wordlists/') === 0));
}

function loadFiles(files, hash) {
  files.forEach((rel) => {
    const abs = path.join(GEN, rel);
    const text = readSource(abs);
    hash.update(rel + '\0' + text.replace(/\r\n/g, '\n'));
    vm.runInThisContext(text, { filename: abs });
  });
}

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function attempt(name, fn) {
  try {
    const detail = fn();
    return { name: name, status: 'pass', detail: detail === undefined ? null : detail };
  } catch (err) {
    return { name: name, status: 'fail', message: err && err.message ? err.message : String(err) };
  }
}

function same(a, b) {
  return Array.from(a).join(',') === Array.from(b).join(',');
}

function clueCount(givens) {
  let n = 0;
  for (let i = 0; i < givens.length; i++) if (givens[i] !== 0) n++;
  return n;
}

// Part A

function offersVsPage(SG) {
  const LEVELS = SG.difficulty.LEVELS;
  const idx = (level) => LEVELS.indexOf(level);
  const text = fs.readFileSync(path.join(REPO, 'docs', 'difficulty-rating', 'qualification.md'), 'utf8');
  const offered = {};
  let rows = 0;
  text.replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    const m = /^\| (\w+) \| (\w+) \| \d+ \| \d+ \|.*\| (offered|hidden)[^|]*\|$/.exec(line);
    if (!m) return;
    rows++;
    offered[m[1]] = offered[m[1]] || [];
    if (m[3] === 'offered') offered[m[1]].push(m[2]);
  });
  const ids = SG.variants.list().map((def) => def.id);
  check(rows === ids.length * LEVELS.length, 'rows ' + rows + ', expected ' + ids.length * LEVELS.length);
  const diffs = [];
  ids.forEach((id) => {
    const published = (offered[id] || []).slice().sort((a, b) => idx(a) - idx(b));
    const support = Array.from(SG.variants.get(id).difficultySupport);
    if (published.join(',') !== support.join(',')) {
      diffs.push(id + ': page [' + published.join(',') + '], support [' + support.join(',') + ']');
    }
  });
  check(diffs.length === 0, diffs.join('; '));
  return { rows: rows, variants: ids.length,
    cells: ids.reduce((n, id) => n + SG.variants.get(id).difficultySupport.length, 0) };
}

function supportOrder(SG) {
  const LEVELS = SG.difficulty.LEVELS;
  SG.variants.list().forEach((def) => {
    def.difficultySupport.forEach((level) => check(LEVELS.indexOf(level) !== -1, def.id + ': unknown ' + level));
    const order = def.difficultySupport.map((level) => LEVELS.indexOf(level));
    check(order.slice().sort((a, b) => a - b).join(',') === order.join(','), def.id + ': not in ladder order');
  });
}

function floors(SG) {
  const expected = { veryEasy: 40, easy: 34, normal: 24, hard: 20, expert: 20, master: 17, nightmare: 17, hell1: 17,
    hell2: 17 };
  const published = [];
  ['greaterThan', 'diagonalX', 'hyper', 'jigsaw9'].forEach((id) => {
    const board = SG.variants.get(id).build({}, SG.rng.create(1));
    SG.variants.get(id).difficultySupport.forEach((level) => {
      const got = SG.difficulty.spec(level, board).minClues;
      check(got === expected[level], id + ' ' + level + ': minClues ' + got + ', expected ' + expected[level]);
      if ((id === 'diagonalX' && level === 'easy') || (id === 'jigsaw9' && level === 'expert')) {
        published.push(id + '/' + level + ' minClues ' + got);
      }
    });
  });
  return published;
}

function cv0(SG, def) {
  const LEVELS = SG.difficulty.LEVELS;
  check(typeof def.id === 'string', 'id');
  check(/\S/.test(def.group), 'group');
  check(def.difficultySupport.length > 0, 'empty support');
  const ranks = def.difficultySupport.map((level) => SG.difficulty.levelIndex(level));
  check(ranks.slice().sort((a, b) => a - b).join(',') === ranks.join(','), 'ranks out of order');
  check(new Set(def.difficultySupport).size === def.difficultySupport.length, 'duplicate levels');
  check(def.symbolModes.indexOf(def.defaultSymbolMode) !== -1, 'default symbol mode');
  const model = def.build({}, SG.rng.create(1).fork('model'));
  check(model.variantId === def.id, 'model.variantId');
  check(model.digits === def.digits, 'model.digits');
  SG.variants.optionsOf(def);
  LEVELS.forEach((level) => {
    const supported = def.difficultySupport.indexOf(level) !== -1;
    check(SG.difficulty.isSupported(level, model) === supported, level + ': isSupported');
    if (!supported) return;
    const spec = SG.difficulty.spec(level, model);
    check(spec.level === level, level + ': spec.level');
    check(Number.isInteger(spec.minClues) && spec.minClues >= 0, level + ': minClues');
    check(spec.maxClues >= spec.minClues, level + ': maxClues');
    check(spec.minClues <= model.cellCount, level + ': minClues above the cells');
    check(spec.min < spec.max, level + ': band');
    check(spec.allowedTechniques.length > 0, level + ': techniques');
  });
  return def.difficultySupport.join(',');
}

function cv7(SG, def) {
  const own = Object.prototype.hasOwnProperty;
  const hasKey = (pack, key) => own.call(pack, key) || own.call(pack, key + '_other');
  const placeholders = (text) => (String(text).match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join(',');
  const keys = [def.i18nKey];
  SG.variants.optionsOf(def).forEach((o) => {
    [o.labelKey, o.hintKey, o.minLabelKey, o.maxLabelKey, o.defaultLabelKey, o.placeholderKey]
      .forEach((k) => { if (k !== null) keys.push(k); });
    o.choices.forEach((c) => { if (c.labelKey !== null) keys.push(c.labelKey); });
  });
  def.difficultySupport.forEach((level) => keys.push('difficulty.' + level));
  const missing = [];
  const mismatched = [];
  keys.filter((k, i) => keys.indexOf(k) === i).forEach((key) => {
    const inEn = hasKey(SG.locales.en, key);
    const inVi = hasKey(SG.locales.vi, key);
    if (!inEn || !inVi) missing.push(key + (inEn ? ' (vi)' : inVi ? ' (en)' : ' (en, vi)'));
    else if (placeholders(SG.locales.en[key]) !== placeholders(SG.locales.vi[key])) mismatched.push(key);
  });
  check(missing.length === 0, 'missing ' + missing.join(', '));
  check(mismatched.length === 0, 'mismatched ' + mismatched.join(', '));
}

function partA(SG, hash) {
  const results = [];
  results.push(attempt('A1 difficulty: offers in every variant exactly the levels the qualification published',
    () => offersVsPage(SG)));
  results.push(attempt('A2 difficulty: the support lists are in ladder order', () => supportOrder(SG)));
  results.push(attempt('A3 difficulty: Greater-Than and the 9x9 hybrids keep the derived floor', () => floors(SG)));
  CELLS.forEach((cell) => {
    results.push(attempt('A4 variants: ' + cell[0] + ' CV0', () => cv0(SG, SG.variants.get(cell[0]))));
  });
  let locales = null;
  try {
    loadFiles(LOCALE_FILES, hash);
    if (!SG.locales || !SG.locales.en || !SG.locales.vi) locales = 'SG.locales.en / vi missing';
  } catch (err) {
    locales = 'cannot load the locale packs: ' + (err && err.message ? err.message : String(err));
  }
  CELLS.forEach((cell) => {
    const name = 'A5 variants: ' + cell[0] + ' CV7';
    if (locales !== null) results.push({ name: name, status: 'fail', message: locales });
    else results.push(attempt(name, () => cv7(SG, SG.variants.get(cell[0]))));
  });
  return results;
}

// Part B

function sweepRequest(SG, def, level, seed) {
  const started = performance.now();
  const result = SG.pipeline.run({ variantId: def.id, difficulty: level, seed: seed, trace: 'off' }, null,
    SG.budget.create({ ms: 240000 }));
  return { seed: seed, result: result, ms: performance.now() - started };
}

function soundness(SG, result, level) {
  const spec = SG.difficulty.spec(level, result.model);
  const report = SG.logicalSolver.solve(result.model, result.givens, {
    allowedTechniques: spec.allowedTechniques, collectSteps: true, assumeUniqueness: false
  });
  report.steps.forEach((step) => {
    step.placements.forEach((p) => check(result.solution[p[0]] === p[1], step.technique + ' placed a wrong value'));
    step.eliminations.forEach((e) => check(result.solution[e[0]] !== e[1], step.technique + ' removed the true value'));
  });
}

function invariants(SG, id, level, p, index) {
  const r = p.result;
  const m = r.model;
  const where = id + ' ' + level + ' seed ' + p.seed;
  const spec = SG.difficulty.spec(level, m);
  check(SG.dfs.countSolutions(m, r.givens, 2) === 1, where + ': not unique (I1)');
  for (let c = 0; c < m.cellCount; c++) {
    const g = r.givens[c];
    check(!(g < 0 || g > m.digits || (g !== 0 && g !== r.solution[c])), where + ': cell ' + c + ' (I2)');
  }
  check(SG.model.isSolution(m, r.solution), where + ': invalid solution (I3)');
  if (r.exact === true) {
    check(r.rating.level === level, where + ': exact, but rated ' + r.rating.level + ' (I5)');
    check(r.rating.score >= spec.min && r.rating.score < spec.max, where + ': score ' + r.rating.score + ' (I5)');
    const group = r.rating.hardestGroup === null ? 'basic' : r.rating.hardestGroup;
    check(spec.allowedGroups.indexOf(group) !== -1, where + ': group ' + group + ' (I5)');
    const verdict = SG.difficulty.requiredOf(r.rating, level, m);
    check(verdict !== null && verdict.required === true, where + ': exact, but the tier is not needed (I5)');
  }
  check(clueCount(r.givens) >= spec.minClues, where + ': ' + clueCount(r.givens) + ' clues < ' + spec.minClues + ' (I6)');
  if (index === 0) soundness(SG, r, level);
}

function sweepCell(SG, id, level) {
  const def = SG.variants.get(id);
  check(def.difficultySupport.indexOf(level) !== -1, id + ' does not offer ' + level);
  const perLevel = SWEEP_HEAVY.indexOf(id) !== -1 ? 2 : 3;
  const corpus = [];
  for (let seed = 1; seed <= perLevel; seed++) corpus.push(sweepRequest(SG, def, level, seed));
  const puzzles = corpus.map((p) => ({ seed: p.seed, ms: Math.round(p.ms), exact: p.result.exact === true,
    level: p.result.rating.level, score: p.result.rating.score, clues: clueCount(p.result.givens),
    warnings: p.result.warnings.slice() }));
  const cv4 = attempt('CV4 invariants I1-I7', () => { corpus.forEach((p, i) => invariants(SG, id, level, p, i)); });
  const cv5 = attempt('CV5 the same seed gives the same puzzle', () => {
    const first = corpus[0];
    const again = sweepRequest(SG, def, level, first.seed).result;
    check(same(again.givens, first.result.givens), 'the givens differ (I4)');
    check(same(again.solution, first.result.solution), 'the solution differs');
    check(again.seed === first.result.seed, 'the seed differs');
    check(again.rating.level === first.result.rating.level, 'the rated level differs');
  });
  const cv6 = attempt('CV6 soft: no generation above ' + SANITY_MS + ' ms', () => {
    corpus.forEach((p) => check(p.ms <= SANITY_MS, 'seed ' + p.seed + ': ' + Math.round(p.ms) + ' ms'));
    return Math.round(Math.max.apply(null, corpus.map((p) => p.ms)));
  });
  return { cell: id + '/' + level, puzzles: puzzles, checks: [cv4, cv5, cv6] };
}

function extraRegionsAggregate(SG) {
  const def = SG.variants.get('diagonalX');
  const offered = ER_LEVELS.filter((level) => def.difficultySupport.indexOf(level) !== -1);
  const per = {};
  offered.forEach((level) => {
    const li = ER_LEVELS.indexOf(level);
    const n = ER_PER_LEVEL[level] || 20;
    let exact = 0;
    let maxMs = 0;
    for (let i = 0; i < n; i++) {
      const t0 = performance.now();
      const r = SG.pipeline.run({ variantId: 'diagonalX', difficulty: level, seed: 10000 + 100 * li + i,
        trace: 'summary' }, function () {});
      maxMs = Math.max(maxMs, performance.now() - t0);
      if (r.exact === true) exact++;
    }
    per[level] = { n: n, exact: exact, maxMs: Math.round(maxMs) };
  });
  const total = (levels) => {
    const t = levels.reduce((a, l) => ({ n: a.n + per[l].n, exact: a.exact + per[l].exact }), { n: 0, exact: 0 });
    t.rate = Number((t.exact / t.n).toFixed(4));
    t.passes = t.exact / t.n > 0.85;
    return t;
  };
  return { offered: offered, perLevel: per, withEasy: total(offered),
    withoutEasy: total(offered.filter((l) => l !== 'easy')) };
}

function partB(SG) {
  const results = [];
  CELLS.forEach((cell) => {
    const name = 'B1 variants: ' + cell[0] + ' ' + cell[1] + ' CV4, CV5, CV6';
    let out;
    try {
      out = sweepCell(SG, cell[0], cell[1]);
    } catch (err) {
      results.push({ name: name, status: 'fail', message: err && err.message ? err.message : String(err) });
      return;
    }
    const failed = out.checks.filter((c) => c.status !== 'pass');
    results.push({ name: name, status: failed.length === 0 ? 'pass' : 'fail', detail: out });
  });
  const agg = attempt('B2 extra-regions: diagonalX: most puzzles reach the level that was asked for', () => {
    const out = extraRegionsAggregate(SG);
    check(out.withEasy.passes, 'exact share ' + out.withEasy.exact + '/' + out.withEasy.n + ' is not above 0.85: ' +
      JSON.stringify(out));
    return out;
  });
  results.push(agg);
  return results;
}

function main() {
  const args = {};
  process.argv.slice(2).forEach((a) => {
    const m = /^--([a-z]+)=(.*)$/.exec(a);
    if (!m) args.bad = a;
    else args[m[1]] = m[2];
  });
  if (args.bad || (args.part !== 'A' && args.part !== 'B') || !args.out) {
    process.stderr.write('usage: widened-checks.cjs --part=A|B --out=<new .json>\n');
    return 2;
  }
  const out = path.resolve(args.out);
  if (fs.existsSync(out)) {
    process.stderr.write('refusing to overwrite ' + out + '\n');
    return 2;
  }
  const hash = crypto.createHash('sha256');
  const files = sourceList();
  loadFiles(files, hash);
  const SG = globalThis.SG;
  const t0 = performance.now();
  const results = args.part === 'A' ? partA(SG, hash) : partB(SG);
  const record = {
    tool: 'widened-checks.cjs', part: args.part, node: process.version, engineFiles: files.length,
    sourceHash: hash.digest('hex').slice(0, 16), ms: Math.round(performance.now() - t0), results: results
  };
  fs.writeFileSync(out, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n');
  results.forEach((r) => {
    process.stdout.write(r.status + ' | ' + r.name + (r.message ? ' :: ' + r.message : '') + '\n');
  });
  const failed = results.filter((r) => r.status !== 'pass').length;
  process.stdout.write('part ' + args.part + ': ' + (results.length - failed) + ' passed, ' + failed + ' failed, ' +
    record.ms + ' ms\n');
  return failed === 0 ? 0 : 1;
}

process.exitCode = main();
