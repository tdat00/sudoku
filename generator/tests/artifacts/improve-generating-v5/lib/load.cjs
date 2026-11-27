'use strict';

/*
 * Loader of the improve-generating harness (plan 4.2): loads the engine of one source (the working tree, a
 * commit or a list of blobs) into this process, applies in-memory patches and the test-side probes, and
 * returns the source identity. One engine per process; a missing file or blob throws, there is no fallback.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const childProcess = require('child_process');
const probesModule = require('./probes.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const NODE_RUNNER = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const SOURCE_COUNT = 40;

const ENGINE_FILES = [
  '../core/js/engine/ns.js',
  '../core/js/engine/errors.js',
  '../core/js/engine/bits.js',
  '../core/js/engine/budget.js',
  'js/engine/rng.js',
  '../core/js/engine/model.js',
  '../core/js/engine/constraints.js',
  '../core/js/engine/combo-table.js',
  '../core/js/engine/dfs-solver.js',
  '../core/js/engine/techniques.js',
  '../core/js/engine/logical-solver.js',
  '../core/js/engine/tech-basic.js',
  '../core/js/engine/tech-subset.js',
  '../core/js/engine/tech-fish.js',
  '../core/js/engine/tech-wing.js',
  '../core/js/engine/tech-chain.js',
  '../core/js/engine/tech-als.js',
  '../core/js/engine/tech-cage.js',
  '../core/js/engine/tech-ineq.js',
  '../core/js/engine/classic-model.js',
  '../core/js/engine/model-aids.js',
  'js/engine/difficulty.js',
  'js/engine/full-grid.js',
  'js/engine/symmetry.js',
  'js/engine/digger.js',
  'js/engine/events.js',
  'js/engine/explain-data.js',
  'js/engine/pipeline.js',
  'js/engine/replay.js',
  'js/variants/registry.js',
  'js/variants/classic.js',
  'js/variants/mega.js',
  'js/variants/extra-regions.js',
  'js/variants/jigsaw.js',
  'js/variants/killer.js',
  'js/variants/greater-than.js',
  'js/variants/multigrid.js',
  'js/variants/wordoku.js',
  'assets/wordlists/isograms.en.js',
  'assets/wordlists/isograms.vi.js',
  'tests/fixtures/tool-records.js',
  'tests/fixtures/perf-helper.js',
  'tests/fixtures/regression.js'
];

let loadedOnce = false;

function sha256(textOrBuffer) {
  return crypto.createHash('sha256').update(textOrBuffer).digest('hex');
}

function git(args) {
  return childProcess.execFileSync('git', args, {
    cwd: REPO, maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']
  });
}

function repoPathOf(file) {
  return path.posix.normalize('generator/' + file);
}

function loadedPaths() {
  return ENGINE_FILES.map(repoPathOf);
}

// The first SOURCE_COUNT entries of ENGINE_FILES must be the first entries of SOURCE_FILES in node-runner.js.
function checkFileList() {
  const text = fs.readFileSync(NODE_RUNNER, 'utf8');
  const start = text.indexOf('const SOURCE_FILES = [');
  const end = start === -1 ? -1 : text.indexOf('];', start);
  if (start === -1 || end === -1) throw new Error('SOURCE_FILES not found in generator/tests/node-runner.js');
  const entries = [];
  const pattern = /'([^']+)'/g;
  const block = text.slice(start, end);
  for (let m = pattern.exec(block); m !== null; m = pattern.exec(block)) entries.push(m[1]);
  for (let i = 0; i < SOURCE_COUNT; i++) {
    if (entries[i] !== ENGINE_FILES[i]) {
      throw new Error('engine file list differs at ' + i + ': ' + String(entries[i]) + ' (node-runner.js) vs ' +
        ENGINE_FILES[i]);
    }
  }
  return SOURCE_COUNT;
}

function decode(buffer) {
  return buffer.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function checkRef(ref) {
  if (typeof ref !== 'string' || ref === '' || ref[0] === '-' || !/^[0-9A-Za-z._\/~^@{}:-]+$/.test(ref)) {
    throw new Error('bad source: ' + String(ref));
  }
}

// The normalized text (BOM removed, LF line ends) of one file of the source; `repoPath` is relative to the
// repository root and uses '/'.
function readSource(source, repoPath) {
  if (source === 'tree') {
    const file = path.join(REPO, ...repoPath.split('/'));
    if (!fs.existsSync(file)) throw new Error('missing file in the tree: ' + repoPath);
    return decode(fs.readFileSync(file));
  }
  if (source !== null && typeof source === 'object' && Array.isArray(source.blobs)) {
    const hit = source.blobs.find((b) => b.path === repoPath);
    if (hit === undefined) throw new Error('missing blob for ' + repoPath);
    checkRef(hit.blob);
    return decode(git(['cat-file', 'blob', hit.blob]));
  }
  checkRef(source);
  return decode(git(['show', source + ':' + repoPath]));
}

function blobsOf(source, paths) {
  const out = new Map();
  if (source === 'tree') {
    const ids = git(['hash-object', '--'].concat(paths)).toString('utf8').split('\n').filter(Boolean);
    paths.forEach((p, i) => out.set(p, ids[i]));
  } else if (typeof source === 'object') {
    source.blobs.forEach((b) => out.set(b.path, b.blob));
  } else {
    const lines = git(['ls-tree', source, '--'].concat(paths)).toString('utf8').split('\n').filter(Boolean);
    for (const line of lines) {
      const m = /^\d+ blob ([0-9a-f]+)\t(.+)$/.exec(line);
      if (m !== null) out.set(m[2], m[1]);
    }
  }
  return out;
}

function commitOf(source) {
  if (source === 'tree') return 'tree';
  if (typeof source === 'object') return 'blobs';
  return git(['rev-parse', '--verify', source]).toString('utf8').trim();
}

function applyPatches(repoPath, text, list) {
  let out = text;
  for (const pair of list) {
    const search = pair[0];
    const at = out.indexOf(search);
    if (search === '' || at === -1 || out.indexOf(search, at + 1) !== -1) {
      throw new Error('patch does not match: ' + repoPath);
    }
    out = out.slice(0, at) + pair[1] + out.slice(at + search.length);
  }
  return out;
}

// Loads the engine of `source` into this process: { SG, identity }. `patches`: { '<repoPath>': [[search,
// replacement], ...] }, every search exactly once; `probes === true` applies the probes of probes.cjs.
function loadEngine(options) {
  const opts = options || {};
  const source = opts.source;
  const patches = opts.patches === undefined || opts.patches === null ? null : opts.patches;
  const withProbes = opts.probes === true;
  if (loadedOnce) throw new Error('one engine per process');

  const paths = loadedPaths();
  const prepared = [];
  for (const repoPath of paths) {
    const text = readSource(source, repoPath);
    let code = text;
    if (patches !== null && Object.prototype.hasOwnProperty.call(patches, repoPath)) {
      code = applyPatches(repoPath, code, patches[repoPath]);
    }
    if (withProbes) code = probesModule.applyProbes(repoPath, code);
    prepared.push({ path: repoPath, sha256: sha256(text), code });
  }
  if (patches !== null) {
    for (const repoPath of Object.keys(patches)) {
      if (paths.indexOf(repoPath) === -1) throw new Error('patch not applied: ' + repoPath);
    }
  }
  const commit = commitOf(source);
  const blobs = blobsOf(source, paths);
  const files = prepared.map((p) => {
    if (!blobs.has(p.path)) throw new Error('no blob for ' + p.path);
    return { path: p.path, sha256: p.sha256, blob: blobs.get(p.path) };
  });

  loadedOnce = true; // set before the first file runs: a load that fails partway still blocks a second load
  for (const p of prepared) vm.runInThisContext(p.code, { filename: p.path });

  return {
    SG: globalThis.SG,
    identity: {
      source: typeof source === 'string' ? source : 'blobs',
      commit,
      files,
      combined: sha256(files.map((f) => f.path + ' ' + f.sha256).join('\n')),
      patchSha: patches === null ? null : sha256(JSON.stringify(patches)),
      probeSha: withProbes ? sha256(JSON.stringify(probesModule.PROBES)) : null
    }
  };
}

module.exports = { loadEngine, ENGINE_FILES, checkFileList, readSource, repoPathOf, sha256, REPO };
