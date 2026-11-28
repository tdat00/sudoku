'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const folder = path.join('docs', 'improve-generating', 'evidence', 'sa-astra');
const read = (name) => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
const files = fs.readdirSync(folder).filter((name) => name !== 'evidence-index.json').sort();
const receipts = [];
for (const name of files.filter((n) => n.endsWith('.txt'))) {
  const text = fs.readFileSync(path.join(folder, name), 'utf8');
  for (const match of text.matchAll(/^(SA-Astra-\S+) exit=(\d+) seconds=([\d.]+)/gm)) {
    receipts.push({ file: name, task: match[1], exit: Number(match[2]), seconds: Number(match[3]) });
  }
}
const kernels = ['fish', 'leftovers', 'als'].map((kind) => {
  const d = read('parity-' + kind + '.json');
  return {
    kind, rows: d.rows, realRows: d.realRows, cases: d.cases, mismatches: d.mismatches.length,
    cappedCases: d.cappedCases, injectedFailures: d.injectedFailures,
    warmRatios: d.times.map((x) => x.ratio)
  };
});
const tags = ['classic', 'jigsaw', 'greater', 'greaterSlow', 'mega', 'sohei', 'killer', 'hell'];
const profiles = tags.map((tag) => {
  const d = read('profile-' + tag + '-direct.json');
  const stops = {};
  for (const row of d.groupedCalls.filter((x) => x.id === 'forcingChainLong')) {
    const key = row.work === null ? 'no-observer-record' : row.work.grouped.stop || 'complete';
    stops[key] = (stops[key] || 0) + 1;
  }
  const total = (d.internals['forcingChainLong/constructGraph']?.ms || 0) +
    (d.internals['forcingChainLong/searchAdjacency']?.ms || 0);
  return {
    tag, config: d.config, parity: d.parity, nativeMs: d.nativeMs, profileMs: d.profileMs,
    attempts: d.attempts, exact: d.exact, models: d.modelCount, modelMs: d.modelMs,
    forcingLongShare: d.finders.forcingChainLong?.sharePercent,
    longBuildAdjacencyShare: 100 * total / d.profileMs,
    deepWholeMs: d.finders.nishioDeep?.ms,
    deepTopLevelDepth1Ms: d.internals['nishioDeep/topLevelDepth1']?.ms,
    longStops: stops, sameState: d.sameState
  };
});
const pairs = ['sohei', 'jigsaw', 'greaterSlow'].map((tag) => {
  const d = read('request-pair-' + tag + '.json');
  return {
    tag, config: d.config, parity: d.parity, wallRatio: d.wallRatio, cpuRatio: d.cpuRatio,
    baselineMs: d.baseline.ms, candidateMs: d.candidate.ms,
    checks: [d.baseline.checks, d.candidate.checks],
    checkHash: [d.baseline.checkHash, d.candidate.checkHash]
  };
});
const report = path.join('docs', 'improve-generating', 'sa-astra', 'round-1-analysis.md');
const manifest = files.map((name) => path.join(folder, name)).concat(report).map((file) => {
  const bytes = fs.readFileSync(file);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  if (bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191) throw Error('BOM: ' + file);
  if (/(?<!\r)\n/.test(text) || !text.endsWith('\r\n') || /[ \t]+\r?$/m.test(text)) {
    throw Error('Text convention failure: ' + file);
  }
  if (file.endsWith('.json')) JSON.parse(text);
  return { file, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
});
const index = {
  head: cp.execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  node: process.version,
  notes: [
    'Final retained artifact hashes, not a byte-identity claim for earlier exploratory helper revisions.',
    'File-only summary; no generation, timing, quick suite or heavy suite executes.',
    'An initial inline summary attempt assumed every call had an observer and failed on null. Corrected here;',
    'missing observer records are not completed searches. Original experimental data was not rerun or relabelled.'
  ],
  receipts,
  lockedSeconds: Math.round(receipts.reduce((s, r) => s + r.seconds, 0) * 1000) / 1000,
  kernels, kernelComparisons: kernels.reduce((s, k) => s + k.cases, 0), profiles, pairs, manifest
};
if (kernels.some((x) => x.mismatches) || profiles.some((x) => !x.parity) ||
    pairs.some((x) => !x.parity) || receipts.some((x) => x.exit !== 0)) {
  throw Error('Evidence gate failed');
}
fs.writeFileSync(path.join(folder, 'evidence-index.json'),
  JSON.stringify(index, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log(JSON.stringify({
  lockedSeconds: index.lockedSeconds, invocations: receipts.length,
  kernelComparisons: index.kernelComparisons, nativeProfilePairs: profiles.length,
  completeRequestPairs: pairs.length, filesValidated: manifest.length, allEvidencePass: true
}, null, 2));
