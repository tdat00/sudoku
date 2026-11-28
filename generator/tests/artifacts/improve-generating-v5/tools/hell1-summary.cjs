'use strict';

/*
 * Summary of the Hell 1 diagnosis (T21, plan 4.8; file-only: it generates nothing and never takes the lock).
 *
 *   node hell1-summary.cjs --in=<dir> --out=<file.md>
 *
 * Reads every `diag-<n>.jsonl` of <dir> (each must end with its `block` line) and writes the counts of the
 * candidate classes per cell and in total, each with its denominator, the request outcomes, the single deep step
 * (`fits`), the candidates with a cap record, and the minimum, median and maximum of `nishio`, `nishioDeep` and
 * `otherWeight` per class over the non-null values only, each with its own count `n`. The median of an even
 * count is the mean of the two middle values. Prints `<out> written`, exit 0; an invalid input exits 2.
 */

const fs = require('fs');
const path = require('path');
const child = require('../lib/hell1-child.cjs');

const USAGE = 'usage: node hell1-summary.cjs --in=<dir> --out=<file.md>';
const CLASSES = ['unsolved', 'below', 'inside: tier required', 'inside: tier not required', 'inside: floor error',
  'inside: floor not run', 'overshoot', 'call failed', 'analysis error'];
const MEASURES = ['nishio', 'nishioDeep', 'otherWeight'];
const FIXED_OUTCOMES = ['exact', 'approximate', 'timeout'];
const BLOCKS = 5;
const REQUESTS = 15;

function classOf(line) {
  const band = line.band;
  if (band === 'call-failed') return 'call failed';
  if (band === 'analysis-error') return 'analysis error';
  if (band === 'unsolved' || band === 'below' || band === 'overshoot') return band;
  if (band === 'inside') {
    const floor = line.floorOutcome;
    if (floor === 'required') return 'inside: tier required';
    if (floor === 'not-required') return 'inside: tier not required';
    if (typeof floor === 'string' && floor.indexOf('error:') === 0) return 'inside: floor error';
    if (floor === 'not-run:analysis-budget') return 'inside: floor not run';
  }
  throw new Error('a candidate line of request ' + line.request + ', call ' + line.call +
    ' has no class (band ' + String(band) + ', floorOutcome ' + String(line.floorOutcome) + ')');
}

function emptyCell() {
  return {
    requests: 0, outcomes: {}, candidates: 0, classes: {}, deep: 0, fits: 0, notFits: 0, capped: 0
  };
}

