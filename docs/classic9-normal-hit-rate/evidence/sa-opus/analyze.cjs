#!/usr/bin/env node
'use strict';

/*
 * SA-Opus file-only analysis of probe.cjs records (no generation, no engine). Usage:
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/analyze.cjs <record.json> [--misses]
 * Prints the per-seed classification, where the exact hits came from (dig sample, keeper, local search; which
 * attempt), the outcome mix of the dig samples and the end of every local search.
 */
const fs = require('fs');

function kindOf(cp) {
  if (cp.exact) return 'exact';
  if (cp.level === 'normal') return 'shallow';
  return cp.level || 'unrated';
}

function main(argv) {
  const file = argv[0];
  const showMisses = argv.indexOf('--misses') !== -1;
  const rec = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = rec.rows;
  const out = [];
  out.push('record ' + file + ' patches ' + JSON.stringify(rec.patches) + ' options ' + JSON.stringify(rec.options));
  out.push('summary ' + JSON.stringify(rec.summary));
  const misses = rows.filter((r) => !r.exact);
  const byKind = {};
  misses.forEach((r) => {
    const k = r.achieved === 'normal' ? 'shallow (' + r.hardest + ')' : 'off-band ' + r.achieved + ' (' + r.hardest + ')';
    byKind[k] = (byKind[k] || 0) + 1;
  });
  out.push('misses ' + misses.length + ' ' + JSON.stringify(byKind));
  // Attempts of the hits.
  const hitAttempts = {};
  rows.filter((r) => r.exact).forEach((r) => { hitAttempts[r.attempts] = (hitAttempts[r.attempts] || 0) + 1; });
  out.push('attempts of the exact results ' + JSON.stringify(hitAttempts));
  const hard = rows.filter((r) => r.exact).reduce((m, r) => { m[r.hardest] = (m[r.hardest] || 0) + 1; return m; }, {});
  out.push('hardest technique of the exact results ' + JSON.stringify(hard));
  const clues = rows.reduce((m, r) => { const k = (r.exact ? 'E' : 'M') + r.clues; m[k] = (m[k] || 0) + 1; return m; }, {});
  out.push('clues (E exact, M miss) ' + JSON.stringify(clues));
  const scores = rows.filter((r) => r.exact).map((r) => r.score).sort((a, b) => a - b);
  if (scores.length) {
    out.push('exact scores min ' + scores[0] + ' median ' + scores[scores.length >> 1] + ' max ' + scores[scores.length - 1]);
  }
  if (rows[0] && rows[0].checkpoints) {
    // Source of the hits and outcome mix of the samples.
    const source = {};
    const sampleMix = {};
    const sampleMixHitSeeds = {};
    const sampleMixMissSeeds = {};
    let attemptsTotal = 0;
    let attemptsHit = 0;
    rows.forEach((r) => {
      r.checkpoints.filter((c) => c.rank === 0).forEach((c) => {
        const k = kindOf(c);
        sampleMix[k] = (sampleMix[k] || 0) + 1;
        const m = r.exact ? sampleMixHitSeeds : sampleMixMissSeeds;
        m[k] = (m[k] || 0) + 1;
      });
      attemptsTotal += r.attempts;
      if (r.exact) {
        attemptsHit++;
        const last = r.checkpoints.filter((c) => c.exact);
        const first = last.length ? last[0] : null;
        const k = first === null ? 'unknown' : ['sample', 'keeper', 'search'][first.rank];
        source[k] = (source[k] || 0) + 1;
      }
    });
    out.push('exact found by ' + JSON.stringify(source));
    out.push('dig-sample outcomes (all) ' + JSON.stringify(sampleMix));
    out.push('dig-sample outcomes (hit seeds) ' + JSON.stringify(sampleMixHitSeeds));
    out.push('dig-sample outcomes (miss seeds) ' + JSON.stringify(sampleMixMissSeeds));
    out.push('attempts in all ' + attemptsTotal + ', successful attempts ' + attemptsHit +
      ', per-attempt success ' + (attemptsHit / attemptsTotal).toFixed(3));
    // Per-attempt: did the attempt hit, and how (sample or search)?
    const perAttempt = { sampleHit: 0, searchOrKeeperHit: 0, missed: 0 };
    const localEnds = {};
    rows.forEach((r) => {
      for (let a = 1; a <= r.attempts; a++) {
        const cps = r.checkpoints.filter((c) => c.a === a);
        const ex = cps.filter((c) => c.exact);
        if (ex.length === 0) perAttempt.missed++;
        else if (ex[0].rank === 0) perAttempt.sampleHit++;
        else perAttempt.searchOrKeeperHit++;
      }
      r.work.forEach((w) => w.local.forEach((l) => {
        const k = String(l.capHit);
        localEnds[k] = (localEnds[k] || 0) + 1;
      }));
    });
    out.push('attempt outcomes ' + JSON.stringify(perAttempt));
    out.push('local-search ends (capHit) ' + JSON.stringify(localEnds));
  }
  if (showMisses) {
    misses.forEach((r) => {
      out.push('');
      out.push('MISS seed ' + r.seed + ': achieved ' + r.achieved + ' score ' + r.score + ' clues ' + r.clues + ' hardest ' +
        r.hardest + ' counts ' + JSON.stringify(r.counts) + ' attempts ' + r.attempts + ' samples ' + r.samples + ' ms ' +
        r.ms + ' warnings ' + r.warnings.join(',') + ' target ' + r.target +
        (r.floorRequired !== undefined ? ' floorRequired ' + r.floorRequired : ''));
      const ratings = r.work.map((w) => w.ratings);
      const proposals = r.work.map((w) => w.proposals);
      out.push('  work ratings ' + JSON.stringify(ratings) + ' proposals ' + JSON.stringify(proposals));
      out.push('  local ' + JSON.stringify(r.work.map((w) => w.local.map((l) => l.capHit + '/' + l.ratings + 'r/' +
        l.proposals + 'p/fs' + l.firstShallowAt))));
      if (r.checkpoints) {
        for (let a = 1; a <= r.attempts; a++) {
          const cps = r.checkpoints.filter((c) => c.a === a && c.rank === 0);
          const mix = cps.reduce((m, c) => { const k = kindOf(c); m[k] = (m[k] || 0) + 1; return m; }, {});
          const best = r.checkpoints.filter((c) => c.a === a).reduce((b, c) => (b === null || c.q < b.q ? c : b), null);
          out.push('  attempt ' + a + ' samples ' + JSON.stringify(mix) + ' scores ' +
            JSON.stringify(cps.map((c) => c.score + (c.level === 'normal' ? '' : c.level[0]) + '/' + c.clues)) +
            ' best q ' + (best ? best.q + ' ' + best.score + ' ' + best.hardest : 'none'));
        }
      }
    });
  }
  console.log(out.join('\n'));
  return 0;
}

process.exitCode = main(process.argv.slice(2));
