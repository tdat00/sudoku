'use strict';

/*
 * One fresh-process request of the plain timing mode (plan 4.2, 4.3): loads the engine of one source with no
 * probe and no instrumentation, runs one request as `runRequest` does and prints one JSON line with the
 * identity, the outcome and the measurements. Started by plain.cjs; never takes the lock itself.
 *
 *   node plain-child.cjs --source=tree|<commit> --request=<variant/level>:<seed>
 *        [--generator-version=<n>] [--patch=<module>]
 *
 * `--patch` names a CommonJS module whose exports are passed as `patches` to `loadEngine`.
 */

const path = require('path');
const crypto = require('crypto');
const loader = require('./load.cjs');

const GUARD_MS = 120000;
const USAGE = 'usage: node plain-child.cjs --source=tree|<commit> --request=<variant/level>:<seed> ' +
  '[--generator-version=<n>] [--patch=<module>]';

function parseArgs(argv) {
  const known = ['source', 'request', 'generator-version', 'patch'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.source === undefined) throw new Error('--source is required\n' + USAGE);
  const request = /^([A-Za-z0-9]+)\/([A-Za-z0-9]+):(\d+)$/.exec(opts.request || '');
  if (request === null) throw new Error('--request must be <variant/level>:<seed>\n' + USAGE);
  const out = {
    source: opts.source,
    request: { variant: request[1], level: request[2], seed: Number(request[3]) },
    options: {},
    patch: opts.patch
  };
  if (opts['generator-version'] !== undefined) {
    if (!/^[1-9]\d*$/.test(opts['generator-version'])) throw new Error('--generator-version must be a whole number');
    out.options = { generatorVersion: Number(opts['generator-version']) };
  }
  return out;
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

function main(argv) {
  const opts = parseArgs(argv);
  loader.checkFileList();
  const patches = opts.patch === undefined ? null : require(path.resolve(opts.patch));
  const loaded = loader.loadEngine({ source: opts.source, patches });
  const SG = loaded.SG;
  const request = opts.request;
  if (opts.options.generatorVersion !== undefined) {
    const supported = SG.pipeline.SUPPORTED_GENERATOR_VERSIONS;
    if (!Array.isArray(supported) || supported.indexOf(opts.options.generatorVersion) === -1) {
      throw new Error('generator version ' + opts.options.generatorVersion + ' is not supported by the loaded source');
    }
  }
  const config = { variantId: request.variant, difficulty: request.level, seed: request.seed, trace: 'off' };
  if (opts.options.generatorVersion !== undefined) config.generatorVersion = opts.options.generatorVersion;
  const budget = SG.budget.create({ ms: GUARD_MS });

  let readyMs = null;
  let cpuMs = null;
  let puzzle = null;
  let failure = null;
  const cpuBefore = process.cpuUsage();
  try {
    const done = SG.fixtures.toolRecords.withRequestedLevel(request.variant, request.level, function () {
      const started = performance.now();
      try {
        return SG.pipeline.run(config, null, budget);
      } finally {
        readyMs = performance.now() - started;
      }
    });
    puzzle = done.value;
  } catch (err) {
    failure = errorOf(err);
  }
  const cpu = process.cpuUsage(cpuBefore);
  cpuMs = (cpu.user + cpu.system) / 1000;
  const coldMs = performance.now();

  let puzzleSha = null;
  let exact = null;
  if (failure === null) {
    const text = SG.fixtures.perfTools.serialize(puzzle);
    puzzleSha = crypto.createHash('sha256').update(text).digest('hex');
    exact = puzzle.exact === true;
  }
  const line = {
    request,
    options: opts.options,
    source: loaded.identity.combined,
    commit: loaded.identity.commit,
    patchSha: loaded.identity.patchSha,
    outcome: failure === null ? 'ok' : 'error',
    readyMs,
    coldMs,
    cpuMs,
    puzzleSha,
    exact,
    error: failure
  };
  process.stdout.write(JSON.stringify(line) + '\n');
}

try {
  main(process.argv.slice(2));
} catch (err) {
  process.stderr.write('plain-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
}
