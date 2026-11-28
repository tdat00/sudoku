'use strict';

/*
 * Self-test of the improve-generating harness.
 *   node selftest.cjs --part=a   loader, probes, instrumentation, recorder schema (T02a)
 *   node selftest.cjs --part=b   comparator, difference descriptor, windows, pinned check (T02b)
 *   node selftest.cjs --part=c   timing statistics, plain arguments, census comparison (T02c)
 *   node selftest.cjs --part=d   boundary case files, positions, writer, injector, case runner (T03a)
 *   node selftest.cjs --part=e   the N4 admission candidate, the admission rule, plain --pilot (T13a)
 *   node selftest.cjs --part=g   the admission profile: list, patches, hooks, blocks (T14b)
 *   node selftest.cjs --part=h   the admission report: bound, verdict classes, evidence rules (T14c)
 *   node selftest.cjs --part=i   the B1 soundness counter and its check (T16)
 *   node selftest.cjs --part=j   the checkpoint diagnostics of a record (T19a)
 *   node selftest.cjs --part=k   the Hell 1 diagnosis: analysis, classes, X bound (T21)
 *   node selftest.cjs --part=l   the qualification manifest: families, bound rule, source identity (T22a)
 * It generates no puzzle and runs no request on the real engine. Prints one `ok: <case>` line per case and
 * `selftest <part> ok` when every case has its verdict; the first failing case stops it with exit 1.
 */

const vm = require('vm');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const childProcess = require('child_process');
const loader = require('./lib/load.cjs');
const probes = require('./lib/probes.cjs');
const instrumentation = require('./lib/instrument.cjs');

const REFERENCE = '372112c8';
const H64 = 'a'.repeat(64);

function expectThrows(fn, pattern, label) {
  let caught = null;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  if (caught === null) throw new Error(label + ': nothing was thrown');
  if (!pattern.test(caught.message)) {
    throw new Error(label + ': wrong error: ' + caught.message + ' (wanted ' + pattern + ')');
  }
  return caught.message;
}

function assert(condition, label) {
  if (!condition) throw new Error('failed: ' + label);
}

function pass(name) {
  process.stdout.write('ok: ' + name + '\n');
}

// ---- file list ----

function caseFileList() {
  assert(loader.checkFileList() === 40, 'the first 40 entries equal node-runner.js');
  assert(loader.ENGINE_FILES.length === 43, 'ENGINE_FILES has 40 + 3 fixtures');
  pass('file list: the 40 engine entries equal those of generator/tests/node-runner.js');
}

// ---- probe table ----

function caseProbeTable() {
  const required = probes.PROBES.filter((e) => !e.optional);
  assert(required.length === 26, 'the table has 26 non-optional entries');
  const files = Array.from(new Set(probes.PROBES.map((e) => e.file)));
  for (const source of [REFERENCE, 'tree']) {
    let sites = 0;
    for (const file of files) {
      const text = loader.readSource(source, file);
      const result = probes.applyProbesTo(file, text, probes.PROBES);
      const wanted = probes.PROBES.filter((e) => e.file === file).map((e) => e.id).sort();
      assert(JSON.stringify(result.applied.slice().sort()) === JSON.stringify(wanted),
        source + ' ' + file + ': every entry applies exactly once');
      const count = result.text.split('SG.__ig5Probe(').length - 1;
      assert(count === wanted.length, source + ' ' + file + ': ' + count + ' probe calls');
      new vm.Script(result.text, { filename: file });
      const undone = result.text.replace(
        /\(SG\.__ig5Probe && SG\.__ig5Probe\([^\n]*?, '[a-z.]+'\), ([A-Za-z_$][\w$.]*)\.check\(\)\);/g,
        '$1.check();');
      assert(undone === text, source + ' ' + file + ': a probe changes nothing but its site');
      sites += result.applied.length;
    }
    assert(sites === 26, source + ': 26 sites');
  }
  pass('probe table applies: 26 sites, each exactly once, to ' + REFERENCE + ' and to the tree');
}

// ---- the world of the built-in texts ----

const TECHNIQUES = 'core/js/engine/techniques.js';

function buildWorld(builtinText, table) {
  const context = vm.createContext({});
  for (const file of ['core/js/engine/ns.js', 'core/js/engine/errors.js', 'core/js/engine/budget.js', TECHNIQUES]) {
    vm.runInContext(loader.readSource('tree', file), context, { filename: file });
  }
  vm.runInContext([
    'SG.logicalSolver = { solve: function (model, givens, options) {',
    '  const out = [];',
    '  const ctx = { options: options, check: function () { options.budget.check(); } };',
    '  SG.techniques.list().forEach(function (def) { out.push(def.find(model, {}, ctx)); });',
    '  return out;',
    '} };'
  ].join('\n'), context, { filename: 'builtin-solver.js' });
  const code = probes.applyProbesTo('builtin.js', builtinText, table).text;
  vm.runInContext(code, context, { filename: 'builtin.js' });
  const SG = context.SG;
  const controller = instrumentation.instrument(SG, 'full');
  return {
    SG,
    run: () => controller.measure((budget) => SG.logicalSolver.solve(null, null, { budget })),
    context
  };
}

function finders(secondBody) {
  return [
    '(function () {',
    '  function first(ctx) {',
    '    const run = { work: 0 };',
    '    run.work += 5;',
    '    ctx.check();',
    '    run.work += 7;',
    '    ctx.check();',
    '    return run.work;',
    '  }',
    '  function second(ctx) {',
    '    const run = { work: 0 };',
    secondBody,
    '    return run.work;',
    '  }',
    '  function add(id, order, body) {',
    '    SG.techniques.register({ id: id, group: \'basic\', baseCost: 1, order: order, i18nKey: \'k\', find: body });',
    '  }',
    '  add(\'tfirst\', 1, function (m, s, c) { return { work: first(c) }; });',
    '  add(\'tsecond\', 2, function (m, s, c) { return { work: second(c) }; });',
    '  add(\'tobs\', 3, function (m, s, c) {',
    '    c.options.onPatternWork({ id: \'obs\', work: 2, limit: 9, capHit: null, retained: SG.RETAINED });',
    '    return null;',
    '  });',
    '})();',
    ''
  ].join('\n');
}

const BUILTIN_TABLE = [
  { id: 't.first', file: 'builtin.js', fn: 'function first(ctx) {', near: null, expr: 'run.work', optional: false },
  { id: 't.second', file: 'builtin.js', fn: 'function second(ctx) {', near: null, expr: 'run.work', optional: false }
];

function caseMovedCheck() {
  const checkAfter = '    run.work += 3;\n    ctx.check();\n    run.work += 4;';
  const checkBefore = '    ctx.check();\n    run.work += 3;\n    run.work += 4;';
  const a = buildWorld(finders(checkAfter), BUILTIN_TABLE);
  const b = buildWorld(finders(checkBefore), BUILTIN_TABLE);
  a.SG.RETAINED = 1;
  b.SG.RETAINED = 1;
  const one = a.run();
  const two = b.run();
  assert(JSON.stringify(one.value) === JSON.stringify(two.value), 'the final work of every finder is equal');
  assert(one.checks === two.checks && one.checks === 3, 'the number of checks is equal (3)');
  assert(one.stats.transcript.sha !== two.stats.transcript.sha, 'the transcript differs');
  assert(one.stats.chunks.tsecond[0] !== two.stats.chunks.tsecond[0], 'the call digest of the moved check differs');
  assert(one.stats.chunks.tfirst[0] === two.stats.chunks.tfirst[0], 'the unmoved finder keeps its digest');
  assert(JSON.stringify(one.stats.transcript.perId) === JSON.stringify(two.stats.transcript.perId),
    'the per-finder check counts are equal');
  const again = a.run();
  assert(again.stats.transcript.sha === one.stats.transcript.sha, 'a second request of the same world is equal');
  pass('moved check: the position differs, the final work and the number of checks stay equal');
}

function casePatches() {
  const ns = 'core/js/engine/ns.js';
  const twice = expectThrows(() => loader.loadEngine({ source: 'tree', patches: { [ns]: [['define(', 'x(']] } }),
    /^patch does not match: core\/js\/engine\/ns\.js$/, 'a search that occurs twice');
  expectThrows(() => loader.loadEngine({ source: 'tree', patches: { [ns]: [['no such text anywhere', 'x']] } }),
    /^patch does not match: /, 'a search that does not occur');
  expectThrows(() => loader.loadEngine({ source: 'tree', patches: { 'core/js/engine/not-loaded.js': [['a', 'b']] } }),
    /^patch not applied: core\/js\/engine\/not-loaded\.js$/, 'a path that is not loaded');
  expectThrows(() => loader.loadEngine({ source: { blobs: [] } }), /^missing blob for /, 'a missing blob');
  expectThrows(() => loader.loadEngine({ source: 'no-such-commit-zzz' }), /./, 'a missing commit');
  assert(twice.length > 0, 'message');
  const partway = [
    'const loader = require(' + JSON.stringify(path.join(__dirname, 'lib', 'load.cjs')) + ');',
    'const patches = { \'core/js/engine/ns.js\': [[\'define(\\\'VERSION\\\', \\\'1.0.0\\\');\', \'throw new Error(\\\'boom\\\');\']] };',
    'try { loader.loadEngine({ source: \'tree\', patches }); console.log(\'no throw\'); }',
    'catch (e) { console.log(\'first:\' + e.message); }',
    'try { loader.loadEngine({ source: \'tree\' }); console.log(\'no throw\'); }',
    'catch (e) { console.log(\'second:\' + e.message); }'
  ].join('\n');
  const lines = childProcess.execFileSync(process.execPath, ['-e', partway], { cwd: loader.REPO }).toString()
    .trim().split(/\r?\n/);
  assert(lines.length === 2 && lines[0] === 'first:boom' && lines[1] === 'second:one engine per process',
    'a load that fails partway blocks a second load (' + lines.join(' | ') + ')');
  pass('patch exactly once / not applied / no fallback: the errors are thrown');
}

function caseObserver() {
  const world = buildWorld(finders('    run.work += 1;\n    ctx.check();'), BUILTIN_TABLE);
  world.SG.RETAINED = 1;
  const one = world.run();
  world.SG.RETAINED = 2;
  const two = world.run();
  assert(one.stats.observers.obs !== two.stats.observers.obs, 'the observer streams differ');
  assert(one.stats.recordCount.obs === 1 && one.stats.workSum.obs === 2, 'count and work sum of the records');
  assert(one.stats.transcript.sha === two.stats.transcript.sha, 'the transcript is equal');
  assert(JSON.stringify(one.stats.findings) === JSON.stringify(two.stats.findings), 'the findings are equal');
  assert(one.stats.chunks.tobs[0] !== two.stats.chunks.tobs[0], 'the call digest holds the whole record');
  assert(one.stats.nulls.tobs === 1, 'the null call is counted');
  pass('observer-only change: two records that differ only in retained give different streams');
}

// ---- record schema ----

function okRequest(version) {
  return {
    key: { variant: 'classic9', level: 'easy', seed: 7, options: {} },
    effective: { generatorVersion: version },
    outcome: 'ok',
    error: null,
    overridden: false,
    result: {
      puzzleSha: H64, regressionHash: '0123456789abcdef', exact: true, attempts: 1, rating: { score: 1 },
      work: {}, warnings: [], target: null, digLog: [], checks: 5,
      transcript: { sha: H64, perId: { none: 1 } }, findings: { x: H64 }, nulls: { x: 0 }, observers: {},
      recordCount: {}, workSum: {}, chunks: { x: [H64] }
    },
    diagnostics: { wallMs: 1.5 }
  };
}

