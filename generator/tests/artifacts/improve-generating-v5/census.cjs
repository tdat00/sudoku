'use strict';

/*
 * Census mode of the improve-generating harness (plan 4.2, TD-9): compares, for every MS18c request seed of a
 * variant, the complete model and every full-grid fork of two sources. One child process per arm per variant
 * (census-child.cjs; the two arms of a variant run side by side). It takes real time: run it only through the lock
 * helper and an approved manifest family.
 *
 *   node census.cjs (--variant=<id> | --all) --a=<tree|commit> --b=<tree|commit> [--tail-b=luby]
 *        --out=<file.json>
 *
 * `--all` is the 13 MS18c variants except classic4 and classic6. The output file holds, per variant,
 * { variant, sources: { a, b }, forks, models, equal, firstDifferences, maxRestarts, maxBacktracks, tailForks }
 * (one object for --variant, an array for --all). Exit 0 and `CENSUS EQUAL <forks> forks, <models> models
 * (<variants>)` when every population is complete and equal, else the differences and exit 1.
 */

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');
const census = require('./lib/census-child.cjs');
const instrumentation = require('./lib/instrument.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const CHILD = path.join(__dirname, 'lib', 'census-child.cjs');
const VARIANTS = ['mega12', 'mega16', 'classic9', 'diagonalX', 'hyper', 'jigsaw9', 'killer', 'greaterThan',
  'samurai', 'sohei', 'butterfly', 'flower', 'wordoku'];
const ATTEMPTS = { small: 8, medium: 4, large: 2 };
const TAIL_ATTEMPTS = 50;
const SHOWN_DIFFERENCES = 10;
const USAGE = 'usage: node census.cjs (--variant=<id> | --all) --a=<tree|commit> --b=<tree|commit> ' +
  '[--tail-b=luby] --out=<file.json>';

function parseArgs(argv) {
  const known = ['variant', 'a', 'b', 'tail-b', 'out'];
  const opts = { all: false };
  for (const arg of argv) {
    if (arg === '--all') {
      opts.all = true;
      continue;
    }
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.all === (opts.variant !== undefined)) throw new Error('give --variant=<id> or --all\n' + USAGE);
  for (const name of ['a', 'b', 'out']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  if (opts['tail-b'] !== undefined && opts['tail-b'] !== 'luby') throw new Error('--tail-b must be luby');
  return {
    variants: opts.all ? VARIANTS.slice() : [opts.variant], all: opts.all, a: opts.a, b: opts.b,
    tailB: opts['tail-b'], out: opts.out
  };
}

function parseLines(text, arm, problems) {
  const models = new Map();
  const forks = new Map();
  const rows = text.split(/\r?\n/).filter((row) => row.trim() !== '');
  rows.forEach((row, index) => {
    const where = 'arm ' + arm + ' line ' + (index + 1);
    let line;
    try {
      line = JSON.parse(row);
    } catch (err) {
      problems.push(where + ': not JSON');
      return;
    }
    if (line === null || typeof line !== 'object' || !Number.isInteger(line.seed)) {
      problems.push(where + ': no seed');
      return;
    }
    if (line.fork === undefined) {
      if (models.has(line.seed)) problems.push('arm ' + arm + ': duplicate model of seed ' + line.seed);
      else models.set(line.seed, line);
    } else {
      if (!Number.isInteger(line.fork)) {
        problems.push(where + ': bad fork');
        return;
      }
      const key = line.seed + '#' + line.fork;
      if (forks.has(key)) problems.push('arm ' + arm + ': duplicate fork ' + key);
      else forks.set(key, line);
    }
  });
  return { models, forks };
}

function missingAndExtra(arm, parsed, seeds, attempts, problems) {
  const wanted = new Set(seeds);
  for (const seed of seeds) {
    if (!parsed.models.has(seed)) problems.push('arm ' + arm + ': missing model of seed ' + seed);
    for (let a = 1; a <= attempts; a++) {
      if (!parsed.forks.has(seed + '#' + a)) problems.push('arm ' + arm + ': missing fork ' + seed + '#' + a);
    }
  }
  for (const seed of parsed.models.keys()) {
    if (!wanted.has(seed)) problems.push('arm ' + arm + ': extra model of seed ' + seed);
  }
  for (const key of parsed.forks.keys()) {
    const [seed, fork] = key.split('#').map(Number);
    if (!wanted.has(seed) || fork < 1 || fork > attempts) problems.push('arm ' + arm + ': extra fork ' + key);
  }
}

function digestHead(value) {
  return typeof value === 'string' ? value.slice(0, 12) : String(value);
}

// The comparison of two arms against the expected population. `linesA` and `linesB` are the texts of the arms.
function compareArms(variant, seeds, attempts, linesA, linesB) {
  const problems = [];
  const a = parseLines(linesA, 'a', problems);
  const b = parseLines(linesB, 'b', problems);
  missingAndExtra('a', a, seeds, attempts, problems);
  missingAndExtra('b', b, seeds, attempts, problems);
  const differences = [];
  let maxRestarts = 0;
  let maxBacktracks = 0;
  let tailForks = 0;
  let forks = 0;
  const same = (x, y) => instrumentation.canonicalJson(x) === instrumentation.canonicalJson(y);
  for (const seed of seeds) {
    const ma = a.models.get(seed);
    const mb = b.models.get(seed);
    if (ma !== undefined && mb !== undefined && ma.modelSha !== mb.modelSha) {
      differences.push('seed ' + seed + ' model: modelSha a=' + digestHead(ma.modelSha) + ' b=' + digestHead(mb.modelSha));
    }
    for (let k = 1; k <= attempts; k++) {
      const fa = a.forks.get(seed + '#' + k);
      const fb = b.forks.get(seed + '#' + k);
      if (fa === undefined || fb === undefined) continue;
      forks++;
      for (const f of [fa, fb]) {
        const s = f.stats || {};
        if (Number.isFinite(s.restarts) && s.restarts > maxRestarts) maxRestarts = s.restarts;
        if (Number.isFinite(s.backtracks) && s.backtracks > maxBacktracks) maxBacktracks = s.backtracks;
      }
      if ([fa, fb].some((f) => f.stats && f.stats.attempts > TAIL_ATTEMPTS)) tailForks++;
      for (const field of ['solutionSha', 'stats', 'checks', 'error']) {
        if (!same(fa[field], fb[field])) {
          differences.push('seed ' + seed + ' fork ' + k + ' ' + field + ': a=' +
            (field === 'solutionSha' ? digestHead(fa[field]) : JSON.stringify(fa[field])) + ' b=' +
            (field === 'solutionSha' ? digestHead(fb[field]) : JSON.stringify(fb[field])));
        }
      }
    }
  }
  const all = problems.concat(differences);
  return {
    variant, forks, models: seeds.length, equal: all.length === 0,
    firstDifferences: all.slice(0, SHOWN_DIFFERENCES), differenceCount: all.length,
    maxRestarts, maxBacktracks, tailForks
  };
}

// The forks per seed of a variant, `SG.digger.defaultMaxAttempts` of the cell count of the qualification record
// (up to 81 cells 8, up to 144 cells 4, more 2). The parent loads no engine; an arm that makes another number of
// forks has a missing or an extra fork, which fails.
function attemptsOf(variant, qualification) {
  const cell = qualification.cells.find((c) => c.variant === variant);
  if (cell === undefined || !Number.isInteger(cell.cellCount)) throw new Error('no cell count for ' + variant);
  if (cell.cellCount <= 81) return ATTEMPTS.small;
  return cell.cellCount <= 144 ? ATTEMPTS.medium : ATTEMPTS.large;
}

function runArm(source, variant, tail) {
  return new Promise((resolve, reject) => {
    const args = [CHILD, '--source=' + source, '--variant=' + variant];
    if (tail !== undefined) args.push('--tail=' + tail);
    const child = childProcess.spawn(process.execPath, args, { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code !== 0) {
        reject(new Error('the census of ' + variant + ' on ' + source + ' ended with ' +
          (signal !== null ? 'signal ' + signal : 'exit ' + code) + ': ' + Buffer.concat(err).toString('utf8').trim()));
      } else {
        resolve(Buffer.concat(out).toString('utf8'));
      }
    });
  });
}

async function main(argv) {
  const opts = parseArgs(argv);
  const qualification = JSON.parse(fs.readFileSync(census.QUALIFICATION, 'utf8').replace(/^\uFEFF/, ''));
  const results = [];
  for (const variant of opts.variants) {
    const seeds = census.seedsOf(variant, qualification);
    if (seeds.length === 0) throw new Error('no MS18c seed for the variant ' + variant);
    const attempts = attemptsOf(variant, qualification);
    const [textA, textB] = await Promise.all([runArm(opts.a, variant), runArm(opts.b, variant, opts.tailB)]);
    const result = compareArms(variant, seeds, attempts, textA, textB);
    result.sources = { a: opts.a, b: opts.b };
    results.push(result);
    process.stdout.write(variant + ': ' + result.forks + ' forks, ' + result.models + ' models, ' +
      (result.equal ? 'equal' : result.differenceCount + ' differences') + ', tailForks ' + result.tailForks + '\n');
  }
  const shown = results.map((r) => ({
    variant: r.variant, sources: r.sources, forks: r.forks, models: r.models, equal: r.equal,
    firstDifferences: r.firstDifferences, maxRestarts: r.maxRestarts, maxBacktracks: r.maxBacktracks,
    tailForks: r.tailForks
  }));
  const out = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const file = opts.all ? shown : shown[0];
  fs.writeFileSync(out, Buffer.from(JSON.stringify(file, null, 2).replace(/\n/g, '\r\n') + '\r\n', 'utf8'));

  const bad = results.filter((r) => !r.equal);
  if (bad.length === 0) {
    const forks = results.reduce((sum, r) => sum + r.forks, 0);
    const models = results.reduce((sum, r) => sum + r.models, 0);
    process.stdout.write('CENSUS EQUAL ' + forks + ' forks, ' + models + ' models (' +
      results.map((r) => r.variant).join(', ') + ')\n');
    return 0;
  }
  for (const r of bad) {
    process.stdout.write('CENSUS DIFFER ' + r.variant + ': ' + r.differenceCount + ' differences\n');
    for (const line of r.firstDifferences) process.stdout.write('  ' + line + '\n');
  }
  return 1;
}

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (err) => {
    process.stderr.write('census failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  });
}

module.exports = { compareArms, parseArgs, VARIANTS };
