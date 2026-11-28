'use strict';

/*
 * Admission report of the conditional items (T14c; plan 4.3 "Admission profile", 2.2, TD-3): reads every
 * profile-*.jsonl of a directory (the output of profile.cjs, T14b) and manifests/profile.json, validates the lines,
 * and writes report.md and report.json. File-only: it generates nothing and never takes the lock.
 *
 *   node admission-report.cjs --in=<dir> --out=<dir>
 *
 * Prints `report.md and report.json written` (exit 0); `PROFILE INVALID <reason>` (exit 1, nothing written) when
 * the lines are not one consistent profile; exit 2 for a command-level failure (arguments, unreadable input).
 *
 * The rule: per item, the share `f` of its own mechanism on the p95-rank request of each cell that fails its
 * budget, the screening bound `1 / (1 - f + 0.02)` (s = Infinity, u = 0.02: assumptions, never a measured gain),
 * `reaches` when the bound, to three decimals, is at least 1.15, and one of four proposed verdicts. `admitted` is
 * never proposed here.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROFILE = path.join(__dirname, '..', 'manifests', 'profile.json');
const PATCHES_MODULE = path.join(__dirname, '..', 'lib', 'profile-patches.cjs');
const THRESHOLD = 1.15;
const OVERHEAD = 0.02;
const K2_COPIES = 100000;
const USAGE = 'usage: node admission-report.cjs --in=<dir> --out=<dir>';

const PILOT = 'pilot needed';
const INSUFFICIENT = 'not built: insufficient admission evidence';
const CANNOT = 'not built: cannot reach the gate';
const CANNOT_ESTIMATE = 'not built: cannot reach the gate (estimate only)';
const NO_FAIL = 'not built: no cell still fails';

// `share` is the key of the item's own mechanism in sharesOf(); `anchorTimer` is the timer whose presence shows
// that the item's anchor ran (context only: the rule treats an absent timer as unmeasured).
const ITEMS = [
  { id: 'N5', name: 'N5 (occurrence reuse, BFS scratch, key representation)', share: 'N5.sum',
    parts: ['N5.construction', 'N5.adjacency', 'N5.searchOnly'], anchorTimer: null,
    anchor: 'tech-chain.js: wrap constructGraph (N5.construction), searchAdjacency (N5.adjacency), scanGrouped ' +
      '(N5.search)' },
  { id: 'N5a', name: 'N5a (cap prediction)', share: 'N5a.capped', anchorTimer: 'N5.construction',
    anchor: 'tech-chain.js: N5a.capped, a constructGraph call that threw WORK_CAP or GROUP_CAP' },
  { id: 'N7', name: 'N7 (ordered guided-batch evaluator)', share: 'N7.pool', anchorTimer: null,
    anchor: 'digger.js: N7.pool, the pool evaluations (objective) of digGuidedSteps' },
  { id: 'S5a', name: 'S5a (attempt pool)', share: 'S5a', anchorTimer: null,
    anchor: 'emit events: the time from the first fullGrid start to the start of the final attempt, exact result ' +
      'only' },
  { id: 'N8', name: 'N8 (local-search abort)', share: 'N8.keeperInBand', anchorTimer: 'N8.rate',
    anchor: 'digger.js: N8.keeperInBand, rateCounted with caps.local and the shared keeper in band (distance < ' +
      '1000) at entry' },
  { id: 'K2', name: 'K2 (trail and undo)', share: 'K2', estimate: true, anchorTimer: null,
    anchor: 'dfs-solver.js K2.dfsCopy and cloneState K2.clone counters x the micro-benchmark k2UnitMs ' +
      '(an estimate)' },
  { id: 'N1b', name: 'N1b (base-subtree pruning)', share: 'N1b.coverEmpty', anchorTimer: 'N1b.cover',
    anchor: 'tech-fish.js: N1b.coverEmpty, finnedOf calls that returned null' },
  { id: 'N4b', name: 'N4b (alsXz to sueDeCoq reuse)', share: 'N4b.reusable', anchorTimer: 'N4b.enumerate',
    anchor: 'tech-als.js: N4b.reusable, a sueDeCoq enumeration after a complete alsXz one on the same state' }
];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function patchShaOf() {
  return crypto.createHash('sha256').update(JSON.stringify(require(PATCHES_MODULE).PATCHES)).digest('hex');
}

// The screening bound with s = Infinity and u = 0.02, to three decimals, and whether it reaches 1.15.
function boundOf(f) {
  const bound = Number((1 / (1 - f + OVERHEAD)).toFixed(3));
  return { bound, reaches: bound >= THRESHOLD };
}

// A cell fails only when its p95 request is above the budget: equal to it passes.
function failsBudget(wallMs, budget) {
  return wallMs > budget;
}

// ---- validation ----

// { problem: string | null, lines: [{ where, line }] }; the problem is the text after `PROFILE INVALID `.
function validate(rows, requests, patchSha) {
  const lines = [];
  for (const item of rows) {
    const texts = item.text.split(/\r?\n/);
    for (let i = 0; i < texts.length; i++) {
      if (texts[i].trim() === '') continue;
      const where = item.where + ':' + (i + 1);
      let line;
      try {
        line = JSON.parse(texts[i]);
      } catch (err) {
        return { problem: where + ': not JSON', lines };
      }
      if (!isObject(line) || typeof line.key !== 'string' || !isObject(line.identity) ||
          ['commit', 'combined', 'patchSha'].some((name) => typeof line.identity[name] !== 'string')) {
        return { problem: where + ': malformed line (key or identity)', lines };
      }
      if (line.outcome !== 'ok' && line.outcome !== 'error') {
        return { problem: where + ': outcome is neither ok nor error', lines };
      }
      if (line.outcome === 'ok' && !(Number.isFinite(line.wallMs) && line.wallMs > 0)) {
        return { problem: where + ': an ok line without a positive wallMs', lines };
      }
      lines.push({ where, line });
    }
  }
  if (lines.length === 0) return { problem: 'no profile line', lines };
  const idOf = (l) => [l.identity.commit, l.identity.combined, l.identity.patchSha].join(' ');
  const first = lines[0];
  for (const item of lines) {
    if (idOf(item.line) !== idOf(first.line)) {
      return { problem: item.where + ': identity differs from ' + first.where + ' (commit, combined or patchSha)',
        lines };
    }
  }
  if (first.line.identity.patchSha !== patchSha) {
    return { problem: first.where + ': patchSha is not the digest of PATCHES of profile-patches.cjs', lines };
  }
  const keys = new Set(requests.map((r) => r.key));
  const seen = new Map();
  for (const item of lines) {
    if (seen.has(item.line.key)) {
      return { problem: item.where + ': request key ' + item.line.key + ' twice (first at ' +
        seen.get(item.line.key) + ')', lines };
    }
    seen.set(item.line.key, item.where);
    if (!keys.has(item.line.key)) return { problem: item.where + ': request key ' + item.line.key +
      ' is not in profile.json', lines };
  }
  return { problem: null, lines };
}

// ---- shares ----

function sharesOf(line) {
  const wall = line.wallMs;
  const timers = isObject(line.timers) ? line.timers : {};
  const counters = isObject(line.counters) ? line.counters : {};
  const some = (ms) => ({ value: ms / wall, ms, why: null });
  const gone = (why) => ({ value: null, ms: null, why });
  const timer = (name) => (isObject(timers[name]) ? some(timers[name].ms) : gone('timer ' + name + ' absent'));
  const out = {};
  for (const name of ['N5.construction', 'N5.adjacency', 'N5a.capped', 'N7.pool', 'N8.keeperInBand',
    'N1b.coverEmpty', 'N4b.reusable', 'N4b.afterIncomplete']) out[name] = timer(name);
  out['N4.reuse'] = timer('N4.reuse');
  const adj = timers['N5.adjacency'];
  const search = timers['N5.search'];
  if (!isObject(search)) {
    out['N5.searchOnly'] = gone('timer N5.search absent');
    out['N5.searchRecorded'] = out['N5.searchOnly'];
  } else {
    out['N5.searchRecorded'] = some(search.ms);
    out['N5.searchOnly'] = isObject(adj) ? some(search.ms - adj.ms) : gone('timer N5.adjacency absent');
  }
  const parts = (names) => {
    const missing = names.filter((name) => out[name].value === null);
    return missing.length > 0 ? gone(missing.map((name) => out[name].why).join('; '))
      : some(names.reduce((sum, name) => sum + out[name].ms, 0));
  };
  out['N5.sum'] = parts(['N5.construction', 'N5.adjacency', 'N5.searchOnly']);
  out['N5.sumRecorded'] = parts(['N5.construction', 'N5.adjacency', 'N5.searchRecorded']);

  const dfs = counters['K2.dfsCopy.cells'];
  const clone = counters['K2.clone.cells'];
  if (!Number.isFinite(dfs) || !Number.isFinite(clone)) {
    out.K2 = gone('counter K2.dfsCopy.cells or K2.clone.cells absent');
  } else if (!(line.k2UnitMs > 0) || !(line.cellCount > 0)) {
    out.K2 = gone('k2UnitMs or cellCount missing');
  } else {
    out.K2 = some(2 * (dfs + clone) * line.k2UnitMs / K2_COPIES / line.cellCount);
  }

  const starts = Array.isArray(line.attemptStarts) ? line.attemptStarts : [];
  const last = starts.find((s) => s.attempt === line.attempts);
  if (line.exact !== true) out.S5a = gone('the result is not exact');
  else if (starts.length === 0 || last === undefined) out.S5a = gone('no attemptStarts entry for the final attempt');
  else out.S5a = some(last.t - starts[0].t);
  return out;
}

// Context only: the shares of the stages and of the ten largest finders.
function contextOf(line) {
  const wall = line.wallMs;
  const steps = {};
  if (isObject(line.timings)) {
    for (const name of Object.keys(line.timings)) {
      if (Number.isFinite(line.timings[name])) steps[name] = line.timings[name] / wall;
    }
  }
  const finders = isObject(line.finders) ? Object.keys(line.finders).map((id) => ({
    id, calls: line.finders[id].calls, ms: line.finders[id].ms, share: line.finders[id].ms / wall
  })) : [];
  finders.sort((a, b) => b.ms - a.ms || (a.id < b.id ? -1 : 1));
  return { steps, finders: finders.slice(0, 10) };
}

// ---- cells, items, verdicts ----

function buildRequests(requests, lines) {
  const byKey = new Map(lines.map((item) => [item.line.key, item.line]));
  return requests.map((r) => {
    const line = byKey.get(r.key);
    const row = { key: r.key, cell: r.variant + '/' + r.level, rank: r.rank, budget: r.budget };
    if (line === undefined) {
      return Object.assign(row, { state: 'missing', error: 'no line in the profile', wallMs: null, shares: null,
        context: null, line: null });
    }
    if (line.outcome !== 'ok') {
      return Object.assign(row, { state: 'error', error: JSON.stringify(line.error), wallMs: line.wallMs || null,
        shares: null, context: null, line });
    }
    return Object.assign(row, { state: 'ok', error: null, wallMs: line.wallMs, shares: sharesOf(line),
      context: contextOf(line), line });
  });
}

function buildCells(rows) {
  const order = [];
  for (const row of rows) {
    if (order.indexOf(row.cell) === -1) order.push(row.cell);
  }
  return order.map((cell) => {
    const p95 = rows.find((r) => r.cell === cell && r.rank === 'p95');
    const p50 = rows.find((r) => r.cell === cell && r.rank === 'p50');
    const out = { cell, budget: (p95 || p50).budget, p95, p50, status: null, reason: null };
    if (p95 === undefined) {
      out.status = 'unknown';
      out.reason = 'no p95-rank request';
    } else if (p95.state !== 'ok') {
      out.status = 'unknown';
      out.reason = p95.state === 'missing' ? 'the p95 request has no line' : 'the p95 request ended in error: ' +
        p95.error;
    } else {
      out.status = failsBudget(p95.wallMs, out.budget) ? 'fails' : 'passes';
    }
    return out;
  });
}

// One row per cell for an item: `get(row)` gives { value, ms, why } for the request; only a failing cell is
// evaluated (its f, bound and reaches).
function rowsOf(cells, get) {
  return cells.map((cell) => {
    const row = { cell: cell.cell, status: cell.status, request: cell.p95 ? cell.p95.key : null,
      wallMs: cell.p95 ? cell.p95.wallMs : null, budget: cell.budget, evaluated: false, f: null, ms: null,
      bound: null, reaches: null, measured: null, why: cell.reason };
    if (cell.status !== 'fails') return row;
    const share = get(cell.p95);
    row.evaluated = true;
    row.measured = share.value !== null;
    row.why = share.why;
    if (row.measured) {
      row.f = share.value;
      row.ms = share.ms;
      Object.assign(row, boundOf(share.value));
    }
    return row;
  });
}

function verdictOf(item, rows) {
  const failing = rows.filter((r) => r.status === 'fails');
  if (failing.some((r) => r.measured && r.reaches)) return PILOT;
  if (rows.some((r) => r.status === 'unknown') || failing.some((r) => !r.measured)) return INSUFFICIENT;
  if (failing.length > 0) return item.estimate === true ? CANNOT_ESTIMATE : CANNOT;
  return NO_FAIL;
}

function insufficiency(rows) {
  const out = [];
  for (const r of rows) {
    if (r.status === 'unknown') out.push(r.cell + ': cell unknown (' + r.why + ')');
    else if (r.status === 'fails' && !r.measured) out.push(r.cell + ' (' + r.request + '): unmeasured (' + r.why + ')');
  }
  return out;
}

function analyseItem(item, cells) {
  const base = (row) => row.shares[item.share];
  const rows = rowsOf(cells, base);
  const result = { id: item.id, name: item.name, anchor: item.anchor, estimate: item.estimate === true,
    share: item.share, rows, verdict: verdictOf(item, rows), missing: insufficiency(rows), parts: null,
    readings: [] };
  if (item.parts !== undefined) {
    result.parts = item.parts.map((name) => ({ share: name,
      rows: rowsOf(cells, (row) => row.shares[name]) }));
  }
  // Readings the rule does not settle; reported next to the verdict, never replacing it.
  if (item.anchorTimer !== null) {
    const zero = rowsOf(cells, (row) => {
      const share = base(row);
      const ran = isObject(row.line.timers) && isObject(row.line.timers[item.anchorTimer]);
      return share.value === null && ran ? { value: 0, ms: 0, why: null } : share;
    });
    const unmeasured = rows.filter((r) => r.evaluated && !r.measured && zero.find((z) => z.cell === r.cell).measured)
      .map((r) => r.cell);
    if (unmeasured.length > 0) {
      result.readings.push({ id: 'zero-where-anchor-ran', verdict: verdictOf(item, zero),
        text: 'timer ' + item.share + ' absent but the anchor timer ' + item.anchorTimer + ' ran, counted as ' +
          'share 0, on: ' + unmeasured.join(', ') });
    }
  }
  if (item.id === 'N5') {
    const recorded = rowsOf(cells, (row) => row.shares['N5.sumRecorded']);
    result.readings.push({ id: 'search-as-recorded', verdict: verdictOf(item, recorded),
      text: 'N5.search as recorded (the profile hook already leaves N5.adjacency out of it), so that the sum ' +
        'is N5.construction + N5.adjacency + N5.search', rows: recorded });
  }
  return result;
}

function analyse(requests, lines) {
  const rows = buildRequests(requests, lines);
  const cells = buildCells(rows);
  return { requests: rows, cells, items: ITEMS.map((item) => analyseItem(item, cells)) };
}

// ---- rendering ----

function fixed(value, digits) {
  return value === null || value === undefined ? 'unmeasured' : value.toFixed(digits);
}

function ms0(value) {
  return value === null || value === undefined ? '-' : Math.round(value).toLocaleString('en-US');
}

function rowCells(r) {
  if (!r.evaluated) return [r.cell, r.status, ms0(r.wallMs), ms0(r.budget), '-', '-', '-'];
  return [r.cell, r.status, ms0(r.wallMs), ms0(r.budget), fixed(r.f, 4),
    r.measured ? r.bound.toFixed(3) : 'unmeasured', r.measured ? String(r.reaches) : 'unmeasured'];
}

function table(head, body) {
  const line = (cells) => '| ' + cells.join(' | ') + ' |';
  return [line(head), line(head.map(() => '---'))].concat(body.map(line));
}

function percent(value) {
  return value === null || value === undefined ? '-' : (value * 100).toFixed(1) + ' %';
}

function renderMarkdown(model, meta) {
  const out = [];
  const failing = model.cells.filter((c) => c.status === 'fails');
  const unknown = model.cells.filter((c) => c.status === 'unknown');
  const okCount = model.requests.filter((r) => r.state === 'ok').length;
  out.push('# T14c: admission report', '');
  out.push('Source: ' + meta.lineCount + ' profile lines of `' + meta.inDir + '` (' + okCount + ' ok of ' +
    model.requests.length + ' requests of `manifests/profile.json`); identity: commit `' + meta.identity.commit +
    '`, combined `' + meta.identity.combined + '`, patchSha `' + meta.identity.patchSha + '`.', '');
  out.push('## What the numbers are', '');
  out.push('- `f` is the share of the item\'s own mechanism (T14b step 2, never a whole finder or stage) in the ' +
    '`wallMs` of the p95-rank request of a cell, from one instrumented run.');
  out.push('- `bound = 1 / (1 - f + 0.02)`, three decimals, with the screening assumptions `s = Infinity` and ' +
    '`u = 0.02`; `reaches` when `bound >= 1.15`. **A bound can only nominate a separately priced pilot; it is no ' +
    'measured gain and no admission.** `admitted` needs a pilot\'s measured gain and overhead and is never ' +
    'proposed here.');
  out.push('- A cell **fails** when its p95-rank request\'s `wallMs` is above the cell\'s `budget` (equal passes), ' +
    '**passes** otherwise, and is **unknown** when that request is missing or not `ok`. An item is **unmeasured** ' +
    'on a request when its timer is absent from the line (never 0).');
  out.push('- K2\'s `f` is a micro-benchmark estimate (`2 x (K2.dfsCopy.cells + K2.clone.cells) x k2UnitMs / ' +
    '100,000 / cellCount / wallMs`), not a certified upper bound; its verdict class carries "(estimate only)".');
  out.push('- The shares come from one instrumented run per request, with no uninstrumented control run, so `wallMs` ' +
    'includes the hooks\' overhead; the timers nest (`N1b.cover` inside `N7.pool` and `N8.rate`, every timer ' +
    'inside the finders), so the shares of different items overlap and their bounds are not additive.');
  out.push('', '## Proposed verdicts', '');
  out.push(...table(['Item', 'Proposed verdict', 'Failing cells where the bound reaches 1.15',
    'Failing cells unmeasured', 'Unknown cells'], model.items.map((item) => {
    const fails = item.rows.filter((r) => r.status === 'fails');
    const reaching = fails.filter((r) => r.measured && r.reaches).map((r) => r.cell);
    const unmeasured = fails.filter((r) => !r.measured).map((r) => r.cell);
    return [item.id, '**' + item.verdict + '**', reaching.length + ' of ' + fails.length +
      (reaching.length > 0 ? ': ' + reaching.join(', ') : ''), unmeasured.length > 0 ? unmeasured.join(', ') :
      'none', unknown.length > 0 ? unknown.map((c) => c.cell).join(', ') : 'none'];
  })));
  out.push('', '## Cells', '');
  out.push(...table(['Cell', 'Budget ms', 'p95 request', 'p95 wallMs', 'p95 / budget', 'Status', 'p50 request',
    'p50 wallMs', 'p50 vs budget (context)'], model.cells.map((c) => [c.cell, ms0(c.budget), c.p95 ? c.p95.key : '-',
    c.p95 && c.p95.wallMs !== null ? ms0(c.p95.wallMs) : '-',
    c.p95 && c.p95.wallMs !== null ? (c.p95.wallMs / c.budget).toFixed(3) : '-',
    c.status + (c.reason ? ' (' + c.reason + ')' : ''),
    c.p50 ? c.p50.key : '-', c.p50 && c.p50.wallMs !== null ? ms0(c.p50.wallMs) : '-',
    c.p50 && c.p50.wallMs !== null ? (c.p50.wallMs > c.budget ? 'above' : 'within') : '-'])));
  out.push('', failing.length + ' cells fail, ' + (model.cells.length - failing.length - unknown.length) +
    ' pass, ' + unknown.length + ' unknown. Failing: ' + (failing.length > 0 ? failing.map((c) => c.cell +
    ' (' + ms0(c.p95.wallMs) + ' > ' + ms0(c.budget) + ')').join(', ') : 'none') + '.');
  const lost = model.requests.filter((r) => r.state !== 'ok');
  out.push('', '## Requests without a share', '');
  if (lost.length === 0) out.push('None: every request of `profile.json` has an `ok` line.');
  else lost.forEach((r) => out.push('- ' + r.key + ' (' + r.rank + '): ' + r.error));

  for (const item of model.items) {
    out.push('', '## ' + item.name, '');
    out.push('Anchor that measured it: ' + item.anchor + '.', '');
    if (item.estimate) out.push('The share is a micro-benchmark estimate, labelled so.', '');
    out.push(...table(['Cell', 'Status', 'p95 wallMs', 'Budget ms', 'f', 'bound', 'reaches'], item.rows.map(rowCells)));
    out.push('', 'Proposed verdict: **' + item.verdict + '**.');
    if (item.missing.length > 0) {
      out.push('', 'Missing data:');
      item.missing.forEach((text) => out.push('- ' + text));
    }
    if (item.parts !== null) {
      out.push('', 'The three parts and their sum on the failing cells (the verdict above rests on the sum; ' +
        '`searchOnly` = `N5.search` - `N5.adjacency`, as the task defines it):', '');
      const fails = item.rows.filter((r) => r.status === 'fails');
      const cell = (rows, name) => {
        const r = rows.find((x) => x.cell === name);
        return r.measured ? fixed(r.f, 4) + ' / ' + r.bound.toFixed(3) : 'unmeasured';
      };
      out.push(...table(['Cell', 'construction f / bound', 'adjacency f / bound', 'searchOnly f / bound',
        'sum f / bound'], fails.map((r) => [r.cell].concat(item.parts.map((p) => cell(p.rows, r.cell)),
        [cell(item.rows, r.cell)]))));
    }
    for (const reading of item.readings) {
      out.push('', 'Reading the rule does not settle (' + reading.id + '): ' + reading.text + ' gives **' +
        reading.verdict + '**' + (reading.verdict === item.verdict ? ' (the same verdict)' : ' (a different verdict)') +
        '.');
    }
  }

  out.push('', '## Context (never a share of an item)', '');
  out.push('Step shares of `wallMs` on the p95-rank request of each failing cell:', '');
  const stepNames = ['configure', 'buildModel', 'fullGrid', 'extraStructure', 'dig', 'rate', 'tune'];
  out.push(...table(['Cell'].concat(stepNames), failing.map((c) => [c.cell].concat(stepNames.map((name) =>
    percent(c.p95.context.steps[name] === undefined ? null : c.p95.context.steps[name]))))));
  out.push('', 'The ten largest finders by `ms` (the finder times nest and are not a partition of `wallMs`):', '');
  for (const c of failing) {
    out.push('- ' + c.cell + ': ' + c.p95.context.finders.map((f) => f.id + ' ' + percent(f.share)).join(', '));
  }
  out.push('', 'Context shares of the N4b predecessor and of N4 reuse on the failing cells (N4 is not built, so ' +
    '`N4.reuse` is absent):', '');
  out.push(...table(['Cell', 'N4b.reusable', 'N4b.afterIncomplete', 'N4.reuse'], failing.map((c) => [c.cell,
    percent(c.p95.shares['N4b.reusable'].value), percent(c.p95.shares['N4b.afterIncomplete'].value),
    percent(c.p95.shares['N4.reuse'].value)])));

  out.push('', '## Open points the rule does not settle', '');
  let open = 0;
  for (const item of model.items) {
    if (item.missing.length > 0) {
      open++;
      out.push('- ' + item.id + ': ' + item.missing.length + ' unmeasured or unknown cell(s) (listed in its section); ' +
        'the rule reads an absent timer or an inexact result as unmeasured, not as 0.');
    }
    for (const reading of item.readings) {
      open++;
      out.push('- ' + item.id + ', ' + reading.id + ': ' + reading.verdict + (reading.verdict === item.verdict ?
        ' (no change)' : ' (changes the proposed verdict)') + '.');
    }
  }
  if (open === 0) out.push('None.');

  out.push('', '## Request to the SAs', '');
  out.push('A bound nominates a pilot; it is no measured gain. The rule above gives the proposed verdicts only. ' +
    'SAs: rule each item `not built`, `pilot needed` or `admitted` (with the pilot\'s evidence).');
  return out.join('\r\n');
}

function jsonOf(model, meta) {
  const num = (value) => (value === undefined ? null : value);
  const rowOut = (r) => ({ cell: r.cell, status: r.status, request: r.request, wallMs: num(r.wallMs),
    budget: r.budget, evaluated: r.evaluated, measured: r.measured, f: r.f, ms: r.ms, bound: r.bound,
    reaches: r.reaches, why: r.why });
  return {
    schema: 'ig5-admission-report-1',
    identity: meta.identity,
    assumptions: { s: 'Infinity', u: OVERHEAD, threshold: THRESHOLD, bound: '1 / (1 - f + 0.02), three decimals',
      note: 'a bound nominates a separately priced pilot; it is no measured gain' },
    cells: model.cells.map((c) => ({ cell: c.cell, budget: c.budget, status: c.status, reason: c.reason,
      p95: c.p95 ? { key: c.p95.key, state: c.p95.state, wallMs: c.p95.wallMs } : null,
      p50: c.p50 ? { key: c.p50.key, state: c.p50.state, wallMs: c.p50.wallMs } : null })),
    requests: model.requests.map((r) => ({ key: r.key, cell: r.cell, rank: r.rank, state: r.state,
      error: r.error, wallMs: r.wallMs,
      shares: r.shares === null ? null : Object.keys(r.shares).reduce((acc, name) => {
        acc[name] = { value: r.shares[name].value, ms: r.shares[name].ms, why: r.shares[name].why };
        return acc;
      }, {}), context: r.context })),
    items: model.items.map((item) => ({ id: item.id, name: item.name, anchor: item.anchor, share: item.share,
      estimate: item.estimate, verdict: item.verdict, missing: item.missing, rows: item.rows.map(rowOut),
      parts: item.parts === null ? null : item.parts.map((p) => ({ share: p.share, rows: p.rows.map(rowOut) })),
      readings: item.readings.map((x) => ({ id: x.id, text: x.text, verdict: x.verdict })) }))
  };
}

// Input: { requests (profile.json), rows: [{ where, text }], patchSha, inDir }. Output: { exitCode, stdout,
// files: { 'report.md', 'report.json' } | null }.
function build(input) {
  const checked = validate(input.rows, input.requests, input.patchSha);
  if (checked.problem !== null) {
    return { exitCode: 1, stdout: 'PROFILE INVALID ' + checked.problem + '\n', files: null };
  }
  const model = analyse(input.requests, checked.lines);
  const meta = { identity: checked.lines[0].line.identity, lineCount: checked.lines.length,
    inDir: input.inDir === undefined ? '.' : input.inDir };
  return {
    exitCode: 0,
    stdout: 'report.md and report.json written\n',
    files: { 'report.md': renderMarkdown(model, meta) + '\r\n',
      'report.json': JSON.stringify(jsonOf(model, meta), null, 2).replace(/\n/g, '\r\n') + '\r\n' },
    model
  };
}

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || (m[1] !== 'in' && m[1] !== 'out')) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.in === undefined || opts.out === undefined) throw new Error('--in and --out are required\n' + USAGE);
  return opts;
}

function main(argv) {
  const opts = parseArgs(argv);
  const dir = path.resolve(opts.in);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('not a directory: ' + opts.in);
  const list = JSON.parse(fs.readFileSync(PROFILE, 'utf8').replace(/^\uFEFF/, ''));
  if (list.schema !== 'ig5-profile-1' || !Array.isArray(list.requests)) throw new Error('profile.json: bad schema');
  const rows = fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /^profile-.*\.jsonl$/.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((name) => ({ where: name, text: fs.readFileSync(path.join(dir, name), 'utf8').replace(/^\uFEFF/, '') }));
  const result = build({ requests: list.requests, rows, patchSha: patchShaOf(),
    inDir: opts.in.replace(/\\/g, '/') });
  if (result.exitCode !== 0) {
    process.stdout.write(result.stdout);
    return result.exitCode;
  }
  const out = path.resolve(opts.out);
  fs.mkdirSync(out, { recursive: true });
  for (const name of Object.keys(result.files)) fs.writeFileSync(path.join(out, name), result.files[name], 'utf8');
  process.stdout.write(result.stdout);
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('admission-report failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  }
}

module.exports = { build, validate, analyse, boundOf, failsBudget, sharesOf, patchShaOf, ITEMS, PILOT, INSUFFICIENT,
  CANNOT, CANNOT_ESTIMATE, NO_FAIL };
