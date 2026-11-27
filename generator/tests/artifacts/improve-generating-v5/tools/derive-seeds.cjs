'use strict';

// Derives the fresh confirmation, diagnostic and admission-pilot seeds (plan 4.3) and writes
// manifests/confirm-seeds.json and manifests/diagnostic-seeds.json. Run from the repository root.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const H = path.join(ROOT, 'generator', 'tests', 'artifacts', 'improve-generating-v5');
const MANIFESTS = path.join(H, 'manifests');
const QUALIFICATION = path.join(ROOT, 'docs', 'difficulty-v3', 'evidence', 'MS18c', 'merge', 'qualification-v3.json');

const BASE = 20261127;
const KERNEL_ORDER = ['N1', 'N2', 'N3', 'N6', 'N4'];
const TARGET_SLOTS = 20;
const CONTROL_SLOTS = 5;
const DIAG_SLOTS = 5;
const MAX_J = 100;
const REGRESSION_SEEDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946];
const ANALYSIS_ONLY_SEED = 1111;
const DIAG_CELLS = ['classic9/hell1', 'diagonalX/hell1', 'samurai/hell1'];
const PILOT_CELL = 'killer/hell2';
const PILOT_KEY = 'pilot:killer/hell2';

const CONFIRM_RULE = 'SG.rng.create(20261127).fork(\'ig-v5-confirm|\' + kernel + \'|\' + variant + \'|\' + level' +
  ' + \'|\' + i + \'|\' + j).seed, for j = 0, 1, ...: the first value that is not a request seed of the MS18c ' +
  'record, not one of the 20 regression seeds, not 1111 and not already chosen in either seed file';
const DIAG_RULE = 'SG.rng.create(20261127).fork(\'ig-v5-diag|hell1|\' + variant + \'|\' + level + \'|\' + i + ' +
  '\'|\' + j).seed (pilot cell killer/hell2: \'ig-v5-pilot|N4|killer|hell2|\' + i + \'|\' + j), for j = 0, 1, ...: ' +
  'the first value that is not a request seed of the MS18c record, not one of the 20 regression seeds, not 1111 ' +
  'and not already chosen in either seed file';

function loadEngine() {
  if (globalThis.SG && globalThis.SG.rng) return globalThis.SG.rng;
  ['core/js/engine/ns.js', 'core/js/engine/errors.js', 'generator/js/engine/rng.js'].forEach(function (rel) {
    const abs = path.join(ROOT, rel);
    vm.runInThisContext(fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, ''), { filename: abs });
  });
  return globalThis.SG.rng;
}

function readQualification() {
  return JSON.parse(fs.readFileSync(QUALIFICATION, 'utf8').replace(/^\uFEFF/, ''));
}

function rejectionSet(qualification) {
  const set = new Set(REGRESSION_SEEDS);
  set.add(ANALYSIS_ONLY_SEED);
  qualification.cells.forEach(function (cell) {
    cell.requests.forEach(function (r) { set.add(r.seed); });
  });
  return set;
}

function toJson(obj) {
  return JSON.stringify(obj, null, 2).replace(/\n/g, '\r\n') + '\r\n';
}

function deriveAll(kernels, qualification) {
  const rng = loadEngine();
  const rejected = rejectionSet(qualification);
  const chosen = new Set();

  function slotsOf(tagOf, count) {
    const list = [];
    for (let i = 1; i <= count; i++) {
      let found = null;
      for (let j = 0; j <= MAX_J; j++) {
        const seed = rng.create(BASE).fork(tagOf(i, j)).seed;
        if (!rejected.has(seed) && !chosen.has(seed)) {
          found = { slot: i, seed: seed, j: j };
          break;
        }
      }
      if (found === null) throw new Error('more than ' + MAX_J + ' collision steps for slot ' + i);
      chosen.add(found.seed);
      list.push(found);
    }
    return list;
  }

  const confirm = { schema: 'ig5-seeds-1', base: BASE, rule: CONFIRM_RULE, kernels: {} };
  KERNEL_ORDER.forEach(function (k) {
    const def = kernels.kernels[k];
    const cells = {};
    const plan = def.targets.map(function (t) { return [t[0], TARGET_SLOTS]; })
      .concat(def.controls.map(function (c) { return [c, CONTROL_SLOTS]; }));
    plan.forEach(function (entry) {
      const parts = entry[0].split('/');
      if (cells[entry[0]]) throw new Error('cell listed twice in ' + k + ': ' + entry[0]);
      cells[entry[0]] = slotsOf(function (i, j) {
        return 'ig-v5-confirm|' + k + '|' + parts[0] + '|' + parts[1] + '|' + i + '|' + j;
      }, entry[1]);
    });
    confirm.kernels[k] = cells;
  });

  const diagnostic = { schema: 'ig5-seeds-1', base: BASE, rule: DIAG_RULE, cells: {} };
  DIAG_CELLS.forEach(function (cell) {
    const parts = cell.split('/');
    diagnostic.cells[cell] = slotsOf(function (i, j) {
      return 'ig-v5-diag|hell1|' + parts[0] + '|' + parts[1] + '|' + i + '|' + j;
    }, DIAG_SLOTS);
  });
  const pilot = PILOT_CELL.split('/');
  diagnostic.cells[PILOT_KEY] = slotsOf(function (i, j) {
    return 'ig-v5-pilot|N4|' + pilot[0] + '|' + pilot[1] + '|' + i + '|' + j;
  }, DIAG_SLOTS);

  return { confirm: confirm, diagnostic: diagnostic };
}

function readKernels() {
  return JSON.parse(fs.readFileSync(path.join(MANIFESTS, 'kernels.json'), 'utf8').replace(/^\uFEFF/, ''));
}

function main() {
  const derived = deriveAll(readKernels(), readQualification());
  fs.writeFileSync(path.join(MANIFESTS, 'confirm-seeds.json'), toJson(derived.confirm));
  fs.writeFileSync(path.join(MANIFESTS, 'diagnostic-seeds.json'), toJson(derived.diagnostic));
  let maxJ = 0;
  let count = 0;
  const lists = [];
  Object.keys(derived.confirm.kernels).forEach(function (k) {
    Object.keys(derived.confirm.kernels[k]).forEach(function (c) { lists.push(derived.confirm.kernels[k][c]); });
  });
  Object.keys(derived.diagnostic.cells).forEach(function (c) { lists.push(derived.diagnostic.cells[c]); });
  lists.forEach(function (list) {
    list.forEach(function (s) { count++; if (s.j > maxJ) maxJ = s.j; });
  });
  console.log('seeds written: ' + count + ' (largest collision step j = ' + maxJ + ')');
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = {
  ROOT, H, MANIFESTS, QUALIFICATION, BASE, REGRESSION_SEEDS, ANALYSIS_ONLY_SEED, KERNEL_ORDER,
  loadEngine, readQualification, rejectionSet, deriveAll, readKernels, toJson
};
