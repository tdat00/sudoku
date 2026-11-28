'use strict';
// SA-Opus: plain (uninstrumented) timing of MS18c requests, main context, optionally with prototype patches.
// Usage: node plain-time.js [--patch=<names>] [--twice] <variant/level:seed> [...]
// (The first calibration logs plain-c9.txt / plain-c9-global.txt came from an earlier form of this script:
// a vm.createContext sandbox against the main context, each request run twice.)
const { load, puzzleText, sha, offerLevel } = require('./lib/engine.js');
const { patchesOf } = require('./lib/patches.js');

const args = process.argv.slice(2);
const patchName = (args.find((a) => a.startsWith('--patch=')) || '--patch=none').slice(8);
const twice = args.includes('--twice');
const items = args.filter((a) => !a.startsWith('--'));
const outArg = args.find((a) => a.startsWith('--out='));
const lines = [];
const { SG } = load({ global: true, patches: patchesOf(patchName) });
for (const item of items) {
  const [key, seedText] = item.split(':');
  const [variant, level] = key.split('/');
  offerLevel(SG, variant, level);
  const times = [];
  let r = null;
  for (let k = 0; k < (twice ? 2 : 1); k++) {
    const t0 = performance.now();
    r = SG.pipeline.run({ variantId: variant, difficulty: level, seed: Number(seedText), trace: 'off' }, null);
    times.push(+(performance.now() - t0).toFixed(1));
  }
  const line = JSON.stringify({ key, seed: Number(seedText), patch: patchName, ms: times, attempts: r.attempts,
    exact: r.exact, timings: Object.fromEntries(Object.entries(r.timings).map(([k, v]) => [k, Math.round(v)])),
    puzzle: sha(puzzleText(r)) });
  console.log(line);
  lines.push(line);
  if (outArg) require('fs').writeFileSync(outArg.slice(6), lines.join('\r\n') + '\r\n');
}
