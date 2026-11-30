#!/usr/bin/env node
'use strict';

/*
 * Record identity of classic9 Normal populations (task pack classic9-normal-hit-rate, plan D3, acceptance T1).
 * Written by SA-Opus (pack author); read-only on the repository except its own --out file.
 *
 * It generates, on the working tree as it is (the engine sources of generator/tests/node-runner.js, as probe.cjs
 * loads them, no patch), the requests of a frozen reference record of the prototype and compares them field by
 * field with that record:
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/identity.cjs --reference=<record.json>
 *        --out=<new .json> [--options=<json object>] [--check]
 *
 * Paths are relative to the repository root. Reference shapes:
 *   O  a record of docs/classic9-normal-hit-rate/evidence/sa-opus/probe.cjs (rows with `digest`): the batch call
 *      SG.digger.generate(model9, 'normal', SG.rng.create(seed), options); compared fields: seed, exact,
 *      achieved, score, clues, attempts, samples, warnings, hardest, counts, empties, target (0.1), digest, work
 *      (probe's projection).
 *   E  a record of docs/classic9-normal-hit-rate/evidence/sa-astra/measure.cjs (rows with `givens`): its route
 *      `direct` is the batch call above, its route `qualification` is SG.pipeline.run({ variantId: 'classic9',
 *      difficulty: 'normal', seed, trace: 'off' } + options, null, SG.budget.create({ ms: 120000 })); compared
 *      fields: seed, classification, exact, achieved, score, clues, attempts, samples (when the reference has it),
 *      warnings, target (exact), required, rating, termination, givens, solution, work.
 * Never compared: times (ms, elapsedMs, wallMs), record metadata (tool, argv, dates, machine, hashes, commit),
 * index, the checks of the reference (invariantFailures, validation) and the generator version.
 *
 * --options is merged into the options of the batch call (route digger) or into the configuration (route
 * pipeline), for example --options={"generatorVersion":3}. --check runs probe.cjs's invariant checks on every
 * puzzle of the batch call and counts a failure as a difference; it applies to an O reference only (the batch
 * 7000-7099): an E record is compared field by field, its puzzles are not checked again.
 *
 * Output: `IDENTITY EQUAL <n> rows (<shape> <route>), exact <e> of <n>`, exit 0; or `IDENTITY DIFFER <k> of <n>
 * rows` with the first 20 differences (`seed <s>: <field>: reference <a>, fresh <b>`), exit 1; a usage or input
 * error exits 2. The fresh record (rows in the reference's shape, CRLF, never overwritten) is written to --out in
 * both cases.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const probe = require('../probe.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const O_FIELDS = ['seed', 'exact', 'achieved', 'score', 'clues', 'attempts', 'samples', 'warnings', 'hardest',
  'counts', 'empties', 'target', 'digest', 'work'];
const E_FIELDS = ['seed', 'classification', 'exact', 'achieved', 'score', 'clues', 'attempts', 'samples', 'warnings',
  'target', 'required', 'rating', 'termination', 'givens', 'solution', 'work'];

function usage(message) {
  const err = new Error(message);
  err.usage = true;
  return err;
}

function parse(argv) {
  const opts = { reference: null, out: null, options: {}, check: false };
  argv.forEach((arg) => {
    let m;
    if ((m = /^--reference=(.+)$/.exec(arg))) opts.reference = m[1];
    else if ((m = /^--out=(.+)$/.exec(arg))) opts.out = m[1];
    else if ((m = /^--options=(.+)$/.exec(arg))) {
      let value;
      try { value = JSON.parse(m[1]); } catch (e) { throw usage('--options: not JSON'); }
      if (value === null || typeof value !== 'object' || Array.isArray(value)) throw usage('--options: not an object');
      opts.options = value;
    } else if (arg === '--check') opts.check = true;
    else throw usage('unknown argument ' + arg);
  });
  if (!opts.reference || !opts.out) throw usage('usage: identity.cjs --reference=<json> --out=<new json>');
  return opts;
}

function countsOf(rating) {
  const out = {};
  Object.keys(rating.techniqueCounts || {}).forEach((id) => {
    if (rating.techniqueCounts[id] > 0) out[id] = rating.techniqueCounts[id];
  });
  return out;
}

function workOf(work) {
  return (work || []).map((w) => ({
    ratings: w.ratings,
    proposals: w.proposals,
    local: w.localSearches.map((l) => ({
      ratings: l.ratings, proposals: l.proposals, firstShallowAt: l.firstShallowAt,
      shallowRatings: l.shallowRatings, capHit: l.capHit
    }))
  }));
}

function shapeOf(ref) {
  if (!ref || !Array.isArray(ref.rows) || ref.rows.length === 0) throw usage('the reference has no rows');
  if (typeof ref.rows[0].digest === 'string') return 'O';
  if (Array.isArray(ref.rows[0].givens)) return 'E';
  throw usage('the reference is neither a probe.cjs nor a measure.cjs record');
}

function routeOf(ref, shape) {
  if (shape === 'O') {
    if (ref.level !== 'normal' || (ref.patches || []).some((p) => p.name !== 'netSwap')) {
      throw usage('an O reference must be a plain or netSwap classic9 normal record');
    }
    return 'digger';
  }
  if (ref.meta.route === 'qualification') return 'pipeline';
  if (ref.meta.route === 'direct') return 'digger';
  throw usage('E reference route ' + ref.meta.route + ' is not supported');
}

function oRow(SG, model9, spec, seed, p, check) {
  const row = {
    seed: seed, exact: p.exact, achieved: p.achieved, score: p.rating.score, clues: p.clues,
    attempts: p.attempts, samples: p.samples, warnings: p.warnings, hardest: p.rating.hardestTechnique,
    counts: countsOf(p.rating), empties: p.rating.empties,
    target: p.target === null ? null : Math.round(p.target * 10) / 10, digest: probe.digest(p.givens),
    work: workOf(p.work)
  };
  if (check) row.invariantFailures = probe.invariantFailures(SG, model9, 'normal', spec, p);
  return row;
}

function eRow(SG, spec, seed, puzzle, viaPipeline, options) {
  if (viaPipeline) {
    puzzle.achieved = puzzle.rating.level;
    puzzle.clues = puzzle.model.cellCount - puzzle.rating.empties;
  }
  const required = SG.difficulty.requiredOf(puzzle.rating, 'normal', puzzle.model);
  const classification = puzzle.exact ? 'exact' : !puzzle.rating.solved ? 'incomplete'
    : puzzle.rating.score < spec.min ? 'below-band' : puzzle.rating.score >= spec.max ? 'above-band'
      : required && !required.required ? 'shallow' : 'other';
  return JSON.parse(JSON.stringify({
    seed: seed, classification: classification, exact: puzzle.exact, achieved: puzzle.achieved,
    score: puzzle.rating.score, clues: puzzle.clues, attempts: puzzle.attempts, samples: puzzle.samples,
    warnings: puzzle.warnings, target: puzzle.target, required: required, rating: puzzle.rating,
    termination: puzzle.exact ? 'exact' : puzzle.attempts === (options.maxAttempts || 8) ? 'attempt-limit' : 'other',
    givens: Array.from(puzzle.givens), solution: Array.from(puzzle.solution), work: puzzle.work
  }));
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function show(v) {
  const text = v === undefined ? '(absent)' : JSON.stringify(v);
  return text.length > 80 ? text.slice(0, 77) + '...' : text;
}

function main(argv) {
  const opts = parse(argv);
  const refPath = path.resolve(REPO, opts.reference);
  const outPath = path.resolve(REPO, opts.out);
  if (fs.existsSync(outPath)) throw usage(opts.out + ': exists already');
  const ref = JSON.parse(fs.readFileSync(refPath, 'utf8'));
  const shape = shapeOf(ref);
  const route = routeOf(ref, shape);
  const fields = shape === 'O' ? O_FIELDS : E_FIELDS;
  if (opts.check && !(shape === 'O' && route === 'digger')) {
    throw usage('--check applies to an O reference on the digger route only (an E row carries no invariant checks)');
  }
  const engine = probe.loadEngine([]);
  const SG = engine.SG;
  const model9 = SG.variants.get('classic9').build({}, null);
  const spec = SG.difficulty.spec('normal', model9);
  const rows = [];
  const differences = [];
  let differing = 0;
  const started = Date.now();
  ref.rows.forEach((refRow) => {
    const seed = refRow.seed;
    let row;
    if (route === 'digger') {
      const p = SG.digger.generate(model9, 'normal', SG.rng.create(seed), Object.assign({}, opts.options));
      row = shape === 'O' ? oRow(SG, model9, spec, seed, p, opts.check) : eRow(SG, spec, seed, p, false, opts.options);
    } else {
      const config = Object.assign({ variantId: 'classic9', difficulty: 'normal', seed: seed, trace: 'off' },
        opts.options);
      const puzzle = SG.pipeline.run(config, null, SG.budget.create({ ms: 120000 }));
      row = eRow(SG, spec, seed, puzzle, true, opts.options);
    }
    rows.push(row);
    const here = [];
    fields.forEach((f) => {
      if (shape === 'E' && f === 'samples' && !Object.prototype.hasOwnProperty.call(refRow, 'samples')) return;
      if (!same(refRow[f], row[f])) here.push({ seed: seed, field: f, reference: refRow[f], fresh: row[f] });
    });
    if (opts.check && row.invariantFailures.length > 0) {
      here.push({ seed: seed, field: 'invariants', reference: [], fresh: row.invariantFailures });
    }
    if (here.length > 0) differing++;
    here.forEach((d) => differences.push(d));
  });
  const record = {
    schema: 1,
    tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/identity.cjs',
    argv: argv.slice(),
    reference: { file: path.relative(REPO, refPath).split(path.sep).join('/'), shape: shape, route: route,
      sha256: crypto.createHash('sha256').update(fs.readFileSync(refPath)).digest('hex') },
    sourceHash: engine.sourceHash,
    generatorVersion: SG.pipeline.GENERATOR_VERSION,
    options: opts.options,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    rows: rows,
    summary: { rows: rows.length, differing: differing, exact: rows.filter((r) => r.exact === true).length }
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(record, null, 1).replace(/\n/g, '\r\n') + '\r\n', { flag: 'wx' });
  if (differing === 0) {
    console.log('IDENTITY EQUAL ' + rows.length + ' rows (' + shape + ' ' + route + '), exact ' +
      record.summary.exact + ' of ' + rows.length);
    return 0;
  }
  console.log('IDENTITY DIFFER ' + differing + ' of ' + rows.length + ' rows');
  differences.slice(0, 20).forEach((d) => {
    console.log('  seed ' + d.seed + ': ' + d.field + ': reference ' + show(d.reference) + ', fresh ' + show(d.fresh));
  });
  if (differences.length > 20) console.log('  ... and ' + (differences.length - 20) + ' more');
  return 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(err.usage ? err.message : String(err && err.stack || err));
    process.exitCode = 2;
  }
}
