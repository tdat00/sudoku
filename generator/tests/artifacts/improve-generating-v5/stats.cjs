'use strict';

/*
 * Statistics of the plain timing mode (plan 4.3): reads every *.jsonl file of a directory, keeps the lines of one
 * kernel, validates every ABBA slot and gives the cell statistics, the verdicts and the overall result. File-only:
 * it generates nothing and never takes the lock.
 *
 *   node stats.cjs --kernel=<N1|N2|N3|N6|N4|SMOKE> --in=<dir>
 *
 * Exit 0 for PASS (SMOKE: SMOKE OK), 2 for EXTEND, 1 otherwise (INCOMPLETE, FAIL, or a bad input).
 */

const fs = require('fs');
const path = require('path');
const plain = require('./plain.cjs');

const MANIFESTS = path.join(__dirname, 'manifests');
const HEX64 = /^[0-9a-f]{64}$/;
const EPSILON = 1e-9;
const ARM_OF = { 1: 'A', 2: 'B', 3: 'B', 4: 'A' };
const USAGE = 'usage: node stats.cjs --kernel=<N1|N2|N3|N6|N4|SMOKE> --in=<dir>';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function positive(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function same(x, y) {
  return JSON.stringify(x) === JSON.stringify(y);
}

// Why one execution line is not a complete, ok line of its slot; null when it is.
function lineProblem(line, cell, seed) {
  if (!isObject(line.request) || line.request.variant + '/' + line.request.level !== cell ||
      line.request.seed !== seed) {
    return 'wrong request';
  }
  if (line.seed !== seed) return 'wrong seed';
  if (!isObject(line.options)) return 'malformed options';
  if (typeof line.source !== 'string' || line.source === '' || typeof line.commit !== 'string' ||
      line.commit === '') {
    return 'no source identity';
  }
  if (line.outcome !== 'ok') return 'outcome ' + String(line.outcome);
  if (!positive(line.readyMs) || !positive(line.cpuMs)) return 'no positive ready or CPU time';
  if (typeof line.coldMs !== 'number' || !Number.isFinite(line.coldMs)) return 'no cold time';
  if (typeof line.puzzleSha !== 'string' || !HEX64.test(line.puzzleSha)) return 'no puzzle digest';
  return null;
}

// Why the four lines of a slot are not a valid ABBA slot; null when they are.
function slotProblem(lines, cell, seed) {
  if (lines.length !== 4) return 'has ' + lines.length + ' lines, not four';
  const byPosition = {};
  for (const line of lines) {
    if (!Number.isInteger(line.position) || line.position < 1 || line.position > 4) return 'bad position';
    if (byPosition[line.position] !== undefined) return 'duplicate position ' + line.position;
    byPosition[line.position] = line;
  }
  for (let p = 1; p <= 4; p++) {
    const line = byPosition[p];
    if (line.arm !== ARM_OF[p]) return 'position ' + p + ' has arm ' + String(line.arm);
    const problem = lineProblem(line, cell, seed);
    if (problem !== null) return 'position ' + p + ': ' + problem;
  }
  const a = [byPosition[1], byPosition[4]];
  const b = [byPosition[2], byPosition[3]];
  for (const pair of [a, b]) {
    if (!same(pair[0].options, pair[1].options) || pair[0].source !== pair[1].source ||
        pair[0].commit !== pair[1].commit || (pair[0].patchSha || null) !== (pair[1].patchSha || null)) {
      return 'the two ' + pair[0].arm + ' lines differ in options or source';
    }
  }
  if (a[0].commit === 'tree') return 'the reference arm is the working tree';
  if (b[0].commit !== 'tree') return 'the new arm is not the working tree';
  const shas = lines.map((line) => line.puzzleSha);
  if (shas.some((sha) => sha !== shas[0])) return 'the puzzle digests differ';
  return null;
}

function geometricMean(values) {
  let sum = 0;
  for (const v of values) sum += Math.log(v);
  return Math.exp(sum / values.length);
}

// sqrt((A1 * A2) / (B1 * B2)) of the measurements at the positions 1 to 4
function slotRatio(a1, b1, b2, a2) {
  return Math.sqrt((a1 * a2) / (b1 * b2));
}

function fixed(value) {
  return value.toFixed(3);
}

// Input: { kernel, table (kernels.json), seeds (confirm-seeds.json), texts: [{ where, text }] }.
// Output: { lines, verdict, exitCode, cells: [{ cell, role, verdict, wall, cpu, slots }] }.
function evaluate(input) {
  const kernel = input.kernel;
  const table = input.table;
  const smoke = kernel === 'SMOKE';
  const bad = [];
  const bySlot = new Map();
  const present = new Map();
  for (const item of input.texts) {
    const rows = item.text.split(/\r?\n/).filter((row) => row.trim() !== '');
    rows.forEach((row, index) => {
      const where = item.where + ':' + (index + 1);
      let line;
      try {
        line = JSON.parse(row);
      } catch (err) {
        bad.push(where + ': not JSON');
        return;
      }
      if (!isObject(line) || typeof line.kernel !== 'string') {
        bad.push(where + ': malformed line');
        return;
      }
      if (line.kernel !== kernel) return;
      if (typeof line.cell !== 'string' || !Number.isInteger(line.slot) || line.slot < 1) {
        bad.push(where + ': no cell or slot');
        return;
      }
      const key = line.cell + '#' + line.slot;
      if (!bySlot.has(key)) bySlot.set(key, []);
      bySlot.get(key).push(line);
      if (!present.has(line.cell)) present.set(line.cell, new Set());
      present.get(line.cell).add(line.slot);
    });
  }

  let cells;
  if (smoke) {
    cells = [{ cell: plain.SMOKE_CELL, role: 'smoke', threshold: null, required: [1, 2] }];
  } else {
    const spec = table.kernels[kernel];
    const range = (to) => Array.from({ length: to }, (unused, i) => i + 1);
    cells = spec.targets.map(([cell, threshold]) => {
      const extended = Array.from(present.get(cell) || []).some((s) => s > table.initialTargetSlots);
      return {
        cell, role: 'target', threshold,
        required: range(extended ? table.reserveTargetSlots : table.initialTargetSlots), extended
      };
    }).concat(spec.controls.map((cell) => ({
      cell, role: 'control', threshold: null, required: range(table.controlSlots)
    })));
  }

  // Slots that are valid by themselves; then the one reference source and the one tree source of the input.
  const checked = new Map();
  for (const entry of cells) {
    for (const slot of entry.required) {
      const lines = bySlot.get(entry.cell + '#' + slot) || [];
      const seed = plain.seedOf(kernel, entry.cell, slot, input.seeds);
      let problem = null;
      if (lines.length === 0) problem = 'missing';
      else if (seed === undefined) problem = 'no frozen seed';
      else problem = slotProblem(lines, entry.cell, seed);
      checked.set(entry.cell + '#' + slot, { lines, problem });
    }
  }
  const votes = { A: new Map(), B: new Map() };
  for (const item of checked.values()) {
    if (item.problem !== null) continue;
    for (const arm of ['A', 'B']) {
      const line = item.lines.find((l) => l.arm === arm);
      const key = line.source + ' ' + line.commit;
      votes[arm].set(key, (votes[arm].get(key) || 0) + 1);
    }
  }
  const winner = { A: null, B: null };
  for (const arm of ['A', 'B']) {
    let best = 0;
    for (const [key, count] of votes[arm]) {
      if (count > best) {
        best = count;
        winner[arm] = key;
      }
    }
  }
  for (const item of checked.values()) {
    if (item.problem !== null) continue;
    for (const arm of ['A', 'B']) {
      const line = item.lines.find((l) => l.arm === arm);
      if (line.source + ' ' + line.commit !== winner[arm]) item.problem = 'a foreign source in arm ' + arm;
    }
  }

  const out = [];
  const totals = { A: { cold: 0, cpu: 0 }, B: { cold: 0, cpu: 0 } };
  const results = [];
  for (const entry of cells) {
    const wall = [];
    const cpu = [];
    const notes = [];
    for (const slot of entry.required) {
      const item = checked.get(entry.cell + '#' + slot);
      if (item.problem !== null) {
        notes.push('  slot ' + slot + ' ' + item.problem);
        continue;
      }
      const at = (p) => item.lines.find((l) => l.position === p);
      wall.push(slotRatio(at(1).readyMs, at(2).readyMs, at(3).readyMs, at(4).readyMs));
      cpu.push(slotRatio(at(1).cpuMs, at(2).cpuMs, at(3).cpuMs, at(4).cpuMs));
      for (const l of item.lines) {
        totals[l.arm].cold += l.coldMs;
        totals[l.arm].cpu += l.cpuMs;
      }
    }
    const complete = notes.length === 0;
    const result = { cell: entry.cell, role: entry.role, slots: wall.length, wall: null, cpu: null, verdict: null };
    if (complete) {
      result.wall = geometricMean(wall);
      result.cpu = geometricMean(cpu);
      if (entry.role === 'target') {
        if (!entry.extended && Math.abs(result.wall - entry.threshold) <= table.extensionMargin + EPSILON) {
          result.verdict = 'EXTEND';
        } else if (result.wall >= entry.threshold - EPSILON && result.cpu >= table.cpuTargetMin - EPSILON) {
          result.verdict = 'PASS';
        } else {
          result.verdict = 'FAIL';
        }
      } else if (entry.role === 'control') {
        result.verdict = result.wall >= table.controlMin - EPSILON && result.cpu >= table.cpuControlMin - EPSILON
          ? 'PASS' : 'FAIL';
      }
    } else {
      result.verdict = 'INCOMPLETE';
    }
    results.push(result);
    out.push(entry.cell + ' ' + entry.role + ' slots=' + result.slots + ' wall=' +
      (complete ? fixed(result.wall) : 'n/a') + ' cpu=' + (complete ? fixed(result.cpu) : 'n/a') +
      (result.verdict === null ? '' : ' ' + result.verdict));
    for (const note of notes) out.push(note);
  }
  for (const arm of ['A', 'B']) {
    out.push('arm ' + arm + ' cold-wall=' + fixed(totals[arm].cold / 1000) + ' s cpu=' +
      fixed(totals[arm].cpu / 1000) + ' s (reported, not judged)');
  }
  for (const note of bad) out.push('malformed ' + note);

  const named = (verdict) => results.filter((r) => r.verdict === verdict).map((r) => r.cell);
  let verdict;
  let exitCode;
  if (smoke) {
    const incomplete = results[0].verdict === 'INCOMPLETE' || bad.length > 0;
    verdict = incomplete ? 'SMOKE INCOMPLETE ' + plain.SMOKE_CELL : 'SMOKE OK';
    exitCode = incomplete ? 1 : 0;
  } else if (named('FAIL').length > 0) {
    verdict = 'FAIL ' + named('FAIL').join(' ');
    exitCode = 1;
  } else if (named('INCOMPLETE').length > 0 || bad.length > 0) {
    verdict = 'INCOMPLETE ' + named('INCOMPLETE').concat(bad.length > 0 ? ['input'] : []).join(' ');
    exitCode = 1;
  } else if (named('EXTEND').length > 0) {
    verdict = 'EXTEND ' + named('EXTEND').join(' ');
    exitCode = 2;
  } else {
    verdict = 'PASS';
    exitCode = 0;
  }
  out.push(verdict);
  return { lines: out, verdict, exitCode, cells: results };
}

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || ['kernel', 'in'].indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (['N1', 'N2', 'N3', 'N6', 'N4', 'SMOKE'].indexOf(opts.kernel) === -1) {
    throw new Error('--kernel must be N1, N2, N3, N6, N4 or SMOKE\n' + USAGE);
  }
  if (opts.in === undefined) throw new Error('--in is required\n' + USAGE);
  return opts;
}

function readManifest(name) {
  return JSON.parse(fs.readFileSync(path.join(MANIFESTS, name), 'utf8').replace(/^\uFEFF/, ''));
}

function main(argv) {
  const opts = parseArgs(argv);
  const dir = path.resolve(opts.in);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('not a directory: ' + opts.in);
  const texts = fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.jsonl$/i.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((name) => ({ where: name, text: fs.readFileSync(path.join(dir, name), 'utf8').replace(/^\uFEFF/, '') }));
  const result = evaluate({
    kernel: opts.kernel,
    table: readManifest('kernels.json'),
    seeds: opts.kernel === 'SMOKE' ? null : readManifest('confirm-seeds.json'),
    texts
  });
  process.stdout.write(result.lines.join('\n') + '\n');
  return result.exitCode;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('stats failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { evaluate, slotRatio, geometricMean, slotProblem };