function sampleFile(version) {
  return {
    schema: 'ig5-record-2',
    comparisonMode: 'e0',
    instrument: 'full',
    recorder: { generatorVersion: null, soundness: false, checkpoints: false },
    identity: {
      source: 'tree', commit: 'tree', files: [{ path: 'core/js/engine/ns.js', sha256: H64, blob: 'b'.repeat(40) }],
      combined: H64, patchSha: null, probeSha: H64
    },
    population: { manifest: 'generator/tests/artifacts/improve-generating-v5/manifests/corpus.json', sha256: H64,
      shard: '1/6' },
    requests: [okRequest(version)]
  };
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function caseSchema() {
  assert(instrumentation.validateRecordFile(sampleFile(1)) === true, 'a valid file is accepted');
  const noOutcome = sampleFile(1);
  delete noOutcome.requests[0].outcome;
  expectThrows(() => instrumentation.validateRecordFile(noOutcome), /^requests\[0\]\.outcome: /, 'no outcome');
  const okNoResult = sampleFile(1);
  okNoResult.requests[0].result = null;
  expectThrows(() => instrumentation.validateRecordFile(okNoResult), /^requests\[0\]\.result: /, 'ok without result');
  const errorWithResult = sampleFile(1);
  errorWithResult.requests[0].outcome = 'error';
  errorWithResult.requests[0].error = { code: 'budget.exceeded', message: 'm' };
  expectThrows(() => instrumentation.validateRecordFile(errorWithResult), /^requests\[0\]\.result: /,
    'error with a result');
  const errorOk = copy(errorWithResult);
  errorOk.requests[0].result = null;
  assert(instrumentation.validateRecordFile(errorOk) === true, 'a valid error request is accepted');
  const extra = sampleFile(1);
  extra.requests[0].result.surprise = 1;
  expectThrows(() => instrumentation.validateRecordFile(extra), /^requests\[0\]\.result\.surprise: /, 'extra field');
  const native = sampleFile(1);
  native.instrument = 'native';
  expectThrows(() => instrumentation.validateRecordFile(native), /^requests\[0\]\.result\.transcript: /,
    'a native file with a full result');
  pass('record schema: three malformed requests are each rejected with their path');
}

function caseRebased() {
  const valid = sampleFile(2);
  valid.rebasedFrom = { mode: 'e1', file: 'e1-3.json', sha256: H64 };
  assert(instrumentation.validateRecordFile(valid) === true, 'a valid rebasedFrom is accepted');
  const bad = (label, change) => {
    const file = copy(valid);
    change(file);
    expectThrows(() => instrumentation.validateRecordFile(file), /^(rebasedFrom|requests|comparisonMode)/, label);
  };
  bad('mode e0', (f) => { f.rebasedFrom.mode = 'e0'; });
  bad('63 characters', (f) => { f.rebasedFrom.sha256 = 'a'.repeat(63); });
  bad('upper-case hex', (f) => { f.rebasedFrom.sha256 = 'A'.repeat(64); });
  bad('generator version 1', (f) => { f.requests[0].effective.generatorVersion = 1; });
  bad('options with generatorVersion 2', (f) => { f.requests[0].key.options = { generatorVersion: 2 }; });
  bad('a directory in the file name', (f) => { f.rebasedFrom.file = 'dir/e1-3.json'; });
  bad('comparisonMode e1', (f) => { f.comparisonMode = 'e1'; });
  bad('an error request', (f) => {
    f.requests[0].outcome = 'error';
    f.requests[0].error = { code: 'c', message: 'm' };
    f.requests[0].result = null;
  });
  bad('another field', (f) => { f.rebasedFrom.extra = 1; });
  pass('rebased form: the valid form is accepted, five malformed forms (and more) are rejected');
}

function caseRecorder() {
  const missing = sampleFile(1);
  delete missing.recorder;
  expectThrows(() => instrumentation.validateRecordFile(missing), /^recorder: /, 'no recorder');
  const text = sampleFile(1);
  text.recorder.checkpoints = 'no';
  expectThrows(() => instrumentation.validateRecordFile(text), /^recorder\.checkpoints: /, 'checkpoints not a boolean');
  pass('recorder: a file without recorder and one with recorder.checkpoints "no" are each rejected');
}

// ---- sources agree ----

function caseSourcesAgree() {
  const file = 'core/js/engine/ns.js';
  const out = childProcess.execFileSync('git', ['ls-tree', REFERENCE, '--', file], { cwd: loader.REPO }).toString();
  const blob = /^\d+ blob ([0-9a-f]+)\t/.exec(out)[1];
  const fromCommit = loader.readSource(REFERENCE, file);
  const fromBlob = loader.readSource({ blobs: [{ path: file, blob }] }, file);
  const fromTree = loader.readSource('tree', file);
  assert(fromCommit === fromBlob && fromBlob === fromTree, 'one normalized text');
  assert(!/\r|\uFEFF/.test(fromCommit), 'LF only, no BOM');
  const sums = [fromCommit, fromBlob, fromTree].map(loader.sha256);
  assert(sums[0] === sums[1] && sums[1] === sums[2], 'one SHA-256');
  pass('sources agree: ' + file + ' from ' + REFERENCE + ', from blob ' + blob.slice(0, 8) + ' and from the tree');
}

// ---- the real engine loads, probes and instrumentation ----

function caseRequest() {
  const world = buildWorld(finders('    run.work += 1;\n    ctx.check();'), BUILTIN_TABLE);
  const SG = world.SG;
  SG.RETAINED = 1;
  vm.runInContext([
    'SG.fixtures = {',
    '  toolRecords: { withRequestedLevel: function (v, l, fn) { return { value: fn(), overridden: l === \'hell1\' }; } },',
    '  perfTools: { serialize: function (r) { return \'p:\' + r.givens.join(\',\'); },',
    '    hash64: function () { return \'0123456789abcdef\'; } }',
    '};',
    'SG.pipeline = { run: function (config, emit, budget) {',
    '  if (config.seed === 13) throw new SG.errors.GenerationError(\'budget.exceeded\', {});',
    '  SG.logicalSolver.solve(null, null, { budget: budget });',
    '  return { givens: [1, 2], exact: true, attempts: 1, rating: { score: 2, level: \'easy\' }, work: { a: 1 },',
    '    warnings: [], target: null, digLog: [], config: config };',
    '} };'
  ].join('\n'), world.context);
  const base = { variant: 'classic9', level: 'easy', seed: 7, options: {} };
  const plain = instrumentation.runRequest(SG, base);
  assert(plain.outcome === 'ok' && plain.effective.generatorVersion === 1 && plain.overridden === false,
    'an ok request of version 1');
  assert(plain.result.checks === 3 && plain.result.transcript.perId.tfirst === 2, 'checks and per-finder counts');
  assert(plain.result.chunks.tfirst.length === 1 && Object.keys(plain.result.findings).length === 3, 'chunks');
  const hidden = instrumentation.runRequest(SG, { variant: 'classic9', level: 'hell1', seed: 7,
    options: { generatorVersion: 2 } });
  assert(hidden.overridden === true && hidden.effective.generatorVersion === 2 &&
    JSON.stringify(hidden.key.options) === '{"generatorVersion":2}', 'a hidden level and a requested version');
  const failed = instrumentation.runRequest(SG, { variant: 'classic9', level: 'easy', seed: 13, options: {} });
  assert(failed.outcome === 'error' && failed.error.code === 'budget.exceeded' && failed.result === null,
    'an error request');
  assert(failed.effective.generatorVersion === 1, 'an error request without GENERATOR_VERSION is version 1');
  SG.pipeline.GENERATOR_VERSION = 2;
  const failedDefault = instrumentation.runRequest(SG, { variant: 'classic9', level: 'easy', seed: 13, options: {} });
  assert(failedDefault.effective.generatorVersion === 2, 'an error request takes the default GENERATOR_VERSION');
  const failedAsked = instrumentation.runRequest(SG, { variant: 'classic9', level: 'easy', seed: 13,
    options: { generatorVersion: 1 } });
  assert(failedAsked.effective.generatorVersion === 1, 'an error request keeps the requested version');
  const file = sampleFile(1);
  file.requests = [plain, hidden, failed, failedDefault, failedAsked];
  assert(instrumentation.validateRecordFile(file) === true, 'the records of runRequest are valid');
  pass('request records: ok, hidden level with a version, and error outcomes validate (stub pipeline)');
}

function caseEngine() {
  const loaded = loader.loadEngine({ source: 'tree', probes: true });
  const SG = loaded.SG;
  assert(loaded.identity.files.length === 43, 'identity lists 43 files');
  assert(/^[0-9a-f]{64}$/.test(loaded.identity.combined) && /^[0-9a-f]{64}$/.test(loaded.identity.probeSha),
    'combined and probe digests');
  assert(loaded.identity.patchSha === null && loaded.identity.commit === 'tree', 'no patch, tree commit');
  assert(typeof SG.pipeline.run === 'function' && typeof SG.fixtures.perfTools.hash64 === 'function',
    'pipeline and fixtures are loaded');
  expectThrows(() => loader.loadEngine({ source: 'tree' }), /^one engine per process$/, 'a second load');
  const before = SG.techniques.list().map((t) => t.id);
  instrumentation.instrument(SG, 'full');
  const after = SG.techniques.list().map((t) => t.id);
  assert(JSON.stringify(before) === JSON.stringify(after) && before.length > 10, 'the ladder keeps its order');
  expectThrows(() => instrumentation.instrument(SG, 'native'), /already instrumented/, 'a second instrument');
  const unknown = instrumentation.runRequest(SG, { variant: 'no-such-variant', level: 'easy', seed: 1, options: {} });
  assert(unknown.outcome === 'error' && unknown.result === null && unknown.error.code === 'variant.unknown',
    'an unknown variant is an error request, not a throw');
  pass('engine: loads from the tree with probes (' + before.length + ' techniques), one engine per process');
}

// ---- part b: comparator, descriptors, windows, pinned check ----

const comparison = require('./lib/compare.cjs');
const compareCli = require('./compare.cjs');
const pinned = require('./tools/check-pinned.cjs');

const MANIFEST = 'generator/tests/artifacts/improve-generating-v5/manifests/corpus.json';
const KEYS = ['classic9/easy:1', 'classic9/normal:2', 'jigsaw9/hard:3'];

function corpusOf(keys) {
  const requests = keys.map((key) => {
    const m = /^(.+)\/(.+):(\d+)$/.exec(key);
    return { key, variant: m[1], level: m[2], seed: Number(m[3]), sources: ['x'], expectedMs: 1, shard: 1 };
  });
  return JSON.stringify({ schema: 'ig5-corpus-1', shards: 1, count: keys.length, requests }, null, 2) + '\n';
}

const CORPUS = corpusOf(KEYS);
const CORPUS_SHA = comparison.sha256(comparison.normalizeText(CORPUS));

function dg(label) {
  return comparison.sha256(label);
}

function bOk(key, version, edit) {
  const m = /^(.+)\/(.+):(\d+)$/.exec(key);
  const request = {
    key: { variant: m[1], level: m[2], seed: Number(m[3]), options: {} },
    effective: { generatorVersion: version },
    outcome: 'ok',
    error: null,
    overridden: false,
    result: {
      puzzleSha: dg('puzzle ' + key), regressionHash: '0123456789abcdef', exact: true, attempts: 2,
      rating: { score: 3 }, work: { a: 1 }, warnings: [], target: null,
      digLog: [{ op: 'remove', cells: [1] }, { op: 'reject', cells: [2, 3], reason: 'search' }], checks: 40,
      transcript: { sha: dg('transcript ' + key), perId: { nakedPair: 3, xWing: 1 } },
      findings: { nakedPair: dg('f1'), xWing: dg('f2') }, nulls: { nakedPair: 0, xWing: 1 },
      observers: { obs: dg('o1') }, recordCount: { obs: 1 }, workSum: { obs: 2 },
      chunks: { nakedPair: [dg('np0'), dg('np1'), dg('np2')], xWing: [dg('xw0')] }
    },
    diagnostics: { wallMs: 2.5 }
  };
  if (edit !== undefined) edit(request);
  return request;
}

function bError(key, version, code, message) {
  const request = bOk(key, version);
  request.outcome = 'error';
  request.error = { code, message };
  request.result = null;
  return request;
}

function nativeOf(request) {
  const out = copy(request);
  if (out.result !== null) {
    for (const name of ['transcript', 'findings', 'nulls', 'observers', 'recordCount', 'workSum', 'chunks']) {
      delete out.result[name];
    }
  }
  return out;
}

// One record file as { name, text }; `meta`: { mode, instrument, sha, name }.
function bArm(requests, meta) {
  const m = meta || {};
  const instrument = m.instrument || 'full';
  const file = {
    schema: 'ig5-record-2',
    comparisonMode: m.mode || 'e0',
    instrument,
    recorder: { generatorVersion: null, soundness: false, checkpoints: false },
    identity: {
      source: m.source || 'tree', commit: m.commit || 'tree',
      files: [{ path: 'core/js/engine/ns.js', sha256: dg('ns'), blob: 'b'.repeat(40) }],
      combined: dg('combined'), patchSha: null, probeSha: instrument === 'full' ? dg('probes') : null
    },
    population: { manifest: MANIFEST, sha256: m.sha || CORPUS_SHA, shard: '1/1' },
    requests: instrument === 'native' ? requests.map(nativeOf) : requests
  };
  instrumentation.validateRecordFile(file);
  return [{ name: m.name || 'arm-1.json', text: JSON.stringify(file, null, 2).replace(/\n/g, '\r\n') + '\r\n' }];
}

function base(version) {
  return KEYS.map((key) => bOk(key, version === undefined ? 1 : version));
}

function run(mode, a, b, extra) {
  return comparison.compare(Object.assign({
    mode, a, b, corpusText: CORPUS, populationManifest: MANIFEST, versionA: 1, versionB: 2
  }, extra || {}));
}

function runE0(a, b) {
  return run('e0', bArm(a), bArm(b));
}

function runE1(a, b, extra) {
  return run('e1', bArm(a), bArm(b, { mode: 'e1' }), extra);
}

function runNoop(a, b) {
  return run('noop', bArm(a, { instrument: 'native' }), bArm(b));
}

function expectEqual(result, summary, label) {
  assert(result.exitCode === 0 && result.summary === summary, label + ': ' + result.lines.join(' | '));
}

function expectDiffer(result, pattern, label) {
  assert(result.exitCode === 1 && /DIFFER|INVALID/.test(result.summary), label + ': ' + result.lines.join(' | '));
  if (pattern !== undefined) assert(pattern.test(result.lines.join('\n')), label + ': ' + result.lines.join(' | '));
}

function caseIdentical() {
  expectEqual(runE0(base(), base()), 'E0 EQUAL 3 keys', 'e0');
  expectEqual(runE1(base(), base(), { versionB: 1 }), 'E1 EQUAL 3 keys (0 refusal-reason changes)', 'e1');
  expectEqual(runNoop(base(), base()), 'NOOP EQUAL 3 keys', 'noop');
  pass('identical arms: e0, e1 and noop are equal');
}

function caseKeys() {
  const two = base().slice(0, 2);
  const missing = [runE0(two, two), runE1(two, two, { versionB: 1 }), runNoop(two, two)];
  missing.forEach((r, i) => expectDiffer(r, /jigsaw9\/hard:3\|\{\}: missing in A; missing in B/, 'missing key, mode ' + i));
  assert(missing.every((r) => /DIFFER 1 of 3 keys$/.test(r.summary)), 'a key that both arms miss still counts');
  const extra = base().concat([bOk('classic9/hard:9', 1)]);
  expectDiffer(runE0(base(), extra), /classic9\/hard:9\|\{\}: extra in B/, 'extra key');
  const twice = base().concat([bOk(KEYS[0], 1)]);
  expectDiffer(runE0(twice, base()), /classic9\/easy:1\|\{\}: duplicate in A \(2 records\)/, 'duplicate key');
  expectDiffer(runNoop(base(), twice), /duplicate in B/, 'duplicate key, noop');
  pass('keys: a key missing in both arms, an extra key and a duplicate key each fail');
}

function caseOptions() {
  const b = base();
  b[0].key.options = { generatorVersion: 2 };
  expectDiffer(runE0(base(), b), /key\.options\.generatorVersion: A=undefined B=2/, 'options');
  const v = base();
  v[1].effective.generatorVersion = 2;
  expectDiffer(runE0(base(), v), /effective\.generatorVersion: A=1 B=2/, 'generator version');
  const all = base(2);
  expectEqual(runE1(base(), all), 'E1 EQUAL 3 keys (0 refusal-reason changes)', 'e1 with the declared versions');
  expectDiffer(runE1(base(), all, { versionB: 3 }), /expected 1 in A and 3 in B/, 'e1 with another declared version');
  expectDiffer(runE1(base(), all, { versionA: 2, versionB: 1 }), /expected 2 in A and 1 in B/, 'e1 versions swapped');
  pass('options and versions: different options and versions fail e0; e1 passes only with the declared versions');
}

function caseErrors() {
  const a = base();
  const b = base();
  a[1] = bError(KEYS[1], 1, 'budget.exceeded', 'too long');
  b[1] = bError(KEYS[1], 1, 'budget.exceeded', 'too long');
  expectEqual(runE0(a, b), 'E0 EQUAL 3 keys', 'equal errors, e0');
  expectEqual(runNoop(a, b), 'NOOP EQUAL 3 keys', 'equal errors, noop');
  expectDiffer(runE1(a, b, { versionB: 1 }), /an error row fails e1/, 'equal errors, e1');
  const c = base();
  c[1] = bError(KEYS[1], 1, 'budget.exceeded', 'another text');
  expectDiffer(runE0(a, c), /error\.message/, 'different messages, e0');
  expectDiffer(runNoop(a, c), /error\.message/, 'different messages, noop');
  const d = base();
  d[1] = bError(KEYS[1], 1, 'budget.cancelled', 'too long');
  expectDiffer(runE0(a, d), /error\.code: A="budget\.exceeded" B="budget\.cancelled"/, 'different codes');
  expectDiffer(runE0(a, base()), /outcome: A="error budget\.exceeded: too long" B="ok"/, 'an error in one arm only');
  pass('errors: equal error rows pass e0 and noop and fail e1; different errors fail');
}

function caseObserverAndMoved() {
  const observer = base();
  observer[0].result.observers = { obs: dg('o2') };
  observer[0].result.chunks.nakedPair[1] = dg('np1 with another observer');
  expectDiffer(runE0(base(), observer), /result\.chunks\.nakedPair\[1\]/, 'observer-only change');
  expectEqual(runNoop(base(), observer), 'NOOP EQUAL 3 keys', 'noop does not compare the observer streams');
  const moved = base();
  moved[2].result.transcript.sha = dg('moved transcript');
  moved[2].result.chunks.xWing = [dg('xw0 moved')];
  const r = runE0(base(), moved);
  expectDiffer(r, /result\.chunks\.xWing\[0\]/, 'moved check, e0');
  assert(/first differing chunk: xWing chunk 0/.test(r.lines.join('\n')), 'the first differing chunk is named');
  expectEqual(runE1(base(), moved, { versionB: 1 }), 'E1 EQUAL 3 keys (0 refusal-reason changes)', 'moved check, e1');
  pass('observer-only change fails e0; a moved check with equal work and checks fails e0 and passes e1');
}

function caseRefusals() {
  const log = (reason) => [{ op: 'remove', cells: [1] }, { op: 'reject', cells: [2, 3], reason }];
  const a = base();
  const b = base();
  a[0].result.digLog = log('techniques');
  b[0].result.digLog = log('tooHard');
  expectDiffer(runE0(a, b), /result\.digLog\[1\]\.reason: A="techniques" B="tooHard"/, 'refusal reason, e0');
  expectEqual(runE1(a, b, { versionB: 1 }), 'E1 EQUAL 3 keys (1 refusal-reason changes)', 'refusal reason, e1');
  expectDiffer(runE1(b, a, { versionB: 1 }), /result\.digLog\[1\]\.reason: A="tooHard" B="techniques"/, 'reverse');
  const other = base();
  other[0].result.digLog = [{ op: 'remove', cells: [1] }, { op: 'reject', cells: [9], reason: 'tooHard' }];
  expectDiffer(runE1(a, other, { versionB: 1 }), /result\.digLog\[1\]\.cells/, 'a refusal with other cells');
  const checks = base();
  checks[0].result.checks = 39;
  expectEqual(runE1(base(), checks, { versionB: 1 }), 'E1 EQUAL 3 keys (0 refusal-reason changes)', 'fewer checks');
  expectDiffer(runE1(checks, base(), { versionB: 1 }), /result\.checks: A=39 B=40/, 'more checks');
  pass('refusal reasons: techniques to tooHard passes e1 only, the reverse fails; checks may fall');
}

function caseHeader() {
  const other = bArm(base(), { sha: dg('another population') });
  expectDiffer(run('e0', bArm(base()), other), /population\.sha256 differs/, 'population digest');
  expectDiffer(run('e0', bArm(base()), bArm(base(), { instrument: 'native' })), /instrument is native, must be full/,
    'native arm in e0');
  expectDiffer(run('e1', bArm(base()), bArm(base()), { versionB: 1 }), /comparisonMode is e0, must be e1/, 'e1 arm');
  expectDiffer(run('noop', bArm(base()), bArm(base())), /instrument is full, must be native/, 'full arm A in noop');
  const stray = [{ name: 'x.json', text: '{"schema":"ig5-record-1"}\r\n' }];
  expectDiffer(run('e0', bArm(base()), stray), /schema is "ig5-record-1"/, 'another schema');
  pass('headers: another population digest, wrong metadata and another schema are each rejected');
}

function caseDescriptorWritten() {
  const a = base();
  const b = base();
  b[0].result.puzzleSha = dg('another puzzle');
  b[1].result.chunks.nakedPair[2] = dg('np2 changed');
  b[1].result.chunks.xWing[0] = dg('xw0 changed');
  b[2].result.chunks.nakedPair[0] = dg('np0 changed');
  const r = run('e0', bArm(a, { name: 'a-1.json' }), bArm(b, { name: 'b-1.json' }), { difference: true });
  assert(r.exitCode === 1 && r.descriptor !== null, 'a differing e0 writes a descriptor');
  const d = r.descriptor;
  assert(d.eligible === true && d.reason === null && d.mode === 'e0', 'eligible');
  assert(JSON.stringify(d.request) === '{"variant":"classic9","level":"normal","seed":2}', 'the second key');
  assert(d.finder === 'nakedPair' && d.chunk === 2 && d.first === 129 && d.count === 64, 'nakedPair, chunk 2, 129');
  assert(d.arms.a.file === 'a-1.json' && d.arms.b.file === 'b-1.json' && d.arms.a.instrument === 'full' &&
    /^[0-9a-f]{64}$/.test(d.arms.a.sha256) && d.arms.a.identity.combined === dg('combined') &&
    JSON.stringify(d.arms.b.options) === '{}', 'the arms');
  assert(d.arms.a.chunkDigest === dg('np2') && d.arms.b.chunkDigest === dg('np2 changed'),
    'each arm names its digest of the chunk');
  assert(d.population.sha256 === CORPUS_SHA && d.population.manifest === MANIFEST, 'the population');
  const text = comparison.renderDifference(d);
  assert(text.indexOf('\r\n') !== -1 && text.indexOf('\n') === text.indexOf('\r\n') + 1 && !/^\uFEFF/.test(text),
    'CRLF without BOM');
  assert(/^\{\r\n {2}"schema": "ig5-difference-1",/.test(text), 'two-space indentation');
  const none = base();
  none[0].result.puzzleSha = dg('only the puzzle');
  const rn = run('e0', bArm(a), bArm(none), { difference: true });
  assert(rn.descriptor.eligible === false && rn.descriptor.reason === 'no-chunk-difference' &&
    rn.descriptor.request === null && rn.descriptor.chunk === null, 'no chunk difference');
  const equal = run('e0', bArm(a), bArm(base()), { difference: true });
  assert(equal.exitCode === 0 && equal.descriptor.eligible === false && equal.descriptor.reason === 'equal' &&
    equal.descriptor.arms === null, 'an equal comparison writes eligible false, reason equal');
  const changedE1 = base();
  changedE1[1].result.puzzleSha = dg('another puzzle in e1');
  changedE1[1].result.chunks.nakedPair[2] = dg('np2 changed');
  const e1 = run('e1', bArm(a), bArm(changedE1, { mode: 'e1' }), { difference: true, versionB: 1 });
  assert(e1.descriptor.mode === 'e1' && e1.descriptor.eligible === true && e1.descriptor.first === 129, 'e1 too');
  pass('descriptor written: second key, nakedPair, chunk 2, first 129; equal and no-chunk-difference are ineligible');
}

function caseDifferenceRefused() {
  expectThrows(() => compareCli.parseArgs(['--mode=noop', '--a=a', '--b=b', '--population=p', '--difference=d.json']),
    /^--difference is not accepted with --mode=noop$/, 'cli');
  expectThrows(() => run('noop', bArm(base(), { instrument: 'native' }), bArm(base()), { difference: true }),
    /^--difference is not accepted with --mode=noop$/, 'library');
  expectThrows(() => compareCli.parseArgs(['--mode=e1', '--a=a', '--b=b', '--population=p']),
    /--version-a and --version-b are required/, 'e1 without versions');
  const parsed = compareCli.parseArgs(['--mode=e1', '--a=a', '--b=b', '--population=p', '--version-a=1', '--version-b=2',
    '--difference=d.json']);
  assert(parsed.versionA === 1 && parsed.versionB === 2 && parsed.difference === 'd.json', 'e1 arguments');
  pass('--difference with --mode=noop is refused');
}

function eligibleDescriptor() {
  const b = base();
  b[1].result.chunks.nakedPair[2] = dg('np2 changed');
  return run('e0', bArm(base(), { name: 'a-1.json' }), bArm(b, { name: 'b-1.json' }), { difference: true }).descriptor;
}

function caseDescriptorSchema() {
  const good = eligibleDescriptor();
  assert(comparison.validateDifferenceFile(good) === true, 'a valid eligible descriptor');
  const noFinder = copy(good);
  noFinder.finder = null;
  expectThrows(() => comparison.validateDifferenceFile(noFinder), /^finder: /, 'finder null');
  const badFirst = copy(good);
  badFirst.first = 128;
  expectThrows(() => comparison.validateDifferenceFile(badFirst), /^first: must be chunk \* 64 \+ 1$/, 'first');
  const noCombined = copy(good);
  delete noCombined.arms.a.identity.combined;
  expectThrows(() => comparison.validateDifferenceFile(noCombined), /^arms\.a\.identity\.combined: is missing$/,
    'identity.combined');
  const noDigest = copy(good);
  delete noDigest.arms.b.chunkDigest;
  expectThrows(() => comparison.validateDifferenceFile(noDigest), /^arms\.b\.chunkDigest: is missing$/, 'no chunkDigest');
  const badDigest = copy(good);
  badDigest.arms.a.chunkDigest = 'xyz';
  expectThrows(() => comparison.validateDifferenceFile(badDigest), /^arms\.a\.chunkDigest: must be lowercase hex$/,
    'chunkDigest not hex');
  const oneArm = copy(good);
  oneArm.arms.a.chunkDigest = null;
  assert(comparison.validateDifferenceFile(oneArm) === true, 'chunkDigest null is accepted');
  const extra = copy(good);
  extra.surprise = 1;
  expectThrows(() => comparison.validateDifferenceFile(extra), /^surprise: is not a field of the schema$/, 'extra');
  const reason = copy(good);
  reason.reason = 'equal';
  expectThrows(() => comparison.validateDifferenceFile(reason), /^reason: /, 'reason on an eligible descriptor');
  const ineligible = comparison.compare({ mode: 'e0', a: bArm(base()), b: bArm(base()), corpusText: CORPUS,
    populationManifest: MANIFEST, difference: true }).descriptor;
  const withChunk = copy(ineligible);
  withChunk.chunk = 0;
  expectThrows(() => comparison.validateDifferenceFile(withChunk), /^chunk: must be null/, 'ineligible with a chunk');
  pass('descriptor schema: finder null, a wrong first and a missing identity.combined are each rejected');
}

function caseWindowPlan() {
  const good = eligibleDescriptor();
  const plan = comparison.windowPlan(good, CORPUS, 'b');
  assert(plan.finder === 'nakedPair' && plan.first === 129 && plan.count === 64 && plan.identity.commit === 'tree' &&
    plan.identity.files.length === 1 && plan.recorder.checkpoints === false &&
    JSON.stringify(plan.request) === '{"variant":"classic9","level":"normal","seed":2}' &&
    JSON.stringify(plan.options) === '{}', 'the plan of an eligible descriptor');
  assert(comparison.windowPlan(good, CORPUS.replace(/\n/g, '\r\n'), 'a').first === 129, 'the digest is of the LF text');
  const ineligible = comparison.compare({ mode: 'e0', a: bArm(base()), b: bArm(base()), corpusText: CORPUS,
    populationManifest: MANIFEST, difference: true }).descriptor;
  expectThrows(() => comparison.windowPlan(ineligible, CORPUS, 'a'), /not eligible \(equal\)/, 'an ineligible descriptor');
  expectThrows(() => comparison.windowPlan(good, CORPUS + ' ', 'a'), /another population/, 'another population digest');
  expectThrows(() => comparison.windowPlan(good, CORPUS, 'c'), /^arm must be a or b$/, 'another arm');
  const elsewhere = copy(good);
  elsewhere.request.seed = 99;
  expectThrows(() => comparison.windowPlan(elsewhere, CORPUS, 'a'), /not a request of the population/,
    'a request outside the corpus');
  pass('windowPlan: an ineligible descriptor, another population digest and a foreign request are each refused');
}

function caseWindowSchema() {
  const good = {
    schema: 'ig5-window-1', descriptor: { file: 'difference-e0.json', sha256: dg('descriptor') }, arm: 'a',
    request: { variant: 'classic9', level: 'normal', seed: 2 }, options: {}, finder: 'nakedPair', first: 129,
    count: 64, reproduced: true, calls: [{ call: 129, checks: ['1@-'], result: null, observers: [] },
      { call: 130, checks: [], result: { work: 3 }, observers: [{ id: 'obs' }] }]
  };
  assert(comparison.validateWindowFile(good) === true, 'a valid window file');
  const badReproduced = copy(good);
  badReproduced.reproduced = 'yes';
  expectThrows(() => comparison.validateWindowFile(badReproduced), /^reproduced: /, 'reproduced not a boolean');
  const noReproduced = copy(good);
  delete noReproduced.reproduced;
  expectThrows(() => comparison.validateWindowFile(noReproduced), /^reproduced: is missing$/, 'no reproduced');
  const unknown = copy(good);
  unknown.reproduced = null;
  assert(comparison.validateWindowFile(unknown) === true, 'reproduced null is accepted');
  const noCalls = copy(good);
  delete noCalls.calls;
  expectThrows(() => comparison.validateWindowFile(noCalls), /^calls: is missing$/, 'no calls');
  const gap = copy(good);
  gap.calls[1].call = 131;
  expectThrows(() => comparison.validateWindowFile(gap), /^calls\[1\]\.call: must be 130$/, 'a gap in the ordinals');
  const many = copy(good);
  many.count = 1;
  expectThrows(() => comparison.validateWindowFile(many), /^calls: holds more than count entries$/, 'too many calls');
  pass('window schema: a file without calls, one with a gap and one with too many calls are each rejected');
}

function caseWindowSource() {
  const files = [{ path: 'core/js/engine/ns.js', sha256: dg('ns'), blob: 'b'.repeat(40) },
    { path: 'core/js/engine/bits.js', sha256: dg('bits'), blob: 'c'.repeat(40) }];
  const identity = (commit) => ({ source: commit, commit, files, combined: dg('c'), patchSha: null, probeSha: dg('p') });
  const same = new Map([[files[0].path, dg('ns')], [files[1].path, dg('bits')]]);
  assert(comparison.windowSource(identity('tree'), same) === 'tree', 'the tree when every file matches');
  const changed = new Map(same);
  changed.set(files[1].path, dg('bits changed'));
  const list = comparison.windowSource(identity('tree'), changed);
  assert(list !== null && typeof list === 'object' && JSON.stringify(list.blobs) ===
    JSON.stringify([{ path: files[0].path, blob: 'b'.repeat(40) }, { path: files[1].path, blob: 'c'.repeat(40) }]),
  'the blob list when a file changed');
  const gone = new Map([[files[0].path, dg('ns')]]);
  assert(typeof comparison.windowSource(identity('tree'), gone) === 'object', 'the blob list when a file is gone');
  assert(comparison.windowSource(identity('tree'), Object.fromEntries(same)) === 'tree', 'a plain object works too');
  const commit = 'd'.repeat(40);
  assert(comparison.windowSource(identity(commit), changed) === commit, 'a commit stays a commit');
  assert(typeof comparison.windowSource(identity('blobs'), same) === 'object', 'blobs stay blobs');
  pass('window source: the blob list for a tree arm whose file changed, the tree when all files match');
}

function caseWindowCapture() {
  for (const finder of ['tsecond', 'tobs']) {
    const world = buildWorld(finders('    run.work += 1;\n    ctx.check();\n    ctx.check();'), BUILTIN_TABLE);
    world.SG.RETAINED = 1;
    const capture = comparison.attachWindowCapture(world.SG, finder, 1, 64);
    const measured = world.run();
    assert(capture.calls.length === 1 && capture.calls[0].call === 1, finder + ': one call, ordinal 1');
    const call = capture.calls[0];
    if (finder === 'tsecond') {
      assert(JSON.stringify(call.checks) === '["1@1","2@-"]', 'checks with the probed position: ' + call.checks);
      assert(JSON.stringify(call.result) === '{"work":1}', 'the result is data: ' + JSON.stringify(call.result));
    } else {
      assert(call.checks.length === 0 && call.result === null && call.observers.length === 1 &&
        call.observers[0].id === 'obs', 'the null call keeps its observer record');
    }
    const digest = comparison.sha256(instrumentation.canonicalJson({ checks: call.checks, result: call.result,
      observers: call.observers }));
    assert(comparison.sha256(digest) === measured.stats.chunks[finder][0], finder + ': the call digests to the chunk');
  }
  const beyond = buildWorld(finders('    run.work += 1;\n    ctx.check();'), BUILTIN_TABLE);
  beyond.SG.RETAINED = 1;
  const window = comparison.attachWindowCapture(beyond.SG, 'tfirst', 2, 64);
  beyond.run();
  assert(window.calls.length === 0, 'a request with fewer calls than the window start gives no call');
  pass('window capture: the captured call has the data of the chunk digest (stub world)');
}

function caseWindowNotReproduced() {
  const chunksOf = (body) => {
    const world = buildWorld(finders(body), BUILTIN_TABLE);
    world.SG.RETAINED = 1;
    return world.run().stats.chunks;
  };
  const same = chunksOf('    run.work += 3;\n    ctx.check();\n    run.work += 4;');
  const moved = chunksOf('    ctx.check();\n    run.work += 3;\n    run.work += 4;');
  const done = (chunks) => ({ outcome: 'ok', result: { chunks } });
  const plan = (digest) => ({ finder: 'tsecond', first: 1, count: 64, chunkDigest: digest });
  assert(comparison.reproducedOf(plan(same.tsecond[0]), done(same)) === true, 'the same engine reproduces');
  assert(comparison.reproducedOf(plan(same.tsecond[0]), done(moved)) === false, 'a differing chunk is false');
  assert(comparison.reproducedOf(plan(null), done(moved)) === null, 'no recorded digest is null');
  assert(comparison.reproducedOf({ finder: 'tsecond', first: 65, count: 64, chunkDigest: same.tsecond[0] },
    done(same)) === false, 'a chunk the request does not make is false');
  assert(comparison.reproducedOf(plan(same.tsecond[0]), { outcome: 'error', result: null }) === false,
    'a failed request is false');
  pass('window not reproduced: a differing chunk gives reproduced false (stub engine)');
}

function casePinned() {
  const fixture = pinned.loadFixture();
  assert(fixture.seeds.length === 20 && pinned.COMBOS.length === 26, 'the fixture and the 26 combinations');
  const requests = pinned.COMBOS.map((combo) => {
    const m = /^(.+)\/(.+)$/.exec(combo);
    const request = bOk(m[1] + '/' + m[2] + ':1', 1);
    request.result.regressionHash = fixture.hashes[combo][0];
    return request;
  });
  const other = bOk('classic9/nightmare:3781267577', 1);
  const good = pinned.checkRequests(requests.concat([other]), fixture);
  assert(good.problems.length === 0 && good.matched === 26 && good.checked === 26, 'every pair matches');
  const bad = requests.map(copy);
  bad[3].result.regressionHash = 'f'.repeat(16);
  const wrong = pinned.checkRequests(bad, fixture);
  assert(wrong.problems.length === 1 && /^PINNED MISMATCH classic9\/veryEasy:1: record f+, fixture /.test(wrong.problems[0]),
    'a wrong hash is reported');
  const failed = requests.map(copy);
  failed[5] = bError('classic9/normal:1', 1, 'x.y', 'm');
  assert(pinned.checkRequests(failed, fixture).problems.length === 1, 'an error row on a pinned pair fails');
  const few = pinned.checkRequests(requests.slice(0, 25), fixture);
  assert(few.problems.length === 1 && /^PINNED INCOMPLETE/.test(few.problems[0]), 'fewer than 26 pairs');
  pass('pinned check: 26 pairs match, a wrong hash, an error row and fewer than 26 pairs each fail');
}

function mainB() {
  caseIdentical();
  caseKeys();
  caseOptions();
  caseErrors();
  caseObserverAndMoved();
  caseRefusals();
  caseHeader();
  caseDescriptorWritten();
  caseDifferenceRefused();
  caseDescriptorSchema();
  caseWindowPlan();
  caseWindowSchema();
  caseWindowSource();
  caseWindowCapture();
  caseWindowNotReproduced();
  casePinned();
  process.stdout.write('selftest b ok\n');
}

// ---- part c: timing statistics and census ----

const plainCli = require('./plain.cjs');
const statsLib = require('./stats.cjs');
const censusCli = require('./census.cjs');
const censusChild = require('./lib/census-child.cjs');

const C_TABLE = {
  controlMin: 0.95, cpuTargetMin: 1.0, cpuControlMin: 0.95, extensionMargin: 0.05, initialTargetSlots: 10,
  reserveTargetSlots: 20, controlSlots: 5,
  kernels: {
    T: { targets: [['a/x', 1.15]], controls: ['b/y'] },
    U: { targets: [['a/x', 1.15]], controls: [] }
  }
};
const C_SEEDS = { kernels: { T: { 'a/x': [], 'b/y': [] }, U: { 'a/x': [] } } };
for (let slot = 1; slot <= 20; slot++) {
  C_SEEDS.kernels.T['a/x'].push({ slot, seed: 1000 + slot });
  C_SEEDS.kernels.U['a/x'].push({ slot, seed: 1000 + slot });
  if (slot <= 5) C_SEEDS.kernels.T['b/y'].push({ slot, seed: 2000 + slot });
}
const SRC_A = 'a'.repeat(64);
const SRC_B = 'b'.repeat(64);
const SHA = 'd'.repeat(64);

// The four lines of one slot; `r` is the ready and CPU ratio of the slot (reference over new).
function cSlot(kernel, cell, slot, seed, wall, cpu) {
  const arms = ['A', 'B', 'B', 'A'];
  const [variant, level] = cell.split('/');
  return arms.map((arm, i) => {
    const ready = arm === 'A' ? 100 * wall : 100;
    return {
      kernel, cell, slot, seed, position: i + 1, arm, request: { variant, level, seed }, options: {},
      source: arm === 'A' ? SRC_A : SRC_B, commit: arm === 'A' ? 'c'.repeat(40) : 'tree', patchSha: null,
      outcome: 'ok', readyMs: ready, coldMs: ready + 100, cpuMs: arm === 'A' ? 100 * cpu : 100,
      puzzleSha: SHA, exact: true, error: null
    };
  });
}

function cCohort(kernel, cell, slots, wall, cpu, edit) {
  const out = [];
  for (let slot = 1; slot <= slots; slot++) {
    const seed = (cell === 'b/y' ? 2000 : 1000) + slot;
    const lines = cSlot(kernel, cell, slot, seed, wall, cpu);
    out.push(edit !== undefined && edit.slot === slot ? edit.change(lines) : lines);
  }
  return [].concat(...out);
}

function cRun(kernel, lines) {
  const text = lines.map((line) => JSON.stringify(line)).join('\r\n') + '\r\n';
  return statsLib.evaluate({ kernel, table: C_TABLE, seeds: C_SEEDS, texts: [{ where: 'built-in.jsonl', text }] });
}

function cCell(result, cell) {
  return result.cells.find((c) => c.cell === cell);
}

function caseSlotStatistics() {
  assert(statsLib.slotRatio(100, 50, 50, 100).toFixed(3) === '2.000', 'slot ratio of A = 100, 100 and B = 50, 50');
  assert(statsLib.geometricMean([1.21, 1.0]).toFixed(3) === '1.100', 'geometric mean of 1.21 and 1.00');
  const passed = cRun('U', cCohort('U', 'a/x', 10, 1.3, 1.1));
  assert(passed.verdict === 'PASS' && passed.exitCode === 0, 'ten slots at 1.30 and CPU 1.10 pass');
  assert(cCell(passed, 'a/x').slots === 10 && /wall=1\.300 cpu=1\.100 PASS/.test(passed.lines[0]), 'cell line');
  const cpuFail = cRun('U', cCohort('U', 'a/x', 10, 1.3, 0.9));
  assert(cpuFail.verdict === 'FAIL a/x' && cpuFail.exitCode === 1, 'a CPU ratio below 1.0 fails a target');
  const slow = cRun('U', cCohort('U', 'a/x', 10, 1.05, 1.1));
  assert(slow.verdict === 'FAIL a/x', 'ten slots at 1.05 fail (further than 0.05 from 1.15)');
  pass('statistics: slot ratio 2.000, geometric mean 1.100, target pass, CPU fail and wall fail');
}

function caseExtension() {
  const extend = cRun('U', cCohort('U', 'a/x', 10, 1.12, 1.2));
  assert(extend.verdict === 'EXTEND a/x' && extend.exitCode === 2, 'ten slots, 1.12 against 1.15: EXTEND');
  assert(/wall=1\.120/.test(extend.lines[0]), 'the statistic of the extension case');
  const twenty = cRun('U', cCohort('U', 'a/x', 20, 1.12, 1.2));
  assert(twenty.verdict === 'FAIL a/x' && twenty.exitCode === 1 && cCell(twenty, 'a/x').slots === 20,
    'twenty slots at 1.12 decide, with no further extension');
  const partial = cRun('U', cCohort('U', 'a/x', 10, 1.12, 1.2).concat(cSlot('U', 'a/x', 11, 1011, 1.12, 1.2)));
  assert(partial.verdict === 'INCOMPLETE a/x' && partial.exitCode === 1, 'a started extension must be complete');
  pass('extension: EXTEND within 0.05 at ten slots, the twenty-slot statistic decides, a partial extension');
}

function caseInvalidSlots() {
  const swap = (slot, change) => cRun('U', cCohort('U', 'a/x', 10, 1.3, 1.2, { slot, change }));
  const incomplete = (result, text, label) => {
    assert(result.verdict === 'INCOMPLETE a/x' && result.exitCode === 1, label + ': INCOMPLETE');
    assert(cCell(result, 'a/x').wall === null, label + ': no ratio');
    assert(result.lines.some((line) => line.indexOf(text) !== -1), label + ': says "' + text + '"');
  };
  incomplete(swap(3, (lines) => {
    lines[1] = Object.assign({}, lines[1], { outcome: 'timeout', readyMs: null, coldMs: null, cpuMs: null,
      puzzleSha: null, exact: null, error: { code: 'timeout', message: 'killed' } });
    return lines;
  }), 'slot 3 position 2: outcome timeout', 'a timeout execution');
  incomplete(swap(4, (lines) => [lines[0], lines[1], Object.assign({}, lines[2], { position: 2 }), lines[3]]),
    'duplicate position 2', 'a duplicate position');
  incomplete(swap(5, (lines) => lines.map((line) => Object.assign({}, line, { seed: 999 }))),
    'wrong seed', 'a wrong seed');
  incomplete(swap(6, (lines) => lines.map((line) => Object.assign({}, line,
    { request: Object.assign({}, line.request, { seed: 999 }) }))), 'wrong request', 'a wrong request seed');
  incomplete(swap(7, (lines) => {
    lines[3] = Object.assign({}, lines[3], { source: 'e'.repeat(64) });
    return lines;
  }), 'the two A lines differ', 'a foreign source in one line');
  incomplete(swap(8, (lines) => lines.map((line) => (line.arm === 'A'
    ? Object.assign({}, line, { source: 'e'.repeat(64) }) : line))), 'a foreign source in arm A',
  'a foreign reference source in a whole slot');
  incomplete(swap(9, (lines) => lines.map((line) => (line.arm === 'B'
    ? Object.assign({}, line, { commit: 'f'.repeat(40) }) : line))), 'the new arm is not the working tree',
  'a new arm that is not the tree');
  incomplete(swap(10, (lines) => {
    lines[2] = Object.assign({}, lines[2], { puzzleSha: 'e'.repeat(64) });
    return lines;
  }), 'the puzzle digests differ', 'two puzzle digests');
  incomplete(swap(2, (lines) => {
    lines[0] = Object.assign({}, lines[0], { readyMs: 0 });
    return lines;
  }), 'no positive ready or CPU time', 'a zero ready time');
  const garbled = statsLib.evaluate({
    kernel: 'U', table: C_TABLE, seeds: C_SEEDS,
    texts: [{ where: 'built-in.jsonl', text: cCohort('U', 'a/x', 10, 1.3, 1.2).map((l) => JSON.stringify(l))
      .join('\r\n') + '\r\n{"kernel": "U", "cell"\r\n' }]
  });
  assert(garbled.verdict === 'INCOMPLETE input' && garbled.exitCode === 1, 'a malformed line is never ignored');
  const absent = cRun('U', []);
  assert(absent.verdict === 'INCOMPLETE a/x', 'a cell with no line is incomplete');
  const other = cRun('U', cCohort('T', 'a/x', 10, 1.3, 1.2));
  assert(other.verdict === 'INCOMPLETE a/x', 'lines of another kernel are not counted');
  pass('invalid slots: timeout, duplicate position, wrong seed, foreign source, two digests, malformed line');
}

function caseControl() {
  const lines = (wall) => cCohort('T', 'a/x', 10, 1.3, 1.2).concat(cCohort('T', 'b/y', 5, wall, 1.0));
  const low = cRun('T', lines(0.94));
  assert(cCell(low, 'b/y').verdict === 'FAIL' && low.verdict === 'FAIL b/y' && low.exitCode === 1,
    'a control at 0.94 fails');
  const ok = cRun('T', lines(0.96));
  assert(cCell(ok, 'b/y').verdict === 'PASS' && ok.verdict === 'PASS' && ok.exitCode === 0, 'a control at 0.96 passes');
  const short = cRun('T', cCohort('T', 'a/x', 10, 1.3, 1.2).concat(cCohort('T', 'b/y', 4, 1.0, 1.0)));
  assert(short.verdict === 'INCOMPLETE b/y', 'four of five control slots is incomplete');
  assert(ok.lines.some((line) => /^arm A cold-wall=.* \(reported, not judged\)$/.test(line)), 'cold totals reported');
  pass('control: 0.94 fails, 0.96 passes, four slots are incomplete, totals are reported');
}

function caseSmoke() {
  const slots = (count, cpu) => [].concat(
    cSlot('SMOKE', 'classic9/nightmare', 1, 1, 1.0, cpu),
    count > 1 ? cSlot('SMOKE', 'classic9/nightmare', 2, 3781267577, 1.0, cpu) : []);
  const sameSource = (lines) => lines.map((line) => Object.assign({}, line, { source: SRC_A }));
  const ok = cRun('SMOKE', sameSource(slots(2, 0.97)));
  assert(ok.verdict === 'SMOKE OK' && ok.exitCode === 0, 'a valid same-source smoke: SMOKE OK');
  assert(/classic9\/nightmare smoke slots=2 wall=1\.000 cpu=0\.970$/.test(ok.lines[0]), 'smoke statistics, no verdict');
  const one = cRun('SMOKE', sameSource(slots(1, 1.0)));
  assert(one.verdict === 'SMOKE INCOMPLETE classic9/nightmare' && one.exitCode === 1, 'one smoke slot is incomplete');
  const wrong = cRun('SMOKE', sameSource(slots(2, 1.0)).map((line) => (line.slot === 2
    ? Object.assign({}, line, { seed: 5, request: Object.assign({}, line.request, { seed: 5 }) }) : line)));
  assert(wrong.exitCode === 1, 'a smoke slot with another seed is incomplete');
  pass('smoke: same-source slots with CPU 0.97 give SMOKE OK, one slot or a wrong seed do not');
}

function caseTimingArguments() {
  const asked = (argv) => () => plainCli.parseArgs(argv);
  const good = ['--kernel=N1', '--block=sohei/nightmare:1-10', '--reference=372112c8', '--out=x.jsonl'];
  const seeds = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'manifests', 'confirm-seeds.json'),
    'utf8'));
  const block = plainCli.parseArgs(good);
  assert(plainCli.planBlock(block, seeds).length === 10, 'ten slots of a target are planned');
  expectThrows(() => plainCli.planBlock(plainCli.parseArgs(
    ['--kernel=N1', '--block=sohei/nightmare:1-11', '--reference=r', '--out=x']), seeds), /at most 10 slots/,
  'eleven slots in a block');
  expectThrows(() => plainCli.planBlock(plainCli.parseArgs(
    ['--kernel=N1', '--block=classic9/nightmare:6-6', '--reference=r', '--out=x']), seeds), /no seed/,
  'a control slot beyond the fifth');
  expectThrows(asked(['--kernel=N9', '--block=a/b:1-2', '--reference=r', '--out=x']), /--kernel must be/,
    'an unknown kernel');
  expectThrows(asked(['--kernel=N1', '--block=a/b:1-2', '--reference=r']), /--out is required/, 'no --out');
  const smoke = plainCli.planBlock(plainCli.parseArgs(
    ['--kernel=SMOKE', '--block=classic9/nightmare:1-2', '--reference=r', '--out=x']), null);
  assert(smoke.length === 2 && smoke[0].seed === 1 && smoke[1].seed === 3781267577, 'the two smoke seeds');
  const refused = childProcess.spawnSync(process.execPath,
    [path.join(__dirname, 'lib', 'census-child.cjs'), '--source=tree', '--variant=jigsaw9', '--tail=bogus'],
    { cwd: loader.REPO, encoding: 'utf8' });
  assert(refused.status === 1 && /--tail must be luby/.test(refused.stderr), 'an unknown tail is refused');
  pass('timing arguments: block size, seeds, kernel names, smoke seeds, the tail option');
}

