#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch check of the five replay-wire fixtures (read-only). It loads every source of
 * generator/tests/node-runner.js (optionally with an in-memory patch of digger.js, see probe.cjs), the fixtures
 * tool-records.js, replay-goldens.js and replay-wire.js, and regenerates each wire as tests/replay-fixtures.js does
 * (SG.pipeline.run(SG.store.toConfig(request)) inside withRequestedLevel, SG.replay.toPlainWire, timings cleared),
 * then lists every field path that differs from the saved fixture. It never writes a fixture.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/wires.cjs --out=<new .json> [--patch=<p>] [--ids=G09,G10]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const probe = require('./probe.cjs');

const GEN = path.resolve(__dirname, '..', '..', '..', '..', 'generator');

function fullSourceList() {
  const text = probe.readSource(path.join(GEN, 'tests', 'node-runner.js'));
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(text);
  return (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
}

function differences(a, b, at, out) {
  if (out.length >= 200) return out;
  if (a === b) return out;
  const both = a !== null && b !== null && typeof a === 'object' && typeof b === 'object';
  if (!both || Array.isArray(a) !== Array.isArray(b)) {
    out.push({ path: at, saved: a === undefined ? '(absent)' : a, fresh: b === undefined ? '(absent)' : b });
    return out;
  }
  const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b))));
  keys.forEach((k) => differences(a[k], b[k], at === '' ? k : at + '.' + k, out));
  return out;
}

function main(argv) {
  let out = null;
  let patchText = '';
  let ids = ['G09', 'G10', 'G11', 'G12', 'G13'];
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
  const budgetMs = require(path.join(GEN, 'tests', 'replay-fixtures.js')).BUDGET_MS;
  const patches = probe.parsePatches(patchText);
  fullSourceList().forEach((rel) => {
    const file = path.join(GEN, rel);
    if (!fs.existsSync(file)) return;
    vm.runInThisContext(probe.textPatch(rel, probe.readSource(file), patches), { filename: file });
  });
  ['tests/fixtures/tool-records.js', 'tests/fixtures/replay-goldens.js', 'tests/fixtures/replay-wire.js'].forEach((rel) => {
    const file = path.join(GEN, rel);
    vm.runInThisContext(probe.readSource(file), { filename: file });
  });
  const SG = globalThis.SG;
  probe.applyRuntimePatches(SG, patches, 'normal', {});
  const record = { schema: 1, tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/wires.cjs', argv: argv.slice(),
    patches: patches, budgetMs: budgetMs, startedAt: new Date().toISOString(), wires: [] };
  ids.forEach((id) => {
    const golden = SG.fixtures.replayGoldens.filter((g) => g.id === id)[0];
    const req = golden.request;
    const t0 = process.hrtime.bigint();
    const run = SG.fixtures.toolRecords.withRequestedLevel(req.variantId, req.difficulty, () =>
      SG.pipeline.run(SG.store.toConfig(req), null, SG.budget.create({ ms: budgetMs })));
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const data = SG.replay.toPlainWire(run.value);
    data.timings = {};
    const fresh = JSON.parse(JSON.stringify(data));
    const saved = SG.fixtures.replayWire[id];
    const diffs = differences(saved, fresh, '', []);
    record.wires.push({ id: id, request: req, ms: Math.round(ms), differences: diffs.length, paths: diffs });
    console.log(id + ' ' + req.variantId + ' ' + req.difficulty + ' ' + req.seed + ': ' + diffs.length +
      ' differing fields' + (diffs.length ? ' (' + diffs.slice(0, 12).map((d) => d.path).join(', ') + ')' : '') +
      ', ms ' + Math.round(ms));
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
