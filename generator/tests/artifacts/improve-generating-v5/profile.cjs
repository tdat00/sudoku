'use strict';

/*
 * Admission profile (plan 4.3, T14b): runs the requests `from` to `to` (1-based, in manifests/profile.json) in
 * one child process (lib/profile-child.cjs) and writes the child's lines, CRLF, to `--out` as they come. It takes
 * real time: run it only through the lock helper and its approved manifest family. Nothing is retried.
 *
 *   node profile.cjs --block=<from>-<to> --out=<file.jsonl>
 *
 * Exit 0 when the child ended normally and printed one line for every request of the block (a request that ended
 * in an error is a line like any other), 2 otherwise.
 */

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const PROFILE = path.join(__dirname, 'manifests', 'profile.json');
const CHILD = path.join(__dirname, 'lib', 'profile-child.cjs');
const USAGE = 'usage: node profile.cjs --block=<from>-<to> --out=<file.jsonl>';

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z]+)=(.+)$/.exec(arg);
    if (m === null || ['block', 'out'].indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  for (const name of ['block', 'out']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  const block = /^([1-9]\d*)-([1-9]\d*)$/.exec(opts.block);
  if (block === null) throw new Error('--block must be <from>-<to>\n' + USAGE);
  return { from: Number(block[1]), to: Number(block[2]), file: opts.out };
}

function readProfile() {
  const list = JSON.parse(fs.readFileSync(PROFILE, 'utf8').replace(/^\uFEFF/, ''));
  if (list.schema !== 'ig5-profile-1' || !Array.isArray(list.requests)) throw new Error('profile.json: bad schema');
  return list.requests;
}

// The requests of the block, refused unless it lies inside the list.
function planBlock(opts, requests) {
  if (opts.to < opts.from) throw new Error('--block: the first request is after the last');
  if (opts.to > requests.length) throw new Error('--block: the list has ' + requests.length + ' requests');
  return requests.slice(opts.from - 1, opts.to);
}

function run(opts, requests) {
  const planned = planBlock(opts, requests);
  const out = path.resolve(opts.file);
  if (fs.existsSync(out)) throw new Error('--out exists already: ' + opts.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });

  return new Promise((resolve) => {
    const child = childProcess.spawn(process.execPath,
      [CHILD, '--keys=' + planned.map((r) => r.key).join(',')], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    let pending = '';
    let written = 0;
    let stderr = '';
    const take = (line) => {
      if (line === '') return;
      fs.appendFileSync(out, Buffer.from(line + '\r\n', 'utf8'));
      written++;
      let note = '';
      try {
        const parsed = JSON.parse(line);
        note = ' ' + parsed.outcome + ' wall ' + (parsed.wallMs / 1000).toFixed(1) + ' s';
      } catch (err) {
        note = ' (not JSON)';
      }
      process.stdout.write('request ' + (opts.from + written - 1) + ' ' + planned[written - 1].key + note + '\n');
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      pending += chunk;
      let at = pending.indexOf('\n');
      while (at !== -1) {
        take(pending.slice(0, at).replace(/\r$/, ''));
        pending = pending.slice(at + 1);
        at = pending.indexOf('\n');
      }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('close', (code, signal) => {
      take(pending.replace(/\r$/, ''));
      const complete = code === 0 && written === planned.length;
      if (!complete) {
        process.stderr.write('profile child ended with ' + (signal !== null ? 'signal ' + signal : 'exit ' + code) +
          ' after ' + written + ' of ' + planned.length + ' lines: ' + stderr.trim().slice(0, 500) + '\n');
      }
      process.stdout.write('wrote ' + written + ' lines in ' + opts.file + '\n');
      resolve(complete ? 0 : 2);
    });
  });
}

if (require.main === module) {
  Promise.resolve().then(() => run(parseArgs(process.argv.slice(2)), readProfile())).then((code) => {
    process.exitCode = code;
  }, (err) => {
    process.stderr.write('profile failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  });
}

module.exports = { parseArgs, planBlock };
