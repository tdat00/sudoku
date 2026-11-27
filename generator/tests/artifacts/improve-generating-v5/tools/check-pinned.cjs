'use strict';

/*
 * Pinned check of the improve-generating harness (plan 4.2): every ok record of a directory whose request is one
 * of the 26 regression combinations (check-list 4.7) at a seed of generator/tests/fixtures/regression.js must
 * carry the hash that the fixture records. File-only.
 *
 *   node check-pinned.cjs --in=<dir>
 *
 * Prints `PINNED MATCH <m> of <m>` and exits 0 when every pair matches (m at least 26); otherwise every problem
 * and exit 1.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const instrumentation = require('../lib/instrument.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const FIXTURE = path.join(REPO, 'generator', 'tests', 'fixtures', 'regression.js');
const MINIMUM = 26;

const COMBOS = ['classic4/veryEasy', 'classic6/veryEasy', 'classic6/hard', 'classic9/veryEasy', 'classic9/easy',
  'classic9/normal', 'classic9/hard', 'classic9/expert', 'classic9/master', 'classic9/nightmare', 'mega12/normal',
  'mega16/easy', 'diagonalX/easy', 'diagonalX/nightmare', 'hyper/hard', 'jigsaw9/normal', 'jigsaw9/master',
  'killer/easy', 'killer/hard', 'greaterThan/normal', 'greaterThan/hard', 'samurai/easy', 'sohei/veryEasy',
  'butterfly/normal', 'flower/normal', 'wordoku/normal'];

function loadFixture() {
  const code = fs.readFileSync(FIXTURE, 'utf8').replace(/^\uFEFF/, '');
  const context = vm.createContext({});
  vm.runInContext(code, context, { filename: 'generator/tests/fixtures/regression.js' });
  const fixture = context.SG && context.SG.fixtures && context.SG.fixtures.regression;
  if (!fixture || !Array.isArray(fixture.seeds) || fixture.hashes === null || typeof fixture.hashes !== 'object') {
    throw new Error('SG.fixtures.regression = { version, seeds, hashes } not found');
  }
  return { version: fixture.version, seeds: Array.from(fixture.seeds), hashes: fixture.hashes };
}

// `requests`: request records. Returns { matched, checked, problems }.
function checkRequests(requests, fixture) {
  const problems = [];
  let checked = 0;
  let matched = 0;
  for (const combo of COMBOS) {
    if (!Array.isArray(fixture.hashes[combo]) || fixture.hashes[combo].length !== fixture.seeds.length) {
      problems.push('the fixture has no ' + fixture.seeds.length + ' hashes for ' + combo);
    }
  }
  for (const request of requests) {
    const k = request.key;
    const combo = k.variant + '/' + k.level;
    const at = fixture.seeds.indexOf(k.seed);
    if (COMBOS.indexOf(combo) === -1 || at === -1) continue;
    checked++;
    const name = combo + ':' + k.seed;
    if (request.outcome !== 'ok') {
      problems.push('PINNED MISMATCH ' + name + ': the request ended in ' + request.error.code);
      continue;
    }
    const wanted = Array.isArray(fixture.hashes[combo]) ? fixture.hashes[combo][at] : undefined;
    if (request.result.regressionHash === wanted) matched++;
    else problems.push('PINNED MISMATCH ' + name + ': record ' + request.result.regressionHash + ', fixture ' + wanted);
  }
  if (checked < MINIMUM) problems.push('PINNED INCOMPLETE: ' + checked + ' pinned pairs, at least ' + MINIMUM + ' needed');
  return { matched, checked, problems };
}

function readRequests(dir) {
  const full = path.resolve(dir);
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new Error('not a directory: ' + dir);
  const requests = [];
  const names = fs.readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.json$/i.test(e.name)).map((e) => e.name).sort();
  if (names.length === 0) throw new Error('no record file (*.json) in ' + dir);
  for (const name of names) {
    let json;
    try {
      json = JSON.parse(fs.readFileSync(path.join(full, name), 'utf8'));
    } catch (err) {
      throw new Error(name + ': not JSON: ' + err.message);
    }
    if (json === null || json.schema !== instrumentation.SCHEMA) {
      throw new Error(name + ': schema is not ' + instrumentation.SCHEMA);
    }
    try {
      instrumentation.validateRecordFile(json);
    } catch (err) {
      throw new Error(name + ': ' + err.message);
    }
    for (const request of json.requests) requests.push(request);
  }
  return requests;
}

function main(argv) {
  const arg = argv.length === 1 ? /^--in=(.+)$/.exec(argv[0]) : null;
  if (arg === null) throw new Error('usage: node check-pinned.cjs --in=<dir>');
  const result = checkRequests(readRequests(arg[1]), loadFixture());
  if (result.problems.length > 0) {
    process.stdout.write(result.problems.join('\n') + '\n');
    process.stdout.write('PINNED FAIL ' + result.problems.length + ' problems (' + result.matched + ' of ' +
      result.checked + ' pairs match)\n');
    return 1;
  }
  process.stdout.write('PINNED MATCH ' + result.matched + ' of ' + result.checked + '\n');
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('check-pinned failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = { checkRequests, loadFixture, COMBOS, MINIMUM };
