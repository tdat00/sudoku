'use strict';

/*
 * B1 soundness check of the improve-generating harness (plan 4.6 "B1", T-9). File-only: it reads the record
 * files that `record.cjs --soundness` wrote (every *.json of one directory) and the population of the
 * correctness corpus; it generates nothing and never takes the lock.
 *
 *   node soundness.cjs --in=<dir> --population=<corpus.json>
 *
 * Prints `B1 SOUNDNESS PASS keys=<k> stops=<n> inBand=0 unfinished=0` and exits 0 only when every key of the
 * population has exactly one `ok` record with `diagnostics.soundness`, at least one B1 stop was met, no
 * verification solve found an in-band completion and none was left unfinished. Anything else prints
 * `B1 SOUNDNESS FAIL keys=<k> of <c> stops=<n> inBand=<m> unfinished=<u>` (then one line per problem) and exits
 * 1: incomplete evidence (a missing key, an error row, an unfinished solve, a shard that the lock stopped) is
 * never a pass. Exit 2: the command itself failed (bad arguments, an unreadable population or record file).
 */

const fs = require('fs');
const path = require('path');
const comparison = require('../lib/compare.cjs');
const instrumentation = require('../lib/instrument.cjs');

const USAGE = 'usage: node soundness.cjs --in=<dir> --population=<corpus.json>';

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = /^--(in|population)=(.+)$/.exec(arg);
    if (m === null) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  for (const name of ['in', 'population']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  return opts;
}

function readDirectory(dir) {
  const full = path.resolve(dir);
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new Error('not a directory: ' + dir);
  return fs.readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.json$/i.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((name) => ({ name, text: fs.readFileSync(path.join(full, name), 'utf8') }));
}

// `files`: [{ name, text }] (the record files), `corpusText`: the population file's text. Returns { exitCode,
// lines, keys, of, stops, inBand, unfinished }. Throws for a file that is not a valid record file.
function check(files, corpusText) {
  const population = comparison.parsePopulation(corpusText);
  const problems = [];
  const records = new Map();
  for (const file of files) {
    let json;
    try {
      json = JSON.parse(file.text);
    } catch (err) {
      throw new Error(file.name + ': not JSON: ' + err.message);
    }
    try {
      instrumentation.validateRecordFile(json);
    } catch (err) {
      throw new Error(file.name + ': ' + err.message);
    }
    if (json.population.sha256 !== population.sha256) {
      problems.push(file.name + ': population.sha256 differs from the digest of the population file');
      continue;
    }
    if (json.recorder.soundness !== true) {
      problems.push(file.name + ': recorder.soundness is not true');
      continue;
    }
    for (const request of json.requests) {
      const k = request.key;
      const key = k.variant + '/' + k.level + ':' + k.seed;
      if (!records.has(key)) records.set(key, []);
      records.get(key).push({ file: file.name, request });
    }
  }

  let keys = 0;
  let stops = 0;
  let inBand = 0;
  let unfinished = 0;
  for (const key of population.keys) {
    const found = records.get(key) || [];
    if (found.length === 0) {
      problems.push(key + ': no record');
      continue;
    }
    if (found.length > 1) {
      problems.push(key + ': ' + found.length + ' records (' + found.map((f) => f.file).join(', ') + ')');
      continue;
    }
    const request = found[0].request;
    if (request.outcome !== 'ok') {
      problems.push(key + ': outcome ' + request.outcome + ' (' + request.error.code + ')');
      continue;
    }
    const soundness = request.diagnostics.soundness;
    if (soundness === undefined) {
      problems.push(key + ': no diagnostics.soundness');
      continue;
    }
    keys++;
    stops += soundness.stops;
    inBand += soundness.inBand;
    unfinished += soundness.unfinished;
    if (soundness.inBand > 0) {
      problems.push(key + ': ' + soundness.inBand + ' B1 stop(s) hid an in-band completion');
    }
    if (soundness.unfinished > 0) {
      problems.push(key + ': ' + soundness.unfinished + ' verification solve(s) unfinished');
    }
  }
  for (const key of Array.from(records.keys()).sort()) {
    if (population.keys.indexOf(key) === -1) problems.push(key + ': not a request of the population');
  }
  if (stops === 0) problems.push('no B1 stop was met: nothing is verified');

  const of = population.keys.length;
  const ok = problems.length === 0 && keys === of;
  const head = ok
    ? 'B1 SOUNDNESS PASS keys=' + keys + ' stops=' + stops + ' inBand=0 unfinished=0'
    : 'B1 SOUNDNESS FAIL keys=' + keys + ' of ' + of + ' stops=' + stops + ' inBand=' + inBand +
      ' unfinished=' + unfinished;
  return { exitCode: ok ? 0 : 1, lines: [head].concat(ok ? [] : problems), keys, of, stops, inBand, unfinished };
}

function main(argv) {
  const opts = parseArgs(argv);
  const result = check(readDirectory(opts.in), fs.readFileSync(path.resolve(opts.population), 'utf8'));
  process.stdout.write(result.lines.join('\n') + '\n');
  return result.exitCode;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('soundness failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  }
}

module.exports = { check, parseArgs, main };
