'use strict';
// SA-Opus pack check (read-only): applies the anchor rule of T02a step 2 to the probe table at 372112c8.
const fs = require('fs'); const cp = require('child_process');
const md = fs.readFileSync('tasks/improve-generating-v5/T02a-harness-loader-recorder.md', 'utf8').split(/\r?\n/);
const rows = md.filter((l) => /^ {3}\| `[a-z]+\.[^`]*` \|/.test(l)).map((l) => {
  const c = l.trim().replace(/^\|/, '').replace(/\|$/, '').split(' | ').map((s) => s.trim().replace(/^`|`$/g, ''));
  return { id: c[0], file: c[1], fn: c[2], near: c[3], expr: c[4] };
});
let file = null; let fn = null; const src = {};
let bad = 0;
for (const r of rows) {
  if (r.file !== 'same') file = r.file; if (r.fn !== 'same') fn = r.fn;
  if (!src[file]) src[file] = cp.execFileSync('git', ['show', '372112c8:' + file]).toString('utf8').replace(/\r\n/g, '\n');
  const lines = src[file].split('\n');
  const decl = lines.map((l, i) => [l, i]).filter(([l]) => l.includes(fn));
  if (decl.length !== 1) { console.log(r.id, 'fn count', decl.length); bad++; continue; }
  const start = decl[0][1];
  let end = start + 1;
  while (end < lines.length && !/^  function\*? /.test(lines[end])) end++;
  const body = lines.slice(start, end);
  let from = 0;
  if (r.near !== '—') {
    const hits = body.map((l, i) => [l, i]).filter(([l]) => l.includes(r.near));
    if (hits.length !== 1) { console.log(r.id, 'near count', hits.length); bad++; continue; }
    from = hits[0][1];
  }
  const site = body.findIndex((l, i) => i >= from && l.includes('.check();'));
  if (site < 0) { console.log(r.id, 'no site'); bad++; continue; }
  const m = /([A-Za-z_.]+)\.check\(\);/.exec(body[site]);
  console.log(r.id.padEnd(26), file.split('/').pop().padEnd(14), 'line', start + site + 1, 'receiver', m && m[1]);
}
console.log('rows', rows.length, 'bad', bad);
