'use strict';

/*
 * Test-side candidate of N4 (T13a; plan 4.4 N4 items 1 and 2): within one solve, the grouped chain graph and its
 * adjacency are built once and reused while the candidates and the values of the state stay equal. A reuse replays
 * the journal of the checks of the construction (and of the adjacency), so that the parent budget is asked exactly
 * as often, and ends the call at the same work, as in the original code. The module is a patch of
 * core/js/engine/tech-chain.js for lib/load.cjs, applied to the working tree by plain.cjs --patch-b.
 */

const REUSE = `  // N4 candidate: the graph and the adjacency of the last complete construction of one solve (keyed by its
  // ctx), with the journal of the checks that the construction made.
  const reuse = new WeakMap();

  function matches(entry, model, state, ctx, spec) {
    if (entry.model !== model || entry.complete !== ctx.completeUnits) return false;
    if (entry.groupLimit !== spec.groupLimit || entry.workLimit !== spec.workLimit) return false;
    const cand = state.candidates;
    const val = state.value;
    if (entry.candidates.length !== cand.length || entry.values.length !== val.length) return false;
    for (let i = 0; i < cand.length; i++) if (entry.candidates[i] !== cand[i]) return false;
    for (let i = 0; i < val.length; i++) if (entry.values[i] !== val[i]) return false;
    return true;
  }

  function reusableGraph(model, state, ctx, spec) {
    const entry = reuse.get(ctx);
    if (entry !== undefined && matches(entry, model, state, ctx, spec)) {
      for (let j = 0; j < entry.journal.length; j++) {
        try {
          ctx.check();
        } catch (err) {
          if (err && err.code === 'budget.exceeded') {
            return { nodes: [], weak: [], strong: [], complete: false, work: entry.journal[j], capHit: null };
          }
          throw err;
        }
      }
      return entry.graph;
    }
    const limits = graphLimits({ groupLimit: spec.groupLimit, workLimit: spec.workLimit });
    const journal = [];
    const rec = Object.create(ctx);
    const run = { ctx: rec, limit: limits.work, work: 0, checkedAt: 0, ticks: 0 };
    Object.defineProperty(rec, 'check', {
      value: function () {
        journal.push(run.work);
        ctx.check();
      }
    });
    try {
      const built = constructGraph(model, state, rec, limits.groups, run);
      const graph = { nodes: built.nodes, weak: built.weak, strong: built.strong, complete: true, work: run.work,
        capHit: null };
      reuse.set(ctx, {
        model: model,
        complete: ctx.completeUnits,
        groupLimit: spec.groupLimit,
        workLimit: spec.workLimit,
        candidates: Int32Array.from(state.candidates),
        values: Int32Array.from(state.value),
        built: built,
        work: run.work,
        journal: Int32Array.from(journal),
        graph: graph,
        adjacency: null,
        adjacencyChecks: 0
      });
      return graph;
    } catch (err) {
      reuse.delete(ctx);
      let capHit = null;
      if (err === WORK_CAP) capHit = 'work';
      else if (err === GROUP_CAP) capHit = 'nodes';
      else if (!(err && err.code === 'budget.exceeded')) throw err;
      return { nodes: [], weak: [], strong: [], complete: false, work: run.work, capHit: capHit };
    }
  }

  function reusableAdjacency(model, state, ctx, graph) {
    const entry = reuse.get(ctx);
    if (entry !== undefined && entry.graph === graph && entry.adjacency !== null) {
      for (let k = 0; k < entry.adjacencyChecks; k++) {
        ctx.check();
      }
      return entry.adjacency;
    }
    let checks = 0;
    const counting = Object.create(ctx);
    Object.defineProperty(counting, 'check', {
      value: function () {
        checks++;
        ctx.check();
      }
    });
    const adjacency = searchAdjacency(model, state, counting, graph);
    if (entry !== undefined && entry.graph === graph) {
      entry.adjacency = adjacency;
      entry.adjacencyChecks = checks;
    }
    return adjacency;
  }

`;

const COMMENT = '  // The bounded grouped attempt:';

module.exports = {
  'core/js/engine/tech-chain.js': [
    [COMMENT, REUSE + COMMENT],
    [
      'const built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit: spec.workLimit });',
      'const built = reusableGraph(model, state, ctx, spec);'
    ],
    [
      'const adjacency = searchAdjacency(model, state, ctx, graph);',
      'const adjacency = reusableAdjacency(model, state, ctx, graph);'
    ]
  ]
};
