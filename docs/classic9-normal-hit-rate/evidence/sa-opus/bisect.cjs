#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch bisect of the classic9 Normal batch at an older commit (read-only: the sources are read with
 * `git show <commit>:<path>` into memory; no checkout, no file of the repository is written). It loads the engine
 * files of that commit's generator/tests/node-runner.js SOURCE_FILES (up to the variants) and runs the call of the
 * manual batch, SG.digger.generate(classic9, level, SG.rng.create(seed), {}), for the given seeds.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/bisect.cjs --commit=<sha> --out=<new .json>
 *        [--level=normal] [--from=7000] [--count=100]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const childProcess = require('child_process');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');

function gitShow(commit, repoPath) {
  return childProcess.execFileSync('git', ['show', commit + ':' + repoPath], {
    cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024, windowsHide: true
  }).replace(/^\uFEFF/, '');
}

function main(argv) {
  let commit = null;
  let out = null;
  let level = 'normal';
  let from = 7000;
  let count = 100;
  argv.forEach((arg) => {
    let m;
    if ((m = /^--commit=([0-9a-f]{7,40})$/.exec(arg))) commit = m[1];
    else if ((m = /^--out=(.+)$/.exec(arg))) out = m[1];
    else if ((m = /^--level=(\w+)$/.exec(arg))) level = m[1];
    else if ((m = /^--from=(\d+)$/.exec(arg))) from = Number(m[1]);
    else if ((m = /^--count=(\d+)$/.exec(arg))) count = Number(m[1]);
    else throw new Error('unknown argument ' + arg);
  });
  if (!commit || !out) throw new Error('--commit and --out are required');
  const abs = path.resolve(process.cwd(), out);
  if (fs.existsSync(abs)) throw new Error(out + ': exists already');
  const runner = gitShow(commit, 'generator/tests/node-runner.js');
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(runner);
  const all = (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  const end = all.indexOf('js/variants/wordoku.js');
  const files = all.slice(0, end + 1).concat(all.filter((rel) => rel.indexOf('assets/wordlists/') === 0));
  const hash = crypto.createHash('sha256');
  files.forEach((rel) => {
    const repoPath = path.posix.normalize('generator/' + rel);
    const text = gitShow(commit, repoPath);
    hash.update(rel + '\0' + text.replace(/\r\n/g, '\n'));
    vm.runInThisContext(text, { filename: path.join(REPO, repoPath) });
  });
  const SG = globalThis.SG;
  const model9 = SG.variants.get('classic9').build({}, null);
  const record = { schema: 1, tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/bisect.cjs', commit: commit,
    argv: argv.slice(), sourceHash: hash.digest('hex'), files: files.length, level: level, rows: [] };
  let exact = 0;
  for (let i = 0; i < count; i++) {
    const seed = from + i;
    const t0 = process.hrtime.bigint();
    const p = SG.digger.generate(model9, level, SG.rng.create(seed), {});
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    if (p.exact === true) exact++;
    record.rows.push({ seed: seed, exact: p.exact, achieved: p.achieved, score: p.rating.score, clues: p.clues,
      attempts: p.attempts, hardest: p.rating.hardestTechnique, ms: Math.round(ms),
      digest: crypto.createHash('sha256').update(Array.from(p.givens).join('')).digest('hex').slice(0, 16) });
  }
  const times = record.rows.map((r) => r.ms).sort((a, b) => a - b);
  record.summary = { requests: count, exact: exact, medianMs: times[times.length >> 1],
    misses: record.rows.filter((r) => r.exact !== true).map((r) => r.seed + ':' + r.achieved + ':' + r.score) };
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { encoding: 'utf8', flag: 'wx' });
  console.log(commit + ' SUMMARY ' + JSON.stringify(record.summary));
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(String(err && err.stack || err));
  process.exitCode = 2;
}
