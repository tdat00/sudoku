'use strict';

// Read-only check for the T08 pin (pack author, after the T04 ruling): the W of SG.alsPatterns.findXz on the classic9
// als positions that T08 step 1 may pin, at HEAD. No timing, no generation. Run from the repository root:
//   node docs/improve-generating/evidence/sa-opus/pack-tools/check-t08-pin.cjs

const fs = require('fs');
const path = require('path');

const H = path.resolve(__dirname, '..', '..', '..', '..', '..', 'generator', 'tests', 'artifacts', 'improve-generating-v5');
const { loadEngine } = require(path.join(H, 'lib', 'load.cjs'));
const positions = require(path.join(H, 'lib', 'positions.cjs'));

const { SG, identity } = loadEngine({ source: 'HEAD' });
const file = JSON.parse(fs.readFileSync(path.join(H, 'manifests', 'boundary-positions.json'), 'utf8'));
const classic = JSON.stringify(SG.classicModel.build(9), function (k, v) {
  return ArrayBuffer.isView(v) ? Array.from(v) : v;
});
console.log('source ' + identity.commit);
['classic9.nightmare.1.als.1', 'als.sdc-base'].forEach(function (id) {
  const p = file.positions.find(function (x) { return x.positionId === id; });
  const built = positions.build(SG, p);
  const sameModel = JSON.stringify(built.model, function (k, v) {
    return ArrayBuffer.isView(v) ? Array.from(v) : v;
  }) === classic;
  const run = function (opts) {
    const seen = [];
    const ctx = SG.techniques.createContext(built.model, { onPatternWork: function (r) { seen.push(r); } });
    const state = { candidates: Int32Array.from(built.state.candidates), value: Int32Array.from(built.state.value),
      unsolvedCount: built.state.unsolvedCount };
    const finding = SG.alsPatterns.findXz(built.model, state, ctx, opts);
    return { finding: finding === null ? null : 'non-null', record: seen[seen.length - 1] || null };
  };
  const free = run(undefined);
  const w = free.record === null ? 0 : free.record.work;
  const cut = w >= 1 ? run({ workLimit: w - 1 }) : null;
  console.log(id + ': classic9 model ' + sameModel + ', W ' + w + ', finding ' + free.finding + ', cut capHit ' +
    (cut === null || cut.record === null ? 'n/a' : cut.record.capHit));
});
