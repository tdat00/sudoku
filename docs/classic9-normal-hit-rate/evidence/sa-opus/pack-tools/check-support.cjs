#!/usr/bin/env node
'use strict';

/*
 * The offers of the tree against a merged qualification record (task pack classic9-normal-hit-rate, T06). Written by
 * SA-Opus (pack author). File-only: it loads the engine sources of the tree as O/probe.cjs does (the sources of
 * generator/tests/node-runner.js, no patch) and reads the record; it generates, rates and times nothing.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-support.cjs --record=<qualification.json>
 *        [--withhold=<variant>/<level>[,<variant>/<level>...]]
 *
 * Compares, for every variant, `difficultySupport` of the registry with the record's `support` (the offered levels
 * that the merge derives from the verdicts of its cells), list for list and in order. Prints
 * `SUPPORT EQUAL <v> variants, <n> cells (<record>)` and exits 0, or one line per differing variant
 * (`DIFFERS <id>: registry [...] record [...] (+<level>: the record offers it, -<level>: only the registry)`) and
 * `SUPPORT DIFFERS <k> of <v> variants: <id> +<level> ...; ...` and exits 1; a usage or input error exits 2.
 * --withhold (ruling T06-SP2, owner decision Q-c9n-pub-2): the named cells, each one the record offers, are taken out
 * of the record's `support` before the comparison (a level withheld by an owner decision), and the line of an equal
 * result becomes `SUPPORT EQUAL <v> variants, <n> cells (<record>; withheld: <variant>/<level>, ...)`, <n> counted
 * after the withholding. A cell that the record does not offer is a usage error. Without it, nothing changes.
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
  const opts = { record: null, withhold: [] };
  argv.forEach((arg) => {
    let m = /^--record=(.+)$/.exec(arg);
    if (m) {
      opts.record = m[1];
      return;
    }
    m = /^--withhold=(.+)$/.exec(arg);
    if (!m) throw usage('unknown argument ' + arg);
    m[1].split(',').forEach((cell) => {
      if (!/^\w+\/\w+$/.test(cell)) throw usage('--withhold: ' + cell + ' is not <variant>/<level>');
      if (opts.withhold.indexOf(cell) !== -1) throw usage('--withhold: ' + cell + ' is named twice');
      opts.withhold.push(cell);
    });
  });
  if (!opts.record) {
    throw usage('usage: check-support.cjs --record=<qualification.json> [--withhold=<variant>/<level>,...]');
  }
  return opts;
}

function main(argv) {
  const opts = parse(argv);
  const file = path.resolve(REPO, opts.record);
  if (!fs.existsSync(file)) throw usage('no record ' + opts.record);
  const record = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const offered = record && record.support;
  if (offered === null || typeof offered !== 'object' || Array.isArray(offered)) {
    throw usage(opts.record + ' has no support object');
  }
  const support = {};
  Object.keys(offered).forEach((id) => { support[id] = offered[id].slice(); });
  opts.withhold.forEach((cell) => {
    const parts = cell.split('/');
    const list = support[parts[0]];
    const at = list ? list.indexOf(parts[1]) : -1;
    if (at === -1) throw usage('--withhold: the record does not offer ' + cell);
    list.splice(at, 1);
  });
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
    const withheld = opts.withhold.length > 0 ? '; withheld: ' + opts.withhold.join(', ') : '';
    console.log('SUPPORT EQUAL ' + ids.length + ' variants, ' + cells + ' cells (' + opts.record + withheld + ')');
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
