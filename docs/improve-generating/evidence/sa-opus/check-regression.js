const fs = require('fs');
const src = fs.readFileSync('../../../../generator/tests/fixtures/regression.js', 'utf8');
const B = JSON.parse(fs.readFileSync('' + (process.argv[2] || 'logs/ab-n1-B.json') + '', 'utf8'));
const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946];
for (const r of B) {
  const re = new RegExp("'" + r.key.replace('/', '\\/') + "': \\[([^\\]]*)\\]");
  const m = re.exec(src);
  if (!m) continue;
  const hashes = m[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  const idx = SEEDS.indexOf(r.seed);
  console.log(r.key, r.seed, 'fixture', hashes[idx], 'B', r.regressionHash, hashes[idx] === undefined ? 'NOT-PINNED (seed outside the 20 regression seeds)' : hashes[idx] === r.regressionHash ? 'MATCH' : 'DIFFERENT');
}