function medianOf(sorted) {
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// `lines`: the parsed lines of every block; `cellOf(request)`: the cell name of a request number.
function summarise(lines, cellOf) {
  const byCell = {};
  const total = emptyCell();
  const requests = lines.filter((l) => l.kind === 'request' || l.kind === 'candidate').map((l) => l.request);
  const cells = [];
  requests.slice().sort((a, b) => a - b).forEach((r) => {
    const name = cellOf(r);
    if (cells.indexOf(name) === -1) cells.push(name);
  });
  cells.forEach((name) => { byCell[name] = emptyCell(); });
  const values = {};
  CLASSES.forEach((cls) => {
    values[cls] = {};
    MEASURES.forEach((m) => { values[cls][m] = []; });
  });
  for (const line of lines) {
    if (line.kind !== 'request' && line.kind !== 'candidate') continue;
    const targets = [byCell[cellOf(line.request)], total];
    if (line.kind === 'request') {
      targets.forEach((t) => {
        t.requests++;
        t.outcomes[line.outcome] = (t.outcomes[line.outcome] || 0) + 1;
      });
      continue;
    }
    const cls = classOf(line);
    targets.forEach((t) => {
      t.candidates++;
      t.classes[cls] = (t.classes[cls] || 0) + 1;
      if (line.nishioDeep === 1) {
        t.deep++;
        if (line.fits === true) t.fits++;
        else if (line.fits === false) t.notFits++;
      }
      if (Array.isArray(line.caps) && line.caps.length > 0) t.capped++;
    });
    MEASURES.forEach((m) => {
      if (typeof line[m] === 'number') values[cls][m].push(line[m]);
    });
  }
  const distributions = {};
  CLASSES.forEach((cls) => {
    distributions[cls] = {};
    MEASURES.forEach((m) => {
      const sorted = values[cls][m].slice().sort((a, b) => a - b);
      distributions[cls][m] = sorted.length === 0
        ? { n: 0, min: null, median: null, max: null }
        : { n: sorted.length, min: sorted[0], median: medianOf(sorted), max: sorted[sorted.length - 1] };
    });
  });
  return { cells, byCell, total, distributions };
}

function shown(value) {
  return value === null ? '-' : String(Math.round(value * 1000) / 1000);
}

function ratio(n, of) {
  return n + ' / ' + of;
}

// The markdown of a summary; `meta`: { files: [{ name, block }] } for the block table.
function render(summary, meta) {
  const columns = summary.cells.concat(['Total']);
  const stats = summary.cells.map((c) => summary.byCell[c]).concat([summary.total]);
  const out = [];
  const table = (head, rows) => {
    out.push('| ' + head.join(' | ') + ' |');
    out.push('|' + head.map(() => '---').join('|') + '|');
    rows.forEach((row) => out.push('| ' + row.join(' | ') + ' |'));
    out.push('');
  };
  out.push('# Hell 1 diagnosis: summary', '');
  out.push('Generated by `tools/hell1-summary.cjs` from ' + meta.files.length + ' of ' + BLOCKS + ' block files; ' +
    summary.total.requests + ' of ' + REQUESTS + ' requests; ' + summary.total.candidates +
    ' candidates (every canonical rating solve of the requests, failed calls included). Every count is shown ' +
    'as `n / N` with its denominator `N`.', '');

  out.push('## Request outcomes', '');
  const names = FIXED_OUTCOMES.slice();
  stats.forEach((s) => Object.keys(s.outcomes).forEach((o) => {
    if (names.indexOf(o) === -1) names.push(o);
  }));
  table(['Outcome'].concat(columns), [['Requests (N)'].concat(stats.map((s) => String(s.requests)))].concat(
    names.map((o) => [o].concat(stats.map((s) => ratio(s.outcomes[o] || 0, s.requests))))));

  out.push('## Candidate classes', '');
  table(['Class'].concat(columns), [['Candidates (N)'].concat(stats.map((s) => String(s.candidates)))].concat(
    CLASSES.map((cls) => [cls].concat(stats.map((s) => ratio(s.classes[cls] || 0, s.candidates))))));

  out.push('## Single deep step', '');
  table(['Measure'].concat(columns), [
    ['`nishioDeep` = 1'].concat(stats.map((s) => ratio(s.deep, s.candidates))),
    ['`fits` true (`otherWeight` < `xMax`)'].concat(stats.map((s) => ratio(s.fits, s.deep))),
    ['`fits` false'].concat(stats.map((s) => ratio(s.notFits, s.deep)))
  ]);

  out.push('## Cap records', '');
  table(['Measure'].concat(columns), [
    ['Candidates with at least one cap record'].concat(stats.map((s) => ratio(s.capped, s.candidates)))
  ]);

  out.push('## Distributions per class (all cells)', '');
  const rows = [];
  CLASSES.forEach((cls) => MEASURES.forEach((m) => {
    const d = summary.distributions[cls][m];
    rows.push([cls, m, String(d.n), shown(d.min), shown(d.median), shown(d.max)]);
  }));
  table(['Class', 'Measure', 'n', 'min', 'median', 'max'], rows);
  out.push('`n` is the number of non-null values of the measure in the class; a null measurement is left out, and a ' +
    'class without a value shows `-`.', '');

  out.push('## Blocks', '');
  table(['File', 'analysisMs', 'floorChecks', 'notRun'], meta.files.map((f) =>
    [f.name, String(f.block.analysisMs), String(f.block.floorChecks), String(f.block.notRun)]));
  return out.join('\r\n') + '\r\n';
}

function parseArgs(argv) {
  const known = ['in', 'out'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.in === undefined || opts.out === undefined) throw new Error('--in and --out are required\n' + USAGE);
  return { dir: path.resolve(opts.in), out: path.resolve(opts.out) };
}

function readBlocks(dir, slots) {
  const names = fs.readdirSync(dir).filter((n) => /^diag-\d+\.jsonl$/.test(n))
    .sort((a, b) => Number(/\d+/.exec(a)[0]) - Number(/\d+/.exec(b)[0]));
  if (names.length === 0) throw new Error('no diag-<n>.jsonl in ' + dir);
  const files = [];
  const lines = [];
  const seen = new Set();
  for (const name of names) {
    const rows = fs.readFileSync(path.join(dir, name), 'utf8').split(/\r?\n/).filter((r) => r.trim() !== '');
    const parsed = rows.map((row, i) => {
      try {
        return JSON.parse(row);
      } catch (err) {
        throw new Error(name + ' line ' + (i + 1) + ': not JSON');
      }
    });
    const block = parsed[parsed.length - 1];
    if (block === undefined || block.kind !== 'block') throw new Error(name + ' is incomplete: no block line');
    const own = new Set();
    for (const line of parsed) {
      if (line.kind !== 'request') continue;
      const slot = slots[line.request - 1];
      if (slot === undefined || slot.variant !== line.variant || slot.seed !== line.seed) {
        throw new Error(name + ': request ' + line.request + ' does not match diagnostic-seeds.json');
      }
      if (seen.has(line.request)) throw new Error('request ' + line.request + ' appears in two block files');
      seen.add(line.request);
      own.add(line.request);
      const counted = parsed.filter((l) => l.kind === 'candidate' && l.request === line.request).length;
      if (counted !== line.candidates) {
        throw new Error(name + ': request ' + line.request + ' says ' + line.candidates + ' candidates, found ' +
          counted);
      }
    }
    if (parsed.some((l) => l.kind === 'candidate' && !own.has(l.request))) {
      throw new Error(name + ': a candidate line of a request that has no request line');
    }
    files.push({ name, block });
    lines.push(...parsed);
  }
  return { files, lines };
}

function main(argv) {
  const opts = parseArgs(argv);
  const slots = child.slotTable();
  const read = readBlocks(opts.dir, slots);
  const summary = summarise(read.lines, (request) => slots[request - 1].variant);
  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.writeFileSync(opts.out, Buffer.from(render(summary, { files: read.files }), 'utf8'));
  process.stdout.write(path.relative(process.cwd(), opts.out).replace(/\\/g, '/') + ' written\n');
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('hell1-summary failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  }
}

module.exports = { summarise, render, classOf, CLASSES };
