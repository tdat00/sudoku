#!/usr/bin/env node
'use strict';

/*
 * Builds the priced run manifest of the task pack classic9-normal-hit-rate (plan P0): every locked (timed, heavy or
 * recording) and file-only command that tasks T02a to T04 may run, by family, with its literal argv, working folder,
 * permitted exit codes, reference time and bound. Written by SA-Opus (pack author). File-only: it reads records and
 * writes the two output files, nothing else.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-manifest.cjs --out=<dir>
 *
 * writes <dir>/run-manifest.json and <dir>/run-manifest.md (UTF-8, CRLF) and prints `MANIFEST <families> families,
 * <invocations> invocations, locked bound <s> s, file-only bound <s> s, total <s> s` (exit 0). It refuses to
 * overwrite an existing file (exit 2).
 *
 * Bound of a locked invocation: ceil(1.5 x reference seconds + 30), refused (the build fails) when it is not below the
 * 540 s kill: such an invocation has to be split or repriced, never clamped; the four multi-grid sweep descriptions have
 * the fixed bound 300 and a file-only invocation the fixed bound of its family, both checked the same way (finite,
 * positive, below 540). Reference seconds come from these records (paths relative to the repository root):
 *   R1  docs/classic9-normal-hit-rate/evidence/sa-opus/runs.txt: the pack author's pre-check lines
 *       `S-AV14-opus-pack-<label> exit=0 seconds=<s>` (planned final engine in memory, 2026-11-29);
 *   R2  docs/difficulty-v3/evidence/MS18e/lock-log.jsonl: helperSeconds of the rows GD-* and I5-* (MS18e, the
 *       difficulty-v3 final source);
 *   R3  generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json: per cell, the sum of the
 *       request times / 4 / 1000 (the unit of the v5 qualification manifest, generator version 2);
 *   R4  estimates where no record exists, each stated with its formula in the family (`estimate`).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const EV = '../docs/classic9-normal-hit-rate/evidence';
const EVR = 'docs/classic9-normal-hit-rate/evidence';
const TOOL = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/identity.cjs';
const R1 = 'docs/classic9-normal-hit-rate/evidence/sa-opus/runs.txt';
const R2 = 'docs/difficulty-v3/evidence/MS18e/lock-log.jsonl';
const R3 = 'generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json';
const CEILING = 540;

const H520_KEYS = ['classic4/veryEasy', 'classic6/veryEasy', 'classic6/hard', 'classic9/veryEasy', 'classic9/easy',
  'classic9/normal', 'classic9/hard', 'classic9/expert', 'classic9/master', 'classic9/nightmare', 'mega12/normal',
  'mega16/easy', 'diagonalX/easy', 'diagonalX/nightmare', 'hyper/hard', 'jigsaw9/normal', 'jigsaw9/master',
  'killer/easy', 'killer/hard', 'greaterThan/normal', 'greaterThan/hard', 'samurai/easy', 'sohei/veryEasy',
  'butterfly/normal', 'flower/normal', 'wordoku/normal'];
const WIRES = ['G09', 'G10', 'G11', 'G12', 'G13'];
const GOLDENS = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13', 'G14'];

function read(rel) {
  return fs.readFileSync(path.join(REPO, rel), 'utf8');
}

function sha(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO, rel))).digest('hex');
}

/** A bound in seconds: finite, positive and below the 540 s kill of the lock helper, or the build fails. */
function checked(value, what) {
  if (!(Number.isFinite(value) && value > 0 && value < CEILING)) {
    throw new Error('Unadmitted forecast for ' + what + ': ' + value + ' seconds; split or reprice before approval');
  }
  return value;
}

function bound(seconds, what) {
  return checked(Math.ceil(1.5 * seconds + 30), what);
}

const r1 = {};
read(R1).split(/\r?\n/).forEach((line) => {
  const m = /^S-AV14-opus-pack-(\S+) exit=\d+ seconds=([\d.]+)$/.exec(line.trim());
  if (m) r1[m[1]] = Number(m[2]);
});
function ref1(label) {
  if (!(label in r1)) throw new Error('R1 has no line for ' + label);
  return { seconds: r1[label], source: 'R1 S-AV14-opus-pack-' + label };
}

