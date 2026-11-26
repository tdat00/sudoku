// Finding 7 / Neon Experiment 4: the Hell 1 window under the frozen rating-v3 weights (SG.difficulty.breakdown).
const { load } = require('./lib/engine.js');
const { SG } = load();
const D = SG.difficulty;
console.log('hell1 band', JSON.stringify(D.bandOf('hell1')), 'tier(hell1, classic9 model)', JSON.stringify(D.tierTechniques('hell1', null)));
const lines = [];
for (const [board, E] of [['classic9', 55], ['mega16', 180], ['samurai', 250]]) {
  const one = D.breakdown({ nishioDeep: 1 }, E);
  let lo = 0, hi = 10000;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (D.breakdown({ nishioDeep: 1, nakedSingle: mid }, E).score < 3600) lo = mid; else hi = mid - 1; }
  const two = D.breakdown({ nishioDeep: 2 }, E).score;
  const mix = D.breakdown({ nishioDeep: 1, nishio: 1, hiddenQuad: 1 }, E).score;
  const fcl = D.breakdown({ nishioDeep: 1, forcingChainLong: 1 }, E).score;
  const fc2 = D.breakdown({ nishioDeep: 1, forcingChain: 1, alsXz: 0 }, E).score;
  const line = board + ' E=' + E + ' V=' + one.empty.toFixed(1) + ' 1xND=' + one.score + ' maxWother=' + lo +
    ' 2xND=' + two + ' ND+nishio+300=' + mix + ' ND+fcL=' + fcl + ' ND+fc=' + fc2;
  lines.push(line);
  console.log(line);
}
