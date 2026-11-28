'use strict';

/*
 * The in-memory patches of the admission profile (T14b step 2): one entry per mechanism that a conditional item of
 * plan 2.2 would change. `PATCHES` is the `patches` object of `loadEngine`; every required search occurs exactly
 * once in its file, the optional entry (N4's reusableGraph) is included only when its anchor occurs exactly once
 * in the file read when the table is applied. The timers and counters are those of profile-hooks.cjs; the
 * entries only measure and return what the original code returns.
 */

const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const CHAIN = 'core/js/engine/tech-chain.js';
const DIGGER = 'generator/js/engine/digger.js';
const FISH = 'core/js/engine/tech-fish.js';
const ALS = 'core/js/engine/tech-als.js';
const DFS = 'core/js/engine/dfs-solver.js';

function wrap(file, anchor, timer, optional) {
  return { file, anchor, kind: 'wrap', timer, optional: optional === true, replacement: null };
}

function inline(file, anchor, replacement) {
  return { file, anchor, kind: 'inline', timer: null, optional: false, replacement };
}

const TABLE = [
  wrap(CHAIN, 'function constructGraph(model, state, ctx, groupLimit, run) {', 'N5.construction'),
  wrap(CHAIN, 'function searchAdjacency(model, state, ctx, graph) {', 'N5.adjacency'),
  wrap(CHAIN, 'function scanGrouped(model, state, ctx, spec, graph, g) {', 'N5.search'),
  wrap(CHAIN, 'function reusableGraph(model, state, ctx, spec) {', 'N4.reuse', true),
  inline(DIGGER, 'const objectiveResult = objective(givens, solution, group, ctx.budget, stats);',
    'const objectiveResult = SG.__ig5Time(\'N7.pool\', objective, [givens, solution, group, ctx.budget, stats]);'),
  inline(DIGGER, 'const keeper = createKeeper(spec, level, budget);',
    'const keeper = createKeeper(spec, level, budget); SG.__ig5Keeper = keeper;'),
  wrap(DIGGER, 'function rateCounted(model, givens, budget, caps) {', 'N8.rate'),
  wrap(FISH, 'function finnedOf(model, state, info, f) {', 'N1b.cover'),
  wrap(ALS, 'function enumerate(model, state, ctx, work, limits) {', 'N4b.enumerate'),
  inline(DFS, 'next.candidates.set(cand);', '(SG.__ig5Count(\'K2.dfsCopy\', cand.length), next.candidates.set(cand));')
];

function countIn(text, search) {
  let n = 0;
  for (let at = text.indexOf(search); at !== -1; at = text.indexOf(search, at + 1)) n++;
  return n;
}

// [search, replacement] of one table entry: a wrap keeps the original body under the name of NAME + 'Raw'.
function pairOf(entry) {
  if (entry.kind === 'inline') return [entry.anchor, entry.replacement];
  const m = /^function (\w+)\(([^)]*)\) \{$/.exec(entry.anchor);
  if (m === null) throw new Error('not a function declaration: ' + entry.anchor);
  return [entry.anchor, entry.anchor + '\n    return SG.__ig5Time(\'' + entry.timer + '\', ' + m[1] +
    'Raw, arguments);\n  }\n  function ' + m[1] + 'Raw(' + m[2] + ') {'];
}

function readTree(repoPath) {
  return fs.readFileSync(path.join(REPO, ...repoPath.split('/')), 'utf8').replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');
}

// { patches, optional } for the table: `readText(repoPath)` gives the text of a file of the source (the tree by
// default). A required anchor that does not occur exactly once is an error; an optional one that does not is
// left out and reported false.
function buildPatches(readText) {
  const read = readText === undefined ? readTree : readText;
  const patches = {};
  const optional = {};
  for (const entry of TABLE) {
    const text = read(entry.file);
    const present = countIn(text, entry.anchor) === 1;
    if (entry.optional) {
      optional['N4.reuse'] = present;
      if (!present) continue;
    } else if (!present) {
      throw new Error('anchor does not occur exactly once in ' + entry.file + ': ' + entry.anchor);
    }
    if (patches[entry.file] === undefined) patches[entry.file] = [];
    patches[entry.file].push(pairOf(entry));
  }
  return { patches, optional };
}

const BUILT = buildPatches();

module.exports = { PATCHES: BUILT.patches, OPTIONAL: BUILT.optional, TABLE, buildPatches, pairOf, countIn };
