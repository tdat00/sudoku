'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const cp = require('child_process');
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const peer = path.join(__dirname, '..', 'sa-opus');
function read(root, name) {
  return JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function digest(givens) {
  return crypto.createHash('sha256').update(givens.join('')).digest('hex').slice(0, 16);
}
function compareRows(a, b, mapping) {
  const bm = new Map(b.map(r => [r.seed, r]));
  const differences = [];
  for (const ar of a) {
    const br = bm.get(ar.seed);
    if (!br) { differences.push({ seed: ar.seed, fields: ['missing'] }); continue; }
    const fields = mapping.filter(([name, pickA, pickB]) => !same(pickA(ar), pickB(br))).map(m => m[0]);
    if (fields.length) differences.push({ seed: ar.seed, fields });
  }
  return { n: a.length, peerN: b.length, equal: a.length - differences.length, differences };
}
function transitions(before, after, hit = r => r.exact) {
  const bm = new Map(before.map(r => [r.seed, r]));
  return {
    before: before.filter(hit).length, after: after.filter(hit).length, n: after.length,
    gains: after.filter(r => !hit(bm.get(r.seed)) && hit(r)).map(r => r.seed),
    losses: after.filter(r => hit(bm.get(r.seed)) && !hit(r)).map(r => r.seed)
  };
}
const ownBase = read(__dirname, 'baseline-7000-7099.json').rows;
const ownNet = read(__dirname, 'net-swap-7000-7009.json').rows
  .concat(read(__dirname, 'net-swap-7010-7099.json').rows);
const opusBase = read(peer, 'baseline-plain-7000-7099.json').rows;
const opusNet = read(peer, 'netswap-check-7000-7099.json').rows;
const map = [
  ['givens digest', r => digest(r.givens), r => r.digest],
  ['exact', r => r.exact, r => r.exact],
  ['score', r => r.score, r => r.score],
  ['achieved', r => r.achieved, r => r.achieved],
  ['clues', r => r.clues, r => r.clues],
  ['attempts', r => r.attempts, r => r.attempts],
  ['samples', r => r.samples, r => r.samples],
  ['counts', r => r.rating.techniqueCounts, r => r.counts],
  ['warnings', r => r.warnings, r => r.warnings],
  ['target to recorded precision', r => r.target === null ? null : Math.round(r.target * 10) / 10,
    r => r.target],
  ['work', r => r.work.map(w => ({
    ratings: w.ratings, proposals: w.proposals, local: w.localSearches.map(l => ({
      ratings: l.ratings, proposals: l.proposals, firstShallowAt: l.firstShallowAt,
      shallowRatings: l.shallowRatings, capHit: l.capHit
    }))
  })), r => r.work]
];
const diag = read(peer, 'baseline-diag-7000-7099.json');
const samples = diag.rows.flatMap(r => r.checkpoints.filter(c => c.rank === 0));
const easy = samples.filter(r => r.level === 'easy');
const singles = samples.filter(r => ['nakedSingle', 'hiddenSingleBox', 'hiddenSingleLine'].includes(r.hardest));
const atFloor = r => r.clues === 29 || r.clues === 30;
const populationBefore = read(peer, 'pop-baseline-7100-7499.json').rows;
const populationAfter = read(peer, 'pop-netswap-7100-7499.json').rows;
const baselineHashes = read(peer, path.join('hashes', 'baseline-sample.json')).combos
  .concat(read(peer, path.join('hashes', 'baseline-changed.json')).combos);
const netHashes = read(peer, path.join('hashes', 'netswap-a.json')).combos
  .concat(read(peer, path.join('hashes', 'netswap-killer-hard.json')).combos);
const hashMap = new Map(netHashes.map(c => [c.key, c]));
const fixtureContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(repo, 'generator', 'tests', 'fixtures', 'regression.js'), 'utf8'),
  fixtureContext);
