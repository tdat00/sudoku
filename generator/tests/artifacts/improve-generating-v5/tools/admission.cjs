'use strict';

/*
 * Admission statistic of N4 (T13a; plan 4.3 and 4.4 N4 item 1): reads every admit-*.jsonl of a directory (the
 * output of plain.cjs --pilot --patch-b), validates the five pilot slots of killer/hell2 and judges the candidate.
 * File-only: it generates nothing and never takes the lock.
 *
 *   node admission.cjs --in=<dir>
 *
 * Prints one line per slot (its wall and CPU ratios, or why it is not valid), then
 *   ADMITTED wall=<x.xxx> cpu=<x.xxx>    all five slots valid, wall at least the target of N4 in kernels.json and
 *                                        CPU at least cpuTargetMin (geometric means of the slot ratios), exit 0
 *   NOT BUILT wall=<x.xxx> cpu=<x.xxx>   all five slots valid, otherwise, exit 0
 *   INCOMPLETE <slots>                   some slot missing or not valid (or a malformed input line), exit 1
 * The directory must hold entry.txt (the entry commit): the A arm must be that commit.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const stats = require('../stats.cjs');

const MANIFESTS = path.join(__dirname, '..', 'manifests');
const KERNEL = 'N4';
const CELL = 'killer/hell2';
const SLOTS = [1, 2, 3, 4, 5];
const EPSILON = 1e-9;
const USAGE = 'usage: node admission.cjs --in=<dir>';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function fixed(value) {
  return value.toFixed(3);
}

function patchShaOf(modulePath) {
  const patches = require(modulePath);
  return crypto.createHash('sha256').update(JSON.stringify(patches)).digest('hex');
}

// Why the four lines of a valid ABBA slot are still not the candidate's admission slot; null when they are.
function candidateProblem(lines, patchSha, entry) {
  for (const line of lines) {
    if (line.arm === 'A' && (line.patched !== false || (line.patchSha || null) !== null)) {
      return 'position ' + line.position + ': the reference arm is patched';
    }
    if (line.arm === 'B' && (line.patched !== true || line.patchSha !== patchSha)) {
      return 'position ' + line.position + ': the new arm does not carry the candidate';
    }
  }
  if (entry !== null && lines.some((line) => line.arm === 'A' && line.commit !== entry)) {
    return 'the reference arm is not the entry commit';
  }
  return null;
}

// Input: { table (kernels.json), seeds (diagnostic-seeds.json), patchSha, entry (commit or null),
// texts: [{ where, text }] }. Output: { lines, verdict, exitCode, wall, cpu }.
function evaluate(input) {
  const bad = [];
  const bySlot = new Map();
  for (const item of input.texts) {
    item.text.split(/\r?\n/).filter((row) => row.trim() !== '').forEach((row, index) => {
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
      if (line.kernel !== KERNEL) return;
      if (line.cell !== CELL || SLOTS.indexOf(line.slot) === -1) {
        bad.push(where + ': not a pilot slot of ' + CELL);
        return;
      }
      if (!bySlot.has(line.slot)) bySlot.set(line.slot, []);
      bySlot.get(line.slot).push(line);
    });
  }

  const pilot = input.seeds.cells['pilot:' + CELL];
  const checked = SLOTS.map((slot) => {
    const lines = bySlot.get(slot) || [];
    const hit = pilot.find((entry) => entry.slot === slot);
    let problem = null;
    if (lines.length === 0) problem = 'missing';
    else if (hit === undefined) problem = 'no frozen pilot seed';
    else problem = stats.slotProblem(lines, CELL, hit.seed) || candidateProblem(lines, input.patchSha, input.entry);
    return { slot, lines, problem };
  });
  const first = checked.find((item) => item.problem === null);
  if (first !== undefined) {
    const keyOf = (lines, arm) => {
      const line = lines.find((l) => l.arm === arm);
      return line.source + ' ' + line.commit;
    };
    for (const item of checked) {
      if (item.problem !== null) continue;
      for (const arm of ['A', 'B']) {
        if (keyOf(item.lines, arm) !== keyOf(first.lines, arm)) item.problem = 'a foreign source in arm ' + arm;
      }
    }
  }

  const out = [];
  const wall = [];
  const cpu = [];
  for (const item of checked) {
    if (item.problem !== null) {
      out.push('slot ' + item.slot + ' ' + item.problem);
      continue;
    }
    const at = (p) => item.lines.find((l) => l.position === p);
    const w = stats.slotRatio(at(1).readyMs, at(2).readyMs, at(3).readyMs, at(4).readyMs);
    const c = stats.slotRatio(at(1).cpuMs, at(2).cpuMs, at(3).cpuMs, at(4).cpuMs);
    wall.push(w);
    cpu.push(c);
    out.push('slot ' + item.slot + ' wall=' + fixed(w) + ' cpu=' + fixed(c));
  }
  for (const note of bad) out.push('malformed ' + note);

  const missing = checked.filter((item) => item.problem !== null).map((item) => String(item.slot));
  let verdict;
  let exitCode;
  let meanWall = null;
  let meanCpu = null;
  if (missing.length > 0 || bad.length > 0) {
    verdict = 'INCOMPLETE ' + missing.concat(bad.length > 0 ? ['input'] : []).join(' ');
    exitCode = 1;
  } else {
    meanWall = stats.geometricMean(wall);
    meanCpu = stats.geometricMean(cpu);
    const target = input.table.kernels[KERNEL].targets.find((t) => t[0] === CELL)[1];
    const admitted = meanWall >= target - EPSILON && meanCpu >= input.table.cpuTargetMin - EPSILON;
    verdict = (admitted ? 'ADMITTED' : 'NOT BUILT') + ' wall=' + fixed(meanWall) + ' cpu=' + fixed(meanCpu);
    exitCode = 0;
  }
  out.push(verdict);
  return { lines: out, verdict, exitCode, wall: meanWall, cpu: meanCpu };
}

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || m[1] !== 'in') throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.in === undefined) throw new Error('--in is required\n' + USAGE);
  return opts;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function main(argv) {
  const opts = parseArgs(argv);
  const dir = path.resolve(opts.in);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('not a directory: ' + opts.in);
  const entryFile = path.join(dir, 'entry.txt');
  if (!fs.existsSync(entryFile)) throw new Error('no entry.txt in ' + opts.in);
  const entry = fs.readFileSync(entryFile, 'utf8').trim();
  if (!/^[0-9a-f]{40}$/.test(entry)) throw new Error('entry.txt is not one 40-hex commit');
  const texts = fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /^admit-.*\.jsonl$/.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((name) => ({ where: name, text: fs.readFileSync(path.join(dir, name), 'utf8').replace(/^\uFEFF/, '') }));
  const result = evaluate({
    table: readJson(path.join(MANIFESTS, 'kernels.json')),
    seeds: readJson(path.join(MANIFESTS, 'diagnostic-seeds.json')),
    patchSha: patchShaOf(path.join(__dirname, '..', 'candidates', 'n4-journal.cjs')),
    entry,
    texts
  });
  process.stdout.write(result.lines.join('\n') + '\n');
  return result.exitCode;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('admission failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { evaluate, patchShaOf, CELL, SLOTS };
