#!/usr/bin/env node
'use strict';

/*
 * Self-test of check-heavy-result.cjs (task pack classic9-normal-hit-rate, SA-Opus; review 1, findings B3 and B7).
 * File-only: it builds result records (from the retained base record O/gd-normal-reference.json and from the
 * inventories of the pre-check, O/pack-precheck/lists/t03/) in a new folder, runs the checker on each and compares
 * its exit code and classes with the expected ones. It generates, rates and times nothing.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/selftest/heavy-selftest.cjs --out=<new folder>
 *
 * Prints one PASS or FAIL line per case and `HEAVY SELFTEST <p> passed, <f> failed`; exit 0 when none failed.
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const O = 'docs/classic9-normal-hit-rate/evidence/sa-opus';
const TOOL = path.join(REPO, O, 'pack-tools', 'check-heavy-result.cjs');
const outArg = (process.argv.slice(2).find((a) => a.indexOf('--out=') === 0) || '').slice(6);
if (!outArg) throw new Error('usage: heavy-selftest.cjs --out=<new folder>');
const OUT = path.resolve(REPO, outArg);
if (fs.existsSync(OUT)) throw new Error(outArg + ': exists already');
const OUT_REL = path.relative(REPO, OUT).split(path.sep).join('/');
fs.mkdirSync(path.join(OUT, 'res'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'lists'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'checks'), { recursive: true });

const read = (rel) => JSON.parse(fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/^\uFEFF/, ''));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 1).replace(/\n/g, '\r\n') + '\r\n');
const clone = (v) => JSON.parse(JSON.stringify(v));

const BASE = read(O + '/gd-normal-reference.json');
const LIST_GD = read(O + '/pack-precheck/lists/t03/C9N-T03-GD-normal.json');
const LIST_KILLER = read(O + '/pack-precheck/lists/t03/C9N-T03-killer-cv6.json');
const LIST_SAMURAI = read(O + '/pack-precheck/lists/t03/C9N-T03-variants-samurai.json');

/** A complete record of an inventory, every test passing. */
function recordOf(list) {
  const tests = list.tests.map((t) => ({ suite: t.suite, name: t.fullName.split(' > ').pop(), fullName: t.fullName,
    status: 'pass', ms: 1, reason: '', error: null, ordinal: t.ordinal }));
  return { schema: 1, app: list.app, node: list.node, sourceHash: 'selftest', timeFactor: list.timeFactor,
    selection: clone(list.selection), complete: true, sourceStable: true, wallMs: 1,
    results: { total: tests.length, passed: tests.length, failed: 0, skipped: 0, bailed: false, ms: 1, tests: tests,
      suites: [], benches: [] }, registrationErrors: [], argv: [], machine: {} };
}

function recount(rec) {
  const r = rec.results;
  r.total = r.tests.length;
  r.passed = r.tests.filter((t) => t.status === 'pass').length;
  r.failed = r.tests.filter((t) => t.status === 'fail').length;
  r.skipped = r.tests.filter((t) => t.status === 'skip').length;
  return rec;
}

function fail(rec, leafPattern, name, message) {
  const t = rec.results.tests.filter((x) => leafPattern.test(x.name))[0];
  if (!t) throw new Error('no test matches ' + leafPattern);
  t.status = 'fail';
  t.error = { name: name, message: message, stack: name + ': ' + message };
  return recount(rec);
}

function pass(rec, leafPattern) {
  rec.results.tests.filter((x) => leafPattern.test(x.name)).forEach((t) => {
    t.status = 'pass';
    t.error = null;
  });
  return recount(rec);
}

const HIT = /^hits the requested level/;
const MEDIAN = /\(median time\)$/;
const cases = [];
function add(name, label, list, record, exit, classes, note) {
  cases.push({ name: name, label: label, list: list, record: record, exit: exit, classes: classes, note: note });
}

