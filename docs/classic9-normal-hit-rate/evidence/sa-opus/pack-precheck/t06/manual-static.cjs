#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check for T06 (review 2, completeness of T06-R1): every assertion of the manual (heavy) suites
 * that reads the offers and runs without generating a puzzle, evaluated in this process on the tree as it is, or on
 * the T06 edits served in memory (NODE_OPTIONS=--require ../preload-overlay.cjs, C9N_OVERLAY=<overlay>). File-only:
 * it loads the engine sources (../../probe.cjs) and tests/fixtures/perf-helper.js, builds boards and reads files; it
 * generates, rates and times nothing, and runs no suite.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/manual-static.cjs [--page=<page .md>]
 *
 * --page: the published page to read (default the tree's docs/difficulty-rating/qualification.md; with the edits,
 * O/pack-precheck/t06/qualification-expected.md, the page after step 7). Prints one line per check (`ok` or `FAIL`)
 * and `MANUAL STATIC <n> checks, <k> failed`; exit 0 when none failed, 1 otherwise, 2 for a usage error.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const probe = require('../../probe.cjs');

const args = process.argv.slice(2);
let page = 'docs/difficulty-rating/qualification.md';
for (const a of args) {
  const m = /^--page=(.+)$/.exec(a);
  if (m) page = m[1];
  else {
    console.error('usage: manual-static.cjs [--page=<page .md>]');
    process.exit(2);
  }
}

const SG = probe.loadEngine([]).SG;
const helper = path.join(REPO, 'generator', 'tests', 'fixtures', 'perf-helper.js');
vm.runInThisContext(fs.readFileSync(helper, 'utf8'), { filename: helper });
const tools = SG.fixtures.perfTools;
const D = SG.difficulty;
const LEVELS = D.LEVELS;
const idx = (level) => LEVELS.indexOf(level);
const same = (a, b) => JSON.stringify(Array.from(a)) === JSON.stringify(Array.from(b));

let checks = 0;
let failed = 0;
function report(name, ok, detail) {
  checks++;
  if (!ok) failed++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

function source(rel) {
  return fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/^\uFEFF/, '');
}

/** The value of `var PUBLISHED = ...;` of a manual suite, read from its text (an array or a per-variant map). */
function publishedOf(rel) {
  const text = source(rel);
  const m = /\n {2}var PUBLISHED = (\[[^\]]*\]|\{[\s\S]*?\n {2}\});/.exec(text);
  if (!m) throw new Error('no PUBLISHED in ' + rel);
  return vm.runInNewContext('(' + m[1] + ')');
}

function refusedBy(id) {
  return LEVELS.filter((level) => SG.variants.get(id).difficultySupport.indexOf(level) === -1);
}

/** The pipeline refuses a level before any work: SG.pipeline.normalizeConfig throws difficulty.unsupportedLevel. */
function refusesUpFront(id, level) {
  try {
    SG.pipeline.normalizeConfig({ variantId: id, difficulty: level, seed: 1, trace: 'off' });
  } catch (err) {
    return err instanceof SG.errors.GenerationError && err.code === 'difficulty.unsupportedLevel';
  }
  return false;
}

const support = {};
SG.variants.list().forEach((def) => { support[def.id] = def.difficultySupport.slice(); });
console.log('support: ' + Object.keys(support).map((id) => id + ' ' + support[id].length).join(', ') + '; cells ' +
  Object.keys(support).reduce((n, id) => n + support[id].length, 0));

// difficulty.test.js:114-120, the registry's list and order.
SG.variants.list().forEach((def) => {
  const known = def.difficultySupport.every((level) => LEVELS.indexOf(level) !== -1);
  const order = def.difficultySupport.map(idx);
  report('difficulty:114 ' + def.id + ' support known and in ladder order',
    known && same(order, order.slice().sort((a, b) => a - b)));
});

// difficulty.test.js:300-323, the offers against the published page.
{
  const text = source(page);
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
  report('difficulty:300 the page has one row per variant and level', rows === ids.length * LEVELS.length,
    rows + ' rows, ' + ids.length + ' x ' + LEVELS.length + ' expected (' + page + ')');
  const differ = ids.filter((id) => {
    const published = (offered[id] || []).slice().sort((a, b) => idx(a) - idx(b));
    return !same(SG.variants.get(id).difficultySupport, published);
  });
  report('difficulty:300 every variant offers exactly the levels the page publishes', differ.length === 0,
    differ.length ? 'differ: ' + differ.join(', ') : '');
}

// difficulty.test.js:540-556, the derived floors of Greater-Than and the 9x9 hybrids.
{
  const expected = { veryEasy: 40, easy: 34, normal: 24, hard: 20, expert: 20, master: 17, nightmare: 17, hell1: 17,
    hell2: 17 };
  ['greaterThan', 'diagonalX', 'hyper', 'jigsaw9'].forEach((id) => {
    const board = SG.variants.get(id).build({}, SG.rng.create(1));
    const wrong = SG.variants.get(id).difficultySupport.filter((level) =>
      D.spec(level, board).minClues !== expected[level]).map((level) =>
      level + ' ' + D.spec(level, board).minClues + ' (expected ' + expected[level] + ')');
    report('difficulty:540 ' + id + ' floors of its offered levels', wrong.length === 0, wrong.join('; '));
  });
}

