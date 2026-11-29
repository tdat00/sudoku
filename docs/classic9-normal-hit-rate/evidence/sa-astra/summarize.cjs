'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const repo = path.resolve(__dirname, '..', '..', '..', '..');
function read(name) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, name), 'utf8'));
}
function percentile(values, p) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.ceil(p * sorted.length) - 1];
}
function summarize(rows) {
  const elapsed = rows.map(r => r.elapsedMs);
  const capHits = {};
  let localSearches = 0;
  let fullRatings = 0;
  let proposals = 0;
  for (const row of rows) {
    for (const attempt of row.work) {
      fullRatings += attempt.ratings;
      proposals += attempt.proposals;
      for (const local of attempt.localSearches) {
        localSearches++;
        const key = local.capHit === null ? 'exact-end' : local.capHit;
        capHits[key] = (capHits[key] || 0) + 1;
      }
    }
  }
  return {
    n: rows.length, hits: rows.filter(r => r.exact).length,
    classifications: rows.reduce((a, r) => { a[r.classification] = (a[r.classification] || 0) + 1; return a; }, {}),
    scoreHits: rows.filter(r => r.achieved === 'normal').length,
    attempts: rows.reduce((a, r) => a + r.attempts, 0), fullRatings, proposals, localSearches, capHits,
    ms: {
      sum: elapsed.reduce((s, n) => s + n, 0), median: elapsed.slice().sort((a, b) => a - b)[rows.length >> 1],
      p95: percentile(elapsed, 0.95), max: Math.max(...elapsed)
    }
  };
}
function samePuzzle(a, b) {
  return JSON.stringify(a.givens) === JSON.stringify(b.givens) &&
    JSON.stringify(a.solution) === JSON.stringify(b.solution);
}
function compare(before, after) {
  const map = new Map(after.map(r => [r.seed, r]));
  if (map.size !== after.length || before.some(r => !map.has(r.seed))) throw new Error('Input mismatch');
  return {
    samePuzzles: before.filter(r => samePuzzle(r, map.get(r.seed))).length,
    lostExact: before.filter(r => r.exact && !map.get(r.seed).exact).map(r => r.seed),
    gainedExact: before.filter(r => !r.exact && map.get(r.seed).exact).map(r => r.seed)
  };
}
function geometryAndContracts(rows) {
  const units = [];
  for (let k = 0; k < 9; k++) {
    units.push(Array.from({ length: 9 }, (_, i) => 9 * k + i));
    units.push(Array.from({ length: 9 }, (_, i) => 9 * i + k));
    units.push(Array.from({ length: 9 }, (_, i) => 27 * Math.floor(k / 3) + 3 * (k % 3) +
      9 * Math.floor(i / 3) + i % 3));
  }
  return rows.every(r => {
    const derivedExact = r.rating.solved === true && r.achieved === 'normal' && r.required.required === true;
    return r.exact === derivedExact &&
      r.warnings.includes('difficulty.approximate') === !r.exact &&
      r.warnings.includes('difficulty.shallow') === (!r.exact && r.achieved === 'normal') &&
      r.givens.filter(v => v !== 0).length === r.clues && r.clues >= 29 &&
      r.givens.every((v, i) => (v === 0) === (r.givens[80 - i] === 0)) &&
      units.every(unit => unit.some(i => r.givens[i] !== 0)) &&
      r.work.every(w => w.ratings <= 1024 && w.proposals <= 32768 &&
        w.localSearches.every(l => l.shallowRatings <= 256 && l.ratings <= w.ratings)) &&
      Object.values(r.validation).every(v => v !== false);
  });
}
const baseline = read('baseline-7000-7099.json');
const original = baseline.rows;
const candidate = read('net-swap-7000-7009.json').rows.concat(read('net-swap-7010-7099.json').rows);
const holdout = read('baseline-8000-8099.json').rows;
const holdoutCandidate = read('net-swap-8000-8099.json').rows;
const qualificationCandidate = read('net-swap-qualification40.json').rows;
const qualificationPath = path.join('generator', 'tests', 'artifacts', 'improve-generating-v5',
  'evidence', 'T22b', 'qualification.json');
const qualification = JSON.parse(fs.readFileSync(path.join(repo, qualificationPath), 'utf8'))
  .cells.find(c => c.variant === 'classic9' && c.level === 'normal');
const attempts = read('attempts16-original-misses.json').rows;
const historical = read('history-compare.json');
const regression = read('net-swap-regression20.json');
const misses = original.filter(r => !r.exact);
const qMap = new Map(qualificationCandidate.map(r => [r.seed, r]));
if (qualification.requests.some(r => !qMap.has(r.seed))) throw new Error('Qualification inputs differ');
const runs = fs.readFileSync(path.join(__dirname, 'runs.txt'), 'utf8');
const payloads = [...runs.matchAll(/([^\r\n]+) exit=(\d+) seconds=([\d.]+)/g)]
  .map(m => ({ task: m[1], exit: Number(m[2]), seconds: Number(m[3]) }));
