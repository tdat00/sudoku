'use strict';

/*
 * Instrumentation and request records of the improve-generating harness (plan 4.2). `instrument(SG, 'full')`
 * wraps every registered technique and the logical solver's observer so that a request leaves, per finder: the
 * check transcript (with the work position that the probes of probes.cjs report), the Findings, the observer
 * records and a call digest; `'native'` wraps nothing. `runRequest` runs one request and returns its record;
 * `validateRecordFile` checks the closed schema `ig5-record-2` of a record file.
 */

const crypto = require('crypto');

const SCHEMA = 'ig5-record-2';
const CHUNK_CALLS = 64;
const HEX64 = /^[0-9a-f]{64}$/;
const BLOB = /^[0-9a-f]{40,64}$/;

function sha(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// JSON text with the keys of every object sorted and the array order kept; typed arrays are arrays, a number
// that is not finite is a string, undefined values and functions are left out.
function canonicalJson(value) {
  if (value === undefined || value === null) return 'null';
  const type = typeof value;
  if (type === 'string' || type === 'boolean') return JSON.stringify(value);
  if (type === 'number') return Number.isFinite(value) ? JSON.stringify(value) : JSON.stringify(String(value));
  if (type === 'bigint') return JSON.stringify(String(value));
  if (type === 'function') return 'null';
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    return '[' + Array.from(value, canonicalJson).join(',') + ']';
  }
  if (value instanceof Set) return '{"$set":' + canonicalJson(Array.from(value)) + '}';
  if (value instanceof Map) return '{"$map":' + canonicalJson(Array.from(value)) + '}';
  const parts = [];
  for (const key of Object.keys(value).sort()) {
    if (value[key] === undefined || typeof value[key] === 'function') continue;
    parts.push(JSON.stringify(key) + ':' + canonicalJson(value[key]));
  }
  return '{' + parts.join(',') + '}';
}

function plain(value) {
  return JSON.parse(canonicalJson(value));
}

function clone(value) {
  return value === undefined ? null : JSON.parse(JSON.stringify(value));
}

function bump(map, key, by) {
  map[key] = (map[key] || 0) + by;
}

// The state of one measured request.
function createState() {
  return {
    stack: [],
    none: { id: 'none', call: 0, n: 0, checks: null, observers: null },
    calls: {},
    pending: undefined,
    transcript: crypto.createHash('sha256'),
    perId: {},
    findings: {},
    nulls: {},
    observers: {},
    recordCount: {},
    workSum: {},
    pendingCalls: {},
    chunks: {}
  };
}

function hashOf(map, id) {
  if (!Object.prototype.hasOwnProperty.call(map, id)) map[id] = crypto.createHash('sha256');
  return map[id];
}

function flushChunk(state, id) {
  const list = state.pendingCalls[id];
  if (list === undefined || list.length === 0) return;
  if (!state.chunks[id]) state.chunks[id] = [];
  state.chunks[id].push(sha(list.join('\n')));
  state.pendingCalls[id] = [];
}

function finishCall(state, call, result, completed) {
  const id = call.id;
  const shown = completed ? result : { threw: true };
  const digest = sha(canonicalJson({ checks: call.checks, result: shown, observers: call.observers }));
  if (!state.pendingCalls[id]) state.pendingCalls[id] = [];
  state.pendingCalls[id].push(digest);
  if (state.pendingCalls[id].length === CHUNK_CALLS) flushChunk(state, id);
  if (completed) {
    const isNull = result === null || result === undefined;
    hashOf(state.findings, id).update(canonicalJson(result) + '\n');
    if (isNull) bump(state.nulls, id, 1);
  }
}

function collect(state) {
  const digests = (map) => {
    const out = {};
    for (const id of Object.keys(map).sort()) out[id] = map[id].digest('hex');
    return out;
  };
  for (const id of Object.keys(state.pendingCalls)) flushChunk(state, id);
  const sorted = (map) => {
    const out = {};
    for (const id of Object.keys(map).sort()) out[id] = map[id];
    return out;
  };
  const findings = digests(state.findings);
  const nulls = {};
  for (const id of Object.keys(findings)) nulls[id] = state.nulls[id] || 0;
  return {
    transcript: { sha: state.transcript.digest('hex'), perId: sorted(state.perId) },
    findings,
    nulls,
    observers: digests(state.observers),
    recordCount: sorted(state.recordCount),
    workSum: sorted(state.workSum),
    chunks: sorted(state.chunks)
  };
}