// A small model with every part of the digest of the census.
function censusModel() {
  return {
    variantId: 'toy', cellCount: 4, digits: 2,
    units: [new Int32Array([0, 1]), new Int32Array([2, 3])],
    cellUnits: [[0], [0], [1], [1]],
    peers: [new Int32Array([1]), new Int32Array([0]), new Int32Array([3]), new Int32Array([2])],
    unitMeta: [{ kind: 'row', partial: false }, { kind: 'row', partial: false }],
    cages: [{ cells: [0, 1], sum: 3, distinct: true }],
    inequalities: [{ a: 0, b: 1 }],
    layout: { rows: 2, cols: 2, cellRegion: new Int32Array([0, 0, 1, 1]), overlays: [] },
    symbols: ['1', '2'],
    fixedCells: [0, 0, 0, 0]
  };
}

function caseCensus() {
  const digest = censusChild.modelDigest(censusModel());
  assert(digest === censusChild.modelDigest(censusModel()), 'the digest of equal models is equal');
  const seeds = [11, 22];
  const lines = (shaOf, forkOf) => {
    const rows = [];
    for (const seed of seeds) {
      rows.push({ seed, modelSha: shaOf(seed) });
      for (let fork = 1; fork <= 2; fork++) {
        const row = { seed, fork, solutionSha: SHA, stats: { attempts: 1, restarts: 0, backtracks: 3, fastSeed: false },
          checks: 7, error: null };
        const edited = forkOf === undefined ? row : forkOf(row);
        if (edited !== null) rows.push(edited);
      }
    }
    return rows.map((row) => JSON.stringify(row)).join('\r\n') + '\r\n';
  };
  const base = lines(() => digest);
  const same = censusCli.compareArms('toy', seeds, 2, base, base);
  assert(same.equal && same.forks === 4 && same.models === 2 && same.tailForks === 0, 'equal arms are equal');
  assert(same.maxBacktracks === 3 && same.maxRestarts === 0, 'maxima are reported');

  const mutations = [
    ['layout.cellRegion', (m) => { m.layout.cellRegion[2] = 0; }],
    ['unitMeta[0].partial', (m) => { m.unitMeta[0].partial = true; }],
    ['a symbol', (m) => { m.symbols[1] = 'x'; }],
    ['one peer', (m) => { m.peers[3] = new Int32Array([1]); }],
    ['an extra model key', (m) => { m.extra = 1; }]
  ];
  for (const [name, mutate] of mutations) {
    const model = censusModel();
    mutate(model);
    const changed = censusChild.modelDigest(model);
    assert(changed !== digest, 'the model digest sees a change only in ' + name);
    const other = lines((seed) => (seed === 22 ? changed : digest));
    const result = censusCli.compareArms('toy', seeds, 2, base, other);
    assert(!result.equal && /seed 22 model: modelSha/.test(result.firstDifferences[0]),
      'a model that differs only in ' + name + ' fails');
  }
  const noFork = censusCli.compareArms('toy', seeds, 2, base,
    lines(() => digest, (row) => (row.seed === 22 && row.fork === 2 ? null : row)));
  assert(!noFork.equal && /arm b: missing fork 22#2/.test(noFork.firstDifferences[0]), 'a missing fork fails');
  const extraFork = censusCli.compareArms('toy', seeds, 2, base + JSON.stringify(
    { seed: 22, fork: 3, solutionSha: SHA, stats: {}, checks: 1, error: null }) + '\r\n', base);
  assert(!extraFork.equal && /arm a: extra fork 22#3/.test(extraFork.firstDifferences[0]), 'an extra fork fails');
  const duplicate = censusCli.compareArms('toy', seeds, 2, base, base + base.split('\r\n')[0] + '\r\n');
  assert(!duplicate.equal && /arm b: duplicate model of seed 11/.test(duplicate.firstDifferences[0]),
    'a duplicate model fails');
  const field = (name, value) => censusCli.compareArms('toy', seeds, 2, base,
    lines(() => digest, (row) => (row.seed === 11 && row.fork === 1 ? Object.assign({}, row, { [name]: value }) : row)));
  assert(!field('solutionSha', 'e'.repeat(64)).equal, 'a solution that differs fails');
  assert(!field('stats', { attempts: 1, restarts: 1, backtracks: 3, fastSeed: false }).equal, 'stats that differ fail');
  assert(!field('checks', 8).equal, 'checks that differ fail');
  assert(!field('error', { code: 'x', message: 'y' }).equal, 'an error that differs fails');
  const tail = field('stats', { attempts: 51, restarts: 50, backtracks: 9, fastSeed: false });
  assert(tail.tailForks === 1 && tail.maxRestarts === 50 && tail.maxBacktracks === 9, 'tail forks are counted');
  pass('census: whole-model digest and the fork population, each difference and each missing line fails');
}

function mainC() {
  caseSlotStatistics();
  caseExtension();
  caseInvalidSlots();
  caseControl();
  caseSmoke();
  caseTimingArguments();
  caseCensus();
  process.stdout.write('selftest c ok\n');
}

// ---- part d: boundary mode (T03a) ----

const boundary = require('./boundary.cjs');
const positionsLib = require('./lib/positions.cjs');
const boundaryChild = require('./lib/boundary-child.cjs');

const D_REFERENCE = 'a'.repeat(40);

function dFree(sites, work) {
  return {
    checks: sites.map((s, i) => ({ ordinal: i + 1, position: s[0], siteId: s[1] })), work, capHit: null,
    outcome: 'none'
  };
}

function dCaptured(id, family, measured, sites, work) {
  return {
    positionId: id, family, kind: 'captured', request: { variant: 'classic9', level: 'easy', seed: 1, call: 1 },
    recipe: null, model: { cellCount: 4 }, candidates: [15, 15, 15, 15], value: [0, 0, 0, 0], primer: null, measured,
    free: dFree(sites, work)
  };
}

function dFixed(id, family, measured, primer, sites, work) {
  return {
    positionId: id, family, kind: 'fixed', request: null, recipe: id, model: null, candidates: null, value: null,
    primer, measured, free: dFree(sites, work)
  };
}

// A small frozen set that satisfies every rule of the validator: positions, cases, projection and their bytes.
function dSet() {
  const list = [
    dCaptured('classic9.easy.1.fish.1', 'fish', 'finnedXWing', [[0, 'fish.entry'], [256, 'fish.spend']], 300),
    dCaptured('classic9.easy.1.leftovers.1', 'leftovers', 'lawOfLeftovers', [[0, 'left.entry']], 10),
    dCaptured('classic9.easy.1.als.1', 'als', 'alsXz',
      [[0, 'als.enum'], [0, 'als.xz.pre'], [512, 'als.checkpoint']], 600),
    dCaptured('classic9.easy.1.chain.1', 'chain', 'forcingChain',
      [[0, 'chain.construct.entry'], [256, 'chain.construct.geometry'], [300, 'chain.grouped.entry']], 400),
    dFixed('als.m16-all3', 'als', 'alsXz', null, [[0, 'als.enum'], [256, 'als.checkpoint']], 50000),
    dFixed('als.m16-two', 'als', 'alsPatterns.enumerate', null, [[0, 'als.enum'], [256, 'als.spend']], 4096),
    dFixed('als.sdc-base', 'als', 'sueDeCoq', null, [[0, 'als.enum']], 30),
    dFixed('als.samurai-blank', 'als', 'sueDeCoq', null, [[0, 'als.enum']], 100),
    dFixed('chain.c4-blank.fresh', 'chain', 'forcingChainLong', null, [[0, 'chain.construct.entry']], 256),
    dFixed('chain.c4-blank.primed', 'chain', 'forcingChainLong', 'forcingChain',
      [[0, 'chain.construct.entry'], [256, 'chain.construct.geometry'], [256, 'chain.grouped.entry'],
        ['a0', 'chain.adjacency.units']], 256)
  ];
  const cases = boundary.buildCases(list, { 'classic9.easy.1.chain.1': 2 });
  for (const need of boundary.REQUIRED_CASES) {
    cases.find((c) => c.caseId === need.caseId).reference = { outcome: 'none', capHit: need.capHit, work: 1 };
  }
  return assembleSet(list, cases);
}

function assembleSet(list, cases) {
  const positions = { schema: positionsLib.SCHEMA, reference: D_REFERENCE, positions: list };
  const positionsBytes = boundary.jsonBytes(positions);
  const casesFile = { schema: boundary.CASES_SCHEMA, reference: D_REFERENCE,
    positionsSha256: loader.sha256(positionsBytes), cases };
  const casesBytes = boundary.jsonBytes(casesFile);
  const projection = {
    schema: boundary.PROJECTION_SCHEMA, reference: D_REFERENCE, positionsSha256: loader.sha256(positionsBytes),
    casesSha256: loader.sha256(casesBytes), cases: cases.length,
    required: cases.filter((c) => c.required).length, unreachable: [], projectedSeconds: 1.5
  };
  return { positions, cases: casesFile, projection, positionsBytes, casesBytes };
}

function dCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

function dCopySet(set) {
  return { positions: dCopy(set.positions), cases: dCopy(set.cases), projection: dCopy(set.projection) };
}

function expectProblem(problems, pattern, label) {
  assert(problems.some((p) => pattern.test(p)), label + ': no problem matches ' + pattern + ' in ' +
    JSON.stringify(problems.slice(0, 3)));
}

function caseBoundaryCases() {
  const set = dSet();
  assert(boundary.validateBoundary(set).length === 0, 'the built-in set is valid: ' +
    JSON.stringify(boundary.validateBoundary(set).slice(0, 3)));
  const ids = set.cases.cases.map((c) => c.caseId);
  assert(ids.indexOf('als.m16-all3.work.50001') !== -1 && ids.indexOf('als.m16-two.records.4097') !== -1 &&
    ids.indexOf('chain.c4-blank.primed.sticky.k3') !== -1, 'the named cases are built');
  assert(ids.indexOf('classic9.easy.1.chain.1.groups.1') !== -1 &&
    ids.indexOf('classic9.easy.1.chain.1.groups.3') !== -1 &&
    ids.indexOf('classic9.easy.1.chain.1.groups.0') === -1, 'groups cases G - 1, G, G + 1 for G = 2');
  assert(ids.indexOf('classic9.easy.1.als.1.cancel.als.checkpoint.k3') !== -1 &&
    ids.indexOf('classic9.easy.1.als.1.error.mid.k2') !== -1, 'site and mid cases');
  assert(ids.indexOf('classic9.easy.1.als.1.work.511') !== -1 &&
    ids.indexOf('classic9.easy.1.als.1.work.513') !== -1 && ids.indexOf('classic9.easy.1.fish.1.work.255') !== -1,
  'work cases at the phase positions and at the cadence limits');
  assert(new Set(ids).size === ids.length, 'case ids are unique');

  const withoutChain = dCopySet(set);
  const chainIds = new Set(withoutChain.positions.positions.filter((p) => p.family === 'chain')
    .map((p) => p.positionId));
  withoutChain.cases.cases = withoutChain.cases.cases.filter((c) => !chainIds.has(c.positionId));
  expectProblem(boundary.validateBoundary(withoutChain), /no case of the family chain/, 'no chain family');
  const without = dCopySet(set);
  without.cases.cases = without.cases.cases.filter((c) => c.caseId !== 'als.m16-all3.work.50001');
  expectProblem(boundary.validateBoundary(without), /required case als\.m16-all3\.work\.50001 is missing/,
    'no work.50001');
  const uncapped = dCopySet(set);
  uncapped.cases.cases.find((c) => c.caseId === 'als.m16-two.records.4097').reference.capHit = null;
  expectProblem(boundary.validateBoundary(uncapped), /als\.m16-two\.records\.4097 must have capHit records/,
    'records.4097 without its cap');
  const noKnownBad = dCopySet(set);
  noKnownBad.cases.cases = noKnownBad.cases.cases.filter((c) => c.caseId !== 'chain.c4-blank.primed.sticky.k3');
  expectProblem(boundary.validateBoundary(noKnownBad), /known-bad case chain\.c4-blank\.primed\.sticky\.k3/,
    'no known-bad case');
  const altered = Object.assign({}, set, { positionsBytes: Buffer.concat([set.positionsBytes, Buffer.from(' ')]) });
  expectProblem(boundary.validateBoundary(altered), /positionsSha256 differs/, 'a changed positions file');
  pass('cases: the built-in set validates; a set without the chain family, work.50001, a capped records.4097 or ' +
    'the known-bad case is rejected');
}

function casePositionSchema() {
  const file = dSet().positions;
  assert(positionsLib.validatePositionsFile(file) === true, 'the built-in positions are valid');
  const misnamed = dCopy(file);
  misnamed.positions[0].values = misnamed.positions[0].value;
  delete misnamed.positions[0].value;
  expectThrows(() => positionsLib.validatePositionsFile(misnamed), /^positions\[0\]\.value: is missing$/,
    'values instead of value');
  const extra = dCopy(file);
  extra.positions[1].values = [0, 0, 0, 0];
  expectThrows(() => positionsLib.validatePositionsFile(extra), /^positions\[1\]\.values: is not a field/,
    'an extra values key');
  const short = dCopy(file);
  short.positions[0].value = [0, 0, 0];
  expectThrows(() => positionsLib.validatePositionsFile(short),
    /^positions\[0\]\.value: must be an array of 4 integers$/, 'a value of the wrong length');
  const fixed = dCopy(file);
  fixed.positions[4].value = [0, 0, 0, 0];
  expectThrows(() => positionsLib.validatePositionsFile(fixed),
    /^positions\[4\]\.value: must be null for a fixed position$/, 'a fixed position with a value array');
  const wrongSet = dCopy(file);
  wrongSet.positions[2].measured = 'forcingChain';
  expectThrows(() => positionsLib.validatePositionsFile(wrongSet), /^positions\[2\]\.measured: /,
    'a callable of another family');
  const draft = dCopy(file);
  draft.positions[0].free = null;
  expectThrows(() => positionsLib.validatePositionsFile(draft), /^positions\[0\]\.free: must be an object$/,
    'a missing free run');
  assert(positionsLib.validatePositionsFile(draft, { draft: true }) === true, 'a draft may lack the free run');
  pass('positions: values for value, a wrong length, a fixed position with a state and a foreign callable are rejected');
}

function caseFormat() {
  const value = { a: [1, 2, 3], b: { x: 'y', n: null }, c: [{ ordinal: 1, position: 'a0', siteId: 's' }],
    d: Array.from({ length: 120 }, (_, i) => i), e: [], f: {}, g: 'long '.repeat(40) };
  const text = boundary.formatJson(value);
  assert(JSON.stringify(JSON.parse(text)) === JSON.stringify(value), 'the written JSON reads back equal');
  assert(text.split('\n').every((line) => line.length <= 220), 'no line grows without bound');
  const bytes = boundary.jsonBytes(value).toString('utf8');
  assert(/\r\n$/.test(bytes) && !/[^\r]\n/.test(bytes) && !/[ \t]\r\n/.test(bytes), 'CRLF, final line end, no trailing blanks');
  pass('writer: arrays of scalars and flat objects are compact, the file has CRLF and reads back equal');
}

function caseHandoff(SG) {
  const model = SG.classicModel.build(4);
  const state = SG.model.initState(model);
  assert(SG.constraints.assign(model, state, 0, 1), 'a cell is assigned');
  const position = {
    positionId: 'classic4.veryEasy.1.fish.1', family: 'fish', kind: 'captured',
    request: { variant: 'classic4', level: 'veryEasy', seed: 1, call: 1 }, recipe: null,
    model: JSON.parse(instrumentation.canonicalJson(SG.pipeline.toWire({ model }).model)),
    candidates: Array.from(state.candidates), value: Array.from(state.value), primer: null,
    measured: 'finnedXWing', free: dFree([[0, 'fish.entry']], 0)
  };
  const file = { schema: positionsLib.SCHEMA, reference: D_REFERENCE, positions: [position] };
  const back = JSON.parse(boundary.jsonBytes(file).toString('utf8'));
  assert(positionsLib.validatePositionsFile(back) === true, 'the written position validates');
  const rebuilt = positionsLib.modelOf(SG, back.positions[0]);
  assert(instrumentation.canonicalJson(rebuilt) === instrumentation.canonicalJson(model),
    'the rebuilt model has the canonical JSON of the original');
  const rebuiltState = positionsLib.stateOf(back.positions[0]);
  assert(JSON.stringify(Array.from(rebuiltState.candidates)) === JSON.stringify(Array.from(state.candidates)) &&
    JSON.stringify(Array.from(rebuiltState.value)) === JSON.stringify(Array.from(state.value)) &&
    rebuiltState.unsolvedCount === state.unsolvedCount, 'the rebuilt state equals the original');
  const built = positionsLib.build(SG, back.positions[0]);
  assert(built.model !== rebuilt && built.state.unsolvedCount === state.unsolvedCount, 'build gives a fresh model');
  expectThrows(() => positionsLib.stateOf(dFixed('als.m16-all3', 'als', 'alsXz', null, [[0, 'als.enum']], 1)),
    /built by its recipe/, 'a fixed position has no plain state');
  pass('handoff: a captured classic4 position written, read back and rebuilt equals the original model and state');
}

function caseInjector(SG) {
  const spec = (kind, k) => ({ kind, k, variant: {} });
  const run = (kind, k, calls) => {
    const inj = boundaryChild.createInjector(SG, spec(kind, k), true);
    const ctx = SG.techniques.createContext(SG.classicModel.build(4), { budget: inj.budget });
    inj.arm();
    const thrown = [];
    for (let i = 1; i <= calls; i++) {
      try {
        ctx.check();
      } catch (err) {
        thrown.push(i + ':' + err.code);
      }
    }
    return { thrown, count: inj.count(), transcript: inj.transcript(), sites: inj.sites() };
  };
  assert(run('sticky', 3, 5).thrown.join() === '3:budget.exceeded,4:budget.exceeded,5:budget.exceeded',
    'sticky fails from check 3 on');
  assert(run('transient', 3, 5).thrown.join() === '3:budget.exceeded', 'transient fails at check 3 only');
  assert(run('cancel', 2, 4).thrown.join() === '2:budget.cancelled,3:budget.cancelled,4:budget.cancelled',
    'cancellation stays');
  const err = run('error', 2, 4);
  assert(err.thrown.join() === '2:boundary.injected', 'an unexpected error at check 2 only');
  assert(err.count === 4 && err.transcript.join() === '1@-,2@-,3@-,4@-', 'every check is in the transcript');
  const inj = boundaryChild.createInjector(SG, spec('sticky', 2), true);
  const ctx = SG.techniques.createContext(SG.classicModel.build(4), { budget: inj.budget });
  inj.note(5, 'x');
  ctx.check();
  ctx.check();
  assert(inj.count() === 0 && inj.transcript().length === 0 && inj.sites().length === 0,
    'a disarmed budget passes and records nothing');
  inj.arm();
  inj.note(256, 'als.checkpoint');
  ctx.check();
  inj.note('a3', 'chain.adjacency.units');
  let code = null;
  try {
    ctx.check();
  } catch (e) {
    code = e.code;
  }
  assert(code === 'budget.exceeded' && inj.transcript().join() === '1@256,2@a3', 'positions in the transcript');
  assert(JSON.stringify(inj.sites()) === JSON.stringify([
    { ordinal: 1, position: 256, siteId: 'als.checkpoint' }, { ordinal: 2, position: 'a3', siteId: 'chain.adjacency.units' }
  ]), 'the preparation keeps ordinal, position and site ID');
  const quiet = boundaryChild.createInjector(SG, spec('none', 0), false);
  quiet.arm();
  assert(quiet.sites() === null, 'the cases mode keeps no site ID');
  pass('injector: sticky, transient, cancel and error at the given ordinal; disarmed passes; transcript and sites');
}

function stubWorld(SG, calls) {
  const world = Object.create(SG);
  const observer = (ctx, record) => ctx.options.onPatternWork(record);
  world.chainSearch = {
    SHORT_MAX: 4,
    groupedForcing(model, state, ctx, spec) {
      calls.push(spec);
      try {
        ctx.check();
        ctx.check();
        ctx.check();
      } catch (err) {
        if (!(err && err.code === 'budget.exceeded')) throw err;
      }
      observer(ctx, { id: spec.id, work: 7, limit: null, capHit: null, retained: null, grouped: { additional: 3 } });
      return null;
    }
  };
  world.techniques = {
    get: () => ({ find: (model, state, ctx) => { ctx.check(); ctx.check(); return null; } }),
    createContext: SG.techniques.createContext
  };
  world.alsPatterns = {
    createWork: (limit) => ({ limit: limit === undefined ? 50000 : limit, used: 0 }),
    enumerate(model, state, ctx, work, limits) {
      calls.push({ work: work.limit, limits });
      ctx.check();
      work.used = 12;
      if (limits !== undefined && limits.records === 4) ctx.options.onPatternWork({ id: 'oops' });
      return { records: [1, 2, 3], complete: false, capHit: 'records' };
    }
  };
  return world;
}

function caseRunCase(SG) {
  const calls = [];
  const world = stubWorld(SG, calls);
  const primed = dFixed('chain.c4-blank.primed', 'chain', 'forcingChainLong', 'forcingChain',
    [[0, 'chain.construct.entry']], 7);
  const mk = (mode, param) => ({ caseId: 'x.' + mode, mode, param });
  const free = boundaryChild.runCase(world, primed, boundaryChild.FREE_CASE, { sites: true });
  assert(free.record.transcript.count === 3 && free.record.work === 7 && free.record.outcome === 'none' &&
    free.record.observers.length === 1 && free.sites.length === 3 && free.additional === 3,
  'the primer is outside the measured interval: three checks, one record');
  assert(calls[0].id === 'forcingChainLong' && calls[0].minLength === 5 && calls[0].maxLength === 12 &&
    calls[0].fallback === false, 'the forcingChainLong window and no fallback');
  const sticky = boundaryChild.runCase(world, primed, mk('sticky', { k: 3 }), null);
  assert(sticky.record.transcript.count === 3 && sticky.record.observers.length === 1 &&
    sticky.record.error === null && sticky.sites === null, 'sticky at the last check is published as a record');
  const cancel = boundaryChild.runCase(world, primed, mk('cancel.chain.construct.entry', { k: 2 }), null);
  assert(cancel.record.outcome === 'error:budget.cancelled' && cancel.record.observers.length === 0 &&
    cancel.record.work === null, 'cancellation propagates and leaves no record');
  const unexpected = boundaryChild.runCase(world, primed, mk('error.mid', { k: 2 }), null);
  assert(unexpected.record.outcome === 'error:boundary.injected' && unexpected.record.observers.length === 0,
    'an unexpected error propagates and leaves no record');
  boundaryChild.runCase(world, primed, mk('work', { w: 9 }), null);
  boundaryChild.runCase(world, primed, mk('groups', { g: 5 }), null);
  assert(calls[calls.length - 2].workLimit === 9 && calls[calls.length - 1].groupLimit === 5,
    'work and groups limits reach the chain adapter');
  const enumerate = dFixed('als.m16-two', 'als', 'alsPatterns.enumerate', null, [[0, 'als.enum']], 12);
  const one = boundaryChild.runCase(world, enumerate, mk('records', { r: 4095 }), null);
  assert(one.record.outcome === 'incomplete' && one.record.work === 12 && one.record.capHit === 'records' &&
    one.record.records === 3 && one.record.complete === false && one.record.failure === null,
  'the enumerator reports its work object, cap and records');
  const wrong = boundaryChild.runCase(world, enumerate, mk('records', { r: 4 }), null);
  assert(wrong.record.failure === 'unexpected observer record', 'an observer record of the enumerator is a failure');
  boundaryChild.runCase(world, enumerate, mk('work', { w: 77 }), null);
  assert(calls[calls.length - 1].work === 77, 'the enumerator work limit goes to createWork');
  pass('case runner: primer outside the interval, sticky, cancel, error, limits and the enumerator adapter (stubs)');
}

function caseCompare() {
  const record = (edit) => {
    const base = { caseId: 'c', outcome: 'none', finding: null, error: null, observers: [{ id: 'a', work: 1 }], work: 1,
      capHit: null, records: null, complete: null,
      transcript: { count: 3, sha: 's'.repeat(64), chunks: ['aaaaaaaa'], head: ['1@0', '2@256', '3@300'], tail: ['1@0', '2@256', '3@300'] },
      failure: null };
    return edit === undefined ? base : Object.assign(base, edit(base));
  };
  assert(boundary.recordDifference(record(), record()) === null, 'equal records');
  assert(/^work: /.test(boundary.recordDifference(record(), record(() => ({ work: 2 })))), 'a work difference');
  assert(/^observers: /.test(boundary.recordDifference(record(),
    record(() => ({ observers: [{ id: 'a', work: 2 }] })))), 'an observer difference');
  const moved = record((r) => ({ transcript: Object.assign({}, r.transcript, { sha: 't'.repeat(64),
    head: ['1@0', '2@-', '3@300'] }) }));
  assert(/^transcript: check 2 is 2@256 in the reference, 2@- in the candidate/.test(
    boundary.recordDifference(record(), moved)), 'a moved work position in the transcript');
  assert(/case failure in the candidate arm: boom/.test(boundary.recordDifference(record(),
    record(() => ({ failure: 'boom' })))), 'a case failure');
  const list = [1, 2, 3, 4, 5].map((n) => ({ positionId: 'p' + n, free: { checks: new Array(n * 10) } }));
  const cases = list.map((p) => ({ positionId: p.positionId }));
  const shards = boundary.shardsOf(list, cases, 2);
  assert(shards.length === 2 && shards.flat().sort().join() === 'p1,p2,p3,p4,p5' &&
    JSON.stringify(shards) === JSON.stringify(boundary.shardsOf(list, cases, 2)), 'balanced, complete, repeatable shards');
  expectThrows(() => boundary.parseArgs(['--families=chain', '--reference=372112c8']), /--out is required/, 'no --out');
  expectThrows(() => boundary.parseArgs(['--families=other', '--reference=r', '--out=x']), /unknown family/, 'a family');
  expectThrows(() => boundary.parseArgs(['--prepare', '--validate']), /not both/, 'two modes');
  assert(boundary.parseArgs(['--families=all', '--reference=r', '--out=generator/tests/artifacts/' +
    'improve-generating-v5/evidence/T03a/none-here.json']).familyList.length === 4, 'all four families');
  pass('compare: field and transcript differences, case failures, shards and arguments');
}

function caseRecipes(SG) {
  const pos = (id) => ({ kind: 'fixed', recipe: id });
  const all3 = positionsLib.build(SG, pos('als.m16-all3'));
  assert(all3.model.cellCount === 256 && all3.model.digits === 16 && all3.model.variantId === 'als-16' &&
    all3.state.candidates.every((m) => m === 3) && all3.state.value.every((v) => v === 0) &&
    all3.state.unsolvedCount === 256, 'als.m16-all3: 16 x 16, mask 3, nothing placed');
  const two = positionsLib.build(SG, pos('als.m16-two'));
  const bits = (m) => { let n = 0; for (let x = m; x !== 0; x >>>= 1) n += x & 1; return n; };
  assert(two.state.candidates.every((m) => bits(m) === 2), 'als.m16-two: two candidates in every cell');
  const again = positionsLib.build(SG, pos('als.m16-two'));
  assert(JSON.stringify(Array.from(again.state.candidates)) === JSON.stringify(Array.from(two.state.candidates)),
    'als.m16-two: the seed 1 gives the same masks again');
  const sdc = positionsLib.build(SG, pos('als.sdc-base'));
  const cand = sdc.state.candidates;
  assert(cand[0] === 15 && cand[1] === 15 && cand[4] === 3 && cand[9 + 2] === 12 && cand[2] === 511 &&
    cand[80] === 511, 'als.sdc-base: R1C1, R1C2, R1C5 and R2C3 restricted, the others full');
  const samurai = positionsLib.build(SG, pos('als.samurai-blank'));
  assert(samurai.model.cellCount === 369 && samurai.state.unsolvedCount === 369, 'als.samurai-blank');
  const c4 = positionsLib.build(SG, pos('chain.c4-blank.fresh'));
  assert(c4.model.cellCount === 16 && c4.model.digits === 4 && c4.state.candidates.every((m) => m === 15),
    'chain.c4-blank: 4 x 4, blank');
  pass('recipes: the six fixed positions build their models and states (no finder is run)');
}

function mainD() {
  caseBoundaryCases();
  casePositionSchema();
  caseFormat();
  caseCompare();
  const SG = loader.loadEngine({ source: 'tree' }).SG;
  positionsLib.loadFixtures('tree');
  caseHandoff(SG);
  caseRecipes(SG);
  caseInjector(SG);
  caseRunCase(SG);
  process.stdout.write('selftest d ok\n');
}

// ---- part e: the N4 admission candidate and rule (T13a) ----

const nodeFs = require('fs');
const admissionLib = require('./tools/admission.cjs');

const E_CANDIDATE = './candidates/n4-journal.cjs';
const E_ENTRY = 'c'.repeat(40);
const E_PATCH_SHA = 'e'.repeat(64);
const E_CELL = 'killer/hell2';
const E_TABLE = { cpuTargetMin: 1.0, kernels: { N4: { targets: [[E_CELL, 1.15]], controls: [] } } };
const E_SEEDS = { cells: { 'pilot:killer/hell2': [1, 2, 3, 4, 5].map((slot) => ({ slot, seed: 7000 + slot })) } };

function caseCandidateApplies() {
  const candidate = require(E_CANDIDATE);
  const file = path.join(__dirname, 'candidates', 'n4-journal.cjs');
  const pinned = nodeFs.readFileSync(path.join(__dirname, 'evidence', 'T13a', 'candidate.sha256'), 'utf8').trim();
  assert(/^[0-9a-f]{64}$/.test(pinned), 'candidate.sha256 holds one 64-hex digest');
  assert(loader.sha256(nodeFs.readFileSync(file)) === pinned, 'the candidate file is the pinned one');
  assert(Object.keys(candidate).join() === 'core/js/engine/tech-chain.js' &&
    candidate['core/js/engine/tech-chain.js'].length === 3, 'one file, three pairs');
  const entry = nodeFs.readFileSync(path.join(__dirname, 'evidence', 'T13a', 'entry.txt'), 'utf8').trim();
  assert(/^[0-9a-f]{40}$/.test(entry), 'entry.txt holds one 40-hex commit');
  const run = childProcess.spawnSync(process.execPath, [path.join(__dirname, 'lib', 'candidate-child.cjs'),
    '--source=' + entry,
    '--patch=generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs'
  ], { cwd: loader.REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert(run.status === 0, 'the child applies the candidate at the entry commit: ' + String(run.stderr).trim());
  const identity = JSON.parse(String(run.stdout).trim());
  assert(identity.commit === entry, 'the child loaded the entry commit');
  assert(identity.patchSha === loader.sha256(JSON.stringify(candidate)), 'patchSha is the digest of the candidate');
  pass('candidate applies at the entry commit ' + entry.slice(0, 8) + ' (every search exactly once)');
}

// The four lines of one pilot slot; `wall` and `cpu` are the ratios of the slot (reference over candidate).
function eSlot(slot, wall, cpu) {
  const seed = 7000 + slot;
  const [variant, level] = E_CELL.split('/');
  return ['A', 'B', 'B', 'A'].map((arm, i) => {
    const ready = arm === 'A' ? 100 * wall : 100;
    return {
      kernel: 'N4', cell: E_CELL, slot, seed, position: i + 1, arm, request: { variant, level, seed }, options: {},
      patched: arm === 'B', source: arm === 'A' ? 'a'.repeat(64) : 'b'.repeat(64),
      commit: arm === 'A' ? E_ENTRY : 'tree', patchSha: arm === 'A' ? null : E_PATCH_SHA, outcome: 'ok',
      readyMs: ready, coldMs: ready + 100, cpuMs: arm === 'A' ? 100 * cpu : 100, puzzleSha: 'd'.repeat(64),
      exact: true, error: null
    };
  });
}

function eRun(slots, entry) {
  const lines = [].concat(...slots);
  const text = lines.map((line) => JSON.stringify(line)).join('\r\n') + '\r\n';
  return admissionLib.evaluate({
    table: E_TABLE, seeds: E_SEEDS, patchSha: E_PATCH_SHA, entry: entry === undefined ? E_ENTRY : entry,
    texts: [{ where: 'admit-1.jsonl', text }]
  });
}

function eFive(wall, cpu, edit) {
  return [1, 2, 3, 4, 5].map((slot) => (edit !== undefined && edit.slot === slot ? edit.change(eSlot(slot, wall, cpu))
    : eSlot(slot, wall, cpu)));
}

function caseAdmissionRule() {
  const admitted = eRun(eFive(1.2, 1.1));
  assert(admitted.verdict === 'ADMITTED wall=1.200 cpu=1.100' && admitted.exitCode === 0, 'five slots at 1.20 admit');
  assert(admitted.lines[0] === 'slot 1 wall=1.200 cpu=1.100' && admitted.lines.length === 6, 'one line per slot');
  const slow = eRun(eFive(1.1, 1.1));
  assert(slow.verdict === 'NOT BUILT wall=1.100 cpu=1.100' && slow.exitCode === 0, 'five slots at 1.10: not built');
  const cpu = eRun(eFive(1.3, 0.9));
  assert(cpu.verdict === 'NOT BUILT wall=1.300 cpu=0.900', 'a CPU ratio below 1.0 is not built');
  const gone = eRun(eFive(1.2, 1.1, { slot: 3, change: (lines) => [lines[0], lines[1], lines[3]] }));
  assert(gone.verdict === 'INCOMPLETE 3' && gone.exitCode === 1, 'a missing execution is INCOMPLETE');
  const twice = eRun(eFive(1.2, 1.1, { slot: 4, change: (lines) => [lines[0], lines[1],
    Object.assign({}, lines[2], { position: 2 }), lines[3]] }));
  assert(twice.verdict === 'INCOMPLETE 4' && twice.lines.indexOf('slot 4 duplicate position 2') !== -1 &&
    twice.exitCode === 1, 'a duplicate position is INCOMPLETE');
  const bare = eRun(eFive(1.2, 1.1, { slot: 2, change: (lines) => lines.map((l) => Object.assign({}, l,
    { patched: false, patchSha: null })) }));
  assert(bare.verdict === 'INCOMPLETE 2', 'an arm B without the candidate is INCOMPLETE');
  const wrongEntry = eRun(eFive(1.2, 1.1), 'f'.repeat(40));
  assert(wrongEntry.verdict === 'INCOMPLETE 1 2 3 4 5', 'a reference that is not the entry commit is INCOMPLETE');
  pass('admission rule: ADMITTED at 1.20, NOT BUILT at 1.10 and with CPU 0.90, INCOMPLETE for a missing ' +
    'execution, a duplicate position, an unpatched B arm and a foreign reference');
}

function casePilotArguments() {
  const good = ['--kernel=N4', '--pilot', '--block=killer/hell2:1-4', '--reference=HEAD',
    '--patch-b=generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs', '--out=x.jsonl'];
  const opts = plainCli.parseArgs(good);
  assert(opts.pilot === true && opts.patchB !== undefined, '--pilot and --patch-b are read');
  const planned = plainCli.planBlock(opts, plainCli.seedsOf(opts));
  assert(planned.length === 4 && planned[0].seed === 4222188518, 'the pilot slots come from diagnostic-seeds.json');
  const plain = plainCli.parseArgs(good.filter((arg) => arg !== '--pilot'));
  const confirm = plainCli.planBlock(plain, plainCli.seedsOf(plain));
  assert(plain.pilot === false && confirm.length === 4 && confirm[0].seed !== planned[0].seed,
    'no --pilot: the confirmation seeds');
  const six = plainCli.parseArgs(
    ['--kernel=N4', '--pilot', '--block=killer/hell2:5-6', '--reference=r', '--out=x']);
  expectThrows(() => plainCli.planBlock(six, plainCli.seedsOf(six)), /no seed/, 'a sixth pilot slot');
  expectThrows(() => plainCli.parseArgs(good.concat(['--pilot'])), /repeated argument: --pilot/, 'a repeated --pilot');
  expectThrows(() => plainCli.parseArgs(['--kernel=SMOKE', '--pilot', '--block=a/b:1-2', '--reference=r',
    '--out=x']), /--pilot has no SMOKE seeds/, '--pilot with SMOKE');
  pass('plain arguments: --pilot reads the pilot seeds, --patch-b is kept, a repeated flag and SMOKE are refused');
}

function mainE() {
  caseCandidateApplies();
  caseAdmissionRule();
  casePilotArguments();
  process.stdout.write('selftest e ok\n');
}

// ---- part g: the admission profile (T14b) ----

// The modules of this part are required by mainG, so that a moved anchor never breaks the other parts.
let profileList;
let profileDerive;
let profileHooks;
let profilePatches;
let profileCli;

const G_CHAIN = 'core/js/engine/tech-chain.js';
const G_ORDER = ['mega16/nightmare', 'sohei/nightmare', 'jigsaw9/nightmare', 'greaterThan/nightmare', 'killer/hell2',
  'samurai/hell2', 'greaterThan/normal', 'greaterThan/expert', 'diagonalX/expert', 'killer/master',
  'killer/nightmare', 'classic9/hell1'];

function spin(ms) {
  const until = performance.now() + ms;
  while (performance.now() < until) { /* busy wait */ }
}

// A fresh SG object with the hooks of profile-hooks.cjs, and the finder stack they read.
function hookWorld() {
  const stack = [];
  const SG = {};
  const controller = profileHooks.install(SG, stack);
  return { SG, stack, controller, timers: () => SG.__ig5Profile.timers };
}

function caseProfileList() {
  const qualification = profileDerive.readQualification();
  const list = profileList.build(qualification);
  assert(list.schema === 'ig5-profile-1' && list.requests.length === 24, '24 requests');
  const expected = [];
  G_ORDER.forEach((cell) => { expected.push(cell + ' p50', cell + ' p95'); });
  assert(list.requests.map((r) => r.variant + '/' + r.level + ' ' + r.rank).join('|') === expected.join('|'),
    'the order of T14b step 1');
  list.requests.forEach((r) => {
    const cell = qualification.cells.find((c) => c.variant === r.variant && c.level === r.level);
    const hit = cell.requests.find((q) => q.seed === r.seed);
    assert(hit !== undefined && hit.ms === r.ms && cell.budget === r.budget && r.key === r.variant + '/' +
      r.level + ':' + r.seed, 'the request ' + r.key + ' is in qualification-v3.json with its budget and ms');
  });
  const cell = qualification.cells.find((c) => c.variant === 'killer' && c.level === 'hell2');
  const sorted = cell.requests.slice().sort((a, b) => a.ms - b.ms || a.index - b.index);
  const p50 = list.requests.find((r) => r.key.indexOf('killer/hell2') === 0 && r.rank === 'p50');
  const p95 = list.requests.find((r) => r.key.indexOf('killer/hell2') === 0 && r.rank === 'p95');
  assert(p50.seed === sorted[Math.ceil(0.5 * sorted.length) - 1].seed &&
    p95.seed === sorted[Math.ceil(0.95 * sorted.length) - 1].seed, 'the p50 and p95 rank rule of T01');
  pass('profile list: 24 requests in the order of step 1, each in qualification-v3.json, p50 and p95 by rank');
}

function casePatchesApply() {
  const sequential = (repoPath, pairs, text) => {
    let out = text;
    pairs.forEach((pair) => {
      assert(profilePatches.countIn(out, pair[0]) === 1, repoPath + ': ' + pair[0] + ' occurs exactly once');
      out = out.replace(pair[0], () => pair[1]);
    });
    return out;
  };
  const required = profilePatches.TABLE.filter((entry) => !entry.optional);
  assert(profilePatches.TABLE.length === 10 && required.length === 9, 'the table has 10 entries, 9 required');
  const files = Object.keys(profilePatches.PATCHES);
  assert(files.length === 5, 'five files are patched');
  let applied = 0;
  files.forEach((repoPath) => {
    sequential(repoPath, profilePatches.PATCHES[repoPath], loader.readSource('tree', repoPath));
    applied += profilePatches.PATCHES[repoPath].length;
  });
  const reusable = profilePatches.TABLE.find((entry) => entry.optional);
  const inTree = profilePatches.countIn(loader.readSource('tree', G_CHAIN), reusable.anchor) === 1;
  assert(applied === (inTree ? 10 : 9) && profilePatches.OPTIONAL['N4.reuse'] === inTree,
    'the optional entry is present exactly when its anchor occurs once in the tree');
  const wrapped = profilePatches.pairOf(profilePatches.TABLE[0]);
  assert(wrapped[1] === 'function constructGraph(model, state, ctx, groupLimit, run) {\n    return ' +
    'SG.__ig5Time(\'N5.construction\', constructGraphRaw, arguments);\n  }\n  function constructGraphRaw(model, ' +
    'state, ctx, groupLimit, run) {', 'a wrap keeps the original body under the Raw name');
  const loaded = loader.loadEngine({ source: 'tree', patches: profilePatches.PATCHES });
  assert(typeof loaded.SG.pipeline.run === 'function' && loaded.identity.patchSha ===
    loader.sha256(JSON.stringify(profilePatches.PATCHES)), 'loadEngine loads with the patches');

  const anchors = '  function constructGraph(model, state, ctx, groupLimit, run) {\n' +
    '  function searchAdjacency(model, state, ctx, graph) {\n' +
    '  function scanGrouped(model, state, ctx, spec, graph, g) {\n';
  const withReuse = profilePatches.buildPatches((repoPath) => (repoPath === G_CHAIN
    ? anchors + '  function reusableGraph(model, state, ctx, spec) {\n' : loader.readSource('tree', repoPath)));
  const without = profilePatches.buildPatches((repoPath) => (repoPath === G_CHAIN ? anchors
    : loader.readSource('tree', repoPath)));
  const twice = profilePatches.buildPatches((repoPath) => (repoPath === G_CHAIN
    ? anchors + '  function reusableGraph(model, state, ctx, spec) {\n'.repeat(2) : loader.readSource('tree', repoPath)));
  assert(withReuse.optional['N4.reuse'] === true && withReuse.patches[G_CHAIN].length === 4 &&
    withReuse.patches[G_CHAIN][3][1].indexOf('\'N4.reuse\'') !== -1, 'with the anchor: the entry is included');
  assert(without.optional['N4.reuse'] === false && without.patches[G_CHAIN].length === 3,
    'without the anchor: the entry is left out and reported false');
  assert(twice.optional['N4.reuse'] === false && twice.patches[G_CHAIN].length === 3,
    'an anchor that occurs twice is left out');
  expectThrows(() => profilePatches.buildPatches((repoPath) => (repoPath === G_CHAIN ? 'no anchors'
    : loader.readSource('tree', repoPath))), /does not occur exactly once/, 'a missing required anchor');
  pass('patches apply: each required search occurs once, the engine loads, the optional entry follows its anchor');
}

function caseNesting() {
  const world = hookWorld();
  const SG = world.SG;
  function recursive(n) {
    spin(5);
    if (n > 0) SG.__ig5Time('rec', recursive, [n - 1]);
    return 'v' + n;
  }
  const started = performance.now();
  const value = SG.__ig5Time('rec', recursive, [2]);
  const outer = performance.now() - started;
  const timer = world.timers().rec;
  assert(value === 'v2' && timer.calls === 1 && timer.ms <= outer && timer.ms >= outer - 1,
    'the nested calls add nothing: ' + timer.ms.toFixed(2) + ' of ' + outer.toFixed(2) + ' ms');
  assert(timer.ms >= 15, 'the outer call took its three spins');

  world.controller.reset();
  SG.__ig5Time('N5.search', function () {
    spin(10);
    SG.__ig5Time('N5.adjacency', function () { spin(10); }, []);
  }, []);
  const search = world.timers()['N5.search'].ms;
  const adjacency = world.timers()['N5.adjacency'].ms;
  assert(adjacency >= 10 && search >= 10 && search < 15, 'N5.adjacency inside N5.search is subtracted from it');
  expectThrows(() => SG.__ig5Time('x', function () { throw new Error('boom'); }, []), /boom/, 'a rethrown error');
  assert(world.timers().x.calls === 1, 'a call that threw is still timed');
  pass('nesting: a recursive function counts its outer call once; N5.adjacency is taken out of N5.search');
}

function caseBuiltPaths() {
  const world = hookWorld();
  const SG = world.SG;
  const names = () => Object.keys(world.timers()).sort().join(',');
  const build = (result) => function () {
    if (result instanceof Error || (result && result.capHit)) throw result;
    return result;
  };
  expectThrows(() => SG.__ig5Time('N5.construction', build({ capHit: 'work' }), []), /./, 'a work cap');
  assert(names() === 'N5.construction,N5a.capped', 'a construction that hit the work cap feeds both timers');
  world.controller.reset();
  expectThrows(() => SG.__ig5Time('N5.construction', build({ capHit: 'nodes' }), []), /./, 'a group cap');
  assert(names() === 'N5.construction,N5a.capped', 'the group cap feeds both timers');
  world.controller.reset();
  assert(SG.__ig5Time('N5.construction', build({ nodes: [] }), []).nodes.length === 0, 'the value is returned');
  assert(names() === 'N5.construction', 'a construction that returns feeds only N5.construction');
  world.controller.reset();
  expectThrows(() => SG.__ig5Time('N5.construction', build(new Error('budget')), []), /budget/, 'a budget error');
  assert(names() === 'N5.construction', 'a construction that threw something else is not capped');
  world.controller.reset();
  const graph = { nodes: [] };
  const reuse = (hit) => SG.__ig5Time('N4.reuse', function () {
    return hit ? graph : SG.__ig5Time('N5.construction', build(graph), []);
  }, []);
  reuse(true);
  assert(names() === 'N4.reuse', 'a replayed hit constructs nothing and adds no construction');
  reuse(false);
  assert(world.timers()['N5.construction'].calls === 1 && world.timers()['N4.reuse'].calls === 2,
    'a miss counts its one construction');

  world.controller.reset();
  SG.__ig5Time('N1b.cover', () => null, []);
  SG.__ig5Time('N1b.cover', () => ({ cells: [] }), []);
  assert(world.timers()['N1b.cover'].calls === 2 && world.timers()['N1b.coverEmpty'].calls === 1,
    'N1b.coverEmpty only for a null result');
  SG.__ig5Count('K2.dfsCopy', 81);
  SG.__ig5Count('K2.dfsCopy', 81);
  assert(SG.__ig5Profile.counters['K2.dfsCopy.count'] === 2 && SG.__ig5Profile.counters['K2.dfsCopy.cells'] === 162
    && SG.__ig5Profile.timers['N4b.reusable'] === undefined, 'the counter adds one and the cells; absent is absent');
  pass('N4-built path: a throwing construction feeds N5a.capped, a returning one and a hit do not; N1b, K2');
}

function caseCappedPredecessor() {
  const world = hookWorld();
  const SG = world.SG;
  const model = { cellCount: 4 };
  const ctx = { completeUnits: new Uint8Array([1, 1, 1]) };
  const state = () => ({ candidates: new Uint16Array([3, 5, 7, 9]), value: new Int32Array(4) });
  const limits = { cells: 3, records: 100 };
  const enumerateOf = (result) => () => result;
  const call = (finder, result, st, c, l) => {
    world.stack.length = 0;
    world.stack.push(finder);
    return SG.__ig5Time('N4b.enumerate', enumerateOf(result), [model, st || state(), c || ctx, {},
      l === undefined ? limits : l]);
  };
  const names = () => Object.keys(world.timers()).filter((n) => n !== 'N4b.enumerate').sort().join(',');

  call('alsXz', { records: [], complete: false, capHit: 'records' });
  assert(names() === '', 'the alsXz call itself feeds no reuse timer');
  call('sueDeCoq', { records: [], complete: true, capHit: null });
  assert(names() === 'N4b.afterIncomplete' && world.timers()['N4b.reusable'] === undefined,
    'an incomplete predecessor feeds N4b.afterIncomplete and never N4b.reusable');

  world.controller.reset();
  call('alsXz', { records: [], complete: true, capHit: null });
  call('sueDeCoq', { records: [], complete: true, capHit: null });
  assert(names() === 'N4b.reusable' && world.timers()['N4b.afterIncomplete'] === undefined,
    'a complete predecessor feeds N4b.reusable');

  const different = state();
  different.candidates[2] = 6;
  const changed = state();
  changed.value[1] = 2;
  const cases = [
    ['other candidates', different, ctx, limits], ['other values', changed, ctx, limits],
    ['other ctx', state(), { completeUnits: new Uint8Array([1, 1, 1]) }, limits],
    ['other units', state(), { completeUnits: new Uint8Array([1, 0, 1]) }, limits],
    ['other limits', state(), ctx, { cells: 4, records: 100 }]
  ];
  cases.forEach((c) => {
    world.controller.reset();
    call('alsXz', { records: [], complete: true, capHit: null });
    call('sueDeCoq', { records: [], complete: true, capHit: null }, c[1], c[2], c[3]);
    assert(names() === '', c[0] + ': not a reuse candidate');
  });
  world.controller.reset();
  call('sueDeCoq', { records: [], complete: true, capHit: null });
  assert(names() === '', 'no predecessor');
  world.controller.reset();
  call('alsXz', { records: [], complete: true, capHit: null });
  call('findOther', { records: [], complete: true, capHit: null });
  assert(names() === '', 'only sueDeCoq is a candidate');
  pass('capped ALS predecessor: N4b.afterIncomplete for an incomplete one, N4b.reusable for a complete one');
}

function caseShallowKeeper() {
  const world = hookWorld();
  const SG = world.SG;
  const rate = (caps) => SG.__ig5Time('N8.rate', () => null, [{}, [], null, caps]);
  const fed = () => world.timers()['N8.keeperInBand'] !== undefined;
  SG.__ig5Keeper = { distance: 0.5 };
  rate({ local: {} });
  assert(fed() && world.timers()['N8.rate'].calls === 1, 'a shallow keeper with a local search feeds it');
  world.controller.reset();
  SG.__ig5Keeper = { distance: 1000 };
  rate({ local: {} });
  assert(!fed(), 'a keeper at distance 1000 does not');
  SG.__ig5Keeper = { distance: 0.5 };
  rate({ local: null });
  rate({});
  rate(null);
  assert(!fed(), 'no local search (null, absent, no caps): not fed');
  SG.__ig5Keeper = undefined;
  rate({ local: {} });
  assert(!fed() && world.timers()['N8.rate'].calls === 5, 'no keeper yet: not fed, the rating is still timed');
  pass('pre-existing shallow keeper: N8.keeperInBand only for distance 0.5 with caps.local set');
}

function caseProfileArguments() {
  const good = profileCli.parseArgs(['--block=4-7', '--out=x.jsonl']);
  assert(good.from === 4 && good.to === 7 && good.file === 'x.jsonl', 'the block and the output are read');
  const list = profileList.build(profileDerive.readQualification()).requests;
  assert(profileCli.planBlock(good, list).length === 4, 'the block 4-7 has four requests');
  expectThrows(() => profileCli.planBlock({ from: 24, to: 25 }, list), /24 requests/, 'a block past the list');
  expectThrows(() => profileCli.planBlock({ from: 5, to: 4 }, list), /after the last/, 'a reversed block');
  expectThrows(() => profileCli.parseArgs(['--block=1-3']), /--out is required/, 'a missing output');
  expectThrows(() => profileCli.parseArgs(['--block=0-3', '--out=x']), /--block must be/, 'a block from 0');
  expectThrows(() => profileCli.parseArgs(['--block=1-3', '--block=2-3', '--out=x']), /repeated/, 'a repeated flag');
  const sums = [[1, 3], [4, 7], [8, 15], [16, 23], [24, 24]].map((b) => list.slice(b[0] - 1, b[1])
    .reduce((s, r) => s + r.ms, 0));
  assert(sums.every((s) => s <= 150000), 'the five blocks of the manifest sum to at most 150,000 ms');
  pass('profile arguments: blocks, refusals, and the five manifest blocks at most 150,000 ms of MS18c each');
}

function mainG() {
  profileList = require('./tools/build-profile-list.cjs');
  profileDerive = require('./tools/derive-seeds.cjs');
  profileHooks = require('./lib/profile-hooks.cjs');
  profilePatches = require('./lib/profile-patches.cjs');
  profileCli = require('./profile.cjs');
  caseProfileList();
  caseProfileArguments();
  caseNesting();
  caseBuiltPaths();
  caseCappedPredecessor();
  caseShallowKeeper();
  casePatchesApply();
  process.stdout.write('selftest g ok\n');
}

// ---- part h: the admission report (T14c) ----

let reportTool;

const H_PATCH_SHA = 'c'.repeat(64);
const H_REQUESTS = [
  { key: 'a/x:1', variant: 'a', level: 'x', seed: 1, rank: 'p50', budget: 1000, ms: 1 },
  { key: 'a/x:2', variant: 'a', level: 'x', seed: 2, rank: 'p95', budget: 1000, ms: 2 },
  { key: 'b/y:3', variant: 'b', level: 'y', seed: 3, rank: 'p50', budget: 1000, ms: 1 },
  { key: 'b/y:4', variant: 'b', level: 'y', seed: 4, rank: 'p95', budget: 1000, ms: 2 }
];

function hLine(key, wallMs, extra) {
  return Object.assign({
    key, identity: { commit: 'tree', combined: H64, patchSha: H_PATCH_SHA }, optional: { 'N4.reuse': false },
    wallMs, outcome: 'ok', error: null, exact: true, attempts: 1, level: 'x', cellCount: 100,
    timings: { dig: wallMs / 2 }, timers: {}, counters: {}, finders: { alsXz: { calls: 1, ms: wallMs / 4 } },
    attemptStarts: [{ attempt: 1, t: 1 }], doneT: wallMs, k2UnitMs: 1000
  }, extra);
}

// A line whose N7.pool and K2 estimate both take the share `f` of `wallMs`.
function hShared(key, wallMs, f) {
  const ms = wallMs * f;
  const cells = ms * 1e5 * 100 / 1000 / 2;
  return hLine(key, wallMs, { timers: { 'N7.pool': { ms, calls: 3 } },
    counters: { 'K2.dfsCopy.cells': cells / 2, 'K2.clone.cells': cells / 2 } });
}

function hRun(lines, requests, patchSha) {
  const text = lines.map((line) => JSON.stringify(line)).join('\r\n') + '\r\n';
  return reportTool.build({ requests: requests === undefined ? H_REQUESTS : requests,
    rows: [{ where: 'profile-1.jsonl', text }], patchSha: patchSha === undefined ? H_PATCH_SHA : patchSha });
}

function hItem(result, id) {
  return result.model.items.find((item) => item.id === id);
}

function caseReportBound() {
  const half = reportTool.boundOf(0.5);
  const tenth = reportTool.boundOf(0.1);
  assert(half.bound === 1.923 && half.reaches === true, 'f 0.5 gives 1.923 and reaches');
  assert(tenth.bound === 1.087 && tenth.reaches === false, 'f 0.1 gives 1.087 and does not reach');
  assert(reportTool.boundOf(0.14).bound === 1.136 && reportTool.boundOf(0.2).reaches === true, 'f 0.2 reaches 1.15');
  pass('bound: f 0.5 gives 1.923, f 0.1 gives 1.087 (reaches false)');
}

function caseReportVerdicts() {
  const verdicts = [];
  const take = (result) => result.model.items.forEach((item) => verdicts.push(item.verdict));
  const pilot = hRun([hLine('a/x:1', 500), hShared('a/x:2', 2000, 0.5), hLine('b/y:3', 400),
    hLine('b/y:4', 500)]);
  take(pilot);
  const row = hItem(pilot, 'N7').rows.find((r) => r.cell === 'a/x');
  assert(hItem(pilot, 'N7').verdict === reportTool.PILOT && row.bound === 1.923 && row.reaches === true,
    'bound 1.923 on one measured failing cell: pilot needed');
  assert(pilot.files['report.md'].indexOf('SAs: rule each item `not built`, `pilot needed` or `admitted`') !== -1 &&
    JSON.parse(pilot.files['report.json']).items.length === 8, 'the report names the eight items and the request');
  const low = hRun([hLine('a/x:1', 500), hShared('a/x:2', 2000, 0.1), hLine('b/y:3', 400),
    hShared('b/y:4', 3000, 0.1)]);
  take(low);
  assert(hItem(low, 'N7').verdict === reportTool.CANNOT && hItem(low, 'N7').rows[1].bound === 1.087,
    'bound 1.087 on every failing cell, all cells known: cannot reach the gate');
  assert(hItem(low, 'K2').verdict === reportTool.CANNOT_ESTIMATE, 'K2: cannot reach the gate (estimate only)');
  assert(Math.abs(hItem(low, 'K2').rows[0].f - 0.1) < 1e-9, 'the K2 estimate follows its formula');
  const calm = hRun([hLine('a/x:1', 500), hShared('a/x:2', 900, 0.5), hLine('b/y:3', 400), hShared('b/y:4', 1000, 0.5)]);
  take(calm);
  assert(hItem(calm, 'N7').verdict === reportTool.NO_FAIL && hItem(calm, 'K2').verdict === reportTool.NO_FAIL,
    'every cell passing (a wall equal to the budget passes): no cell still fails');
  assert(verdicts.length === 24 && verdicts.every((v) => v === reportTool.PILOT || /^not built: /.test(v)),
    'no line gives admitted');
  pass('verdict classes: pilot needed, cannot reach the gate (and its K2 form), no cell still fails, never admitted');
}

function caseReportMissingP95() {
  const lines = [hLine('a/x:1', 500), hShared('a/x:2', 2000, 0.1), hLine('b/y:3', 400)];
  const lost = hRun(lines);
  const cell = lost.model.cells.find((c) => c.cell === 'b/y');
  assert(cell.status === 'unknown' && lost.model.requests.find((r) => r.key === 'b/y:4').state === 'missing',
    'the cell without its p95 line is unknown');
  assert(hItem(lost, 'N7').verdict === reportTool.INSUFFICIENT && hItem(lost, 'K2').verdict ===
    reportTool.INSUFFICIENT, 'no reaching cell and an unknown cell: insufficient admission evidence');
  assert(hItem(lost, 'N7').missing.some((text) => /b\/y: cell unknown/.test(text)), 'the report names the cell');
  const quiet = hRun([hLine('a/x:1', 500), hShared('a/x:2', 900, 0.5), hLine('b/y:3', 400)]);
  assert(hItem(quiet, 'N7').verdict === reportTool.INSUFFICIENT, 'one cell passing and one unknown is not "no cell ' +
    'still fails"');
  const failed = hRun([hLine('a/x:1', 500), hShared('a/x:2', 2000, 0.1), hLine('b/y:3', 400),
    hLine('b/y:4', 100, { outcome: 'error', error: { code: 'Error', message: 'boom' } })]);
  assert(failed.model.cells.find((c) => c.cell === 'b/y').status === 'unknown' &&
    hItem(failed, 'N7').verdict === reportTool.INSUFFICIENT, 'a p95 request in error makes its cell unknown');
  const reaching = hRun([hLine('a/x:1', 500), hShared('a/x:2', 2000, 0.5), hLine('b/y:3', 400)]);
  assert(hItem(reaching, 'N7').verdict === reportTool.PILOT, 'a reaching cell still gives pilot needed');
  pass('missing p95 row: the cell is unknown; insufficient admission evidence, never cannot reach or no cell fails');
}

function caseReportUnmeasured() {
  const bare = hRun([hLine('a/x:1', 500), hLine('a/x:2', 2000), hLine('b/y:3', 400), hShared('b/y:4', 3000, 0.1)]);
  const item = hItem(bare, 'N7');
  const row = item.rows.find((r) => r.cell === 'a/x');
  assert(item.verdict === reportTool.INSUFFICIENT && row.measured === false && row.f === null && row.bound === null,
    'a failing cell whose line lacks the timer: insufficient, no share of 0');
  assert(JSON.parse(bare.files['report.json']).items[2].rows[0].f === null, 'report.json holds null, not 0');
  assert(bare.files['report.md'].indexOf('unmeasured') !== -1, 'report.md says unmeasured');
  const ran = hRun([hLine('a/x:1', 500), hLine('a/x:2', 2000, { timers: { 'N5.construction': { ms: 100, calls: 2 } } }),
    hLine('b/y:3', 400), hLine('b/y:4', 100)]);
  const n5a = hItem(ran, 'N5a');
  assert(n5a.verdict === reportTool.INSUFFICIENT && n5a.readings.length === 1 &&
    n5a.readings[0].verdict === reportTool.CANNOT, 'an absent N5a.capped with N5.construction present stays ' +
    'unmeasured; the zero reading is only reported next to it');
  const noExact = hRun([hLine('a/x:1', 500), hLine('a/x:2', 2000, { exact: false }), hLine('b/y:3', 400),
    hLine('b/y:4', 100)]);
  assert(hItem(noExact, 'S5a').rows[0].measured === false, 'S5a is unmeasured for a result that is not exact');
  const shared = hRun([hLine('a/x:1', 500), hLine('a/x:2', 2000, { attempts: 3, attemptStarts: [
    { attempt: 1, t: 10 }, { attempt: 2, t: 400 }, { attempt: 3, t: 1010 }] }), hLine('b/y:3', 400),
  hLine('b/y:4', 100)]);
  assert(Math.abs(hItem(shared, 'S5a').rows[0].f - 0.5) < 1e-9, 'S5a is the time to the final attempt over wallMs');
  const split = hRun([hLine('a/x:1', 500), hLine('a/x:2', 2000, { timers: { 'N5.construction': { ms: 200, calls: 1 },
    'N5.adjacency': { ms: 100, calls: 1 }, 'N5.search': { ms: 500, calls: 1 } } }), hLine('b/y:3', 400),
  hLine('b/y:4', 100)]);
  const sum = hItem(split, 'N5').rows[0];
  assert(Math.abs(sum.f - 0.35) < 1e-9 && Math.abs(hItem(split, 'N5').readings[0].rows[0].f - 0.4) < 1e-9,
    'the N5 sum takes N5.search - N5.adjacency (0.35); the recorded reading takes N5.search (0.4)');
  pass('unmeasured timer: insufficient admission evidence, f null (never 0); S5a and N5 follow their definitions');
}

function caseReportInvalid() {
  const good = [hLine('a/x:1', 500), hLine('a/x:2', 2000)];
  const other = hRun([good[0], hLine('a/x:2', 2000, { identity: { commit: 'tree', combined: 'd'.repeat(64),
    patchSha: H_PATCH_SHA } })]);
  assert(other.exitCode === 1 && other.files === null && /^PROFILE INVALID .*identity differs/.test(other.stdout),
    'two lines with different combined: PROFILE INVALID, exit 1, no report');
  const twice = hRun([good[0], good[1], good[0]]);
  assert(twice.exitCode === 1 && /^PROFILE INVALID .*a\/x:1 twice/.test(twice.stdout), 'a duplicate key');
  const stray = hRun([hLine('z/z:9', 10)]);
  assert(stray.exitCode === 1 && /^PROFILE INVALID .*not in profile\.json/.test(stray.stdout), 'a foreign key');
  const patch = hRun(good, undefined, 'e'.repeat(64));
  assert(patch.exitCode === 1 && /^PROFILE INVALID .*patchSha/.test(patch.stdout), 'a foreign patchSha');
  const none = reportTool.build({ requests: H_REQUESTS, rows: [{ where: 'profile-1.jsonl', text: '{not json\r\n' }],
    patchSha: H_PATCH_SHA });
  assert(none.exitCode === 1 && /^PROFILE INVALID profile-1\.jsonl:1: not JSON/.test(none.stdout), 'not JSON');
  assert(/^[0-9a-f]{64}$/.test(reportTool.patchShaOf()), 'patchShaOf reads profile-patches.cjs');
  pass('invalid profile: two identities, a duplicate key, a foreign key, a foreign patchSha and bad JSON: ' +
    'PROFILE INVALID, exit 1');
}

function caseReportFailingCell() {
  assert(reportTool.failsBudget(1000, 1000) === false && reportTool.failsBudget(1001, 1000) === true,
    'equal to the budget does not fail, above it fails');
  const equal = hRun([hLine('a/x:1', 500), hLine('a/x:2', 1000), hLine('b/y:3', 400), hLine('b/y:4', 1001)]);
  const status = (cell) => equal.model.cells.find((c) => c.cell === cell).status;
  assert(status('a/x') === 'passes' && status('b/y') === 'fails', 'cells: wallMs equal to the budget passes, one ' +
    'above fails');
  const slowP50 = hRun([hLine('a/x:1', 5000), hLine('a/x:2', 900), hLine('b/y:3', 400), hLine('b/y:4', 100)]);
  assert(slowP50.model.cells[0].status === 'passes', 'only the p95-rank request decides');
  pass('failing cell: a p95 request at its budget does not fail, one above does');
}

function mainH() {
  reportTool = require('./tools/admission-report.cjs');
  caseReportBound();
  caseReportVerdicts();
  caseReportMissingP95();
  caseReportUnmeasured();
  caseReportInvalid();
  caseReportFailingCell();
  process.stdout.write('selftest h ok\n');
}

// ---- part i: the B1 soundness counter and its check (T16) ----

const soundnessTool = require('./tools/soundness.cjs');

function iRecord(key, counts, edit) {
  return bOk(key, 2, (request) => {
    if (counts !== null) {
      request.diagnostics.soundness = Object.assign({ stops: 2, inBand: 0, unfinished: 0, verifyMs: 12.5 }, counts);
    }
    if (edit !== undefined) edit(request);
  });
}

// One record file of the soundness run as [{ name, text }].
function iFiles(requests, edit) {
  const file = JSON.parse(bArm([])[0].text);
  file.comparisonMode = 'e1';
  file.recorder = { generatorVersion: 2, soundness: true, checkpoints: false };
  file.requests = requests;
  if (edit !== undefined) edit(file);
  instrumentation.validateRecordFile(file);
  return [{ name: 'e1-1.json', text: JSON.stringify(file, null, 2).replace(/\n/g, '\r\n') + '\r\n' }];
}

function iCheck(requests, edit) {
  return soundnessTool.check(iFiles(requests, edit), CORPUS);
}

function iAll(counts, edit) {
  return KEYS.map((key) => iRecord(key, counts, edit));
}

function iFails(result, line, label) {
  assert(result.exitCode === 1 && result.lines[0] === line, label + ': ' + result.lines.join(' | '));
}

function caseSoundnessCheck() {
  const good = iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], { stops: 0 }), iRecord(KEYS[2], {})]);
  assert(good.exitCode === 0 && good.lines.length === 1 &&
    good.lines[0] === 'B1 SOUNDNESS PASS keys=3 stops=4 inBand=0 unfinished=0', 'a pass: ' + good.lines.join(' | '));
  iFails(iCheck(iAll({ stops: 0 })), 'B1 SOUNDNESS FAIL keys=3 of 3 stops=0 inBand=0 unfinished=0', 'zero stops');
  iFails(iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], { unfinished: 1 }), iRecord(KEYS[2], {})]),
    'B1 SOUNDNESS FAIL keys=3 of 3 stops=6 inBand=0 unfinished=1', 'one unfinished solve');
  const missing = iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], {})]);
  iFails(missing, 'B1 SOUNDNESS FAIL keys=2 of 3 stops=4 inBand=0 unfinished=0', 'a missing key');
  assert(missing.lines.indexOf(KEYS[2] + ': no record') !== -1, 'the missing key is named');
  iFails(iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], { inBand: 1 }), iRecord(KEYS[2], {})]),
    'B1 SOUNDNESS FAIL keys=3 of 3 stops=6 inBand=1 unfinished=0', 'an in-band completion');
  const failed = bError(KEYS[2], 2, 'budget.exceeded', 'stopped');
  failed.key.options = {};
  iFails(iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], {}), failed]),
    'B1 SOUNDNESS FAIL keys=2 of 3 stops=4 inBand=0 unfinished=0', 'an error row');
  iFails(iCheck([iRecord(KEYS[0], {}), iRecord(KEYS[1], {}), iRecord(KEYS[2], null)]),
    'B1 SOUNDNESS FAIL keys=2 of 3 stops=4 inBand=0 unfinished=0', 'a row without diagnostics.soundness');
  iFails(iCheck(iAll({}).concat([iRecord(KEYS[0], {})])),
    'B1 SOUNDNESS FAIL keys=2 of 3 stops=4 inBand=0 unfinished=0', 'a duplicate key');
  iFails(iCheck(iAll({}), (file) => { file.population.sha256 = dg('another corpus'); }),
    'B1 SOUNDNESS FAIL keys=0 of 3 stops=0 inBand=0 unfinished=0', 'another population');
  expectThrows(() => iCheck(iAll({}), (file) => { file.recorder.soundness = false; }),
    /^requests\[0\]\.diagnostics\.soundness: needs recorder\.soundness true$/, 'soundness data without the flag');
  const file = JSON.parse(iFiles(iAll({}))[0].text);
  file.requests[0].diagnostics.soundness.extra = 1;
  expectThrows(() => instrumentation.validateRecordFile(file), /^requests\[0\]\.diagnostics\.soundness\.extra: /,
    'a field the schema does not have');
  file.requests[0].diagnostics.soundness = { stops: 1.5, inBand: 0, unfinished: 0, verifyMs: 1 };
  expectThrows(() => instrumentation.validateRecordFile(file), /^requests\[0\]\.diagnostics\.soundness\.stops: /,
    'a stop count that is not whole');
  const misplaced = JSON.parse(iFiles(iAll({}))[0].text);
  misplaced.requests[0].result.soundness = { stops: 1, inBand: 0, unfinished: 0, verifyMs: 1 };
  expectThrows(() => instrumentation.validateRecordFile(misplaced), /^requests\[0\]\.result\.soundness: /,
    'the object only under diagnostics');
  expectThrows(() => soundnessTool.parseArgs(['--in=x']), /^--population is required/, 'a missing argument');
  pass('soundness check: a pass; zero stops, an unfinished solve, a missing key, an in-band completion, an error ' +
    'row, a duplicate and another population each fail (exit 1); the schema takes the object under diagnostics only');
}

