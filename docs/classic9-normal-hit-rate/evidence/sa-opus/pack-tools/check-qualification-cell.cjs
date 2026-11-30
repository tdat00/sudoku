#!/usr/bin/env node
'use strict';

/*
 * The correctness gate of one qualification cell of task T04 (task pack classic9-normal-hit-rate; review 1, finding
 * B4). Written by SA-Opus (pack author). File-only: it reads the manifest, the shard the cell's invocation wrote and the
 * record of improve-generating-v5 T22b, loads the pure helpers of generator/tests/fixtures/qualification-records.js in
 * a context of their own (as tests/qualify.js does) and writes only its --out file; it generates, rates and times
 * nothing, and it changes no protocol: seeds, jobs, budgets, early stop and verdicts stay those of tests/qualify.js.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-qualification-cell.cjs --manifest=<M>
 *        --index=<1-based n> --out=<new .json> [--family=Q-T04] [--reference=<T22b qualification.json>]
 *
 * Integrity (blocking): the shard exists, parses and is a JSON object (review 1, second pass, B7: `null`, `false`,
 * `0` or `""` is not a shard); its protocol, seed base, acceptance, guard, jobs (4, as in the
 * argv), probe (0), early stop (on) and rating version (3) are the protocol's; it holds exactly the cell of the
 * invocation (its --variant and --level); and `qualificationRecords.checkCell` finds no problem with the board size,
 * the budget and the default attempts of that cell in the reference record (the requests, the rounds, the early-stop
 * proof and the summary recomputed from them).
 * Correctness (blocking): every request that returned a puzzle (no `error`) has valid true (givens in the solution,
 * a valid solution, exactly one solution) and solved true (a complete proof); every exact one has the requested level
 * and no approximate warning. This holds in every cell, hidden or offered, whatever its verdict.
 * Errors: `budget.exceeded` and `fullGrid.workLimit` are bounded misses of the unchanged protocol (counted, not
 * blocking); any other error code is blocking and needs a ruling.
 *
 * Prints one line `QUALIFICATION <variant>/<level>: …` and exits 0 (no blocking problem; bounded misses stay
 * misses), 1 (a blocking problem) or 2 (usage: a wrong argument or index, an existing --out).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const RECORDS = path.join(REPO, 'generator', 'tests', 'fixtures', 'qualification-records.js');
const BOUNDED = ['budget.exceeded', 'fullGrid.workLimit'];
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');

function usage(message) {
  const err = new Error(message);
  err.usage = true;
  return err;
}

function parse(argv) {
  const opts = { manifest: null, index: null, out: null, family: 'Q-T04',
    reference: 'generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json' };
  argv.forEach((arg) => {
    let m;
    if ((m = /^--manifest=(.+)$/.exec(arg))) opts.manifest = m[1];
    else if ((m = /^--index=(\d+)$/.exec(arg))) opts.index = Number(m[1]);
    else if ((m = /^--out=(.+)$/.exec(arg))) opts.out = m[1];
    else if ((m = /^--family=(.+)$/.exec(arg))) opts.family = m[1];
    else if ((m = /^--reference=(.+)$/.exec(arg))) opts.reference = m[1];
    else throw usage('unknown argument ' + arg);
  });
  if (!opts.manifest || !opts.index || !opts.out) {
    throw usage('usage: check-qualification-cell.cjs --manifest=<M> --index=<n> --out=<new .json>');
  }
  return opts;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function readObject(file, label, problems) {
  try {
    const value = readJson(file);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      problems.push(label + ' must be a JSON object');
      return null;
    }
    return value;
  } catch (err) {
    problems.push(label + ' does not parse: ' + err.message);
    return null;
  }
}

function recordsLib() {
  const sandbox = vm.createContext({});
  vm.runInContext(fs.readFileSync(RECORDS, 'utf8').replace(/^\uFEFF/, ''), sandbox, { filename: RECORDS });
  return vm.runInContext('SG.fixtures.qualificationRecords', sandbox);
}

function argOf(argv, name) {
  const a = (argv || []).filter((x) => x.indexOf('--' + name + '=') === 0)[0];
  return a === undefined ? null : a.slice(name.length + 3);
}

function check(opts) {
  const manifest = readJson(path.resolve(REPO, opts.manifest));
  const family = (manifest.families || []).filter((f) => f.id === opts.family)[0];
  if (!family) throw usage('no family ' + opts.family + ' in ' + opts.manifest);
  const inv = family.invocations[opts.index - 1];
  if (!inv) throw usage('no invocation ' + opts.index + ' in ' + opts.family);
  const variant = argOf(inv.argv, 'variant');
  const level = argOf(inv.argv, 'level');
  const jobs = Number(argOf(inv.argv, 'jobs'));
  const json = argOf(inv.argv, 'json');
  if (!variant || !level || !json || !Number.isInteger(jobs)) {
    throw usage(inv.label + ' is not a qualification cell (--variant, --level, --jobs and --json)');
  }
  const cwd = family.cwd === '.' ? REPO : path.join(REPO, family.cwd);
  const shardPath = path.resolve(cwd, json);
  const reference = readJson(path.resolve(REPO, opts.reference));
  const refCell = (reference.cells || []).filter((c) => c.variant === variant && c.level === level)[0];
  if (!refCell) throw usage('the reference has no cell ' + variant + '/' + level);
  const lib = recordsLib();
  const P = lib.PROTOCOL;
  const integrity = [];
  const contract = [];
  const errors = {};
  const unexpected = [];
  let summary = null;
  let sources = null;
  let shard = null;
  if (!fs.existsSync(shardPath)) integrity.push('no shard ' + rel(shardPath));
  else shard = readObject(shardPath, 'the shard', integrity);
  if (shard) {
    const same = (name, got, want) => {
      if (got !== want) integrity.push(name + ' is ' + JSON.stringify(got) + ', not ' + JSON.stringify(want));
    };
    same('protocol', shard.protocol, P.document);
    same('seedBase', shard.seedBase, P.seedBase);
    same('acceptance', shard.acceptance, P.acceptance);
    same('guardMs', shard.guardMs, P.guardMs);
    same('machine.jobs', shard.machine && shard.machine.jobs, jobs);
    same('jobs of the protocol', jobs, P.jobs);
    same('probe', shard.probe, 0);
    same('earlyStop', shard.earlyStop, true);
    same('ratingVersion', shard.ratingVersion, 3);
    sources = shard.engine ? shard.engine.sources : null;
    const cells = Array.isArray(shard.cells) ? shard.cells : [];
    if (cells.length !== 1 || cells[0].variant !== variant || cells[0].level !== level) {
      integrity.push('the shard holds ' + JSON.stringify(cells.map((c) => c.variant + '/' + c.level)) + ', not ' +
        variant + '/' + level);
    } else {
      const cell = cells[0];
      lib.checkCell(cell, { cellCount: refCell.cellCount, attempts: refCell.attempts, jobs: jobs, earlyStop: true })
        .forEach((p) => integrity.push('checkCell: ' + p));
      summary = cell.summary;
      (cell.requests || []).forEach((r) => {
        const where = 'request #' + r.index + ' (seed ' + r.seed + ')';
        if (r.error !== undefined) {
          errors[r.error] = (errors[r.error] || 0) + 1;
          if (BOUNDED.indexOf(r.error) === -1) unexpected.push(where + ': error ' + r.error);
          return;
        }
        if (r.valid !== true) contract.push(where + ': valid is ' + JSON.stringify(r.valid));
        if (r.solved !== true) contract.push(where + ': solved is ' + JSON.stringify(r.solved));
        if (r.exact === true && (r.achieved !== level || r.approximate !== false)) {
          contract.push(where + ': exact with achieved ' + JSON.stringify(r.achieved) + ' and approximate ' +
            JSON.stringify(r.approximate));
        }
      });
    }
  }
  const blocking = integrity.length > 0 || contract.length > 0 || unexpected.length > 0;
  return {
    schema: 'c9n-qualification-check-1',
    tool: 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-qualification-cell.cjs',
    family: opts.family, index: opts.index, label: inv.label, cell: variant + '/' + level,
    shard: rel(shardPath), reference: opts.reference, sources: sources,
    summary: summary, errors: errors, integrity: integrity, contract: contract, unexpectedErrors: unexpected,
    status: blocking ? 'blocking' : 'ok', exit: blocking ? 1 : 0
  };
}

function main(argv) {
  const opts = parse(argv);
  const outPath = path.resolve(REPO, opts.out);
  if (fs.existsSync(outPath)) throw usage(opts.out + ': exists already');
  const out = check(opts);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1).replace(/\n/g, '\r\n') + '\r\n', { flag: 'wx' });
  const s = out.summary;
  const head = s ? s.verdict + ', ' + s.hits + '/' + s.n + (s.stopped ? ', stopped ' + s.stopped : '') : 'no summary';
  const errs = Object.keys(out.errors).sort().map((k) => k + ' ' + out.errors[k]).join(', ');
  if (out.exit === 0) {
    console.log('QUALIFICATION ' + out.cell + ': ok (' + head + (errs ? '; bounded misses: ' + errs : '') + ')');
  } else {
    const first = out.integrity[0] || out.contract[0] || out.unexpectedErrors[0];
    console.log('QUALIFICATION ' + out.cell + ': BLOCKING (' + out.integrity.length + ' integrity, ' +
      out.contract.length + ' correctness, ' + out.unexpectedErrors.length + ' unexpected error(s); ' + first + ')');
  }
  return out.exit;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(err.usage ? err.message : String(err && err.stack || err));
    process.exitCode = 2;
  }
}

module.exports = { check: check };
