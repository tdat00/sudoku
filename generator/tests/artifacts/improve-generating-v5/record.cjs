'use strict';

/*
 * Recorder of the improve-generating harness (plan 4.2): runs one shard of the correctness corpus on the engine of
 * one source and writes one schema-validated record file (ig5-record-2).
 *
 *   node record.cjs --mode=e0|e1 --source=tree|<commit> --shard=<k>/<n> --out=<file>
 *        [--instrument=full|native] [--generator-version=<n>] [--corpus=<path>]
 *   node record.cjs --window-from=<descriptor.json> --arm=a|b --out=<file>
 *
 * The second form runs the one request of a difference descriptor on the source of one arm and writes the
 * calls of the descriptor's finder window (ig5-window-1). --soundness (full instrument only) re-solves every
 * solve that a B1 stop ended and counts it per request in diagnostics.soundness (T16). --checkpoints runs every
 * request with a checkpoint listener (T19a), which counts the checkpoints and keeps the best in
 * diagnostics.checkpoints; the record is otherwise the same.
 */

const fs = require('fs');
const path = require('path');
const loader = require('./lib/load.cjs');
const instrumentation = require('./lib/instrument.cjs');
const comparison = require('./lib/compare.cjs');

const DEFAULT_CORPUS = 'generator/tests/artifacts/improve-generating-v5/manifests/corpus.json';
const WINDOW_ONLY = ['window-from', 'arm'];
const FLAGS = ['soundness', 'checkpoints'];

function usage(problem) {
  throw new Error(problem + '\nusage: node record.cjs --mode=e0|e1 --source=tree|<commit> --shard=<k>/<n> ' +
    '--out=<file> [--instrument=full|native] [--generator-version=<n>] [--soundness] [--checkpoints] ' +
    '[--corpus=<path>]\n' +
    '       node record.cjs --window-from=<descriptor.json> --arm=a|b --out=<file>');
}

function parseArgs(argv) {
  const opts = { instrument: 'full', corpus: DEFAULT_CORPUS, soundness: false, checkpoints: false };
  const known = ['mode', 'source', 'instrument', 'generator-version', 'shard', 'corpus', 'out'].concat(WINDOW_ONLY);
  const given = [];
  for (const arg of argv) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
    if (m === null) usage('unknown argument: ' + arg);
    if (FLAGS.indexOf(m[1]) !== -1) {
      if (m[2] !== undefined) usage('--' + m[1] + ' takes no value');
      given.push(m[1]);
      opts[m[1]] = true;
      continue;
    }
    if (known.indexOf(m[1]) === -1) usage('unknown argument: ' + arg);
    if (m[2] === undefined || m[2] === '') usage('missing value for --' + m[1]);
    given.push(m[1]);
    opts[m[1]] = m[2];
  }
  if (opts['window-from'] !== undefined) {
    const others = given.filter((name) => name !== 'window-from' && name !== 'arm' && name !== 'out');
    if (others.length > 0) usage('--window-from takes only --arm and --out, not --' + others[0]);
    if (opts.arm !== 'a' && opts.arm !== 'b') usage('--arm must be a or b');
    if (opts.out === undefined) usage('--out is required');
    return { window: true, descriptor: opts['window-from'], arm: opts.arm, out: opts.out };
  }
  if (opts.arm !== undefined) usage('--arm is only accepted with --window-from');
  if (opts.mode !== 'e0' && opts.mode !== 'e1') usage('--mode must be e0 or e1');
  if (opts.source === undefined) usage('--source is required');
  if (opts.instrument !== 'full' && opts.instrument !== 'native') usage('--instrument must be full or native');
  if (opts.soundness && opts.instrument !== 'full') usage('--soundness needs --instrument=full');
  if (opts.out === undefined) usage('--out is required');
  const shard = /^([1-9]\d*)\/([1-9]\d*)$/.exec(opts.shard || '');
  if (shard === null) usage('--shard must be <k>/<n>');
  opts.shardIndex = Number(shard[1]);
  opts.shardCount = Number(shard[2]);
  if (opts['generator-version'] !== undefined) {
    if (!/^[1-9]\d*$/.test(opts['generator-version'])) usage('--generator-version must be a whole number');
    opts.generatorVersion = Number(opts['generator-version']);
  }
  return opts;
}

function toRepoPath(file) {
  return path.relative(loader.REPO, path.resolve(file)).split(path.sep).join('/');
}

