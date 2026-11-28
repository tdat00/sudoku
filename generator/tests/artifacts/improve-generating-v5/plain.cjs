'use strict';

/*
 * Plain timing mode of the improve-generating harness (plan 4.2, 4.3): for each slot of a block, four fresh
 * processes of plain-child.cjs in the ABBA order (A = the reference commit, B = the working tree), every execution
 * appended at once to a JSON-lines file. It takes real time: run it only through the lock helper and an approved
 * manifest family. Nothing is retried or replaced.
 *
 *   node plain.cjs --kernel=<N1|N2|N3|N6|N4|SMOKE> --block=<variant/level>:<from>-<to> --reference=<commit>
 *        --out=<file.jsonl> [--generator-version-b=<n>] [--patch-b=<module>] [--pilot]
 *
 * `--patch-b` hands a patch module to the B children only (the A children run the reference unpatched); `--pilot`
 * reads the slots of the cell from `diagnostic-seeds.json` (cell key 'pilot:<variant/level>') instead of
 * `confirm-seeds.json` (T13a). Every line carries `patched: true|false`.
 *
 * Exit 0 when every slot of the block has its four lines, 1 otherwise.
 */

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const MANIFESTS = path.join(__dirname, 'manifests');
const CHILD = path.join(__dirname, 'lib', 'plain-child.cjs');
const WATCHDOG_MS = 125000;
const MAX_BLOCK_SLOTS = 10;
const ARMS = ['A', 'B', 'B', 'A'];
const KERNELS = ['N1', 'N2', 'N3', 'N6', 'N4', 'SMOKE'];
const SMOKE_CELL = 'classic9/nightmare';
const SMOKE_SEEDS = [1, 3781267577];
const USAGE = 'usage: node plain.cjs --kernel=<N1|N2|N3|N6|N4|SMOKE> --block=<variant/level>:<from>-<to> ' +
  '--reference=<commit> --out=<file.jsonl> [--generator-version-b=<n>] [--patch-b=<module>] [--pilot]';

