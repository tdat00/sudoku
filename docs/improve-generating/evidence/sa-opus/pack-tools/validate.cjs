'use strict';
// SA-Opus pack tool: checks the format and the template of tasks/improve-generating-v5/ (read-only).
// Usage (from the repository root): node docs/improve-generating/evidence/sa-opus/pack-tools/validate.cjs
const fs = require('fs');
const path = require('path');

const PACK = path.resolve(__dirname, '..', '..', '..', '..', '..', 'tasks', 'improve-generating-v5');
const problems = [];
const warn = (file, msg) => problems.push(file + ': ' + msg);

const SECTIONS = ['## Goal', '## Authority and fixed points', '## Scope', '## Steps', '## Tests', '## Documentation',
  '## Commands and gates', '## Stop points and questions', '## Acceptance criteria', '### Business',
  '### Technical', '## Checklist', '## Final report', '## Execution log'];
const HEADER_ROWS = ['Feature, plan', 'Repository, branch, base', 'Depends on', 'Pack author / reviewer', 'Executor',
  'Estimate'];
const VAGUE = /\b(choose|decide|as appropriate|if needed)\b/gi;
const STD_STOP = 'Never decide such a point yourself.';

function cells(line) {
  // GitHub tables split on every unescaped pipe, code spans included.
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return inner.split(/(?<!\\)\|/).length;
}

function checkFormat(name, raw) {
  if (raw.charCodeAt(0) === 0xFEFF) warn(name, 'BOM');
  if (/(^|[^\r])\n/.test(raw)) warn(name, 'LF without CR');
  if (/\r(?!\n)/.test(raw)) warn(name, 'CR without LF');
  if (!raw.endsWith('\r\n')) warn(name, 'no final newline');
  if (raw.endsWith('\r\n\r\n')) warn(name, 'blank line at the end');
  const lines = raw.split('\r\n');
  lines.forEach((l, i) => {
    if (/[ \t]+$/.test(l)) warn(name, 'trailing whitespace at line ' + (i + 1));
    if (/\t/.test(l)) warn(name, 'tab at line ' + (i + 1));
  });
  if (/<!--(HDR|STOPSTD|TAIL)/.test(raw)) warn(name, 'unexpanded placeholder');
  return lines;
}

