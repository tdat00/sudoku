'use strict';

/*
 * Instrumentation and request records of the improve-generating harness (plan 4.2). `instrument(SG, 'full')`
 * wraps every registered technique and the logical solver's observer so that a request leaves, per finder: the
 * check transcript (with the work position that the probes of probes.cjs report), the Findings, the observer
 * records and a call digest; `'native'` wraps nothing. `runRequest` runs one request and returns its record;
 * `validateRecordFile` checks the closed schema `ig5-record-2` of a record file. With the `soundness` option
 * (T16) the request's `diagnostics.soundness` counts the B1 stops and their verification solves; with the
 * `checkpoints` request flag (T19a) its `diagnostics.checkpoints` counts the checkpoints and names the best.
 */

const crypto = require('crypto');

const SCHEMA = 'ig5-record-2';
const CHUNK_CALLS = 64;
const VERIFY_MS = 30000;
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
// `options.soundness` (full only, B1 of improve-generating-v5 T16): every solve that a `stopBefore` hook with a
// numeric `max` ended as 'aborted' is solved once more, unbounded and unrecorded, and counted per request.
function instrument(SG, mode, options) {
  if (mode !== 'native' && mode !== 'full') throw new Error('instrument mode must be native or full');
  if (SG.__ig5Controller) throw new Error('engine already instrumented');
  const soundness = options !== undefined && options !== null && options.soundness === true;
  if (soundness && mode !== 'full') throw new Error('the soundness option needs the full instrument mode');
  let state = createState();
  let counts = null;
  let paused = false;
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
        if (paused) return def.find.apply(this, arguments);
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

    // One verification solve of a B1 stop: the recorder is paused (no transcript, observer or check record), the
    // original solver runs with the options of the stopped solve minus its hooks and budget, and a budget of its
    // own, so the request's check count and dig log do not change.
    function verify(model, givens, options) {
      const max = options.stopBefore.max;
      counts.stops++;
      const verification = Object.assign({}, options);
      ['onStep', 'stopBefore', 'onPatternWork', 'budget'].forEach((name) => { delete verification[name]; });
      verification.budget = SG.budget.create({ ms: VERIFY_MS });
      const started = performance.now();
      paused = true;
      try {
        const report = solve(model, Int32Array.from(givens), verification);
        if (report.solved === true && SG.difficulty.classify(report, model).score < max) counts.inBand++;
      } catch (err) {
        counts.unfinished++;
      } finally {
        paused = false;
        counts.verifyMs += performance.now() - started;
      }
    }

    const solve = SG.logicalSolver.solve;
    SG.logicalSolver.solve = function (model, givens, options) {
      const own = options !== undefined && options !== null ? options.onPatternWork : undefined;
      const merged = Object.assign({}, options, {
        onPatternWork: function (record) {
          onPatternWork(record);
          if (typeof own === 'function') own(record);
        }
      });
      const report = solve.call(this, model, givens, merged);
      if (counts !== null && !paused && report.status === 'aborted' && options.stopBefore !== undefined &&
          typeof options.stopBefore.max === 'number') {
        verify(model, givens, options);
      }
      return report;
    };
    // The site ID is ignored: a cache replay legitimately reaches an equal check from another source site.
    SG.__ig5Probe = function (position) { if (!paused) state.pending = position; };
  }

  // Runs fn(budget) with a fresh state and budget; returns { value, checks, stats, soundness } (stats null when
  // native, soundness null unless the option is on).
  function measure(fn) {
    state = createState();
    counts = soundness ? { stops: 0, inBand: 0, unfinished: 0, verifyMs: 0 } : null;
    const inner = SG.budget.create({});
    let budget = inner;
    if (full) {
      budget = Object.create(inner);
      Object.defineProperty(budget, 'check', { value: function () { tag(); return inner.check(); } });
    }
    const value = fn(budget);
    return { value, checks: inner.nodes, stats: full ? collect(state) : null, soundness: counts };
  }

  const controller = { mode, measure };
  SG.__ig5Controller = controller;
  return controller;
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

