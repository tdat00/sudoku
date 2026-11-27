'use strict';

/*
 * Positions of the boundary mode (plan 4.2, T03a): the one schema `ig5-boundary-positions-1`, its validator and the
 * one conversion from a position to a model and a state, shared by the preparation, the validator, the child
 * (lib/boundary-child.cjs) and the pin scripts of T04 and T08. A captured position carries the plain wire model
 * and the `candidates` and `value` of the state of a call of the canonical solve; a fixed position names a recipe
 * that builds its model and state from the test fixtures of the loaded source.
 */

const vm = require('vm');

const SCHEMA = 'ig5-boundary-positions-1';
const FAMILIES = ['fish', 'leftovers', 'als', 'chain'];
const FAMILY_OF = {
  finnedXWing: 'fish',
  finnedSwordfish: 'fish',
  lawOfLeftovers: 'leftovers',
  alsXz: 'als',
  sueDeCoq: 'als',
  'alsPatterns.enumerate': 'als',
  forcingChain: 'chain',
  forcingChainLong: 'chain'
};
const RECIPES = ['als.m16-all3', 'als.m16-two', 'als.sdc-base', 'als.samurai-blank', 'chain.c4-blank.fresh',
  'chain.c4-blank.primed'];
const POSITION_KEYS = ['positionId', 'family', 'kind', 'request', 'recipe', 'model', 'candidates', 'value', 'primer',
  'measured', 'free'];
const FREE_KEYS = ['checks', 'work', 'capHit', 'outcome'];
const CAP_HITS = [null, 'work', 'records', 'nodes'];
const FIXTURES = ['core/tests/fixtures/classic.js', 'core/tests/fixtures/testkit.js'];
const SDC_BASE = { R1C1: '1234', R1C2: '1234', R1C5: '12', R2C3: '34' };

function reject(where, problem) {
  throw new Error(where + ': ' + problem);
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function closed(value, where, keys) {
  if (!isObject(value)) reject(where, 'must be an object');
  const at = (key) => (where === 'file' ? key : where + '.' + key);
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) reject(at(key), 'is missing');
  }
  for (const key of Object.keys(value)) {
    if (keys.indexOf(key) === -1) reject(at(key), 'is not a field of the schema');
  }
}

function text(value, where) {
  if (typeof value !== 'string' || value === '') reject(where, 'must be a non-empty string');
}

function whole(value, where, min) {
  if (!Number.isInteger(value) || value < min) reject(where, 'must be an integer of at least ' + min);
}

function integerArray(value, where, length) {
  if (!Array.isArray(value) || value.length !== length || !value.every((x) => Number.isInteger(x))) {
    reject(where, 'must be an array of ' + length + ' integers');
  }
}

function validateFree(free, where) {
  closed(free, where, FREE_KEYS);
  if (!Array.isArray(free.checks)) reject(where + '.checks', 'must be an array');
  free.checks.forEach((check, i) => {
    const at = where + '.checks[' + i + ']';
    closed(check, at, ['ordinal', 'position', 'siteId']);
    if (check.ordinal !== i + 1) reject(at + '.ordinal', 'must be ' + (i + 1));
    if (check.position !== null && typeof check.position !== 'number' && typeof check.position !== 'string') {
      reject(at + '.position', 'must be a number, a string or null');
    }
    if (check.siteId !== null) text(check.siteId, at + '.siteId');
  });
  if (free.work !== null) whole(free.work, where + '.work', 0);
  if (CAP_HITS.indexOf(free.capHit) === -1) reject(where + '.capHit', 'must be null, work, records or nodes');
  text(free.outcome, where + '.outcome');
}

function validatePosition(p, where, draft) {
  closed(p, where, POSITION_KEYS);
  text(p.positionId, where + '.positionId');
  if (FAMILIES.indexOf(p.family) === -1) reject(where + '.family', 'must be one of ' + FAMILIES.join(', '));
  if (p.kind !== 'captured' && p.kind !== 'fixed') reject(where + '.kind', 'must be captured or fixed');
  text(p.measured, where + '.measured');
  if (FAMILY_OF[p.measured] !== p.family) reject(where + '.measured', 'is not a callable of the family ' + p.family);
  if (p.primer !== null && p.primer !== 'forcingChain') reject(where + '.primer', 'must be null or forcingChain');
  if (p.kind === 'captured') {
    closed(p.request, where + '.request', ['variant', 'level', 'seed', 'call']);
    text(p.request.variant, where + '.request.variant');
    text(p.request.level, where + '.request.level');
    whole(p.request.seed, where + '.request.seed', 0);
    whole(p.request.call, where + '.request.call', 1);
    if (p.recipe !== null) reject(where + '.recipe', 'must be null for a captured position');
    if (!isObject(p.model)) reject(where + '.model', 'must be a plain model object');
    whole(p.model.cellCount, where + '.model.cellCount', 1);
    integerArray(p.candidates, where + '.candidates', p.model.cellCount);
    integerArray(p.value, where + '.value', p.model.cellCount);
    if (p.primer !== null) reject(where + '.primer', 'must be null for a captured position');
  } else {
    if (p.request !== null) reject(where + '.request', 'must be null for a fixed position');
    if (RECIPES.indexOf(p.recipe) === -1) reject(where + '.recipe', 'must be one of ' + RECIPES.join(', '));
    if (p.model !== null) reject(where + '.model', 'must be null for a fixed position');
    if (p.candidates !== null) reject(where + '.candidates', 'must be null for a fixed position');
    if (p.value !== null) reject(where + '.value', 'must be null for a fixed position');
    if ((p.primer === 'forcingChain') !== (p.recipe === 'chain.c4-blank.primed')) {
      reject(where + '.primer', 'must be forcingChain for chain.c4-blank.primed and null for the others');
    }
  }
  if (draft && p.free === null) return;
  validateFree(p.free, where + '.free');
}

