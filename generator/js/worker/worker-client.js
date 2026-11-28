/**
 * `SG.workerClient`: runs a generation off the main thread in a Web Worker (js/worker/gen.worker.js) when the
 * page can have one, and on the main thread in cooperative slices when it cannot; one interface for both.
 * API, options, cancellation and the granularity limit of the main-thread mode: design.md 9.3 and 13.10.
 *
 *   generate(config, onEvent) -> Promise<PuzzleResult>: events arrive in order, in batches. A cancelled or
 *       replaced run rejects with 'budget.cancelled' and delivers no further events.
 *   cancel() -> boolean: rejects at once; the work stops at the next slice boundary.
 *   replay(result, { onProgress({ done, total }), allowMain: false }) -> Promise<Analysis>: the replay
 *       analysis of a finished puzzle (`SG.replay.prepare`), run in the worker in slices, or, in main mode,
 *       on the page in slices and ONLY inside this call (nothing ever starts by itself). Main-thread work
 *       needs `allowMain: true` (the user's explicit consent): without it, and whenever the worker cannot run
 *       the job, it rejects with 'budget.cancelled' and `i18nArgs.reason === 'replayConsentRequired'`. Also
 *       rejects with 'budget.cancelled' when cancelled or replaced, with 'unexpected' (`message: 'busy'`)
 *       while a generation of this client runs, and with the error of the analysis otherwise. The progress
 *       counts positions.
 *   cancelReplay() -> boolean: true when a replay was running; rejects it at once, the work stops at the next
 *       slice boundary. A new `generate` cancels a running replay.
 *   mode: 'worker' | 'main', final once `ready()` has settled (the first access starts the detection).
 *   ready(): a ping/pong handshake with a timeout, so a worker that never starts cannot hang the page.
 *   create(options): an independent client with `dispose()` (the cache's background client). Options:
 *       forceMode ('auto' | 'worker' | 'main'; 'worker' does not fall back, not even when a worker that was
 *       running cannot be replaced), workerUrl, workerFactory(url),
 *       chunkMs (12; 0 = one step per slice), batchMs (30), maxBatch (400), now, budgetMs (120000: the
 *       request's wall time from the accepted call (the client's deadline, improve-generating-v5; the worker
 *       and the main lane keep it as their own active budget)), readyTimeoutMs (5000), killAfterMs (150),
 *       yieldFn() and paintFn() (main mode), setTimer(fn, ms) and clearTimer(id) (the deadline timer;
 *       `setTimeout` and `clearTimeout` by default).
 *
 * Every worker message after the handshake carries the `session` of its run (generation or replay: one
 * counter); messages of another run are ignored. A cancel is a 'cancel' message first; a worker that has not
 * answered after `killAfterMs` is terminated. Time a slice gives away is not charged to the worker's or the
 * main lane's own budget (active clock). The worker has one job at a time: a generation or a replay waits for
 * the answer to a cancel.
 *
 * The deadline: a generation starts at the accepted `generate` call (readiness and startup included) and its
 * timer fires `budgetMs` later. The request then latches once: the work is stopped without the public
 * `cancel()` (the iterator is closed in main mode; a job sent to the worker gets a 'cancel' message and the
 * kill timer; a job not yet sent is never sent), and the best checkpoint kept (by `compareCheckpoints`)
 * is returned as the result with `timed: true` and the warning 'generation.timed' first, `exact` unchanged;
 * without a checkpoint the request fails with 'budget.exceeded' (`reason: 'time'`). Nothing that arrives
 * after the latch replaces the answer. Messages of the current run are handled in this order: (a) a latched
 * or settled run: only the bookkeeping (a terminal message of the busy session frees the worker); (b) an
 * 'error' that is not a time 'budget.exceeded' rejects with it, as always; (c) once the clock is at the
 * deadline (the timer has not fired yet) the deadline is applied and the message is ignored, so a time
 * 'budget.exceeded' at or after the deadline is the deadline, never a failure of its own; (d) otherwise the
 * message takes effect ('done' resolves, 'checkpoint' is considered, 'events' are delivered, a time
 * 'budget.exceeded' before the deadline rejects). The main lane checks the clock before each slice and after
 * each step loop. Limitation: a piece of work that cannot be cut (one full grid, one rating) sees the
 * deadline only at the next slice boundary.
 *
 * Loads in Node without a DOM; the DOM and `Worker` are touched only inside functions.
 */