function readJson(name) {
  const text = fs.readFileSync(path.join(MANIFESTS, name), 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

// The seed of a slot of a kernel's cell: the frozen confirmation seed, or one of the two built-in smoke seeds.
function seedOf(kernel, cell, slot, seeds) {
  if (kernel === 'SMOKE') return cell === SMOKE_CELL ? SMOKE_SEEDS[slot - 1] : undefined;
  const list = seeds.kernels[kernel] && seeds.kernels[kernel][cell];
  if (!Array.isArray(list)) return undefined;
  const hit = list.find((entry) => entry.slot === slot);
  return hit === undefined ? undefined : hit.seed;
}

function parseArgs(argv) {
  const known = ['kernel', 'block', 'reference', 'out', 'generator-version-b', 'patch-b'];
  const opts = {};
  for (const arg of argv) {
    if (arg === '--pilot') {
      if (opts.pilot === true) throw new Error('repeated argument: --pilot');
      opts.pilot = true;
      continue;
    }
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (KERNELS.indexOf(opts.kernel) === -1) throw new Error('--kernel must be one of ' + KERNELS.join(', ') + '\n' + USAGE);
  for (const name of ['block', 'reference', 'out']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  const block = /^([A-Za-z0-9]+\/[A-Za-z0-9]+):([1-9]\d*)-([1-9]\d*)$/.exec(opts.block);
  if (block === null) throw new Error('--block must be <variant/level>:<from>-<to>\n' + USAGE);
  const out = {
    kernel: opts.kernel, cell: block[1], from: Number(block[2]), to: Number(block[3]),
    reference: opts.reference, file: opts.out, versionB: undefined, patchB: opts['patch-b'],
    pilot: opts.pilot === true
  };
  if (out.pilot && out.kernel === 'SMOKE') throw new Error('--pilot has no SMOKE seeds\n' + USAGE);
  if (opts['generator-version-b'] !== undefined) {
    if (!/^[1-9]\d*$/.test(opts['generator-version-b'])) {
      throw new Error('--generator-version-b must be a whole number');
    }
    out.versionB = Number(opts['generator-version-b']);
  }
  return out;
}

// The slots of the block as [{ slot, seed }], refused unless every slot has a frozen seed.
function planBlock(opts, seeds) {
  if (opts.to < opts.from) throw new Error('--block: the first slot is after the last');
  if (opts.to - opts.from + 1 > MAX_BLOCK_SLOTS) throw new Error('--block: at most ' + MAX_BLOCK_SLOTS + ' slots');
  const slots = [];
  for (let slot = opts.from; slot <= opts.to; slot++) {
    const seed = seedOf(opts.kernel, opts.cell, slot, seeds);
    if (seed === undefined) throw new Error('--block: no seed for ' + opts.kernel + ' ' + opts.cell + ' slot ' + slot);
    slots.push({ slot, seed });
  }
  return slots;
}

function executionOf(opts, slot, position, arm) {
  const [variant, level] = opts.cell.split('/');
  const request = { variant, level, seed: slot.seed };
  const options = arm === 'B' && opts.versionB !== undefined ? { generatorVersion: opts.versionB } : {};
  const args = [CHILD, '--source=' + (arm === 'A' ? opts.reference : 'tree'),
    '--request=' + opts.cell + ':' + slot.seed];
  if (options.generatorVersion !== undefined) args.push('--generator-version=' + options.generatorVersion);
  const patched = arm === 'B' && opts.patchB !== undefined;
  if (patched) args.push('--patch=' + opts.patchB);
  const base = {
    kernel: opts.kernel, cell: opts.cell, slot: slot.slot, seed: slot.seed, position, arm, request, options,
    patched
  };
  const run = childProcess.spawnSync(process.execPath, args, {
    cwd: REPO, timeout: WATCHDOG_MS, killSignal: 'SIGKILL', encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
  });
  const missing = { source: null, commit: null, patchSha: null, readyMs: null, coldMs: null, cpuMs: null,
    puzzleSha: null, exact: null };
  if (run.error !== undefined && run.error !== null) {
    const timedOut = run.error.code === 'ETIMEDOUT';
    return Object.assign(base, missing, {
      outcome: timedOut ? 'timeout' : 'abnormal',
      error: { code: timedOut ? 'timeout' : 'abnormal', message: String(run.error.message) }
    });
  }
  if (run.status !== 0) {
    const why = run.signal !== null ? 'signal ' + run.signal : 'exit ' + run.status;
    return Object.assign(base, missing, {
      outcome: 'abnormal', error: { code: 'abnormal', message: why + ': ' + String(run.stderr).trim().slice(0, 500) }
    });
  }
  let child = null;
  try {
    child = JSON.parse(String(run.stdout).trim());
  } catch (err) {
    child = null;
  }
  if (child === null || typeof child !== 'object' || (child.outcome !== 'ok' && child.outcome !== 'error')) {
    return Object.assign(base, missing, {
      outcome: 'abnormal', error: { code: 'abnormal', message: 'the child printed no result line' }
    });
  }
  return Object.assign(base, {
    source: child.source, commit: child.commit, patchSha: child.patchSha, outcome: child.outcome,
    readyMs: child.readyMs, coldMs: child.coldMs, cpuMs: child.cpuMs, puzzleSha: child.puzzleSha,
    exact: child.exact, error: child.error
  });
}

// The seeds planBlock reads: confirm-seeds.json, or for --pilot the 'pilot:<cell>' slots of diagnostic-seeds.json.
function seedsOf(opts) {
  if (opts.kernel === 'SMOKE') return null;
  if (!opts.pilot) return readJson('confirm-seeds.json');
  const list = readJson('diagnostic-seeds.json').cells['pilot:' + opts.cell];
  return { kernels: { [opts.kernel]: { [opts.cell]: list } } };
}

function main(argv) {
  const opts = parseArgs(argv);
  const kernels = readJson('kernels.json');
  const seeds = seedsOf(opts);
  if (opts.patchB !== undefined && !fs.existsSync(path.resolve(REPO, opts.patchB))) {
    throw new Error('--patch-b does not exist: ' + opts.patchB);
  }
  if (opts.kernel !== 'SMOKE' && kernels.kernels[opts.kernel] === undefined) {
    throw new Error('the kernel table has no ' + opts.kernel);
  }
  const slots = planBlock(opts, seeds);
  const out = path.resolve(opts.file);
  if (fs.existsSync(out)) throw new Error('--out exists already: ' + opts.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });

  let written = 0;
  for (const slot of slots) {
    for (let i = 0; i < ARMS.length; i++) {
      const line = executionOf(opts, slot, i + 1, ARMS[i]);
      fs.appendFileSync(out, Buffer.from(JSON.stringify(line) + '\r\n', 'utf8'));
      written++;
      process.stdout.write(opts.cell + ' slot ' + slot.slot + ' position ' + line.position + ' ' + line.arm + ' ' +
        line.outcome + (line.outcome === 'ok' ? ' ready ' + line.readyMs.toFixed(1) + ' ms' : '') + '\n');
    }
  }
  process.stdout.write('wrote ' + written + ' lines in ' + opts.file + '\n');
  return written === slots.length * ARMS.length ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('plain failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, planBlock, seedOf, seedsOf, SMOKE_CELL, SMOKE_SEEDS, ARMS };