// The window mode: the one request of an eligible difference descriptor, on the source of one arm.
function runWindow(opts) {
  const descriptorFile = path.resolve(opts.descriptor);
  const descriptorBytes = fs.readFileSync(descriptorFile);
  let descriptor;
  try {
    descriptor = JSON.parse(descriptorBytes.toString('utf8'));
  } catch (err) {
    throw new Error('the descriptor is not JSON: ' + err.message);
  }
  comparison.validateDifferenceFile(descriptor);
  const manifest = path.resolve(loader.REPO, descriptor.population.manifest);
  if (path.relative(loader.REPO, manifest).split(path.sep)[0] === '..') {
    throw new Error('population.manifest is outside the repository');
  }
  const corpusText = fs.readFileSync(manifest, 'utf8');
  const plan = comparison.windowPlan(descriptor, corpusText, opts.arm);
  if (plan.identity.patchSha !== null) throw new Error('window source changed: the arm was recorded with patches');
  loader.checkFileList();

  const treeSums = new Map();
  if (plan.identity.commit === 'tree') {
    for (const f of plan.identity.files) {
      try {
        treeSums.set(f.path, loader.sha256(loader.readSource('tree', f.path)));
      } catch (err) {
        // a file that is gone has no digest and so differs from the recorded one
      }
    }
  }
  const loaded = loader.loadEngine({ source: comparison.windowSource(plan.identity, treeSums), probes: true });
  if (loaded.identity.combined !== plan.identity.combined) {
    throw new Error('window source changed: the loaded files differ from the recorded identity');
  }
  const SG = loaded.SG;
  if (plan.options.generatorVersion !== undefined) {
    const supported = SG.pipeline.SUPPORTED_GENERATOR_VERSIONS;
    if (!Array.isArray(supported) || supported.indexOf(plan.options.generatorVersion) === -1) {
      throw new Error('generator version ' + plan.options.generatorVersion + ' is not supported by the loaded source');
    }
  }
  instrumentation.instrument(SG, 'full');
  const capture = comparison.attachWindowCapture(SG, plan.finder, plan.first, plan.count);
  const record = instrumentation.runRequest(SG, {
    variant: plan.request.variant, level: plan.request.level, seed: plan.request.seed, options: plan.options,
    checkpoints: plan.recorder.checkpoints === true
  });

  const file = {
    schema: comparison.WINDOW_SCHEMA,
    descriptor: { file: path.basename(descriptorFile), sha256: loader.sha256(descriptorBytes) },
    arm: opts.arm,
    request: plan.request,
    options: plan.options,
    finder: plan.finder,
    first: plan.first,
    count: plan.count,
    reproduced: comparison.reproducedOf(plan, record),
    calls: capture.calls.sort((x, y) => x.call - y.call)
  };
  comparison.validateWindowFile(file);
  const out = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(JSON.stringify(file, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8'));
  process.stdout.write('window of ' + plan.finder + ' calls ' + plan.first + ' to ' + (plan.first + plan.count - 1) +
    ': ' + file.calls.length + ' calls, the request ended ' + record.outcome + ', reproduced ' + file.reproduced +
    ', in ' + opts.out + '\n');
}

function main(argv) {
  const opts = parseArgs(argv);
  if (opts.window) {
    runWindow(opts);
    return;
  }
  loader.checkFileList();

  const corpusFile = path.resolve(opts.corpus);
  const corpusText = fs.readFileSync(corpusFile, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const corpus = JSON.parse(corpusText);
  if (opts.shardCount !== corpus.shards) {
    throw new Error('--shard has ' + opts.shardCount + ' shards, the corpus has ' + corpus.shards);
  }
  const requests = corpus.requests.filter((r) => r.shard === opts.shardIndex);

  const loaded = loader.loadEngine({ source: opts.source, probes: opts.instrument === 'full' });
  const SG = loaded.SG;
  if (opts.generatorVersion !== undefined) {
    const supported = SG.pipeline.SUPPORTED_GENERATOR_VERSIONS;
    if (!Array.isArray(supported) || supported.indexOf(opts.generatorVersion) === -1) {
      throw new Error('generator version ' + opts.generatorVersion + ' is not supported by the loaded source');
    }
  }
  instrumentation.instrument(SG, opts.instrument, { soundness: opts.soundness });

  const recorded = [];
  let errors = 0;
  const totals = { stops: 0, inBand: 0, unfinished: 0, verifyMs: 0 };
  for (const request of requests) {
    const options = opts.generatorVersion === undefined ? {} : { generatorVersion: opts.generatorVersion };
    const record = instrumentation.runRequest(SG, {
      variant: request.variant, level: request.level, seed: request.seed, options, checkpoints: opts.checkpoints
    });
    if (record.outcome !== 'ok') errors++;
    recorded.push(record);
    const sound = record.diagnostics.soundness;
    if (sound !== undefined) for (const name of Object.keys(totals)) totals[name] += sound[name];
    process.stdout.write(request.key + ' ' + record.outcome + ' ' + Math.round(record.diagnostics.wallMs) + ' ms' +
      (sound === undefined ? '' : ' stops=' + sound.stops + ' inBand=' + sound.inBand + ' unfinished=' +
        sound.unfinished + ' verify=' + Math.round(sound.verifyMs) + ' ms') + '\n');
  }

  const file = {
    schema: instrumentation.SCHEMA,
    comparisonMode: opts.mode,
    instrument: opts.instrument,
    recorder: {
      generatorVersion: opts.generatorVersion === undefined ? null : opts.generatorVersion,
      soundness: opts.soundness,
      checkpoints: opts.checkpoints
    },
    identity: loaded.identity,
    population: {
      manifest: toRepoPath(corpusFile),
      sha256: loader.sha256(corpusText),
      shard: opts.shardIndex + '/' + opts.shardCount
    },
    requests: recorded
  };
  instrumentation.validateRecordFile(file);

  const out = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(JSON.stringify(file, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8'));
  process.stdout.write('recorded ' + recorded.length + ' requests (' + errors + ' errors) in ' + opts.out +
    (opts.soundness ? '; soundness stops=' + totals.stops + ' inBand=' + totals.inBand + ' unfinished=' +
      totals.unfinished + ' verify=' + Math.round(totals.verifyMs) + ' ms' : '') + '\n');
}

try {
  main(process.argv.slice(2));
} catch (err) {
  process.stderr.write('record failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
}
