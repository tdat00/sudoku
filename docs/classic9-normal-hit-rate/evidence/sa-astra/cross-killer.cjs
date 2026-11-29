'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const probe = require(path.join(__dirname, '..', 'sa-opus', 'probe.cjs'));
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const generator = path.join(repo, 'generator');
const output = path.join(__dirname, 'cross-killer.json');
if (fs.existsSync(output)) throw new Error('Refusing to overwrite diagnostic');
const sourceList = vm.runInNewContext(/const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(
  fs.readFileSync(path.join(generator, 'tests', 'node-runner.js'), 'utf8'))[1]);
function replaceOnce(text, before, after) {
  if (text.split(before).length !== 2) throw new Error('Observer anchor mismatch: ' + before);
  return text.replace(before, after);
}
function countUnits(model, givens) {
  return Array.from(model.units, unit => Array.from(unit).filter(c => givens[c] !== 0).length);
}
const result = {
  meta: {
    command: ['node', path.relative(repo, __filename)], node: process.version,
    request: { variantId: 'killer', difficulty: 'expert', seed: '3514204290' },
    purpose: 'Compare complete G09 wires and inspect the claimed unit-floor precondition; not a performance run',
    requestBudgetMs: 150000, complete: false,
    scriptHash: crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
    peerPatchHash: crypto.createHash('sha256').update(fs.readFileSync(
      path.join(__dirname, '..', 'sa-opus', 'probe.cjs'))).digest('hex')
  },
  arms: []
};
function write() {
  fs.writeFileSync(output, JSON.stringify(result, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
}
const started = performance.now();
for (const name of ['baseline', 'netSwap']) {
  if (performance.now() - started > 240000) throw new Error('Insufficient remaining admission for second arm');
  const arm = { name, entries: [], netChecks: 0, firstDifference: null };
  result.arms.push(arm);
  globalThis.SG = {};
  globalThis.SA_CROSS = {
    entry(model, ctx, givens) {
      const counts = countUnits(model, givens);
      arm.entries.push({
        variant: model.variantId, level: ctx.spec.level, minCluesPerUnit: ctx.minCluesPerUnit,
        clues: Array.from(givens).filter(v => v !== 0).length,
        belowMinimumUnits: counts.map((n, i) => n < ctx.minCluesPerUnit ? i : -1).filter(i => i !== -1)
      });
    },
    candidate(model, ctx, current, cand, removed, added) {
      arm.netChecks++;
      if (arm.firstDifference || !added || !removed || ctx.minCluesPerUnit <= 0) return;
      const clues = Array.from(cand).filter(v => v !== 0).length;
      if (clues < ctx.minClues) return;
      const counts = countUnits(model, cand);
      const touched = [...new Set(Array.from(removed).flatMap(c => Array.from(model.cellUnits[c])))];
      const touchedPass = touched.every(u => counts[u] >= ctx.minCluesPerUnit);
      const allPass = counts.every(n => n >= ctx.minCluesPerUnit);
      if (touchedPass !== allPass) {
        arm.firstDifference = {
          touchedPass, allPass, minClues: ctx.minClues, minCluesPerUnit: ctx.minCluesPerUnit,
          removed: Array.from(removed), added: Array.from(added), touchedUnits: touched,
          current: Array.from(current), candidate: Array.from(cand), units: model.units.map(u => Array.from(u)),
          countsBefore: countUnits(model, current), countsAfter: counts
        };
      }
    }
  };
  const sourceHash = crypto.createHash('sha256');
  for (const file of sourceList) {
    const absolute = path.resolve(generator, file.replace(/\//g, '\\'));
    const original = fs.readFileSync(absolute, 'utf8');
    sourceHash.update(file + '\0' + original + '\0');
    let text = probe.textPatch(file, original, name === 'netSwap' ? [{ name: 'netSwap', value: null }] : []);
    if (file === 'js/engine/digger.js') {
      text = replaceOnce(text, '    const additions = model.inequalities.length === 0;',
        '    root.SA_CROSS.entry(model, ctx, givens);\n' +
        '    const additions = model.inequalities.length === 0;');
      if (name === 'netSwap') {
        text = replaceOnce(text, '        if (netCheck) {',
          '        if (netCheck) {\n' +
          '          root.SA_CROSS.candidate(model, ctx, givens, cand, removed, added);');
      }
    }
    vm.runInThisContext(text, { filename: absolute });
  }
  arm.sourceHash = sourceHash.digest('hex');
  const SG = globalThis.SG;
  const def = SG.variants.get('killer');
  const originalSupport = def.difficultySupport;
  def.difficultySupport = SG.difficulty.LEVELS.slice();
  let puzzle;
  try {
    puzzle = SG.pipeline.run(SG.store.toConfig(result.meta.request), null,
      SG.budget.create({ ms: result.meta.requestBudgetMs }));
  } finally {
    def.difficultySupport = originalSupport;
  }
  arm.wire = SG.replay.toPlainWire(puzzle);
  arm.wire.timings = {};
  arm.validation = {
    unique: SG.dfs.countSolutions(puzzle.model, puzzle.givens, 2) === 1,
    solution: SG.model.isSolution(puzzle.model, puzzle.solution),
    givens: Array.from(puzzle.givens).every((v, i) => v === 0 || v === puzzle.solution[i])
  };
  write();
  console.log(JSON.stringify({
    arm: name, entries: arm.entries.length,
    entriesBelowMinimum: arm.entries.filter(e => e.belowMinimumUnits.length).length,
    netChecks: arm.netChecks, helperCounterexample: !!arm.firstDifference,
    score: puzzle.rating.score, exact: puzzle.exact
  }));
}
function differences(a, b, prefix, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    out.push({ path: prefix, before: a, after: b });
    return;
  }
  for (const key of new Set(Object.keys(a).concat(Object.keys(b)))) {
    differences(a[key], b[key], prefix ? prefix + '.' + key : key, out);
  }
}
result.differences = [];
differences(result.arms[0].wire, result.arms[1].wire, '', result.differences);
result.meta.complete = true;
write();
console.log(JSON.stringify({ complete: true, differences: result.differences }, null, 2));
