'use strict';
// SA-Opus: in-memory prototypes of audit items, as source patches for lib/engine.js. Never applied to a
// repository file.
//
// n1: Neon's N1, the pruned finnedOf of tech-fish.js. Before the cover combinations of a base combination
// are enumerated, the combination is rejected when no cover combination can give a finned fish:
//  - pool === size: choosing every cover leaves no fin (finnedFindingOf needs fins > 0);
//  - no fin box is feasible: the fins of a pattern lie in one single-owner box B, so every candidate outside
//    B (and every candidate in no box) must be on a chosen cover; when, for every box B holding a candidate,
//    the covers of the candidates outside B are more than `size`, no choice of `size` covers works.
// Both are necessary conditions only, the enumeration order is unchanged and `spend` stays outside finnedOf,
// so findings, work, capHit and the ctx.check() sequence are unchanged by construction.
const N1_HELPER = [
  '  // N1 (prototype): is there a box B such that the covers of the candidates outside B are at most size?',
  '  function finBoxFeasible(info, f, size) {',
  '    const stride = info.finStride;',
  '    const mark = info.finPoolMark;',
  '    if (info.finTmp === undefined) info.finTmp = new Int32Array(info.finPool.length);',
  '    const tmp = info.finTmp;',
  '    for (let s = 0; s < size; s++) {',
  '      const i = info.finPick[s];',
  '      for (let k = 0; k < info.finCount[i]; k++) {',
  '        const box = info.boxOf[info.finCell[i * stride + k]];',
  '        if (box === -1) continue;',
  '        let forced = 0;',
  '        let ok = true;',
  '        for (let s2 = 0; s2 < size && ok; s2++) {',
  '          const i2 = info.finPick[s2];',
  '          for (let k2 = 0; k2 < info.finCount[i2]; k2++) {',
  '            if (info.boxOf[info.finCell[i2 * stride + k2]] === box) continue;',
  '            const cover = info.finCover[i2 * stride + k2];',
  '            if (mark[cover] === 0) {',
  '              mark[cover] = 1;',
  '              tmp[forced++] = cover;',
  '              if (forced > size) {',
  '                ok = false;',
  '                break;',
  '              }',
  '            }',
  '          }',
  '        }',
  '        for (let q = 0; q < forced; q++) mark[tmp[q]] = 0;',
  '        if (ok) return true;',
  '      }',
  '    }',
  '    return false;',
  '  }',
  '',
  '  // The finned fish of the chosen base lines'
].join('\n');

