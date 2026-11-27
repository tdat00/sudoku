const fs = require('fs'); const path = require('path');
const H = path.resolve('generator/tests/artifacts/improve-generating-v5');
const corpus = JSON.parse(fs.readFileSync(path.join(H, 'manifests/corpus.json'), 'utf8'));
const exp = {};
for (const r of corpus.requests) exp[r.variant + '/' + r.level + '/' + r.seed] = r;
const rows = [];
for (const f of fs.readdirSync(path.join(H, 'baseline/e0'))) {
  const j = JSON.parse(fs.readFileSync(path.join(H, 'baseline/e0', f), 'utf8'));
  for (const r of j.requests) {
    const k = r.key.variant + '/' + r.key.level + '/' + r.key.seed;
    const e = exp[k];
    rows.push({ k, e0: r.diagnostics.wallMs, ms: e ? e.expectedMs : null, src: e ? e.sources.join('+') : '?', shard: f });
  }
}
rows.sort((a, b) => b.e0 - a.e0);
let se = 0, sm = 0, n = 0;
for (const r of rows.slice(0, 16)) console.log(r.k.padEnd(38), String(r.ms === null ? '-' : (r.ms / 1000).toFixed(1)).padStart(7), (r.e0 / 1000).toFixed(1).padStart(7), r.ms ? (r.e0 / r.ms).toFixed(2) : '', r.src);
for (const r of rows) if (r.ms) { se += r.e0; sm += r.ms; n++; }
console.log('with expectedMs', n, 'of', rows.length, 'sum expected', (sm / 1000).toFixed(1), 'sum e0', (se / 1000).toFixed(1), 'ratio', (se / sm).toFixed(2));
const big = rows.filter((r) => r.ms && r.ms > 10000);
let a = 0, b = 0; for (const r of big) { a += r.e0; b += r.ms; }
console.log('requests > 10 s expected:', big.length, 'ratio', (a / b).toFixed(2));
