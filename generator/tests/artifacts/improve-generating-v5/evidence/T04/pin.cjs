'use strict';

/*
 * T04: pins the results and the work of the two finned-fish finders on the first two captured classic9 nightmare
 * positions of the boundary list whose finnedSwordfish does work. Run on the entry commit before any edit:
 *
 *   node pin.cjs --source=HEAD --out=<file>
 *
 * Writes { source, positions: [ { positionId, candidates, value, finnedXWing: { finding, work },
 * finnedSwordfish: { finding, work } } ] } (`finding` is JSON.stringify of the Finding or null).
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const loader = require(path.join(root, 'lib', 'load.cjs'));
const instrumentation = require(path.join(root, 'lib', 'instrument.cjs'));
const positionsLib = require(path.join(root, 'lib', 'positions.cjs'));

const USAGE = 'usage: node pin.cjs --source=<HEAD|commit|tree> --out=<file>';
const REQUEST = { variant: 'classic9', level: 'nightmare', seed: 1 };
const WANTED = 2;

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

function runFinder(SG, name, model, position) {
  const seen = [];
  const ctx = SG.techniques.createContext(model, { onPatternWork: function (r) { seen.push(r); } });
  const found = SG.fishSearch[name](model, positionsLib.stateOf(position), ctx);
  if (seen.length !== 1) {
    throw new Error(position.positionId + ' ' + name + ': ' + seen.length + ' observer calls');
  }
  return { finding: found === null ? null : JSON.stringify(found), work: seen[0].work };
}

function main() {
  const opts = argsOf(process.argv.slice(2));
  const loaded = loader.loadEngine({ source: opts.source });
  const SG = loaded.SG;
  const file = JSON.parse(fs.readFileSync(path.join(root, 'manifests', 'boundary-positions.json'), 'utf8')
    .replace(/^\uFEFF/, ''));
  const classic = instrumentation.canonicalJson(SG.classicModel.build(9));
  const picked = [];
  for (const position of file.positions) {
    if (picked.length === WANTED) break;
    if (position.kind !== 'captured' || position.family !== 'fish') continue;
    const r = position.request;
    if (r.variant !== REQUEST.variant || r.level !== REQUEST.level || r.seed !== REQUEST.seed) continue;
    const model = positionsLib.modelOf(SG, position);
    if (instrumentation.canonicalJson(model) !== classic) {
      throw new Error(position.positionId + ': the model is not SG.classicModel.build(9)');
    }
    const finnedXWing = runFinder(SG, 'finnedXWing', model, position);
    const finnedSwordfish = runFinder(SG, 'finnedSwordfish', model, position);
    if (finnedSwordfish.work < 1) continue;
    picked.push({
      positionId: position.positionId,
      candidates: position.candidates,
      value: position.value,
      finnedXWing,
      finnedSwordfish
    });
  }
  if (picked.length < WANTED) {
    throw new Error('only ' + picked.length + ' qualifying positions (need ' + WANTED + ')');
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
