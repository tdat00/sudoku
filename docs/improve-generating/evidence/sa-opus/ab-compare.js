'use strict';
// SA-Opus: compares two ab-run.js outputs (reference and prototype) item by item: every field of `same`
// must be equal; reports the wall-time ratio. Usage: node ab-compare.js <A.json> <B.json>
const fs = require('fs');

function read(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function diff(a, b, where, out) {
  if (typeof a !== typeof b || (a === null) !== (b === null) || Array.isArray(a) !== Array.isArray(b)) {
    out.push(where + ': ' + JSON.stringify(a) + ' vs ' + JSON.stringify(b));
    return;
  }
  if (a !== null && typeof a === 'object') {
    const keys = new Set(Object.keys(a).concat(Object.keys(b)));
    keys.forEach((k) => diff(a[k], b[k], where + '.' + k, out));
    return;
  }
  if (a !== b) out.push(where + ': ' + JSON.stringify(a) + ' vs ' + JSON.stringify(b));
}

const fieldsArg = process.argv.find((a) => a.startsWith('--fields='));
const fields = fieldsArg ? fieldsArg.slice(9).split(',') : null;
function pick(s) { return fields ? Object.fromEntries(fields.map((f) => [f, s[f]])) : s; }
const A = read(process.argv[2]);
const Braw = read(process.argv[3]);
const byId = new Map(Braw.map((b) => [b.key + ':' + b.seed, b]));
const B = A.map((a) => byId.get(a.key + ':' + a.seed)).filter(Boolean);
const Aused = A.filter((a) => byId.has(a.key + ':' + a.seed));
let equal = 0;
let sumA = 0;
let sumB = 0;
let logRatio = 0;
Aused.forEach((a, i) => {
  const b = B[i];
  const out = [];
  if (!b || a.key !== b.key || a.seed !== b.seed) out.push('item mismatch');
  else diff(pick(a.same), pick(b.same), 'same', out);
  if (out.length === 0) equal++;
  sumA += a.wallMs;
  sumB += b ? b.wallMs : 0;
  const ratio = b ? a.wallMs / b.wallMs : NaN;
  logRatio += Math.log(ratio);
  console.log((out.length === 0 ? 'EQUAL ' : 'DIFFER') + ' ' + a.key + ':' + a.seed + ' A ' + a.wallMs + ' ms, B ' +
    (b ? b.wallMs : '?') + ' ms, A/B ' + ratio.toFixed(2) + ' checks ' + a.same.checks +
    (out.length ? '\n  ' + out.slice(0, 8).join('\n  ') : ''));
});
console.log('equal ' + equal + ' of ' + Aused.length + '; total A ' + sumA.toFixed(0) + ' ms, B ' + sumB.toFixed(0) +
  ' ms, ratio of totals ' + (sumA / sumB).toFixed(2) + ', geometric mean of ratios ' +
  Math.exp(logRatio / Aused.length).toFixed(2));
