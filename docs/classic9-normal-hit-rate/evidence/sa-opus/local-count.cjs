#!/usr/bin/env node
'use strict';

/*
 * SA-Opus file-only count of the local searches and dig samples of a --diag probe record (no generation). Usage:
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/local-count.cjs <diag-record.json>
 */
const fs = require('fs');

function main(argv) {
  const rec = JSON.parse(fs.readFileSync(argv[0], 'utf8'));
  let attempts = 0;
  let withSearch = 0;
  let searches = 0;
  let capped = 0;
  let capped26 = 0;
  const ends = {};
  const cappedRatings = {};
  const startClues = {};
  const sampleClues = {};
  const easyHardest = {};
  let samples = 0;
  rec.rows.forEach((r) => {
    r.work.forEach((w, ai) => {
      attempts++;
      if (w.local.length) withSearch++;
      w.local.forEach((l) => {
        searches++;
        const k = l.capHit === null ? 'exact (null)' : l.capHit;
        ends[k] = (ends[k] || 0) + 1;
        if (l.capHit === 'proposals') {
          capped++;
          if (l.ratings === 26) capped26++;
          const b = l.ratings <= 26 ? '<=26' : l.ratings <= 50 ? '27-50' : l.ratings <= 100 ? '51-100' : '>100';
          cappedRatings[b] = (cappedRatings[b] || 0) + 1;
        }
      });
      if (w.local.length) {
        const cps = r.checkpoints.filter((c) => c.a === ai + 1 && c.rank === 0);
        const best = cps.reduce((b, c) => (b === null || c.q < b.q ? c : b), null);
        if (best) startClues[best.clues] = (startClues[best.clues] || 0) + 1;
      }
    });
    r.checkpoints.filter((c) => c.rank === 0).forEach((c) => {
      samples++;
      sampleClues[c.clues] = (sampleClues[c.clues] || 0) + 1;
      if (c.level === 'easy') easyHardest[c.hardest] = (easyHardest[c.hardest] || 0) + 1;
    });
  });
  console.log(JSON.stringify({
    record: argv[0], attempts: attempts, attemptsWithLocalSearch: withSearch, localSearches: searches,
    localSearchEnds: ends, proposalCapped: capped, proposalCappedWith26Ratings: capped26,
    proposalCappedRatings: cappedRatings, cluesOfTheSearchStart: startClues, digSamples: samples,
    cluesOfTheDigSamples: sampleClues, hardestOfTheEasySamples: easyHardest
  }, null, 1));
  return 0;
}

process.exitCode = main(process.argv.slice(2));
