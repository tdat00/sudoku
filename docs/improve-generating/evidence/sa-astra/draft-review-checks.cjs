'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const root = process.cwd();
const out = path.join(root, 'docs', 'improve-generating', 'evidence', 'sa-astra');
const digest = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const text = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const json = (relative) => JSON.parse(text(relative));
const paths = [
  'docs\\improve-generating\\report.md',
  'docs\\improve-generating\\plan.md',
  'docs\\improve-generating\\clarifications.md'
];
const inputs = paths.map((relative) => {
  const bytes = fs.readFileSync(path.join(root, relative));
  const s = bytes.toString('utf8');
  return { path: relative, sha256: digest(bytes), lines: s.split(/\r?\n/).length - 1,
    bom: bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191,
    bareLf: /(?<!\r)\n/.test(s), finalNewline: s.endsWith('\n') };
});
const questions = text(paths[2]).split(/(?=^### Q-IG5-\d)/m).filter((s) => /^### Q-IG5-\d/.test(s))
  .map((s) => ({
    id: /^### (Q-IG5-\d)/.exec(s)[1],
    addressee: s.includes('**Addressee:** owner'),
    decision: s.includes('**Decision needed:**'),
    context: s.includes('**Context and current state:**'),
    evidence: s.includes('**Evidence:**'),
    options: s.includes('**Options:**'),
    consequences: s.includes('Consequences:'),
    recommendation: s.includes("**SAs' recommendation:**"),
    blocked: s.includes('**What is blocked meanwhile:**'),
    emptyAnswer: s.slice(s.lastIndexOf('**Answer ')).trim() === '**Answer (owner, <date>):**'
  }));
const q = json('docs\\difficulty-v3\\evidence\\MS18c\\merge\\qualification-v3.json');
const census = json('docs\\improve-generating\\evidence\\sa-astra\\cross-census.json');
const censusVariants = new Set(census.rows.map((r) => r.variant));
const targets = q.cells.filter((c) =>
  c.summary.verdict === 'hidden' && c.summary.rate >= 0.9 && c.summary.p95 > c.budget);
const targetSeeds = targets.map((c) => ({
  cell: c.variant + '/' + c.level, ms18cSeeds: c.requests.length,
  allVisitedByAnalysisCensus: censusVariants.has(c.variant),
  literalHeldOutAfterExcludingAllAnalysisSeeds: censusVariants.has(c.variant) ? 0 : c.requests.length
}));
const kernelCohorts = [
  { kernel: 'N1', targets: 3, controls: 3 },
  { kernel: 'N2', targets: 1, controls: 2 },
  { kernel: 'N3', targets: 3, controls: 3 },
  { kernel: 'N6', targets: 2, controls: 2 },
  { kernel: 'N4', targets: 1, controls: 3 }
].map((r) => Object.assign(r, { seedBlocks: r.targets * 10 + r.controls * 5,
  abbaExecutions: 4 * (r.targets * 10 + r.controls * 5) }));
const suiteNames = ['difficulty', 'jigsaw', 'digger', 'difficulty-floor', 'full-grid',
  'pipeline', 'technique-weights', 'logical-solver', 'model'];
const suites = suiteNames.map((name) => ({
  name,
  generatorQuick: fs.existsSync(path.join(root, 'generator', 'tests', 'suites', name + '.test.js')),
  sharedQuick: fs.existsSync(path.join(root, 'core', 'tests', 'suites', name + '.test.js')),
  manual: fs.existsSync(path.join(root, 'generator', 'tests', 'manual', name + '.test.js'))
}));
const data = {
  head: cp.execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  fileOnly: true, inputs, questions, targetSeeds, kernelCohorts,
  initialConfirmationExecutions: kernelCohorts.reduce((n, r) => n + r.abbaExecutions, 0),
  quickCostHistorical: {
    source: 'docs\\difficulty-v3\\release-v3.md:72-83',
    generatorSeconds: 555.558, playerSeconds: 118.281, bothSeconds: 673.839,
    note: 'MS18e observation, not a promise or a current-optimized cost.'
  },
  hashCostHistorical: {
    source: 'docs\\difficulty-v3\\evidence\\MS16\\evidence.md:195-196',
    full520Seconds: 380.8, shardSumSeconds: 380.6,
    wrongWholeCorpusNumbersInDraft: [45.9, 147.3],
    note: '45.9 / 147.3 occur as earlier cause/mechanism-comparison estimates, not the whole 520 run.'
  },
  suites,
  notes: [
    'No generator, quick/heavy test, benchmark, qualification or hash command is executed.',
    'The literal exclusion covers all MS18c target seeds because both analyses used full-grid censuses.',
    'Even a narrower full-request-only exclusion needs an explicit rule and an extension population.',
    'ABBA execution count is the initial 10-target/5-control cohort only, with no extensions or diagnostics.'
  ]
};
fs.writeFileSync(path.join(out, 'draft-review-evidence.json'),
  JSON.stringify(data, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log(JSON.stringify({
  head: data.head, questions, targetSeeds, initialConfirmationExecutions: data.initialConfirmationExecutions,
  quickCost: data.quickCostHistorical.bothSeconds, full520: data.hashCostHistorical.full520Seconds,
  suites: suites.filter((s) => s.manual)
}, null, 2));
