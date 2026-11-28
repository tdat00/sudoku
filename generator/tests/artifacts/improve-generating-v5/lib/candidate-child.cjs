'use strict';

/*
 * Applies a candidate patch module to a source and prints the identity (T13a): the check that a candidate still
 * applies, with every search exactly once, at a given commit. It runs no request and generates nothing.
 *
 *   node candidate-child.cjs --source=<commit> --patch=<module>
 *
 * Prints the identity of `loadEngine` as one JSON line (exit 0), or the error on stderr (exit 1).
 */

const path = require('path');
const loader = require('./load.cjs');

const USAGE = 'usage: node candidate-child.cjs --source=<commit> --patch=<module>';

function parseArgs(argv) {
  const known = ['source', 'patch'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  for (const name of known) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  return opts;
}

function main(argv) {
  const opts = parseArgs(argv);
  loader.checkFileList();
  const loaded = loader.loadEngine({ source: opts.source, patches: require(path.resolve(opts.patch)) });
  process.stdout.write(JSON.stringify(loaded.identity) + '\n');
}

try {
  main(process.argv.slice(2));
} catch (err) {
  process.stderr.write('candidate-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
}