(function (root) {
  'use strict';

  const SG = root.SG = root.SG || {};

  // Keep the first instance on repeated loads: the running application holds it.
  if (SG.workerClient && typeof SG.workerClient.create === 'function') return;

  const DEFAULT_CHUNK_MS = 12;
  const DEFAULT_BATCH_MS = 30;
  const DEFAULT_MAX_BATCH = 400;
  const DEFAULT_BUDGET_MS = 120000;
  const DEFAULT_READY_TIMEOUT_MS = 5000;
  const DEFAULT_KILL_AFTER_MS = 150;
  const PAINT_FALLBACK_MS = 100;
  const FALLBACK_WORKER_URL = 'js/worker/gen.worker.js';

  function noop() {}

  function cancelledError() {
    return new SG.errors.GenerationError('budget.cancelled', {});
  }

  function unexpectedError(reason) {
    const text = reason !== null && typeof reason === 'object' && reason.message !== undefined
      ? String(reason.message) : String(reason);
    return new SG.errors.GenerationError('unexpected', { message: text });
  }

  function errorFromWire(data) {
    if (data === null || typeof data !== 'object' || typeof data.code !== 'string') {
      return unexpectedError(data);
    }
    return new SG.errors.GenerationError(data.code, data.i18nArgs || {});
  }

  // A replay that would have to run on the page, which only an explicit consent of the user allows.
  function consentRequiredError() {
    return new SG.errors.GenerationError('budget.cancelled', { reason: 'replayConsentRequired' });
  }

  function busyError() {
    return new SG.errors.GenerationError('unexpected', { message: 'busy' });
  }

  // The count of positions of an analysis (its last progress), null when it has none.
  function positionsOf(analysis) {
    const stats = analysis !== null && typeof analysis === 'object' ? analysis.stats : null;
    return stats !== null && typeof stats === 'object' && typeof stats.positions === 'number'
      ? stats.positions : null;
  }

  function reportError(err) {
    if (typeof console !== 'undefined' && typeof console.error === 'function') console.error(err);
  }

  function nowMs() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now() : Date.now();
  }

  function positive(value, fallback) {
    return typeof value === 'number' && isFinite(value) && value > 0 ? value : fallback;
  }

  function nonNegative(value, fallback) {
    return typeof value === 'number' && isFinite(value) && value >= 0 ? value : fallback;
  }

  function safely(fn, fallback) {
    try {
      return fn();
    } catch (err) {
      return fallback;
    }
  }

  const UINT32_MAX = 4294967295;

  function isObject(x) {
    return x !== null && typeof x === 'object';
  }

  function rejected(problem) {
    return { problem: problem, checkpoint: null };
  }

  function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function isInt32Array(x) {
    return Object.prototype.toString.call(x) === '[object Int32Array]';
  }

  // The same configuration for the purpose of a checkpoint: equal keys, equal canonical values, except the
  // seed (checked apart) and a 'full' trace that the pipeline downgraded to 'summary'.
  function sameConfig(actual, expected) {
    if (!isObject(actual)) return false;
    const keys = Object.keys(expected).sort();
    if (JSON.stringify(Object.keys(actual).sort()) !== JSON.stringify(keys)) return false;
    return keys.every(function (key) {
      if (key === 'seed') return true;
      if (key === 'trace') {
        return actual.trace === expected.trace || (expected.trace === 'full' && actual.trace === 'summary');
      }
      const identity = SG.pipeline.requestIdentity(actual[key]);
      return identity !== null && identity === SG.pipeline.requestIdentity(expected[key]);
    });
  }

  /**
   * Checks a checkpoint message (a worker's or the main lane's) against the run `s` before it may be kept:
   * request, versions, origin, quality, flags, arrays, rating, complete configuration, seed, model, lengths,
   * solution and givens. Never throws; decodes the wire once. Returns `{ problem, checkpoint }`: `problem`
   * names the first failing check (null when valid) and `checkpoint` is `{ quality, origin, result }`.
   */
  function readCheckpoint(m, s) {
    try {
      const expected = s.expected;
      if (s.request === null || expected === null || m.request !== s.request) return rejected('request');
      if (m.generatorVersion !== expected.generatorVersion) return rejected('generatorVersion');
      if (m.wireVersion !== SG.pipeline.WIRE_VERSION || !isObject(m.result) ||
          m.result.v !== SG.pipeline.WIRE_VERSION) {
        return rejected('wireVersion');
      }
      const origin = m.origin;
      if (!isObject(origin) || !Number.isSafeInteger(origin.attempt) || origin.attempt < 1 ||
          origin.attempt > expected.maxAttempts || (origin.sourceRank !== 0 && origin.sourceRank !== 1 &&
          origin.sourceRank !== 2) || !Number.isSafeInteger(origin.ordinal) || origin.ordinal < 1 ||
          (origin.sourceRank === 2 && origin.ordinal !== 1)) {
        return rejected('origin');
      }
      if (typeof m.quality !== 'number' || !Number.isFinite(m.quality) || m.quality < 0) {
        return rejected('quality');
      }
      if (!hasOwn(m.result, 'exact') || typeof m.result.exact !== 'boolean' ||
          !hasOwn(m.result, 'timed') || m.result.timed !== false) {
        return rejected('flags');
      }
      if (!isInt32Array(m.result.givens) || !isInt32Array(m.result.solution)) return rejected('arrays');
      const result = SG.pipeline.fromWire(m.result);
      if (result.generatorVersion !== m.generatorVersion ||
          result.config.generatorVersion !== m.generatorVersion) {
        return rejected('innerVersion');
      }
      const rating = result.rating;
      if (!isObject(rating) || rating.solved !== true ||
          rating.ratingVersion !== SG.difficulty.RATING_VERSION || typeof rating.level !== 'string' ||
          typeof rating.score !== 'number' || !Number.isFinite(rating.score)) {
        return rejected('rating');
      }
      if (!sameConfig(result.config, expected)) return rejected('config');
      const seed = result.seed;
      if (seed !== result.config.seed) return rejected('seed');
      if (s.seedSupplied) {
        if (seed !== expected.seed) return rejected('seed');
      } else if (!Number.isInteger(seed) || seed < 0 || seed > UINT32_MAX) {
        return rejected('seed');
      }
      if (result.model.variantId !== expected.variantId) return rejected('model');
      if (result.givens.length !== result.model.cellCount ||
          result.solution.length !== result.model.cellCount) {
        return rejected('lengths');
      }
      if (origin.sourceRank === 0 &&
          origin.ordinal > SG.digger.digTriesFor(result.model, expected.symmetry)) {
        return rejected('origin');
      }
      if (!SG.model.isSolution(result.model, result.solution)) return rejected('solution');
      for (let i = 0; i < result.givens.length; i++) {
        if (result.givens[i] !== 0 && result.givens[i] !== result.solution[i]) return rejected('givens');
      }
      return {
        problem: null,
        checkpoint: {
          quality: m.quality,
          origin: { attempt: origin.attempt, sourceRank: origin.sourceRank, ordinal: origin.ordinal },
          result: result
        }
      };
    } catch (err) {
      return rejected('exception');
    }
  }

  // Keeps the checkpoint of message `m` as the best of run `s` when it is valid and strictly better than the
  // one kept; anything else changes nothing.
  function consider(s, m) {
    const read = readCheckpoint(m, s);
    if (read.problem !== null) return;
    if (s.checkpoint === null || SG.pipeline.compareCheckpoints(read.checkpoint, s.checkpoint) < 0) {
      s.checkpoint = read.checkpoint;
    }
  }

  function defaultWorkerUrl() {
    try {
      if (typeof document !== 'undefined') {
        const tags = document.getElementsByTagName('script');
        for (let i = tags.length - 1; i >= 0; i--) {
          const src = tags[i].src;
          if (src && /\/worker-client\.js(\?.*)?$/.test(src)) return new URL('gen.worker.js', src).href;
        }
      }
    } catch (err) {
      // Fall through to the relative URL.
    }
    return FALLBACK_WORKER_URL;
  }

  function defaultWorkerFactory(url) {
    if (typeof root.Worker !== 'function') throw new Error('Web Workers are not available');
    return new root.Worker(url);
  }

  function guessMode(workerFactory) {
    if (workerFactory !== null) return 'worker';
    if (typeof root.Worker !== 'function') return 'main';
    const location = root.location;
    return location && location.protocol === 'file:' ? 'main' : 'worker';
  }

  /**
   * Resolves after the page has had its turn, as a MessageChannel round trip: unlike `setTimeout(0)` it is
   * neither clamped to 4 ms nor throttled to 1 s in a background tab (falls back to `setTimeout(0)`).
   * `.close()` releases it.
   */
  function createYield() {
    let channel = null;
    const waiting = [];
    function yieldToUi() {
      return new Promise(function (resolve) {
        if (typeof root.MessageChannel !== 'function') {
          root.setTimeout(resolve, 0);
          return;
        }
        if (channel === null) {
          channel = new root.MessageChannel();
          channel.port1.onmessage = function () {
            const next = waiting.shift();
            if (next !== undefined) next();
          };
        }
        waiting.push(resolve);
        channel.port2.postMessage(0);
      });
    }
    yieldToUi.close = function close() {
      if (channel !== null) {
        channel.port1.onmessage = null;
        channel.port1.close();
        channel = null;
      }
      waiting.length = 0;
    };
    return yieldToUi;
  }

  /**
   * Resolves after two animation frames, so the busy state is on screen before the first slice runs. A timer
   * covers a hidden tab, which paints nothing; without animation frames (Node, a worker) it resolves at once.
   */
  function waitForPaint() {
    return new Promise(function (resolve) {
      if (typeof root.requestAnimationFrame !== 'function') {
        resolve();
        return;
      }
      let timer = null;
      let done = false;
      function fire() {
        if (done) return;
        done = true;
        if (timer !== null) root.clearTimeout(timer);
        resolve();
      }
      root.requestAnimationFrame(function () { root.requestAnimationFrame(fire); });
      timer = root.setTimeout(fire, PAINT_FALLBACK_MS);
    });
  }

  function create(options) {
    const o = options || {};
    const opt = {
      forceMode: o.forceMode === 'worker' || o.forceMode === 'main' ? o.forceMode : 'auto',
      workerUrl: typeof o.workerUrl === 'string' ? o.workerUrl : null,
      workerFactory: typeof o.workerFactory === 'function' ? o.workerFactory : null,
      chunkMs: nonNegative(o.chunkMs, DEFAULT_CHUNK_MS),
      batchMs: nonNegative(o.batchMs, DEFAULT_BATCH_MS),
      maxBatch: Math.floor(positive(o.maxBatch, DEFAULT_MAX_BATCH)),
      budgetMs: positive(o.budgetMs, DEFAULT_BUDGET_MS),
      readyTimeoutMs: positive(o.readyTimeoutMs, DEFAULT_READY_TIMEOUT_MS),
      killAfterMs: nonNegative(o.killAfterMs, DEFAULT_KILL_AFTER_MS),
      now: typeof o.now === 'function' ? o.now : nowMs,
      setTimer: typeof o.setTimer === 'function' ? o.setTimer : function (fn, ms) {
        return root.setTimeout(fn, ms);
      },
      clearTimer: typeof o.clearTimer === 'function' ? o.clearTimer : function (id) {
        root.clearTimeout(id);
      },
      yieldFn: typeof o.yieldFn === 'function' ? o.yieldFn : null,
      paintFn: typeof o.paintFn === 'function' ? o.paintFn : waitForPaint
    };
    const ownYield = opt.yieldFn === null ? createYield() : null;
    const yieldFn = opt.yieldFn !== null ? opt.yieldFn : ownYield;

    let decided = opt.forceMode === 'main' ? 'main' : null;
    let readyPromise = null;
    let spawning = null;
    let worker = null;
    let workerBusy = 0;
    let killTimer = null;
    let current = null;
    let currentReplay = null;
    let lifecycle = 0;
    let lastSession = 0;
    let lastPing = 0;

    /** Settles a run once; false when it was settled before (late messages, double cancel). */
    function settle(s, ok, value) {
      if (s.state !== 'running') return false;
      s.state = ok ? 'done' : 'failed';
      if (current === s) current = null;
      if (s.timer !== null) {
        opt.clearTimer(s.timer);
        s.timer = null;
      }
      if (!ok && s.abort !== null) s.abort();
      if (ok) s.resolve(value);
      else s.reject(value);
      return true;
    }

    /** Like `settle`, for the replay of this client. */
    function settleReplay(r, ok, value) {
      if (r.state !== 'running') return false;
      r.state = ok ? 'done' : 'failed';
      if (currentReplay === r) currentReplay = null;
      if (!ok && r.abort !== null) r.abort();
      if (ok) r.resolve(value);
      else r.reject(value);
      return true;
    }

    /** Hands the progress of a replay to its consumer, once per count of positions. */
    function progress(r, done, total) {
      if (r.state !== 'running' || typeof done !== 'number' || done === r.lastDone) return;
      r.lastDone = done;
      if (typeof r.onProgress !== 'function') return;
      try {
        r.onProgress({ done: done, total: total });
      } catch (err) {
        reportError(err);
      }
    }

    /** Hands events to the consumer; a consumer that cancels (or replaces) the run ends the batch. */
    function deliver(s, events) {
      if (typeof s.onEvent !== 'function') return;
      for (let i = 0; i < events.length; i++) {
        if (s.state !== 'running') return;
        try {
          s.onEvent(events[i]);
        } catch (err) {
          reportError(err);
        }
      }
    }

    function terminate(w) {
      try {
        w.onmessage = null;
        w.onerror = null;
        w.onmessageerror = null;
        w.terminate();
      } catch (err) {
        // A worker that cannot be terminated is gone anyway.
      }
    }

    function clearKill() {
      if (killTimer !== null) {
        root.clearTimeout(killTimer);
        killTimer = null;
      }
    }

    /** The worker finished (or dropped) the run it was busy with: start the one that waits, if any. */
    function workerFree() {
      workerBusy = 0;
      clearKill();
      startWaiting();
    }

    /** Sends the generation or the replay that waits for the worker (a generation first), if any. */
    function startWaiting() {
      if (decided !== 'worker') return;
      if (current !== null && !current.sent) runInWorker(current);
      else if (currentReplay !== null && !currentReplay.sent) replayInWorker(currentReplay);
    }

    /** The worker did not answer a cancel in time (or died): replace it, lazily. */
    function dropWorker() {
      clearKill();
      workerBusy = 0;
      if (worker !== null) {
        terminate(worker);
        worker = null;
      }
    }

    function armKill() {
      if (killTimer !== null) return;
      killTimer = root.setTimeout(function () {
        killTimer = null;
        if (workerBusy === 0 || worker === null) return;
        dropWorker();
        startWaiting();
      }, opt.killAfterMs);
    }

    /** A time 'budget.exceeded' (an error or the wire form of one): the budget of the work ran out. */
    function isTimeBudget(err) {
      return isObject(err) && err.code === 'budget.exceeded' && isObject(err.i18nArgs) &&
        err.i18nArgs.reason === 'time';
    }

    /**
     * The request-wall deadline: latches the run once, stops its work without the public `cancel()`, then
     * returns the best kept checkpoint as a timed result, or fails with a time 'budget.exceeded'.
     */
    function onDeadline(s) {
      if (s.state !== 'running' || s.latched) return;
      s.latched = true;
      if (s.abort !== null) s.abort();
      if (s.sent && worker !== null) {
        try {
          worker.postMessage({ type: 'cancel', session: s.id });
        } catch (err) {
          dropWorker();
        }
        if (workerBusy === s.id) armKill();
      }
      if (s.checkpoint !== null) {
        const kept = s.checkpoint.result;
        settle(s, true, Object.assign({}, kept, {
          timed: true,
          warnings: ['generation.timed'].concat(kept.warnings)
        }));
      } else {
        settle(s, false, new SG.errors.GenerationError('budget.exceeded', { reason: 'time' }));
      }
    }

    /** A message of the current generation `s` (not a replay's): see the order in the header comment. */
    function onRunMessage(s, m) {
      if (s.latched || s.state !== 'running') return;
      if (m.type === 'error' && !isTimeBudget(m.error)) {
        settle(s, false, errorFromWire(m.error));
        return;
      }
      if (opt.now() >= s.deadline) {
        onDeadline(s);
        return;
      }
      if (m.type === 'checkpoint') {
        consider(s, m);
      } else if (m.type === 'events') {
        if (Array.isArray(m.events)) deliver(s, m.events);
      } else if (m.type === 'done') {
        let result;
        try {
          result = SG.pipeline.fromWire(m.result);
        } catch (err) {
          settle(s, false, err);
          return;
        }
        settle(s, true, result);
      } else {
        settle(s, false, errorFromWire(m.error));
      }
    }

    function onWorkerMessage(event) {
      const m = event && event.data;
      if (m === null || typeof m !== 'object') return;
      const mine = current !== null && m.session === current.id;
      const mineReplay = currentReplay !== null && m.session === currentReplay.id;
      if (m.type === 'checkpoint' || m.type === 'events') {
        if (mine) onRunMessage(current, m);
        return;
      }
      if (m.type === 'replayProgress') {
        if (mineReplay) progress(currentReplay, m.done, m.total);
        return;
      }
      if (m.type !== 'done' && m.type !== 'error' && m.type !== 'cancelled' &&
          m.type !== 'replayDone' && m.type !== 'replayError') return;
      const own = m.session === workerBusy;
      if (mine && (m.type === 'done' || m.type === 'error')) {
        onRunMessage(current, m);
      } else if (mineReplay && m.type === 'replayDone') {
        const analysis = m.analysis;
        if (analysis !== null && typeof analysis === 'object') settleReplay(currentReplay, true, analysis);
        else settleReplay(currentReplay, false, unexpectedError('replay'));
      } else if (mineReplay && m.type === 'replayError') {
        settleReplay(currentReplay, false, errorFromWire(m.error));
      }
      if (own) workerFree();
    }

    function onWorkerError(event) {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      const reason = event && event.message ? event.message : 'The generator worker stopped';
      dropWorker();
      if (current !== null) {
        if (current.sent) settle(current, false, unexpectedError(reason));
        else runInWorker(current);
      }
      if (currentReplay !== null) {
        if (currentReplay.sent) settleReplay(currentReplay, false, unexpectedError(reason));
        else replayInWorker(currentReplay);
      }
    }

    function spawn() {
      const epoch = lifecycle;
      return new Promise(function (resolve) {
        let w = null;
        let timer = null;
        let settled = false;
        const pingId = ++lastPing;
        function done(ok) {
          if (settled) return;
          settled = true;
          if (timer !== null) root.clearTimeout(timer);
          if (ok && epoch === lifecycle) {
            worker = w;
            w.onmessage = onWorkerMessage;
            w.onerror = onWorkerError;
            resolve(true);
            return;
          }
          if (w !== null) terminate(w);
          resolve(false);
        }
        try {
          w = (opt.workerFactory || defaultWorkerFactory)(opt.workerUrl || defaultWorkerUrl());
        } catch (err) {
          w = null;
        }
        if (w === null || typeof w !== 'object') {
          done(false);
          return;
        }
        timer = root.setTimeout(function () { done(false); }, opt.readyTimeoutMs);
        w.onmessage = function (event) {
          const m = event && event.data;
          if (m && m.type === 'pong' && m.id === pingId) done(m.ok !== false);
        };
        w.onerror = function () { done(false); };
        try {
          w.postMessage({ type: 'ping', id: pingId });
        } catch (err) {
          done(false);
        }
      });
    }

    function ensureWorker() {
      if (worker !== null) return Promise.resolve(true);
      if (spawning === null) {
        const mine = spawning = spawn().then(function (ok) {
          if (spawning === mine) spawning = null;
          return ok;
        });
      }
      return spawning;
    }

    function dispatch(s) {
      s.sent = true;
      workerBusy = s.id;
      try {
        worker.postMessage({
          type: 'generate',
          session: s.id,
          config: s.config,
          options: {
            chunkMs: opt.chunkMs, batchMs: opt.batchMs, maxBatch: opt.maxBatch, budgetMs: opt.budgetMs
          }
        });
      } catch (err) {
        workerBusy = 0;
        s.sent = false;
        settle(s, false, unexpectedError(err));
      }
    }

    function runInWorker(s) {
      if (current !== s) return;
      if (worker === null) {
        ensureWorker().then(function (ok) {
          if (current !== s) return;
          if (ok) {
            runInWorker(s);
          } else if (opt.forceMode === 'worker') {
            // `ready()` already refused to fall back: a worker that cannot be replaced must not either.
            settle(s, false, unexpectedError('The generator worker could not be started'));
          } else {
            decided = 'main';
            runInMain(s);
          }
        });
        return;
      }
      // The worker is still finishing a cancelled run: this one is sent when it answers (or is replaced).
      if (workerBusy !== 0) return;
      dispatch(s);
    }

    function runInMain(s) {
      const clock = SG.budget.createClock(opt.now);
      const budget = SG.budget.create({ ms: opt.budgetMs, now: clock.now });
      let pending = [];
      const steps = SG.pipeline.runSteps(s.config, function (event) { pending.push(event); }, budget, {
        now: clock.now,
        cooperative: true,
        onCheckpoint: function (cp) {
          consider(s, {
            type: 'checkpoint',
            session: s.id,
            request: s.request,
            generatorVersion: cp.result.generatorVersion,
            wireVersion: SG.pipeline.WIRE_VERSION,
            origin: cp.origin,
            quality: cp.quality,
            result: SG.pipeline.toWire(cp.result)
          });
        }
      });
      s.abort = function abort() {
        try {
          steps.return();
        } catch (err) {
          // The generator is abandoned either way.
        }
        pending = [];
      };

      function slice() {
        if (s.state !== 'running') return;
        if (opt.now() >= s.deadline) {
          onDeadline(s);
          return;
        }
        const began = opt.now();
        let step;
        clock.resume();
        try {
          do {
            step = steps.next();
          } while (!step.done && opt.now() - began < opt.chunkMs);
        } catch (err) {
          clock.pause();
          if (isTimeBudget(err) && opt.now() >= s.deadline) {
            onDeadline(s);
            return;
          }
          const events = pending;
          pending = [];
          deliver(s, events);
          settle(s, false, err);
          return;
        }
        clock.pause();
        if (opt.now() >= s.deadline) {
          onDeadline(s);
          return;
        }
        const events = pending;
        pending = [];
        deliver(s, events);
        if (s.state !== 'running') return;
        if (step.done) {
          settle(s, true, step.value);
          return;
        }
        yieldFn().then(guarded);
      }

      function guarded() {
        try {
          slice();
        } catch (err) {
          settle(s, false, err);
        }
      }

      Promise.resolve(opt.paintFn()).then(guarded);
    }

    function dispatchReplay(r) {
      r.sent = true;
      workerBusy = r.id;
      try {
        worker.postMessage({
          type: 'replay',
          session: r.id,
          result: SG.replay.toPlainWire(r.result),
          options: { chunkMs: opt.chunkMs }
        });
      } catch (err) {
        workerBusy = 0;
        r.sent = false;
        settleReplay(r, false, unexpectedError(err));
      }
    }

    function replayInWorker(r) {
      if (currentReplay !== r) return;
      if (worker === null) {
        ensureWorker().then(function (ok) {
          if (currentReplay !== r) return;
          if (ok) {
            replayInWorker(r);
          } else if (opt.forceMode === 'worker') {
            settleReplay(r, false, unexpectedError('The generator worker could not be started'));
          } else {
            decided = 'main';
            replayInMain(r);
          }
        });
        return;
      }
      // The worker is still finishing a cancelled run: this one is sent when it answers (or is replaced).
      if (workerBusy !== 0) return;
      dispatchReplay(r);
    }

    /** The only way a replay runs on the page: the user said so (`allowMain`), and `replay()` was called. */
    function replayInMain(r) {
      if (currentReplay !== r) return;
      if (r.allowMain !== true) {
        settleReplay(r, false, consentRequiredError());
        return;
      }
      let iterator;
      try {
        iterator = SG.replay.prepare(r.result);
      } catch (err) {
        settleReplay(r, false, err);
        return;
      }
      r.abort = function abort() {
        try {
          iterator.return();
        } catch (err) {
          // The generator is abandoned either way.
        }
      };

      function slice() {
        if (r.state !== 'running') return;
        const began = opt.now();
        let step;
        let latest = null;
        try {
          do {
            step = iterator.next();
            if (!step.done) latest = step.value;
          } while (!step.done && opt.now() - began < opt.chunkMs);
        } catch (err) {
          settleReplay(r, false, err);
          return;
        }
        if (latest !== null) progress(r, latest.done, latest.total);
        if (step.done) {
          const positions = positionsOf(step.value);
          if (positions !== null) progress(r, positions, positions);
          if (r.state === 'running') settleReplay(r, true, step.value);
          return;
        }
        if (r.state !== 'running') return;
        yieldFn().then(guarded);
      }

      function guarded() {
        try {
          slice();
        } catch (err) {
          settleReplay(r, false, err);
        }
      }

      Promise.resolve(opt.paintFn()).then(guarded);
    }

    function ready() {
      if (readyPromise === null) {
        if (opt.forceMode === 'main') {
          decided = 'main';
          readyPromise = Promise.resolve('main');
        } else {
          const epoch = lifecycle;
          readyPromise = ensureWorker().then(function (ok) {
            // A dispose() in the meantime started over: this answer belongs to nobody.
            if (epoch !== lifecycle) return 'main';
            if (ok) {
              decided = 'worker';
              return 'worker';
            }
            if (opt.forceMode === 'worker') throw new Error('The generator worker could not be started');
            decided = 'main';
            return 'main';
          });
        }
      }
      return readyPromise;
    }

    function start(s) {
      ready().then(function (mode) {
        if (current !== s) return;
        if (mode === 'worker') runInWorker(s);
        else runInMain(s);
      }).catch(function (err) {
        settle(s, false, unexpectedError(err));
      });
    }

    function cancel() {
      const s = current;
      if (s === null) return false;
      settle(s, false, cancelledError());
      if (s.sent && worker !== null) {
        try {
          worker.postMessage({ type: 'cancel', session: s.id });
        } catch (err) {
          dropWorker();
        }
        if (workerBusy === s.id) armKill();
      }
      return true;
    }

    function cancelReplay() {
      const r = currentReplay;
      if (r === null) return false;
      settleReplay(r, false, cancelledError());
      if (r.sent && worker !== null) {
        try {
          worker.postMessage({ type: 'cancel', session: r.id });
        } catch (err) {
          dropWorker();
        }
        if (workerBusy === r.id) armKill();
      }
      return true;
    }

    function replay(result, options) {
      if (current !== null) return Promise.reject(busyError());
      if (currentReplay !== null) cancelReplay();
      const o = options !== null && typeof options === 'object' ? options : {};
      let resolve;
      let reject;
      const promise = new Promise(function (res, rej) {
        resolve = res;
        reject = rej;
      });
      const r = {
        id: ++lastSession,
        result: result,
        onProgress: o.onProgress,
        allowMain: o.allowMain === true,
        lastDone: -1,
        state: 'running',
        sent: false,
        abort: null,
        resolve: resolve,
        reject: reject
      };
      currentReplay = r;
      ready().then(function (mode) {
        if (currentReplay !== r) return;
        if (mode === 'worker') replayInWorker(r);
        else replayInMain(r);
      }).catch(function (err) {
        settleReplay(r, false, unexpectedError(err));
      });
      return promise;
    }

    function generate(config, onEvent) {
      if (currentReplay !== null) cancelReplay();
      if (current !== null) cancel();
      let resolve;
      let reject;
      const promise = new Promise(function (res, rej) {
        resolve = res;
        reject = rej;
      });
      const seedSupplied = safely(function () {
        return config !== null && typeof config === 'object' && config.seed !== undefined &&
          config.seed !== null;
      }, false);
      const startedAt = opt.now();
      const s = {
        id: ++lastSession,
        config: config,
        request: safely(function () { return SG.pipeline.requestIdentity(config); }, null),
        seedSupplied: seedSupplied,
        expected: safely(function () {
          return SG.pipeline.normalizeConfig(
            Object.assign({}, config, { seed: seedSupplied ? config.seed : 0 }));
        }, null),
        checkpoint: null,
        onEvent: onEvent,
        state: 'running',
        sent: false,
        abort: null,
        startedAt: startedAt,
        deadline: startedAt + opt.budgetMs,
        latched: false,
        timer: null,
        resolve: resolve,
        reject: reject
      };
      current = s;
      s.timer = opt.setTimer(function () { onDeadline(s); }, opt.budgetMs);
      start(s);
      return promise;
    }

    function dispose() {
      lifecycle++;
      if (current !== null) cancel();
      if (currentReplay !== null) cancelReplay();
      clearKill();
      if (worker !== null) {
        terminate(worker);
        worker = null;
      }
      spawning = null;
      workerBusy = 0;
      readyPromise = null;
      decided = opt.forceMode === 'main' ? 'main' : null;
      if (ownYield !== null) ownYield.close();
    }

    return {
      generate: generate,
      cancel: cancel,
      replay: replay,
      cancelReplay: cancelReplay,
      ready: ready,
      dispose: dispose,
      get mode() { return decided !== null ? decided : guessMode(opt.workerFactory); }
    };
  }

  let shared = null;

  function sharedClient() {
    if (shared === null) shared = create();
    return shared;
  }

  SG.workerClient = {
    create: create,
    generate: function generate(config, onEvent) { return sharedClient().generate(config, onEvent); },
    cancel: function cancel() { return sharedClient().cancel(); },
    replay: function replay(result, options) { return sharedClient().replay(result, options); },
    cancelReplay: function cancelReplay() { return sharedClient().cancelReplay(); },
    ready: function ready() { return sharedClient().ready(); },
    dispose: function dispose() { if (shared !== null) shared.dispose(); },
    get mode() {
      const client = sharedClient();
      client.ready().catch(noop);
      return client.mode;
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
