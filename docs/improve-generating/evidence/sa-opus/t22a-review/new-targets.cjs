const fs = require('fs');
const rec = JSON.parse(fs.readFileSync('generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json', 'utf8'));
const LEVELS = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell1', 'hell2'];
// current PERF_TARGETS (perf-helper.js at HEAD), read by evaluating the fixture in a sandbox
const vm = require('vm');
const ctx = { self: undefined, globalThis: undefined };
ctx.globalThis = ctx; ctx.SG = { variants: { has: () => false, get: () => ({}) } };
vm.createContext(ctx);
const src = fs.readFileSync('generator/tests/fixtures/perf-helper.js', 'utf8');
const m = /var PERF_TARGETS = (\{[\s\S]*?\n  \});/.exec(src);
const rowFn = 'function row() { var r = {}; Array.prototype.slice.call(arguments).forEach(function (ms, i) { if (ms !== null) r[L[i]] = ms; }); return r; }';
const T = vm.runInNewContext('var L = ' + JSON.stringify(LEVELS) + '; ' + rowFn + ' (' + m[1] + ')');
const adds = [['greaterThan', 'normal'], ['greaterThan', 'expert'], ['mega16', 'nightmare'], ['jigsaw9', 'nightmare'],
  ['sohei', 'nightmare'], ['samurai', 'hell2']];
// global level order: process by level index, then variant order of PERF_TARGETS
const order = adds.slice().sort((a, b) => LEVELS.indexOf(a[1]) - LEVELS.indexOf(b[1]) || Object.keys(T).indexOf(a[0]) - Object.keys(T).indexOf(b[0]));
const sel = JSON.parse(JSON.stringify(T));
for (const [v, lv] of order) {
  const c = rec.cells.find((x) => x.variant === v && x.level === lv);
  const q = c.summary.p95;
  const before = LEVELS[LEVELS.indexOf(lv) - 1];
  const prev = sel[v][before] !== undefined ? sel[v][before] : 0;
  const target = Math.min(c.budget, Math.max(prev, Math.ceil(3 * q)));
  sel[v][lv] = target;
  console.log(v + '/' + lv + ': q ' + q + ' ms (hits ' + c.summary.hits + '/' + c.summary.n + ', p50 ' + c.summary.p50 + ', max ' + c.summary.max + '), budget ' + c.budget + ', level before ' + before + ' target ' + (sel[v][before] !== undefined ? sel[v][before] : 'none -> 0') + ', ceil(3q) ' + Math.ceil(3 * q) + ' => ' + target);
}
// retained offered cells whose new p95 exceeds their kept target (informational: kept unchanged, no cascade)
const over = [];
for (const c of rec.cells) {
  const t = T[c.variant] && T[c.variant][c.level];
  if (c.summary.verdict === 'offered' && t !== undefined && c.summary.p95 > t) over.push(c.variant + '/' + c.level + ' p95 ' + Math.round(c.summary.p95) + ' > target ' + t);
}
console.log('retained offered cells with p95 above their target (kept, no refit): ' + (over.length ? over.join('; ') : 'none'));