// The listener of a request recorded with checkpoints (T19a): counts them and keeps the best by the comparator of
// the engine; its summary is `diagnostics.checkpoints`, which is never compared.
function collectCheckpoints(SG) {
  let count = 0;
  let best = null;
  return {
    collect(checkpoint) {
      count++;
      if (best === null || SG.pipeline.compareCheckpoints(checkpoint, best) < 0) best = checkpoint;
    },
    summary() {
      return {
        count,
        best: best === null ? null : {
          quality: best.quality,
          origin: {
            attempt: best.origin.attempt, sourceRank: best.origin.sourceRank, ordinal: best.origin.ordinal
          }
        }
      };
    }
  };
}

// Runs { variant, level, seed, options, checkpoints? } on the instrumented engine and returns its request record.
function runRequest(SG, request) {
  const controller = SG.__ig5Controller;
  if (!controller) throw new Error('instrument(SG, mode) first');
  const requested = request.options && request.options.generatorVersion !== undefined
    ? { generatorVersion: request.options.generatorVersion } : {};
  const config = { variantId: request.variant, difficulty: request.level, seed: request.seed, trace: 'off' };
  if (requested.generatorVersion !== undefined) config.generatorVersion = requested.generatorVersion;
  const key = { variant: request.variant, level: request.level, seed: request.seed, options: requested };
  const started = performance.now();
  let collector = null;
  try {
    const measured = controller.measure(function (budget) {
      return SG.fixtures.toolRecords.withRequestedLevel(request.variant, request.level, function () {
        if (request.checkpoints !== true) return SG.pipeline.run(config, null, budget);
        collector = collectCheckpoints(SG);
        return SG.budget.drive(SG.pipeline.runSteps(config, null, budget,
          { cooperative: false, onCheckpoint: collector.collect }));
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
    const diagnostics = { wallMs: performance.now() - started };
    if (measured.soundness !== null) diagnostics.soundness = measured.soundness;
    if (collector !== null) diagnostics.checkpoints = collector.summary();
    return {
      key,
      effective: { generatorVersion: Number.isInteger(configured) ? configured : 1 },
      outcome: 'ok',
      error: null,
      overridden: done.overridden === true,
      result,
      diagnostics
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

function validateSoundness(soundness, where) {
  const at = where + '.diagnostics.soundness';
  closed(soundness, at, ['stops', 'inBand', 'unfinished', 'verifyMs']);
  ['stops', 'inBand', 'unfinished'].forEach((name) => int(soundness[name], at + '.' + name, 0));
  if (!Number.isFinite(soundness.verifyMs) || soundness.verifyMs < 0) {
    reject(at + '.verifyMs', 'must be a number of at least 0');
  }
}

function validateCheckpoints(checkpoints, where) {
  const at = where + '.diagnostics.checkpoints';
  closed(checkpoints, at, ['count', 'best']);
  int(checkpoints.count, at + '.count', 0);
  if (checkpoints.best === null) {
    if (checkpoints.count !== 0) reject(at + '.best', 'is required when count is above 0');
    return;
  }
  if (checkpoints.count === 0) reject(at + '.best', 'must be null when count is 0');
  closed(checkpoints.best, at + '.best', ['quality', 'origin']);
  if (!Number.isFinite(checkpoints.best.quality) || checkpoints.best.quality < 0) {
    reject(at + '.best.quality', 'must be a number of at least 0');
  }
  closed(checkpoints.best.origin, at + '.best.origin', ['attempt', 'sourceRank', 'ordinal']);
  int(checkpoints.best.origin.attempt, at + '.best.origin.attempt', 1);
  int(checkpoints.best.origin.sourceRank, at + '.best.origin.sourceRank', 0);
  int(checkpoints.best.origin.ordinal, at + '.best.origin.ordinal', 1);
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
  if (request.diagnostics.soundness !== undefined) validateSoundness(request.diagnostics.soundness, where);
  if (request.diagnostics.checkpoints !== undefined) validateCheckpoints(request.diagnostics.checkpoints, where);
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
  file.requests.forEach((request, i) => {
    if (request.diagnostics.soundness !== undefined && file.recorder.soundness !== true) {
      reject('requests[' + i + '].diagnostics.soundness', 'needs recorder.soundness true');
    }
    if (request.diagnostics.checkpoints !== undefined && file.recorder.checkpoints !== true) {
      reject('requests[' + i + '].diagnostics.checkpoints', 'needs recorder.checkpoints true');
    }
  });
  if (file.rebasedFrom !== undefined) validateRebasedFrom(file);
  return true;
}

module.exports = { instrument, runRequest, validateRecordFile, canonicalJson, SCHEMA };
