#!/usr/bin/env node
'use strict';

/*
 * Builds the priced manifest amendment of task T06, option (a) of the owner question Q-c9n-pub-1 (task pack
 * classic9-normal-hit-rate, plan amendment of 2026-11-30): the locked family MANUAL-T06, which runs the manual (heavy)
 * tests that the publication of the three gained cells newly registers, once, after the publication edits and before
 * the acceptance of T06. Written by SA-Opus (pack author). File-only: it reads records and writes the two output files.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-amendment-t06.cjs --out=<dir>
 *
 * writes <dir>/run-manifest.json and <dir>/run-manifest.md (UTF-8, CRLF), prints `AMENDMENT <families> family,
 * <invocations> invocations, locked bound <s> s, reference <s> s (C <c>), json sha256 <hex>` and exits 0; it refuses
 * to overwrite an existing file (exit 2). The output does not depend on <dir>.
 *
 * The rules are those of the approved manifest, taken from build-manifest.cjs (`rules`): the bound of a locked
 * invocation is ceil(1.5 x reference seconds + 30), refused when it is not below the 540 s kill (no clamping); the
 * family admission and the runner (run-family.ps1 -Manifest <this file>) are unchanged; `approval` is null until the
 * owner approves this amendment (the runner refuses any other value). References (paths relative to the repository):
 *   R5  docs/classic9-normal-hit-rate/evidence/T04/qualification.json: per cell, the mean request time (ms);
 *   R6  docs/classic9-normal-hit-rate/evidence/T03/runs.txt: the seconds of the per-level selections of MANUAL-T03;
 *   C   the calibration: the largest ratio, among the MANUAL-T03 selections whose estimate count x R5 mean is at
 *       least 5 s, of their R6 seconds to that estimate, computed here and rounded to three decimals (calibration.cjs
 *       of the pre-check keeps the full precision; the integer bounds agree);
 *   ref = C x count x the R5 mean of the cell, for a selection that generates count puzzles of one gained cell; the
 *       refusal test generates no puzzle: R4 estimate 1 s (the smallest MANUAL-T03 invocation took 0.437 s).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { rules } = require('./build-manifest.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const EV = '../docs/classic9-normal-hit-rate/evidence';
const MAIN = 'docs/classic9-normal-hit-rate/manifest/run-manifest.json';
const R5 = 'docs/classic9-normal-hit-rate/evidence/T04/qualification.json';
const R6 = 'docs/classic9-normal-hit-rate/evidence/T03/runs.txt';
const REFUSAL = 'wordoku > wordoku: variant definition and model (CV1, CV2) > refuses every level that the final ' +
  'qualification does not offer: hell1 and hell2';

function read(rel) {
  return fs.readFileSync(path.join(REPO, rel), 'utf8');
}

function sha(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO, rel))).digest('hex');
}

const record = JSON.parse(read(R5));
function meanMs(variant, level) {
  const cell = record.cells.find((c) => c.variant === variant && c.level === level);
  if (!cell) throw new Error('R5 has no cell ' + variant + '/' + level);
  return cell.requests.reduce((s, r) => s + r.ms, 0) / cell.requests.length;
}

const t03 = {};
read(R6).split(/\r?\n/).forEach((line) => {
  const m = /^C9N-T03-(\S+) exit=\d+ seconds=([\d.]+)$/.exec(line.trim());
  if (m) t03[m[1]] = Number(m[2]);
});
const sample = [];
function calibrate(label, variant, level, count) {
  if (!(label in t03)) throw new Error('R6 has no line for C9N-T03-' + label);
  const estimate = count * meanMs(variant, level) / 1000;
  if (estimate >= 5) sample.push(t03[label] / estimate);
}
['veryEasy', 'easy', 'normal'].forEach((l) => calibrate('killer-' + l, 'killer', l, 20));
['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare'].forEach((l) => calibrate('jigsaw-' + l, 'jigsaw9', l, 20));
calibrate('jigsaw-hell2', 'jigsaw9', 'hell2', 8);
['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'].forEach((l) => calibrate('wordoku-' + l, 'wordoku', l, 20));
['diagonalX', 'hyper'].forEach((id) => {
  ['veryEasy', 'normal', 'hard', 'master', 'nightmare'].forEach((l) => calibrate('extra-regions-' + id + '-' + l, id, l,
    20));
  calibrate('extra-regions-' + id + '-hell2', id, 'hell2', 8);
});
const C = Math.round(Math.max.apply(null, sample) * 1000) / 1000;

function generating(label, suite, selector, variant, level, count, tests, results) {
  const seconds = Math.round(C * count * meanMs(variant, level)) / 1000;
  const inv = rules.locked(label, ['tests/node-runner.js', '--suite=' + suite, selector,
    '--results=' + EV + '/T06/manual/' + results + '.json'], { seconds: seconds,
    source: 'R5/R6 estimate: ' + C + ' x ' + count + ' x the R5 mean request time of ' + variant + '/' + level + ' (' +
      meanMs(variant, level).toFixed(1) + ' ms)' }, [0, 1]);
  inv.expectedTests = tests;
  return inv;
}

const invocations = [
  generating('C9N-T06-extra-regions-diagonalX-easy', 'extra-regions', '--filter=> diagonalX easy: 20 puzzles >',
    'diagonalX', 'easy', 20, 3, 'extra-regions-diagonalX-easy'),
  generating('C9N-T06-jigsaw-expert', 'jigsaw', '--filter=> expert: 20 puzzles >', 'jigsaw9', 'expert', 20, 4,
    'jigsaw-expert'),
  generating('C9N-T06-wordoku-normal', 'wordoku', '--filter=> normal: 20 puzzles >', 'wordoku', 'normal', 20, 6,
    'wordoku-normal'),
  generating('C9N-T06-variants-diagonalX-easy', 'variants', '--filter=> variants: diagonalX > CV3 easy:', 'diagonalX',
    'easy', 3, 1, 'variants-diagonalX-easy'),
  generating('C9N-T06-variants-jigsaw9-expert', 'variants', '--filter=> variants: jigsaw9 > CV3 expert:', 'jigsaw9',
    'expert', 3, 1, 'variants-jigsaw9-expert'),
  generating('C9N-T06-variants-wordoku-normal', 'variants', '--filter=> variants: wordoku > CV3 normal:', 'wordoku',
    'normal', 3, 1, 'variants-wordoku-normal')
];
const refusal = rules.locked('C9N-T06-wordoku-refusal', ['tests/node-runner.js', '--suite=wordoku',
  '--exact=' + REFUSAL, '--results=' + EV + '/T06/manual/wordoku-refusal.json'], { seconds: 1,
  source: 'R4 estimate: 1 s, no puzzle (the pipeline refuses up front; the smallest MANUAL-T03 invocation took ' +
    '0.437 s)' }, [0, 1]);
refusal.expectedTests = 1;
invocations.push(refusal);

const fam = rules.family('MANUAL-T06', 'T06', 'the manual tests that the publication newly registers for the three ' +
  'gained cells, once: their per-level groups (I1 to I7 and CV6), their CV3 tests of the variants sweep and the ' +
  'renamed Wordoku refusal', true, 'generator', invocations);
const reference = invocations.reduce((s, x) => s + x.referenceSeconds, 0);
const amendment = {
  schema: 'c9n-manifest-1',
  feature: 'classic9-normal-hit-rate',
  plan: 'docs/classic9-normal-hit-rate/plan.md (amendment of 2026-11-30), T06 option (a) of Q-c9n-pub-1',
  builtBy: 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-amendment-t06.cjs',
  amends: { file: MAIN, sha256: sha(MAIN) },
  inputs: { R5: { file: R5, sha256: sha(R5) }, R6: { file: R6, sha256: sha(R6) } },
  calibration: { C: C, rule: 'the largest ratio, among the MANUAL-T03 selections whose estimate count x R5 mean is at ' +
    'least 5 s (' + sample.length + '), of their R6 seconds to that estimate' },
  commandCeilingSeconds: rules.CEILING,
  boundRule: 'locked: ceil(1.5 x referenceSeconds + 30), refused when it is not below 540 (no clamping)',
  admission: 'family: before a locked invocation the remainder of its family (aggregateBoundSeconds minus the ' +
    'seconds already used) must cover its bound; every actual second is charged',
  pools: {},
  families: [fam],
  totals: { families: 1, invocations: invocations.length, lockedBoundSeconds: fam.aggregateBoundSeconds,
    fileOnlyBoundSeconds: 0, totalBoundSeconds: fam.aggregateBoundSeconds,
    lockedReferenceSeconds: Math.round(reference * 10) / 10 },
  approval: null
};

function crlf(text) {
  return text.replace(/\r?\n/g, '\r\n');
}

function markdown(m) {
  const f = m.families[0];
  const lines = [];
  lines.push('# Run manifest amendment: T06 option (a) (classic9 Normal hit rate, S-AV14)');
  lines.push('');
  lines.push('- **Feature, plan:** ' + m.feature + ', ' + m.plan + '.');
  lines.push('- **Amends:** `' + m.amends.file + '` (approved; sha256 `' + m.amends.sha256 + '`): one new family, ' +
    'nothing of the approved manifest changes.');
  lines.push('- **Built by:** `' + m.builtBy + '` from R5 `' + R5 + '` and R6 `' + R6 + '`.');
  lines.push('- **Rule:** ' + m.boundRule + '. **Admission:** ' + m.admission + '. **Calibration:** C = ' + m.calibration.C +
    ', ' + m.calibration.rule + '.');
  lines.push('- **Totals:** 1 family, ' + m.totals.invocations + ' invocations; locked bound ' +
    m.totals.lockedBoundSeconds + ' s (' + (m.totals.lockedBoundSeconds / 60).toFixed(1) + ' min); the references add up to ' +
    m.totals.lockedReferenceSeconds + ' s. Every invocation stays below the 540 s kill.');
  lines.push('- **Approval:** none yet. The owner approves this amendment before any of its invocations runs; the ' +
    'orchestrator records it in `run-manifest.json` as `approval: { status: \'approved\', owner, messageId, ' +
    'approvedAt }`; the runner refuses any other value.');
  lines.push('');
  lines.push('| Family | Task | Locked | Invocations | Reference s | Bound s | What |');
  lines.push('|---|---|---|---:|---:|---:|---|');
  lines.push('| ' + f.id + ' | ' + f.task + ' | yes | ' + f.invocations.length + ' | ' +
    m.totals.lockedReferenceSeconds.toFixed(1) + ' | ' + f.aggregateBoundSeconds + ' | ' + f.what + ' |');
  lines.push('');
  lines.push('| # | Invocation | Selection (from `generator`) | Tests | Reference s | Bound s |');
  lines.push('|---:|---|---|---:|---:|---:|');
  f.invocations.forEach((x, i) => {
    const sel = x.argv.filter((a) => /^--(suite|filter|exact)=/.test(a)).map((a) => '`' + a + '`').join(' ');
    lines.push('| ' + (i + 1) + ' | ' + x.label + ' | ' + sel + ' | ' + x.expectedTests + ' | ' +
      x.referenceSeconds.toFixed(3) + ' | ' + x.boundSeconds + ' |');
  });
  lines.push('');
  lines.push('The literal argv, working folder, permitted exit codes (0 and 1: a failing test is an outcome for the ' +
    'result gate, not a runner stop) and the reference of every invocation are in `run-manifest.json`.');
  lines.push('');
  return lines.join('\n');
}

function main(argv) {
  const outArg = argv.find((a) => a.indexOf('--out=') === 0);
  if (!outArg || argv.length !== 1) {
    console.error('usage: build-amendment-t06.cjs --out=<dir>');
    return 2;
  }
  const dir = path.resolve(REPO, outArg.slice(6));
  const json = path.join(dir, 'run-manifest.json');
  const md = path.join(dir, 'run-manifest.md');
  if (fs.existsSync(json) || fs.existsSync(md)) {
    console.error('refused: ' + path.relative(REPO, dir) + ' already holds a manifest');
    return 2;
  }
  fs.mkdirSync(dir, { recursive: true });
  const text = crlf(JSON.stringify(amendment, null, 1)) + '\r\n';
  fs.writeFileSync(json, text, { flag: 'wx' });
  fs.writeFileSync(md, crlf(markdown(amendment)), { flag: 'wx' });
  console.log('AMENDMENT 1 family, ' + amendment.totals.invocations + ' invocations, locked bound ' +
    amendment.totals.lockedBoundSeconds + ' s, reference ' + amendment.totals.lockedReferenceSeconds + ' s (C ' + C +
    '), json sha256 ' + crypto.createHash('sha256').update(text).digest('hex'));
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(String(err && err.stack || err));
    process.exitCode = 2;
  }
}

module.exports = { amendment: amendment };
