#!/usr/bin/env node
'use strict';

/*
 * The result gate of one heavy invocation of task T03 (task pack classic9-normal-hit-rate; review 1, finding B3).
 * Written by SA-Opus (pack author). File-only: it reads the manifest, the `--results` record the invocation wrote and
 * the inventory T01 listed for it, and writes only its --out file; it generates, rates and times nothing.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs --manifest=<M>
 *        --family=<id> --index=<1-based n> --out=<new .json> [--lists=<dir>] [--time-factor=<n>]
 *
 * Paths are relative to Q:\git\sudoku. The result path is the `--results=` argument of the invocation (relative to
 * the family's working folder); the inventory is <lists>/<label>.json (default
 * docs/classic9-normal-hit-rate/evidence/T01/lists, written by T01 with `--list-tests` and the same selectors).
 *
 * Integrity (blocking): the record and the inventory exist, parse and are JSON objects (review 1, second pass, B7:
 * `null`, `false`, `0` or `""` is not a record); the inventory lists at least one test; `complete` and
 * `sourceStable` are true; no registration error; not bailed; the time factor is the declared one (default 2:
 * neither SG_TIME_FACTOR nor CI set) and the inventory's; the selection equals the inventory's; the tests are exactly
 * the inventory's (suite, ordinal, fullName), none missing, extra or twice; every status is pass, fail or skip and
 * the counts agree. The source hash is not compared (T01 listed the tests on the base source): the logical inventory
 * is.
 *
 * Classes of a test that did not pass (only on a record without integrity problems):
 *   timing        an AssertionError `expected <x> to be < <y>` or `<= <y>` (finite numbers) of a test whose name starts
 *                 with `CV6:` or ends with `(median time)`; the Error `<level>: p95 <n> ms >= <limit> (x<factor>)` of
 *                 Killer's CV6 test; the Error `<variant> <level> seed <n>: <ms> ms` of the variants' `CV6 soft` test
 *   availability  the AssertionError `expected <x> to be >= <y>` of `hits the requested level in at least 90 % of the
 *                 puzzles`; the AssertionError `expected <x> to be <= <y>` of the confusion-matrix test; the Error
 *                 `<variant> <level>: none of <n> puzzles hit it` of a `CV3 <level>` test
 *   skipped       a skipped test (no outcome)
 *   contract      every other failure, whatever the name of its test
 * The S-AV14 assertion (`… > normal > hits the requested level in at least 90 % of the puzzles` of the classic9
 * batches) is blocking even as `availability`: it contradicts the identity of T02b.
 *
 * Prints one line `HEAVY <label>: …` and exits 0 (complete, every test passed), 10 (complete, numerical failures
 * only: timing or availability, none blocking), 1 (a blocking result: integrity, contract, skipped or the S-AV14
 * assertion) or 2 (usage: a wrong argument, family, index or an existing --out). The --out record holds every
 * problem and every failure with its class.
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const S_AV14 = 'difficulty > digger.generate: classic9 puzzles per level (hit rate, invariants I1-I7, time) > ' +
  'normal > hits the requested level in at least 90 % of the puzzles';
const NUM = '(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)';
const LESS = new RegExp('^expected ' + NUM + ' to be (<|<=) ' + NUM + '$');
const AT_LEAST = new RegExp('^expected ' + NUM + ' to be >= ' + NUM + '$');
const AT_MOST = new RegExp('^expected ' + NUM + ' to be <= ' + NUM + '$');
const KILLER_CV6 = new RegExp('^(\\w+): p95 ' + NUM + ' ms >= ' + NUM + ' \\(x' + NUM + '\\)$');
const SOFT_CV6 = new RegExp('^(\\S+) (\\S+) seed (\\d+): ' + NUM + ' ms$');
const NO_HIT = /^(\S+) (\S+): none of (\d+) puzzles hit it$/;
const KILLER_CV6_NAME = 'CV6: the 95th percentile of the generation time stays inside the killer row of design.md 9.1';
const SOFT_CV6_NAME = 'CV6 soft: generation never hangs (milestones: perf.test.js)';
const HIT_NAME = 'hits the requested level in at least 90 % of the puzzles';
const CONFUSION_NAME = 'is a confusion matrix with its diagonal as the most common cell of every row';

function usage(message) {
  const err = new Error(message);
  err.usage = true;
  return err;
}

function parse(argv) {
  const opts = { manifest: null, family: null, index: null, out: null,
    lists: 'docs/classic9-normal-hit-rate/evidence/T01/lists', timeFactor: 2 };
  argv.forEach((arg) => {
    let m;
    if ((m = /^--manifest=(.+)$/.exec(arg))) opts.manifest = m[1];
    else if ((m = /^--family=(.+)$/.exec(arg))) opts.family = m[1];
    else if ((m = /^--index=(\d+)$/.exec(arg))) opts.index = Number(m[1]);
    else if ((m = /^--out=(.+)$/.exec(arg))) opts.out = m[1];
    else if ((m = /^--lists=(.+)$/.exec(arg))) opts.lists = m[1];
    else if ((m = /^--time-factor=(\d+(?:\.\d+)?)$/.exec(arg))) opts.timeFactor = Number(m[1]);
    else throw usage('unknown argument ' + arg);
  });
  if (!opts.manifest || !opts.family || !opts.index || !opts.out) {
    throw usage('usage: check-heavy-result.cjs --manifest=<M> --family=<id> --index=<n> --out=<new .json>');
  }
  return opts;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function readObject(file, label, problems) {
  try {
    const value = readJson(file);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      problems.push(label + ' must be a JSON object');
      return null;
    }
    return value;
  } catch (err) {
    problems.push(label + ' does not parse: ' + err.message);
    return null;
  }
}

function canon(value) {
  if (Array.isArray(value)) return '[' + value.map(canon).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canon(value[k])).join(',') + '}';
  }
  return JSON.stringify(value === undefined ? null : value);
}

function finite(...texts) {
  return texts.every((t) => Number.isFinite(Number(t)));
}

function leafOf(test) {
  return typeof test.name === 'string' ? test.name : String(test.fullName || '').split(' > ').pop();
}

/** The class of a failed test from its name and its error: 'timing', 'availability' or 'contract'. */
function classOf(test) {
  const leaf = leafOf(test);
  const name = test.error && typeof test.error.name === 'string' ? test.error.name : '';
  const message = test.error && typeof test.error.message === 'string' ? test.error.message.split('\n')[0] : '';
  let m;
  if (name === 'AssertionError' && (/^CV6:/.test(leaf) || /\(median time\)$/.test(leaf)) &&
    (m = LESS.exec(message)) && finite(m[1], m[3])) {
    return { cls: 'timing', numbers: { measured: Number(m[1]), limit: Number(m[3]), relation: m[2] } };
  }
  if (name === 'Error' && leaf === KILLER_CV6_NAME && (m = KILLER_CV6.exec(message)) && finite(m[2], m[3], m[4])) {
    return { cls: 'timing', numbers: { level: m[1], measured: Number(m[2]), limit: Number(m[3]), factor: Number(m[4]) } };
  }
  if (name === 'Error' && leaf === SOFT_CV6_NAME && (m = SOFT_CV6.exec(message)) && finite(m[4])) {
    return { cls: 'timing', numbers: { variant: m[1], level: m[2], seed: Number(m[3]), measured: Number(m[4]) } };
  }
  if (name === 'AssertionError' && leaf === HIT_NAME && (m = AT_LEAST.exec(message)) && finite(m[1], m[2])) {
    return { cls: 'availability', numbers: { measured: Number(m[1]), limit: Number(m[2]), relation: '>=' } };
  }
  if (name === 'AssertionError' && leaf === CONFUSION_NAME && (m = AT_MOST.exec(message)) && finite(m[1], m[2])) {
    return { cls: 'availability', numbers: { measured: Number(m[1]), limit: Number(m[2]), relation: '<=' } };
  }
  if (name === 'Error' && /^CV3 /.test(leaf) && (m = NO_HIT.exec(message))) {
    return { cls: 'availability', numbers: { variant: m[1], level: m[2], puzzles: Number(m[3]), hits: 0 } };
  }
  return { cls: 'contract', numbers: null };
}

