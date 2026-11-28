'use strict';

/*
 * Hell 1 diagnosis, one block (T21, plan 4.8): runs lib/hell1-child.cjs for a range of the 15 Hell 1 slots and
 * writes its lines to a file. It takes real time (three requests of up to 120 s and an analysis of up to 140 s):
 * run it only through the lock helper and the approved manifest family DIAG-T21. It loads no engine itself.
 *
 *   node hell1-diag.cjs --slots=<from>-<to> --out=<file.jsonl> [--analysis-ms=<n>] [--floor-ms=<n>]
 *
 * The slots are 1-based over the 15 Hell 1 slots of manifests/diagnostic-seeds.json in file order (classic9,
 * diagonalX, samurai, slots 1 to 5 each); defaults 140000 ms of analysis per block and 10000 ms per floor check.
 * The lines are written (CRLF) as the child prints them; exit 0 when the file is complete (it ends with the
 * `block` line), 1 otherwise, 2 for an invalid argument (nothing started).
 */

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');
const child = require('./lib/hell1-child.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const CHILD = path.join(__dirname, 'lib', 'hell1-child.cjs');
const USAGE = 'usage: node hell1-diag.cjs --slots=<from>-<to> --out=<file.jsonl> [--analysis-ms=<n>] [--floor-ms=<n>]';

function parseArgs(argv) {
  const known = ['slots', 'out', 'analysis-ms', 'floor-ms'];
  const seen = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(seen, m[1])) throw new Error('repeated argument: --' + m[1]);
    seen[m[1]] = m[2];
  }
  if (seen.out === undefined) throw new Error('--out is required\n' + USAGE);
  try {
    child.parseArgs(argv); // the child's own validation of --slots, --analysis-ms and --floor-ms
  } catch (err) {
    throw new Error(err.message.split('\n')[0] + '\n' + USAGE);
  }
  return { out: path.resolve(seen.out), childArgs: argv.slice() };
}

// Runs the child; resolves with { code, lines, sawBlock, stderr }. Every complete line is appended to `out` at once.
function runChild(opts) {
  return new Promise((resolve, reject) => {
    const proc = childProcess.spawn(process.execPath, [CHILD].concat(opts.childArgs), {
      cwd: REPO, stdio: ['ignore', 'pipe', 'pipe']
    });
    const errors = [];
    let pending = '';
    let fd = null;
    let lines = 0;
    let last = null;
    function take(text) {
      const line = text.replace(/\r$/, '');
      if (line.trim() === '') return;
      last = JSON.parse(line);
      if (fd === null) {
        fs.mkdirSync(path.dirname(opts.out), { recursive: true });
        fd = fs.openSync(opts.out, 'w');
      }
      fs.writeSync(fd, line + '\r\n');
      lines++;
    }
    proc.stdout.on('data', (chunk) => {
      pending += chunk.toString('utf8');
      const parts = pending.split('\n');
      pending = parts.pop();
      try {
        parts.forEach(take);
      } catch (err) {
        proc.kill();
        reject(err);
      }
    });
    proc.stderr.on('data', (chunk) => errors.push(chunk));
    proc.on('error', reject);
    proc.on('close', (code, signal) => {
      try {
        take(pending);
      } catch (err) {
        reject(err);
        return;
      }
      if (fd !== null) fs.closeSync(fd);
      resolve({
        code: signal !== null ? 'signal ' + signal : code,
        lines,
        sawBlock: last !== null && last.kind === 'block',
        stderr: Buffer.concat(errors).toString('utf8').trim()
      });
    });
  });
}

async function main(argv) {
  const opts = parseArgs(argv);
  const result = await runChild(opts);
  if (result.code === 0 && result.sawBlock) {
    process.stdout.write('hell1-diag: ' + result.lines + ' lines written, complete\n');
    return 0;
  }
  process.stderr.write('hell1-diag: incomplete (child ended with ' + result.code + ', ' + result.lines +
    ' lines' + (result.sawBlock ? '' : ', no block line') + ')' + (result.stderr === '' ? '' : ': ' + result.stderr) +
    '\n');
  return 1;
}

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (err) => {
    process.stderr.write('hell1-diag failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  });
}

module.exports = { parseArgs };