const fixture = fixtureContext.SG.fixtures.regression;
const hashChanges = netHashes.map(c => ({
  key: c.key,
  changed: c.seeds.filter((r, i) => r.hash !== fixture.hashes[c.key][i]).map(r => r.seed),
  exact: c.seeds.filter(r => r.exact).length
}));
const pairedHashes = baselineHashes.map(c => ({
  key: c.key, ...transitions(c.seeds, hashMap.get(c.key).seeds),
  baselineEqualsFixture: c.seeds.every((r, i) => r.hash === fixture.hashes[c.key][i])
}));
const ownReg = read(__dirname, 'net-swap-regression20.json').rows;
const netReg = hashMap.get('classic9/normal').seeds;
const ownQ = read(__dirname, 'net-swap-qualification40.json').rows;
const opusQ = read(peer, path.join('qualification', 'classic9-normal-netswap.json')).rows;
const otherQualification = [];
for (const name of fs.readdirSync(path.join(peer, 'qualification')).filter(n => n.endsWith('-baseline.json'))) {
  if (name === 'classic9-normal-baseline.json') continue;
  const before = read(peer, path.join('qualification', name));
  const after = read(peer, path.join('qualification', name.replace('-baseline.json', '-netswap.json')));
  const totalBefore = before.rows.reduce((s, r) => s + r.ms, 0);
  const totalAfter = after.rows.reduce((s, r) => s + r.ms, 0);
  otherQualification.push({
    cell: before.cell, ...transitions(before.rows, after.rows, r => r.hit),
    totalBeforeMs: totalBefore, totalAfterMs: totalAfter, ratio: totalAfter / totalBefore,
    wrongAchievedOnHit: after.rows.filter(r => r.hit && r.achieved !== after.cell.split('-').slice(1).join('-'))
      .map(r => r.seed)
  });
}
const goldBefore = read(peer, path.join('goldens', 'baseline.json')).goldens;
const goldAfter = read(peer, path.join('goldens', 'netswap.json')).goldens;
const goldenCompared = ['digest', 'exact', 'attempts', 'score', 'level', 'warnings', 'digLogLength', 'digLogDigest'];
const goldenDifferences = goldAfter.map(r => {
  const before = goldBefore.find(b => b.id === r.id);
  return { id: r.id, differingFields: goldenCompared.filter(k => !same(before[k], r[k])) };
});
const sourceList = vm.runInNewContext(/const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(
  fs.readFileSync(path.join(repo, 'generator', 'tests', 'node-runner.js'), 'utf8'))[1]);