const SOUND_STUB = [
  'SG.seen = [];',
  'SG.techniques.register({ id: \'tcheck\', group: \'basic\', baseCost: 1, order: 1, i18nKey: \'k\',',
  '  find: function (m, s, c) { c.check(); return null; } });',
  'SG.difficulty = { classify: function (report) { return { score: report.score }; } };',
  'SG.logicalSolver = { solve: function (model, givens, options) {',
  '  SG.seen.push({ stop: typeof options.stopBefore === \'function\', step: typeof options.onStep === \'function\',',
  '    observer: typeof options.onPatternWork === \'function\', budget: options.budget, extra: options.extra });',
  '  const ctx = { options: options, check: function () { options.budget.check(); } };',
  '  SG.techniques.list().forEach(function (def) { def.find(null, {}, ctx); });',
  '  if (typeof options.stopBefore === \'function\') return { status: \'aborted\', solved: false };',
  '  if (givens[0] === 3) throw new SG.errors.GenerationError(\'budget.exceeded\', {});',
  '  return { status: \'solved\', solved: true, score: givens[0] === 2 ? 50 : 150 };',
  '} };'
].join('\n');

function soundWorld(options) {
  const context = vm.createContext({});
  for (const file of ['core/js/engine/ns.js', 'core/js/engine/errors.js', 'core/js/engine/budget.js', TECHNIQUES]) {
    vm.runInContext(loader.readSource('tree', file), context, { filename: file });
  }
  vm.runInContext(SOUND_STUB, context, { filename: 'sound-stub.js' });
  const SG = context.SG;
  return { SG, controller: instrumentation.instrument(SG, 'full', options) };
}

