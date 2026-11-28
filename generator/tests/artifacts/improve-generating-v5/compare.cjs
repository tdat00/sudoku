'use strict';

/*
 * Comparator of the improve-generating harness (plan 4.2, TD-8): reads every *.json record file of two
 * directories and compares them against the population of the correctness corpus. File-only: it generates
 * nothing and never takes the lock.
 *
 *   node compare.cjs --mode=e0|e1|noop --a=<dir> --b=<dir> --population=<corpus.json>
 *        [--version-a=<n> --version-b=<n>] [--difference=<file.json>]
 *
 * e0: every field equal. e1: puzzle, rating, exact, attempts, target and warnings equal, refusal reasons
 * techniques to tooHard allowed in the dig log, checks of B at most those of A (--version-a and --version-b
 * required). noop: native A against full B on the native fields. Exit 0 only when every key is equal.
 * --difference writes the descriptor of the first differing finder chunk (e0 and e1 only).
 */

const fs = require('fs');
const path = require('path');
const lib = require('./lib/compare.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const USAGE = 'usage: node compare.cjs --mode=e0|e1|noop --a=<dir> --b=<dir> --population=<corpus.json> ' +
  '[--version-a=<n> --version-b=<n>] [--difference=<file.json>]';

function parseArgs(argv) {
  const known = ['mode', 'a', 'b', 'population', 'version-a', 'version-b', 'difference'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (['e0', 'e1', 'noop'].indexOf(opts.mode) === -1) throw new Error('--mode must be e0, e1 or noop\n' + USAGE);
  for (const name of ['a', 'b', 'population']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  if (opts.difference !== undefined && opts.mode === 'noop') {
    throw new Error('--difference is not accepted with --mode=noop');
  }
  const version = (name) => {
    if (opts[name] === undefined) return undefined;
    if (!/^[1-9]\d*$/.test(opts[name])) throw new Error('--' + name + ' must be a whole number');
    return Number(opts[name]);
  };
  const versionA = version('version-a');
  const versionB = version('version-b');
  if (opts.mode === 'e1') {
    if (versionA === undefined || versionB === undefined) {
      throw new Error('--version-a and --version-b are required with --mode=e1');
    }
  } else if (versionA !== undefined || versionB !== undefined) {
    throw new Error('--version-a and --version-b are only accepted with --mode=e1');
  }
  return {
    mode: opts.mode, a: opts.a, b: opts.b, population: opts.population, difference: opts.difference,
    versionA, versionB
  };
}

function readDirectory(dir) {
  const full = path.resolve(dir);
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new Error('not a directory: ' + dir);
  return fs.readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.json$/i.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((name) => ({ name, text: fs.readFileSync(path.join(full, name), 'utf8') }));
}

function main(argv) {
  const opts = parseArgs(argv);
  const corpusFile = path.resolve(opts.population);
  const result = lib.compare({
    mode: opts.mode,
    a: readDirectory(opts.a),
    b: readDirectory(opts.b),
    corpusText: fs.readFileSync(corpusFile, 'utf8'),
    populationManifest: path.relative(REPO, corpusFile).split(path.sep).join('/'),
    versionA: opts.versionA,
    versionB: opts.versionB,
    difference: opts.difference !== undefined
  });
  process.stdout.write(result.lines.join('\n') + '\n');
  if (opts.difference !== undefined && result.descriptor !== null) {
    const out = path.resolve(opts.difference);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(lib.renderDifference(result.descriptor), 'utf8'));
  }
  return result.exitCode;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('compare failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, main };
