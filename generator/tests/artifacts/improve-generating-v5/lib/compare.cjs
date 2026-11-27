'use strict';

/*
 * Comparator of the improve-generating harness (plan 4.2, TD-8): compares two sets of record files (schema
 * ig5-record-2) against the population of the correctness corpus, in mode e0, e1 or noop, and plans diagnostic
 * windows. Pure and file-free: callers pass the texts. A claim of "nothing changed" is only made when every
 * expected request is recorded once and successfully in both arms and every compared field is equal.
 *
 * Also here: the difference descriptor (ig5-difference-1), the window file (ig5-window-1), `windowPlan`,
 * `windowSource` and `attachWindowCapture`, the per-call capture of the window mode of record.cjs.
 */

const crypto = require('crypto');
const instrumentation = require('./instrument.cjs');

const RECORD_SCHEMA = instrumentation.SCHEMA;
const CORPUS_SCHEMA = 'ig5-corpus-1';
const DIFFERENCE_SCHEMA = 'ig5-difference-1';
const WINDOW_SCHEMA = 'ig5-window-1';
const CHUNK_CALLS = 64;
const MODES = ['e0', 'e1', 'noop'];
const HEX64 = /^[0-9a-f]{64}$/;
const BLOB = /^[0-9a-f]{40,64}$/;
const SHOWN_LENGTH = 200;

const NOOP_FIELDS = ['puzzleSha', 'regressionHash', 'exact', 'attempts', 'rating', 'work', 'warnings', 'target',
  'digLog', 'checks'];
const E1_FIELDS = ['puzzleSha', 'regressionHash', 'exact', 'attempts', 'rating', 'target', 'warnings'];

function sha256(textOrBuffer) {
  return crypto.createHash('sha256').update(textOrBuffer).digest('hex');
}

// The text that a manifest digest is taken of: no BOM, LF line ends.
function normalizeText(text) {
  return String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function show(value) {
  const text = value === undefined ? 'undefined' : JSON.stringify(value);
  return text.length > SHOWN_LENGTH ? text.slice(0, SHOWN_LENGTH) : text;
}

// ---- corpus (the population) ----

function parsePopulation(corpusText) {
  let corpus;
  try {
    corpus = JSON.parse(normalizeText(corpusText));
  } catch (err) {
    throw new Error('population: not JSON: ' + err.message);
  }
  if (!isObject(corpus) || corpus.schema !== CORPUS_SCHEMA || !Array.isArray(corpus.requests)) {
    throw new Error('population: not a ' + CORPUS_SCHEMA + ' file');
  }
  const keys = [];
  for (const request of corpus.requests) {
    if (!isObject(request) || typeof request.key !== 'string' || request.key === '') {
      throw new Error('population: a request has no key');
    }
    if (keys.indexOf(request.key) !== -1) throw new Error('population: duplicate key ' + request.key);
    keys.push(request.key);
  }
  if (keys.length === 0) throw new Error('population: no requests');
  if (corpus.count !== undefined && corpus.count !== keys.length) {
    throw new Error('population: count ' + corpus.count + ' differs from ' + keys.length + ' requests');
  }
  return { keys, sha256: sha256(normalizeText(corpusText)) };
}

// ---- keys, deep comparison ----

function optionsWithoutVersion(options) {
  const out = {};
  for (const name of Object.keys(options).sort()) {
    if (name !== 'generatorVersion') out[name] = options[name];
  }
  return out;
}

// The comparison key of a request record: variant/level:seed| + the options without generatorVersion.
function keyOf(request) {
  const k = request.key;
  return k.variant + '/' + k.level + ':' + k.seed + '|' + instrumentation.canonicalJson(optionsWithoutVersion(k.options));
}

// First path at which two plain JSON values differ, or null.
function firstDiff(a, b, path) {
  if (a === b) return null;
  if (Array.isArray(a) && Array.isArray(b)) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const d = firstDiff(a[i], b[i], path + '[' + i + ']');
      if (d !== null) return d;
    }
    return a.length === b.length ? null : { path: path + '.length', a: a.length, b: b.length };
  }
  if (isObject(a) && isObject(b)) {
    const names = Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).sort();
    for (const name of names) {
      const d = firstDiff(a[name], b[name], path + '.' + name);
      if (d !== null) return d;
    }
    return null;
  }
  return { path, a, b };
}

