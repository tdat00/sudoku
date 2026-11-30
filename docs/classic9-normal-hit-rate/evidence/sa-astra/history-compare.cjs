'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const cp = require('child_process');
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const output = path.join(__dirname, 'history-compare.json');
if (fs.existsSync(output)) throw new Error('Refusing to overwrite historical evidence');
function git(args) {
  return cp.execFileSync('git', args, { cwd: repo, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}
const result = {
  meta: {
    command: ['node', path.relative(repo, __filename)], node: process.version,
    started: new Date().toISOString(), complete: false,
    scope: 'Read historical objects with git show; no checkout, working-tree edit or index/ref change',
    seeds: '7000-7099', options: {}, scriptHash:
      crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex')
  },
  records: []
};
function write() {
  fs.writeFileSync(output, JSON.stringify(result, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
}
const allStarted = performance.now();
for (const shortCommit of ['00647f9f', '091a44b6']) {
  const commit = git(['rev-parse', shortCommit]).trim();
  const runner = git(['show', commit + ':generator/tests/node-runner.js']);
  const files = vm.runInNewContext(/const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(runner)[1])
    .filter(file => /(?:^js\/engine\/|^js\/variants\/|core\/js\/engine\/)/.test(file));
  const context = vm.createContext({ console, performance, TextEncoder, TextDecoder });
  const hash = crypto.createHash('sha256');
  for (const file of files) {
    const relative = path.posix.normalize(path.posix.join('generator', file));
    const text = git(['show', commit + ':' + relative]);
    hash.update(relative + '\0' + text + '\0');
    vm.runInContext(text, context, { filename: commit + ':' + relative });
  }
  const SG = context.SG;
  const model = SG.variants.get('classic9').build({}, null);
  const record = { commit, files, sourceHash: hash.digest('hex'), rows: [] };
  result.records.push(record);
  write();
  for (let seed = 7000; seed <= 7099; seed++) {
    if (performance.now() - allStarted > 440000) throw new Error('440-second admission stop');
    const started = performance.now();
    const puzzle = SG.digger.generate(model, 'normal', SG.rng.create(seed), {});
    record.rows.push({
      seed, exact: puzzle.exact, achieved: puzzle.achieved, score: puzzle.rating.score,
      attempts: puzzle.attempts, samples: puzzle.samples, warnings: puzzle.warnings,
      required: SG.difficulty.requiredOf(puzzle.rating, 'normal', model),
      elapsedMs: performance.now() - started,
      givens: Array.from(puzzle.givens), solution: Array.from(puzzle.solution), rating: puzzle.rating
    });
    write();
  }
  record.hits = record.rows.filter(row => row.exact === true).length;
  record.missedSeeds = record.rows.filter(row => !row.exact).map(row => row.seed);
  record.allUnique = record.rows.every(row => SG.dfs.countSolutions(model, row.givens, 2) === 1);
  record.allRatingSame = record.rows.every(row => {
    const rating = SG.difficulty.rate(model, row.givens);
    return rating.solved && rating.score === row.score && rating.level === row.achieved;
  });
  if (!record.allUnique || !record.allRatingSame) throw new Error('Historical validation failed');
  console.log(JSON.stringify({ commit, hits: record.hits, missedSeeds: record.missedSeeds }));
}
const before = result.records[0].rows;
const after = result.records[1].rows;
result.comparison = {
  losses: before.filter((row, i) => row.exact && !after[i].exact).map(row => row.seed),
  gains: before.filter((row, i) => !row.exact && after[i].exact).map(row => row.seed),
  changedPuzzles: before.filter((row, i) => JSON.stringify(row.givens) !== JSON.stringify(after[i].givens))
    .map(row => row.seed)
};
result.meta.complete = true;
result.meta.finished = new Date().toISOString();
write();
console.log(JSON.stringify(result.comparison, null, 2));