// n2: Neon's N2 with exact work accounting. The unit walk of scanLeftovers (which line and region choices are
// tried, and so every unit spend) depends on the model and its complete units only, so it is computed once per
// model into a plan: for each choice that leaves at most LEFTOVER_LIMITS.cells cells over, the number of unit
// spends since the previous such choice, its units and its two cell lists; then the spends after the last.
// A call replays the spends one by one through spendLeftover (same checks, same cap position) and runs the
// unchanged leftoverConclusion on the planned choices only, in the original order.
const N2_PLAN = [
  '  const leftoverPlans = new WeakMap();',
  '',
  '  function leftoverPlan(model, ctx) {',
  '    const known = leftoverPlans.get(model);',
  '    if (known !== undefined && known.complete === ctx.completeUnits) return known;',
  '    const rows = [];',
  '    const cols = [];',
  '    const regions = [];',
  '    for (let u = 0; u < model.units.length; u++) {',
  '      if (ctx.completeUnits[u] !== 1) continue;',
  '      const kind = model.unitMeta[u].kind;',
  '      if (kind === \'row\') rows.push(u);',
  '      else if (kind === \'col\') cols.push(u);',
  '      else if (kind === \'region\') regions.push(u);',
  '    }',
  '    const inLine = new Uint8Array(model.cellCount);',
  '    const inRegion = new Uint8Array(model.cellCount);',
  '    const lineUnits = [];',
  '    const regionUnits = [];',
  '    const events = [];',
  '    let pending = 0;',
  '    function choose(pool, mark, chosen, depth, from, n, then) {',
  '      const last = pool.length - (n - depth);',
  '      for (let i = from; i <= last; i++) {',
  '        pending++;',
  '        const cells = model.units[pool[i]];',
  '        let free = true;',
  '        let k;',
  '        for (k = 0; k < cells.length && free; k++) free = mark[cells[k]] === 0;',
  '        if (!free) continue;',
  '        for (k = 0; k < cells.length; k++) mark[cells[k]] = 1;',
  '        chosen[depth] = pool[i];',
  '        if (depth + 1 < n) choose(pool, mark, chosen, depth + 1, i + 1, n, then);',
  '        else then(n);',
  '        for (k = 0; k < cells.length; k++) mark[cells[k]] = 0;',
  '      }',
  '    }',
  '    function choice(n) {',
  '      const cellsA = [];',
  '      const cellsB = [];',
  '      for (let i = 0; i < n; i++) {',
  '        const line = model.units[lineUnits[i]];',
  '        for (let k = 0; k < line.length; k++) if (inRegion[line[k]] === 0) cellsA.push(line[k]);',
  '        const region = model.units[regionUnits[i]];',
  '        for (let k = 0; k < region.length; k++) if (inLine[region[k]] === 0) cellsB.push(region[k]);',
  '      }',
  '      if (cellsA.length > LEFTOVER_LIMITS.cells) return;',
  '      events.push({ spends: pending, n: n, lineUnits: lineUnits.slice(0, n),',
  '        regionUnits: regionUnits.slice(0, n), cellsA: cellsA.sort(numeric), cellsB: cellsB.sort(numeric) });',
  '      pending = 0;',
  '    }',
  '    for (let n = 1; n <= LEFTOVER_LIMITS.units; n++) {',
  '      for (let orientation = 0; orientation < 2; orientation++) {',
  '        choose(orientation === 0 ? rows : cols, inLine, lineUnits, 0, 0, n, function (m) {',
  '          choose(regions, inRegion, regionUnits, 0, 0, m, choice);',
  '        });',
  '      }',
  '    }',
  '    const plan = { complete: ctx.completeUnits, events: events, tail: pending };',
  '    leftoverPlans.set(model, plan);',
  '    return plan;',
  '  }',
  '',
  '  function scanLeftovers(model, state, ctx, run) {',
  '    const plan = leftoverPlan(model, ctx);',
  '    const weights = [];',
  '    for (let d = 0; d < model.digits; d++) weights.push(Math.pow(SIGNATURE_RADIX, d));',
  '    const frame = { model: model, state: state, run: run, weights: weights, n: 0, lineUnits: null,',
  '      regionUnits: null };',
  '    const events = plan.events;',
  '    for (let e = 0; e < events.length; e++) {',
  '      const ev = events[e];',
  '      for (let k = 0; k < ev.spends; k++) spendLeftover(run);',
  '      frame.n = ev.n;',
  '      frame.lineUnits = ev.lineUnits;',
  '      frame.regionUnits = ev.regionUnits;',
  '      const found = leftoverConclusion(frame, ev.cellsA, ev.cellsB);',
  '      if (found !== null) return found === LEFTOVER_DECLINED ? null : found;',
  '    }',
  '    for (let k = 0; k < plan.tail; k++) spendLeftover(run);',
  '    return null;',
  '  }',
  '',
  '  function scanLeftoversReference(model, state, ctx, run) {'
].join('\n');