// { finder, chunk } of the first chunk digest that differs or exists in one result only, finders in ascending
// code-point order; null when the chunks are equal.
function firstChunkDifference(resultA, resultB) {
  const ca = isObject(resultA.chunks) ? resultA.chunks : {};
  const cb = isObject(resultB.chunks) ? resultB.chunks : {};
  const ids = Array.from(new Set(Object.keys(ca).concat(Object.keys(cb)))).sort();
  for (const id of ids) {
    const x = ca[id] || [];
    const y = cb[id] || [];
    const n = Math.max(x.length, y.length);
    for (let i = 0; i < n; i++) {
      if (x[i] !== y[i]) return { finder: id, chunk: i };
    }
  }
  return null;
}

// ---- one request against its counterpart ----

function describeOutcome(request) {
  return request.outcome === 'error' ? 'error ' + request.error.code + ': ' + request.error.message : 'ok';
}

// The digging logs of e1 may differ only by a refusal reason techniques (A) to tooHard (B); returns the first
// difference or null, and counts those changes.
function compareDigLogE1(a, b, counted) {
  if (!Array.isArray(a) || !Array.isArray(b)) return firstDiff(a, b, 'result.digLog');
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i];
    const y = b[i];
    const at = 'result.digLog[' + i + ']';
    if (isObject(x) && isObject(y) && x.op === 'reject' && y.op === 'reject' &&
        x.reason === 'techniques' && y.reason === 'tooHard') {
      const d = firstDiff(Object.assign({}, x, { reason: null }), Object.assign({}, y, { reason: null }), at);
      if (d !== null) return d;
      counted.n++;
      continue;
    }
    const d = firstDiff(x, y, at);
    if (d !== null) return d;
  }
  return a.length === b.length ? null : { path: 'result.digLog.length', a: a.length, b: b.length };
}

// { diff: null | { path, a, b, note? }, refusals } for two records of the same key.
function compareRequests(mode, ra, rb, versions) {
  const out = { diff: null, refusals: 0 };
  const stop = (path, a, b, note) => {
    out.diff = note === undefined ? { path, a, b } : { path, a, b, note };
    return out;
  };

  if (mode === 'e1') {
    const va = ra.effective.generatorVersion;
    const vb = rb.effective.generatorVersion;
    if (va !== versions.a || vb !== versions.b) {
      return stop('effective.generatorVersion', va, vb, 'expected ' + versions.a + ' in A and ' + versions.b + ' in B');
    }
    const od = firstDiff(optionsWithoutVersion(ra.key.options), optionsWithoutVersion(rb.key.options), 'key.options');
    if (od !== null) return stop(od.path, od.a, od.b);
    if (ra.outcome === 'error' || rb.outcome === 'error') {
      return stop('outcome', describeOutcome(ra), describeOutcome(rb), 'an error row fails e1');
    }
  } else {
    const od = firstDiff(ra.key.options, rb.key.options, 'key.options');
    if (od !== null) return stop(od.path, od.a, od.b);
    if (ra.effective.generatorVersion !== rb.effective.generatorVersion) {
      return stop('effective.generatorVersion', ra.effective.generatorVersion, rb.effective.generatorVersion);
    }
    if (ra.outcome === 'error' && rb.outcome === 'error') {
      if (ra.error.code !== rb.error.code) return stop('error.code', ra.error.code, rb.error.code);
      if (ra.error.message !== rb.error.message) return stop('error.message', ra.error.message, rb.error.message);
      return out;
    }
    if (ra.outcome !== rb.outcome) {
      return stop('outcome', describeOutcome(ra), describeOutcome(rb), 'an error row is a difference');
    }
  }

  const x = ra.result;
  const y = rb.result;
  let d = null;
  if (mode === 'e0') {
    d = firstDiff(x, y, 'result');
  } else if (mode === 'noop') {
    for (const field of NOOP_FIELDS) {
      d = firstDiff(x[field], y[field], 'result.' + field);
      if (d !== null) break;
    }
  } else {
    for (const field of E1_FIELDS) {
      d = firstDiff(x[field], y[field], 'result.' + field);
      if (d !== null) break;
    }
    if (d === null) {
      const counted = { n: 0 };
      d = compareDigLogE1(x.digLog, y.digLog, counted);
      out.refusals = counted.n;
    }
    if (d === null && y.checks > x.checks) {
      d = { path: 'result.checks', a: x.checks, b: y.checks, note: 'the checks of B may be at most those of A' };
    }
  }
  if (d !== null) return stop(d.path, d.a, d.b, d.note);
  return out;
}