function soundSolve(world, first, hook) {
  return world.controller.measure((budget) => world.SG.logicalSolver.solve(null, Int32Array.from([first]),
    { budget, stopBefore: hook, onStep: () => {}, extra: 'x' }));
}

function caseSoundnessWrapper() {
  const stop = Object.assign(() => true, { max: 100 });
  const world = soundWorld({ soundness: true });
  const seen = world.SG.seen;
  const first = soundSolve(world, 1, stop);
  assert(first.value.status === 'aborted' && seen.length === 2, 'a B1 stop is solved once more');
  const sound = first.soundness;
  assert(sound.stops === 1 && sound.inBand === 0 && sound.unfinished === 0 && sound.verifyMs >= 0,
    'a completion at the edge or above counts only as a stop');
  assert(seen[1].stop === false && seen[1].step === false && seen[1].observer === false && seen[1].extra === 'x',
    'the verification has no hook and no observer and keeps the other options');
  assert(seen[1].budget !== seen[0].budget && seen[1].budget.check !== undefined, 'a budget of its own');
  assert(first.checks === 1 && first.stats.transcript.perId.tcheck === 1 && first.stats.nulls.tcheck === 1,
    'the recorder saw the production solve only');
  const inBand = soundSolve(world, 2, stop);
  assert(inBand.soundness.stops === 1 && inBand.soundness.inBand === 1 && inBand.soundness.unfinished === 0,
    'the counts start again with each request; a completion below the edge is in band');
  assert(inBand.stats.transcript.perId.tcheck === 1, 'a verification leaves the recorder resumed');
  const thrown = soundSolve(world, 3, stop);
  assert(thrown.soundness.stops === 1 && thrown.soundness.inBand === 0 && thrown.soundness.unfinished === 1,
    'a verification that throws is unfinished');
  const before = seen.length;
  const plain = soundSolve(world, 2, () => true);
  assert(plain.soundness.stops === 0 && seen.length === before + 1, 'a stop hook without max is not verified');
  const off = soundWorld({});
  const quiet = soundSolve(off, 1, stop);
  assert(quiet.soundness === null && off.SG.seen.length === 1, 'without the option nothing is counted or solved');
  const bare = vm.createContext({});
  vm.runInContext(loader.readSource('tree', 'core/js/engine/ns.js'), bare, { filename: 'core/js/engine/ns.js' });
  expectThrows(() => instrumentation.instrument(bare.SG, 'native', { soundness: true }),
    /needs the full instrument mode/, 'soundness without the full mode');
  pass('soundness wrapper: stops, in-band and unfinished verification solves are counted per request, ' +
    'unrecorded, with their own budget (stub solver)');
}

