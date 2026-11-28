'use strict';

// Builds manifests/profile.json: the 24 requests of the admission profile (plan 4.3, T14b step 1), the p50 and
// the p95 request of twelve cells of the MS18c record. File-only; run from the repository root.

const fs = require('fs');
const path = require('path');
const derive = require('./derive-seeds.cjs');

const SCHEMA = 'ig5-profile-1';
const CELLS = [
  'mega16/nightmare', 'sohei/nightmare', 'jigsaw9/nightmare', 'greaterThan/nightmare', 'killer/hell2',
  'samurai/hell2', 'greaterThan/normal', 'greaterThan/expert', 'diagonalX/expert', 'killer/master',
  'killer/nightmare', 'classic9/hell1'
];
const RANKS = [['p50', 50], ['p95', 95]];

function rankIndex(n, percent) {
  return Math.ceil(percent * n / 100) - 1;
}

// The request of rank `percent` of a cell: the requests sorted by ms, ties by index (the rule of T01).
function rankRequest(cell, percent) {
  const sorted = cell.requests.slice().sort(function (a, b) { return a.ms - b.ms || a.index - b.index; });
  return sorted[rankIndex(sorted.length, percent)];
}

// `key` is '<variant>/<level>:<seed>', as in the correctness corpus.
function build(qualification) {
  const requests = [];
  CELLS.forEach(function (cellKey) {
    const cell = qualification.cells.find(function (c) { return c.variant + '/' + c.level === cellKey; });
    if (cell === undefined) throw new Error('cell missing in the MS18c record: ' + cellKey);
    RANKS.forEach(function (rank) {
      const r = rankRequest(cell, rank[1]);
      requests.push({
        key: cellKey + ':' + r.seed, variant: cell.variant, level: cell.level, seed: r.seed, rank: rank[0],
        budget: cell.budget, ms: r.ms
      });
    });
  });
  return { schema: SCHEMA, requests: requests };
}

function main() {
  const list = build(derive.readQualification());
  fs.writeFileSync(path.join(derive.MANIFESTS, 'profile.json'), derive.toJson(list));
  console.log('profile.json written, ' + list.requests.length + ' requests');
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { build, CELLS, SCHEMA };
