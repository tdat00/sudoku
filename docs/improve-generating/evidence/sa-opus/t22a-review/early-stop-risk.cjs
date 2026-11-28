// SA-Opus scratch check (T22a review, Q-IG5-12, 2026-11-28): the early-stop risk of qualification.json. For every
// cell of the MS18c record that stopped before a complete cohort, the per-request mean time, the cell's bound in the
// manifest, and the projected cell time (mean x 40 / 4 jobs, and mean x 100 / 4) if the final source let it run a
// complete first round, or a second round. File-only. Run from Q:\git\sudoku:
//   node docs/improve-generating/evidence/sa-opus/t22a-review/early-stop-risk.cjs
'use strict';
const fs = require('fs');
const rec = JSON.parse(fs.readFileSync('docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json', 'utf8'));
const man = JSON.parse(fs.readFileSync('generator/tests/artifacts/improve-generating-v5/manifests/qualification.json',
  'utf8'));
const bound = {};
man.families.forEach((f) => { bound[f.id] = f.boundSecondsPerInvocation; });
const rows = [];
const reasons = {};
for (const c of rec.cells) {
  const s = c.summary;
  const n = c.requests.length;
  const ms = c.requests.reduce((a, r) => a + r.ms, 0);
  const early = s.stopped !== null && s.stopped !== undefined;
  if (!early) continue;
  const key = typeof s.stopped === 'string' ? s.stopped : JSON.stringify(s.stopped);
  reasons[key] = (reasons[key] || 0) + 1;
  const mean = ms / n;
  const b = bound['Q-' + c.variant + '-' + c.level];
  rows.push({ cell: c.variant + '/' + c.level, n, hits: s.hits, stopped: key, mean: mean / 1000, bound: b,
    at40: mean * 40 / 4 / 1000, at100: mean * 100 / 4 / 1000 });
}
console.log('early-stopped cells: ' + rows.length + ' of ' + rec.cells.length + '; stop reasons ' + JSON.stringify(reasons));
const over = (k, lim) => rows.filter((r) => r[k] > lim);
const extra = (k) => rows.reduce((a, r) => a + Math.max(0, Math.min(r[k], 540) - r.bound), 0);
console.log('a complete first round (40): ' + over('at40', 0).filter((r) => r.at40 > r.bound).length +
  ' cells above their bound, extra ' + Math.round(extra('at40')) + ' s (capped at 540 s each); ' +
  over('at40', 540).length + ' above 540 s: ' + over('at40', 540).map((r) => r.cell).join(', '));
console.log('a second round (100): ' + rows.filter((r) => r.at100 > r.bound).length + ' cells above their bound, extra ' +
  Math.round(extra('at100')) + ' s (capped at 540 s each); ' + over('at100', 540).length + ' above 540 s');
const hitRows = rows.filter((r) => r.hits > 0);
console.log('early-stopped cells with at least one hit in MS18c: ' + hitRows.length);
rows.sort((a, b) => b.at40 - a.at40);
console.log('the ten largest projected first rounds:');
rows.slice(0, 10).forEach((r) => console.log('  ' + r.cell + ': n ' + r.n + ', hits ' + r.hits + ', stopped ' +
  r.stopped + ', mean ' + r.mean.toFixed(2) + ' s, bound ' + r.bound + ' s, at 40 ' + r.at40.toFixed(0) +
  ' s, at 100 ' + r.at100.toFixed(0) + ' s'));
// An assumption, not an established fact: Hell 1 cells stop again on misses or on time as in MS18c. T21 found no exact
// Hell 1 in 15 fresh requests of three variants (classic9, diagonalX, samurai), which does not establish it for the 15
// Hell 1 cells. Under it, a cell that stops on misses (more than 10 among the first 40, with up to 3 more requests
// already started by the 4 jobs) runs at most 14 requests.
const hell = rows.filter((r) => /\/hell1$/.test(r.cell));
const rest = rows.filter((r) => !/\/hell1$/.test(r.cell));
const at14 = (r) => Math.min(r.mean, 120) * 14 / 4;
console.log('hell1 cells: ' + hell.length + '; at 14 requests: ' + hell.filter((r) => at14(r) > r.bound).length +
  ' above their bound, extra ' + Math.round(hell.reduce((a, r) => a + Math.max(0, at14(r) - r.bound), 0)) +
  ' s; largest ' + Math.round(Math.max(...hell.map(at14))) + ' s; above 540 s: ' + hell.filter((r) => at14(r) > 540).length);
console.log('other early-stopped cells: ' + rest.length + ' (' + rest.filter((r) => r.stopped === 'misses').length +
  ' on misses, ' + rest.filter((r) => r.stopped === 'time').length + ' on time)');
