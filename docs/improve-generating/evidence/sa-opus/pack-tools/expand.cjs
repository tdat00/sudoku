'use strict';
// SA-Opus pack tool: expands the placeholders of the task files of tasks/improve-generating-v5/ in place
// (header table, standard QUESTION paragraph, checklist, final report and execution log) and normalizes every
// file of the pack to CRLF, UTF-8 without BOM, no trailing whitespace, one final newline.
// Usage (from the repository root): node docs/improve-generating/evidence/sa-opus/pack-tools/expand.cjs
const fs = require('fs');
const path = require('path');

const PACK = path.resolve(__dirname, '..', '..', '..', '..', '..', 'tasks', 'improve-generating-v5');

function header(id, title, plan, depends, estimate) {
  return [
    '# ' + id + ': ' + title,
    '',
    '| Item | Value |',
    '|---|---|',
    '| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md ' + plan + ' |',
    '| Repository, branch, base | Q:\\git\\sudoku, improve-generating, 372112c8 |',
    '| Depends on | ' + depends + ' |',
    '| Pack author / reviewer | SA-Opus / SA-Astra |',
    '| Executor | Dev-Sonnet (claude-sonnet-5.5) |',
    '| Estimate | ' + estimate + ' |'
  ].join('\n');
}

const STOP = [
  'Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;',
  'an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed',
  'outside the scope; a recorded decision would change. Never decide such a point yourself.'
].join('\n');

const TAIL = [
  '## Checklist',
  '',
  'The developer confirms every item in the final report:',
  '',
  '- [ ] Every step done; nothing outside the scope changed (guard command output)',
  '- [ ] Tests added and green; the full gate green',
  '- [ ] Documents updated (each language)',
  '- [ ] File format checks pass',
  '- [ ] Evidence files written',
  '- [ ] Every AC row has its evidence',
  '',
  '## Final report',
  '',
  'The developer\'s reply: start and end times; files changed; gate results with numbers; each AC row with its',
  'evidence; questions and rulings; deviations; named items for later.',
  '',
  '## Execution log',
  '',
  'Filled by the orchestrator, not by the developer.',
  '',
  '| Field | Value |',
  '|---|---|',
  '| Start, end, duration | |',
  '| Waiting for rulings | |',
  '| Agent id, model | |',
  '| Calls; input, output and cache-read tokens | |',
  '| AI credits | |',
  '| Questions and rulings | |',
  '| Fix rounds | |',
  '| Gates re-run by the orchestrator | |',
  '| Commit | |',
  '| Issues and named items | |'
].join('\n');

function normalize(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
    .map((l) => l.replace(/[ \t]+$/, '')).join('\n').replace(/\n*$/, '\n').replace(/\n/g, '\r\n');
}

let count = 0;
for (const name of fs.readdirSync(PACK).sort()) {
  if (!name.endsWith('.md')) continue;
  // The reviewer's files are not the pack author's: never rewrite them.
  if (/^review-\d+\.md$/.test(name)) continue;
  const file = path.join(PACK, name);
  let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  text = text.replace(/^<!--HDR\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)-->$/m,
    (m, id, title, plan, depends, estimate) => header(id, title, plan, depends, estimate));
  text = text.replace(/^<!--STOPSTD-->$/m, STOP);
  text = text.replace(/^<!--TAIL-->$/m, TAIL);
  text = text.replace(/([^\n])\nSend `QUESTION:`/g, '$1\n\nSend `QUESTION:`');
  if (/<!--(HDR|STOPSTD|TAIL)/.test(text)) throw new Error('unexpanded placeholder in ' + name);
  fs.writeFileSync(file, normalize(text), 'utf8');
  count++;
}
console.log('expanded and normalized ' + count + ' files');
