'use strict';

// Builds manifests/qualification.json (T22a): the priced manifest of the one complete requalification of T22b,
// cell by cell, from the MS18c record. The identity is computed by the rules of generator/tests/qualify.js
// (the file sets and the byte rules of its engineInfo, qualifierHash and attemptPolicy). It generates nothing.
// Run from the repository root; `--force` rewrites a manifest whose approval is already recorded.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const childProcess = require('child_process');
const derive = require('./derive-seeds.cjs');

const ROOT = derive.ROOT;
const GENERATOR = path.join(ROOT, 'generator');
const PG = 'generator/tests/artifacts/improve-generating-v5/';
const PH = 'tests/artifacts/improve-generating-v5/';
const CWD_ROOT = 'Q:\\git\\sudoku';
const CWD_GEN = 'Q:\\git\\sudoku\\generator';
const CEILING = 540;
const POLICY_FILES = ['js/engine/digger.js', 'js/engine/pipeline.js', 'js/variants/registry.js'];
const PROTOCOL = { jobs: 4, earlyStop: true, quiet: true };
const MERGE_SECONDS = 300;
const FILE_ONLY_SECONDS = 60;
const OVER = 450;
const CELL_COUNT = 135;

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function git(args) {
  return childProcess.execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
}

// The entries of SOURCE_FILES (generator/tests/node-runner.js) that qualify.js hashes: not under js/ui/ or
// js/worker/, and existing; relative to generator/, in file order (qualify.js sourceFiles).
function filterSources(entries, exists) {
  return entries.filter(function (rel) { return !/^js\/(ui|worker)\//.test(rel) && exists(rel); });
}

function sourceFileList() {
  const runner = fs.readFileSync(path.join(GENERATOR, 'tests', 'node-runner.js'), 'utf8');
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(runner);
  if (!match) throw new Error('cannot find SOURCE_FILES in tests/node-runner.js');
  const entries = (match[1].match(/'[^']+'/g) || []).map(function (s) { return s.slice(1, -1); });
  return filterSources(entries, function (rel) { return fs.existsSync(path.join(GENERATOR, rel)); });
}

// The first 16 hex digits of the SHA-256 over the bytes, as read, of the files, in order (qualify.js sourcesHash).
function sourcesHashOf(files) {
  const hash = crypto.createHash('sha256');
  files.forEach(function (rel) { hash.update(fs.readFileSync(path.join(GENERATOR, rel))); });
  return hash.digest('hex').slice(0, 16);
}

function engineIdentity() {
  return {
    sources: sourcesHashOf(sourceFileList()),
    commit: git(['rev-parse', '--short', 'HEAD']),
    dirty: git(['status', '--porcelain']) !== ''
  };
}

// The SHA-256 of the bytes of qualify.js, a NUL, the bytes of the records helper, a NUL (qualify.js qualifierHash).
function qualifierHash() {
  const hash = crypto.createHash('sha256');
  [path.join(GENERATOR, 'tests', 'qualify.js'),
    path.join(GENERATOR, 'tests', 'fixtures', 'qualification-records.js')].forEach(function (file) {
    hash.update(fs.readFileSync(file));
    hash.update('\0');
  });
  return hash.digest('hex');
}

function attemptPolicy() {
  const sources = {};
  POLICY_FILES.forEach(function (rel) { sources[rel] = sha256Hex(fs.readFileSync(path.join(GENERATOR, rel))); });
  return { function: 'SG.digger.defaultMaxAttempts', explicitMaxAttempts: false, sources: sources };
}

// SG.difficulty.RATING_VERSION of the tree: the engine is loaded, nothing is generated.
function ratingVersion() {
  const loader = require('../lib/load.cjs');
  return loader.loadEngine({ source: 'tree' }).SG.difficulty.RATING_VERSION;
}

function identityOfTree() {
  return {
    sourceBaseCommit: git(['rev-parse', 'HEAD']),
    engine: engineIdentity(),
    qualifierHash: qualifierHash(),
    attemptPolicy: attemptPolicy(),
    ratingVersion: ratingVersion(),
    protocol: { jobs: PROTOCOL.jobs, earlyStop: PROTOCOL.earlyStop, quiet: PROTOCOL.quiet }
  };
}

// The seconds of a cell in thousandths: the sum of the request times (ms) over four jobs.
function measuredMilli(cell) {
  let sum = 0;
  cell.requests.forEach(function (r) { sum += r.ms; });
  return Math.round(sum / 4);
}

function measuredOf(cell) {
  return measuredMilli(cell) / 1000;
}

// ceil(measured * 1.5 + 30), in integer arithmetic on the thousandths; not yet capped by the ceiling.
function rawBoundOf(milli) {
  return Math.ceil((3 * milli + 60000) / 2000);
}

function boundOf(milli) {
  return Math.min(CEILING, rawBoundOf(milli));
}

function cellFamily(cell) {
  const key = cell.variant + '-' + cell.level;
  const file = PH + 'evidence/T22b/cells/' + key + '.json';
  const milli = measuredMilli(cell);
  const bound = boundOf(milli);
  return {
    id: 'Q-' + cell.variant + '-' + cell.level, task: 'T22b', what: 'qualify ' + cell.variant + '/' + cell.level,
    locked: true, cwd: CWD_GEN, conditional: null,
    invocations: [{
      label: 'IG5-T22b-' + key,
      argv: ['tests/qualify.js', '--variant=' + cell.variant, '--level=' + cell.level, '--jobs=4', '--quiet',
        '--json=' + file],
      allowExit1: false, out: PG + 'evidence/T22b/cells/' + key + '.json', exitCodes: [0]
    }],
    outputPattern: 'exit=0', measuredUnitSeconds: milli / 1000, boundSecondsPerInvocation: bound,
    aggregateBoundSeconds: bound
  };
}

function mergeFamily() {
  const json = PH + 'evidence/T22b/qualification.json';
  const markdown = PH + 'evidence/T22b/qualification.md';
  return {
    id: 'Q-merge', task: 'T22b',
    what: 'the merge of the 135 cell records into one record (file-only, from generator/; generates nothing)',
    locked: false, cwd: CWD_GEN, conditional: null,
    invocations: [{
      argv: ['tests/qualify.js', '--merge=' + PH + 'evidence/T22b/cells', '--jobs=4', '--json=' + json,
        '--markdown=' + markdown],
      out: PG + 'evidence/T22b/qualification.json; ' + PG + 'evidence/T22b/qualification.md', exitCodes: [0]
    }],
    outputPattern: 'qualify: merged ' + CELL_COUNT + ' cells', measuredUnitSeconds: null,
    boundSecondsPerInvocation: MERGE_SECONDS, aggregateBoundSeconds: MERGE_SECONDS
  };
}

function identityInvocation(out) {
  return {
    argv: [PG + 'tools/check-identity.cjs', '--manifest=' + PG + 'manifests/qualification.json'],
    out: out, exitCodes: [0]
  };
}

function identityFamilies() {
  const dir = PG + 'evidence/T22b/';
  return [{
    id: 'Q-identity', task: 'T22b',
    what: 'the identity check of the tree against the approved manifest, before the first cell and before the merge ' +
      '(file-only)',
    locked: false, cwd: CWD_ROOT, conditional: null,
    invocations: [identityInvocation(dir + 'identity.txt'), identityInvocation(dir + 'identity-merge.txt')],
    outputPattern: 'IDENTITY MATCH', measuredUnitSeconds: null, boundSecondsPerInvocation: FILE_ONLY_SECONDS,
    aggregateBoundSeconds: 2 * FILE_ONLY_SECONDS
  }, {
    id: 'Q-verify', task: 'orchestrator',
    what: 'the orchestrator\'s verification of the identity of the tree (file-only)',
    locked: false, cwd: CWD_ROOT, conditional: null,
    invocations: [identityInvocation(dir + 'verify-identity.txt')],
    outputPattern: 'IDENTITY MATCH', measuredUnitSeconds: null, boundSecondsPerInvocation: FILE_ONLY_SECONDS,
    aggregateBoundSeconds: FILE_ONLY_SECONDS
  }];
}

// The families: one per cell in the record's order, then Q-merge, Q-identity and Q-verify.
function buildFamilies(qualification) {
  return qualification.cells.map(cellFamily).concat([mergeFamily()], identityFamilies());
}

function build(qualification, identity) {
  const families = buildFamilies(qualification);
  let total = 0;
  families.forEach(function (f) { total += f.aggregateBoundSeconds; });
  return {
    schema: 'ig5-manifest-2', kind: 'qualification', identity: identity, commandCeilingSeconds: CEILING,
    families: families, totalBoundSeconds: total, approval: null
  };
}

// The cells whose unrounded bound exceeds 450 s: they cannot be admitted by one invocation under the 540 s ceiling.
function overList(qualification) {
  return qualification.cells.filter(function (cell) { return rawBoundOf(measuredMilli(cell)) > OVER; })
    .map(function (cell) {
      return cell.variant + '/' + cell.level + ': measured ' + (measuredMilli(cell) / 1000).toFixed(3) +
        ' s, bound ' + rawBoundOf(measuredMilli(cell)) + ' s';
    });
}

function overText(qualification) {
  const list = overList(qualification);
  if (list.length > 0) return list.join('\r\n') + '\r\n';
  let top = null;
  qualification.cells.forEach(function (cell) {
    const b = rawBoundOf(measuredMilli(cell));
    if (top === null || b > top.bound) top = { bound: b, names: [] };
    if (b === top.bound) top.names.push(cell.variant + '/' + cell.level);
  });
  return 'none: no cell has a bound above ' + OVER + ' s (the largest is ' + top.bound + ' s: ' +
    top.names.join(', ') + ')\r\n';
}

function main(argv) {
  const force = argv.indexOf('--force') >= 0;
  const file = path.join(derive.MANIFESTS, 'qualification.json');
  if (fs.existsSync(file) && !force) {
    const old = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (old.approval !== null) {
      console.error('qualification.json is already approved; --force rewrites it');
      return 2;
    }
  }
  const qualification = derive.readQualification();
  if (qualification.cells.length !== CELL_COUNT) {
    throw new Error('the MS18c record has ' + qualification.cells.length + ' cells, not ' + CELL_COUNT);
  }
  const manifest = build(qualification, identityOfTree());
  fs.writeFileSync(file, derive.toJson(manifest));
  const evidence = path.join(ROOT, 'generator', 'tests', 'artifacts', 'improve-generating-v5', 'evidence', 'T22a');
  fs.mkdirSync(evidence, { recursive: true });
  fs.writeFileSync(path.join(evidence, 'over-450.txt'), overText(qualification));
  console.log('qualification.json written, ' + manifest.families.length + ' families, total bound ' +
    manifest.totalBoundSeconds + ' s');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  build, buildFamilies, cellFamily, identityOfTree, filterSources, sourceFileList, sourcesHashOf, measuredOf,
  measuredMilli, rawBoundOf, boundOf, overList, overText, CEILING, CELL_COUNT, PROTOCOL, POLICY_FILES, PG, PH
};