// ---- arms ----

// Reads the record files of one arm: { problems, byKey } with byKey: comparison key -> [{ request, file }].
function readArm(label, mode, files, populationSha) {
  const problems = [];
  const byKey = new Map();
  const wanted = mode === 'noop' ? { mode: null, instrument: label === 'A' ? 'native' : 'full' }
    : { mode: mode === 'e1' && label === 'B' ? 'e1' : 'e0', instrument: 'full' };
  if (files.length === 0) problems.push(label + ': no record file (*.json)');
  for (const file of files) {
    const where = label + ' ' + file.name;
    let json;
    try {
      json = JSON.parse(file.text);
    } catch (err) {
      problems.push(where + ': not JSON: ' + err.message);
      continue;
    }
    if (!isObject(json) || json.schema !== RECORD_SCHEMA) {
      problems.push(where + ': schema is ' + show(isObject(json) ? json.schema : json) + ', not ' + RECORD_SCHEMA);
      continue;
    }
    try {
      instrumentation.validateRecordFile(json);
    } catch (err) {
      problems.push(where + ': ' + err.message);
      continue;
    }
    let sound = true;
    if (json.population.sha256 !== populationSha) {
      problems.push(where + ': population.sha256 differs from the digest of the population file');
      sound = false;
    }
    if (wanted.mode !== null && json.comparisonMode !== wanted.mode) {
      problems.push(where + ': comparisonMode is ' + json.comparisonMode + ', must be ' + wanted.mode);
      sound = false;
    }
    if (json.instrument !== wanted.instrument) {
      problems.push(where + ': instrument is ' + json.instrument + ', must be ' + wanted.instrument);
      sound = false;
    }
    if (!sound) continue;
    const entry = { name: file.name, sha256: sha256(Buffer.from(file.text, 'utf8')), json };
    for (const request of json.requests) {
      const key = keyOf(request);
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push({ request, file: entry });
    }
  }
  return { problems, byKey };
}

function renderDifference(descriptor) {
  return JSON.stringify(descriptor, null, 2).replace(/\n/g, '\r\n') + '\r\n';
}

