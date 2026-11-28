// SA-Opus scratch check (Q-IG5-11, 2026-11-28): the tier techniques and bands of nightmare, hell1 and hell2 on the
// current tree, read as T21 reads it (`spec(level, null)`; nothing generated). Run from Q:\git\sudoku: node docs/improve-generating/evidence/sa-opus/t21-hell1/tier-probe.cjs
'use strict';
const path = require('path');
const { loadEngine } = require(path.join('Q:\\git\\sudoku', 'generator', 'tests', 'artifacts', 'improve-generating-v5',
  'lib', 'load.cjs'));
const loaded = loadEngine({ source: 'tree' });
const SG = loaded && loaded.SG ? loaded.SG : globalThis.SG;
['nightmare', 'hell1', 'hell2'].forEach((lv) => {
  const s = SG.difficulty.spec(lv, null); // the bands are global; hell1 is not offered by any variant
  console.log(lv + ': min ' + s.min + ', max ' + s.max + ', tier ' + JSON.stringify(s.tierTechniques));
});
