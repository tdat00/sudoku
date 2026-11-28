// SA-Opus scratch check (T23 publication table, 2026-11-28): runs Generator quick suites with the six new offers of
// the T22b record applied in memory (the support lists of greaterThan normal and expert, jigsaw9 nightmare, mega16
// nightmare, sohei nightmare and samurai hell2, and their PERF_TARGETS rows), to find the quick assertions that pin
// the current population. Nothing on disk changes; the runner is compiled from its own text with `runFile` patched.
// Run from Q:\git\sudoku\generator:
//   node ../docs/improve-generating/evidence/sa-opus/t23-table/sim-offers.cjs [--suite=<names>]
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const PATCHES = {
  'js/variants/greater-than.js': [["difficultySupport: ['veryEasy', 'easy', 'hard', 'master', 'hell2'],",
    "difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],"]],
  'js/variants/jigsaw.js': [["difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],",
    "difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],"]],
  'js/variants/mega.js': [["difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2']),",
    "difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2']),"]],
  'js/variants/multigrid.js': [
    ["definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master']),",
      "definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),"],
    ["definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),",
      "definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2']),"]],
  'tests/fixtures/perf-helper.js': [
    ['greaterThan: row(300, 700, null, 6000, null, 10000, null, null, 10000),',
      'greaterThan: row(300, 700, 10000, 6000, 10000, 10000, null, null, 10000),'],
    ['jigsaw9: row(150, 1905, 350, 900, null, 2000, null, null, 10000),',
      'jigsaw9: row(150, 1905, 350, 900, null, 2000, 10000, null, 10000),'],
    ['mega16: row(1500, 4000, 4000, 10000, null, 10000, null, null, 30000),',
      'mega16: row(1500, 4000, 4000, 10000, null, 10000, 30000, null, 30000),'],
    ['samurai: row(3000, null, 8000, 20000, 20000, 20000, null, null, null),',
      'samurai: row(3000, null, 8000, 20000, 20000, 20000, null, null, 30000),'],
    ['sohei: row(3000, null, 8000, 20000, 20000, 20000, null, null, 30000)',
      'sohei: row(3000, null, 8000, 20000, 20000, 20000, 30000, null, 30000)']]
};
const applied = {};
globalThis.__patchSource = function (relPath, code) {
  const key = relPath.split(path.sep).join('/');
  const list = PATCHES[key];
  if (!list) return code;
  let out = code;
  for (const [a, b] of list) {
    const at = out.indexOf(a);
    if (at === -1 || out.indexOf(a, at + 1) !== -1) throw new Error('patch does not match once: ' + key + ': ' + a);
    out = out.slice(0, at) + b + out.slice(at + a.length);
    applied[key] = (applied[key] || 0) + 1;
  }
  return out;
};
process.on('exit', () => {
  console.log('[sim] patches applied: ' + JSON.stringify(applied));
});
const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const before = "  const code = fs.readFileSync(abs, 'utf8').replace(/^\\uFEFF/, '');";
let src = fs.readFileSync(runnerPath, 'utf8');
if (src.indexOf(before) === -1) throw new Error('runner text changed');
src = src.replace(before, "  const code = globalThis.__patchSource(relPath, fs.readFileSync(abs, 'utf8').replace(/^\\uFEFF/, ''));");
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(src, runnerPath);
