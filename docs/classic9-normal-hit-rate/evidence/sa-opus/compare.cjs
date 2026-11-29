#!/usr/bin/env node
'use strict';

/*
 * SA-Opus file-only comparison of two probe.cjs records over the same seeds (no generation). Usage:
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/compare.cjs <before.json> <after.json>
 * Prints how many returned puzzles are identical (givens digest), the exact transitions, attempts and times.
 */
const fs = require('fs');

function main(argv) {
  const a = JSON.parse(fs.readFileSync(argv[0], 'utf8'));
  const b = JSON.parse(fs.readFileSync(argv[1], 'utf8'));
  const bySeed = new Map(b.rows.map((r) => [r.seed, r]));
  let same = 0;
  let both = 0;
  const trans = { 'exact->exact': 0, 'exact->miss': 0, 'miss->exact': 0, 'miss->miss': 0 };
  let attemptsA = 0;
  let attemptsB = 0;
  let msA = 0;
  let msB = 0;
  const lost = [];
  a.rows.forEach((r) => {
    const s = bySeed.get(r.seed);
    if (!s) return;
    both++;
    if (r.digest === s.digest) same++;
    trans[(r.exact ? 'exact' : 'miss') + '->' + (s.exact ? 'exact' : 'miss')]++;
    if (r.exact && !s.exact) lost.push(r.seed);
    attemptsA += r.attempts;
    attemptsB += s.attempts;
    msA += r.ms;
    msB += s.ms;
  });
  console.log(argv[0] + ' -> ' + argv[1]);
  console.log('  level ' + a.level + ', seeds compared ' + both + ', identical puzzles ' + same + ', changed ' + (both - same));
  console.log('  transitions ' + JSON.stringify(trans) + (lost.length ? ' lost ' + lost.join(',') : ''));
  console.log('  attempts ' + attemptsA + ' -> ' + attemptsB + ', generation ms ' + Math.round(msA) + ' -> ' + Math.round(msB) +
    ', median ' + a.summary.medianMs + ' -> ' + b.summary.medianMs + ', p95 ' + a.summary.p95Ms + ' -> ' + b.summary.p95Ms +
    ', max ' + a.summary.maxMs + ' -> ' + b.summary.maxMs);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
