'use strict';
// SA-Opus scratch loader: loads the engine sources of generator/tests/node-runner.js (engine, variants,
// word lists; no UI) into a fresh vm context, optionally applying in-memory source patches. No repository
// file is written. Usage: const { load } = require('./lib/engine.js'); const SG = load({ patches }).SG;
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GEN = path.resolve(__dirname, '..', '..', '..', '..', '..', 'generator');
const ENGINE_FILES = [
  '../core/js/engine/ns.js',
  '../core/js/engine/errors.js',
  '../core/js/engine/bits.js',
  '../core/js/engine/budget.js',
  'js/engine/rng.js',
  '../core/js/engine/model.js',
  '../core/js/engine/constraints.js',
  '../core/js/engine/combo-table.js',
  '../core/js/engine/dfs-solver.js',
  '../core/js/engine/techniques.js',
  '../core/js/engine/logical-solver.js',
  '../core/js/engine/tech-basic.js',
  '../core/js/engine/tech-subset.js',
  '../core/js/engine/tech-fish.js',
  '../core/js/engine/tech-wing.js',
  '../core/js/engine/tech-chain.js',
  '../core/js/engine/tech-als.js',
  '../core/js/engine/tech-cage.js',
  '../core/js/engine/tech-ineq.js',
  '../core/js/engine/classic-model.js',
  '../core/js/engine/model-aids.js',
  'js/engine/difficulty.js',
  'js/engine/full-grid.js',
  'js/engine/symmetry.js',
  'js/engine/digger.js',
  'js/engine/events.js',
  'js/engine/explain-data.js',
  'js/engine/pipeline.js',
  'js/engine/replay.js',
  'js/variants/registry.js',
  'js/variants/classic.js',
  'js/variants/mega.js',
  'js/variants/extra-regions.js',
  'js/variants/jigsaw.js',
  'js/variants/killer.js',
  'js/variants/greater-than.js',
  'js/variants/multigrid.js',
  'js/variants/wordoku.js',
  'assets/wordlists/isograms.en.js',
  'assets/wordlists/isograms.vi.js'
];

// patches: { 'relative/file.js': [[searchString, replacement], ...] }; every search string must occur once.
// `options.global`: load into this process's own context (vm.runInThisContext, as node-runner.js does), which
// avoids the slower global lookups of a vm.createContext sandbox; then only one engine per process.
function load(options) {
  const opts = options || {};
  const patches = opts.patches || {};
  const sandbox = {
    console: console, performance: performance, Date: Date, Math: Math, setTimeout: setTimeout,
    clearTimeout: clearTimeout, queueMicrotask: queueMicrotask
  };
  const context = opts.global ? null : vm.createContext(sandbox);
  const applied = {};
  for (const rel of ENGINE_FILES) {
    const abs = path.join(GEN, rel);
    let code = fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const list = patches[rel] || [];
    for (const [search, replacement] of list) {
      const at = code.indexOf(search);
      if (at === -1 || code.indexOf(search, at + 1) !== -1) {
        throw new Error('patch for ' + rel + ' must match exactly once: ' + search.slice(0, 80));
      }
      code = code.slice(0, at) + replacement + code.slice(at + search.length);
      applied[rel] = (applied[rel] || 0) + 1;
    }
    if (context === null) vm.runInThisContext(code, { filename: abs });
    else vm.runInContext(code, context, { filename: abs });
  }
  for (const rel of Object.keys(patches)) {
    if ((applied[rel] || 0) !== patches[rel].length) throw new Error('patch not applied: ' + rel);
  }
  return { SG: context === null ? globalThis.SG : context.SG, context: context };
}

// Seeds of the frozen MS18c qualification (docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json).
function ms18cRequests(key) {
  const j = require(path.resolve(GEN, '..', 'docs', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
    'qualification-v3.json'));
  const cell = j.cells.find((c) => c.variant + '/' + c.level === key);
  if (!cell) throw new Error('no MS18c cell ' + key);
  return cell.requests;
}

// The puzzle identity of perf-helper.js serialize(): givens, solution, regions, cages, signs, symbols.
function puzzleText(result) {
  const model = result.model;
  const parts = [
    'g:' + Array.prototype.join.call(result.givens, ','),
    's:' + Array.prototype.join.call(result.solution, ','),
    'r:' + Array.prototype.join.call(model.layout.cellRegion, ',')
  ];
  parts.push('c:' + model.cages.map((cage) => Array.prototype.join.call(cage.cells, '.') + '=' + cage.sum)
    .join(';'));
  parts.push('q:' + model.inequalities.map((q) => q.a + '<' + q.b).join(';'));
  parts.push('y:' + (model.symbols && model.symbols.labels ? model.symbols.labels.join('') : ''));
  return parts.join('|');
}

function sha(text) {
  return require('crypto').createHash('sha256').update(text).digest('hex').slice(0, 16);
}

// Offers a hidden level to this process (as tests/fixtures/tool-records.js withRequestedLevel does).
function offerLevel(SG, variantId, level) {
  const def = SG.variants.get(variantId);
  const original = def.difficultySupport;
  if (original.indexOf(level) !== -1) return;
  def.difficultySupport = SG.difficulty.LEVELS.filter((name) => original.indexOf(name) !== -1 || name === level);
}

module.exports = { load, ms18cRequests, puzzleText, sha, offerLevel, GEN };
