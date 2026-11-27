'use strict';
// SA-Opus pack tool (read-only): reports Allowlist paths of a task that fall under one of its Frozen paths.
// Usage (from the repository root): node docs/improve-generating/evidence/sa-opus/pack-tools/scope-conflicts.cjs
const fs = require('fs'); const path = require('path');
const dir = 'tasks/improve-generating-v5';
for (const name of fs.readdirSync(dir).filter((n) => /^T\d\d[a-z]?-.*\.md$/.test(n)).sort()) {
  const t = fs.readFileSync(path.join(dir, name), 'utf8');
  const sc = t.split('## Scope')[1].split('## Steps')[0].replace(/\r?\n\s*/g, ' ');
  const am = /\*\*Allowlist\*\*[^`]*((?:`[^`]*`[^`*]*)+?)- \*\*Frozen/.exec(sc);
  const fm = /\*\*Frozen\*\* \(`GUARD-HEAD`[^)]*\):?[^`]*`([^`]*)`/.exec(sc);
  if (!am || !fm) { console.log(name, 'parse failed', !!am, !!fm); continue; }
  const allowSpans = [...am[1].matchAll(/`([^`]*)`/g)].map((m) => m[1]).filter((s) => s.includes('/') || s.includes(','));
  const allow = allowSpans.join(',').split(',').map((s) => s.trim()).filter((s) => s && !s.startsWith('SCOPE'));
  const frozen = fm[1].split(/\s+/).filter(Boolean);
  const conflicts = [];
  for (const a of allow) for (const f of frozen) {
    const fp = f.endsWith('/') ? f : f + '/';
    if (a === f || a.startsWith(fp)) conflicts.push(a + ' <in> ' + f);
  }
  console.log(name.padEnd(42), 'allow', String(allow.length).padStart(3), 'frozen', String(frozen.length).padStart(3), conflicts.length ? 'CONFLICT ' + conflicts.join('; ') : '');
}