add('the retained base record (83 of 100, 326 ms)', 'C9N-T03-GD-normal', LIST_GD, clone(BASE), 1,
  ['availability', 'timing'], 'the S-AV14 assertion blocks; the median is timing');
add('every test passed', 'C9N-T03-GD-normal', LIST_GD, pass(pass(clone(BASE), HIT), MEDIAN), 0, []);
add('only the median failed', 'C9N-T03-GD-normal', LIST_GD, pass(clone(BASE), HIT), 10, ['timing']);
add('a TypeError in a timing test is a contract failure', 'C9N-T03-GD-normal', LIST_GD,
  fail(pass(clone(BASE), HIT), MEDIAN, 'TypeError', 'Cannot read properties of undefined (reading \'length\')'), 1,
  ['contract']);
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.complete = false;
  add('complete false with no failed test', 'C9N-T03-GD-normal', LIST_GD, rec, 1, [], 'integrity');
})();
add('a missing result record', 'C9N-T03-GD-normal', LIST_GD, undefined, 1, [], 'integrity');
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.results.tests.push(clone(rec.results.tests[0]));
  add('a test twice (duplicate ordinal)', 'C9N-T03-GD-normal', LIST_GD, recount(rec), 1, [], 'integrity');
})();
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.results.tests.splice(3, 1);
  recount(rec);
  rec.selection.count = rec.results.tests.length;
  add('an omitted test', 'C9N-T03-GD-normal', LIST_GD, rec, 1, [], 'integrity');
})();
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.results.tests[2].status = 'skip';
  add('a skipped test', 'C9N-T03-GD-normal', LIST_GD, recount(rec), 1, ['skipped']);
})();
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.sourceStable = false;
  add('sourceStable false', 'C9N-T03-GD-normal', LIST_GD, rec, 1, [], 'integrity');
})();
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.timeFactor = 3;
  add('another time factor', 'C9N-T03-GD-normal', LIST_GD, rec, 1, [], 'integrity');
})();
(function () {
  const rec = pass(pass(clone(BASE), HIT), MEDIAN);
  rec.registrationErrors = [{ file: 'x', message: 'boom' }];
  add('a registration error', 'C9N-T03-GD-normal', LIST_GD, rec, 1, [], 'integrity');
})();
add('Killer CV6 over its budget', 'C9N-T03-killer-cv6', LIST_KILLER,
  fail(recordOf(LIST_KILLER), /^CV6: the 95th/, 'Error', 'normal: p95 12000 ms >= 10850 (x2)'), 10, ['timing']);
add('Killer CV6 with another error', 'C9N-T03-killer-cv6', LIST_KILLER,
  fail(recordOf(LIST_KILLER), /^CV6: the 95th/, 'Error', 'expected 3 to have length 4'), 1, ['contract']);
add('variants CV6 soft over the sanity limit', 'C9N-T03-variants-samurai', LIST_SAMURAI,
  fail(recordOf(LIST_SAMURAI), /^CV6 soft/, 'Error', 'samurai hard seed 12: 65000 ms'), 10, ['timing']);
add('variants CV3 with no hit', 'C9N-T03-variants-samurai', LIST_SAMURAI,
  fail(recordOf(LIST_SAMURAI), /^CV3 hard:/, 'Error', 'samurai hard: none of 2 puzzles hit it'), 10, ['availability']);
add('variants CV3 with a wrong warning', 'C9N-T03-variants-samurai', LIST_SAMURAI,
  fail(recordOf(LIST_SAMURAI), /^CV3 hard:/, 'AssertionError', 'expected true to be false'), 1, ['contract']);
add('variants CV4 invariant failure', 'C9N-T03-variants-samurai', LIST_SAMURAI,
  fail(recordOf(LIST_SAMURAI), /^CV4 /, 'Error', 'samurai hard seed 12: not unique (I1)'), 1, ['contract']);
