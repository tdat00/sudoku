'use strict';

/*
 * One block of the Hell 1 diagnosis (T21, plan 4.8): loads the working tree with no probe and no patch, runs the
 * Hell 1 requests of its slots one after the other (a request has a 120 s budget), captures every canonical
 * rating solve of each request (a `SG.logicalSolver.solve` call with `allowedTechniques` null and
 * `assumeUniqueness` not false) as owned data, then analyses the captures once, with one clock for the block,
 * and prints the JSON lines. Started by hell1-diag.cjs, which runs through the lock helper; never run by hand.
 *
 *   node hell1-child.cjs --slots=<from>-<to> [--analysis-ms=<n>] [--floor-ms=<n>] [--out=<file>]
 *
 * The slots are 1-based over the 15 Hell 1 slots of manifests/diagnostic-seeds.json in file order (classic9,
 * diagonalX, samurai, slots 1 to 5 each). `--out` is accepted and ignored: the parent writes the file.
 * Lines, in this order: one `request` line per request (as soon as the request ends), then one `candidate` line
 * per canonical call in recorded order (request, then call order), then the `block` line. `analyse(captures,
 * options)` is exported for the self-test; the main part runs only when this file is the entry point.
 */

const fs = require('fs');
const path = require('path');
const loader = require('./load.cjs');

const REQUEST_MS = 120000;
const LEVEL = 'hell1';
const DEFAULT_ANALYSIS_MS = 140000;
const DEFAULT_FLOOR_MS = 10000;
const SEEDS = path.join(__dirname, '..', 'manifests', 'diagnostic-seeds.json');
const USAGE = 'usage: node hell1-child.cjs --slots=<from>-<to> [--analysis-ms=<n>] [--floor-ms=<n>] [--out=<file>]';

