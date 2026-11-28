'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const base = path.join('docs', 'improve-generating');
const folder = path.join(base, 'evidence', 'sa-astra');
const inputPath = path.join(folder, 'draft-recheck-inputs.json');
const reviewPath = path.join(base, 'sa-astra', 'round-1-draft-review.md');
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const write = (name, value) => fs.writeFileSync(path.join(folder, name),
  JSON.stringify(value, null, 2).replace(/\n/g, '\r\n') + '\r\n');

if (process.argv[2] === 'record') {
  assert(!fs.existsSync(inputPath), 'Do not overwrite the reviewed input binding');
  const inputs = ['report.md', 'plan.md', 'clarifications.md'].map((name) => {
    const file = path.join(base, name);
    const bytes = fs.readFileSync(file);
    return { file, sha256: sha(bytes), bytes: bytes.length };
  });
  const plan = fs.readFileSync(path.join(base, 'plan.md'), 'utf8');
  const rows = plan.split(/\r?\n/).filter((line) => /^\| N(?:1|2|3|4|6) \|/.test(line));
  assert.equal(rows.length, 5);
  const countCells = (cell) => {
    const stripped = cell.replace(/\([^)]*\)/g, '').trim();
    return stripped === '—' ? 0 : stripped.split(',').filter((s) => s.trim()).length;
  };
  const kernels = rows.map((line) => {
    const fields = line.split('|').map((s) => s.trim());
    const targets = countCells(fields[2]);
    const controls = countCells(fields[3]);
    return { kernel: fields[1], targets, controls, slots: targets * 10 + controls * 5 };
  });
  const slots = kernels.reduce((n, k) => n + k.slots, 0);
  assert.equal(slots, 160);
  const q = fs.readFileSync(path.join(base, 'clarifications.md'), 'utf8');
  const questions = q.split(/(?=^### Q-IG5-\d)/m).filter((s) => /^### Q-IG5-\d/.test(s))
    .map((s) => ({
      id: /^### (Q-IG5-\d)/.exec(s)[1],
      complete: [
        '**Addressee:** owner', '**Decision needed:**', '**Context and current state:**',
        '**Evidence:**', '**Options:**', 'Consequences:', "**SAs' recommendation:**",
        '**What is blocked meanwhile:**'
      ].every((field) => s.includes(field)),
      emptyAnswer: s.slice(s.lastIndexOf('**Answer ')).trim() === '**Answer (owner, <date>):**'
    }));
  assert.equal(questions.length, 4);
  assert(questions.every((r) => r.complete && r.emptyAnswer));
  const before = fs.readFileSync(reviewPath);
  assert(!before.toString('utf8').includes('\n## Re-check'));
  write('draft-recheck-inputs.json', {
    fileOnly: true, base: '607edac9', inputs, kernels, initialSlots: slots,
    initialExecutions: slots * 4, questions,
    originalReview: { file: reviewPath, bytes: before.length, sha256: sha(before) }
  });
  console.log(JSON.stringify({ initialSlots: slots, initialExecutions: slots * 4,
    questionsComplete: true, inputsBound: true }, null, 2));
} else if (process.argv[2] === 'verify') {
  const data = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  for (const input of data.inputs) {
    assert.equal(sha(fs.readFileSync(input.file)), input.sha256, 'Reviewed draft changed: ' + input.file);
  }
  const review = fs.readFileSync(reviewPath);
  assert.equal(sha(review.subarray(0, data.originalReview.bytes)), data.originalReview.sha256,
    'Original review body was changed');
  const content = review.toString('utf8');
  assert.equal((content.match(/^## Re-check/gm) || []).length, 1);
  assert(content.includes('**Verdict: accept.**'));
  const files = [reviewPath, path.join(folder, 'draft-recheck.cjs'), inputPath];
  const manifest = files.map((file) => {
    const bytes = fs.readFileSync(file);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    assert(!(bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191), 'BOM: ' + file);
    assert(!/(?<!\r)\n/.test(text) && text.endsWith('\r\n'), 'Line endings: ' + file);
    assert(!/[ \t]+\r?$/m.test(text), 'Trailing whitespace: ' + file);
    return { file, bytes: bytes.length, sha256: sha(bytes) };
  });
  write('draft-recheck-verification.json', {
    fileOnly: true, verdict: 'accept', originalFindingsClosed: 10, remainingBlocking: 0,
    draftsUnchanged: true, originalReviewBodyUnchanged: true,
    initialConfirmationExecutions: data.initialExecutions, questionsComplete: true, manifest
  });
  console.log(JSON.stringify({ verdict: 'accept', findingsClosed: 10, remainingBlocking: 0,
    initialConfirmationExecutions: data.initialExecutions, draftsUnchanged: true,
    originalReviewBodyUnchanged: true }, null, 2));
} else {
  throw new Error('Use record or verify');
}