const r2 = {};
read(R2).split(/\r?\n/).filter(Boolean).forEach((line) => {
  const j = JSON.parse(line);
  if (/^(GD-|I5-)/.test(j.id)) r2[j.id] = j;
});
function ref2(id) {
  if (!r2[id]) throw new Error('R2 has no row ' + id);
  return { seconds: r2[id].helperSeconds, source: 'R2 ' + id };
}

function locked(label, argv, ref, exitCodes) {
  return { label: label, argv: argv, exitCodes: exitCodes || [0], referenceSeconds: ref.seconds,
    reference: ref.source, boundSeconds: bound(ref.seconds, label) };
}

function fileOnly(label, argv, seconds, exitCodes) {
  return { label: label, argv: argv, exitCodes: exitCodes || [0], referenceSeconds: null, reference: null,
    boundSeconds: checked(seconds, label) };
}

function family(id, task, what, isLocked, cwd, invocations, extra) {
  const f = Object.assign({ id: id, task: task, what: what, locked: isLocked, cwd: cwd, pool: null,
    invocations: invocations }, extra || {});
  f.aggregateBoundSeconds = invocations.reduce((s, x) => s + x.boundSeconds, 0);
  return f;
}

const dash = (k) => k.replace('/', '-');
const families = [];

// T02a: the staged rule. The default (version 2) path must give every pinned puzzle unchanged; the rule asked for
// with generatorVersion 3 must reproduce the prototype records on the three direct populations.
families.push(family('H520-T02a', 'T02a', 'the 520 regression records, one ledger per combination (check-only)', true,
  'generator', H520_KEYS.map((k) => locked('C9N-T02a-h520-' + dash(k), ['tests/perf.js', '--hash-key=' + k,
    '--hash-record=' + EV + '/T02a/h520/' + dash(k) + '.json'], ref1('h520-' + dash(k))))));
families.push(family('H520-T02a-merge', 'T02a', 'merge-check of the 26 ledgers against regression.js (no generation)',
  false, 'generator', [fileOnly('C9N-T02a-h520-merge', ['tests/perf.js', '--hash-merge=' + EV + '/T02a/h520',
    '--check-hashes'], 60)]));
families.push(family('IDENT-T02a', 'T02a', 'record identity of the direct populations, generatorVersion 3 (D3)', true,
  '.', [
    locked('C9N-T02a-ident-batch', [TOOL, '--reference=' + EVR + '/sa-opus/netswap-check-7000-7099.json',
      '--out=' + EVR + '/T02a/identity-7000-7099.json', '--options={"generatorVersion":3}', '--check'],
    ref1('ident-batch')),
    locked('C9N-T02a-ident-7100', [TOOL, '--reference=' + EVR + '/sa-opus/pop-netswap-7100-7499.json',
      '--out=' + EVR + '/T02a/identity-7100-7499.json', '--options={"generatorVersion":3}'], ref1('ident-pop')),
    locked('C9N-T02a-ident-8000', [TOOL, '--reference=' + EVR + '/sa-astra/net-swap-8000-8099.json',
      '--out=' + EVR + '/T02a/identity-8000-8099.json', '--options={"generatorVersion":3}'], ref1('ident-8000'))
  ]));

// T02b: activation of generator version 3 and the refresh of the artefacts it moves.
families.push(family('IDENT-T02b', 'T02b', 'record identity after the activation: the 40 qualification inputs ' +
  '(pipeline) and the batch (default options)', true, '.', [
  locked('C9N-T02b-ident-qual40', [TOOL, '--reference=' + EVR + '/sa-astra/net-swap-qualification40.json',
    '--out=' + EVR + '/T02b/identity-qualification40.json'], ref1('ident-qual40')),
  locked('C9N-T02b-ident-batch', [TOOL, '--reference=' + EVR + '/sa-opus/netswap-check-7000-7099.json',
    '--out=' + EVR + '/T02b/identity-7000-7099.json', '--check'], ref1('ident-batch'))
]));
families.push(family('H520-T02b', 'T02b', 'the 520 regression records on the version-3 tree', true, 'generator',
  H520_KEYS.map((k) => locked('C9N-T02b-h520-' + dash(k), ['tests/perf.js', '--hash-key=' + k,
    '--hash-record=' + EV + '/T02b/h520/' + dash(k) + '.json'], ref1('h520-' + dash(k))))));