// Compares two arms. `opts`: { mode, a: [{ name, text }], b: [{ name, text }], corpusText, populationManifest,
// versionA, versionB, difference }. Returns { exitCode, lines, summary, descriptor }: `lines` is the whole
// output, `descriptor` the validated ig5-difference-1 object when `difference` is true and the arms could be read.
function compare(opts) {
  const mode = opts.mode;
  if (MODES.indexOf(mode) === -1) throw new Error('mode must be e0, e1 or noop');
  if (opts.difference === true && mode === 'noop') throw new Error('--difference is not accepted with --mode=noop');
  const versions = { a: opts.versionA, b: opts.versionB };
  if (mode === 'e1' && !(Number.isInteger(versions.a) && Number.isInteger(versions.b))) {
    throw new Error('--version-a and --version-b are required with --mode=e1');
  }
  const label = mode.toUpperCase();
  const population = parsePopulation(opts.corpusText);
  const armA = readArm('A', mode, opts.a, population.sha256);
  const armB = readArm('B', mode, opts.b, population.sha256);
  const problems = armA.problems.concat(armB.problems);
  if (problems.length > 0) {
    const lines = problems.map((p) => label + ' INVALID: ' + p);
    return { exitCode: 1, lines, summary: lines[lines.length - 1], descriptor: null };
  }

  const expected = population.keys.map((k) => k + '|{}');
  const extras = Array.from(new Set(Array.from(armA.byKey.keys()).concat(Array.from(armB.byKey.keys()))))
    .filter((k) => expected.indexOf(k) === -1).sort();
  const lines = [];
  let failing = 0;
  let refusals = 0;
  let total = 0;
  let first = null;
  for (const key of expected.concat(extras)) {
    if (extras.indexOf(key) === -1) total++;
    const issues = [];
    const entries = { A: armA.byKey.get(key) || [], B: armB.byKey.get(key) || [] };
    for (const side of ['A', 'B']) {
      const n = entries[side].length;
      const wanted = expected.indexOf(key) !== -1;
      if (n === 0 && wanted) issues.push('missing in ' + side);
      else if (n > 1) issues.push('duplicate in ' + side + ' (' + n + ' records)');
      if (n > 0 && !wanted) issues.push('extra in ' + side + ' (not a request of the population)');
    }
    if (issues.length > 0) {
      failing++;
      lines.push('DIFF ' + key + ': ' + issues.join('; '));
      continue;
    }
    const ra = entries.A[0];
    const rb = entries.B[0];
    const verdict = compareRequests(mode, ra.request, rb.request, versions);
    refusals += verdict.refusals;
    if (verdict.diff === null) continue;
    failing++;
    const d = verdict.diff;
    lines.push('DIFF ' + key + ': ' + d.path + ': A=' + show(d.a) + ' B=' + show(d.b) +
      (d.note === undefined ? '' : ' (' + d.note + ')'));
    if (ra.request.outcome === 'ok' && rb.request.outcome === 'ok' && mode !== 'noop') {
      const chunk = firstChunkDifference(ra.request.result, rb.request.result);
      if (chunk !== null) {
        lines.push('  first differing chunk: ' + chunk.finder + ' chunk ' + chunk.chunk);
        if (first === null) first = { ra, rb, chunk };
      }
    }
  }

  let summary;
  if (failing === 0) {
    summary = mode === 'e1' ? 'E1 EQUAL ' + total + ' keys (' + refusals + ' refusal-reason changes)'
      : label + ' EQUAL ' + total + ' keys';
  } else {
    summary = label + ' DIFFER ' + failing + ' of ' + total + ' keys';
  }
  lines.push(summary);

  let descriptor = null;
  if (opts.difference === true) {
    descriptor = buildDifference(mode, failing === 0, first, population, opts.populationManifest);
    validateDifferenceFile(descriptor);
  }
  return { exitCode: failing === 0 ? 0 : 1, lines, summary, descriptor };
}

function armDescriptor(entry, finder, chunk) {
  const digests = entry.request.result.chunks[finder];
  return {
    file: entry.file.name,
    sha256: entry.file.sha256,
    instrument: entry.file.json.instrument,
    recorder: copy(entry.file.json.recorder),
    options: copy(entry.request.key.options),
    identity: copy(entry.file.json.identity),
    chunkDigest: Array.isArray(digests) && digests[chunk] !== undefined ? digests[chunk] : null
  };
}

function buildDifference(mode, equal, first, population, populationManifest) {
  const descriptor = {
    schema: DIFFERENCE_SCHEMA,
    mode,
    eligible: false,
    reason: equal ? 'equal' : 'no-chunk-difference',
    population: { manifest: populationManifest, sha256: population.sha256 },
    request: null,
    arms: null,
    finder: null,
    chunk: null,
    first: null,
    count: null
  };
  if (!equal && first !== null) {
    const k = first.ra.request.key;
    descriptor.eligible = true;
    descriptor.reason = null;
    descriptor.request = { variant: k.variant, level: k.level, seed: k.seed };
    descriptor.arms = {
      a: armDescriptor(first.ra, first.chunk.finder, first.chunk.chunk),
      b: armDescriptor(first.rb, first.chunk.finder, first.chunk.chunk)
    };
    descriptor.finder = first.chunk.finder;
    descriptor.chunk = first.chunk.chunk;
    descriptor.first = first.chunk.chunk * CHUNK_CALLS + 1;
    descriptor.count = CHUNK_CALLS;
  }
  return descriptor;
}

// ---- closed-schema helpers ----

function reject(where, problem) {
  throw new Error(where + ': ' + problem);
}