// n3: Neon's N3, the ALS-XZ pair phase only: the common digits as a mask of the two records (iterated in
// ascending order, as the sorted list), and sees() through a per-model peer matrix. The same units are charged
// in the same order (one per pair, one per tried (x, z), one per visited pivot peer).
const N3_PAIR = [
  '  const peerMatrices = new WeakMap();',
  '  function peerMatrixOf(model) {',
  '    let at = peerMatrices.get(model);',
  '    if (at === undefined) {',
  '      const n = model.cellCount;',
  '      at = new Uint8Array(n * n);',
  '      for (let c = 0; c < n; c++) {',
  '        const ps = model.peers[c];',
  '        for (let k = 0; k < ps.length; k++) at[c * n + ps[k]] = 1;',
  '      }',
  '      peerMatrices.set(model, at);',
  '    }',
  '    return at;',
  '  }',
  '',
  '  function restrictedCommonAt(at, n, a, b, x) {',
  '    const inA = a.occurrences[x];',
  '    const inB = b.occurrences[x];',
  '    for (let i = 0; i < inA.length; i++) {',
  '      const row = inA[i] * n;',
  '      for (let j = 0; j < inB.length; j++) if (at[row + inB[j]] === 0) return false;',
  '    }',
  '    return true;',
  '  }',
  '',
  '  function xzTargetsAt(at, n, model, state, ctx, work, a, b, z) {',
  '    const zCells = a.occurrences[z].concat(b.occurrences[z]);',
  '    const bit = 1 << (z - 1);',
  '    const pivot = model.peers[a.occurrences[z][0]];',
  '    const targets = [];',
  '    for (let i = 0; i < pivot.length; i++) {',
  '      chargeUnit(work, ctx);',
  '      const c = pivot[i];',
  '      if (state.value[c] !== 0 || (state.candidates[c] & bit) === 0) continue;',
  '      const row = c * n;',
  '      let all = true;',
  '      for (let q = 0; q < zCells.length && all; q++) all = at[row + zCells[q]] === 1;',
  '      if (all) targets.push(c);',
  '    }',
  '    return targets;',
  '  }',
  '',
  '  function xzOfPair(model, state, ctx, work, a, b) {',
  '    if (sharesCell(a.cells, b.cells)) return null;',
  '    const m = a.mask & b.mask;',
  '    if ((m & (m - 1)) === 0) return null;',
  '    const at = peerMatrixOf(model);',
  '    const n = model.cellCount;',
  '    for (let rx = m; rx !== 0; rx &= rx - 1) {',
  '      const x = 32 - Math.clz32(rx & -rx);',
  '      if (!restrictedCommonAt(at, n, a, b, x)) continue;',
  '      for (let rz = m; rz !== 0; rz &= rz - 1) {',
  '        const z = 32 - Math.clz32(rz & -rz);',
  '        if (z === x) continue;',
  '        chargeUnit(work, ctx);',
  '        const targets = xzTargetsAt(at, n, model, state, ctx, work, a, b, z);',
  '        if (targets.length > 0) return xzFinding(model, a, b, x, z, targets);',
  '      }',
  '    }',
  '    return null;',
  '  }',
  '',
  '  function xzOfPairReference(model, state, ctx, work, a, b) {'
].join('\n');

// n4: Neon's N4 (1) only: forcingChainLong reuses the grouped graph and the search adjacency that
// forcingChain built on the same state (same model, complete units, limits, candidates and values), and calls
// ctx.check() as many times as the construction and the adjacency did, so the check count is unchanged. A
// construction ended by the parent budget is never kept; one ended by its own local cap is kept as that capped
// outcome (the same deterministic result), never as a completed negative.
const N4_ATTEMPT = [
  '    const __N4 = SG.__n4 || (SG.__n4 = { entry: null, hits: 0, misses: 0 });',
  '    const __e = __N4.entry;',
  '    let built = null;',
  '    if (__e !== null && __e.model === model && __e.complete === ctx.completeUnits &&',
  '        __e.groupLimit === spec.groupLimit && __e.workLimit === spec.workLimit &&',
  '        __sameArray(__e.cand, state.candidates) && __sameArray(__e.val, state.value)) {',
  '      for (let k = 0; k < __e.built.checks; k++) ctx.check();',
  '      built = __e.built;',
  '      __N4.hits++;',
  '    } else {',
  '      built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit: spec.workLimit });',
  '      __N4.misses++;',
  '      __N4.entry = built.complete || built.capHit !== null ? { model: model, complete: ctx.completeUnits,',
  '        groupLimit: spec.groupLimit, workLimit: spec.workLimit, cand: Int32Array.from(state.candidates),',
  '        val: Int32Array.from(state.value), built: built } : null;',
  '    }',
  ''
].join('\n');

