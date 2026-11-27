'use strict';

/*
 * Test-side probes of the improve-generating harness (plan 4.2). A probe records the actual work position at
 * one bounded-finder `check()` site: it is applied in memory only, after the patches, and never changes
 * behaviour. The table is complete for the four bounded families at 372112c8; a later task that adds, moves or
 * removes a check() inside a probed function, or adds a bounded function with a check, adds an entry in the
 * same task. The id of an entry is diagnostic metadata of the site, never a compared field.
 */

const FISH = 'core/js/engine/tech-fish.js';
const SUBSET = 'core/js/engine/tech-subset.js';
const ALS = 'core/js/engine/tech-als.js';
const CHAIN = 'core/js/engine/tech-chain.js';
const CUT = '// The parent budget ended the enumeration';
const FIND_XZ = 'function findXz(model, state, ctx, opts) {';
const FIND_SDC = 'function findSueDeCoq(model, state, ctx, opts) {';
const SCAN_FORCING = 'function scanForcing(model, state, ctx, spec, r) {';
const CONSTRUCT = 'function constructGraph(model, state, ctx, groupLimit, run) {';
const ADJACENCY = 'function searchAdjacency(model, state, ctx, graph) {';
const SCAN_GROUPED = 'function scanGrouped(model, state, ctx, spec, graph, g) {';

function entry(id, file, fn, near, expr, optional) {
  return { id, file, fn, near: near || null, expr, optional: optional === true };
}

const PROBES = [
  entry('fish.entry', FISH, 'function findBounded(id, scan, model, state, ctx, workLimit) {', null, 'run.work'),
  entry('fish.spend', FISH, 'function spend(run) {', null, 'run.work'),
  entry('left.spend', SUBSET, 'function spendLeftover(run) {', null, 'run.work'),
  entry('left.entry', SUBSET, 'function findLeftovers(model, state, ctx, opts) {', null, 'run.work'),
  entry('als.spend', ALS, 'function spend(work, ctx) {', null, 'work.used'),
  entry('als.enum', ALS, 'function enumerate(model, state, ctx, work, limits) {', null, 'guard.used'),
  entry('als.xz.cut', ALS, FIND_XZ, CUT, 'work.used'),
  entry('als.xz.pre', ALS, FIND_XZ, '} else if (enumerated.capHit !== \'work\') {', 'work.used'),
  entry('als.xz.post', ALS, FIND_XZ, 'found = xzSearch(', 'work.used'),
  entry('als.checkpoint', ALS, 'function checkpoint(ctx, work) {', null, 'work.used'),
  entry('als.sdc.cut', ALS, FIND_SDC, CUT, 'work.used'),
  entry('als.sdc.post', ALS, FIND_SDC, 'found = sdcSearch(', 'work.used'),
  entry('chain.gate', CHAIN, 'function gate(run, n) {', null, 'run.work'),
  entry('chain.scan.entry', CHAIN, SCAN_FORCING, null, 'r.work'),
  entry('chain.scan.root', CHAIN, SCAN_FORCING, 'if (limit < 1) return findingOf(model, r, spec.id);', 'r.work'),
  entry('chain.refutes', CHAIN, 'function refutes(r, base, cell, digit, depth, level) {', null, 'r.work'),
  entry('chain.nishio', CHAIN, 'function scanNishio(model, state, ctx, spec, r) {', null, 'r.work'),
  entry('chain.charge', CHAIN, 'function chargeGraph(run) {', null, 'run.work'),
  entry('chain.tick', CHAIN, 'function tickGraph(run) {', null, 'run.work'),
  entry('chain.construct.entry', CHAIN, CONSTRUCT, null, 'run.work'),
  entry('chain.construct.geometry', CHAIN, CONSTRUCT, 'const geometry = graphGeometryOf(model);', 'run.work'),
  entry('chain.adjacency.units', CHAIN, ADJACENCY, null, '\'a\' + ticks'),
  entry('chain.adjacency.rows', CHAIN, ADJACENCY, 'const nodeOf = new Int32Array(widest);', '\'a\' + ticks'),
  entry('chain.grouped.entry', CHAIN, SCAN_GROUPED, null, 'g.construction'),
  entry('chain.grouped.root', CHAIN, SCAN_GROUPED, 'const limit = Math.min(spec.max, r.bestLength - 1);',
    'r.work'),
  entry('chain.fallback', CHAIN, 'function groupedForcing(model, state, ctx, spec) {', null,
    'g.construction + g.search')
];

const CHECK_CALL = '.check();';
const RECEIVER = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)$/;

function occurrences(text, needle) {
  const found = [];
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + 1)) found.push(at);
  return found;
}

// The offsets [start, end) of the body of the function declared at `declAt`: from the start of its line to the
// line before the next line that starts with two spaces and `function ` or `function* `.
function bodyOf(text, declAt) {
  const start = text.lastIndexOf('\n', declAt) + 1;
  const next = /\n {2}function\*? /g;
  next.lastIndex = text.indexOf('\n', declAt);
  const m = next.exec(text);
  return { start, end: m === null ? text.length : m.index + 1 };
}

function siteOf(text, entryDef, searchFrom, bodyEnd) {
  const at = text.indexOf(CHECK_CALL, searchFrom);
  if (at === -1 || at >= bodyEnd) throw new Error('probe site not found: ' + entryDef.id);
  const receiver = RECEIVER.exec(text.slice(Math.max(0, at - 40), at));
  if (receiver === null) throw new Error('probe site not found: ' + entryDef.id);
  return { at: at - receiver[1].length, receiver: receiver[1] };
}

// Applies the probes of `table` for `repoPath` to `text` (LF text); returns the new text and the applied ids.
function applyProbesTo(repoPath, text, table) {
  const edits = [];
  for (const entryDef of table.filter((e) => e.file === repoPath)) {
    const decl = occurrences(text, entryDef.fn);
    if (decl.length !== 1) {
      if (decl.length === 0 && entryDef.optional) continue;
      throw new Error('probe anchor not found: ' + entryDef.id);
    }
    const body = bodyOf(text, decl[0]);
    let searchFrom = decl[0] + entryDef.fn.length;
    if (entryDef.near !== null) {
      const hits = occurrences(text.slice(body.start, body.end), entryDef.near);
      if (hits.length !== 1) throw new Error('probe near not unique: ' + entryDef.id);
      searchFrom = body.start + hits[0];
    }
    const site = siteOf(text, entryDef, searchFrom, body.end);
    edits.push({
      id: entryDef.id,
      at: site.at,
      length: site.receiver.length + CHECK_CALL.length,
      text: '(SG.__ig5Probe && SG.__ig5Probe(' + entryDef.expr + ', \'' + entryDef.id + '\'), ' +
        site.receiver + '.check());'
    });
  }
  edits.sort((a, b) => b.at - a.at);
  for (let i = 1; i < edits.length; i++) {
    if (edits[i].at + edits[i].length > edits[i - 1].at) {
      throw new Error('probe sites overlap: ' + edits[i].id + ', ' + edits[i - 1].id);
    }
  }
  let out = text;
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at + e.length);
  return { text: out, applied: edits.map((e) => e.id).reverse() };
}

function applyProbes(repoPath, text) {
  return applyProbesTo(repoPath, text, PROBES).text;
}

module.exports = { PROBES, applyProbes, applyProbesTo };