// variants.test.js:139-165 (CV0) and 349-360 (CV7 keys of the levels), every variant.
SG.variants.list().forEach((def) => {
  const problems = [];
  const ranks = def.difficultySupport.map((l) => D.levelIndex(l));
  if (def.difficultySupport.length === 0) problems.push('no level');
  if (!same(ranks, ranks.slice().sort((a, b) => a - b))) problems.push('order');
  if (new Set(def.difficultySupport).size !== def.difficultySupport.length) problems.push('twice');
  const model = def.build({}, SG.rng.create(1).fork('model'));
  LEVELS.forEach((level) => {
    const supported = def.difficultySupport.indexOf(level) !== -1;
    if (D.isSupported(level, model) !== supported) problems.push('isSupported ' + level);
    if (!supported) return;
    const spec = D.spec(level, model);
    if (spec.level !== level) problems.push('spec.level ' + level);
    if (!(Number.isInteger(spec.minClues) && spec.minClues >= 0)) problems.push('minClues ' + level);
    if (!(spec.maxClues >= spec.minClues)) problems.push('maxClues ' + level);
    if (!(spec.minClues <= model.cellCount)) problems.push('minClues > cells ' + level);
    if (!(spec.min < spec.max)) problems.push('band ' + level);
    if (!(spec.allowedTechniques.length > 0)) problems.push('techniques ' + level);
  });
  report('variants CV0 ' + def.id + ' definition and specs of its offered levels', problems.length === 0,
    problems.join('; '));
});
{
  const en = source('generator/js/ui/locale.en.js');
  const vi = source('generator/js/ui/locale.vi.js');
  const needed = new Set();
  Object.keys(support).forEach((id) => support[id].forEach((level) => needed.add('difficulty.' + level)));
  const missing = Array.from(needed).filter((key) => en.indexOf("'" + key + "':") === -1 ||
    vi.indexOf("'" + key + "':") === -1);
  report('variants CV7 the level names of every offered level in both locale packs', missing.length === 0,
    missing.join(', '));
}

// perf.test.js:51-62, the cells of the table against the offers.
{
  const problems = [];
  if (!(tools.cells().length > 40)) problems.push('cells ' + tools.cells().length);
  Object.keys(tools.PERF_TARGETS).forEach((variant) => {
    const offered = SG.variants.get(variant).difficultySupport;
    Object.keys(tools.PERF_TARGETS[variant]).forEach((level) => {
      if (offered.indexOf(level) === -1) problems.push(variant + '/' + level + ' not offered');
    });
    tools.TARGET_LEVELS.forEach((level) => {
      if (offered.indexOf(level) !== -1 && !(tools.PERF_TARGETS[variant][level] > 0)) {
        problems.push(variant + '/' + level + ' without a target');
      }
    });
  });
  report('perf:51 every cell of the table is offered and every offered column has a cell', problems.length === 0,
    problems.join('; '));
}

// The definition and refusal tests of the five suites with a PUBLISHED list.
function definitionCheck(name, rel, id, published, expectedRefused) {
  const okSupport = same(SG.variants.get(id).difficultySupport, published);
  const refused = LEVELS.filter((level) => published.indexOf(level) === -1);
  const notUpFront = refused.filter((level) => !refusesUpFront(id, level));
  let detail = 'refused ' + JSON.stringify(refused);
  let ok = okSupport && notUpFront.length === 0;
  if (expectedRefused !== undefined) {
    ok = ok && same(refused, expectedRefused);
    detail += ', the test expects ' + JSON.stringify(expectedRefused);
  }
  if (!okSupport) detail += '; support ' + JSON.stringify(SG.variants.get(id).difficultySupport);
  if (notUpFront.length) detail += '; not refused up front: ' + notUpFront.join(', ');
  report(name, ok, detail);
}
definitionCheck('jigsaw:219 support equals PUBLISHED and the other levels are refused',
  'generator/tests/manual/jigsaw.test.js', 'jigsaw9', publishedOf('generator/tests/manual/jigsaw.test.js'));
{
  const rel = 'generator/tests/manual/wordoku.test.js';
  const text = source(rel);
  const m = /\n {6}expect\(refused\)\.toEqual\((\[[^\]]*\])\);/.exec(text);
  const title = /it\('(refuses every level that the final qualification does not offer: [^']*)'/.exec(text);
  definitionCheck('wordoku:497/506 support equals PUBLISHED; the refusal test expects the refused levels', rel,
    'wordoku', publishedOf(rel), m ? vm.runInNewContext('(' + m[1] + ')') : null);
  console.log('     wordoku refusal title: ' + (title ? title[1] : 'none'));
}
{
  const rel = 'generator/tests/manual/extra-regions.test.js';
  const published = publishedOf(rel);
  const text = source(rel);
  const perBoard = !Array.isArray(published);
  ['diagonalX', 'hyper'].forEach((id) => {
    definitionCheck('extra-regions:273 ' + id + ' support equals PUBLISHED' + (perBoard ? '[id]' : '') +
      ' and the other levels are refused', rel, id, perBoard ? published[id] : published);
  });
  const uses = text.indexOf('toEqual(PUBLISHED[id])') !== -1 && text.indexOf('PUBLISHED[id].indexOf(level)') !== -1;
  report('extra-regions:273 the test reads the list of its board', perBoard ? uses : true,
    perBoard ? '' : 'one list for both boards');
}
definitionCheck('killer:987 support equals PUBLISHED and the other levels are refused',
  'generator/tests/manual/killer.test.js', 'killer', publishedOf('generator/tests/manual/killer.test.js'));
definitionCheck('greater-than:803/827 support equals PUBLISHED and the other levels are refused',
  'generator/tests/manual/greater-than.test.js', 'greaterThan', publishedOf('generator/tests/manual/greater-than.test.js'));

console.log('MANUAL STATIC ' + checks + ' checks, ' + failed + ' failed');
process.exitCode = failed === 0 ? 0 : 1;
