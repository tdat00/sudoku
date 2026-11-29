#!/usr/bin/env node
'use strict';

/*
 * SA-Opus file-only report: the per-seed table of the baseline misses (from a --diag probe record) with the outcome of
 * the same seed in a second record (the patched run). Markdown on stdout. Usage:
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/miss-table.cjs <baseline-diag.json> <patched.json>
 */
const fs = require('fs');

function main(argv) {
  const base = JSON.parse(fs.readFileSync(argv[0], 'utf8'));
  const after = JSON.parse(fs.readFileSync(argv[1], 'utf8'));
  const bySeed = new Map(after.rows.map((r) => [r.seed, r]));
  const lines = [];
  lines.push('| Seed | Class | Achieved, score | Clues | Hardest (uses) | Attempts / samples | ms | Warnings | Target | ' +
    'Dig samples: exact / shallow / easy | Local searches (end: count) | Patched (netSwap) |');
  lines.push('|---|---|---|---:|---|---|---:|---|---:|---|---|---|');
  base.rows.filter((r) => !r.exact).forEach((r) => {
    const samples = r.checkpoints.filter((c) => c.rank === 0);
    const ex = samples.filter((c) => c.exact).length;
    const sh = samples.filter((c) => !c.exact && c.level === 'normal').length;
    const ea = samples.filter((c) => c.level === 'easy').length;
    const ends = {};
    r.work.forEach((w) => w.local.forEach((l) => {
      const k = l.capHit === null ? 'exact' : l.capHit;
      ends[k] = (ends[k] || 0) + 1;
    }));
    const low = r.work.reduce((n, w) => n + w.local.filter((l) => l.capHit === 'proposals' && l.ratings === 26).length, 0);
    const endText = Object.keys(ends).map((k) => k + ' ' + ends[k]).join(', ') + ' (26 ratings: ' + low + ')';
    const cls = r.achieved === base.level ? 'shallow (floor solves; ' + (r.floorRequired === false ? 'certified' : '?') + ')'
      : 'off-band (' + r.achieved + ')';
    const warn = r.warnings.map((w) => w.replace('difficulty.', '')).join(', ');
    const p = bySeed.get(r.seed);
    const pText = p ? (p.exact ? 'exact ' + p.score + ' (' + p.hardest + '), attempt ' + p.attempts + ', ' + Math.round(p.ms) + ' ms'
      : 'miss ' + p.achieved + ' ' + p.score) : '-';
    lines.push('| ' + [r.seed, cls, r.achieved + ' ' + r.score, r.clues, r.hardest + ' (' + (r.counts[r.hardest] || 0) + ')',
      r.attempts + ' / ' + r.samples, Math.round(r.ms), warn, r.target, ex + ' / ' + sh + ' / ' + ea, endText, pText]
      .join(' | ') + ' |');
  });
  console.log(lines.join('\n'));
  return 0;
}

process.exitCode = main(process.argv.slice(2));
