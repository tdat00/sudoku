'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const os = require('os');
const childProcess = require('child_process');

const [mode, firstText, countText, outputName] = process.argv.slice(2);
const repo = path.resolve(__dirname, '..', '..', '..', '..');
const generator = path.join(repo, 'generator');
const runner = fs.readFileSync(path.join(generator, 'tests', 'node-runner.js'), 'utf8');
const sourceBlock = /const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(runner);
if (!sourceBlock) throw new Error('SOURCE_FILES was not found');
const files = vm.runInNewContext(sourceBlock[1]);
const sourceHash = crypto.createHash('sha256');
const executedSourceHash = crypto.createHash('sha256');
const patches = [];
function replaceOnce(text, before, after, label) {
  if (text.split(before).length !== 2) throw new Error('Patch mismatch: ' + label);
  patches.push(label);
  return text.replace(before, after);
}
function patchDigger(text) {
  if (!mode.startsWith('net-swap')) return text;
  const lf = text.replace(/\r\n/g, '\n');
  let patched = replaceOnce(lf,
    '    const additions = model.inequalities.length === 0;',
    "    const normalNetSwap = model.variantId === 'classic9' && spec.level === 'normal';\n" +
      '    const additions = model.inequalities.length === 0;', 'scope-net-swap');
  patched = replaceOnce(patched,
    '          if (clues - removed.length < ctx.minClues ||\n' +
      '              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit))) {',
    '          if (!normalNetSwap && (clues - removed.length < ctx.minClues ||\n' +
      '              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit)))) {',
    'defer-intermediate-floor');
  patched = replaceOnce(patched,
    '      const key = signPair === null ? keyOf(cand) : null;',
    [
      '      if (normalNetSwap && signPair === null) {',
      '        const nextClues = clues - (removed ? removed.length : 0) + (added ? added.length : 0);',
      '        const nextUnits = Int32Array.from(unitClues);',
      '        if (removed) removed.forEach(c => model.cellUnits[c].forEach(u => nextUnits[u]--));',
      '        if (added) added.forEach(c => model.cellUnits[c].forEach(u => nextUnits[u]++));',
      '        if (nextClues < ctx.minClues ||',
      '            (ctx.minCluesPerUnit > 0 && nextUnits.some(n => n < ctx.minCluesPerUnit))) {',
      '          stats.skipped++;',
      '          continue;',
      '        }',
      '      }',
      '      const key = signPair === null ? keyOf(cand) : null;'
    ].join('\n'), 'validate-final-state-floors');
  return patched;
}
for (const file of files) {
  const absolute = path.resolve(generator, file.replace(/\//g, '\\'));
  let text = fs.readFileSync(absolute, 'utf8');
  sourceHash.update(file + '\0' + text + '\0');
  if (file === 'js/engine/digger.js') text = patchDigger(text);
  executedSourceHash.update(file + '\0' + text + '\0');
  vm.runInThisContext(text, { filename: absolute });
}
const SG = globalThis.SG;
const first = Number(firstText);
const count = Number(countText);
if (!mode || !Number.isInteger(first) || !Number.isInteger(count) || count < 1 ||
    !outputName || !/^[a-zA-Z0-9._-]+\.json$/.test(outputName)) {
  throw new Error('Usage: measure.cjs MODE FIRST COUNT OUTPUT.json');
}
const output = path.join(__dirname, outputName);
if (fs.existsSync(output)) throw new Error('Refusing to overwrite ' + output);
const options = {};
if (mode === 'baseline' || mode === 'net-swap') {
  // The manual Normal batch calls the digger with exactly this empty options object.
} else if (/^attempts\d+$/.test(mode)) {
  options.maxAttempts = Number(mode.slice('attempts'.length));
} else if (/^tries\d+$/.test(mode)) {
  options.digTries = Number(mode.slice('tries'.length));
} else if (/^shallow\d+$/.test(mode)) {
  SG.digger.SHALLOW_SEARCH_RATINGS = Number(mode.slice('shallow'.length));
} else if (mode === 'target-high') {
  const original = SG.digger.targetPolicy.targetFor;
  SG.digger.targetPolicy.targetFor = function (spec, rng) {
    return spec.level === 'normal' ? spec.max - 1 : original(spec, rng);
  };
} else if (mode === 'target-none') {
  const original = SG.digger.targetPolicy.targetFor;
  SG.digger.targetPolicy.targetFor = function (spec, rng) {
    return spec.level === 'normal' ? null : original(spec, rng);
  };
} else if (mode === 'equal' || mode === 'net-swap-equal') {
  const original = SG.digger.targetPolicy.preferRated;
  SG.digger.targetPolicy.preferRated = function (cq, cs, iq, is, target) {
    return original(cq, cs, iq, is, target) || (cq === 0.5 && iq === 0.5 && cs === is);
  };
} else {
  throw new Error('Unknown mode ' + mode);
}
const model = SG.variants.get('classic9').build({}, null);
const spec = SG.difficulty.spec('normal', model);
const rows = [];
const result = {
  meta: {
    command: ['node', path.relative(repo, __filename)].concat(process.argv.slice(2)),
    mode, first, count, inputRoute: 'SG.digger.generate(model9, normal, SG.rng.create(seed), options)',
    options, node: process.version, platform: process.platform, arch: process.arch,
    cpu: os.cpus()[0].model, started: new Date().toISOString(),
    commit: childProcess.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(),
    sourceHash: sourceHash.digest('hex'), executedSourceHash: executedSourceHash.digest('hex'), patches, scriptHash:
      crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
    generatorVersion: SG.pipeline.GENERATOR_VERSION, ratingVersion: SG.difficulty.RATING_VERSION,
    spec, shallowSearchRatings: SG.digger.SHALLOW_SEARCH_RATINGS,
    validation: 'After every generation has finished, independent DFS, canonical re-rating with steps and floor solve',
    complete: false
  },
  rows
};
function write() {
  fs.writeFileSync(output, JSON.stringify(result, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
}
function percentile(values, p) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
}
const allStarted = performance.now();
write();
for (let index = 0; index < count; index++) {
  if (performance.now() - allStarted > 440000) throw new Error('440-second admission stop before next request');
  const seed = first + index;
  const started = performance.now();
  const wallStarted = Date.now();
  const puzzle = SG.digger.generate(model, 'normal', SG.rng.create(seed), options);
  const elapsedMs = performance.now() - started;
  const wallMs = Date.now() - wallStarted;
  const required = SG.difficulty.requiredOf(puzzle.rating, 'normal', puzzle.model);
  const classification = puzzle.exact ? 'exact' : !puzzle.rating.solved ? 'incomplete'
    : puzzle.rating.score < spec.min ? 'below-band' : puzzle.rating.score >= spec.max ? 'above-band'
      : required && !required.required ? 'shallow' : 'other';
  rows.push({
    index, seed, classification, exact: puzzle.exact, achieved: puzzle.achieved,
    score: puzzle.rating.score, clues: puzzle.clues, attempts: puzzle.attempts, samples: puzzle.samples,
    warnings: puzzle.warnings, elapsedMs, wallMs, target: puzzle.target, required, rating: puzzle.rating,
    termination: puzzle.exact ? 'exact' : puzzle.attempts === (options.maxAttempts || 8) ? 'attempt-limit' : 'other',
    givens: Array.from(puzzle.givens), solution: Array.from(puzzle.solution), work: puzzle.work
  });
  write();
  if ((index + 1) % 10 === 0 || !puzzle.exact) {
    console.log(JSON.stringify({ mode, done: index + 1, seed, classification,
      score: puzzle.rating.score, attempts: puzzle.attempts, elapsedMs: Math.round(elapsedMs) }));
  }
}
for (const row of rows) {
  const givens = Int32Array.from(row.givens);
  const solution = Int32Array.from(row.solution);
  const rerated = SG.difficulty.rate(model, givens, { collectSteps: true });
  const floor = SG.difficulty.certifyFloor(model, givens, 'normal', null);
  const unique = SG.dfs.countSolutions(model, givens, 2) === 1;
  const sound = rerated.steps.every(step =>
    step.placements.every(p => solution[p[0]] === p[1]) &&
    step.eliminations.every(e => solution[e[0]] !== e[1]));
  row.validation = {
    unique, validSolution: SG.model.isSolution(model, solution),
    givenMatch: row.givens.every((v, i) => v === 0 || v === row.solution[i]),
    minClues: row.clues >= spec.minClues,
    ratingSame: rerated.solved === true && rerated.level === row.achieved && rerated.score === row.score &&
      JSON.stringify(rerated.techniqueCounts) === JSON.stringify(row.rating.techniqueCounts),
    floor, requiredSame: floor.required === row.required.required, sound
  };
  if (Object.values(row.validation).some(v => v === false)) {
    write();
    throw new Error('Validation failed for seed ' + row.seed);
  }
}
const elapsed = rows.map(r => r.elapsedMs);
result.summary = {
  count: rows.length, hits: rows.filter(r => r.exact).length,
  classifications: rows.reduce((a, r) => { a[r.classification] = (a[r.classification] || 0) + 1; return a; }, {}),
  ms: {
    sum: elapsed.reduce((a, v) => a + v, 0), median: elapsed.slice().sort((a, b) => a - b)[Math.floor(count / 2)],
    p95: percentile(elapsed, 0.95), max: Math.max(...elapsed)
  },
  totalRatings: rows.reduce((a, r) => a + r.work.reduce((n, w) => n + w.ratings, 0), 0),
  totalAttempts: rows.reduce((a, r) => a + r.attempts, 0),
  missedSeeds: rows.filter(r => !r.exact).map(r => r.seed),
  validationAllPassed: true
};
result.meta.complete = true;
result.meta.finished = new Date().toISOString();
write();
console.log(JSON.stringify({ mode, output: path.relative(repo, output), summary: result.summary }, null, 2));