families.push(family('H520-T02b-check', 'T02b', 'merge-check before the refresh (expected: 62 of 520 changed, exit 1)',
  false, 'generator', [fileOnly('C9N-T02b-h520-check', ['tests/perf.js', '--hash-merge=' + EV + '/T02b/h520',
    '--check-hashes'], 60, [1])]));
families.push(family('H520-T02b-update', 'T02b', 'the refresh of tests/fixtures/regression.js from the merged ledgers',
  false, 'generator', [fileOnly('C9N-T02b-h520-update', ['tests/perf.js', '--hash-merge=' + EV + '/T02b/h520',
    '--update-hashes'], 60)]));
families.push(family('H520-T02b-recheck', 'T02b', 'merge-check after the refresh (expected: all 520 unchanged)', false,
  'generator', [fileOnly('C9N-T02b-h520-recheck', ['tests/perf.js', '--hash-merge=' + EV + '/T02b/h520',
    '--check-hashes'], 60)]));
families.push(family('WIRE-T02b', 'T02b', 'the five replay-wire records, one ledger each', true, 'generator',
  WIRES.map((id) => locked('C9N-T02b-wire-' + id, ['tests/replay-fixtures.js', '--ids=' + id,
    '--record=' + EV + '/T02b/wire/' + id + '.json'], ref1('wire-' + id)))));
families.push(family('WIRE-T02b-check', 'T02b', 'merge-check before the write (expected: the listed fields, exit 1)',
  false, 'generator', [fileOnly('C9N-T02b-wire-check', ['tests/replay-fixtures.js', '--merge=' + EV + '/T02b/wire',
    '--check'], 60, [1])]));
families.push(family('WIRE-T02b-write', 'T02b', 'the refresh of tests/fixtures/replay-wire.js from the merged ledgers',
  false, 'generator', [fileOnly('C9N-T02b-wire-write', ['tests/replay-fixtures.js', '--merge=' + EV + '/T02b/wire',
    '--write'], 60)]));
families.push(family('WIRE-T02b-recheck', 'T02b', 'merge-check after the write (expected: up to date)', false,
  'generator', [fileOnly('C9N-T02b-wire-recheck', ['tests/replay-fixtures.js', '--merge=' + EV + '/T02b/wire',
    '--check'], 60)]));
families.push(family('GOLD-T02b', 'T02b', 'the 14 replay goldens, one ledger each', true, 'generator',
  GOLDENS.map((id) => locked('C9N-T02b-golden-' + id, ['tests/replay-goldens.js', '--ids=' + id,
    '--record=' + EV + '/T02b/golden/' + id + '.json'], ref1('golden-' + id)))));
families.push(family('GOLD-T02b-check', 'T02b', 'merge-check of the goldens (expected: all 14 match)', false,
  'generator', [fileOnly('C9N-T02b-golden-check', ['tests/replay-goldens.js', '--merge=' + EV + '/T02b/golden',
    '--check'], 60)]));

// T03: heavy validation on the version-3 source.
const gdRows = Object.keys(r2).filter((id) => /^GD-/.test(id));
families.push(family('GD-T03', 'T03', 'the manual difficulty suite in the 22 rows of MS18e', true, 'generator',
  gdRows.map((id) => {
    const sel = r2[id].child.filter((a) => /^--(suite|filter|exact)=/.test(a));
    return locked('C9N-T03-' + id, ['tests/node-runner.js'].concat(sel)
      .concat(['--results=' + EV + '/T03/gd/' + id + '.json']), ref2(id), [0, 1]);
  })));