function mainI() {
  caseSoundnessCheck();
  caseSoundnessWrapper();
  process.stdout.write('selftest i ok\n');
}

// ---- part j: the checkpoint diagnostics of a record (T19a, file-only) ----

function jFile(edit) {
  const file = JSON.parse(bArm([])[0].text);
  file.recorder = { generatorVersion: null, soundness: false, checkpoints: true };
  file.requests = KEYS.map((key) => bOk(key, 2, (request) => {
    request.diagnostics.checkpoints = { count: 3, best: { quality: 0.5, origin: { attempt: 1, sourceRank: 0, ordinal: 2 } } };
  }));
  if (edit !== undefined) edit(file);
  return file;
}

function caseCheckpointDiagnostics() {
  assert(instrumentation.validateRecordFile(jFile()) === true, 'a record with diagnostics.checkpoints validates');
  const none = jFile((file) => { file.requests[0].diagnostics.checkpoints = { count: 0, best: null }; });
  assert(instrumentation.validateRecordFile(none) === true, 'a request without a checkpoint validates');
  const outside = jFile();
  outside.requests[0].checkpoints = outside.requests[0].diagnostics.checkpoints;
  delete outside.requests[0].diagnostics.checkpoints;
  expectThrows(() => instrumentation.validateRecordFile(outside), /^requests\[0\]\.checkpoints: /,
    'the field beside diagnostics');
  const inResult = jFile();
  inResult.requests[1].result.checkpoints = inResult.requests[1].diagnostics.checkpoints;
  expectThrows(() => instrumentation.validateRecordFile(inResult), /^requests\[1\]\.result\.checkpoints: /,
    'the field inside result');
  expectThrows(() => instrumentation.validateRecordFile(jFile((file) => { file.recorder.checkpoints = false; })),
    /^requests\[0\]\.diagnostics\.checkpoints: needs recorder\.checkpoints true$/, 'the data without the flag');
  expectThrows(() => instrumentation.validateRecordFile(jFile((file) => {
    file.requests[2].diagnostics.checkpoints.extra = 1;
  })), /^requests\[2\]\.diagnostics\.checkpoints\.extra: /, 'a field the schema does not have');
  expectThrows(() => instrumentation.validateRecordFile(jFile((file) => {
    file.requests[0].diagnostics.checkpoints.best.origin.sourceRank = 1.5;
  })), /^requests\[0\]\.diagnostics\.checkpoints\.best\.origin\.sourceRank: /, 'a source rank that is not whole');
  expectThrows(() => instrumentation.validateRecordFile(jFile((file) => {
    file.requests[0].diagnostics.checkpoints.best = null;
  })), /^requests\[0\]\.diagnostics\.checkpoints\.best: /, 'a count without a best');
  pass('checkpoint diagnostics: a record with diagnostics.checkpoints validates; the field outside diagnostics, ' +
    'without recorder.checkpoints or with another shape is rejected');
}

