'use strict';

// SA-Opus pack pre-check for T06: the summary of the quick-set records of one run folder of qs-run.ps1 (qs-g/*.json
// and qs-p.json): per record its totals and completeness, then every test that did not pass with its message.
//   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/qs-summary.cjs <run folder>
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
const files = [];
const g = path.join(dir, 'qs-g');
if (fs.existsSync(g)) fs.readdirSync(g).sort().forEach((f) => files.push(path.join(g, f)));
if (fs.existsSync(path.join(dir, 'qs-p.json'))) files.push(path.join(dir, 'qs-p.json'));
let total = 0;
let generator = 0;
const bad = [];
files.forEach((f) => {
  const r = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  const t = r.results;
  total += t.total;
  if (f.indexOf('qs-g') !== -1) generator += t.total;
  console.log(path.basename(f) + ': total ' + t.total + ', passed ' + t.passed + ', failed ' + t.failed + ', skipped ' +
    t.skipped + ', complete ' + r.complete + ', sourceStable ' + r.sourceStable);
  t.tests.filter((x) => x.status !== 'pass').forEach((x) => {
    bad.push(path.basename(f) + ' | ' + x.status + ' | ' + x.fullName + ' :: ' +
      (x.error && x.error.message ? x.error.message.split('\n')[0] : x.reason || ''));
  });
});
console.log('records ' + files.length + '; generator total ' + generator + '; all ' + total + '; not passed ' + bad.length);
bad.forEach((b) => console.log('NOT PASSED ' + b));