function check(opts) {
  const manifestPath = path.resolve(REPO, opts.manifest);
  if (!fs.existsSync(manifestPath)) throw usage('no manifest ' + opts.manifest);
  const manifest = readJson(manifestPath);
  const family = (manifest.families || []).filter((f) => f.id === opts.family)[0];
  if (!family) throw usage('no family ' + opts.family + ' in ' + opts.manifest);
  const inv = family.invocations[opts.index - 1];
  if (!inv) throw usage('no invocation ' + opts.index + ' in ' + opts.family);
  const resultsArg = (inv.argv || []).filter((a) => /^--results=/.test(a))[0];
  if (!resultsArg) throw usage(inv.label + ' writes no --results record');
  const cwd = family.cwd === '.' ? REPO : path.join(REPO, family.cwd);
  const resultsPath = path.resolve(cwd, resultsArg.slice('--results='.length));
  const listPath = path.resolve(REPO, opts.lists, inv.label + '.json');
  const integrity = [];
  const failures = [];
  let record = null;
  let list = null;
  if (!fs.existsSync(listPath)) integrity.push('no inventory ' + rel(listPath));
  else list = readObject(listPath, 'the inventory', integrity);
  if (!fs.existsSync(resultsPath)) integrity.push('no results record ' + rel(resultsPath));
  else record = readObject(resultsPath, 'the results record', integrity);
  let total = null;
  if (record && list) {
    const r = record.results || {};
    if (list.complete !== true) integrity.push('the inventory is not complete');
    if (!Array.isArray(list.tests) || list.tests.length === 0) integrity.push('the inventory lists no tests');
    if (record.complete !== true) integrity.push('complete is ' + JSON.stringify(record.complete));
    if (record.sourceStable !== true) integrity.push('sourceStable is ' + JSON.stringify(record.sourceStable));
    if (!Array.isArray(record.registrationErrors) || record.registrationErrors.length > 0) {
      integrity.push('registration errors: ' + JSON.stringify(record.registrationErrors));
    }
    if (r.bailed !== false) integrity.push('bailed is ' + JSON.stringify(r.bailed));
    if (record.timeFactor !== opts.timeFactor || list.timeFactor !== opts.timeFactor) {
      integrity.push('time factor ' + JSON.stringify(record.timeFactor) + ' (inventory ' + JSON.stringify(list.timeFactor) +
        '), not the declared ' + opts.timeFactor);
    }
    if (canon(record.selection) !== canon(list.selection)) {
      integrity.push('selection ' + canon(record.selection) + ' is not the inventory\'s ' + canon(list.selection));
    }
    const tests = Array.isArray(r.tests) ? r.tests : [];
    if (!Array.isArray(r.tests)) integrity.push('results.tests is not an array');
    total = tests.length;
    const want = new Map();
    (Array.isArray(list.tests) ? list.tests : []).forEach((t) => want.set(t.suite + '#' + t.ordinal, t.fullName));
    const seen = new Map();
    const names = new Set();
    tests.forEach((t) => {
      const key = t.suite + '#' + t.ordinal;
      if (seen.has(key)) integrity.push('test ' + key + ' appears twice');
      seen.set(key, t.fullName);
      if (names.has(t.fullName)) integrity.push('test name appears twice: ' + t.fullName);
      names.add(t.fullName);
      if (!want.has(key)) integrity.push('extra test ' + key + ' ' + t.fullName);
      else if (want.get(key) !== t.fullName) {
        integrity.push('test ' + key + ' is ' + t.fullName + ', the inventory says ' + want.get(key));
      }
      if (['pass', 'fail', 'skip'].indexOf(t.status) === -1) integrity.push('status ' + JSON.stringify(t.status) + ' of ' + key);
    });
    want.forEach((fullName, key) => { if (!seen.has(key)) integrity.push('missing test ' + key + ' ' + fullName); });
    const counted = { pass: 0, fail: 0, skip: 0 };
    tests.forEach((t) => { if (t.status in counted) counted[t.status]++; });
    if (r.total !== tests.length || r.passed !== counted.pass || r.failed !== counted.fail || r.skipped !== counted.skip) {
      integrity.push('counts total ' + r.total + ', passed ' + r.passed + ', failed ' + r.failed + ', skipped ' + r.skipped +
        ' do not match the ' + tests.length + ' tests (' + counted.pass + ' pass, ' + counted.fail + ' fail, ' +
        counted.skip + ' skip)');
    }
    if (record.selection && record.selection.count !== tests.length) {
      integrity.push('the selection counts ' + record.selection.count + ' tests, the record has ' + tests.length);
    }
    if (integrity.length === 0) {
      tests.filter((t) => t.status !== 'pass').forEach((t) => {
        const message = t.error && typeof t.error.message === 'string' ? t.error.message.split('\n')[0] : (t.reason || '');
        if (t.status === 'skip') {
          failures.push({ cls: 'skipped', blocking: true, fullName: t.fullName, error: null, message: message });
          return;
        }
        const c = classOf(t);
        const sav14 = t.fullName === S_AV14;
        failures.push({ cls: c.cls, blocking: c.cls === 'contract' || sav14, sav14: sav14, fullName: t.fullName,
          error: t.error && t.error.name ? t.error.name : null, message: message, numbers: c.numbers });
      });
    }
  }
  const blocking = integrity.length > 0 || failures.some((f) => f.blocking);
  const exit = blocking ? 1 : failures.length > 0 ? 10 : 0;
  return {
    schema: 'c9n-heavy-check-1',
    tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs',
    family: opts.family, index: opts.index, label: inv.label,
    results: path.relative(REPO, resultsPath).split(path.sep).join('/'),
    inventory: path.relative(REPO, listPath).split(path.sep).join('/'),
    timeFactor: opts.timeFactor, tests: total, integrity: integrity, failures: failures,
    status: exit === 0 ? 'pass' : exit === 10 ? 'numerical' : 'blocking', exit: exit
  };
}

function main(argv) {
  const opts = parse(argv);
  const outPath = path.resolve(REPO, opts.out);
  if (fs.existsSync(outPath)) throw usage(opts.out + ': exists already');
  const out = check(opts);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n', { flag: 'wx' });
  const counts = {};
  out.failures.forEach((f) => { counts[f.cls] = (counts[f.cls] || 0) + 1; });
  const text = Object.keys(counts).sort().map((k) => k + ' ' + counts[k]).join(', ');
  if (out.exit === 0) console.log('HEAVY ' + out.label + ': pass (' + out.tests + ' tests)');
  else if (out.exit === 10) console.log('HEAVY ' + out.label + ': numerical failures only (' + text + ')');
  else {
    const why = out.integrity.length > 0 ? out.integrity.length + ' integrity problem(s): ' + out.integrity[0]
      : text + (out.failures.some((f) => f.sav14) ? '; the S-AV14 assertion failed' : '');
    console.log('HEAVY ' + out.label + ': BLOCKING (' + why + ')');
  }
  return out.exit;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(err.usage ? err.message : String(err && err.stack || err));
    process.exitCode = 2;
  }
}

module.exports = { classOf: classOf, check: check };
