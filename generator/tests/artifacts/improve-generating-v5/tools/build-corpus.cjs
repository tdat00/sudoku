'use strict';

// Builds manifests/corpus.json: the correctness corpus of plan 4.2 (analysis, pinned, p50, p95, hell1 and
// regression requests) with the expected cost of each request and its shard. Run from the repository root.

const fs = require('fs');
const path = require('path');
const derive = require('./derive-seeds.cjs');

const SHARDS = 6;
const DEFAULT_MS = 2000;

const ANALYSIS = [
  'classic9/nightmare:3781267577', 'classic9/nightmare:462826589', 'jigsaw9/nightmare:3236444067',
  'killer/hell2:2090100668', 'mega16/nightmare:2403627244', 'sohei/nightmare:4010337793',
  'greaterThan/nightmare:743661144', 'classic9/nightmare:1', 'diagonalX/nightmare:2', 'killer/hard:3',
  'greaterThan/hard:13', 'jigsaw9/master:21', 'samurai/easy:5'
];
const PINNED = ['greaterThan/normal:1', 'greaterThan/normal:2'];
const PERCENTILE_CELLS = [
  'mega16/nightmare', 'sohei/nightmare', 'jigsaw9/nightmare', 'greaterThan/nightmare', 'killer/hell2',
  'samurai/hell2', 'greaterThan/normal', 'greaterThan/expert', 'diagonalX/expert'
];
const HELL1_CELL = 'classic9/hell1';
const REGRESSION_KEYS = [
  'classic4/veryEasy', 'classic6/veryEasy', 'classic6/hard', 'classic9/veryEasy', 'classic9/easy',
  'classic9/normal', 'classic9/hard', 'classic9/expert', 'classic9/master', 'classic9/nightmare',
  'mega12/normal', 'mega16/easy', 'diagonalX/easy', 'diagonalX/nightmare', 'hyper/hard', 'jigsaw9/normal',
  'jigsaw9/master', 'killer/easy', 'killer/hard', 'greaterThan/normal', 'greaterThan/hard', 'samurai/easy',
  'sohei/veryEasy', 'butterfly/normal', 'flower/normal', 'wordoku/normal'
];

function rankIndex(n, percent) {
  return Math.ceil(percent * n / 100) - 1;
}

function rankRequest(cell, percent) {
  const sorted = cell.requests.slice().sort(function (a, b) { return a.ms - b.ms || a.index - b.index; });
  return sorted[rankIndex(sorted.length, percent)];
}

function build(qualification) {
  const byCell = {};
  const msOf = {};
  qualification.cells.forEach(function (cell) {
    byCell[cell.variant + '/' + cell.level] = cell;
    cell.requests.forEach(function (r) { msOf[cell.variant + '/' + cell.level + ':' + r.seed] = r.ms; });
  });

  const order = [];
  const entries = {};
  function add(key, source) {
    if (!entries[key]) {
      const at = key.lastIndexOf(':');
      const cellKey = key.slice(0, at);
      const parts = cellKey.split('/');
      entries[key] = {
        key: key, variant: parts[0], level: parts[1], seed: Number(key.slice(at + 1)), sources: [],
        expectedMs: msOf[key] !== undefined ? msOf[key] : DEFAULT_MS, shard: 0
      };
      order.push(key);
    }
    if (entries[key].sources.indexOf(source) < 0) entries[key].sources.push(source);
  }
  function cellOf(key) {
    if (!byCell[key]) throw new Error('cell missing in the MS18c record: ' + key);
    return byCell[key];
  }

  ANALYSIS.forEach(function (k) { add(k, 'analysis'); });
  PINNED.forEach(function (k) { add(k, 'pinned'); });
  PERCENTILE_CELLS.forEach(function (c) {
    add(c + ':' + rankRequest(cellOf(c), 50).seed, 'p50');
  });
  PERCENTILE_CELLS.forEach(function (c) {
    add(c + ':' + rankRequest(cellOf(c), 95).seed, 'p95');
  });
  add(HELL1_CELL + ':' + rankRequest(cellOf(HELL1_CELL), 50).seed, 'hell1');
  REGRESSION_KEYS.forEach(function (k) { add(k + ':1', 'regression'); });

  const sorted = order.slice().sort(function (a, b) {
    const d = entries[b].expectedMs - entries[a].expectedMs;
    if (d !== 0) return d;
    return a < b ? -1 : (a > b ? 1 : 0);
  });
  sorted.forEach(function (key, i) {
    const r = i % (2 * SHARDS);
    entries[key].shard = r < SHARDS ? r + 1 : 2 * SHARDS - r;
  });

  const requests = order.map(function (k) { return entries[k]; });
  return { schema: 'ig5-corpus-1', shards: SHARDS, count: requests.length, requests: requests };
}

function main() {
  const corpus = build(derive.readQualification());
  fs.writeFileSync(path.join(derive.MANIFESTS, 'corpus.json'), derive.toJson(corpus));
  const sizes = [];
  for (let s = 1; s <= SHARDS; s++) {
    sizes.push(s + ':' + corpus.requests.filter(function (r) { return r.shard === s; }).length);
  }
  console.log('corpus requests: ' + corpus.count + '; shard sizes ' + sizes.join(' '));
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { build, REGRESSION_KEYS, SHARDS };