function closed(value, where, fields) {
  if (!isObject(value)) reject(where, 'must be an object');
  const at = (name) => (where === 'file' ? name : where + '.' + name);
  for (const name of fields) {
    if (!Object.prototype.hasOwnProperty.call(value, name)) reject(at(name), 'is missing');
  }
  for (const name of Object.keys(value)) {
    if (fields.indexOf(name) === -1) reject(at(name), 'is not a field of the schema');
  }
}

function text(value, where) {
  if (typeof value !== 'string' || value === '') reject(where, 'must be a non-empty string');
}

function whole(value, where, min) {
  if (!Number.isInteger(value) || value < min) reject(where, 'must be an integer of at least ' + min);
}

function lowerHex(value, where, pattern) {
  if (typeof value !== 'string' || !(pattern || HEX64).test(value)) reject(where, 'must be lowercase hex');
}

function checkIdentity(identity, where) {
  closed(identity, where, ['source', 'commit', 'files', 'combined', 'patchSha', 'probeSha']);
  text(identity.source, where + '.source');
  if (identity.commit !== 'tree' && identity.commit !== 'blobs') lowerHex(identity.commit, where + '.commit', BLOB);
  if (!Array.isArray(identity.files) || identity.files.length === 0) {
    reject(where + '.files', 'must be a non-empty array');
  }
  identity.files.forEach((file, i) => {
    const at = where + '.files[' + i + ']';
    closed(file, at, ['path', 'sha256', 'blob']);
    text(file.path, at + '.path');
    lowerHex(file.sha256, at + '.sha256');
    lowerHex(file.blob, at + '.blob', BLOB);
  });
  lowerHex(identity.combined, where + '.combined');
  if (identity.patchSha !== null) lowerHex(identity.patchSha, where + '.patchSha');
  if (identity.probeSha !== null) lowerHex(identity.probeSha, where + '.probeSha');
}

function checkRecorder(recorder, where) {
  closed(recorder, where, ['generatorVersion', 'soundness', 'checkpoints']);
  if (recorder.generatorVersion !== null) whole(recorder.generatorVersion, where + '.generatorVersion', 1);
  if (typeof recorder.soundness !== 'boolean') reject(where + '.soundness', 'must be a boolean');
  if (typeof recorder.checkpoints !== 'boolean') reject(where + '.checkpoints', 'must be a boolean');
}

function checkOptions(options, where) {
  if (!isObject(options)) reject(where, 'must be an object');
  for (const name of Object.keys(options)) {
    if (name !== 'generatorVersion') reject(where + '.' + name, 'is not a field of the schema');
  }
  if (options.generatorVersion !== undefined) whole(options.generatorVersion, where + '.generatorVersion', 1);
}

function checkRequest(request, where) {
  closed(request, where, ['variant', 'level', 'seed']);
  text(request.variant, where + '.variant');
  text(request.level, where + '.level');
  if (!Number.isInteger(request.seed) || request.seed < 0 || request.seed > 4294967295) {
    reject(where + '.seed', 'must be an unsigned 32-bit integer');
  }
}

function checkArm(arm, where) {
  closed(arm, where, ['file', 'sha256', 'instrument', 'recorder', 'options', 'identity', 'chunkDigest']);
  text(arm.file, where + '.file');
  lowerHex(arm.sha256, where + '.sha256');
  if (arm.instrument !== 'full') reject(where + '.instrument', 'must be full');
  checkRecorder(arm.recorder, where + '.recorder');
  checkOptions(arm.options, where + '.options');
  checkIdentity(arm.identity, where + '.identity');
  if (arm.chunkDigest !== null) lowerHex(arm.chunkDigest, where + '.chunkDigest');
}

// ---- difference descriptor, schema ig5-difference-1 ----