function parseArgs(argv) {
  const known = ['slots', 'out', 'analysis-ms', 'floor-ms'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  const slots = /^(\d+)-(\d+)$/.exec(opts.slots || '');
  if (slots === null) throw new Error('--slots must be <from>-<to>\n' + USAGE);
  const from = Number(slots[1]);
  const to = Number(slots[2]);
  if (from < 1 || to > 15 || from > to) throw new Error('--slots must satisfy 1 <= from <= to <= 15\n' + USAGE);
  const numbers = {};
  for (const name of ['analysis-ms', 'floor-ms']) {
    if (opts[name] !== undefined && !/^\d+$/.test(opts[name])) {
      throw new Error('--' + name + ' must be a whole number of milliseconds\n' + USAGE);
    }
    numbers[name] = opts[name] === undefined ? undefined : Number(opts[name]);
  }
  return {
    from,
    to,
    analysisMs: numbers['analysis-ms'] === undefined ? DEFAULT_ANALYSIS_MS : numbers['analysis-ms'],
    floorMs: numbers['floor-ms'] === undefined ? DEFAULT_FLOOR_MS : numbers['floor-ms']
  };
}

// The 15 Hell 1 slots in file order: [{ slot, variant, seed }].
function slotTable() {
  const file = JSON.parse(fs.readFileSync(SEEDS, 'utf8').replace(/^\uFEFF/, ''));
  const table = [];
  for (const key of Object.keys(file.cells)) {
    const m = /^([A-Za-z0-9]+)\/hell1$/.exec(key);
    if (m === null) continue;
    for (const cell of file.cells[key]) {
      table.push({ slot: table.length + 1, variant: m[1], seed: cell.seed });
    }
  }
  if (table.length !== 15) throw new Error('diagnostic-seeds.json must hold 15 Hell 1 slots, found ' + table.length);
  return table;
}

function errorCode(err) {
  return err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
}

function isTimeout(err) {
  return err !== null && err !== undefined && err.code === 'budget.exceeded' &&
    err.i18nArgs !== undefined && err.i18nArgs.reason === 'time';
}

// Wraps `SG.logicalSolver.solve`: every canonical call is kept in the list of the current request as
// { model, givens (an owned copy taken at entry), report, caps, failed }.
function createCapture(SG) {
  const original = SG.logicalSolver.solve;
  let list = [];
  SG.logicalSolver.solve = function (model, givens, options) {
    const given = options === undefined || options === null ? {} : options;
    const restricted = given.allowedTechniques !== undefined && given.allowedTechniques !== null;
    if (typeof given !== 'object' || restricted || given.assumeUniqueness === false) {
      return original.call(this, model, givens, options);
    }
    const owned = Int32Array.from(givens);
    const caps = [];
    const own = given.onPatternWork;
    const merged = Object.assign({}, given, {
      onPatternWork: function (record) {
        if (record !== null && typeof record === 'object' && record.capHit !== null && record.capHit !== undefined) {
          caps.push({
            id: record.id, work: record.work, limit: record.limit, capHit: record.capHit,
            retained: record.retained === undefined ? null : record.retained
          });
        }
        if (typeof own === 'function') own(record);
      }
    });
    let report;
    try {
      report = original.call(this, model, givens, merged);
    } catch (err) {
      list.push({ model, givens: owned, report: null, caps, failed: errorCode(err) });
      throw err;
    }
    list.push({ model, givens: owned, report, caps, failed: null });
    return report;
  };
  return {
    begin() { list = []; },
    take(request) {
      const taken = list;
      list = [];
      taken.forEach((capture, i) => {
        capture.request = request;
        capture.call = i + 1;
      });
      return taken;
    },
    restore() { SG.logicalSolver.solve = original; }
  };
}

function runRequest(SG, capture, slot) {
  const started = performance.now();
  capture.begin();
  let outcome;
  try {
    const done = SG.fixtures.toolRecords.withRequestedLevel(slot.variant, LEVEL, function () {
      return SG.pipeline.run({ variantId: slot.variant, difficulty: LEVEL, seed: slot.seed, trace: 'off' }, null,
        SG.budget.create({ ms: REQUEST_MS }));
    });
    outcome = done.value.exact === true ? 'exact' : 'approximate';
  } catch (err) {
    outcome = isTimeout(err) ? 'timeout' : 'error:' + errorCode(err);
  }
  return { outcome, ms: Math.round(performance.now() - started), captures: capture.take(slot.slot) };
}

// ---- analysis ----

const NULLS = ['E', 'V', 'P', 'W', 'unrounded', 'score', 'level', 'nishio', 'nishioDeep', 'otherWeight', 'xMax',
  'fits'];

// A candidate line without measurements: a failed call, or one whose analysis threw.
function bareLine(request, call, failed, caps, band, floorOutcome) {
  const line = { kind: 'candidate', request, call, failed };
  for (const name of NULLS) line[name] = null;
  line.band = band;
  line.floorOutcome = floorOutcome;
  line.uniquenessPremise = 'assumed';
  line.caps = caps;
  return line;
}

function measure(SG, spec, capture, request, call) {
  const report = capture.report;
  const rating = SG.difficulty.classify(report, capture.model);
  const parts = SG.difficulty.breakdown(report.techniqueCounts, rating.empties);
  const counts = report.techniqueCounts || {};
  const nishio = counts.nishio || 0;
  const nishioDeep = counts.nishioDeep || 0;
  const deepWeight = SG.difficulty.WEIGHTS.nishioDeep;
  const otherWeight = parts.work - deepWeight * nishioDeep;
  let xMax = null;
  let fits = null;
  if (nishioDeep === 1) {
    xMax = deepWeight * (2 ** ((spec.max - 0.5 - parts.empty - deepWeight) / 650) - 2);
    fits = otherWeight < xMax;
  }
  let band;
  if (report.solved !== true) band = 'unsolved';
  else if (parts.score < spec.min) band = 'below';
  else if (parts.unrounded < spec.max - 0.5) band = 'inside';
  else band = 'overshoot';
  return {
    kind: 'candidate', request, call, failed: null,
    E: parts.empties, V: parts.empty, P: parts.peak, W: parts.work, unrounded: parts.unrounded,
    score: parts.score, level: rating.level, nishio, nishioDeep, otherWeight, xMax, fits,
    band, floorOutcome: band === 'inside' ? null : 'not-run:out-of-band', uniquenessPremise: 'assumed',
    caps: capture.caps
  };
}

// The lines of the captures (candidate lines in order, then the block line). `options`: analysisMs, floorMs,
// SG (default globalThis.SG), now (a clock in ms, default performance.now). Never throws for one candidate.
function analyse(captures, options) {
  const opts = options || {};
  const SG = opts.SG || globalThis.SG;
  const analysisMs = opts.analysisMs === undefined ? DEFAULT_ANALYSIS_MS : opts.analysisMs;
  const floorMs = opts.floorMs === undefined ? DEFAULT_FLOOR_MS : opts.floorMs;
  const clock = typeof opts.now === 'function' ? opts.now : () => performance.now();
  const started = clock();
  const spec = SG.difficulty.spec(LEVEL, null);
  const lines = [];
  let floorChecks = 0;
  let notRun = 0;
  captures.forEach((capture, index) => {
    const request = Number.isInteger(capture.request) ? capture.request : 1;
    const call = Number.isInteger(capture.call) ? capture.call : index + 1;
    const caps = Array.isArray(capture.caps) ? capture.caps : [];
    if (capture.failed !== null && capture.failed !== undefined) {
      lines.push(bareLine(request, call, capture.failed, caps, 'call-failed', 'not-run:call-failed'));
      return;
    }
    let line;
    try {
      line = measure(SG, spec, capture, request, call);
    } catch (err) {
      lines.push(bareLine(request, call, null, caps, 'analysis-error', 'not-run:analysis-error'));
      return;
    }
    if (line.band === 'inside') {
      const left = analysisMs - (clock() - started);
      if (left > 0) {
        floorChecks++;
        try {
          const result = SG.difficulty.certifyFloor(capture.model, capture.givens, LEVEL,
            SG.budget.create({ ms: Math.min(floorMs, left) }));
          line.floorOutcome = result.required === true ? 'required' : 'not-required';
        } catch (err) {
          line.floorOutcome = 'error:' + errorCode(err);
        }
      } else {
        notRun++;
        line.floorOutcome = 'not-run:analysis-budget';
      }
    }
    lines.push(line);
  });
  lines.push({ kind: 'block', analysisMs: Math.round(clock() - started), floorChecks, notRun });
  return lines;
}

function main(argv) {
  const opts = parseArgs(argv);
  const table = slotTable();
  loader.checkFileList();
  const loaded = loader.loadEngine({ source: 'tree' });
  const SG = loaded.SG;
  const write = (line) => process.stdout.write(JSON.stringify(line) + '\n');
  const capture = createCapture(SG);
  const captured = [];
  try {
    for (const slot of table.slice(opts.from - 1, opts.to)) {
      const done = runRequest(SG, capture, slot);
      captured.push(...done.captures);
      write({
        kind: 'request', request: slot.slot, outcome: done.outcome, ms: done.ms, candidates: done.captures.length,
        variant: slot.variant, seed: slot.seed
      });
    }
  } finally {
    capture.restore();
  }
  const lines = analyse(captured, { SG, analysisMs: opts.analysisMs, floorMs: opts.floorMs });
  const block = lines[lines.length - 1];
  block.source = loaded.identity.combined;
  block.generatorVersion = SG.pipeline.GENERATOR_VERSION === undefined ? null : SG.pipeline.GENERATOR_VERSION;
  lines.forEach(write);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('hell1-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { analyse, parseArgs, slotTable };
