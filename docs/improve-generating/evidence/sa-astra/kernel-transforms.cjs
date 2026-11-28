'use strict';

const H = require('.\\engine-loader.cjs');

function fish(text) {
  const helper = `
  function astraFinsPossible(model, info, f, pool) {
    if (pool <= f.size) return false;
    if (!info.astraMaxCover) {
      info.astraMaxCover = [0, 0];
      for (let orient = 0; orient < 2; orient++) {
        for (let j = 0; j < info.boxUnits.length; j++) {
          const box = info.boxUnits[j];
          const covers = new Set();
          for (const cell of model.units[box]) {
            const cover = info.lineOf[1 - orient][cell];
            if (info.boxOf[cell] === box && cover >= 0) covers.add(cover);
          }
          info.astraMaxCover[orient] = Math.max(info.astraMaxCover[orient], covers.size);
        }
      }
    }
    if (pool > f.size + info.astraMaxCover[f.orient]) return false;
    const boxes = new Set();
    for (let s = 0; s < f.size; s++) {
      const i = info.finPick[s];
      for (let k = 0; k < info.finCount[i]; k++) {
        const box = info.boxOf[info.finCell[i * info.finStride + k]];
        if (box >= 0) boxes.add(box);
      }
    }
    for (const box of boxes) {
      const forced = new Set();
      for (let s = 0; s < f.size; s++) {
        const i = info.finPick[s];
        for (let k = 0; k < info.finCount[i]; k++) {
          const offset = i * info.finStride + k;
          if (info.boxOf[info.finCell[offset]] !== box) forced.add(info.finCover[offset]);
        }
      }
      if (forced.size <= f.size) return true;
    }
    return false;
  }
`;
  text = H.replaceOnce(text, '  function finnedOf(model, state, info, f) {',
    helper + '  function finnedOf(model, state, info, f) {');
  return H.replaceOnce(text, '    if (pool < size) return null;',
    '    if (!astraFinsPossible(model, info, f, pool)) return null;');
}

function als(text) {
  text = H.replaceOnce(text,
    '  function sees(model, a, b) { return model.peers[a].indexOf(b) !== -1; }',
    `  const astraPeerTables = new WeakMap();
  function sees(model, a, b) {
    let table = astraPeerTables.get(model);
    if (!table) {
      table = new Uint8Array(model.cellCount * model.cellCount);
      for (let c = 0; c < model.cellCount; c++) {
        for (const p of model.peers[c]) table[c * model.cellCount + p] = 1;
      }
      astraPeerTables.set(model, table);
    }
    return table[a * model.cellCount + b] === 1;
  }`);
  return H.replaceOnce(text,
    '    const common = commonDigits(a.digits, b.digits);\n    if (common.length < 2) return null;',
    `    let aMask = 0;
    let bMask = 0;
    for (const digit of a.digits) aMask |= 1 << (digit - 1);
    for (const digit of b.digits) bMask |= 1 << (digit - 1);
    const mask = aMask & bMask;
    if ((mask & (mask - 1)) === 0) return null;
    const common = commonDigits(a.digits, b.digits);`);
}

function leftovers(text) {
  const start = text.indexOf('  function scanLeftovers(model, state, ctx, run) {');
  const end = text.indexOf('  // The seam of the tests: an explicit work limit', start);
  if (start < 0 || end < 0) throw new Error('leftover scan anchors missing');
  const replacement = `
  const astraLeftoverPlans = new WeakMap();
  function astraLeftoverPlan(model, complete) {
    const completeKey = Array.from(complete).join(',');
    const cached = astraLeftoverPlans.get(model);
    if (cached && cached.key === completeKey) return cached;
    const rows = [], cols = [], regions = [], actions = [];
    for (let u = 0; u < model.units.length; u++) {
      if (complete[u] !== 1) continue;
      const kind = model.unitMeta[u].kind;
      if (kind === 'row') rows.push(u);
      else if (kind === 'col') cols.push(u);
      else if (kind === 'region') regions.push(u);
    }
    const inLine = new Uint8Array(model.cellCount);
    const inRegion = new Uint8Array(model.cellCount);
    const lines = [], boxes = [];
    let charge = 0;
    function choose(pool, mark, selected, n, depth, from, then) {
      for (let i = from; i <= pool.length - (n - depth); i++) {
        charge++;
        const cells = model.units[pool[i]];
        if (Array.from(cells).some((c) => mark[c] !== 0)) continue;
        for (const c of cells) mark[c] = 1;
        selected[depth] = pool[i];
        if (depth + 1 < n) choose(pool, mark, selected, n, depth + 1, i + 1, then);
        else then();
        for (const c of cells) mark[c] = 0;
      }
    }
    for (let n = 1; n <= LEFTOVER_LIMITS.units; n++) {
      for (const pool of [rows, cols]) {
        choose(pool, inLine, lines, n, 0, 0, () => {
          choose(regions, inRegion, boxes, n, 0, 0, () => {
            const a = [], b = [];
            for (let j = 0; j < n; j++) {
              for (const c of model.units[lines[j]]) if (!inRegion[c]) a.push(c);
              for (const c of model.units[boxes[j]]) if (!inLine[c]) b.push(c);
            }
            if (a.length > LEFTOVER_LIMITS.cells || a.length + b.length === 0) return;
            actions.push({ charge, a: a.sort(numeric), b: b.sort(numeric),
              lines: lines.slice(0, n), regions: boxes.slice(0, n) });
            charge = 0;
          });
        });
      }
    }
    const plan = { key: completeKey, actions, trailing: charge };
    astraLeftoverPlans.set(model, plan);
    return plan;
  }
  function scanLeftovers(model, state, ctx, run) {
    const plan = astraLeftoverPlan(model, ctx.completeUnits);
    const weights = [];
    for (let d = 0; d < model.digits; d++) weights.push(Math.pow(SIGNATURE_RADIX, d));
    const frame = { model, state, run, weights, lineUnits: [], regionUnits: [] };
    for (const action of plan.actions) {
      for (let i = 0; i < action.charge; i++) spendLeftover(run);
      frame.lineUnits = action.lines;
      frame.regionUnits = action.regions;
      const found = leftoverConclusion(frame, action.a, action.b);
      if (found !== null) return found === LEFTOVER_DECLINED ? null : found;
    }
    for (let i = 0; i < plan.trailing; i++) spendLeftover(run);
    return null;
  }

`;
  return text.slice(0, start) + replacement + text.slice(end);
}

function checked(text, file) {
  return text.split('\n').map((line, i) => line.replace(
    /(^|[^\w.])((?:run\.)?ctx)\.check\(\);/g,
    (_, prefix, receiver) => prefix + 'SG.__recordCheck(' + JSON.stringify(file + ':' + (i + 1)) +
      ', ' + (receiver === 'run.ctx' ? 'run.work' : 'null') + '); ' + receiver + '.check();'
  )).join('\n');
}

function transform(kind, logChecks) {
  return function (file, text) {
    const base = H.path.basename(file);
    const chosen = base === 'tech-fish.js' || base === 'tech-als.js' || base === 'tech-subset.js';
    if (chosen && logChecks) text = checked(text, file);
    if (kind === 'fish' && base === 'tech-fish.js') text = fish(text);
    if (kind === 'als' && base === 'tech-als.js') text = als(text);
    if (kind === 'leftovers' && base === 'tech-subset.js') text = leftovers(text);
    return text;
  };
}

module.exports = { transform };