const manual = [];
function addLevel(suite, level, count, refId, extraRef) {
  const ref = refId ? ref2(refId) : extraRef;
  const tag = suite + '-' + level.replace(' ', '-');
  manual.push(locked('C9N-T03-' + tag, ['tests/node-runner.js', '--suite=' + suite,
    '--filter=> ' + level + ': ' + count + ' puzzles >', '--results=' + EV + '/T03/manual/' + tag + '.json'], ref,
  [0, 1]));
}
['veryEasy', 'easy', 'normal'].forEach((l) => addLevel('killer', l, 20, 'I5-killer-' + l));
manual.push(locked('C9N-T03-killer-cv6', ['tests/node-runner.js', '--suite=killer',
  '--filter=killer: generated puzzles (20 per level, 8 from expert on), CV3 - CV6 and invariants I1 - I7 > CV6:',
  '--results=' + EV + '/T03/manual/killer-cv6.json'],
{ seconds: 11.64, source: 'R2 I5-killer-veryEasy + I5-killer-easy + I5-killer-normal (0.655 + 0.748 + 10.237)' },
[0, 1]));
['veryEasy', 'easy', 'normal', 'hard', 'master'].forEach((l) => addLevel('jigsaw', l, 20, 'I5-jigsaw-' + l));
addLevel('jigsaw', 'nightmare', 20, null, { seconds: 54.3,
  source: 'R4 estimate: 20 x the mean request time of jigsaw9/nightmare in R3 (2,715 ms)' });
addLevel('jigsaw', 'hell2', 8, 'I5-jigsaw-hell2');
['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'].forEach((l) => addLevel('wordoku', l, 20,
  'I5-wordoku-' + l));
['diagonalX', 'hyper'].forEach((id) => {
  ['veryEasy', 'normal', 'hard', 'master', 'nightmare'].forEach((l) => addLevel('extra-regions', id + ' ' + l, 20,
    'I5-extra-regions-' + l + '-' + id));
  addLevel('extra-regions', id + ' hell2', 8, 'I5-extra-regions-hell2-' + id);
});
families.push(family('MANUAL-T03', 'T03', 'the per-level selections of the manual killer, jigsaw, wordoku and ' +
  'extra-regions suites (every offered level; I5 and CV6 of the level, killer CV6 once)', true, 'generator',
manual));
const sweep = [
  ['classic6', 0.74, 'R4 estimate: 2 x 3 puzzles x (3 + 121 ms), the R3 means of classic6 veryEasy and hard'],
  ['samurai', 50.6, 'R4 estimate: 2 x 2 puzzles x the sum of the R3 means of the six offered levels (12,645 ms)'],
  ['sohei', 74.0, 'R4 estimate: 2 x 2 puzzles x the sum of the R3 means of the seven offered levels (18,488 ms)'],
  ['butterfly', 42.8, 'R4 estimate: 2 x 2 puzzles x the sum of the R3 means of the seven offered levels (10,712 ms)'],
  ['flower', 18.4, 'R4 estimate: 2 x 2 puzzles x the sum of the R3 means of the five offered levels (4,590 ms)']
];
families.push(family('VARIANTS-T03', 'T03', 'the manual variants sweep (CV0 to CV7) of classic6 and the four ' +
  'multi-grid variants, one description each', true, 'generator', sweep.map((s) => {
  const inv = locked('C9N-T03-variants-' + s[0], ['tests/node-runner.js', '--suite=variants',
    '--filter=> variants: ' + s[0] + ' >', '--results=' + EV + '/T03/variants/' + s[0] + '.json'],
  { seconds: s[1], source: s[2] }, [0, 1]);
  if (s[0] !== 'classic6') inv.boundSeconds = checked(300, inv.label);
  return inv;
})));
const gp = [
  ['classic9', 'easy,normal,expert', 30.1, 'R4 estimate: 50 x the serial means of the netSwap screens (217, 229 and ' +
    '99 ms: O/levels/easy-netswap, O/netswap-check, O/levels/expert-netswap) + 3 s of loading'],
  ['classic6', 'hard', 7.4, 'R4 estimate: 50 x 87 ms (O/qualification/classic6-hard-netswap) + 3 s'],
  ['butterfly', 'normal', 12.7, 'R4 estimate: 50 x 194 ms (O/qualification/butterfly-normal-netswap) + 3 s'],
  ['flower', 'normal', 20.6, 'R4 estimate: 50 x 351 ms (O/qualification/flower-normal-netswap) + 3 s'],
  ['diagonalX', 'normal', 5.3, 'R4 estimate: 50 x 46 ms (O/qualification/diagonalX-normal-netswap) + 3 s']
];
families.push(family('GP-T03', 'T03', 'the targeted GP check: 50 runs per cell against PERF_TARGETS (plan 4.5)',
  true, 'generator', gp.map((g) => locked('C9N-T03-gp-' + g[0], ['tests/perf.js', '--variant=' + g[0],
    '--level=' + g[1], '--runs=50', '--ascii'], { seconds: g[2], source: g[3] }))));