// Throws an Error "<path>: <problem>" for the first part of `json` that is not as the schema says. With
// `options.draft` the `free` of a position may still be null (the list before its free runs).
function validatePositionsFile(json, options) {
  const draft = options !== undefined && options !== null && options.draft === true;
  closed(json, 'file', ['schema', 'reference', 'positions']);
  if (json.schema !== SCHEMA) reject('schema', 'must be ' + SCHEMA);
  if (typeof json.reference !== 'string' || !/^[0-9a-f]{40}$/.test(json.reference)) {
    reject('reference', 'must be a full commit id');
  }
  if (!Array.isArray(json.positions) || json.positions.length === 0) {
    reject('positions', 'must be a non-empty array');
  }
  const seen = new Set();
  json.positions.forEach((p, i) => {
    validatePosition(p, 'positions[' + i + ']', draft);
    if (seen.has(p.positionId)) reject('positions[' + i + '].positionId', 'is a duplicate');
    seen.add(p.positionId);
  });
  return true;
}

function popcount(mask) {
  let n = 0;
  for (let m = mask; m !== 0; m >>>= 1) n += m & 1;
  return n;
}

function maskOf(digits) {
  let mask = 0;
  for (let i = 0; i < digits.length; i++) mask |= 1 << (Number(digits.charAt(i)) - 1);
  return mask;
}

function cellOfLabel(SG, model, label) {
  for (let c = 0; c < model.cellCount; c++) {
    if (SG.model.cellLabel(model, c).toUpperCase() === label) return c;
  }
  throw new Error('no cell ' + label);
}

// The model and state of a fixed position; the fixtures of the loaded source must be loaded (loadFixtures).
function fixedOf(SG, recipe) {
  if (recipe === 'als.m16-all3' || recipe === 'als.m16-two') {
    const model = SG.fixtures.models.boxGrid('als-16', 4, 4);
    const state = SG.model.initState(model);
    if (recipe === 'als.m16-all3') {
      state.candidates.fill(3);
    } else {
      const rng = SG.testkit.rng.create(1);
      for (let c = 0; c < model.cellCount; c++) {
        let mask = 0;
        while (popcount(mask) < 2) mask |= 1 << rng.int(model.digits);
        state.candidates[c] = mask;
      }
    }
    return { model, state };
  }
  if (recipe === 'als.sdc-base') {
    const model = SG.classicModel.build(9);
    const state = SG.model.initState(model);
    for (const label of Object.keys(SDC_BASE)) {
      state.candidates[cellOfLabel(SG, model, label)] = maskOf(SDC_BASE[label]);
    }
    return { model, state };
  }
  if (recipe === 'als.samurai-blank') {
    const model = SG.fixtures.models.samurai();
    return { model, state: SG.model.initState(model) };
  }
  if (recipe === 'chain.c4-blank.fresh' || recipe === 'chain.c4-blank.primed') {
    const model = SG.classicModel.build(4);
    return { model, state: SG.model.initState(model) };
  }
  throw new Error('unknown recipe: ' + String(recipe));
}

// Runs the classic fixtures and the test kit of `source`, in the alphabetical fixture order of the runner.
function loadFixtures(source) {
  const loader = require('./load.cjs');
  for (const file of FIXTURES) vm.runInThisContext(loader.readSource(source, file), { filename: file });
}

function modelOf(SG, position) {
  if (position.kind === 'captured') return SG.model.create(position.model);
  return fixedOf(SG, position.recipe).model;
}

function stateOf(position) {
  if (position.kind !== 'captured') throw new Error('a fixed position is built by its recipe (build)');
  const value = Int32Array.from(position.value);
  let unsolved = 0;
  for (let i = 0; i < value.length; i++) if (value[i] === 0) unsolved++;
  return { candidates: Int32Array.from(position.candidates), value, unsolvedCount: unsolved };
}

// A fresh model and state of any position.
function build(SG, position) {
  if (position.kind === 'captured') return { model: modelOf(SG, position), state: stateOf(position) };
  return fixedOf(SG, position.recipe);
}

module.exports = {
  SCHEMA, FAMILIES, FAMILY_OF, RECIPES, validatePositionsFile, modelOf, stateOf, build, fixedOf, loadFixtures
};