// b1: Neon's B1 in the bounded objective of the guided dig. The core solver gets two optional caller hooks,
// options.onStep(id) after each applied step and options.stopBefore(id) before each tech.find, which ends the
// solve with the new status 'aborted'. boundedObjective's gate keeps P and W of the applied steps and stops
// before technique t when one application of t would already put the score at or above the band maximum:
// round(V + P' + 0.25 P' log2(1 + (W + w_t) / P')) >= max, P' = max(P, w_t). The ladder is ordered by weight
// and the score never decreases when a count grows, so such a solve could only end tooHard, stuck or at the
// guard: a refusal in every case. The refusal is logged as 'tooHard'.
const PATCH_B1 = {
  '../core/js/engine/logical-solver.js': [
    ['  const CONTRADICTION = 2;\n  const STATUS_NAMES = [\'stuck\', \'solved\', \'contradiction\'];\n',
      '  const CONTRADICTION = 2;\n  const ABORTED = 3;\n' +
      '  const STATUS_NAMES = [\'stuck\', \'solved\', \'contradiction\', \'aborted\'];\n'],
    ['    const effect = { placements: null, eliminations: null };\n',
      '    const effect = { placements: null, eliminations: null };\n' +
      '    const stopBefore = typeof ctx.options.stopBefore === \'function\' ? ctx.options.stopBefore : null;\n' +
      '    const onStep = typeof ctx.options.onStep === \'function\' ? ctx.options.onStep : null;\n'],
    ['        const tech = ladder[i];\n        const before = debug ? SG.model.cloneState(state) : null;\n',
      '        const tech = ladder[i];\n        if (stopBefore !== null && stopBefore(tech.id)) return ABORTED;\n' +
      '        const before = debug ? SG.model.cloneState(state) : null;\n'],
    ['      const first = counts[index]++ === 0;\n',
      '      const first = counts[index]++ === 0;\n      if (onStep !== null) onStep(tech.id);\n']
  ],
  'js/engine/digger.js': [
    ['      let report;\n      try {\n        report = SG.logicalSolver.solve(model, givens, options);\n',
      '      let report;\n      let gateP = 0;\n      let gateW = 0;\n      let empties = 0;\n' +
      '      for (let c = 0; c < givens.length; c++) if (givens[c] === 0) empties++;\n' +
      '      const weights = SG.difficulty.WEIGHTS;\n      const sc = SG.difficulty.SCORING;\n' +
      '      const gateV = sc.emptyCellMax * empties / (empties + sc.emptyCellHalf);\n' +
      '      options.onStep = function (id) { const w = weights[id]; gateW += w; if (w > gateP) gateP = w; };\n' +
      '      options.stopBefore = function (id) {\n        const w = weights[id];\n        const p = Math.max(gateP, w);\n' +
      '        return Math.round(gateV + p + sc.workFactor * p * Math.log2(1 + (gateW + w) / p)) >= spec.max;\n' +
      '      };\n' +
      '      try {\n        report = SG.logicalSolver.solve(model, givens, options);\n'],
    ['      if (!report.solved) return REFUSED_TECHNIQUES;\n      const score = SG.difficulty.classify(report, model).score;\n',
      '      if (report.status === \'aborted\') return REFUSED_TOO_HARD;\n' +
      '      if (!report.solved) return REFUSED_TECHNIQUES;\n      const score = SG.difficulty.classify(report, model).score;\n']
  ]
};

