#!/usr/bin/env node
'use strict';

/*
 * The offers of the tree against a merged qualification record (task pack classic9-normal-hit-rate, T06). Written by
 * SA-Opus (pack author). File-only: it loads the engine sources of the tree as O/probe.cjs does (the sources of
 * generator/tests/node-runner.js, no patch) and reads the record; it generates, rates and times nothing.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-support.cjs --record=<qualification.json>
 *
 * Compares, for every variant, `difficultySupport` of the registry with the record's `support` (the offered levels
 * that the merge derives from the verdicts of its cells), list for list and in order. Prints
 * `SUPPORT EQUAL <v> variants, <n> cells (<record>)` and exits 0, or one line per differing variant
 * (`DIFFERS <id>: registry [...] record [...] (+<level>: the record offers it, -<level>: only the registry)`) and
 * `SUPPORT DIFFERS <k> of <v> variants: <id> +<level> ...; ...` and exits 1; a usage or input error exits 2.
 */
const fs = require('fs');
const path = require('path');
const probe = require('../probe.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');

function usage(message) {
  const err = new Error(message);
  err.usage = true;
  return err;
}

function parse(argv) {
  const opts = { record: null };
  argv.forEach((arg) => {
    const m = /^--record=(.+)$/.exec(arg);
    if (m) opts.record = m[1];
    else throw usage('unknown argument ' + arg);
  });
  if (!opts.record) throw usage('usage: check-support.cjs --record=<qualification.json>');
  return opts;
}

function main(argv) {
  const opts = parse(argv);
  const file = path.resolve(REPO, opts.record);
  if (!fs.existsSync(file)) throw usage('no record ' + opts.record);
  const record = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const support = record && record.support;
  if (support === null || typeof support !== 'object' || Array.isArray(support)) {
    throw usage(opts.record + ' has no support object');
  }
  const SG = probe.loadEngine([]).SG;
  const registry = {};
  SG.variants.list().forEach((def) => { registry[def.id] = def.difficultySupport.slice(); });
  const ids = Object.keys(support);
  const lines = [];
  const summary = [];
  Object.keys(registry).filter((id) => ids.indexOf(id) === -1).forEach((id) => {
    lines.push('DIFFERS ' + id + ': registered, not in the record');
    summary.push(id + ' (not in the record)');
  });
  ids.forEach((id) => {
    const want = support[id];
    const have = registry[id];
    if (have === undefined) {
      lines.push('DIFFERS ' + id + ': in the record, not registered');
      summary.push(id + ' (not registered)');
      return;
    }
    if (JSON.stringify(have) === JSON.stringify(want)) return;
    const plus = want.filter((l) => have.indexOf(l) === -1).map((l) => '+' + l);
    const minus = have.filter((l) => want.indexOf(l) === -1).map((l) => '-' + l);
    const delta = plus.concat(minus).join(' ') || 'order';
    lines.push('DIFFERS ' + id + ': registry ' + JSON.stringify(have) + ' record ' + JSON.stringify(want) + ' (' +
      delta + ')');
    summary.push(id + ' ' + delta);
  });
  const total = ids.length + Object.keys(registry).filter((id) => ids.indexOf(id) === -1).length;
  if (summary.length === 0) {
    const cells = ids.reduce((n, id) => n + support[id].length, 0);
    console.log('SUPPORT EQUAL ' + ids.length + ' variants, ' + cells + ' cells (' + opts.record + ')');
    return 0;
  }
  lines.forEach((l) => console.log(l));
  console.log('SUPPORT DIFFERS ' + summary.length + ' of ' + total + ' variants: ' + summary.join('; '));
  return 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(err.usage ? err.message : String(err && err.stack || err));
    process.exitCode = 2;
  }
}