// Review 1, second pass, B7: a JSON root that is not an object is no record and no inventory (distinct labels: the
// writer below keeps one inventory file per label).
[null, false, 0, ''].forEach((value, i) => {
  add('a non-object result: ' + JSON.stringify(value), 'ROOT-RESULT-' + i, LIST_GD, value, 1, [], 'integrity');
  add('a non-object inventory: ' + JSON.stringify(value), 'ROOT-LIST-' + i, value,
    pass(pass(clone(BASE), HIT), MEDIAN), 1, [], 'integrity');
});
// A complete run of no test is no pass: an inventory and a record of zero tests.
(function () {
  const list = clone(LIST_GD);
  list.tests = [];
  list.selection.count = 0;
  add('an inventory and a record of no test', 'EMPTY-LIST', list, recordOf(list), 1, [], 'integrity');
})();

const manifest = { families: [{ id: 'SELF', cwd: 'generator', locked: true, invocations: [] }] };
cases.forEach((c, i) => {
  const label = c.label;
  const file = 'case-' + (i + 1) + '.json';
  manifest.families[0].invocations.push({ label: label, argv: ['tests/node-runner.js',
    '--results=../' + OUT_REL + '/res/' + file], exitCodes: [0, 1], boundSeconds: 30 });
  if (c.record !== undefined) write(path.join(OUT, 'res', file), c.record);
  const listFile = path.join(OUT, 'lists', label + '.json');
  if (!fs.existsSync(listFile)) write(listFile, c.list);
});
write(path.join(OUT, 'manifest.json'), manifest);

let passed = 0;
let failed = 0;
function report(ok, text) {
  if (ok) passed++; else failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + text);
}
function run(args) {
  const r = cp.spawnSync(process.execPath, [TOOL].concat(args), { cwd: REPO, encoding: 'utf8' });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

cases.forEach((c, i) => {
  const outFile = OUT_REL + '/checks/case-' + (i + 1) + '.json';
  const r = run(['--manifest=' + OUT_REL + '/manifest.json', '--family=SELF', '--index=' + (i + 1), '--out=' + outFile,
    '--lists=' + OUT_REL + '/lists']);
  const rec = fs.existsSync(path.join(REPO, outFile)) ? read(outFile) : null;
  const classes = rec ? rec.failures.map((f) => f.cls).sort() : null;
  const okClasses = rec !== null && JSON.stringify(classes) === JSON.stringify(c.classes.slice().sort());
  const okIntegrity = c.note === 'integrity' ? rec !== null && rec.integrity.length > 0 : rec !== null && rec.integrity.length === 0;
  report(r.status === c.exit && okClasses && okIntegrity, c.name + ': exit ' + r.status + ' (expected ' + c.exit +
    '), classes ' + JSON.stringify(classes) + (rec && rec.integrity.length ? ', integrity: ' + rec.integrity[0] : '') +
    ' | ' + r.out.trim());
});
(function () {
  const sav = read(OUT_REL + '/checks/case-1.json').failures.filter((f) => f.sav14);
  report(sav.length === 1 && sav[0].blocking === true && sav[0].numbers.measured === 83,
    'the S-AV14 assertion is marked blocking with its numbers (83 against 90)');
})();
(function () {
  const r = run(['--manifest=' + OUT_REL + '/manifest.json', '--family=NONE', '--index=1', '--out=' + OUT_REL + '/checks/x.json']);
  report(r.status === 2, 'an unknown family is a usage error: exit ' + r.status);
  const again = run(['--manifest=' + OUT_REL + '/manifest.json', '--family=SELF', '--index=1', '--out=' + OUT_REL +
    '/checks/case-1.json', '--lists=' + OUT_REL + '/lists']);
  report(again.status === 2, 'an existing --out is a usage error: exit ' + again.status);
})();
console.log('HEAVY SELFTEST ' + passed + ' passed, ' + failed + ' failed');
process.exitCode = failed === 0 ? 0 : 1;
