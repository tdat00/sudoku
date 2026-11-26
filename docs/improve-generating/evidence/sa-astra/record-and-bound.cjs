'use strict';

const H = require('.\\engine-loader.cjs');
const { SG } = H.load();
const qualificationPath = H.path.join(H.ROOT, 'docs', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
  'qualification-v3.json');
const raw = H.fs.readFileSync(qualificationPath);
const q = JSON.parse(raw);
const requested = [
  'mega16/nightmare', 'sohei/nightmare', 'samurai/nightmare', 'jigsaw9/nightmare',
  'greaterThan/nightmare', 'killer/hell2', 'samurai/hell2', 'greaterThan/normal',
  'greaterThan/expert', 'diagonalX/expert', 'greaterThan/master', 'classic9/nightmare',
  'hyper/nightmare', 'butterfly/nightmare'
];
const cells = q.cells.filter((c) => requested.includes(c.variant + '/' + c.level)).map((c) => ({
  key: c.variant + '/' + c.level, attempts: c.attempts, budget: c.budget, summary: c.summary,
  minimumObservedTimeFactor: c.summary.p95 / c.budget
}));
const highRateHidden = q.cells.filter((c) =>
  c.summary.verdict !== 'offered' && c.summary.rate >= 0.9 && c.summary.p95 > c.budget);
const hell = q.cells.filter((c) => c.level === 'hell1' && c.cellCount > 36);
const bounds = [55, 180, 250].map((e) => {
  const alone = SG.difficulty.breakdown({ nishioDeep: 1 }, e);
  const strictOther = 2600 * (Math.pow(2, (3599.5 - alone.empty - 2600) / 650) - 2);
  let maxWhole = Math.floor(strictOther);
  while (SG.difficulty.breakdown({ nishioDeep: 1, nakedSingle: maxWhole }, e).score >= 3600) maxWhole--;
  let maxQuarter = Math.floor(strictOther * 4) / 4;
  while (SG.difficulty.breakdown({ nishioDeep: 1, nakedSingle: maxQuarter }, e).score >= 3600) {
    maxQuarter -= 0.25;
  }
  return {
    e, emptyTerm: alone.empty, alone: alone.score,
    strictOtherWeightUpperBound: strictOther, maxWhole, maxQuarter,
    atWhole: SG.difficulty.breakdown({ nishioDeep: 1, nakedSingle: maxWhole }, e),
    afterWhole: SG.difficulty.breakdown({ nishioDeep: 1, nakedSingle: maxWhole + 1 }, e),
    twoDeep: SG.difficulty.breakdown({ nishioDeep: 2 }, e).score,
    deepNishio300: SG.difficulty.breakdown({ nishioDeep: 1, nishio: 1, hiddenQuad: 1 }, e).score
  };
});
const data = {
  identity: H.identity(),
  command: process.argv,
  qualificationSha256: H.hash(raw),
  qualificationIdentity: { engine: q.engine, machine: q.machine, totals: q.totals },
  cells,
  highRateTimeHidden: highRateHidden.map((c) => ({
    key: c.variant + '/' + c.level, hits: c.summary.hits, n: c.summary.n, p95: c.summary.p95
  })),
  realBoardHell1: {
    cells: hell.length,
    requests: hell.reduce((n, c) => n + c.summary.n, 0),
    hits: hell.reduce((n, c) => n + c.summary.hits, 0),
    errors: hell.reduce((n, c) => n + c.summary.errors, 0),
    approximate: hell.reduce((n, c) => n + c.summary.approximate, 0)
  },
  bounds,
  tier: SG.difficulty.tierTechniques('hell1', { variantId: 'classic9' }),
  twoDeepAtZeroEmpties: SG.difficulty.breakdown({ nishioDeep: 2 }, 0).score,
  notes: [
    'Formula-only counts demonstrate a necessary bound, not a realizable puzzle or sufficient condition.',
    'The weight sum may have quarter-point increments; maximum integer points is not the continuous bound.',
    'Qualification source identity and concurrency are retained; these are file-only recomputations.'
  ]
};
H.write('record-and-bound.json', data);
console.log(JSON.stringify({
  table: cells, highRateTimeHidden: data.highRateTimeHidden.length,
  realBoardHell1: data.realBoardHell1,
  bounds: bounds.map(({ e, alone, maxWhole, maxQuarter, twoDeep, deepNishio300 }) =>
    ({ e, alone, maxWhole, maxQuarter, twoDeep, deepNishio300 }))
}, null, 2));
