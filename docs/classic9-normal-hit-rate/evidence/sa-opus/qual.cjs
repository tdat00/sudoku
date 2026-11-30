#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch replay of a qualification cell (read-only). It reads the request seeds of a recorded cell
 * (generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/<variant>-<level>.json, the final
 * requalification) and generates each request through the pipeline as the qualifier does (SG.pipeline.run with the
 * variant, level and seed; the board's default attempts), with the engine of probe.cjs (optionally patched in
 * memory). A hit is the qualifier's: exact, no 'difficulty.approximate', unique and solved.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/qual.cjs --out=<new .json> [--cell=classic9-normal]
 *        [--patch=<p>] [--count=<first n requests>]
 */
const fs = require('fs');
const path = require('path');
const probe = require('./probe.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');

function main(argv) {
  let out = null;
  let cell = 'classic9-normal';
  let patchText = '';
  let limit = Infinity;
  argv.forEach((arg) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(arg))) out = m[1];
    else if ((m = /^--cell=(.+)$/.exec(arg))) cell = m[1];
    else if ((m = /^--patch=(.*)$/.exec(arg))) patchText = m[1];
    else if ((m = /^--count=(\d+)$/.exec(arg))) limit = Number(m[1]);
    else throw new Error('unknown argument ' + arg);
  });
  if (!out) throw new Error('--out is required');
  const abs = path.resolve(process.cwd(), out);
  if (fs.existsSync(abs)) throw new Error(out + ': exists already');
  const recFile = path.join(REPO, 'generator', 'tests', 'artifacts', 'improve-generating-v5', 'evidence', 'T22b', 'cells',
    cell + '.json');
  const rec = JSON.parse(fs.readFileSync(recFile, 'utf8'));
  const c = rec.cells[0];
  const patches = probe.parsePatches(patchText);
  const engine = probe.loadEngine(patches);
  const SG = engine.SG;
  probe.applyRuntimePatches(SG, patches, c.level, {});
  const record = { schema: 1, tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/qual.cjs', argv: argv.slice(),
    sourceHash: engine.sourceHash, patches: patches, cell: cell, recorded: c.summary, rows: [] };
  let hits = 0;
  c.requests.filter((q, i) => i < limit).forEach((q) => {
    const t0 = process.hrtime.bigint();
    const r = SG.pipeline.run({ variantId: c.variant, difficulty: c.level, seed: q.seed, trace: 'off' }, null);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const unique = SG.dfs.countSolutions(r.model, r.givens, 2) === 1;
    const hit = r.exact === true && r.warnings.indexOf('difficulty.approximate') === -1 && unique &&
      r.rating.solved === true;
    if (hit) hits++;
    record.rows.push({ index: q.index, seed: q.seed, recordedHit: q.hit, recordedScore: q.score, hit: hit,
      score: r.rating.score, achieved: r.rating.level, attempts: r.attempts, warnings: r.warnings, ms: Math.round(ms) });
    if (!hit || hit !== q.hit) {
      console.log(q.index + ' seed ' + q.seed + ': hit ' + hit + ' (recorded ' + q.hit + ') score ' + r.rating.score +
        ' achieved ' + r.rating.level + ' attempts ' + r.attempts + ' ms ' + Math.round(ms));
    }
  });
  const times = record.rows.map((r) => r.ms).sort((a, b) => a - b);
  record.summary = { n: record.rows.length, hits: hits, recordedHits: record.rows.filter((r) => r.recordedHit).length,
    totalMs: record.rows.reduce((s, r) => s + r.ms, 0),
    p50: times[Math.floor((times.length - 1) / 2)], max: times[times.length - 1] };
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { encoding: 'utf8', flag: 'wx' });
  console.log('SUMMARY ' + JSON.stringify(record.summary));
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(String(err && err.stack || err));
  process.exitCode = 2;
}