// n6: Neon's N6 for Greater-Than, as a prototype: withSigns builds the sign variant from the base model's
// immutable derived data (units, cellUnits, peers, unitMeta, layout, cages, symbols, fixedCells; content equal to
// what SG.model.create would rebuild) instead of SG.model.create, and the geometry-only scratch that does not
// read signs or cages is keyed by the shared units array instead of the model: the DFS workspace (its `model` is
// refreshed at each call), the tech-basic geometry, the techniques' complete-unit table and the fish info.
// Sign- and cage-dependent data (constraints plans with their extensions, tech-ineq analyses, combo tables)
// stays per model.
const PATCH_N6 = {
  'js/variants/greater-than.js': [
    ['    SG.ineq.ensureExtension();\n    const next = SG.model.create({\n      variantId: model.variantId,\n',
      '    SG.ineq.ensureExtension();\n' +
      '    const inequalities = signs.map(function (q) { return Object.freeze({ a: q.a, b: q.b }); });\n' +
      '    Object.freeze(inequalities);\n' +
      '    const next = Object.freeze({ variantId: model.variantId, cellCount: model.cellCount, digits: model.digits,\n' +
      '      units: model.units, cellUnits: model.cellUnits, peers: model.peers, unitMeta: model.unitMeta,\n' +
      '      cages: model.cages, inequalities: inequalities, layout: model.layout, symbols: model.symbols,\n' +
      '      fixedCells: model.fixedCells });\n' +
      '    const unused = ({\n      variantId: model.variantId,\n']
  ],
  '../core/js/engine/dfs-solver.js': [
    ['    let ws = workspaces.get(model);\n    if (ws === undefined) {\n',
      '    let ws = workspaces.get(model.units);\n    if (ws !== undefined) ws.model = model;\n    if (ws === undefined) {\n'],
    ['      workspaces.set(model, ws);\n', '      workspaces.set(model.units, ws);\n']
  ],
  '../core/js/engine/tech-basic.js': [
    ['    let geometry = geometries.get(model);\n    if (geometry === undefined) {\n      geometry = buildGeometry(model);\n' +
      '      geometries.set(model, geometry);\n',
    '    let geometry = geometries.get(model.units);\n    if (geometry === undefined) {\n' +
      '      geometry = buildGeometry(model);\n      geometries.set(model.units, geometry);\n']
  ],
  '../core/js/engine/techniques.js': [
    ['    let info = modelInfo.get(model);\n', '    let info = modelInfo.get(model.units);\n'],
    ['      modelInfo.set(model, info);\n', '      modelInfo.set(model.units, info);\n']
  ],
  '../core/js/engine/tech-fish.js': [
    ['    let info = infos.get(model);\n', '    let info = infos.get(model.units);\n'],
    ['    infos.set(model, info);\n', '    infos.set(model.units, info);\n']
  ]
};

// n4a: SA-Astra's N4a, the same reuse limited to completed constructions (a capped construction is rebuilt).
const N4A_ATTEMPT = N4_ATTEMPT.replace('__N4.entry = built.complete || built.capHit !== null ?',
  '__N4.entry = built.complete ?');

// n5a: exact cap prediction in constructGraph. The cell-pair and same-digit-pair sections charge one unit per
// pair before any test (C(k, 2) per cell with k >= 2 candidates, C(m, 2) per digit with m nodes) and make no
// other check; when that total does not fit in the allowance, charge up to the cap exactly as those loops
// would (same chargeGraph calls, same checks) and stop there with the same WORK_CAP.
const N5A_PATCH = ['    const weak = nodes.map(function () { return []; });\n    const strong = nodes.map(function () { return []; });\n',
  '    let pairCharges = 0;\n' +
  '    for (let k = 0; k < runs.length; k += 2) pairCharges += runs[k + 1] * (runs[k + 1] - 1) / 2;\n' +
  '    for (let d = 1; d <= digits; d++) pairCharges += byDigit[d].length * (byDigit[d].length - 1) / 2;\n' +
  '    if (run.work + pairCharges > run.limit) {\n      for (;;) chargeGraph(run);\n    }\n' +
  '    const weak = nodes.map(function () { return []; });\n    const strong = nodes.map(function () { return []; });\n'];