// Instruments the engine `SG` in `mode` ('native' or 'full') and returns the controller of the process.
function instrument(SG, mode) {
  if (mode !== 'native' && mode !== 'full') throw new Error('instrument mode must be native or full');
  if (SG.__ig5Controller) throw new Error('engine already instrumented');
  let state = createState();
  const full = mode === 'full';

  function topOf() {
    return state.stack.length > 0 ? state.stack[state.stack.length - 1] : state.none;
  }

  function tag() {
    const top = topOf();
    const n = ++top.n;
    const position = state.pending === undefined ? '-' : String(state.pending);
    state.pending = undefined;
    state.transcript.update(top.id + ':' + top.call + ':' + n + '@' + position + '\n');
    bump(state.perId, top.id, 1);
    if (top.checks !== null) top.checks.push(n + '@' + position);
  }

  function onPatternWork(record) {
    const id = String(record.id);
    const text = canonicalJson(record);
    hashOf(state.observers, id).update(text + '\n');
    bump(state.recordCount, id, 1);
    bump(state.workSum, id, typeof record.work === 'number' ? record.work : 0);
    const top = state.stack.length > 0 ? state.stack[state.stack.length - 1] : null;
    if (top !== null) top.observers.push(JSON.parse(text));
  }

  if (full) {
    const defs = SG.techniques.list();
    defs.forEach((def) => SG.techniques.unregister(def.id));
    defs.forEach((def) => {
      function wrapped() {
        const call = { id: def.id, call: (state.calls[def.id] = (state.calls[def.id] || 0) + 1), n: 0,
          checks: [], observers: [] };
        state.stack.push(call);
        let result;
        let completed = false;
        try {
          result = def.find.apply(this, arguments);
          completed = true;
          return result;
        } finally {
          state.stack.pop();
          finishCall(state, call, result, completed);
        }
      }
      SG.techniques.register(Object.assign({}, def, { find: wrapped }));
    });

    const solve = SG.logicalSolver.solve;
    SG.logicalSolver.solve = function (model, givens, options) {
      const own = options !== undefined && options !== null ? options.onPatternWork : undefined;
      const merged = Object.assign({}, options, {
        onPatternWork: function (record) {
          onPatternWork(record);
          if (typeof own === 'function') own(record);
        }
      });
      return solve.call(this, model, givens, merged);
    };
    // The site ID is ignored: a cache replay legitimately reaches an equal check from another source site.
    SG.__ig5Probe = function (position) { state.pending = position; };
  }

  // Runs fn(budget) with a fresh state and budget; returns { value, checks, stats } (stats null when native).
  function measure(fn) {
    state = createState();
    const inner = SG.budget.create({});
    let budget = inner;
    if (full) {
      budget = Object.create(inner);
      Object.defineProperty(budget, 'check', { value: function () { tag(); return inner.check(); } });
    }
    const value = fn(budget);
    return { value, checks: inner.nodes, stats: full ? collect(state) : null };
  }

  const controller = { mode, measure };
  SG.__ig5Controller = controller;
  return controller;
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

// Runs { variant, level, seed, options } on the instrumented engine and returns its request record.
function runRequest(SG, request) {
  const controller = SG.__ig5Controller;
  if (!controller) throw new Error('instrument(SG, mode) first');
  const requested = request.options && request.options.generatorVersion !== undefined
    ? { generatorVersion: request.options.generatorVersion } : {};
  const config = { variantId: request.variant, difficulty: request.level, seed: request.seed, trace: 'off' };
  if (requested.generatorVersion !== undefined) config.generatorVersion = requested.generatorVersion;
  const key = { variant: request.variant, level: request.level, seed: request.seed, options: requested };
  const started = performance.now();
  try {
    const measured = controller.measure(function (budget) {
      return SG.fixtures.toolRecords.withRequestedLevel(request.variant, request.level, function () {
        return SG.pipeline.run(config, null, budget);
      });
    });
    const done = measured.value;
    const puzzle = done.value;
    const tools = SG.fixtures.perfTools;
    const text = tools.serialize(puzzle);
    const configured = puzzle.config && puzzle.config.generatorVersion;
    const result = {
      puzzleSha: sha(text),
      regressionHash: tools.hash64(text),
      exact: puzzle.exact === true,
      attempts: puzzle.attempts,
      rating: plain(puzzle.rating),
      work: clone(puzzle.work),
      warnings: clone(puzzle.warnings),
      target: puzzle.target === undefined ? null : puzzle.target,
      digLog: clone(puzzle.digLog),
      checks: measured.checks
    };
    if (measured.stats !== null) Object.assign(result, measured.stats);
    return {
      key,
      effective: { generatorVersion: Number.isInteger(configured) ? configured : 1 },
      outcome: 'ok',
      error: null,
      overridden: done.overridden === true,
      result,
      diagnostics: { wallMs: performance.now() - started }
    };
  } catch (err) {
    return {
      key,
      effective: { generatorVersion: requested.generatorVersion !== undefined ? requested.generatorVersion
        : (Number.isInteger(SG.pipeline && SG.pipeline.GENERATOR_VERSION) ? SG.pipeline.GENERATOR_VERSION : 1) },
      outcome: 'error',
      error: errorOf(err),
      overridden: false,
      result: null,
      diagnostics: { wallMs: performance.now() - started }
    };
  }
}

// ---- schema ig5-record-2 ----

function reject(where, problem) {
  throw new Error(where + ': ' + problem);
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function closed(value, where, required, optional) {
  if (!isObject(value)) reject(where, 'must be an object');
  const at = (key) => (where === 'file' ? key : where + '.' + key);
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) reject(at(key), 'is missing');
  }
  for (const key of Object.keys(value)) {
    if (required.indexOf(key) === -1 && (optional || []).indexOf(key) === -1) {
      reject(at(key), 'is not a field of the schema');
    }
  }
}

