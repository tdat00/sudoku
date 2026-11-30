#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pre-check of ruling T06-SP2 (classic9-normal-hit-rate T06). Read-only on the repository: writes, for each
 * named repository path, the bytes of its checkout at a commit (`git show <commit>:<path>`, the stored blob with its
 * LF line ends turned into CRLF, as the checkout of this machine writes them: core.autocrlf true, `i/lf w/crlf`)
 * under <out>/<path>, and prints the SHA-256 of each.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/sp2/export-head.cjs --out=<new dir>
 *        [--commit=<commit>] <path> ...
 *
 * The default commit is HEAD. Exit 0, or 1 on any problem (nothing is written then).
 */
const cp = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

function main(argv) {
  let out = null;
  let commit = 'HEAD';
  const rels = [];
  argv.forEach((a) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(a))) out = path.resolve(REPO, m[1]);
    else if ((m = /^--commit=(.+)$/.exec(a))) commit = m[1];
    else if (/^--/.test(a)) throw new Error('unknown argument ' + a);
    else rels.push(a.replace(/\\/g, '/'));
  });
  if (!out || rels.length === 0) throw new Error('usage: export-head.cjs --out=<new dir> [--commit=<c>] <path> ...');
  if (fs.existsSync(out)) throw new Error(out + ' exists already');
  const files = rels.map((rel) => {
    const blob = cp.execFileSync('git', ['-c', 'core.quotepath=off', 'show', commit + ':' + rel],
      { cwd: REPO, maxBuffer: 64 * 1024 * 1024 });
    const text = blob.toString('utf8');
    if (text.indexOf('\r') !== -1) throw new Error(rel + ': the blob holds a CR');
    return { rel: rel, bytes: Buffer.from(text.replace(/\n/g, '\r\n'), 'utf8') };
  });
  files.forEach((f) => {
    const dest = path.join(out, f.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, f.bytes);
    console.log(crypto.createHash('sha256').update(f.bytes).digest('hex').toUpperCase() + ' ' + f.rel);
  });
  console.log('EXPORTED ' + files.length + ' files of ' + commit + ' to ' + path.relative(REPO, out));
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(String(err && err.message || err));
  process.exitCode = 1;
}
