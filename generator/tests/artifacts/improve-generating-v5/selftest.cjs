'use strict';

/*
 * Self-test of the improve-generating harness.
 *   node selftest.cjs --part=a   loader, probes, instrumentation, recorder schema (T02a)
 *   node selftest.cjs --part=b   comparator, difference descriptor, windows, pinned check (T02b)
 *   node selftest.cjs --part=c   timing statistics, plain arguments, census comparison (T02c)
 * It generates no puzzle and runs no request on the real engine. Prints one `ok: <case>` line per case and
 * `selftest <part> ok` when every case has its verdict; the first failing case stops it with exit 1.
 */

const vm = require('vm');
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
    [path.join(__dirname, 'lib', 'census-child.cjs'), '--source=tree', '--variant=jigsaw9', '--tail=luby'],
    { cwd: loader.REPO, encoding: 'utf8' });
  assert(refused.status === 1 && /reserved for T17a/.test(refused.stderr), 'the tail option is refused before T17a');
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
  if (part.length !== 1 || ['a', 'b', 'c'].indexOf(part[0]) === -1 || argv.length !== 1) {
    throw new Error('usage: node selftest.cjs --part=a|b|c');
  }
  if (part[0] === 'a') mainA();
  else if (part[0] === 'b') mainB();
  else mainC();
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    const part = /^--part=([abc])$/.exec(process.argv[2] || '');
    process.stderr.write('selftest ' + (part === null ? '' : part[1] + ' ') + 'FAILED: ' +
      (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { main };
