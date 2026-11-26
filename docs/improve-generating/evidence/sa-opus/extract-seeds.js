const fs = require('fs');
const j = require('../../../difficulty-v3/evidence/MS18c/merge/qualification-v3.json');
const want = ['classic9/nightmare','classic9/hell1','jigsaw9/nightmare','jigsaw9/expert','greaterThan/nightmare','greaterThan/normal','greaterThan/expert','mega16/nightmare','sohei/nightmare','samurai/nightmare','samurai/hell2','killer/hell2','killer/nightmare','diagonalX/expert','hyper/nightmare','butterfly/nightmare','mega16/expert'];
const out = {};
for (const c of j.cells) {
  const key = c.variant + '/' + c.level;
  if (!want.includes(key)) continue;
  const reqs = c.requests.map(r => ({ i: r.index, seed: r.seed, ms: r.ms, hit: r.hit, exact: r.exact, achieved: r.achieved, score: r.score, approximate: r.approximate }));
  const sorted = reqs.slice().sort((a, b) => a.ms - b.ms);
  out[key] = { attempts: c.attempts, summary: c.summary, sorted: sorted };
}
fs.writeFileSync(__dirname + '/ms18c-target-cells.json', JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n');
const audit = { 'classic9/nightmare': [3781267577, 462826589], 'jigsaw9/nightmare': [3236444067, 955232336], 'greaterThan/nightmare': [743661144, 676550668], 'mega16/nightmare': [2403627244], 'sohei/nightmare': [4010337793], 'killer/nightmare': [617313647], 'killer/hell2': [2090100668], 'classic9/hell1': [3777041142] };
for (const k of Object.keys(audit)) {
  const s = out[k] ? out[k].sorted : (j.cells.find(c => c.variant + '/' + c.level === k).requests.slice().sort((a,b)=>a.ms-b.ms).map(r=>({i:r.index,seed:r.seed,ms:r.ms,exact:r.exact})));
  for (const seed of audit[k]) {
    const rank = s.findIndex(r => r.seed === seed);
    console.log(k, seed, 'rank', rank, 'of', s.length, rank >= 0 ? JSON.stringify(s[rank]) : 'NOT FOUND');
  }
}
for (const k of Object.keys(out)) {
  const s = out[k].sorted; const n = s.length;
  console.log(k, 'att', out[k].attempts, 'n', n, 'p50', out[k].summary.p50, 'p95', out[k].summary.p95, 'max', out[k].summary.max, 'hits', out[k].summary.hits, 'slowest3', s.slice(-3).map(r => r.seed + ':' + Math.round(r.ms)).join(' '));
}
