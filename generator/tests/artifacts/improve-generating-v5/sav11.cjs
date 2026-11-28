'use strict';

/*
 * S-AV11 of the improve-generating harness (T17b): the one request that MS18e measured at 342.092 s (jigsaw9,
 * Expert, seed 1111, trace off), made on the working tree under a 120 s budget. It takes real time: run it only
 * through the lock helper and an approved manifest family.
 *
 *   node sav11.cjs [--generator-version=<n>] --out=<file.json>
 *
 * It writes { ms, digest, archived, exact, attempts, score, error } and prints `SAV11 MATCH <ms> ms` (exit 0)
 * only when the request completed, `digest` equals `archived` (the puzzle digest of the MS18e record) and `ms`
 * is below 120000. Otherwise it prints `SAV11 DIFFER`, `SAV11 OVERRUN <ms> ms` or `SAV11 ERROR <code>` and exits
 * 1; a command-line problem exits 2. A failure is never retried.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const loader = require('./lib/load.cjs');

const ARCHIVED_RECORD = path.join(loader.REPO, 'docs', 'difficulty-v3', 'evidence', 'MS18e', 'profile',
  's-av11', 'record-1.json');
const REQUEST = { variantId: 'jigsaw9', difficulty: 'expert', seed: 1111, trace: 'off' };
const GUARD_MS = 120000;
const USAGE = 'usage: node sav11.cjs [--generator-version=<n>] --out=<file.json>';

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--(generator-version|out)=(.+)$/.exec(arg);
    if (m === null) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.out === undefined) throw new Error('--out is required\n' + USAGE);
  let version;
  if (opts['generator-version'] !== undefined) {
    if (!/^[1-9][0-9]*$/.test(opts['generator-version'])) {
      throw new Error('--generator-version must be a positive integer\n' + USAGE);
    }
    version = Number(opts['generator-version']);
  }
  return { out: opts.out, version };
}

function archivedDigest() {
  const record = JSON.parse(fs.readFileSync(ARCHIVED_RECORD, 'utf8').replace(/^\uFEFF/, ''));
  return record.result.outcome.puzzleDigest;
}

function digestOf(result) {
  const text = Array.from(result.givens).join(',') + '|' + Array.from(result.solution).join(',');
  return crypto.createHash('sha256').update(text).digest('hex');
}

function main() {
  let opts;
  let archived;
  try {
    opts = parseArgs(process.argv.slice(2));
    archived = archivedDigest();
    loader.checkFileList();
  } catch (err) {
    console.error(err.message);
    return 2;
  }
  const SG = loader.loadEngine({ source: 'tree' }).SG;
  const config = Object.assign({}, REQUEST);
  if (opts.version !== undefined) config.generatorVersion = opts.version;

  let result = null;
  let error = null;
  const t0 = performance.now();
  try {
    const done = SG.fixtures.toolRecords.withRequestedLevel('jigsaw9', 'expert', function () {
      return SG.pipeline.run(config, null, SG.budget.create({ ms: GUARD_MS }));
    });
    result = done.value;
  } catch (err) {
    error = { code: err && err.code ? err.code : null, message: String(err && err.message ? err.message : err) };
  }
  const ms = performance.now() - t0;

  const record = {
    ms: ms,
    digest: result === null ? null : digestOf(result),
    archived: archived,
    exact: result === null ? null : result.exact === true,
    attempts: result === null ? null : result.attempts,
    score: result === null || !result.rating ? null : result.rating.score,
    error: error
  };
  const out = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(record, null, 2).replace(/\n/g, '\r\n') + '\r\n');

  const shownMs = ms.toFixed(0);
  if (error !== null) {
    console.log('SAV11 ERROR ' + (error.code || error.message));
    return 1;
  }
  if (record.digest !== archived) {
    console.log('SAV11 DIFFER');
    return 1;
  }
  if (!(ms < GUARD_MS)) {
    console.log('SAV11 OVERRUN ' + shownMs + ' ms');
    return 1;
  }
  console.log('SAV11 MATCH ' + shownMs + ' ms');
  return 0;
}

process.exitCode = main();
