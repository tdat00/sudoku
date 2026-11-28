'use strict';

/*
 * T08: pins the Finding and the observer record of SG.alsPatterns.findXz, free and cut at the work limit W - 1, on
 * two classic9 positions of the boundary list: classic9.nightmare.1.als.1 (captured) and als.sdc-base (fixed).
 * Run on the entry commit before any edit:
 *
 *   node pin.cjs --source=HEAD --out=<file>
 *
 * Writes { source, positions: [ { positionId, candidates, value, free: { finding, record },
 * cut: { finding, record } } ] } (`finding` is JSON.stringify of the Finding or null, `record` is the record of the
 * observer).
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const loader = require(path.join(root, 'lib', 'load.cjs'));
const instrumentation = require(path.join(root, 'lib', 'instrument.cjs'));
const positionsLib = require(path.join(root, 'lib', 'positions.cjs'));

const USAGE = 'usage: node pin.cjs --source=<HEAD|commit|tree> --out=<file>';
const WANTED = ['classic9.nightmare.1.als.1', 'als.sdc-base'];

function argsOf(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--(source|out)=(.+)$/.exec(arg);
    if (m === null) throw new Error('unknown argument: ' + arg + '\n' + USAGE);
    opts[m[1]] = m[2];
  }
  if (opts.source === undefined || opts.out === undefined) throw new Error(USAGE);
  return opts;
}

function runFinder(SG, position, finderOptions) {
  const built = positionsLib.build(SG, position);
  const seen = [];
  const ctx = SG.techniques.createContext(built.model, { onPatternWork: function (r) { seen.push(r); } });
  const found = SG.alsPatterns.findXz(built.model, built.state, ctx, finderOptions);
  if (seen.length !== 1) throw new Error(position.positionId + ': ' + seen.length + ' observer calls');
  return { finding: found === null ? null : JSON.stringify(found), record: seen[0] };
}

function main() {
  const opts = argsOf(process.argv.slice(2));
  const loaded = loader.loadEngine({ source: opts.source });
  const SG = loaded.SG;
  positionsLib.loadFixtures(opts.source);
  const file = JSON.parse(fs.readFileSync(path.join(root, 'manifests', 'boundary-positions.json'), 'utf8')
    .replace(/^\uFEFF/, ''));
  const classic = instrumentation.canonicalJson(SG.classicModel.build(9));
  const picked = [];
  for (const id of WANTED) {
    const position = file.positions.find(function (p) { return p.positionId === id; });
    if (position === undefined) throw new Error('no position ' + id);
    const built = positionsLib.build(SG, position);
    if (instrumentation.canonicalJson(built.model) !== classic) {
      throw new Error(id + ': the model is not SG.classicModel.build(9)');
    }
    const free = runFinder(SG, position, undefined);
    const work = free.record.work;
    if (!(work >= 1)) throw new Error(id + ': work ' + work + ' (need at least 1)');
    const cut = runFinder(SG, position, { workLimit: work - 1 });
    picked.push({
      positionId: id,
      candidates: Array.from(built.state.candidates),
      value: Array.from(built.state.value),
      free,
      cut
    });
  }
  const out = path.resolve(opts.out);
  const text = JSON.stringify({ source: loaded.identity, positions: picked }, null, 2);
  fs.writeFileSync(out, Buffer.from(text.replace(/\n/g, '\r\n') + '\r\n', 'utf8'));
  process.stdout.write('pinned ' + picked.length + ' positions\n');
}

try {
  main();
} catch (err) {
  process.stderr.write(String(err && err.message ? err.message : err) + '\n');
  process.exit(2);
}
