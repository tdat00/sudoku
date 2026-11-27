'use strict';

/*
 * One arm of the census (plan 4.2 `census`, TD-9): loads the engine of one source in this process and prints one
 * JSON line per model and per full-grid fork of every MS18c request seed of one variant. Started by census.cjs,
 * which compares the two arms.
 *
 *   node census-child.cjs --source=tree|<commit> --variant=<id> [--tail=luby]
 *
 * Model line `{ seed, modelSha }`; fork line `{ seed, fork, solutionSha, stats, checks, error }` for the forks 1 to
 * `SG.digger.defaultMaxAttempts(cellCount)`.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const loader = require('./load.cjs');
const instrumentation = require('./instrument.cjs');

const QUALIFICATION = path.join(loader.REPO, 'docs', 'difficulty-v3', 'evidence', 'MS18c', 'merge',
  'qualification-v3.json');
// The tail option of SG.fullGrid.generate exists from T17a on; T17a sets this to true with the option.
const TAIL_SUPPORTED = false;
const USAGE = 'usage: node census-child.cjs --source=tree|<commit> --variant=<id> [--tail=luby]';

function sha(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// SHA-256 of the canonical JSON of the whole enumerable model: object keys sorted, array order kept, typed arrays
// as arrays.
function modelDigest(model) {
  return sha(instrumentation.canonicalJson(model));
}

// Every request seed of the variant in the MS18c qualification record, in the record's order.
function seedsOf(variant, qualification) {
  const record = qualification === undefined
    ? JSON.parse(fs.readFileSync(QUALIFICATION, 'utf8').replace(/^\uFEFF/, '')) : qualification;
  const seeds = [];
  for (const cell of record.cells) {
    if (cell.variant !== variant) continue;
    for (const request of cell.requests) seeds.push(request.seed);
  }
  return seeds;
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || ['source', 'variant', 'tail'].indexOf(m[1]) === -1) {
      throw new Error('bad argument: ' + arg + '\n' + USAGE);
    }
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.source === undefined || opts.variant === undefined) throw new Error('--source and --variant are required\n' + USAGE);
  if (opts.tail !== undefined) {
    if (opts.tail !== 'luby') throw new Error('--tail must be luby');
    if (!TAIL_SUPPORTED) throw new Error('--tail is reserved for T17a: the engine has no tail option yet');
  }
  return opts;
}

function main(argv) {
  const opts = parseArgs(argv);
  loader.checkFileList();
  const seeds = seedsOf(opts.variant);
  if (seeds.length === 0) throw new Error('no MS18c seed for the variant ' + opts.variant);
  const SG = loader.loadEngine({ source: opts.source }).SG;
  const def = SG.variants.get(opts.variant);
  const attempts = SG.digger.defaultMaxAttempts(SG.variants.cellCountOf(def));
  const options = { stepEvents: false };
  if (opts.tail !== undefined) options.tail = opts.tail;

  for (const seed of seeds) {
    const rng = SG.rng.create(seed);
    const model = def.build({}, rng.fork('model'));
    process.stdout.write(JSON.stringify({ seed, modelSha: modelDigest(model) }) + '\n');
    for (let a = 1; a <= attempts; a++) {
      const budget = SG.budget.create({});
      const stats = {};
      let solutionSha = null;
      let error = null;
      try {
        const grid = SG.fullGrid.generate(model, rng.fork('grid#' + a), budget,
          Object.assign({ stats }, options));
        solutionSha = sha(Array.from(grid).join(','));
      } catch (err) {
        error = errorOf(err);
      }
      process.stdout.write(JSON.stringify({ seed, fork: a, solutionSha, stats, checks: budget.nodes, error }) + '\n');
    }
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('census-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { modelDigest, seedsOf, QUALIFICATION };