const allRows = original.concat(candidate, holdout, holdoutCandidate, qualificationCandidate, attempts, regression.rows);
const result = {
  meta: {
    command: ['node', path.relative(repo, __filename)], fileOnly: true,
    source: baseline.meta.commit, currentSourceHash: baseline.meta.sourceHash,
    allGeometryAndContracts: geometryAndContracts(allRows)
  },
  original: summarize(original),
  originalMisses: {
    summary: summarize(misses),
    rows: misses.map(r => ({
      seed: r.seed, class: r.classification, score: r.score, achieved: r.achieved,
      clues: r.clues, attempts: r.attempts, samples: r.samples, warnings: r.warnings,
      elapsedMs: r.elapsedMs, hardest: r.rating.hardestTechnique,
      floorRequired: r.validation.floor.required, termination: r.termination,
      localCapHits: r.work.flatMap(w => w.localSearches.map(l => l.capHit))
    }))
  },
  candidate: { summary: summarize(candidate), comparison: compare(original, candidate) },
  holdout: { baseline: summarize(holdout), candidate: summarize(holdoutCandidate),
    comparison: compare(holdout, holdoutCandidate) },
  qualificationInputs: {
    baselinePath: qualificationPath, baseline: qualification.summary,
    candidate: summarize(qualificationCandidate),
    gains: qualification.requests.filter(r => !r.exact && qMap.get(r.seed).exact).map(r => r.seed),
    losses: qualification.requests.filter(r => r.exact && !qMap.get(r.seed).exact).map(r => r.seed),
    remainingMisses: qualificationCandidate.filter(r => !r.exact).map(r => r.seed),
    note: 'Candidate is a serial pipeline diagnostic on identical inputs, not the jobs=4 qualifier or a new offer'
  },
  attempts16: {
    measuredMissSubset: summarize(attempts), recoveredSeeds: attempts.filter(r => r.exact).map(r => r.seed),
    remainingMisses: attempts.filter(r => !r.exact).map(r => r.seed),
    derivedWholeBatchHits: baseline.summary.hits + attempts.filter(r => r.exact).length,
    note: '83 prior exact requests retain their early exit; only the 17 original misses were regenerated at 16 attempts'
  },
  history: {
    before: { commit: historical.records[0].commit, hits: historical.records[0].hits },
    after: { commit: historical.records[1].commit, hits: historical.records[1].hits },
    comparison: historical.comparison,
    afterVersusCurrent: {
      samePuzzles: compare(historical.records[1].rows, original).samePuzzles,
      sameScores: historical.records[1].rows.filter((r, i) => r.score === original[i].score).length,
      sameAttempts: historical.records[1].rows.filter((r, i) => r.attempts === original[i].attempts).length,
      sameCounts: historical.records[1].rows.filter((r, i) =>
        JSON.stringify(r.rating.techniqueCounts) === JSON.stringify(original[i].rating.techniqueCounts)).length
    }
  },
  regressionInputs: regression.summary,
  negativeWitness: read('swap-witness.json').rows.map(r => ({ seed: r.seed, tested: r.tested, found: !!r.witness })),
  lockedRuns: { payloads, seconds: payloads.reduce((sum, p) => sum + p.seconds, 0),
    maximumSeconds: Math.max(...payloads.map(p => p.seconds)) },
  scriptSnapshots: fs.readdirSync(__dirname).filter(n => n.endsWith('.cjs')).map(name => ({
    name, sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, name))).digest('hex')
  }))
};
if (!result.meta.allGeometryAndContracts) throw new Error('Evidence contract verification failed');
const text = JSON.stringify(result, null, 2).replace(/\n/g, '\r\n') + '\r\n';
fs.writeFileSync(path.join(__dirname, 'summary.json'), text, 'utf8');
const commands = [
  ['diff', '--name-only', '00647f9f', '091a44b6', '--', path.join('core', 'js'), path.join('generator', 'js')],
  ['diff', '--stat', '709fe3f9', 'HEAD', '--', path.join('core', 'js'), path.join('generator', 'js')],
  ['diff', '709fe3f9', 'HEAD', '--', path.join('generator', 'js', 'variants')],
  ['diff', '--stat', '21821238', 'HEAD', '--', path.join('core', 'js'), path.join('generator', 'js')]
];
let historyText = '';
for (const args of commands) {
  historyText += 'git --no-pager ' + args.join(' ') + '\n';
  historyText += cp.execFileSync('git', ['--no-pager'].concat(args), { cwd: repo, encoding: 'utf8' }) + '\n';
}
fs.writeFileSync(path.join(__dirname, 'history-sources.txt'), historyText.replace(/\r?\n/g, '\r\n'), 'utf8');
console.log(JSON.stringify({
  original: result.original, candidate: result.candidate.summary,
  holdout: result.holdout.candidate, qualification: result.qualificationInputs.candidate,
  attempts16DerivedHits: result.attempts16.derivedWholeBatchHits,
  history: result.history.afterVersusCurrent, lockedSeconds: result.lockedRuns.seconds,
  geometryAndContracts: result.meta.allGeometryAndContracts
}, null, 2));
