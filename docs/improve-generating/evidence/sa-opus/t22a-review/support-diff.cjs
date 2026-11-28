const fs = require('fs');
const path = require('path');
const { loadEngine } = require(path.join('Q:\\git\\sudoku', 'generator', 'tests', 'artifacts', 'improve-generating-v5', 'lib', 'load.cjs'));
const loaded = loadEngine({ source: 'tree' });
const SG = loaded && loaded.SG ? loaded.SG : globalThis.SG;
const rec = JSON.parse(fs.readFileSync('generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json', 'utf8'));
const LEVELS = SG.difficulty.LEVELS;
console.log('record.support keys: ' + (rec.support ? Object.keys(rec.support).slice(0, 3).join(',') + '... (' + Object.keys(rec.support).length + ')' : 'none'));
console.log('record.support sample: ' + JSON.stringify(rec.support && rec.support[Object.keys(rec.support)[0]]));
const ids = SG.variants.list ? SG.variants.list().map((v) => (typeof v === 'string' ? v : v.id)) : Object.keys(rec.support);
let current = 0; let offeredNow = 0;
const adds = []; const removes = [];
for (const id of ids) {
  const def = SG.variants.get(id);
  const sup = def.difficultySupport || def.levels || null;
  const list = Array.isArray(sup) ? sup : (sup && sup.levels) || [];
  current += list.length;
  for (const lv of LEVELS) {
    const cell = rec.cells.find((c) => c.variant === id && c.level === lv);
    const offered = cell && cell.summary.verdict === 'offered';
    if (offered) offeredNow++;
    const has = list.indexOf(lv) !== -1;
    if (offered && !has) adds.push(id + '/' + lv);
    if (!offered && has) removes.push(id + '/' + lv);
  }
}
console.log('variants ' + ids.length + '; current support cells ' + current + '; record offered ' + offeredNow);
console.log('add: ' + adds.join(', '));
console.log('remove: ' + (removes.length ? removes.join(', ') : 'none'));
const k = rec.cells.filter((c) => c.variant === 'killer' && (c.level === 'hard' || c.level === 'expert')).map((c) => c.level + ' ' + c.summary.verdict + ' hits ' + c.summary.hits + '/' + c.summary.n + ' p95 ' + c.summary.p95 + ' budget ' + c.budget + ' stopped ' + c.summary.stopped);
console.log('killer hard/expert in record: ' + k.join('; '));