const PATCHES = {
  none: {},
  n5a: { '../core/js/engine/tech-chain.js': [N5A_PATCH] },
  n6: PATCH_N6,
  b1: PATCH_B1,
  n4: {
    '../core/js/engine/tech-chain.js': [
      ['  function constructGraph(model, state, ctx, groupLimit, run) {\n    ctx.check();\n',
        '  function __sameArray(a, b) {\n    if (a.length !== b.length) return false;\n' +
        '    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;\n    return true;\n  }\n\n' +
        '  function constructGraph(model, state, ctx, groupLimit, run) {\n    ctx.check();\n    run.checks++;\n'],
      ['    const geometry = graphGeometryOf(model);\n    ctx.check();\n',
        '    const geometry = graphGeometryOf(model);\n    ctx.check();\n    run.checks++;\n'],
      ['  function chargeGraph(run) {\n    if (run.work >= run.limit) throw WORK_CAP;\n' +
        '    if (run.work + 1 - run.checkedAt > WORK_CHECK_UNITS) {\n      run.ctx.check();\n',
      '  function chargeGraph(run) {\n    if (run.work >= run.limit) throw WORK_CAP;\n' +
        '    if (run.work + 1 - run.checkedAt > WORK_CHECK_UNITS) {\n      run.ctx.check();\n      run.checks++;\n'],
      ['    if (++run.ticks % WORK_CHECK_UNITS === 0) run.ctx.check();\n',
        '    if (++run.ticks % WORK_CHECK_UNITS === 0) {\n      run.ctx.check();\n      run.checks++;\n    }\n'],
      ['    const run = { ctx: ctx, limit: limits.work, work: 0, checkedAt: 0, ticks: 0 };\n',
        '    const run = { ctx: ctx, limit: limits.work, work: 0, checkedAt: 0, ticks: 0, checks: 0 };\n'],
      ['      return { nodes: built.nodes, weak: built.weak, strong: built.strong, complete: true, work: run.work,\n' +
        '        capHit: null };\n',
      '      return { nodes: built.nodes, weak: built.weak, strong: built.strong, complete: true, work: run.work,\n' +
        '        capHit: null, checks: run.checks };\n'],
      ['      return { nodes: [], weak: [], strong: [], complete: false, work: run.work, capHit: capHit };\n',
        '      return { nodes: [], weak: [], strong: [], complete: false, work: run.work, capHit: capHit,\n' +
        '        checks: run.checks };\n'],
      ['    const built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit: spec.workLimit });\n',
        N4_ATTEMPT],
      ['    return { singles: singles, wStart: wStart, wTo: wTo, sStart: sStart, sTo: sTo };\n',
        '    return { singles: singles, wStart: wStart, wTo: wTo, sStart: sStart, sTo: sTo,\n' +
        '      checks: Math.floor(ticks / WORK_CHECK_UNITS) };\n'],
      ['      const adjacency = searchAdjacency(model, state, ctx, graph);\n',
        '      let adjacency = graph.__adj;\n      if (adjacency !== undefined) {\n' +
        '        for (let k = 0; k < adjacency.checks; k++) ctx.check();\n      } else {\n' +
        '        adjacency = searchAdjacency(model, state, ctx, graph);\n        graph.__adj = adjacency;\n      }\n']
    ]
  },
  n1: {
    '../core/js/engine/tech-fish.js': [
      ['  // The finned fish of the chosen base lines (`info.finPick`) or null: every combination of covers among',
        N1_HELPER + ' (`info.finPick`) or null: every combination of covers among'],
      ['    for (let k = 0; k < pool; k++) info.finPoolMark[info.finPool[k]] = 0;\n    if (pool < size) return null;\n',
        '    for (let k = 0; k < pool; k++) info.finPoolMark[info.finPool[k]] = 0;\n' +
        '    if (pool <= size || !finBoxFeasible(info, f, size)) return null;\n']
    ]
  },
  n2: {
    '../core/js/engine/tech-subset.js': [
      ['  function scanLeftovers(model, state, ctx, run) {\n', N2_PLAN + '\n']
    ]
  },
  n3: {
    '../core/js/engine/tech-als.js': [
      ['    return { cells: cells, digits: digits, occurrences: occurrences };\n',
        '    return { cells: cells, digits: digits, occurrences: occurrences, mask: union };\n'],
      ['  function xzOfPair(model, state, ctx, work, a, b) {\n', N3_PAIR + '\n']
    ]
  }
};

PATCHES.n4a = {
  '../core/js/engine/tech-chain.js': PATCHES.n4['../core/js/engine/tech-chain.js'].map(function (p) {
    return p[1] === N4_ATTEMPT ? [p[0], N4A_ATTEMPT] : p;
  })
};

// Several prototypes at once: 'n1+n2+n3'.
function combine(names) {
  const out = {};
  names.forEach(function (name) {
    const p = PATCHES[name];
    if (p === undefined) throw new Error('unknown patch ' + name);
    Object.keys(p).forEach(function (file) { out[file] = (out[file] || []).concat(p[file]); });
  });
  return out;
}

function patchesOf(name) {
  return combine(name.split('+'));
}

module.exports = { patchesOf };