// T04: the full requalification under the unchanged protocol, pooled as in improve-generating-v5 (Q-IG5-12).
const q = JSON.parse(read(R3));
const cells = q.cells.map((c) => {
  const unit = c.requests.reduce((s, r) => s + r.ms, 0) / 4 / 1000;
  return locked('C9N-T04-' + c.variant + '-' + c.level, ['tests/qualify.js', '--variant=' + c.variant,
    '--level=' + c.level, '--jobs=4', '--quiet', '--json=' + EV + '/T04/cells/' + c.variant + '-' + c.level +
    '.json'], { seconds: Math.round(unit * 1000) / 1000, source: 'R3 ' + c.variant + '/' + c.level });
});
families.push(family('Q-T04', 'T04', 'the 135 cells of the unchanged qualification protocol, one invocation each',
  true, 'generator', cells, { pool: 'qualification' }));
families.push(family('Q-T04-merge', 'T04', 'the merge of the 135 cells into one record (no generation)', false,
  'generator', [fileOnly('C9N-T04-merge', ['tests/qualify.js', '--merge=' + EV + '/T04/cells', '--jobs=4',
    '--json=' + EV + '/T04/qualification.json', '--markdown=' + EV + '/T04/qualification.md'], 300)],
{ pool: 'qualification' }));

// Orchestrator verification (file-only).
families.push(family('VERIFY-T02a', 'orchestrator', 'hash merge-check of T02a', false, 'generator',
  [fileOnly('C9N-VERIFY-T02a-h520', ['tests/perf.js', '--hash-merge=' + EV + '/T02a/h520', '--check-hashes'], 60)]));
families.push(family('VERIFY-T02b', 'orchestrator', 'hash, wire and golden merge-checks of T02b', false, 'generator', [
  fileOnly('C9N-VERIFY-T02b-h520', ['tests/perf.js', '--hash-merge=' + EV + '/T02b/h520', '--check-hashes'], 60),
  fileOnly('C9N-VERIFY-T02b-wire', ['tests/replay-fixtures.js', '--merge=' + EV + '/T02b/wire', '--check'], 60),
  fileOnly('C9N-VERIFY-T02b-golden', ['tests/replay-goldens.js', '--merge=' + EV + '/T02b/golden', '--check'], 60)
]));

const lockedBound = families.filter((f) => f.locked).reduce((s, f) => s + f.aggregateBoundSeconds, 0);
const fileBound = families.filter((f) => !f.locked).reduce((s, f) => s + f.aggregateBoundSeconds, 0);
const reference = families.filter((f) => f.locked).reduce((s, f) =>
  s + f.invocations.reduce((t, x) => t + (x.referenceSeconds || 0), 0), 0);
const invocations = families.reduce((s, f) => s + f.invocations.length, 0);
const pool = families.filter((f) => f.pool === 'qualification').reduce((s, f) => s + f.aggregateBoundSeconds, 0);
const manifest = {
  schema: 'c9n-manifest-1',
  feature: 'classic9-normal-hit-rate',
  plan: 'docs/classic9-normal-hit-rate/plan.md (Final at 009920c3), P0 to P3',
  builtBy: 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-manifest.cjs',
  inputs: { R1: { file: R1, sha256: sha(R1) }, R2: { file: R2, sha256: sha(R2) }, R3: { file: R3, sha256: sha(R3) } },
  commandCeilingSeconds: CEILING,
  boundRule: 'locked: ceil(1.5 x referenceSeconds + 30), refused when it is not below 540 (no clamping); the four ' +
    'multi-grid sweep descriptions fixed at 300; file-only: the fixed bound of the family; every bound finite, ' +
    'positive and below 540',
  admission: 'family: before a locked invocation the remainder of its family (aggregateBoundSeconds minus the ' +
    'seconds already used) must cover its bound; pool qualification: before a cell the remainder of the pool ' +
    'must cover 540 plus the bounds of its file-only invocations still to run; every actual second is charged',
  pools: { qualification: { families: ['Q-T04', 'Q-T04-merge'], totalBoundSeconds: pool } },
  families: families,
  totals: { families: families.length, invocations: invocations, lockedBoundSeconds: lockedBound,
    fileOnlyBoundSeconds: fileBound, totalBoundSeconds: lockedBound + fileBound,
    lockedReferenceSeconds: Math.round(reference),
    expectedSeconds: Math.round(reference - families.filter((f) => f.id === 'Q-T04')[0].invocations
      .reduce((t, x) => t + x.referenceSeconds, 0) + 4768.1),
    expectedRule: 'the locked references, with the 135 qualification cells at the seconds they used in ' +
      'improve-generating-v5 T22b (4,768.1 s, its execution log) instead of their unit sum' },
  approval: null
};