// Throws an Error "<path>: <problem>" for the first bad field; returns true.
function validateDifferenceFile(json) {
  closed(json, 'file', ['schema', 'mode', 'eligible', 'reason', 'population', 'request', 'arms', 'finder', 'chunk',
    'first', 'count']);
  if (json.schema !== DIFFERENCE_SCHEMA) reject('schema', 'must be ' + DIFFERENCE_SCHEMA);
  if (json.mode !== 'e0' && json.mode !== 'e1') reject('mode', 'must be e0 or e1');
  if (typeof json.eligible !== 'boolean') reject('eligible', 'must be a boolean');
  closed(json.population, 'population', ['manifest', 'sha256']);
  text(json.population.manifest, 'population.manifest');
  lowerHex(json.population.sha256, 'population.sha256');
  if (json.eligible) {
    if (json.reason !== null) reject('reason', 'must be null for an eligible descriptor');
    checkRequest(json.request, 'request');
    closed(json.arms, 'arms', ['a', 'b']);
    checkArm(json.arms.a, 'arms.a');
    checkArm(json.arms.b, 'arms.b');
    text(json.finder, 'finder');
    whole(json.chunk, 'chunk', 0);
    if (json.first !== json.chunk * CHUNK_CALLS + 1) reject('first', 'must be chunk * 64 + 1');
    if (json.count !== CHUNK_CALLS) reject('count', 'must be ' + CHUNK_CALLS);
  } else {
    if (json.reason !== 'equal' && json.reason !== 'no-chunk-difference') {
      reject('reason', 'must be equal or no-chunk-difference for an ineligible descriptor');
    }
    for (const name of ['request', 'arms', 'finder', 'chunk', 'first', 'count']) {
      if (json[name] !== null) reject(name, 'must be null for an ineligible descriptor');
    }
  }
  return true;
}

// ---- window file, schema ig5-window-1 ----

function validateWindowFile(json) {
  closed(json, 'file', ['schema', 'descriptor', 'arm', 'request', 'options', 'finder', 'first', 'count', 'reproduced',
    'calls']);
  if (json.schema !== WINDOW_SCHEMA) reject('schema', 'must be ' + WINDOW_SCHEMA);
  if (json.reproduced !== null && typeof json.reproduced !== 'boolean') {
    reject('reproduced', 'must be true, false or null');
  }
  closed(json.descriptor, 'descriptor', ['file', 'sha256']);
  text(json.descriptor.file, 'descriptor.file');
  lowerHex(json.descriptor.sha256, 'descriptor.sha256');
  if (json.arm !== 'a' && json.arm !== 'b') reject('arm', 'must be a or b');
  checkRequest(json.request, 'request');
  checkOptions(json.options, 'options');
  text(json.finder, 'finder');
  whole(json.first, 'first', 1);
  whole(json.count, 'count', 1);
  if (!Array.isArray(json.calls)) reject('calls', 'must be an array');
  if (json.calls.length > json.count) reject('calls', 'holds more than count entries');
  json.calls.forEach((call, i) => {
    const where = 'calls[' + i + ']';
    closed(call, where, ['call', 'checks', 'result', 'observers']);
    if (call.call !== json.first + i) reject(where + '.call', 'must be ' + (json.first + i));
    if (!Array.isArray(call.checks) || call.checks.some((c) => typeof c !== 'string')) {
      reject(where + '.checks', 'must be an array of strings');
    }
    if (!Array.isArray(call.observers)) reject(where + '.observers', 'must be an array');
  });
  return true;
}

// ---- window plan and source ----

// What the window mode runs for `arm` ('a' or 'b') of an eligible descriptor of the population `corpusText`.
function windowPlan(descriptor, corpusText, arm) {
  if (arm !== 'a' && arm !== 'b') throw new Error('arm must be a or b');
  validateDifferenceFile(descriptor);
  if (descriptor.eligible !== true) throw new Error('the descriptor is not eligible (' + descriptor.reason + ')');
  const population = parsePopulation(corpusText);
  if (descriptor.population.sha256 !== population.sha256) {
    throw new Error('the descriptor was made for another population (digest differs)');
  }
  const r = descriptor.request;
  if (population.keys.indexOf(r.variant + '/' + r.level + ':' + r.seed) === -1) {
    throw new Error('the request ' + r.variant + '/' + r.level + ':' + r.seed + ' is not a request of the population');
  }
  const side = descriptor.arms[arm];
  return {
    identity: copy(side.identity),
    recorder: copy(side.recorder),
    request: copy(r),
    options: copy(side.options),
    finder: descriptor.finder,
    first: descriptor.first,
    count: descriptor.count,
    chunkDigest: side.chunkDigest
  };
}