console.log('  at 40: ' + rest.filter((r) => r.at40 > r.bound).length + ' above their bound, extra ' +
  Math.round(rest.reduce((a, r) => a + Math.max(0, Math.min(r.at40, 540) - r.bound), 0)) + ' s; above 540 s: ' +
  rest.filter((r) => r.at40 > 540).map((r) => r.cell + ' ' + Math.round(r.at40) + ' s').join(', '));
console.log('  at 100: ' + rest.filter((r) => r.at100 > r.bound).length + ' above their bound, extra ' +
  Math.round(rest.reduce((a, r) => a + Math.max(0, Math.min(r.at100, 540) - r.bound), 0)) + ' s; above 540 s: ' +
  rest.filter((r) => r.at100 > 540).map((r) => r.cell + ' ' + Math.round(r.at100) + ' s').join(', '));
rest.sort((a, b) => b.at40 - a.at40);
console.log('  the eight largest at 40:');
rest.slice(0, 8).forEach((r) => console.log('    ' + r.cell + ': n ' + r.n + ', hits ' + r.hits + ', stopped ' +
  r.stopped + ', mean ' + r.mean.toFixed(2) + ' s, bound ' + r.bound + ' s, at 40 ' + r.at40.toFixed(0) +
  ' s, at 100 ' + r.at100.toFixed(0) + ' s'));
// The allowance in the manifest's cell order (check-list 4.5: an overrun that ends before 540 s keeps its result and
// counts in full; a cell is admitted only while the remainder covers its bound). Scenario A: every cell takes its
// MS18c time; scenario B: every early-stopped cell other than Hell 1 completes a first round of 40, and every Hell 1
// cell takes 14 requests, at their MS18c per-request times (capped at 120 s).
function simulate(name, timeOf) {
  let used = 0;
  let refused = null;
  let overBound = 0;
  const fileOnly = man.families.filter((f) => !/^Q-.+-.+$/.test(f.id) || f.id === 'Q-merge');
  const reserveForFileOnly = 480;
  for (const f of man.families) {
    if (f.locked !== true) continue;
    const remainder = man.totalBoundSeconds - reserveForFileOnly - used;
    if (refused === null && f.boundSecondsPerInvocation > remainder) refused = f.id + ' (remainder ' + Math.round(remainder) + ' s)';
    const sec = Math.min(540, timeOf(f));
    if (sec > f.boundSecondsPerInvocation) overBound++;
    used += sec;
  }
  console.log(name + ': cells use ' + Math.round(used) + ' s of the ' + (man.totalBoundSeconds - 480) +
    ' s of cell bounds; cells above their own bound ' + overBound + '; first refusal for want of allowance: ' +
    (refused === null ? 'none' : refused));
}
const recByKey = {};
rec.cells.forEach((c) => { recByKey['Q-' + c.variant + '-' + c.level] = c; });
const measured = (f) => f.measuredUnitSeconds;
const stressed = (f) => {
  const c = recByKey[f.id];
  const s = c.summary;
  if (s.stopped === null || s.stopped === undefined) return f.measuredUnitSeconds;
  const n = c.requests.length;
  const mean = c.requests.reduce((a, r) => a + r.ms, 0) / n / 1000;
  if (c.level === 'hell1') return Math.min(mean, 120) * 14 / 4;
  return Math.max(f.measuredUnitSeconds, mean * 40 / 4);
};
simulate('scenario A (MS18c times)', measured);
simulate('scenario B (early-stopped cells run further)', stressed);
// The bound rule against MS18c's own wall time per cell (`shards[].seconds`, one shard per cell): which cells would
// have run past their bound already in MS18c, and the ratio of the wall time to the measured unit.
const shardOf = {};
rec.shards.forEach((s) => { s.cells.forEach((c) => { shardOf['Q-' + c.replace('/', '-')] = s.seconds; }); });
let wallSum = 0;
let unitSum = 0;
const past = [];
let maxRatio = 0;
for (const f of man.families.filter((x) => x.locked === true)) {
  const wall = shardOf[f.id];
  wallSum += wall;
  unitSum += f.measuredUnitSeconds;
  if (f.measuredUnitSeconds > 5) maxRatio = Math.max(maxRatio, wall / f.measuredUnitSeconds);
  if (wall > f.boundSecondsPerInvocation) past.push(f.id + ' ' + wall + ' s > ' + f.boundSecondsPerInvocation + ' s');
}
console.log('MS18c wall per cell: sum ' + wallSum + ' s against measured units ' + Math.round(unitSum) + ' s (ratio ' +
  (wallSum / unitSum).toFixed(2) + '; largest ratio of a cell above 5 s: ' + maxRatio.toFixed(2) + '); cells whose MS18c' +
  ' wall time is above their bound: ' + (past.length === 0 ? 'none' : past.join(', ')));