function crlf(text) {
  return text.replace(/\r?\n/g, '\r\n');
}

function markdown(m) {
  const lines = [];
  lines.push('# Run manifest: classic9 Normal hit rate (S-AV14)');
  lines.push('');
  lines.push('- **Feature, plan:** ' + m.feature + ', ' + m.plan + '.');
  lines.push('- **Built by:** `' + m.builtBy + '` from R1 `' + R1 + '`, R2 `' + R2 + '` and R3 `' + R3 + '`.');
  lines.push('- **Rule:** ' + m.boundRule + '. **Admission:** ' + m.admission + '.');
  lines.push('- **Totals:** ' + m.totals.families + ' families, ' + m.totals.invocations + ' invocations; locked ' +
    'bound ' + m.totals.lockedBoundSeconds + ' s, file-only bound ' + m.totals.fileOnlyBoundSeconds + ' s, total ' +
    m.totals.totalBoundSeconds + ' s (' + (m.totals.totalBoundSeconds / 3600).toFixed(2) + ' h); the locked ' +
    'reference times add up to ' + m.totals.lockedReferenceSeconds + ' s (' +
    (m.totals.lockedReferenceSeconds / 3600).toFixed(2) + ' h). Expected machine time: about ' +
    m.totals.expectedSeconds + ' s (' + (m.totals.expectedSeconds / 3600).toFixed(2) + ' h; ' + m.totals.expectedRule +
    '; the quick sets, the reviews and the waits of the tasks are separate). Every invocation stays below the 540 s ' +
    'kill.');
  lines.push('- **Approval:** none yet. The owner approves the totals and the families below before any of them ' +
    'runs; the orchestrator records it in `run-manifest.json` as `approval: { status: \'approved\', owner, ' +
    'messageId, approvedAt }`; the runner refuses any other value.');
  lines.push('');
  lines.push('| Family | Task | Locked | Invocations | Reference s | Bound s | What |');
  lines.push('|---|---|---|---:|---:|---:|---|');
  m.families.forEach((f) => {
    const refS = f.invocations.reduce((t, x) => t + (x.referenceSeconds || 0), 0);
    lines.push('| ' + f.id + ' | ' + f.task + ' | ' + (f.locked ? 'yes' : 'no (file-only)') + ' | ' +
      f.invocations.length + ' | ' + (f.locked ? refS.toFixed(1) : '-') + ' | ' + f.aggregateBoundSeconds + ' | ' +
      f.what + (f.pool ? ' (pool ' + f.pool + ')' : '') + ' |');
  });
  lines.push('');
  lines.push('The literal argv, working folder, permitted exit codes and bound of every invocation are in ' +
    '`run-manifest.json`.');
  lines.push('');
  return lines.join('\n');
}

function main(argv) {
  const outArg = argv.find((a) => a.indexOf('--out=') === 0);
  if (!outArg || argv.length !== 1) {
    console.error('usage: build-manifest.cjs --out=<dir>');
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
  fs.writeFileSync(json, crlf(JSON.stringify(manifest, null, 1)) + '\r\n', { flag: 'wx' });
  fs.writeFileSync(md, crlf(markdown(manifest)), { flag: 'wx' });
  console.log('MANIFEST ' + manifest.totals.families + ' families, ' + manifest.totals.invocations +
    ' invocations, locked bound ' + manifest.totals.lockedBoundSeconds + ' s, file-only bound ' +
    manifest.totals.fileOnlyBoundSeconds + ' s, total ' + manifest.totals.totalBoundSeconds + ' s');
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

module.exports = { manifest: manifest, rules: { CEILING: CEILING, checked: checked, bound: bound, locked: locked,
  fileOnly: fileOnly, family: family } };
