#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check for T06 option (a) (Q-c9n-pub-1), file-only: the result gate check-heavy-result.cjs on the
 * family MANUAL-T06 of the draft amendment, with synthetic `--results` records written from the seven inventories of
 * the preflight (lists/), in a scratch folder (a copy of the amendment whose --results paths point there). No test
 * runs, no puzzle. Scenarios: every test passes; the three CV6 checks fail (timing, exit 10); the Jigsaw per-level hit
 * rate fails (an I5 assertion: contract, exit 1, no integrity problem, so the loop of option (a) goes on); a CV3 level
 * of the sweep without a hit (availability, exit 10); an incomplete record (integrity, exit 1: the loop stops).
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/option-a/gate-sim.cjs
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const HERE = path.relative(REPO, __dirname).split(path.sep).join('/');
const gate = require('../../../pack-tools/check-heavy-result.cjs');
const SCRATCH = HERE + '/scratch-gate';
if (fs.existsSync(path.join(REPO, SCRATCH))) throw new Error(SCRATCH + ' exists already');

const draft = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest', 'run-manifest.json'), 'utf8'));
const fam = draft.families.find((f) => f.id === 'MANUAL-T06');

function scenario(name, edit) {
  const dir = SCRATCH + '/' + name;
  fs.mkdirSync(path.join(REPO, dir, 'manual'), { recursive: true });
  const copy = JSON.parse(JSON.stringify(draft));
  copy.families[0].invocations.forEach((inv) => {
    inv.argv = inv.argv.map((a) => (/^--results=/.test(a)
      ? '--results=../' + dir + '/manual/' + path.basename(a.slice('--results='.length)) : a));
  });
  fs.writeFileSync(path.join(REPO, dir, 'run-manifest.json'), JSON.stringify(copy, null, 1));
  const lines = [];
  copy.families[0].invocations.forEach((inv, i) => {
    const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'lists', inv.label + '.json'), 'utf8'));
    const tests = list.tests.map((t) => ({ suite: t.suite, name: t.fullName.split(' > ').pop(), fullName: t.fullName,
      status: 'pass', ms: 1, reason: '', error: null, ordinal: t.ordinal }));
    const record = { schema: list.schema, app: list.app, timeFactor: 2, selection: list.selection, complete: true,
      sourceStable: true, registrationErrors: [], results: { total: 0, passed: 0, failed: 0, skipped: 0, bailed: false,
        ms: 1, tests: tests, suites: [], benches: [] } };
    edit(inv, record);
    const r = record.results;
    r.total = r.tests.length;
    r.passed = r.tests.filter((t) => t.status === 'pass').length;
    r.failed = r.tests.filter((t) => t.status === 'fail').length;
    r.skipped = r.tests.filter((t) => t.status === 'skip').length;
    const file = path.join(REPO, 'generator', inv.argv.find((a) => /^--results=/.test(a)).slice('--results='.length));
    fs.writeFileSync(file, JSON.stringify(record, null, 1));
    const out = gate.check({ manifest: dir + '/run-manifest.json', family: 'MANUAL-T06', index: i + 1,
      lists: HERE + '/lists', timeFactor: 2 });
    const cls = out.failures.map((f) => f.cls + (f.blocking ? ' blocking' : '') + ' :: ' + f.fullName.split(' > ').pop()
      .slice(0, 40) + ' :: ' + f.message);
    lines.push('  ' + (i + 1) + ' ' + inv.label + ': exit ' + out.exit + ' (' + out.status + '; ' + out.tests + ' tests' +
      (out.integrity.length ? '; integrity: ' + out.integrity.join('; ') : '') + ')' + (cls.length ? ' ' + cls.join(' | ') : ''));
  });
  console.log(name + ':');
  lines.forEach((l) => console.log(l));
}

function fail(record, leafStart, error) {
  const t = record.results.tests.find((x) => x.name.indexOf(leafStart) === 0);
  if (!t) throw new Error('no test ' + leafStart);
  t.status = 'fail';
  t.error = error;
}

scenario('all-pass', () => {});
scenario('cv6-fail', (inv, record) => {
  const limits = { 'C9N-T06-extra-regions-diagonalX-easy': ['812.4', '400'], 'C9N-T06-jigsaw-expert': ['9411.2', '1800'],
    'C9N-T06-wordoku-normal': ['1003.7', '500'] };
  if (limits[inv.label]) {
    fail(record, 'CV6:', { name: 'AssertionError', message: 'expected ' + limits[inv.label][0] + ' to be < ' +
      limits[inv.label][1] });
  }
});
scenario('jigsaw-hit-rate-fail', (inv, record) => {
  if (inv.label === 'C9N-T06-jigsaw-expert') {
    fail(record, 'I5:', { name: 'AssertionError', message: 'expected 0.85 to be >= 0.9' });
  }
});
scenario('cv3-no-hit', (inv, record) => {
  if (inv.label === 'C9N-T06-variants-jigsaw9-expert') {
    fail(record, 'CV3 expert:', { name: 'Error', message: 'jigsaw9 expert: none of 3 puzzles hit it' });
  }
});
scenario('incomplete', (inv, record) => {
  if (inv.label === 'C9N-T06-wordoku-normal') record.complete = false;
});
fs.rmSync(path.join(REPO, SCRATCH), { recursive: true, force: true });
console.log('scratch removed: ' + !fs.existsSync(path.join(REPO, SCRATCH)));
