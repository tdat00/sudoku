'use strict';

/*
 * Self-test of the improve-generating harness, part a (loader, probes, instrumentation, recorder schema).
 *   node selftest.cjs --part=a
 * It generates no puzzle. Prints one `ok: <case>` line per case and `selftest a ok` when every case has its
 * verdict; the first failing case stops it with exit 1.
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

function main(argv) {
  const part = argv.map((a) => /^--part=(.*)$/.exec(a)).filter(Boolean).map((m) => m[1]);
  if (part.length !== 1 || part[0] !== 'a' || argv.length !== 1) {
    throw new Error('usage: node selftest.cjs --part=a');
  }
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

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('selftest a FAILED: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { main };