function mainJ() {
  caseCheckpointDiagnostics();
  process.stdout.write('selftest j ok\n');
}

// ---- part k: the Hell 1 diagnosis (T21, file-only: built-in captures, no solve) ----

// The modules of this part are required by mainK, so that a moved anchor never breaks the other parts.
function kReport(SG, counts, empties) {
  const solverScoring = SG.logicalSolver.SCORING;
  let score = empties * solverScoring.emptyCellBonus;
  Object.keys(counts).forEach((id) => {
    score += SG.techniques.get(id).baseCost * (counts[id] - 1 + solverScoring.firstUseMultiplier);
  });
  return { solved: true, status: 'solved', techniqueCounts: counts, score };
}

function kCapture(SG, report) {
  return { model: SG.classicModel.build(9), givens: new Int32Array(81), report, caps: [], failed: null };
}

function kBudgetCapture(SG) {
  const s = SG.techniques.get('nishioDeep').baseCost * SG.logicalSolver.SCORING.firstUseMultiplier +
    40 * SG.logicalSolver.SCORING.emptyCellBonus;
  return kCapture(SG, { solved: true, status: 'solved', techniqueCounts: { nishioDeep: 1 }, score: s });
}

function kCandidate(request, cls, extra) {
  const line = {
    kind: 'candidate', request, call: 1, failed: null, E: 40, V: 40, P: 1700, W: 1700, unrounded: 2165, score: 2165,
    level: 'nightmare', nishio: 1, nishioDeep: 0, otherWeight: 1700, xMax: null, fits: null, band: 'below',
    floorOutcome: 'not-run:out-of-band', uniquenessPremise: 'assumed', caps: []
  };
  const edits = {
    'unsolved': { band: 'unsolved', level: null },
    'below': {},
    'inside: tier required': { band: 'inside', floorOutcome: 'required' },
    'inside: tier not required': { band: 'inside', floorOutcome: 'not-required' },
    'inside: floor error': { band: 'inside', floorOutcome: 'error:budget.exceeded' },
    'inside: floor not run': { band: 'inside', floorOutcome: 'not-run:analysis-budget' },
    'overshoot': { band: 'overshoot' },
    'call failed': {
      failed: 'budget.exceeded', band: 'call-failed', floorOutcome: 'not-run:call-failed', E: null, V: null, P: null,
      W: null, unrounded: null, score: null, level: null, nishio: null, nishioDeep: null, otherWeight: null
    },
    'analysis error': {
      band: 'analysis-error', floorOutcome: 'not-run:analysis-error', E: null, V: null, P: null, W: null,
      unrounded: null, score: null, level: null, nishio: null, nishioDeep: null, otherWeight: null
    }
  };
  return Object.assign(line, edits[cls], extra);
}

