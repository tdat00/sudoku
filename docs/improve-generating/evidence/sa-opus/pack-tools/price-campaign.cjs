'use strict';

// Pack-author pricing of the campaign manifest of improve-generating-v5 (T03b stop point, check-list 4.5).
// Run from the repository root:
//   node docs/improve-generating/evidence/sa-opus/pack-tools/price-campaign.cjs --preview
//   node docs/improve-generating/evidence/sa-opus/pack-tools/price-campaign.cjs --write [--file=<campaign.json>]
// --preview builds the draft in memory with the block rules of the T03b fix (FIX below) applied to scratch copies of
// tools/build-campaign.cjs and tools/validate-manifests.cjs (written to ./fixed and removed again), prices it,
// checks it with the patched checkCampaign and writes ../campaign-pricing.json (per family: id, the SHA-256 of its
// shape, the two bounds) and ../campaign-pricing.md.
// --write prices manifests/campaign.json (the draft rebuilt by the developer after the fix) in place: it checks that
// every family has the shape recorded by --preview (base, what and bounds aside) and copies the recorded bounds and
// total; then run tools/validate-manifests.cjs.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const childProcess = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');
const H = path.join(ROOT, 'generator', 'tests', 'artifacts', 'improve-generating-v5');
const TOOLS = path.join(H, 'tools');
const OUT = path.resolve(__dirname, '..');
const FIXED = path.join(__dirname, 'fixed');
const CEILING = 540;

// The T03b fix of the pack author's ruling: kernel and admission blocks sized at the p95 ms of the cell plus 10 s
// per slot; profile blocks of at most 150,000 ms.
const FIX = [
  ['const PROFILE_BLOCK_MS = 300000;', 'const PROFILE_BLOCK_MS = 150000;'],
  ['function slotBlocks(p50Ms, from, to) {\n  const perSlot = 4 * (p50Ms / 1000) + 4;',
    'function slotBlocks(p95Ms, from, to) {\n  const perSlot = 4 * (p95Ms / 1000) + 10;'],
  ['slotBlocks(rankMs(ctx.qualification, c.cell, 0.5), 1, c.target ? 10 : 5)',
    'slotBlocks(rankMs(ctx.qualification, c.cell, 0.95), 1, c.target ? 10 : 5)'],
  ['slotBlocks(rankMs(ctx.qualification, c.cell, 0.5), 11, 20)',
    'slotBlocks(rankMs(ctx.qualification, c.cell, 0.95), 11, 20)'],
  ["slotBlocks(rankMs(ctx.qualification, 'killer/hell2', 0.5), 1, 5)",
    "slotBlocks(rankMs(ctx.qualification, 'killer/hell2', 0.95), 1, 5)"]
];

function lf(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function loadFixed() {
  fs.mkdirSync(FIXED, { recursive: true });
  const abs = function (name) { return JSON.stringify(path.join(TOOLS, name)); };
  let builder = lf(fs.readFileSync(path.join(TOOLS, 'build-campaign.cjs'), 'utf8'));
  FIX.forEach(function (r) {
    const n = builder.split(r[0]).length - 1;
    if (n !== 1) throw new Error('fix text found ' + n + ' times: ' + r[0].slice(0, 60));
    builder = builder.replace(r[0], r[1]);
  });
  builder = builder.replace("require('./derive-seeds.cjs')", 'require(' + abs('derive-seeds.cjs') + ')')
    .replace("require('./build-corpus.cjs')", 'require(' + abs('build-corpus.cjs') + ')');
  let validator = lf(fs.readFileSync(path.join(TOOLS, 'validate-manifests.cjs'), 'utf8'));
  validator = validator.replace("require('./derive-seeds.cjs')", 'require(' + abs('derive-seeds.cjs') + ')')
    .replace("require('./build-corpus.cjs')", 'require(' + abs('build-corpus.cjs') + ')');
  fs.writeFileSync(path.join(FIXED, 'build-campaign.cjs'), builder);
  fs.writeFileSync(path.join(FIXED, 'validate-manifests.cjs'), validator);
  try {
    return {
      builder: require(path.join(FIXED, 'build-campaign.cjs')),
      validator: require(path.join(FIXED, 'validate-manifests.cjs'))
    };
  } finally {
    fs.rmSync(FIXED, { recursive: true, force: true });
  }
}

function ceil10(x) {
  return Math.ceil(x / 10) * 10;
}

// ---- measured and projected inputs ----

const E0_TOTAL = 725.968; // T02b F2: the six record.cjs --mode=e0 shards, 166.761 s the largest
const WINDOW_RUN = 110; // the largest request of baseline/e0 (sohei/nightmare 3775304032, 103.0 s) plus 7 s of loads
const CENSUS_TOTAL = 285; // 21,978 fork pairs at 10 ms (T02c: 4.5 ms jigsaw9, 8.1 ms samurai) plus 13 x 5 s
const REPLAY_TOTAL = 103.6; // MS08a: the five wire shards 41.9 s, the fourteen analysis shards 61.7 s
const REPLAY_BUDGET = 120; // BUDGET_MS of generator/tests/replay-fixtures.js
const PROFILE_FACTOR = 1.5; // instrumented over MS18c ms (E0 full instrumentation measured 1.43 on the corpus)
const KGATE_SLOT_LOAD = 10; // four process starts per slot, the reference loaded from git (T02c: 3.98 s cold)
const LEDGERS = ['MS16/hashes', 'MS17b/hashes', 'MS18c/closure/e/hashes', 'MS18d/hashes'];

function h520PerKey() {
  const per = {};
  LEDGERS.forEach(function (d) {
    const dir = path.join(ROOT, 'docs', 'difficulty-v3', 'evidence', d);
    const sums = {};
    fs.readdirSync(dir).forEach(function (f) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      j.records.forEach(function (r) {
        const k = r.variant + '/' + r.level;
        sums[k] = (sums[k] || 0) + r.ms;
      });
    });
    Object.keys(sums).forEach(function (k) { per[k] = Math.max(per[k] || 0, sums[k] / 1000); });
  });
  return per;
}