function checkTables(name, lines) {
  let i = 0;
  let inFence = false;
  while (i < lines.length) {
    if (/^\s*```/.test(lines[i])) inFence = !inFence;
    if (!inFence && /^\s*\|/.test(lines[i])) {
      const start = i;
      const block = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) block.push(lines[i++]);
      const n = cells(block[0]);
      if (block.length < 2 || !/^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(block[1])) {
        warn(name, 'table without a separator row at line ' + (start + 1));
      }
      block.forEach((row, k) => {
        if (cells(row) !== n) warn(name, 'table row with ' + cells(row) + ' cells instead of ' + n + ' at line ' +
          (start + k + 1));
      });
      if (start > 0 && lines[start - 1].trim() !== '') warn(name, 'table not preceded by a blank line at line ' +
        (start + 1));
      continue;
    }
    i++;
  }
  if (inFence) warn(name, 'unclosed code fence');
}

function checkVague(name, lines) {
  lines.forEach((l, i) => {
    const text = l.replace(STD_STOP, '');
    let m;
    VAGUE.lastIndex = 0;
    while ((m = VAGUE.exec(text))) warn(name, 'vague word "' + m[1] + '" at line ' + (i + 1) + ': ' + l.trim());
  });
}

function checkTask(name, lines, raw) {
  const id = name.split('-')[0];
  const m = /^# (T\d\d[a-z]?): (.+)$/.exec(lines[0]);
  if (!m) { warn(name, 'first line is not "# <ID>: <title>"'); return null; }
  if (m[1] !== id) warn(name, 'ID in the title (' + m[1] + ') is not the file ID (' + id + ')');
  for (const row of HEADER_ROWS) {
    if (!lines.slice(0, 14).some((l) => l.startsWith('| ' + row + ' |'))) warn(name, 'header row missing: ' + row);
  }
  let pos = -1;
  for (const s of SECTIONS) {
    const at = lines.findIndex((l) => l === s);
    if (at < 0) { warn(name, 'section missing: ' + s); continue; }
    if (lines.filter((l) => l === s).length > 1) warn(name, 'section repeated: ' + s);
    if (at < pos) warn(name, 'section out of order: ' + s);
    pos = at;
  }
  const stopAt = lines.indexOf('## Stop points and questions');
  const acAt = lines.indexOf('## Acceptance criteria');
  const q = lines.findIndex((l, k) => k > stopAt && k < acAt && l.startsWith('Send `QUESTION:` to the pack author'));
  if (q < 0) warn(name, 'standard QUESTION paragraph missing in Stop points');
  else if (lines[q - 1].trim() !== '') warn(name, 'no blank line before the QUESTION paragraph');
  for (const [title, letter] of [['### Business', 'B'], ['### Technical', 'T']]) {
    const from = lines.indexOf(title);
    let k = from + 1;
    while (k < lines.length && !/^\|/.test(lines[k]) && !/^#/.test(lines[k])) k++;
    const rows = [];
    while (k < lines.length && /^\|/.test(lines[k])) rows.push(lines[k++]);
    if (rows.length < 3) { warn(name, title + ': no AC rows'); continue; }
    if (!/^\| ID \| Criterion \| How it is verified \| Evidence \|$/.test(rows[0])) {
      warn(name, title + ': header is not "| ID | Criterion | How it is verified | Evidence |"');
    }
    rows.slice(2).forEach((r, n) => {
      const want = id + '-' + letter + String(n + 1).padStart(2, '0');
      if (!r.startsWith('| ' + want + ' |')) warn(name, title + ': row ' + (n + 1) + ' is not ' + want + ': ' +
        r.slice(0, 40));
      if (cells(r) !== 4) warn(name, title + ': row ' + want + ' has ' + cells(r) + ' cells');
    });
  }
  if (!/Allowlist/.test(raw)) warn(name, 'no Allowlist block');
  if (!/Frozen/.test(raw)) warn(name, 'no Frozen block');
  if (/\.\.\.\//.test(raw)) warn(name, 'elided path ".../"');
  if (/\b(TODO|TBD)\b/.test(raw)) warn(name, 'TODO or TBD');
  const dep = (lines.find((l) => l.startsWith('| Depends on |')) || '').replace(/^\| Depends on \| /, '');
  return { id, title: m[2], depends: dep };
}

const tasks = {};
const names = fs.readdirSync(PACK).filter((n) => n.endsWith('.md')).sort();
for (const name of names) {
  const raw = fs.readFileSync(path.join(PACK, name), 'utf8');
  const lines = checkFormat(name, raw);
  if (/^review-\d+\.md$/.test(name)) continue;
  checkTables(name, lines);
  checkVague(name, lines);
  if (/^T\d\d[a-z]?-/.test(name) && !/-(rulings|artifact-list|publication-table)\.md$/.test(name)) {
    const t = checkTask(name, lines, raw);
    if (t) tasks[t.id] = Object.assign(t, { file: name });
  }
}

const list = fs.readFileSync(path.join(PACK, 'check-list.md'), 'utf8').split('\r\n');
const index = [];
for (const l of list) {
  const m = /^- \[[ x]\] (T\d\d[a-z]?) (.*?) \(depends on:? (.*?)\): \[`(T[^`]+\.md)`\]\(\4\)$/.exec(l);
  if (m) index.push({ id: m[1], title: m[2], depends: m[3], file: m[4] });
  else if (/^- \[[ x]\] T\d/.test(l)) warn('check-list.md', 'index line not in the expected form: ' + l.slice(0, 60));
}
const ids = (s) => (s.match(/(?<![-\w])T\d\d[a-z]?(?![-\w])/g) || []).filter((x, i, a) => a.indexOf(x) === i).sort();
index.forEach((e, k) => {
  const t = tasks[e.id];
  if (!t) { warn('check-list.md', 'index entry without a task file: ' + e.id); return; }
  if (t.file !== e.file) warn('check-list.md', e.id + ' links ' + e.file + ' instead of ' + t.file);
  if (t.title !== e.title && e.title.replace(/ \(SKIPPED: [^)]*\)$/, '') !== t.title) {
    warn('check-list.md', e.id + ' title differs: index "' + e.title + '" / file "' + t.title + '"');
  }
  if (ids(t.depends).join(',') !== ids(e.depends).join(',')) {
    warn('check-list.md', e.id + ' depends differ: index [' + ids(e.depends) + '] / file [' + ids(t.depends) + ']');
  }
  for (const d of ids(e.depends)) {
    const at = index.findIndex((x) => x.id === d);
    if (at < 0 || at >= k) warn('check-list.md', e.id + ' depends on ' + d + ', which is not earlier in the index');
  }
});
for (const id of Object.keys(tasks)) {
  if (!index.some((e) => e.id === id)) warn('check-list.md', 'task file not in the index: ' + id);
}
const summary = list.filter((l) => /^\| T\d\d[a-z]? \|/.test(l)).map((l) => l.split('|')[1].trim());
for (const e of index) if (!summary.includes(e.id)) warn('check-list.md', 'summary row missing: ' + e.id);

console.log('files ' + names.length + ', tasks ' + Object.keys(tasks).length + ', index ' + index.length);
console.log(problems.length ? problems.join('\n') : 'no problems');
process.exitCode = problems.length ? 1 : 0;