// Whether the request that the window mode re-ran gave the chunk digest that the descriptor recorded for the arm:
// null when the arm recorded none; false when the request failed or made no such chunk.
function reproducedOf(plan, requestRecord) {
  if (plan.chunkDigest === null) return null;
  if (requestRecord.outcome !== 'ok') return false;
  const digests = requestRecord.result.chunks && requestRecord.result.chunks[plan.finder];
  const chunk = (plan.first - 1) / CHUNK_CALLS;
  return Array.isArray(digests) && digests[chunk] === plan.chunkDigest;
}

// The source a window is loaded from: the commit of an arm recorded from a commit; for an arm recorded from the
// tree, 'tree' when every file still has its recorded sha256, else the recorded blob list. `treeSha256s` maps
// each repository path to the normalized SHA-256 of that file in the working tree (a Map or a plain object).
function windowSource(identity, treeSha256s) {
  const blobs = () => ({ blobs: identity.files.map((f) => ({ path: f.path, blob: f.blob })) });
  if (identity.commit === 'blobs') return blobs();
  if (identity.commit !== 'tree') return identity.commit;
  const sumOf = treeSha256s instanceof Map ? (p) => treeSha256s.get(p) : (p) => treeSha256s[p];
  return identity.files.every((f) => sumOf(f.path) === f.sha256) ? 'tree' : blobs();
}

// ---- window capture ----

// Records the calls `first` to `first + count - 1` of `finder` of the one request that runs next on the engine
// `SG` instrumented 'full': { call, checks, result, observers } with the data that the call digest of
// instrument.cjs is taken of. Install after instrument(SG, 'full') and before runRequest; it follows the first
// budget that the request measure creates and then restores SG.budget.create. Returns { calls }.
function attachWindowCapture(SG, finder, first, count) {
  const calls = [];
  const stack = [];
  const ordinals = {};
  let pending;

  const probe = SG.__ig5Probe;
  if (typeof probe !== 'function') throw new Error('instrument(SG, \'full\') first');
  SG.__ig5Probe = function (position) {
    pending = position;
    return probe.apply(this, arguments);
  };

  const create = SG.budget.create;
  SG.budget.create = function () {
    SG.budget.create = create;
    const budget = create.apply(this, arguments);
    const check = budget.check;
    budget.check = function () {
      const top = stack.length > 0 ? stack[stack.length - 1] : null;
      if (top !== null) top.checks.push(++top.n + '@' + (pending === undefined ? '-' : String(pending)));
      pending = undefined;
      return check.apply(this, arguments);
    };
    return budget;
  };

  const defs = SG.techniques.list();
  defs.forEach((def) => SG.techniques.unregister(def.id));
  defs.forEach((def) => {
    function wrapped() {
      const call = { id: def.id, call: (ordinals[def.id] = (ordinals[def.id] || 0) + 1), n: 0, checks: [],
        observers: [] };
      stack.push(call);
      let result;
      let completed = false;
      try {
        result = def.find.apply(this, arguments);
        completed = true;
        return result;
      } finally {
        stack.pop();
        if (call.id === finder && call.call >= first && call.call < first + count) {
          calls.push({
            call: call.call,
            checks: call.checks,
            result: JSON.parse(instrumentation.canonicalJson(completed ? result : { threw: true })),
            observers: call.observers
          });
        }
      }
    }
    SG.techniques.register(Object.assign({}, def, { find: wrapped }));
  });

  const solve = SG.logicalSolver.solve;
  SG.logicalSolver.solve = function (model, givens, options) {
    const own = options !== undefined && options !== null ? options.onPatternWork : undefined;
    const merged = Object.assign({}, options, {
      onPatternWork: function (record) {
        const top = stack.length > 0 ? stack[stack.length - 1] : null;
        if (top !== null) top.observers.push(JSON.parse(instrumentation.canonicalJson(record)));
        if (typeof own === 'function') own(record);
      }
    });
    return solve.call(this, model, givens, merged);
  };

  return { calls };
}

module.exports = {
  compare, parsePopulation, keyOf, firstDiff, firstChunkDifference, renderDifference,
  validateDifferenceFile, validateWindowFile, windowPlan, windowSource, reproducedOf, attachWindowCapture,
  normalizeText, sha256, DIFFERENCE_SCHEMA, WINDOW_SCHEMA, RECORD_SCHEMA, CHUNK_CALLS
};