function cellStats(qualification) {
  const stats = {};
  qualification.cells.forEach(function (c) {
    const ms = c.requests.map(function (r) { return r.ms; });
    stats[c.variant + '/' + c.level] = { ms: ms, mean: ms.reduce(function (a, b) { return a + b; }, 0) / ms.length };
  });
  return stats;
}

function blockOf(inv) {
  const arg = inv.argv.find(function (a) { return a.indexOf('--block=') === 0; }).slice(8);
  const m = /^([^:]+):(\d+)-(\d+)$/.exec(arg);
  if (m !== null) return { cell: m[1], slots: Number(m[3]) - Number(m[2]) + 1 };
  const p = /^(\d+)-(\d+)$/.exec(arg);
  return { from: Number(p[1]), to: Number(p[2]) };
}

// Deterministic bootstrap of a kernel family's total (each slot four executions of one seed drawn from the cell).
function bootstrapP99(blocks, stats) {
  let s = 2463534242;
  const rnd = function () {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  const totals = [];
  for (let t = 0; t < 4000; t++) {
    let sum = 0;
    blocks.forEach(function (b) {
      const ms = stats[b.cell].ms;
      for (let i = 0; i < b.slots; i++) sum += 4 * ms[Math.floor(rnd() * ms.length)] / 1000 + KGATE_SLOT_LOAD;
    });
    totals.push(sum);
  }
  totals.sort(function (a, b) { return a - b; });
  return totals[Math.floor(0.99 * totals.length)];
}

// Bootstrap probability that one block (its slots drawn from the cell) runs past the 540 s ceiling.
function blockRisk(block, stats) {
  let s = 88172645;
  const rnd = function () {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  const ms = stats[block.cell].ms;
  let over = 0;
  for (let t = 0; t < 20000; t++) {
    let sum = 0;
    for (let i = 0; i < block.slots; i++) sum += 4 * ms[Math.floor(rnd() * ms.length)] / 1000 + KGATE_SLOT_LOAD;
    if (sum > CEILING) over++;
  }
  return over / 20000;
}

function riskTable(oldFamilies, newFamilies, stats) {
  const worst = function (f) {
    let w = { risk: 0, block: '' };
    f.invocations.forEach(function (inv) {
      const b = blockOf(inv);
      const r = blockRisk(b, stats);
      if (r > w.risk || w.block === '') w = { risk: r, block: inv.argv.find(function (a) {
        return a.indexOf('--block=') === 0;
      }).slice(8) };
    });
    return w;
  };
  const rows = ['Kill risk of the plain blocks (bootstrap of the MS18c times of the cell, 20,000 draws per block, ' +
    'four executions per slot plus 10 s per slot; the largest risk of the family):', '',
    '| Family | Blocks at p50 (draft) | Worst block, risk | Blocks at p95 (fix) | Worst block, risk |',
    '|---|---|---|---|---|'];
  newFamilies.forEach(function (f) {
    const o = oldFamilies.find(function (x) { return x.id === f.id; });
    const wo = worst(o);
    const wn = worst(f);
    rows.push('| `' + f.id + '` | ' + o.invocations.length + ' | ' + wo.block + ', ' + (100 * wo.risk).toFixed(2) +
      '% | ' + f.invocations.length + ' | ' + wn.block + ', ' + (100 * wn.risk).toFixed(2) + '% |');
  });
  rows.push('');
  return rows;
}

// ---- pricing rules: [per-invocation bound, aggregate, expected seconds, basis] ----

function priceFamily(f, ctx) {
  const n = f.invocations.length;
  const id = f.id;
  const fixed = function (per, basis, expected) {
    return { per: per, agg: n * per, expected: expected === undefined ? null : expected, basis: basis };
  };
  const formula = function (per, factor, projected, basis) {
    return { per: per, agg: Math.min(n * per, ceil10(factor * projected) + per), expected: projected, basis: basis };
  };
  if (/^(QUICK|VERIFY)-[GP]-/.test(id)) {
    return { per: f.boundSecondsPerInvocation, agg: f.aggregateBoundSeconds, expected: null,
      basis: 'fixed by T03b step 2 (generator-quick.json projections)' };
  }
  if (/^VERIFY-/.test(id)) return null;
  if (f.locked === false) {
    if (/^(E0|E1)-.*-cmp$/.test(id) || id === 'E1-T16-soundness') return fixed(60, 'file-only, task limit 1 min');
    if (/^H520-.*-merge$/.test(id)) return fixed(120, 'file-only merge check of 26 ledgers');
    if (/^KGATE-N\d-stats$/.test(id)) return fixed(60, 'file-only, stats.cjs 0.09 s measured');
    if (/^SELFTEST-/.test(id)) return fixed(120, 'file-only, task limit 2 min');
    if (id === 'REPORT-T14c') return fixed(120, 'file-only, task limit 2 min');
    if (id === 'REBASE-T18a') return fixed(90, 'file-only, task limit 3 min for both');
    if (id === 'REFRESH-T18b-merge') return fixed(120, 'file-only merges, hash update and check');
    if (['ADMIT-T13a-stat', 'ADOPTED-T13b', 'PROFILE-LIST-T14b', 'DIAG-T21-summary', 'BUILD-T22a',
      'IDENTITY-T23'].indexOf(id) >= 0) {
      return fixed(60, 'file-only, task limit 1 min');
    }
    throw new Error('no pricing rule for the file-only family ' + id);
  }
  if (/^(PIN|BND)-/.test(id) || id === 'BYTES-T10b') return fixed(60, 'one short process (BND 6.581 s measured)');
  if (/^E0-T19[ab]$/.test(id)) return formula(300, 1.6, E0_TOTAL, 'E0 at version 2: 1.6 x the F2 total');
  if (/^E0-/.test(id)) return formula(260, 1.4, E0_TOTAL, 'E0: 1.4 x the F2 total (725.968 s)');
  if (/^WINDOW-/.test(id)) return formula(240, 1.6, n * WINDOW_RUN, 'one corpus request each (103.0 s the largest)');
  if (/^H520-T(18a|19a|19b)$/.test(id)) return formula(240, 1.6, ctx.h520, 'H520 at version 2: 1.6 x the ledgers');
  if (/^H520-/.test(id)) return formula(200, 1.4, ctx.h520, 'H520: 1.4 x the MS16 to MS18d ledgers');
  if (/^KGATE-N\d(-ext)?$/.test(id) || id === 'ADMIT-T13a') {
    const blocks = f.invocations.map(blockOf);
    const projected = blocks.reduce(function (a, b) {
      return a + b.slots * (4 * ctx.stats[b.cell].mean / 1000 + KGATE_SLOT_LOAD);
    }, 0);
    const p99 = bootstrapP99(blocks, ctx.stats);
    return { per: CEILING, agg: Math.min(n * CEILING, ceil10(Math.max(1.3 * projected, p99)) + CEILING),
      expected: projected, p99: p99, basis: 'plain blocks: the larger of 1.3 x the mean-ms projection and its p99' };
  }
  if (id === 'PROFILE-T14b') {
    const list = ctx.profile;
    const projected = f.invocations.map(blockOf).reduce(function (a, b) {
      let ms = 0;
      for (let i = b.from; i <= b.to; i++) ms += list[i - 1].ms;
      return a + PROFILE_FACTOR * ms / 1000 + 5;
    }, 0);
    return formula(CEILING, 1.3, projected, 'profile: 1.5 x the MS18c ms, then 1.3 x');
  }
  if (id === 'E1-T16') return formula(CEILING, 1.6, E0_TOTAL, 'E1 with soundness: task limit 6 x 540 s');
  if (id === 'E1-T18a') return formula(300, 1.6, E0_TOTAL, 'E1 at version 2: 1.6 x the F2 total');
  if (id === 'CENSUS-T17a') return formula(120, 1.6, CENSUS_TOTAL, 'census estimate from T02c (11.13 s jigsaw9)');
  if (/^SAV11-/.test(id)) return fixed(CEILING, 'one request; a failure may run to the ceiling', 10);
  if (id === 'ARTIFACT-CHECK-T18a' || id === 'REFRESH-T18b') {
    return { per: 150, agg: ceil10(1.6 * REPLAY_TOTAL + 2 * REPLAY_BUDGET) + 150, expected: REPLAY_TOTAL,
      basis: '19 replays, 103.6 s measured (MS08a); two at the 120 s budget admitted' };
  }
  if (id === 'DIAG-T21') return fixed(CEILING, 'three 120 s requests and 140 s of analysis per block', 2500);
  throw new Error('no pricing rule for the locked family ' + id);
}

function price(campaign, ctx) {
  const byId = new Map(campaign.families.map(function (f) { return [f.id, f]; }));
  const notes = {};
  campaign.families.forEach(function (f) {
    const p = priceFamily(f, ctx);
    if (p === null) return;
    f.boundSecondsPerInvocation = p.per;
    f.aggregateBoundSeconds = p.agg;
    notes[f.id] = p;
  });
  campaign.families.forEach(function (f) {
    if (!/^VERIFY-/.test(f.id) || /^VERIFY-[GP]-/.test(f.id)) return;
    const m = /^VERIFY-(T\d{2}[a-c]?)-(.+)$/.exec(f.id);
    const src = byId.get(m[2]);
    f.boundSecondsPerInvocation = src.boundSecondsPerInvocation;
    f.aggregateBoundSeconds = f.invocations.length * src.boundSecondsPerInvocation;
    notes[f.id] = { per: f.boundSecondsPerInvocation, agg: f.aggregateBoundSeconds, expected: null,
      basis: 'copy of ' + src.id + ' (retained invocations)' };
  });
  campaign.totalBoundSeconds = campaign.families.reduce(function (a, f) { return a + f.aggregateBoundSeconds; }, 0);
  return notes;
}

function groupOf(f) {
  return f.id.replace(/^VERIFY-[GP]-.*/, 'VERIFY-G/P').replace(/^VERIFY-T\d{2}[a-c]?-/, 'VERIFY:')
    .replace(/-T\d{2}[a-c]?/g, '-<t>').replace(/-N\d/, '-<K>');
}

function summary(campaign, notes) {
  const kinds = { L: 0, F: 0, Q: 0 };
  const cond = { L: 0, F: 0, Q: 0 };
  const groups = new Map();
  let invocations = 0;
  let locked = 0;
  campaign.families.forEach(function (f) {
    const k = /^(QUICK|VERIFY)-[GP]-/.test(f.id) ? 'Q' : f.locked ? 'L' : 'F';
    kinds[k] += f.aggregateBoundSeconds;
    if (f.conditional !== null) cond[k] += f.aggregateBoundSeconds;
    invocations += f.invocations.length;
    if (f.locked) locked += f.invocations.length;
    const g = groupOf(f);
    const e = groups.get(g) || { kind: k, families: 0, invocations: 0, agg: 0, expected: 0, per: new Set(),
      basis: notes[f.id].basis };
    e.families++;
    e.invocations += f.invocations.length;
    e.agg += f.aggregateBoundSeconds;
    e.expected += notes[f.id].expected || 0;
    e.per.add(f.boundSecondsPerInvocation);
    groups.set(g, e);
  });
  return { kinds: kinds, cond: cond, groups: groups, invocations: invocations, locked: locked };
}

function report(campaign, notes, s, fixLine, ctx) {
  const rows = ['# Campaign pricing (pack author, SA-Opus)', '',
    'Produced by `docs/improve-generating/evidence/sa-opus/pack-tools/price-campaign.cjs --preview`. ' + fixLine, '',
    'Rule of admission (check-list 4.5, plan 8.3): before each locked invocation the family\'s remaining allowance ' +
    '(aggregate minus the seconds used so far) must be at least the per-invocation bound; otherwise the task stops ' +
    'for a `QUESTION:`. An aggregate is therefore priced as a margin over the projected total plus one per-invocation ' +
    'bound, and never above the invocation count times that bound. A command that runs longer than its bound but ' +
    'ends before the 540 s kill keeps its result; its whole time counts as used, and no allowance is ever raised.', '',
    'Inputs: E0 shards 725.968 s in all, 166.761 s the largest (T02b F2); H520 ' + Math.round(ctx.h520) +
    ' s per complete recording, ' + Math.round(ctx.h520Max) + ' s the largest key (the largest of the MS16, MS17b, ' +
    'MS18c closure and MS18d ledgers per key, plus 2 s per process); plain slots four executions at the mean MS18c ' +
    '`ms` of the cell plus 10 s (T02c smoke: 20.246 s for two classic9/nightmare slots); profile 1.5 times the MS18c ' +
    '`ms` (full E0 instrumentation measured 1.43 times the expected `ms` on the corpus) plus 5 s per block; window ' +
    '110 s per arm (the largest corpus request, 103.0 s in E0); census 285 s (21,978 fork pairs at 10 ms and 13 ' +
    'processes; T02c: 4.5 ms per jigsaw9 fork, 8.1 ms per samurai fork); replays 103.6 s for the 19 (MS08a), each ' +
    'capped by its 120,000 ms budget; the quick sets 555.5 s and 118.3 s measured (generator-quick.json).', '',
    '| Group | Kind | Families | Invocations | Bound per invocation s | Aggregate s (sum) | Projected s (sum) | ' +
    'Basis |', '|---|---|---|---|---|---|---|---|'];
  s.groups.forEach(function (e, g) {
    rows.push('| `' + g + '` | ' + e.kind + ' | ' + e.families + ' | ' + e.invocations + ' | ' +
      Array.from(e.per).join(', ') + ' | ' + e.agg + ' | ' + (e.expected ? Math.round(e.expected) : '') + ' | ' +
      e.basis + ' |');
  });
  rows.push('', '| Kind | Aggregate s | of which conditional s |', '|---|---|---|');
  ['L', 'F', 'Q'].forEach(function (k) { rows.push('| ' + k + ' | ' + s.kinds[k] + ' | ' + s.cond[k] + ' |'); });
  rows.push('', 'Families ' + campaign.families.length + ', invocations ' + s.invocations + ', locked ' + s.locked +
    '; `totalBoundSeconds` ' + campaign.totalBoundSeconds + '.', '');
  const kg = campaign.families.filter(function (f) { return notes[f.id].p99 !== undefined; });
  if (kg.length > 0) {
    rows.push('Kernel and admission families (mean-ms projection with 10 s per slot, bootstrap p99 of the total):', '',
      '| Family | Invocations | Projected s | p99 s | Aggregate s |', '|---|---|---|---|---|');
    kg.forEach(function (f) {
      const p = notes[f.id];
      rows.push('| `' + f.id + '` | ' + f.invocations.length + ' | ' + Math.round(p.expected) + ' | ' +
        Math.round(p.p99) + ' | ' + p.agg + ' |');
    });
    rows.push('');
  }
  return rows.concat(ctx.risk || []).join('\r\n').replace(/\r\n$/, '') + '\r\n';
}

function shapeOf(f) {
  const text = JSON.stringify([f.id, f.task, f.locked, f.cwd, f.conditional, f.invocations, f.outputPattern,
    f.measuredUnitSeconds]);
  return crypto.createHash('sha256').update(text).digest('hex');
}

function writePriced(derive, target) {
  const file = target || path.join(H, 'manifests', 'campaign.json');
  const pricing = JSON.parse(fs.readFileSync(path.join(OUT, 'campaign-pricing.json'), 'utf8'));
  const draft = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (draft.approval !== null) throw new Error('campaign.json is approved: never re-priced');
  if (draft.families.length !== pricing.families.length) throw new Error('family count differs from the pricing');
  draft.families.forEach(function (f, i) {
    const p = pricing.families[i];
    if (f.id !== p.id || shapeOf(f) !== p.shape) throw new Error('family ' + f.id + ' differs from the priced shape');
    if (/^(QUICK|VERIFY)-[GP]-/.test(f.id) && (f.boundSecondsPerInvocation !== p.per ||
        f.aggregateBoundSeconds !== p.aggregate)) {
      throw new Error('quick family ' + f.id + ' has other bounds than the pricing');
    }
  });
  draft.families.forEach(function (f, i) {
    f.boundSecondsPerInvocation = pricing.families[i].per;
    f.aggregateBoundSeconds = pricing.families[i].aggregate;
  });
  draft.totalBoundSeconds = pricing.totalBoundSeconds;
  fs.writeFileSync(file, derive.toJson(draft));
  console.log('priced ' + path.relative(ROOT, file) + ': totalBoundSeconds ' + draft.totalBoundSeconds);
  return 0;
}

function main(argv) {
  const derive = require(path.join(TOOLS, 'derive-seeds.cjs'));
  if (argv.indexOf('--write') >= 0) {
    const fileArg = argv.find(function (a) { return a.indexOf('--file=') === 0; });
    return writePriced(derive, fileArg === undefined ? null : path.resolve(fileArg.slice(7)));
  }
  if (argv.indexOf('--preview') < 0) throw new Error('usage: price-campaign.cjs --preview | --write');
  const tools = loadFixed();
  const input = tools.builder.loadInput();
  const ctx = { stats: cellStats(input.qualification), profile: [], h520: 0 };
  const perKey = h520PerKey();
  ctx.h520 = Object.keys(perKey).reduce(function (a, k) { return a + perKey[k] + 2; }, 0);
  ctx.h520Max = Math.max.apply(null, Object.keys(perKey).map(function (k) { return perKey[k] + 2; }));
  if (Object.keys(perKey).length !== 26 || 1.5 * ctx.h520Max > 200) throw new Error('H520 ledgers: unexpected');
  ['mega16/nightmare', 'sohei/nightmare', 'jigsaw9/nightmare', 'greaterThan/nightmare', 'killer/hell2',
    'samurai/hell2', 'greaterThan/normal', 'greaterThan/expert', 'diagonalX/expert', 'killer/master',
    'killer/nightmare', 'classic9/hell1'].forEach(function (key) {
    [0.5, 0.95].forEach(function (fr) { ctx.profile.push({ ms: tools.builder.rankMs(input.qualification, key, fr) }); });
  });
  const base = childProcess.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const isPlain = function (f) { return /^(KGATE-N\d(-ext)?|ADMIT-T13a)$/.test(f.id); };
  const draftTool = require(path.join(TOOLS, 'build-campaign.cjs'));
  const oldPlain = draftTool.buildFamilies(draftTool.loadInput()).filter(isPlain);
  const preview = tools.builder.buildCampaign(input, base);
  const notes = price(preview, ctx);
  const errors = tools.validator.checkCampaign(preview, input);
  const s = summary(preview, notes);
  ctx.risk = riskTable(oldPlain, preview.families.filter(isPlain), ctx.stats);
  fs.writeFileSync(path.join(OUT, 'campaign-pricing.json'), derive.toJson({
    schema: 'ig5-campaign-pricing-1', base: base, totalBoundSeconds: preview.totalBoundSeconds,
    families: preview.families.map(function (f) {
      return { id: f.id, shape: shapeOf(f), per: f.boundSecondsPerInvocation, aggregate: f.aggregateBoundSeconds };
    })
  }));
  fs.writeFileSync(path.join(OUT, 'campaign-pricing.md'), report(preview, notes, s,
    'The families are those of `tools/build-campaign.cjs` at `' + base + '` with the T03b fix (kernel and admission ' +
    'blocks at the p95 `ms` of the cell plus 10 s per slot, profile blocks of at most 150,000 ms). ' +
    '`--write` prices the rebuilt `campaign.json` from `campaign-pricing.json` after checking every family\'s ' +
    'shape.', ctx));
  console.log('preview: families ' + preview.families.length + ', invocations ' + s.invocations + ', locked ' +
    s.locked + ', totalBoundSeconds ' + preview.totalBoundSeconds + ' (L ' + s.kinds.L + ', F ' + s.kinds.F +
    ', Q ' + s.kinds.Q + '; conditional L ' + s.cond.L + ', F ' + s.cond.F + ', Q ' + s.cond.Q + ')');
  console.log(errors.length === 0 ? 'checkCampaign (patched): ok' : 'checkCampaign (patched): ' +
    errors.map(function (e) { return e.code + ': ' + e.text; }).join('; '));
  return errors.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
