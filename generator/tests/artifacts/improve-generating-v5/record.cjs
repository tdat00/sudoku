'use strict';

/*
 * Recorder of the improve-generating harness (plan 4.2): runs one shard of the correctness corpus on the engine of
 * one source and writes one schema-validated record file (ig5-record-2).
 *
 *   node record.cjs --mode=e0|e1 --source=tree|<commit> --shard=<k>/<n> --out=<file>
 *        [--instrument=full|native] [--generator-version=<n>] [--corpus=<path>]
 *
 * --window-from, --soundness and --checkpoints are reserved for later tasks.
 */

const fs = require('fs');
const path = require('path');
const loader = require('./lib/load.cjs');
const instrumentation = require('./lib/instrument.cjs');

const DEFAULT_CORPUS = 'generator/tests/artifacts/improve-generating-v5/manifests/corpus.json';
const RESERVED = { 'window-from': 'T02b', soundness: 'T16', checkpoints: 'T19a' };

function usage(problem) {
  throw new Error(problem + '\nusage: node record.cjs --mode=e0|e1 --source=tree|<commit> --shard=<k>/<n> ' +
    '--out=<file> [--instrument=full|native] [--generator-version=<n>] [--corpus=<path>]');
}

function parseArgs(argv) {
  const opts = { instrument: 'full', corpus: DEFAULT_CORPUS };
  const known = ['mode', 'source', 'instrument', 'generator-version', 'shard', 'corpus', 'out'];
  for (const arg of argv) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
    if (m === null) usage('unknown argument: ' + arg);
    if (Object.prototype.hasOwnProperty.call(RESERVED, m[1])) {
      throw new Error('--' + m[1] + ' is reserved for ' + RESERVED[m[1]]);
    }
    if (known.indexOf(m[1]) === -1) usage('unknown argument: ' + arg);
    if (m[2] === undefined || m[2] === '') usage('missing value for --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.mode !== 'e0' && opts.mode !== 'e1') usage('--mode must be e0 or e1');
  if (opts.source === undefined) usage('--source is required');
  if (opts.instrument !== 'full' && opts.instrument !== 'native') usage('--instrument must be full or native');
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

function main(argv) {
  const opts = parseArgs(argv);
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
  instrumentation.instrument(SG, opts.instrument);

  const recorded = [];
  let errors = 0;
  for (const request of requests) {
    const options = opts.generatorVersion === undefined ? {} : { generatorVersion: opts.generatorVersion };
    const record = instrumentation.runRequest(SG, {
      variant: request.variant, level: request.level, seed: request.seed, options
    });
    if (record.outcome !== 'ok') errors++;
    recorded.push(record);
    process.stdout.write(request.key + ' ' + record.outcome + ' ' + Math.round(record.diagnostics.wallMs) + ' ms\n');
  }

  const file = {
    schema: instrumentation.SCHEMA,
    comparisonMode: opts.mode,
    instrument: opts.instrument,
    recorder: {
      generatorVersion: opts.generatorVersion === undefined ? null : opts.generatorVersion,
      soundness: false,
      checkpoints: false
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
  process.stdout.write('recorded ' + recorded.length + ' requests (' + errors + ' errors) in ' + opts.out + '\n');
}

try {
  main(process.argv.slice(2));
} catch (err) {
  process.stderr.write('record failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
}