const top = man.families.filter((x) => x.locked === true).map((f) => ({ id: f.id, wall: shardOf[f.id],
  bound: f.boundSecondsPerInvocation })).sort((a, b) => b.wall - a.wall).slice(0, 6);
console.log('largest MS18c wall times: ' + top.map((x) => x.id + ' ' + x.wall + '/' + x.bound + ' s').join(', '));
// Scenarios A and B again in wall time: each cell's projected unit times its own MS18c ratio of wall time to measured
// unit (at least 1), so the per-cell start-up and the uneven last jobs are counted.
const ratioOf = (f) => Math.max(1, shardOf[f.id] / Math.max(f.measuredUnitSeconds, 0.001));
simulate('scenario A in MS18c wall time', (f) => shardOf[f.id]);
simulate('scenario B in wall time', (f) => stressed(f) * Math.min(ratioOf(f), 3));
// Scenario C, the one quoted in Q-IG5-12: wall time; every cell other than an early-stopped one, and every Hell 1
// cell, takes its MS18c wall time (for Hell 1 this assumes MS18c's stopping and times, which T21's three variants and
// fresh seeds do not establish); each of the 39 other early-stopped cells completes a first round of 40 at its MS18c
// request time and wall ratio. It is not an upper bound: source variance, tails and imbalance can also take a first
// round past 540 s.
const scenarioC = (f) => {
  const c = recByKey[f.id];
  if (c.summary.stopped === null || c.summary.stopped === undefined || c.level === 'hell1') return shardOf[f.id];
  const mean = c.requests.reduce((a, r) => a + r.ms, 0) / c.requests.length / 1000;
  return Math.max(shardOf[f.id], Math.min(mean, 120) * 40 / 4 * Math.min(ratioOf(f), 3));
};
simulate('scenario C (wall; other early-stopped cells complete 40)', scenarioC);
const killedC = man.families.filter((f) => f.locked === true && scenarioC(f) >= 540).map((f) => f.id);
const overC = man.families.filter((f) => f.locked === true && scenarioC(f) > f.boundSecondsPerInvocation)
  .map((f) => f.id + ' ' + Math.round(scenarioC(f)) + '/' + f.boundSecondsPerInvocation);
console.log('scenario C: at or above 540 s: ' + (killedC.length ? killedC.join(', ') : 'none') + '; above their bound: ' +
  overC.join(', '));
// Option (c) of Q-IG5-12: re-priced bounds for the 39 early-stopped cells other than Hell 1, on a complete first
// round of 40 at their MS18c request times (the same rule, min(540, ceil(unit * 1.5 + 30))).
let more = 0;
let capped = 0;
rest.forEach((r) => {
  const nb = Math.min(540, Math.ceil(r.at40 * 1.5 + 30));
  if (nb === 540) capped++;
  more += Math.max(0, nb - r.bound);
});
console.log('option (c): the 39 cells re-priced on a first round of 40 add ' + more + ' s to the total (' +
  (man.totalBoundSeconds + more) + ' s); bounds at the 540 s ceiling: ' + capped);
// The pooled gate of T22b (SA-Astra's finding 1 on Q-IG5-12): unused allowances are pooled within the approved
// total; before each cell the remainder must cover the cell's full 540 s ceiling plus the bounds of the file-only
// invocations still to come (the second identity check 60 s, the merge 300 s, the orchestrator's check 60 s); every
// actual second is charged (here the first identity check is charged 2 s). The smallest slack over the 135 cells
// says how far the run is from a stop for an amendment.
function gate(name, timeOf) {
  const fileOnlyLeft = 60 + 300 + 60;
  let used = 2;
  let minSlack = Infinity;
  let at = null;
  let refused = null;
  for (const f of man.families) {
    if (f.locked !== true) continue;
    const slack = man.totalBoundSeconds - used - (540 + fileOnlyLeft);
    if (slack < minSlack) { minSlack = slack; at = f.id; }
    if (slack < 0 && refused === null) refused = f.id;
    used += Math.min(540, timeOf(f));
  }
  console.log(name + ': cells and the first identity check use ' + Math.round(used) + ' s; smallest slack before a' +
    ' cell ' + Math.round(minSlack) + ' s (before ' + at + '); first stop for an amendment: ' +
    (refused === null ? 'none' : refused));
}
gate('pooled gate, scenario A (MS18c wall)', (f) => shardOf[f.id]);
gate('pooled gate, scenario C', scenarioC);
