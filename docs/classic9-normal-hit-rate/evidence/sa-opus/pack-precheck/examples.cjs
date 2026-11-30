#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check (break-tasks, S-AV14), read-only: loads every source of generator/tests/node-runner.js in
 * this process (run it with or without the preload `pack-precheck/preload-v3.cjs`, which serves the planned
 * digger.js and pipeline.js in memory) and prints, as JSON:
 *
 *   example   the replay of the guides' example (Classic 9x9 easy, seed 3; generator/tests/suites/player.test.js
 *             "the example of the guides"): compact scores, kinds, the number of detail steps, the clues of the
 *             finished puzzle, and the English and Vietnamese title and text of every compact step;
 *   target    for classic9 easy seeds 1..40 through SG.pipeline.run (trace 'summary'), the check of
 *             generator/tests/suites/digger-target.test.js "the pipeline result carries the target of the sample that
 *             is the result": exact, the attempt and sample of the last dig.start, and whether the result's target
 *             equals P.targetFor(spec, SG.rng.create(seed).fork('dig#<attempt>.<sample>')).
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/examples.cjs --out=<new .json>
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const probe = require('../probe.cjs');

const GEN = path.resolve(__dirname, '..', '..', '..', '..', '..', 'generator');

function fullSourceList() {
  const text = probe.readSource(path.join(GEN, 'tests', 'node-runner.js'));
  const match = /const SOURCE_FILES = \[([\s\S]*?)\];/.exec(text);
  return (match[1].match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
}

function load() {
  fullSourceList().forEach((rel) => {
    const abs = path.join(GEN, rel);
    if (fs.existsSync(abs)) vm.runInThisContext(probe.readSource(abs), { filename: abs });
  });
  ['tests/fixtures/tool-records.js'].forEach((rel) => {
    const abs = path.join(GEN, rel);
    vm.runInThisContext(probe.readSource(abs), { filename: abs });
  });
  return globalThis.SG;
}

function inLocale(SG, code, fn) {
  const before = SG.i18n.current;
  SG.i18n.setLocale(code);
  try { return fn(); } finally { SG.i18n.setLocale(before); }
}

function main(argv) {
  const outArg = argv.find((a) => a.indexOf('--out=') === 0);
  if (!outArg) throw new Error('usage: examples.cjs --out=<new .json>');
  const out = path.resolve(process.cwd(), outArg.slice(6));
  if (fs.existsSync(out)) throw new Error(out + ': exists already');
  const SG = load();
  const P = SG.player;
  const D = SG.difficulty;
  const model9 = SG.variants.get('classic9').build({}, null);
  const record = { generatorVersion: SG.pipeline.GENERATOR_VERSION, example: null, target: [] };

  const result = SG.pipeline.run({ variantId: 'classic9', difficulty: 'easy', seed: 3, trace: 'off' }, null);
  const analysis = SG.replay.analyse(result);
  const views = P.buildViews(result, analysis);
  const steps = views.compact.steps;
  const texts = {};
  SG.i18n.setCellLabeler(function (c) { return SG.model.cellLabel(result.model, c); });
  try {
    ['en', 'vi'].forEach((code) => {
      texts[code] = inLocale(SG, code, () => steps.map((s) => ({
        title: P.stepTitle(s), text: P.describeStep(s), meta: P.stepMeta(s)
      })));
    });
  } finally {
    SG.i18n.setCellLabeler(null);
  }
  record.example = {
    exact: result.exact, attempts: result.attempts, score: result.rating.score,
    compactScores: steps.map((s) => s.table.score), compactChanges: steps.map((s) => s.table.change),
    kinds: steps.map((s) => s.kind), details: views.details.steps.length,
    finalClues: steps[steps.length - 1].args ? steps[steps.length - 1].args.clues : null,
    texts: texts
  };

  const spec = D.spec('easy', model9);
  for (let seed = 1; seed <= 40; seed++) {
    const events = [];
    const r = SG.pipeline.run({ variantId: 'classic9', difficulty: 'easy', seed: seed, trace: 'summary' },
      (e) => { events.push(e); });
    const starts = events.filter((e) => e.i18nKey === 'dig.start');
    const at = starts[starts.length - 1].i18nArgs;
    const verdict = events.filter((e) => /^tune\.(hit|miss|shallow)$/.test(e.i18nKey)).pop();
    const expected = SG.digger.targetPolicy.targetFor(spec, SG.rng.create(seed).fork('dig#' + at.attempt + '.' +
      at.sample));
    record.target.push({
      seed: seed, exact: r.exact, attempt: at.attempt, sample: at.sample, attempts: r.attempts,
      target: r.target, expected: expected, holds: r.exact === true && r.target === expected &&
        verdict.i18nArgs.target === expected && SG.pipeline.toWire(r).target === expected
    });
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { flag: 'wx' });
  console.log('version ' + record.generatorVersion + ' example ' + JSON.stringify(record.example.compactScores) +
    ' details ' + record.example.details + ' clues ' + record.example.finalClues);
  console.log('target holds for seeds ' + record.target.filter((t) => t.holds).map((t) => t.seed + '(' + t.attempt +
    '.' + t.sample + ')').join(' '));
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(String(err && err.stack || err));
    process.exitCode = 2;
  }
}