function caseHell1Classes(SG, hell1, summary) {
  const nothing = { analysisMs: 0, floorMs: 1 };
  const captures = [
    kCapture(SG, Object.assign(kReport(SG, { nishio: 1 }, 40), { solved: false, status: 'stuck' })),
    kCapture(SG, kReport(SG, { nishio: 1 }, 40)),
    kCapture(SG, kReport(SG, { nishioDeep: 1 }, 40)),
    kCapture(SG, kReport(SG, { nishioDeep: 3 }, 40)),
    { model: SG.classicModel.build(9), givens: new Int32Array(81), report: null, caps: [], failed: 'budget.exceeded' }
  ];
  const lines = hell1.analyse(captures, Object.assign({ SG }, nothing));
  assert(lines.length === 6 && lines[5].kind === 'block', 'five candidate lines then the block line');
  const got = lines.slice(0, 5).map((l) => l.band + '|' + l.floorOutcome);
  const want = ['unsolved|not-run:out-of-band', 'below|not-run:out-of-band', 'inside|not-run:analysis-budget',
    'overshoot|not-run:out-of-band', 'call-failed|not-run:call-failed'];
  assert(JSON.stringify(got) === JSON.stringify(want), 'bands of the five captures: ' + got.join(', '));
  assert(lines.every((l, i) => i === 5 || (l.request === 1 && l.call === i + 1 && l.uniquenessPremise === 'assumed')),
    'request 1, call order, the uniqueness premise on every line');

  const classes = summary.CLASSES;
  assert(classes.length === 9, 'eight classes and the analysis error');
  const built = classes.map((cls, i) => kCandidate(1, cls, i < 7 ? { nishio: i, otherWeight: 10 * i } : {}));
  assert(built.every((l, i) => summary.classOf(l) === classes[i]), 'every built-in line has its class');
  const counted = summary.summarise(built, () => 'classic9');
  assert(counted.total.candidates === 9 && counted.byCell.classic9.candidates === 9, 'nine candidates, one cell');
  assert(classes.every((cls) => counted.total.classes[cls] === 1 && counted.byCell.classic9.classes[cls] === 1),
    'each class is counted once');
  const dist = counted.distributions;
  assert(dist['inside: tier required'].nishio.n === 1 && dist['inside: tier required'].nishio.min === 2 &&
    dist['inside: tier required'].otherWeight.max === 20, 'a class with one line: n 1, min and max its value');
  assert(dist['call failed'].nishio.n === 0 && dist['call failed'].nishio.min === null &&
    dist['call failed'].otherWeight.median === null, 'a failed call adds no value: n 0 and no min or median');

  const more = [kCandidate(1, 'below', { otherWeight: 5 }), kCandidate(2, 'below', { otherWeight: 9 }),
    kCandidate(2, 'below', { otherWeight: null }), kCandidate(2, 'below', { otherWeight: 6 })];
  const spread = summary.summarise(more, (r) => (r === 1 ? 'classic9' : 'diagonalX'));
  const w = spread.distributions.below.otherWeight;
  assert(w.n === 3 && w.min === 5 && w.median === 6 && w.max === 9, 'null left out of n, min, median and max');
  assert(spread.byCell.classic9.classes.below === 1 && spread.byCell.diagonalX.classes.below === 3 &&
    spread.total.classes.below === 4, 'counts per cell and in total');
  const text = summary.render(counted, { files: [{ name: 'diag-1.jsonl', block: { analysisMs: 1, floorChecks: 0, notRun: 0 } }] });
  assert(text.indexOf('| call failed | 1 / 9 |') >= 0 && text.endsWith('\r\n') && !/[^\r]\n/.test(text),
    'the table shows n / N with CRLF line ends');
  pass('classes: one line per class counted once, per cell and in total; distributions over the non-null ' +
    'values with their n');
}

function caseHell1XBound(SG, hell1) {
  const lines = [2033, 2034].map((other) => hell1.analyse(
    [kCapture(SG, kReport(SG, { nishioDeep: 1, nakedSingle: other }, 40))], { SG, analysisMs: 0, floorMs: 1 })[0]);
  assert(lines[0].V === 40 && lines[0].E === 40, 'E 40 gives V 40');
  assert(lines[0].xMax > 2033 && lines[0].xMax < 2034 && lines[0].xMax === lines[1].xMax,
    'xMax between 2033 and 2034 for V 40: ' + lines[0].xMax);
  assert(lines[0].otherWeight === 2033 && lines[0].fits === true && lines[0].band === 'inside', '2033 fits, inside');
  assert(lines[1].otherWeight === 2034 && lines[1].fits === false && lines[1].band === 'overshoot',
    '2034 does not fit, overshoot');
  const spec = SG.difficulty.spec('hell1', null);
  assert(spec.min === 2400 && spec.max === 3600, 'the band edges are those of the global Hell 1 spec');
  pass('x bound: V = 40 on classic9, xMax between 2,033 and 2,034; otherWeight 2,033 fits and 2,034 does not');
}

function caseHell1Budget(SG, hell1) {
  const lines = hell1.analyse([kBudgetCapture(SG)], { SG, analysisMs: 0, floorMs: 10000 });
  const line = lines[0];
  assert(line.E === 40 && line.score === 3290 && line.band === 'inside', 'E 40, score 3290, inside');
  assert(line.floorOutcome === 'not-run:analysis-budget', 'floorOutcome ' + line.floorOutcome);
  assert(lines[1].kind === 'block' && lines[1].floorChecks === 0 && lines[1].notRun === 1, 'the block counts it');
  pass('budget: an inside capture with an analysis budget of 0 has floorOutcome not-run:analysis-budget');
}

function caseHell1Failed(SG, hell1) {
  const model = SG.classicModel.build(9);
  const failed = { model, givens: new Int32Array(81), report: null, caps: [], failed: 'budget.exceeded' };
  const lines = hell1.analyse([failed], { SG, analysisMs: 0, floorMs: 1 });
  assert(lines.length === 2 && lines[0].kind === 'candidate' && lines[1].kind === 'block', 'one line and the block');
  assert(lines[0].band === 'call-failed' && lines[0].floorOutcome === 'not-run:call-failed' &&
    lines[0].failed === 'budget.exceeded' && lines[0].score === null && lines[0].xMax === null, 'a failed call');
  pass('failed call: band call-failed, floorOutcome not-run:call-failed, nulls, and the block line still written');
}

function caseHell1Hidden(SG, hell1) {
  const support = SG.variants.get('classic9').difficultySupport;
  const before = JSON.stringify(support);
  assert(support.indexOf('hell1') === -1, 'Hell 1 is hidden for classic9');
  const lines = hell1.analyse([kBudgetCapture(SG)], { SG, analysisMs: 0, floorMs: 1 });
  assert(lines.length === 2 && lines[0].band === 'inside', 'analyse completes on a model whose Hell 1 is hidden');
  const after = SG.variants.get('classic9').difficultySupport;
  assert(after === support && JSON.stringify(after) === before, 'the support list is the same array, unchanged');
  pass('hidden level: analyse completes for classic9 with Hell 1 hidden; difficultySupport unchanged');
}

function mainK() {
  const hell1 = require('./lib/hell1-child.cjs');
  const summary = require('./tools/hell1-summary.cjs');
  loader.checkFileList();
  const SG = loader.loadEngine({ source: 'tree' }).SG;
  caseHell1Classes(SG, hell1, summary);
  caseHell1XBound(SG, hell1);
  caseHell1Budget(SG, hell1);
  caseHell1Failed(SG, hell1);
  caseHell1Hidden(SG, hell1);
  process.stdout.write('selftest k ok\n');
}

// ---- part l: the qualification manifest (T22a, file-only: the builder in memory, no engine is loaded) ----

function lCell(variant, level, times) {
  return { variant, level, requests: times.map((ms, index) => ({ index, ms })) };
}

function caseQualificationManifest() {
  const builder = require('./tools/build-qualification-manifest.cjs');
  const record = require('./tools/derive-seeds.cjs').readQualification();
  const identity = { sourceBaseCommit: 'f'.repeat(40) };
  const m = builder.build(record, identity);
  assert(m.schema === 'ig5-manifest-2' && m.kind === 'qualification' && m.approval === null &&
    m.commandCeilingSeconds === 540 && m.identity === identity, 'the header of the manifest');
  assert(m.families.length === 138, 'families: ' + m.families.length);
  const ids = m.families.map((f) => f.id);
  assert(JSON.stringify(ids.slice(0, 135)) === JSON.stringify(record.cells.map((c) => 'Q-' + c.variant + '-' + c.level)),
    'one family per cell, in the order of the record');
  assert(ids.slice(135).join() === 'Q-merge,Q-identity,Q-verify', 'the last three families: ' + ids.slice(135));
  assert(m.totalBoundSeconds === m.families.reduce((a, f) => a + f.aggregateBoundSeconds, 0), 'the total is the sum');
  assert(m.families.slice(0, 135).every((f) => f.locked && f.invocations.length === 1 &&
    f.aggregateBoundSeconds === f.boundSecondsPerInvocation && f.boundSecondsPerInvocation <= 540), 'cell families');

  // ceil(measured * 1.5 + 30): 1,234,567 ms / 4 / 1000 = 308.642 s (three decimals), 493 s; 4,000,000 ms: 1,000 s,
  // 1,530 s, capped at 540 s and listed as over 450 s.
  const odd = builder.cellFamily(lCell('v1', 'l1', [1234567]));
  assert(odd.measuredUnitSeconds === 308.642 && odd.boundSecondsPerInvocation === 493 &&
    odd.aggregateBoundSeconds === 493, 'bound rule, odd cell: ' + odd.measuredUnitSeconds + ' s, ' +
    odd.boundSecondsPerInvocation + ' s');
  const big = lCell('v2', 'l2', [2000000, 2000000]);
  const capped = builder.cellFamily(big);
  assert(capped.measuredUnitSeconds === 1000 && capped.boundSecondsPerInvocation === 540, 'bound rule, capped cell');
  assert(builder.overList({ cells: [lCell('v1', 'l1', [1234567]), big] }).length === 2 &&
    builder.overList({ cells: [lCell('v1', 'l1', [1234567])] }).length === 1, 'over 450: 493 s and 1,530 s listed');
  assert(builder.overList({ cells: [lCell('v3', 'l3', [1000000])] }).length === 0, '250 s: 405 s, not over 450');
  assert(JSON.stringify(odd.invocations[0]) === JSON.stringify({
    label: 'IG5-T22b-v1-l1',
    argv: ['tests/qualify.js', '--variant=v1', '--level=l1', '--jobs=4', '--quiet',
      '--json=tests/artifacts/improve-generating-v5/evidence/T22b/cells/v1-l1.json'],
    allowExit1: false, out: 'generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/v1-l1.json',
    exitCodes: [0]
  }), 'the invocation of a cell');

  // The source identity: the first 16 hex digits of the SHA-256 over the bytes of the files, in order.
  const files = ['../core/js/engine/ns.js', 'js/engine/rng.js'];
  const bytes = files.map((rel) => fs.readFileSync(path.join(loader.REPO, 'generator', rel)));
  const want = crypto.createHash('sha256').update(Buffer.concat(bytes)).digest('hex').slice(0, 16);
  assert(builder.sourcesHashOf(files) === want, 'engine.sources of two files');
  assert(builder.sourcesHashOf(files.slice().reverse()) !== want, 'the order of the files counts');
  const kept = builder.filterSources(['js/ui/a.js', 'js/worker/b.js', 'js/engine/c.js', 'js/uix/d.js', 'js/gone.js'],
    (rel) => rel !== 'js/gone.js');
  assert(kept.join() === 'js/engine/c.js,js/uix/d.js', 'UI, worker and missing files are left out: ' + kept);
  assert(JSON.stringify(builder.sourceFileList().slice(0, 40)) === JSON.stringify(loader.ENGINE_FILES.slice(0, 40)),
    'the first 40 entries of the qualifier list are the loader\'s engine files');
  pass('qualification manifest: 138 families, the bound rule (rounding, ceiling, cap, over 450 s) on two built-in ' +
    'cells, the source identity of two files');
}

function mainL() {
  caseQualificationManifest();
  process.stdout.write('selftest l ok\n');
}

function mainA() {
  caseFileList();
  caseProbeTable();
  caseMovedCheck();
  casePatches();
  caseObserver();
  caseSchema();
  caseRebased();
  caseRecorder();
  caseRequest();
  caseSourcesAgree();
  caseEngine();
  process.stdout.write('selftest a ok\n');
}

function main(argv) {
  const part = argv.map((a) => /^--part=(.*)$/.exec(a)).filter(Boolean).map((m) => m[1]);
  if (part.length !== 1 || ['a', 'b', 'c', 'd', 'e', 'g', 'h', 'i', 'j', 'k', 'l'].indexOf(part[0]) === -1 ||
      argv.length !== 1) {
    throw new Error('usage: node selftest.cjs --part=a|b|c|d|e|g|h|i|j|k|l');
  }
  if (part[0] === 'a') mainA();
  else if (part[0] === 'b') mainB();
  else if (part[0] === 'c') mainC();
  else if (part[0] === 'e') mainE();
  else if (part[0] === 'g') mainG();
  else if (part[0] === 'h') mainH();
  else if (part[0] === 'i') mainI();
  else if (part[0] === 'j') mainJ();
  else if (part[0] === 'k') mainK();
  else if (part[0] === 'l') mainL();
  else mainD();
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    const part = /^--part=([abcdeghijkl])$/.exec(process.argv[2] || '');
    process.stderr.write('selftest ' + (part === null ? '' : part[1] + ' ') + 'FAILED: ' +
      (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { main };
