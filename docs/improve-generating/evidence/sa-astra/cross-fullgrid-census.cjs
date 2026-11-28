'use strict';

const H = require('.\\engine-loader.cjs');
const assert = require('node:assert/strict');
const q = JSON.parse(H.fs.readFileSync(H.path.join(H.ROOT, 'docs', 'difficulty-v3', 'evidence',
  'MS18c', 'merge', 'qualification-v3.json'), 'utf8'));
const priorPath = H.path.join(H.ROOT, 'docs', 'improve-generating', 'evidence', 'sa-opus', 'logs',
  'fullgrid-census-jigsaw9-classic9-mega12-mega16-diagonalX-hyper-killer-greaterThan-samurai-sohei-' +
  'butterfly-flower-wordoku.json');
const prior = JSON.parse(H.fs.readFileSync(priorPath, 'utf8'));
const variants = Object.keys(prior.variants);
const reference = H.load(null, null, true).SG;
const candidate = H.load(function (file, text) {
  if (H.path.basename(file) !== 'full-grid.js') return text;
  text = H.replaceOnce(text, '    for (let attempt = 0; ; attempt++) {\n',
    `    for (let attempt = 0; ; attempt++) {
      if (stats.backtracks >= 2500000) throw fail('fullGrid.unknown', { work: stats.backtracks });
`);
  return H.replaceOnce(text, '        maxBacktracks: unlimited ? Infinity : threshold',
    `        maxBacktracks: Math.min(unlimited ? threshold * SG.__crossLuby(attempt - maxRestarts + 1)
          : threshold, 2500000 - stats.backtracks - 1)`);
}, null, true).SG;
candidate.__crossLuby = function luby(i) {
  let k = 1;
  while (Math.pow(2, k) - 1 < i) k++;
  return i === Math.pow(2, k) - 1 ? Math.pow(2, k - 1) : luby(i - Math.pow(2, k - 1) + 1);
};
const sha = () => require('node:crypto').createHash('sha256');

function grid(SG, model, rng, attempt) {
  const stats = {};
  const budget = SG.budget.create({ ms: 3000 });
  const solution = SG.fullGrid.generate(model, rng.fork('grid#' + attempt), budget,
    { stepEvents: false, stats });
  assert(SG.model.isSolution(model, solution));
  return { solution: Array.from(solution), stats, checks: budget.nodes };
}

const rows = [];
for (const variant of variants) {
  const seeds = q.cells.filter((c) => c.variant === variant).flatMap((c) => c.requests.map((r) => r.seed));
  const attempts = reference.digger.defaultMaxAttempts(
    reference.variants.cellCountOf(reference.variants.get(variant)));
  const refHash = sha();
  const newHash = sha();
  let grids = 0;
  let maxBacktracks = 0;
  let maxRestarts = 0;
  let maxSearches = 0;
  let modelMatches = 0;
  let checks = 0;
  for (const seed of seeds) {
    const refRng = reference.rng.create(seed);
    const newRng = candidate.rng.create(seed);
    const refModel = reference.variants.get(variant).build({}, refRng.fork('model'));
    const newModel = candidate.variants.get(variant).build({}, newRng.fork('model'));
    const refWire = H.plain(reference.pipeline.toWire({ model: refModel }).model);
    const newWire = H.plain(candidate.pipeline.toWire({ model: newModel }).model);
    assert.deepEqual(newWire, refWire);
    modelMatches++;
    for (let a = 1; a <= attempts; a++) {
      const before = grid(reference, refModel, refRng, a);
      const after = grid(candidate, newModel, newRng, a);
      assert.deepEqual(after, before);
      refHash.update(JSON.stringify([seed, a, before]));
      newHash.update(JSON.stringify([seed, a, after]));
      grids++;
      checks += before.checks;
      maxBacktracks = Math.max(maxBacktracks, before.stats.backtracks);
      maxRestarts = Math.max(maxRestarts, before.stats.restarts);
      maxSearches = Math.max(maxSearches, before.stats.attempts);
    }
  }
  const expected = seeds.length * attempts;
  assert.equal(grids, expected);
  assert.equal(grids, prior.variants[variant].grids);
  assert.equal(maxBacktracks, prior.variants[variant].backtracksMax);
  assert.equal(maxRestarts, prior.variants[variant].restartsMax);
  rows.push({
    variant, seeds: seeds.length, uniqueSeeds: new Set(seeds).size, attempts, grids, modelMatches,
    maxBacktracks, maxRestarts, maxSearches, checks, referenceHash: refHash.digest('hex'),
    candidateHash: newHash.digest('hex'), equality: true
  });
  console.log(JSON.stringify(rows[rows.length - 1]));
  H.write('cross-census.json', { complete: false, rows });
}
const data = {
  identity: H.identity(), command: process.argv, complete: true, rows,
  potentialGridForks: rows.reduce((n, r) => n + r.grids, 0),
  modelPairs: rows.reduce((n, r) => n + r.modelMatches, 0),
  allEqual: rows.every((r) => r.referenceHash === r.candidateHash),
  maxBacktracks: Math.max(...rows.map((r) => r.maxBacktracks)),
  maxSearches: Math.max(...rows.map((r) => r.maxSearches)),
  opusCensusSha256: H.hash(H.fs.readFileSync(priorPath)),
  notes: [
    'Every size-default potential grid fork for the 13 named variants and their MS18c request seeds.',
    'Not actual consumed grid counts in qualification; no difficulty dig, rating or qualification executes.',
    'Both arms independently build the model, including Jigsaw layout checks, then compare full solutions,',
    'all full-grid statistics and total parent checks. Every returned full solution is model-checked.',
    'Tail arm uses the first 50 native internal attempts, then Luby and an unbound 2.5m backtrack cap.',
    'No early-stop truncation; any 3-second grid censor or mismatch fails instead of producing complete=true.',
    'Timing is not used to select policies or project cell p95s.'
  ]
};
assert(data.allEqual);
H.write('cross-census.json', data);
console.log(JSON.stringify({
  complete: data.complete, potentialGridForks: data.potentialGridForks, modelPairs: data.modelPairs,
  maxBacktracks: data.maxBacktracks, maxSearches: data.maxSearches, allEqual: data.allEqual
}, null, 2));