function str(value, where) {
  if (typeof value !== 'string' || value === '') reject(where, 'must be a non-empty string');
}

function int(value, where, min) {
  if (!Number.isInteger(value) || value < min) reject(where, 'must be an integer of at least ' + min);
}

function hex(value, where, pattern) {
  if (typeof value !== 'string' || !(pattern || HEX64).test(value)) reject(where, 'must be lowercase hex');
}

function mapOf(value, where, check) {
  if (!isObject(value)) reject(where, 'must be an object');
  for (const id of Object.keys(value)) check(value[id], where + '.' + id);
}

function validateIdentity(identity) {
  closed(identity, 'identity', ['source', 'commit', 'files', 'combined', 'patchSha', 'probeSha']);
  str(identity.source, 'identity.source');
  if (identity.commit !== 'tree' && identity.commit !== 'blobs') hex(identity.commit, 'identity.commit', BLOB);
  if (!Array.isArray(identity.files) || identity.files.length === 0) {
    reject('identity.files', 'must be a non-empty array');
  }
  identity.files.forEach((file, i) => {
    const where = 'identity.files[' + i + ']';
    closed(file, where, ['path', 'sha256', 'blob']);
    str(file.path, where + '.path');
    hex(file.sha256, where + '.sha256');
    hex(file.blob, where + '.blob', BLOB);
  });
  hex(identity.combined, 'identity.combined');
  if (identity.patchSha !== null) hex(identity.patchSha, 'identity.patchSha');
  if (identity.probeSha !== null) hex(identity.probeSha, 'identity.probeSha');
}

const RESULT_BASE = ['puzzleSha', 'regressionHash', 'exact', 'attempts', 'rating', 'work', 'warnings', 'target',
  'digLog', 'checks'];
const RESULT_FULL = ['transcript', 'findings', 'nulls', 'observers', 'recordCount', 'workSum', 'chunks'];

function validateResult(result, where, instrumentMode) {
  closed(result, where, instrumentMode === 'full' ? RESULT_BASE.concat(RESULT_FULL) : RESULT_BASE);
  hex(result.puzzleSha, where + '.puzzleSha');
  hex(result.regressionHash, where + '.regressionHash', /^[0-9a-f]{16}$/);
  if (typeof result.exact !== 'boolean') reject(where + '.exact', 'must be a boolean');
  int(result.attempts, where + '.attempts', 0);
  if (!isObject(result.rating)) reject(where + '.rating', 'must be an object');
  if (result.work !== null && typeof result.work !== 'object') reject(where + '.work', 'must be data or null');
  if (!Array.isArray(result.warnings)) reject(where + '.warnings', 'must be an array');
  if (result.target !== null && !Number.isFinite(result.target)) reject(where + '.target', 'must be a number or null');
  if (result.digLog !== null && !Array.isArray(result.digLog)) reject(where + '.digLog', 'must be an array or null');
  int(result.checks, where + '.checks', 0);
  if (instrumentMode !== 'full') return;
  closed(result.transcript, where + '.transcript', ['sha', 'perId']);
  hex(result.transcript.sha, where + '.transcript.sha');
  mapOf(result.transcript.perId, where + '.transcript.perId', (v, w) => int(v, w, 0));
  mapOf(result.findings, where + '.findings', (v, w) => hex(v, w));
  mapOf(result.nulls, where + '.nulls', (v, w) => int(v, w, 0));
  mapOf(result.observers, where + '.observers', (v, w) => hex(v, w));
  mapOf(result.recordCount, where + '.recordCount', (v, w) => int(v, w, 0));
  mapOf(result.workSum, where + '.workSum', (v, w) => {
    if (!Number.isFinite(v)) reject(w, 'must be a number');
  });
  mapOf(result.chunks, where + '.chunks', (v, w) => {
    if (!Array.isArray(v)) reject(w, 'must be an array');
    v.forEach((d, i) => hex(d, w + '[' + i + ']'));
  });
}

