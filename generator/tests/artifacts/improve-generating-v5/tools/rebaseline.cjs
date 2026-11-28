'use strict';

/*
 * Rebaseline of the improve-generating harness (plan 4.6, T18a): turns the E1 records of the activation into the
 * version-2 baseline. File-only: it generates nothing and never takes the lock.
 *
 *   node rebaseline.cjs --in=<dir of e1-<k>.json> --out=<dir> --population=<corpus.json>
 *
 * Every *.json of --in is read and validated with validateRecordFile. Each must be an E1 record of the full
 * instrument made against the population digest of --population; every population key must occur exactly once
 * over all files, with outcome ok, options {} and effective.generatorVersion 2. For each e1-<k>.json it writes
 * e0-<k>.json with the same requests, instrument, recorder, identity and population, comparisonMode e0 and
 * rebasedFrom { mode: 'e1', file, sha256 } (the SHA-256 of the input bytes); each output is validated before any
 * is written. Prints "REBASED <n> keys" and exits 0, else the first problem and exits 1.
 */

const fs = require('fs');
const path = require('path');
const compare = require('../lib/compare.cjs');
const instrumentation = require('../lib/instrument.cjs');

const USAGE = 'usage: node rebaseline.cjs --in=<dir> --out=<dir> --population=<corpus.json>';
const INPUT_NAME = /^e1-([^\\/]+)\.json$/;

function parseArgs(argv) {
  const known = ['in', 'out', 'population'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  for (const name of known) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  return opts;
}

function readInputs(dir) {
  const full = path.resolve(dir);
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new Error('not a directory: ' + dir);
  const names = fs.readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.json$/i.test(e.name))
    .map((e) => e.name)
    .sort();
  if (names.length === 0) throw new Error('no record file (*.json) in ' + dir);
  return names.map((name) => ({ name, bytes: fs.readFileSync(path.join(full, name)) }));
}

function checkInput(input, populationSha) {
  const where = input.name;
  if (!INPUT_NAME.test(where)) throw new Error(where + ': the name is not e1-<k>.json');
  let json;
  try {
    json = JSON.parse(input.bytes.toString('utf8'));
  } catch (err) {
    throw new Error(where + ': not JSON: ' + err.message);
  }
  try {
    instrumentation.validateRecordFile(json);
  } catch (err) {
    throw new Error(where + ': ' + err.message);
  }
  if (json.comparisonMode !== 'e1') throw new Error(where + ': comparisonMode is ' + json.comparisonMode + ', not e1');
  if (json.instrument !== 'full') throw new Error(where + ': instrument is ' + json.instrument + ', not full');
  if (json.rebasedFrom !== undefined) throw new Error(where + ': an e1 record has no rebasedFrom');
  if (json.population.sha256 !== populationSha) {
    throw new Error(where + ': population.sha256 differs from the digest of the population file');
  }
  json.requests.forEach((request, i) => {
    const at = where + ': requests[' + i + ']';
    if (request.outcome !== 'ok') throw new Error(at + '.outcome is ' + request.outcome + ', not ok');
    if (Object.keys(request.key.options).length !== 0) throw new Error(at + '.key.options is not {}');
    if (request.effective.generatorVersion !== 2) {
      throw new Error(at + '.effective.generatorVersion is ' + request.effective.generatorVersion + ', not 2');
    }
  });
  return json;
}

function checkPopulation(records, population) {
  const seen = new Map();
  for (const { name, json } of records) {
    for (const request of json.requests) {
      const key = compare.keyOf(request);
      if (seen.has(key)) throw new Error('duplicate key ' + key + ' (' + seen.get(key) + ' and ' + name + ')');
      seen.set(key, name);
    }
  }
  const expected = population.keys.map((k) => k + '|{}');
  for (const key of expected) {
    if (!seen.has(key)) throw new Error('missing key ' + key);
  }
  for (const key of seen.keys()) {
    if (expected.indexOf(key) === -1) throw new Error('extra key ' + key + ' (not a request of the population)');
  }
  return expected.length;
}

function rebased(name, bytes, json) {
  const file = {
    schema: json.schema,
    comparisonMode: 'e0',
    instrument: json.instrument,
    recorder: json.recorder,
    identity: json.identity,
    population: json.population,
    requests: json.requests,
    rebasedFrom: { mode: 'e1', file: name, sha256: compare.sha256(bytes) }
  };
  instrumentation.validateRecordFile(file);
  return file;
}

function main(argv) {
  const opts = parseArgs(argv);
  const population = compare.parsePopulation(fs.readFileSync(path.resolve(opts.population), 'utf8'));
  const records = readInputs(opts.in).map((input) => ({
    name: input.name, bytes: input.bytes, json: checkInput(input, population.sha256)
  }));
  const count = checkPopulation(records, population);
  const outputs = records.map((r) => ({
    name: 'e0-' + INPUT_NAME.exec(r.name)[1] + '.json', file: rebased(r.name, r.bytes, r.json)
  }));

  const out = path.resolve(opts.out);
  if (fs.existsSync(out) && fs.readdirSync(out).some((n) => /\.json$/i.test(n))) {
    throw new Error('the output directory already holds record files: ' + opts.out);
  }
  fs.mkdirSync(out, { recursive: true });
  for (const o of outputs) {
    const text = JSON.stringify(o.file, null, 2).replace(/\n/g, '\r\n') + '\r\n';
    fs.writeFileSync(path.join(out, o.name), Buffer.from(text, 'utf8'));
  }
  process.stdout.write('REBASED ' + count + ' keys\n');
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('rebaseline failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, main };
