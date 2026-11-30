#!/usr/bin/env node
'use strict';

/*
 * SA-Opus scratch check of the regression hashes (read-only; nothing is written outside the given --out file). It
 * loads the engine like probe.cjs (optionally with an in-memory patch), then the fixtures tool-records.js,
 * perf-helper.js and regression.js, and for every selected (combination, seed) of SG.fixtures.perfTools generates the
 * puzzle exactly as hashRecord does (SG.pipeline.run({ variantId, difficulty, seed, trace: 'off' }) inside
 * withRequestedLevel) and compares its hash with tests/fixtures/regression.js. It never updates the fixture.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/hashes.cjs --out=<new .json> [--keys=<k1,k2>|--skip=<k1,k2>]
 *        [--patch=<p>]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const probe = require('./probe.cjs');

const GEN = path.resolve(__dirname, '..', '..', '..', '..', 'generator');

function main(argv) {
  let out = null;
  let keys = null;
  let skip = [];
  let patchText = '';
  argv.forEach((arg) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(arg))) out = m[1];
    else if ((m = /^--keys=(.+)$/.exec(arg))) keys = m[1].split(',');
    else if ((m = /^--skip=(.+)$/.exec(arg))) skip = m[1].split(',');
    else if ((m = /^--patch=(.*)$/.exec(arg))) patchText = m[1];
    else throw new Error('unknown argument ' + arg);
  });
  if (!out) throw new Error('--out is required');
  const abs = path.resolve(process.cwd(), out);
  if (fs.existsSync(abs)) throw new Error(out + ': exists already');
  const patches = probe.parsePatches(patchText);
  const engine = probe.loadEngine(patches);
  const SG = engine.SG;
  probe.applyRuntimePatches(SG, patches, 'normal', {});
  ['tests/fixtures/tool-records.js', 'tests/fixtures/perf-helper.js', 'tests/fixtures/regression.js'].forEach((rel) => {
    const file = path.join(GEN, rel);
    vm.runInThisContext(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), { filename: file });
  });
  const tools = SG.fixtures.perfTools;
  const saved = SG.fixtures.regression.hashes;
  const combos = tools.COMBOS.filter((c) => (keys === null || keys.indexOf(c.key) !== -1) && skip.indexOf(c.key) === -1);
  const record = { schema: 1, tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/hashes.cjs', argv: argv.slice(),
    sourceHash: engine.sourceHash, patches: patches, startedAt: new Date().toISOString(), combos: [] };
  let changed = 0;
  let total = 0;
  combos.forEach((combo) => {
    const row = { key: combo.key, seeds: [], changed: [], exact: 0, ms: 0 };
    tools.SEEDS.forEach((seed, i) => {
      const t0 = process.hrtime.bigint();
      const run = SG.fixtures.toolRecords.withRequestedLevel(combo.variant, combo.level, () =>
        SG.pipeline.run({ variantId: combo.variant, difficulty: combo.level, seed: seed, trace: 'off' }, null));
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      const hash = tools.hash64(tools.serialize(run.value));
      const same = saved[combo.key] && saved[combo.key][i] === hash;
      total++;
      if (!same) {
        changed++;
        row.changed.push(seed);
      }
      if (run.value.exact === true) row.exact++;
      row.ms += ms;
      row.seeds.push({ seed: seed, hash: hash, same: same, exact: run.value.exact === true, attempts: run.value.attempts,
        warnings: run.value.warnings, score: run.value.rating.score, level: run.value.rating.level, ms: Math.round(ms) });
    });
    row.ms = Math.round(row.ms);
    record.combos.push(row);
    console.log(combo.key + ': changed ' + row.changed.length + ' of 20' +
      (row.changed.length ? ' (seeds ' + row.changed.join(',') + ')' : '') + ', exact ' + row.exact + ', ms ' + row.ms);
  });
  record.summary = { records: total, changed: changed };
  record.endedAt = new Date().toISOString();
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
