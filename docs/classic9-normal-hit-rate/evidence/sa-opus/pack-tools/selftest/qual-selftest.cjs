#!/usr/bin/env node
'use strict';

/*
 * Self-test of check-qualification-cell.cjs (task pack classic9-normal-hit-rate, SA-Opus; review 1, findings B4
 * and B7). File-only: it copies shards of the retained record of improve-generating-v5 T22b, changes some of them in
 * memory (a returned puzzle marked invalid, an unexpected error, a wrong job count, a root that is not an object, …),
 * recomputes their summaries with the unchanged helper `decide` where the case needs a consistent summary, and runs
 * the checker on each. It generates, rates and times nothing.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/selftest/qual-selftest.cjs --out=<new folder>
 *
 * Prints one PASS or FAIL line per case and `QUALIFICATION SELFTEST <p> passed, <f> failed`; exit 0 when none failed.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const O = 'docs/classic9-normal-hit-rate/evidence/sa-opus';
const TOOL = path.join(REPO, O, 'pack-tools', 'check-qualification-cell.cjs');
const T22B = 'generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells';
const outArg = (process.argv.slice(2).find((a) => a.indexOf('--out=') === 0) || '').slice(6);
if (!outArg) throw new Error('usage: qual-selftest.cjs --out=<new folder>');
const OUT = path.resolve(REPO, outArg);
if (fs.existsSync(OUT)) throw new Error(outArg + ': exists already');
const OUT_REL = path.relative(REPO, OUT).split(path.sep).join('/');
fs.mkdirSync(path.join(OUT, 'cells'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'checks'), { recursive: true });

const read = (rel) => JSON.parse(fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/^\uFEFF/, ''));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 1).replace(/\n/g, '\r\n') + '\r\n');
const clone = (v) => JSON.parse(JSON.stringify(v));
const sandbox = vm.createContext({});
const recordsFile = path.join(REPO, 'generator', 'tests', 'fixtures', 'qualification-records.js');
vm.runInContext(fs.readFileSync(recordsFile, 'utf8').replace(/^\uFEFF/, ''), sandbox);
const lib = vm.runInContext('SG.fixtures.qualificationRecords', sandbox);

function resummarize(shard) {
  const cell = shard.cells[0];
  cell.summary = JSON.parse(JSON.stringify(lib.decide({ done: cell.requests, budget: cell.budget,
    stopped: cell.summary.stopped }, false)));
  return shard;
}

const NORMAL = read(T22B + '/classic9-normal.json');
const HELL1 = read(T22B + '/mega16-hell1.json');
const EASY = read(T22B + '/classic9-easy.json');
const firstMiss = (shard) => shard.cells[0].requests.filter((r) => r.hit === false && r.error === undefined)[0];
const firstHit = (shard) => shard.cells[0].requests.filter((r) => r.hit === true)[0];

const cases = [];
function add(name, variant, level, shard, exit, expect) {
  cases.push({ name: name, variant: variant, level: level, shard: shard, exit: exit, expect: expect });
}
add('the retained classic9 normal cell (offered, 36 of 40)', 'classic9', 'normal', clone(NORMAL), 0,
  (r) => r.summary.verdict === 'offered' && r.summary.hits === 36);
add('the retained mega16 hell1 cell (nine budget.exceeded: bounded misses)', 'mega16', 'hell1', clone(HELL1), 0,
  (r) => r.errors['budget.exceeded'] === 9);
(function () {
  const s = clone(NORMAL);
  firstMiss(s).valid = false;
  resummarize(s);
  add('a returned invalid puzzle under an unchanged offered verdict (36 of 40)', 'classic9', 'normal', s, 1,
    (r) => r.summary.verdict === 'offered' && r.summary.invalid === 1 && r.contract.length === 1 &&
      r.integrity.length === 0);
})();
(function () {
  const s = clone(NORMAL);
  firstMiss(s).solved = false;
  resummarize(s);
  add('a returned puzzle without a complete proof', 'classic9', 'normal', s, 1,
    (r) => r.contract.length === 1 && r.integrity.length === 0);
})();
(function () {
  const s = clone(NORMAL);
  const m = firstMiss(s);
  m.exact = true;
  m.approximate = true;
  resummarize(s);
  add('an exact request with the approximate warning', 'classic9', 'normal', s, 1,
    (r) => r.contract.length === 1 && r.integrity.length === 0);
})();
(function () {
  const s = clone(NORMAL);
  const r0 = firstMiss(s);
  ['valid', 'solved', 'approximate', 'exact', 'achieved', 'score'].forEach((k) => { delete r0[k]; });
  r0.error = 'digger.noRatedPuzzle';
  resummarize(s);
  add('an unexpected error code', 'classic9', 'normal', s, 1,
    (r) => r.unexpectedErrors.length === 1 && r.integrity.length === 0);
})();
(function () {
  const s = clone(NORMAL);
  s.machine.jobs = 2;
  add('a shard of another job count', 'classic9', 'normal', s, 1, (r) => r.integrity.length > 0);
})();
(function () {
  const s = clone(NORMAL);
  s.cells[0].summary.hits = 37;
  add('a summary that its requests do not give', 'classic9', 'normal', s, 1,
    (r) => r.integrity.some((p) => /checkCell: summary\.hits/.test(p)));
})();
add('the shard of another cell', 'classic9', 'normal', clone(EASY), 1, (r) => r.integrity.length > 0);
add('a missing shard', 'classic9', 'normal', undefined, 1, (r) => r.integrity.length > 0);
// Review 1, second pass, B7: a JSON root that is not an object is no shard.
[null, false, 0, ''].forEach((value) => {
  add('a non-object shard: ' + JSON.stringify(value), 'classic9', 'normal', value, 1,
    (r) => r.integrity.length > 0 && r.summary === null);
});

const manifest = { families: [{ id: 'Q-T04', cwd: 'generator', locked: true, pool: 'qualification', invocations: [] }] };
cases.forEach((c, i) => {
  const file = 'case-' + (i + 1) + '.json';
  manifest.families[0].invocations.push({ label: 'C9N-T04-' + c.variant + '-' + c.level, exitCodes: [0],
    argv: ['tests/qualify.js', '--variant=' + c.variant, '--level=' + c.level, '--jobs=4', '--quiet',
      '--json=../' + OUT_REL + '/cells/' + file], boundSeconds: 100 });
  if (c.shard !== undefined) write(path.join(OUT, 'cells', file), c.shard);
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
  const r = run(['--manifest=' + OUT_REL + '/manifest.json', '--index=' + (i + 1), '--out=' + outFile]);
  const rec = fs.existsSync(path.join(REPO, outFile)) ? read(outFile) : null;
  report(r.status === c.exit && rec !== null && c.expect(rec), c.name + ': exit ' + r.status + ' (expected ' + c.exit +
    ') | ' + r.out.trim());
});
(function () {
  const r = run(['--manifest=' + OUT_REL + '/manifest.json', '--index=99', '--out=' + OUT_REL + '/checks/x.json']);
  report(r.status === 2, 'an index outside the family is a usage error: exit ' + r.status);
  const again = run(['--manifest=' + OUT_REL + '/manifest.json', '--index=1', '--out=' + OUT_REL + '/checks/case-1.json']);
  report(again.status === 2, 'an existing --out is a usage error: exit ' + again.status);
})();
(function () {
  // every one of the 135 retained shards of T22b passes the gate (no invalid puzzle, only budget.exceeded errors)
  const all = read('generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json').cells;
  const m2 = { families: [{ id: 'Q-T04', cwd: 'generator', locked: true, pool: 'qualification',
    invocations: all.map((c) => ({ label: 'C9N-T04-' + c.variant + '-' + c.level, exitCodes: [0], boundSeconds: 100,
      argv: ['tests/qualify.js', '--variant=' + c.variant, '--level=' + c.level, '--jobs=4', '--quiet',
        '--json=tests/artifacts/improve-generating-v5/evidence/T22b/cells/' + c.variant + '-' + c.level + '.json'] })) }] };
  write(path.join(OUT, 'manifest-t22b.json'), m2);
  fs.mkdirSync(path.join(OUT, 'checks-t22b'), { recursive: true });
  let ok = 0;
  const bad = [];
  all.forEach((c, i) => {
    const r = run(['--manifest=' + OUT_REL + '/manifest-t22b.json', '--index=' + (i + 1), '--out=' + OUT_REL +
      '/checks-t22b/' + c.variant + '-' + c.level + '.json']);
    if (r.status === 0) ok++; else bad.push(c.variant + '/' + c.level + ' exit ' + r.status + ': ' + r.out.trim());
  });
  report(ok === 135, 'the 135 retained T22b shards pass the gate: ' + ok + ' of ' + all.length +
    (bad.length ? '; first problem: ' + bad[0] : ''));
})();
console.log('QUALIFICATION SELFTEST ' + passed + ' passed, ' + failed + ' failed');
process.exitCode = failed === 0 ? 0 : 1;
