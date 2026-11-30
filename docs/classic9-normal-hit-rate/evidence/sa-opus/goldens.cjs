#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch check of the 14 replay-golden requests (read-only): it loads every source of
 * generator/tests/node-runner.js (optionally with an in-memory patch of digger.js, see probe.cjs), the fixtures
 * tool-records.js and replay-goldens.js, and generates each golden request as tests/replay-goldens.js does
 * (SG.pipeline.run(SG.store.toConfig(request)) inside withRequestedLevel). It records a digest of the puzzle (givens,
 * solution, model regions, cages and signs), exact, attempts and score, so that two runs (before and after a patch)
 * show which goldens would change. It never writes a fixture.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/goldens.cjs --out=<new .json> [--patch=<p>] [--ids=G01,G02]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const probe = require('./probe.cjs');

const GEN = path.resolve(__dirname, '..', '..', '..', '..', 'generator');

function fullSourceList() {
  const text = probe.readSource(path.join(GEN, 'tests', 'node-runner.js'));
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(text);
  return (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
}

function main(argv) {
  let out = null;
  let patchText = '';
  let ids = null;
  argv.forEach((arg) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(arg))) out = m[1];
    else if ((m = /^--patch=(.*)$/.exec(arg))) patchText = m[1];
    else if ((m = /^--ids=(.+)$/.exec(arg))) ids = m[1].split(',');
    else throw new Error('unknown argument ' + arg);
  });
  if (!out) throw new Error('--out is required');
  const abs = path.resolve(process.cwd(), out);
  if (fs.existsSync(abs)) throw new Error(out + ': exists already');
  const patches = probe.parsePatches(patchText);
  fullSourceList().forEach((rel) => {
    const file = path.join(GEN, rel);
    if (!fs.existsSync(file)) return;
    vm.runInThisContext(probe.textPatch(rel, probe.readSource(file), patches), { filename: file });
  });
  ['tests/fixtures/tool-records.js', 'tests/fixtures/replay-goldens.js'].forEach((rel) => {
    const file = path.join(GEN, rel);
    vm.runInThisContext(probe.readSource(file), { filename: file });
  });
  const SG = globalThis.SG;
  probe.applyRuntimePatches(SG, patches, 'normal', {});
  const record = { schema: 1, tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/goldens.cjs', argv: argv.slice(),
    patches: patches, startedAt: new Date().toISOString(), goldens: [] };
  SG.fixtures.replayGoldens.filter((g) => ids === null || ids.indexOf(g.id) !== -1).forEach((g) => {
    const req = g.request;
    const t0 = process.hrtime.bigint();
    const run = SG.fixtures.toolRecords.withRequestedLevel(req.variantId, req.difficulty, () =>
      SG.pipeline.run(SG.store.toConfig(req), null, SG.budget.create({ ms: 500000 })));
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const r = run.value;
    const model = r.model;
    const text = [Array.from(r.givens).join(','), Array.from(r.solution).join(','),
      Array.from(model.layout.cellRegion).join(','),
      model.cages.map((c) => Array.from(c.cells).join('.') + '=' + c.sum).join(';'),
      model.inequalities.map((q) => q.a + '<' + q.b).join(';')].join('|');
    const row = { id: g.id, request: req, digest: crypto.createHash('sha256').update(text).digest('hex').slice(0, 16),
      exact: r.exact, attempts: r.attempts, score: r.rating.score, level: r.rating.level, warnings: r.warnings,
      digLogLength: Array.isArray(r.digLog) ? r.digLog.length : null,
      digLogDigest: crypto.createHash('sha256').update(JSON.stringify(r.digLog || null)).digest('hex').slice(0, 16),
      ms: Math.round(ms) };
    record.goldens.push(row);
    console.log(g.id + ' ' + req.variantId + ' ' + req.difficulty + ' ' + req.seed + ': digest ' + row.digest + ' exact ' +
      row.exact + ' attempts ' + row.attempts + ' score ' + row.score + ' digLog ' + row.digLogLength + '/' +
      row.digLogDigest + ' ms ' + row.ms);
  });
  record.endedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { encoding: 'utf8', flag: 'wx' });
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(String(err && err.stack || err));
  process.exitCode = 2;
}
