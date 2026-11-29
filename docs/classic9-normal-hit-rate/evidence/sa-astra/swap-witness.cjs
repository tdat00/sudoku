'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const generator = path.join(repo, 'generator');
const runner = fs.readFileSync(path.join(generator, 'tests', 'node-runner.js'), 'utf8');
const files = vm.runInNewContext(/const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(runner)[1]);
for (const file of files) {
  const absolute = path.resolve(generator, file.replace(/\//g, '\\'));
  vm.runInThisContext(fs.readFileSync(absolute, 'utf8'), { filename: absolute });
}
const SG = globalThis.SG;
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'baseline-7000-7099.json'), 'utf8'));
const output = path.join(__dirname, 'swap-witness.json');
if (fs.existsSync(output)) throw new Error('Refusing to overwrite witness');
const model = SG.variants.get('classic9').build({}, null);
const spec = SG.difficulty.spec('normal', model);
const groups = SG.symmetry.groups(model, spec.symmetryDefault);
const rows = [];
for (const seed of [7043, 7001, 7009]) {
  const original = base.rows.find(row => row.seed === seed);
  const full = groups.filter(group => group.every(c => original.givens[c] !== 0));
  const empty = groups.filter(group => group.every(c => original.givens[c] === 0));
  let tested = 0;
  let witness = null;
  for (const removed of full) {
    for (const added of empty) {
      if (removed.length !== added.length) continue;
      const givens = original.givens.slice();
      removed.forEach(c => { givens[c] = 0; });
      added.forEach(c => { givens[c] = original.solution[c]; });
      if (model.units.some(unit => unit.filter(c => givens[c] !== 0).length < spec.minCluesPerUnit)) continue;
      tested++;
      if (SG.dfs.countSolutions(model, givens, 2) !== 1) continue;
      const rating = SG.difficulty.rate(model, givens, { collectSteps: true });
      const required = SG.difficulty.requiredOf(rating, 'normal', model);
      if (rating.solved && rating.level === 'normal' && required.required) {
        witness = {
          removed: Array.from(removed), added: Array.from(added), beforeScore: original.score,
          afterScore: rating.score, clues: original.clues, minClues: spec.minClues,
          intermediateClues: original.clues - removed.length,
          oldIntermediateCheckWouldSkip: original.clues - removed.length < spec.minClues,
          unitFloors: true, unique: true,
          independentFloor: SG.difficulty.certifyFloor(model, givens, 'normal', null),
          sound: rating.steps.every(step =>
            step.placements.every(p => original.solution[p[0]] === p[1]) &&
            step.eliminations.every(e => original.solution[e[0]] !== e[1])),
          givens, rating
        };
        break;
      }
    }
    if (witness) break;
  }
  rows.push({ seed, tested, witness });
}
const data = {
  meta: {
    command: ['node', path.relative(repo, __filename)], source: base.meta.commit,
    sourceHash: base.meta.sourceHash, scriptHash:
      crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
    completed: new Date().toISOString(), note: 'Unmodified production engine; zero-based cell indexes'
  },
  rows
};
fs.writeFileSync(output, JSON.stringify(data, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
console.log(JSON.stringify(rows.map(r => ({
  seed: r.seed, tested: r.tested, removed: r.witness && r.witness.removed,
  added: r.witness && r.witness.added, before: r.witness && r.witness.beforeScore,
  after: r.witness && r.witness.afterScore, oldSkips: r.witness && r.witness.oldIntermediateCheckWouldSkip
})), null, 2));
if (rows.some(r => !r.witness || !r.witness.sound)) process.exitCode = 1;