function validateRequest(request, where, instrumentMode) {
  closed(request, where, ['key', 'effective', 'outcome', 'error', 'overridden', 'result', 'diagnostics']);
  closed(request.key, where + '.key', ['variant', 'level', 'seed', 'options']);
  str(request.key.variant, where + '.key.variant');
  str(request.key.level, where + '.key.level');
  if (!Number.isInteger(request.key.seed) || request.key.seed < 0 || request.key.seed > 4294967295) {
    reject(where + '.key.seed', 'must be an unsigned 32-bit integer');
  }
  closed(request.key.options, where + '.key.options', [], ['generatorVersion']);
  if (request.key.options.generatorVersion !== undefined) {
    int(request.key.options.generatorVersion, where + '.key.options.generatorVersion', 1);
  }
  closed(request.effective, where + '.effective', ['generatorVersion']);
  int(request.effective.generatorVersion, where + '.effective.generatorVersion', 1);
  if (typeof request.overridden !== 'boolean') reject(where + '.overridden', 'must be a boolean');
  if (!isObject(request.diagnostics) || !Number.isFinite(request.diagnostics.wallMs)) {
    reject(where + '.diagnostics.wallMs', 'must be a number');
  }
  if (request.outcome === 'ok') {
    if (request.error !== null) reject(where + '.error', 'must be null for an ok request');
    if (request.result === null || request.result === undefined) {
      reject(where + '.result', 'is required for an ok request');
    }
    validateResult(request.result, where + '.result', instrumentMode);
  } else if (request.outcome === 'error') {
    if (request.result !== null) reject(where + '.result', 'must be null for an error request');
    closed(request.error, where + '.error', ['code', 'message']);
    str(request.error.code, where + '.error.code');
    if (typeof request.error.message !== 'string') reject(where + '.error.message', 'must be a string');
  } else {
    reject(where + '.outcome', 'must be ok or error');
  }
}

function validateRebasedFrom(file) {
  const where = 'rebasedFrom';
  closed(file.rebasedFrom, where, ['mode', 'file', 'sha256']);
  if (file.comparisonMode !== 'e0') reject(where, 'is only allowed when comparisonMode is e0');
  if (file.instrument !== 'full') reject(where, 'is only allowed when instrument is full');
  if (file.rebasedFrom.mode !== 'e1') reject(where + '.mode', 'must be e1');
  if (typeof file.rebasedFrom.file !== 'string' || !/^[^\\/]+$/.test(file.rebasedFrom.file)) {
    reject(where + '.file', 'must be a file name without a directory');
  }
  hex(file.rebasedFrom.sha256, where + '.sha256');
  file.requests.forEach((request, i) => {
    const at = 'requests[' + i + ']';
    if (request.outcome !== 'ok') reject(where, 'needs every request ok (' + at + '.outcome)');
    if (Object.keys(request.key.options).length !== 0) reject(where, 'needs default options (' + at + '.key.options)');
    if (request.effective.generatorVersion !== 2) {
      reject(where, 'needs effective.generatorVersion 2 (' + at + '.effective.generatorVersion)');
    }
  });
}

// Throws an Error "<path>: <problem>" for the first field that is not as the schema ig5-record-2 says.
function validateRecordFile(file) {
  closed(file, 'file', ['schema', 'comparisonMode', 'instrument', 'recorder', 'identity', 'population', 'requests'],
    ['rebasedFrom']);
  if (file.schema !== SCHEMA) reject('schema', 'must be ' + SCHEMA);
  if (file.comparisonMode !== 'e0' && file.comparisonMode !== 'e1') reject('comparisonMode', 'must be e0 or e1');
  if (file.instrument !== 'full' && file.instrument !== 'native') reject('instrument', 'must be full or native');
  closed(file.recorder, 'recorder', ['generatorVersion', 'soundness', 'checkpoints']);
  if (file.recorder.generatorVersion !== null) int(file.recorder.generatorVersion, 'recorder.generatorVersion', 1);
  if (typeof file.recorder.soundness !== 'boolean') reject('recorder.soundness', 'must be a boolean');
  if (typeof file.recorder.checkpoints !== 'boolean') reject('recorder.checkpoints', 'must be a boolean');
  validateIdentity(file.identity);
  closed(file.population, 'population', ['manifest', 'sha256', 'shard']);
  str(file.population.manifest, 'population.manifest');
  hex(file.population.sha256, 'population.sha256');
  if (typeof file.population.shard !== 'string' || !/^[1-9]\d*\/[1-9]\d*$/.test(file.population.shard)) {
    reject('population.shard', 'must be <k>/<n>');
  }
  if (!Array.isArray(file.requests)) reject('requests', 'must be an array');
  file.requests.forEach((request, i) => validateRequest(request, 'requests[' + i + ']', file.instrument));
  if (file.rebasedFrom !== undefined) validateRebasedFrom(file);
  return true;
}

module.exports = { instrument, runRequest, validateRecordFile, canonicalJson, SCHEMA };