const last = sourceList.indexOf('js/variants/wordoku.js');
const opusFiles = sourceList.slice(0, last + 1).concat(sourceList.filter(p => p.startsWith('assets/wordlists/')));
const ah = crypto.createHash('sha256');
const oh = crypto.createHash('sha256');
for (const name of sourceList) {
  const text = fs.readFileSync(path.resolve(repo, 'generator', name.replace(/\//g, '\\')), 'utf8');
  ah.update(name + '\0' + text + '\0');
}
for (const name of opusFiles) {
  const text = fs.readFileSync(path.resolve(repo, 'generator', name.replace(/\//g, '\\')), 'utf8');
  oh.update(name + '\0' + text.replace(/\r\n/g, '\n'));
}
const manual = read(peer, 'gd-normal-reference.json');
const historicalRows = ['50eeec5d', '00647f9f', '091a44b6', '1ee14fcf'].map(commit => {
  const data = read(peer, path.join('bisect', 'normal-' + commit + '.json'));
  return {
    commit, n: data.rows.length, hits: data.rows.filter(r => r.exact).length,
    inBandNakedPair: data.rows.filter(r => r.achieved === 'normal' && r.hardest === 'nakedPair').length
  };
});
function historicalText(commit) {
  return cp.execFileSync('git', ['show', commit + ':generator/js/engine/digger.js'], {
    cwd: repo, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024
  });
}
const oldDigger = historicalText('00647f9f');
const activeDigger = historicalText('091a44b6');
const qualificationCellsFolder = path.join(repo, 'generator', 'tests', 'artifacts',
  'improve-generating-v5', 'evidence', 'T22b', 'cells');
const qualificationCosts = fs.readdirSync(qualificationCellsFolder).filter(n => n.endsWith('.json')).map(name => {
  const d = JSON.parse(fs.readFileSync(path.join(qualificationCellsFolder, name), 'utf8'));
  return { name, seconds: d.seconds, verdict: d.cells[0].summary.verdict };
});
const killer = read(__dirname, 'cross-killer.json');
const wireContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(repo, 'generator', 'tests', 'fixtures', 'replay-wire.js'), 'utf8'),
  wireContext);
const witness = killer.arms[1].firstDifference;
function wilson(hits, n) {
  const z = 1.959963984540054;
  const p = hits / n;
  const den = 1 + z * z / n;
  const centre = (p + z * z / (2 * n)) / den;
  const spread = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
  return [centre - spread, centre + spread];
}
const report = {
  meta: {
    fileOnly: true, command: ['node', path.relative(repo, __filename)],
    opusSourceHashComputed: oh.digest('hex'), astraSourceHashComputed: ah.digest('hex')
  },
  baselineAgreement: compareRows(ownBase, opusBase, map),
  candidateAgreement: compareRows(ownNet, opusNet, map),
  normalHashAgreement: compareRows(ownReg, netReg, [
    ['hash', r => r.actualHash, r => r.hash], ['exact', r => r.exact, r => r.exact],
    ['score', r => r.score, r => r.score], ['attempts', r => r.attempts, r => r.attempts]
  ]),
  qualificationInputAgreement: compareRows(ownQ, opusQ, [
    ['exact/hit', r => r.exact, r => r.hit], ['score', r => r.score, r => r.score],
    ['achieved', r => r.achieved, r => r.achieved], ['attempts', r => r.attempts, r => r.attempts],
    ['warnings', r => r.warnings, r => r.warnings]
  ]),
  samples: {
    n: samples.length, easy: easy.length, singles: singles.length, atFloor: samples.filter(atFloor).length,
    easyAtFloor: easy.filter(atFloor).length, singlesAtFloor: singles.filter(atFloor).length,
    easyPercent: 100 * easy.length / samples.length, singlesPercent: 100 * singles.length / samples.length,
    easyAtFloorPercent: 100 * easy.filter(atFloor).length / samples.length
  },
  extraPopulation: transitions(populationBefore, populationAfter),
  originalAndExtra: {
    baseline: opusBase.filter(r => r.exact).length + populationBefore.filter(r => r.exact).length,
    candidate: opusNet.filter(r => r.exact).length + populationAfter.filter(r => r.exact).length, n: 500
  },
  samplingArithmetic: {
    baselineWilson95: wilson(434, 500),
    candidateMissRateWithQualification: 2 / 540,
    candidateMissWilson95WithQualification: wilson(2, 540),
    assumption: 'Intervals require an IID Bernoulli/random-seed interpretation; fixed cohorts alone do not prove it'
  },
  hashes: {
    cells: netHashes.length, uniqueCells: new Set(netHashes.map(c => c.key)).size,
    records: netHashes.reduce((s, c) => s + c.seeds.length, 0),
    changed: hashChanges.reduce((s, c) => s + c.changed.length, 0),
    changedCells: hashChanges.filter(c => c.changed.length),
    pairedBaselineRecords: pairedHashes.reduce((s, c) => s + c.n, 0),
    pairedGains: pairedHashes.reduce((s, c) => s + c.gains.length, 0),
    pairedLosses: pairedHashes.reduce((s, c) => s + c.losses.length, 0), pairedHashes
  },
  goldens: {
    beforeN: goldBefore.length, afterN: goldAfter.length, comparedFields: goldenCompared, goldenDifferences,
    notRecorded: ['full model', 'full rating/techniqueCounts', 'work', 'target', 'full wire', 'replay analysis']
  },
  otherQualification: {
    cells: otherQualification.length, requests: otherQualification.reduce((s, c) => s + c.n, 0),
    hitsBefore: otherQualification.reduce((s, c) => s + c.before, 0),
    hitsAfter: otherQualification.reduce((s, c) => s + c.after, 0),
    totalBeforeMs: otherQualification.reduce((s, c) => s + c.totalBeforeMs, 0),
    totalAfterMs: otherQualification.reduce((s, c) => s + c.totalAfterMs, 0),
    details: otherQualification
  },
  manualReference: {
    complete: manual.complete, sourceStable: manual.sourceStable, timeFactor: manual.timeFactor,
    total: manual.results.total, passed: manual.results.passed, failed: manual.results.failed,
    failures: manual.results.tests.filter(r => r.status === 'fail').map(r => ({
      name: r.name, message: r.error.message
    }))
  },
  history: {
    historicalRows,
    ms05HasNumericBoundedObjective:
      oldDigger.includes('return score < spec.max ? score : REFUSED_TOO_HARD;'),
    ms05HasHighestScorePoolComparison: oldDigger.includes('value > bestObjective'),
    ms05HasTypedTierObjective: oldDigger.includes("return { kind: 'bounded', score: score, tierUsed:"),
    ms06c2HasTypedTierObjective: activeDigger.includes("return { kind: 'bounded', score: score, tierUsed:")
  },
  qualificationCostReference: {
    allCells: qualificationCosts.length, allRoundedSeconds: qualificationCosts.reduce((s, c) => s + c.seconds, 0),
    offeredCells: qualificationCosts.filter(c => c.verdict === 'offered').length,
    offeredRoundedSeconds: qualificationCosts.filter(c => c.verdict === 'offered')
      .reduce((s, c) => s + c.seconds, 0)
  },
  killerFollowup: {
    source: 'cross-killer.json', request: killer.meta.request,
    baselineEqualsSavedWire: same(killer.arms[0].wire, wireContext.SG.fixtures.replayWire.G09),
    localEntries: killer.arms[1].entries.length,
    entriesWithPreexistingUnitViolations: killer.arms[1].entries.filter(e => e.belowMinimumUnits.length).length,
    witness: {
      removed: witness.removed, added: witness.added, minClues: witness.minClues,
      minCluesPerUnit: witness.minCluesPerUnit, touchedUnitsPass: witness.touchedPass,
      allUnitsPass: witness.allPass, untouchedUnitsStillBelow: witness.countsAfter
        .map((n, i) => n < witness.minCluesPerUnit && !witness.touchedUnits.includes(i) ? i : -1)
        .filter(i => i !== -1)
    },
    wireDifferences: killer.differences, validation: killer.arms.map(a => ({ arm: a.name, ...a.validation }))
  }
};
report.meta.opusSourceMatches = report.meta.opusSourceHashComputed === diag.sourceHash;
report.meta.astraSourceMatches = report.meta.astraSourceHashComputed ===
  read(__dirname, 'baseline-7000-7099.json').meta.sourceHash;
fs.writeFileSync(path.join(__dirname, 'cross-check.json'),
  JSON.stringify(report, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
const blame = cp.execFileSync('git', ['--no-pager', 'blame', '-L', '1799,1818', '--',
  path.join('generator', 'js', 'engine', 'digger.js')], { cwd: repo, encoding: 'utf8' });
fs.writeFileSync(path.join(__dirname, 'cross-blame.txt'), blame.replace(/\r?\n/g, '\r\n'), 'utf8');
console.log(JSON.stringify({
  sources: report.meta, baseline: report.baselineAgreement.equal, candidate: report.candidateAgreement.equal,
  normalHashes: report.normalHashAgreement.equal, qualificationInputs: report.qualificationInputAgreement.equal,
  samples: report.samples, population: report.originalAndExtra,
  hashes: { changed: report.hashes.changed, gains: report.hashes.pairedGains, losses: report.hashes.pairedLosses },
  qualification: {
    before: report.otherQualification.hitsBefore, after: report.otherQualification.hitsAfter,
    n: report.otherQualification.requests
  }
}, null, 2));
