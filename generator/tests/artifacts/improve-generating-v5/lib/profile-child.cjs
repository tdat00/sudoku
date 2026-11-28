'use strict';

/*
 * One process of the admission profile (T14b step 3): loads the tree engine with the profile patches, runs the
 * requests of `--keys` one after the other on it and prints one JSON line per request. Started by profile.cjs
 * through the lock; never takes the lock itself.
 *
 *   node profile-child.cjs --keys=<variant/level:seed>[,<key>...]
 *
 * Line: { key, identity: { commit, combined, patchSha }, optional: { 'N4.reuse': <boolean> }, wallMs,
 * outcome: 'ok' | 'error', error, exact, attempts, level, cellCount, timings, timers, counters, finders,
 * attemptStarts, doneT, k2UnitMs }. `timers`, `counters` and `finders` hold only what ran (never a 0 for a
 * timer that did not); `finders` is { id: { calls, ms } } for every registered technique (context);
 * `k2UnitMs` is the time of 100,000 `Int32Array.prototype.set` copies of `cellCount` cells, measured once per
 * model size before its first request.
 */

const fs = require('fs');
const path = require('path');
const loader = require('./load.cjs');
const hooks = require('./profile-hooks.cjs');
const patchesModule = require('./profile-patches.cjs');

const PROFILE = path.join(__dirname, '..', 'manifests', 'profile.json');
const GUARD_MS = 120000;
const K2_COPIES = 100000;
const USAGE = 'usage: node profile-child.cjs --keys=<variant/level:seed>[,<key>...]';

function parseArgs(argv) {
  if (argv.length !== 1) throw new Error('exactly one argument is expected\n' + USAGE);
  const m = /^--keys=(.+)$/.exec(argv[0]);
  if (m === null) throw new Error('bad argument: ' + argv[0] + '\n' + USAGE);
  return m[1].split(',');
}

function requestsOf(keys) {
  const list = JSON.parse(fs.readFileSync(PROFILE, 'utf8').replace(/^\uFEFF/, ''));
  if (list.schema !== 'ig5-profile-1' || !Array.isArray(list.requests)) throw new Error('profile.json: bad schema');
  return keys.map((key) => {
    const hit = list.requests.find((r) => r.key === key);
    if (hit === undefined) throw new Error('no profile request ' + key);
    return hit;
  });
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

function writeLine(text) {
  const bytes = Buffer.from(text, 'utf8');
  let at = 0;
  while (at < bytes.length) {
    try {
      at += fs.writeSync(1, bytes, at, bytes.length - at);
    } catch (err) {
      if (err.code !== 'EAGAIN') throw err;
    }
  }
}

function unitMs(cellCount) {
  const from = new Int32Array(cellCount);
  const to = new Int32Array(cellCount);
  for (let i = 0; i < cellCount; i++) from[i] = i + 1;
  const started = performance.now();
  for (let i = 0; i < K2_COPIES; i++) to.set(from);
  return performance.now() - started;
}

function plainOf(map) {
  const out = {};
  for (const name of Object.keys(map)) out[name] = map[name];
  return out;
}

// Wraps every registered technique's find (as instrument.cjs does): keeps the stack of the running finder ids and
// sums calls and ms per id into `finders`.
function wrapFinders(SG, stack, finders) {
  const defs = SG.techniques.list();
  defs.forEach((def) => SG.techniques.unregister(def.id));
  defs.forEach((def) => {
    function wrapped() {
      stack.push(def.id);
      const started = performance.now();
      try {
        return def.find.apply(this, arguments);
      } finally {
        const entry = finders[def.id] || (finders[def.id] = { calls: 0, ms: 0 });
        entry.calls++;
        entry.ms += performance.now() - started;
        stack.pop();
      }
    }
    SG.techniques.register(Object.assign({}, def, { find: wrapped }));
  });
}

function wrapClone(SG) {
  const original = SG.model.cloneState;
  SG.model.cloneState = function cloneState(state, into) {
    SG.__ig5Count('K2.clone', state.candidates.length);
    return original.apply(this, arguments);
  };
}

function runOne(SG, controller, finders, stack, request, k2) {
  controller.reset();
  stack.length = 0;
  for (const id of Object.keys(finders)) delete finders[id];
  const def = SG.variants.get(request.variant);
  const cellCount = SG.variants.cellCountOf(def);
  if (k2[cellCount] === undefined) k2[cellCount] = unitMs(cellCount);
  const attemptStarts = [];
  let doneT = null;
  const emit = function (e) {
    if (e.stepId === 'fullGrid' && e.phase === 'start') {
      attemptStarts.push({ attempt: e.i18nArgs.attempt, t: e.t });
    } else if (e.type === 'done') {
      doneT = e.t;
    }
  };
  const config = { variantId: request.variant, difficulty: request.level, seed: request.seed, trace: 'off' };
  const budget = SG.budget.create({ ms: GUARD_MS });
  let puzzle = null;
  let failure = null;
  const started = performance.now();
  try {
    puzzle = SG.fixtures.toolRecords.withRequestedLevel(request.variant, request.level, function () {
      return SG.pipeline.run(config, emit, budget);
    }).value;
  } catch (err) {
    failure = errorOf(err);
  }
  const wallMs = performance.now() - started;
  const ok = failure === null;
  return {
    key: request.key,
    wallMs,
    outcome: ok ? 'ok' : 'error',
    error: failure,
    exact: ok ? puzzle.exact === true : null,
    attempts: ok ? puzzle.attempts : null,
    level: ok && puzzle.rating ? puzzle.rating.level : null,
    cellCount,
    timings: ok ? puzzle.timings : null,
    timers: plainOf(SG.__ig5Profile.timers),
    counters: plainOf(SG.__ig5Profile.counters),
    finders: plainOf(finders),
    attemptStarts,
    doneT,
    k2UnitMs: k2[cellCount]
  };
}

function main(argv) {
  const requests = requestsOf(parseArgs(argv));
  loader.checkFileList();
  const stack = [];
  globalThis.SG = globalThis.SG || {};
  const controller = hooks.install(globalThis.SG, stack);
  const loaded = loader.loadEngine({ source: 'tree', patches: patchesModule.PATCHES });
  const SG = loaded.SG;
  const finders = {};
  wrapFinders(SG, stack, finders);
  wrapClone(SG);
  const identity = { commit: loaded.identity.commit, combined: loaded.identity.combined,
    patchSha: loaded.identity.patchSha };
  const k2 = {};
  for (const request of requests) {
    const line = runOne(SG, controller, finders, stack, request, k2);
    const head = { key: line.key, identity, optional: patchesModule.OPTIONAL };
    writeLine(JSON.stringify(Object.assign(head, line)) + '\n');
  }
}

try {
  main(process.argv.slice(2));
} catch (err) {
  process.stderr.write('profile-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
  process.exitCode = 1;
}
