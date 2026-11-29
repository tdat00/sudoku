/**
 * Generation pipeline: `SG.pipeline.run(config, emit, budget)` turns a GenerateConfig into a PuzzleResult
 * through seven steps, reported as events: configure, buildModel, fullGrid, extraStructure
 * (`variant.postGenerate`), dig, rate, tune. fullGrid..tune repeat per attempt (a new grid after
 * `retry.difficulty`), dig..tune per dig sample. dig = every removal plus the uniqueness check, rate = rating
 * of the finished puzzle, tune = band check: accept or retry.
 *
 * The restart loop (which grid, which dig sample, which puzzle is closest) lives in `SG.digger.generate`, so
 * the puzzle is the same through the pipeline or by direct calls; `generate` forks the random streams by
 * fixed names ('grid#A', 'extra#A', 'dig#A.T'; this file only adds 'model'). The pipeline owns config, model,
 * step events and timings, variant hooks, warnings, budget and result. The emitter never feeds back into the
 * algorithm, so the puzzle does not depend on `config.trace`.
 *
 * `run` is `runSteps` (a generator that yields at natural boundaries, for schedulers running it in slices:
 * the `SG.workerClient` fallback and the worker) driven to its end, so events, puzzle and budget accounting
 * cannot differ. `toWire` / `fromWire` carry a result across `postMessage`.
 */
(function (root) {
  'use strict';

  const SG = root.SG = root.SG || {};

  const STEPS = ['configure', 'buildModel', 'fullGrid', 'extraStructure', 'dig', 'rate', 'tune'];

  const DEFAULT_DIFFICULTY = 'normal';
  // The attempts of a board of at most `SG.digger.SMALL_BOARD_CELLS` cells, the reference of the size policy
  // `SG.digger.defaultMaxAttempts`; a request without `maxAttempts` takes the number of its own board.
  const DEFAULT_MAX_ATTEMPTS = SG.digger.defaultMaxAttempts(SG.digger.SMALL_BOARD_CELLS);
  const DEFAULT_TRACE = 'summary';
  const GENERATOR_VERSION = 3;
  const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([3]);
  const WIRE_VERSION = 2;
  const LEGACY_WIRE_VERSION = 1;

  function isGeneratorVersion(x) {
    return Number.isInteger(x) && x >= 1;
  }

  function fail(code, args) {
    return new SG.errors.GenerationError(code, args);
  }

  function now() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now() : Date.now();
  }

  function finiteOrNull(x) {
    return x === Infinity ? null : x;
  }

  /** A target as the result and the wire keep it: a finite number (zero included) or null, never a score. */
  function nullableTarget(value) {
    return Number.isFinite(value) ? value : null;
  }

  // GenerateConfig: variantId, difficulty (default 'normal'; a level the variant supports), seed (default
  // random; uint32 once normalised), symbolMode (default: the variant's), symmetry (SG.symmetry.KINDS,
  // default 'rotational180'), digOrder (SG.digger.ORDERS, default 'random'), maxAttempts (full grids tried
  // before settling for the closest puzzle; default by the size of the board: 8 up to 81 cells, 4 up to 144,
  // 2 above, see `SG.digger.defaultMaxAttempts`; an explicit whole number from 1 is used as given), trace
  // ('off' | 'summary' | 'full', default 'summary'), variantOptions (plain data for variant.build),
  // generatorVersion (the version of the search, default `GENERATOR_VERSION`, one of
  // `SUPPORTED_GENERATOR_VERSIONS`; tests and the harness may pass it, the page never does).

  // Normalises and validates a configuration (defaults filled, seed fixed) into plain data that goes into
  // PuzzleResult.config and survives postMessage. Throws GenerationError ('variant.unknown',
  // 'difficulty.unknownLevel', 'difficulty.unsupportedLevel', 'rng.invalidSeed', 'symmetry.unknownKind',
  // 'digger.invalidOption', 'events.invalidVerbosity', 'pipeline.invalidOption').
  function normalizeConfig(config) {
    if (config === null || typeof config !== 'object') {
      throw fail('pipeline.invalidOption', { option: 'config' });
    }
    const def = SG.variants.get(config.variantId);
    const difficulty = config.difficulty !== undefined ? config.difficulty : DEFAULT_DIFFICULTY;
    if (!SG.difficulty.isSupported(difficulty, { variantId: def.id })) {
      throw fail('difficulty.unsupportedLevel', { level: difficulty, variantId: def.id });
    }
    const seed = SG.rng.create(config.seed).seed;

    const symmetry = config.symmetry !== undefined ? config.symmetry
      : SG.difficulty.spec(difficulty, null).symmetryDefault;
    if (SG.symmetry.KINDS.indexOf(symmetry) === -1) {
      throw fail('symmetry.unknownKind', { kind: String(symmetry) });
    }

    const digOrder = config.digOrder !== undefined ? config.digOrder : 'random';
    if (SG.digger.ORDERS.indexOf(digOrder) === -1) {
      throw fail('digger.invalidOption', { option: 'digOrder', value: String(digOrder) });
    }
    const maxAttempts = config.maxAttempts !== undefined ? config.maxAttempts
      : SG.digger.defaultMaxAttempts(SG.variants.cellCountOf(def));
    if (!(Number.isInteger(maxAttempts) && maxAttempts >= 1)) {
      throw fail('digger.invalidOption', { option: 'maxAttempts', value: String(maxAttempts) });
    }
    const trace = config.trace !== undefined ? config.trace : DEFAULT_TRACE;
    if (SG.events.VERBOSITIES.indexOf(trace) === -1) {
      throw fail('events.invalidVerbosity', { verbosity: String(trace) });
    }

    const symbolMode = config.symbolMode !== undefined ? config.symbolMode : def.defaultSymbolMode;
    if (def.symbolModes.indexOf(symbolMode) === -1) {
      throw fail('pipeline.invalidOption', { option: 'symbolMode', value: String(symbolMode) });
    }
    const variantOptions = config.variantOptions !== undefined ? config.variantOptions : {};
    if (variantOptions === null || typeof variantOptions !== 'object' || Array.isArray(variantOptions) ||
        !SG.events.isPlainData(variantOptions)) {
      throw fail('pipeline.invalidOption', { option: 'variantOptions' });
    }
    const generatorVersion = config.generatorVersion !== undefined
      ? config.generatorVersion : GENERATOR_VERSION;
    if (SUPPORTED_GENERATOR_VERSIONS.indexOf(generatorVersion) === -1) {
      throw fail('pipeline.invalidOption', { option: 'generatorVersion', value: String(generatorVersion) });
    }

    return {
      variantId: def.id,
      difficulty: difficulty,
      seed: seed,
      symbolMode: symbolMode,
      symmetry: symmetry,
      digOrder: digOrder,
      maxAttempts: maxAttempts,
      trace: trace,
      variantOptions: JSON.parse(JSON.stringify(variantOptions)),
      generatorVersion: generatorVersion
    };
  }

  // PuzzleResult: model (with the structure `postGenerate` added), givens (0 = empty; a subset of solution),
  // solution, rating (SG.difficulty.rate; rating.level is the achieved level, config.difficulty the requested
  // one), exact (boolean: the digger's verdict for the returned puzzle, the same as the `exact` of the `done`
  // event; never inferred from the level names, and false when absent from a wire), generatorVersion (the
  // version of the search that made it; null for a result read from a version-1 wire: not recorded), timed
  // (true only for a result returned at the time limit; always false from the pipeline), seed, config
  // (normalised; `trace` as applied), timings (ms per step id, all seven keys, summed over
  // attempts and samples), attempts (full grids generated), warnings (i18n keys: 'difficulty.approximate' =
  // closest puzzle returned, 'digger.unsoundTechnique', 'trace.downgraded'), digLog (dig log of
  // SG.digger.generate for the sample that became the puzzle; the UI builds its replay from it, whatever
  // `config.trace` was), work (internal, not part of any exchange format or option: the counters of each
  // attempt, `GeneratedPuzzle.work` of the digger, with its local searches; owned plain data, a copy on the
  // wire, and absent, never zero, when the result comes from a wire or cache entry written before it
  // existed), target (internal, not part of any exchange format: the target of the sample, search or kept
  // candidate the result comes from, `GeneratedPuzzle.target` of the digger: a finite number, zero included,
  // or null. A sample of a finite band draws its own target, so a normal result carries one; it is null for
  // an open band, for a result that comes from a variant's structure search (which has none, even when the
  // samples of the request had targets) and for a wire or cache entry written before the field. It crosses
  // the wire as it is).

  // `emit` is a sink function, an `SG.events` emitter (which decides the verbosity) or null; a sink gets an
  // emitter with verbosity `config.trace`. At 'off' only step start/end, `done` and `error` events are sent.
  // On failure an `error` event is sent and the error rethrown; an unreachable level is not a failure: the
  // closest puzzle is returned with warning 'difficulty.approximate'. This is `runSteps` driven to its end
  // without yielding. Throws the errors of `normalizeConfig`, 'digger.unknownStrategy', 'budget.exceeded',
  // 'budget.cancelled'.
  function run(config, emit, budget) {
    return SG.budget.drive(runSteps(config, emit, budget, { cooperative: false }));
  }

  // Resumable form of `run`: a generator returning the PuzzleResult, so a scheduler can run generation in
  // slices:
  //     const steps = SG.pipeline.runSteps(config, sink, budget, { now: clock.now });
  //     for (let s = steps.next(); !s.done; s = steps.next()) { ... if (timeIsUp) await yieldToUI(); }
  // Yields (a bare `yield`) after every pipeline step and, inside the dig, after each oracle call or rated
  // candidate (see `SG.digger.generateSteps` for the granularity limits). Events, random draws, budget
  // accounting and result are those of `run`. Errors are thrown from the `.next()` that reaches them, after
  // the `error` event. To give up, stop calling `.next()` (and call `.return()`): no event is sent. Do not
  // resume it from two callers; the engine is not re-entrant per model, so nothing may solve the model being
  // generated between slices (the sink should only collect events).
  // To keep the time between slices out of the run, pass `budget` and `now` from an active clock
  // (`SG.budget.createClock`) that the scheduler resumes before and pauses after each slice. options: now
  // (clock of event times, step timings and elapsed time; default performance.now), cooperative (default
  // true; false = never yield), metricIntervalMs (throttle of `metric` events, default 50 ms of `now`),
  // onCheckpoint (a function, else 'pipeline.invalidOption': it gets `{ quality, origin, result }` for every
  // completely rated, unique candidate of the run, `result` an owned PuzzleResult-shaped copy without
  // timings and work; see `SG.digger.generate` and `compareCheckpoints`; it changes nothing of the run).
  function* runSteps(config, emit, budget, options) {
    options = options || {};
    const clock = typeof options.now === 'function' ? options.now : now;
    const coop = options.cooperative !== false;
    const startedAt = clock();
    const owned = !(emit && emit.isEmitter === true);
    const known = config && SG.events.VERBOSITIES.indexOf(config.trace) !== -1;
    const wanted = known ? config.trace : DEFAULT_TRACE;
    const em = owned ? SG.events.createEmitter(wanted, typeof emit === 'function' ? emit : null, {
      now: clock,
      metricIntervalMs: options.metricIntervalMs
    }) : emit;
    const limit = budget || null;
    const stage = SG.digger.createStageSteps(em, { budget: limit, now: clock, cooperative: coop });
    try {
      const onCheckpoint = options.onCheckpoint;
      if (onCheckpoint !== undefined && typeof onCheckpoint !== 'function') {
        throw fail('pipeline.invalidOption', { option: 'onCheckpoint', value: String(onCheckpoint) });
      }
      return yield* executeSteps(config, em, owned, limit, stage, startedAt, clock, coop, onCheckpoint);
    } catch (err) {
      em.error(stage.current || 'pipeline', err);
      throw err;
    }
  }

  function* executeSteps(config, em, owned, budget, stage, startedAt, clock, coop, onCheckpoint) {
    const warnings = [];
    let cfg = null;
    let def = null;
    let strategy = null;

    yield* stage('configure', {}, function configureStep() {
      cfg = normalizeConfig(config);
      def = SG.variants.get(cfg.variantId);
      strategy = SG.digger.getStrategy(def.digStrategy || 'cells');
      em.step('configure', 'progress', 'configure.config', {
        variantId: cfg.variantId,
        difficulty: cfg.difficulty,
        seed: cfg.seed,
        symbolMode: cfg.symbolMode,
        symmetry: cfg.symmetry,
        digOrder: cfg.digOrder,
        maxAttempts: cfg.maxAttempts,
        trace: cfg.trace
      });
    });

    const rng = SG.rng.create(cfg.seed);
    let model = null;

    yield* stage('buildModel', { variantId: cfg.variantId }, function buildStep(scope) {
      model = def.build(cfg.variantOptions, rng.fork('model'));
      if (model === null || typeof model !== 'object' || !(model.cellCount >= 1)) {
        throw fail('pipeline.invalidModel', { variantId: cfg.variantId });
      }
      em.step('buildModel', 'progress', 'buildModel.model', {
        variantId: cfg.variantId,
        cellCount: model.cellCount,
        digits: model.digits,
        rows: model.layout.rows,
        cols: model.layout.cols,
        units: model.units.length,
        cages: model.cages.length,
        inequalities: model.inequalities.length
      });
      const spec = SG.difficulty.spec(cfg.difficulty, model);
      em.step('buildModel', 'progress', 'buildModel.spec', {
        level: cfg.difficulty,
        scoreMin: spec.min,
        scoreMax: finiteOrNull(spec.max),
        minClues: spec.minClues,
        maxClues: spec.maxClues,
        minCluesPerUnit: spec.minCluesPerUnit,
        techniques: spec.allowedTechniques.length
      });
      // A full trace of a huge board (Samurai) would be hundreds of thousands of events.
      if (owned && em.verbosity === 'full' && model.cellCount > pipeline.FULL_TRACE_MAX_CELLS) {
        em.step('buildModel', 'progress', 'buildModel.traceDowngraded',
          { requested: 'full', applied: 'summary', cellCount: model.cellCount });
        em.setVerbosity('summary');
        cfg.trace = 'summary';
        warnings.push('trace.downgraded');
      }
      scope.metrics = { cells: model.cellCount, units: model.units.length };
    });

    const digOptions = {
      symmetry: cfg.symmetry,
      order: cfg.digOrder,
      maxAttempts: cfg.maxAttempts,
      budget: budget,
      emit: em,
      stage: stage,
      cooperative: coop,
      postGenerate: typeof def.postGenerate === 'function' ? def.postGenerate : null,
      strategy: strategy,
      strategyId: def.digStrategy || 'cells',
      generatorVersion: cfg.generatorVersion
    };
    if (onCheckpoint !== undefined) {
      digOptions.onCheckpoint = function (cp) {
        onCheckpoint({
          quality: cp.quality,
          origin: { attempt: cp.attempt, sourceRank: cp.sourceRank, ordinal: cp.ordinal },
          result: {
            model: cp.puzzle.model,
            givens: cp.puzzle.givens,
            solution: cp.puzzle.solution,
            rating: cp.puzzle.rating,
            exact: cp.puzzle.exact,
            generatorVersion: cfg.generatorVersion,
            timed: false,
            seed: cfg.seed,
            config: JSON.parse(JSON.stringify(cfg)),
            timings: undefined,
            attempts: cp.attempt,
            warnings: warnings.concat(cp.puzzle.warnings),
            digLog: cp.puzzle.log,
            work: undefined,
            target: cp.puzzle.target
          }
        });
      };
    }
    const puzzle = yield* SG.digger.generateSteps(model, cfg.difficulty, rng, digOptions);

    const elapsedMs = clock() - startedAt;
    const result = {
      model: puzzle.model,
      givens: puzzle.givens,
      solution: puzzle.solution,
      rating: puzzle.rating,
      exact: puzzle.exact === true,
      generatorVersion: cfg.generatorVersion,
      timed: false,
      seed: cfg.seed,
      config: cfg,
      timings: Object.assign({}, stage.timings),
      attempts: puzzle.attempts,
      warnings: warnings.concat(puzzle.warnings),
      digLog: puzzle.log,
      work: puzzle.work,
      target: nullableTarget(puzzle.target)
    };
    em.done({
      requested: cfg.difficulty,
      achieved: puzzle.achieved,
      exact: result.exact,
      attempts: puzzle.attempts,
      clues: puzzle.clues,
      seed: cfg.seed,
      warnings: result.warnings.slice()
    }, { clues: puzzle.clues, attempts: puzzle.attempts, score: puzzle.rating.score, elapsedMs: elapsedMs });
    return result;
  }

  function modelToWire(model) {
    const layout = model.layout;
    return {
      variantId: model.variantId,
      cellCount: model.cellCount,
      digits: model.digits,
      units: Array.from(model.units),
      unitMeta: Array.from(model.unitMeta, function (meta) { return Object.assign({}, meta); }),
      cages: Array.from(model.cages, function (cage) {
        return { cells: cage.cells, sum: cage.sum, distinct: cage.distinct };
      }),
      inequalities: Array.from(model.inequalities, function (sign) { return { a: sign.a, b: sign.b }; }),
      layout: {
        rows: layout.rows,
        cols: layout.cols,
        cellRow: layout.cellRow,
        cellCol: layout.cellCol,
        cellRegion: layout.cellRegion,
        overlays: Array.from(layout.overlays, function (o) { return { kind: o.kind, cells: o.cells }; }),
        subGrids: Array.from(layout.subGrids, function (g) {
          return { gridIndex: g.gridIndex, originRow: g.originRow, originCol: g.originCol };
        })
      },
      symbols: { mode: model.symbols.mode, labels: Array.from(model.symbols.labels) },
      fixedCells: model.fixedCells
    };
  }

  // The owned copy of the work of a result or a wire (`SG.digger.copyWork`), or undefined when there is none
  // or it is not of that shape: unavailable, never read as zero.
  function workCopy(work) {
    const copy = SG.digger.copyWork(work);
    return copy === null ? undefined : copy;
  }

  // The PuzzleResult as data that survives postMessage and nothing else: the model is reduced to what
  // `SG.model.create` needs (`cellUnits` and `peers` are derived and stay behind). Typed arrays are shared,
  // not copied; the clone `postMessage` makes is the copy. Wire version 2 carries `generatorVersion`, `timed`
  // and an own boolean `exact`; a result without a recorded generator version (read from a version-1 wire) is
  // written as that version-1 wire, so legacy data round-trips unchanged. The internal
  // `work` crosses as a fresh copy of its counters, and is left out when the result has none. `target` always
  // crosses, a finite number (zero included) or null.
  function toWire(result) {
    const legacy = !isGeneratorVersion(result.generatorVersion);
    const wire = legacy ? { v: LEGACY_WIRE_VERSION } : {
      v: WIRE_VERSION,
      generatorVersion: result.generatorVersion,
      timed: result.timed === true
    };
    wire.model = modelToWire(result.model);
    wire.givens = result.givens;
    wire.solution = result.solution;
    wire.rating = result.rating;
    wire.exact = result.exact === true;
    wire.seed = result.seed;
    wire.config = result.config;
    wire.timings = result.timings;
    wire.attempts = result.attempts;
    wire.warnings = result.warnings;
    wire.digLog = result.digLog;
    wire.target = nullableTarget(result.target);
    const work = workCopy(result.work);
    if (work !== undefined) wire.work = work;
    return wire;
  }

  // Rebuilds a PuzzleResult from `toWire` data on the receiving thread. The model is created anew with
  // `SG.model.create` and the lazy propagation extensions are switched on (`SG.comboTable.enablePropagation`
  // for cages, `SG.ineq.ensureExtension` for signs): without them `SG.dfs` would ignore cage sums and signs
  // and count solutions of a different puzzle. Per-model side data the variants keep in WeakMaps (layout
  // report, sign scope, build notes) does not cross; the UI does not read it. Version 2 is read strictly:
  // `generatorVersion` (an integer of at least 1), `timed` (a boolean) and an own boolean `exact` are
  // required, else 'unexpected'. Version 1 is read by an explicit legacy branch: an absent `exact` is false
  // (true only for a wire that says `exact === true`, never rebuilt from matching level names), `timed` is
  // false and `generatorVersion` is null (not recorded). Any other version throws 'unexpected'. `work`
  // is a copy of the wire's, or undefined for a wire without it (or with a malformed one): never zero work.
  // `target` is the wire's finite number, zero included, and null for an absent or any other value (a wire
  // from before the field): never a midpoint of the band and never inferred from the score.
  function fromWire(wire) {
    if (wire === null || typeof wire !== 'object' || !wire.model) {
      throw fail('unexpected', { message: 'unsupported result format' });
    }
    let generatorVersion = null;
    let timed = false;
    if (wire.v === WIRE_VERSION) {
      if (!isGeneratorVersion(wire.generatorVersion)) {
        throw fail('unexpected', { message: 'invalid result wire: generatorVersion' });
      }
      if (typeof wire.timed !== 'boolean') {
        throw fail('unexpected', { message: 'invalid result wire: timed' });
      }
      if (!Object.prototype.hasOwnProperty.call(wire, 'exact') || typeof wire.exact !== 'boolean') {
        throw fail('unexpected', { message: 'invalid result wire: exact' });
      }
      generatorVersion = wire.generatorVersion;
      timed = wire.timed;
    } else if (wire.v !== LEGACY_WIRE_VERSION) {
      throw fail('unexpected', { message: 'unsupported result format' });
    }
    const model = SG.model.create(wire.model);
    if (model.cages.length > 0 && SG.comboTable) SG.comboTable.enablePropagation(model.variantId);
    if (model.inequalities.length > 0 && SG.ineq) SG.ineq.ensureExtension();
    return {
      model: model,
      givens: wire.givens,
      solution: wire.solution,
      rating: wire.rating,
      exact: wire.exact === true,
      generatorVersion: generatorVersion,
      timed: timed,
      seed: wire.seed,
      config: wire.config,
      timings: wire.timings,
      attempts: wire.attempts,
      warnings: wire.warnings,
      digLog: Array.isArray(wire.digLog) ? wire.digLog : undefined,
      work: workCopy(wire.work),
      target: nullableTarget(wire.target)
    };
  }

  // Orders two checkpoints (`{ quality, origin: { attempt, sourceRank, ordinal } }`): a negative number when
  // `a` is better (lower quality first, then attempt, source rank and ordinal), 0 when equal.
  function compareCheckpoints(a, b) {
    if (a.quality !== b.quality) return a.quality - b.quality;
    if (a.origin.attempt !== b.origin.attempt) return a.origin.attempt - b.origin.attempt;
    if (a.origin.sourceRank !== b.origin.sourceRank) return a.origin.sourceRank - b.origin.sourceRank;
    return a.origin.ordinal - b.origin.ordinal;
  }

  // The identity of a request: the canonical JSON of the configuration as the client sent it (object keys
  // sorted, array order kept), so a supplied seed is part of it and nothing is drawn. Null for data without a
  // canonical form (a function, a symbol, a bigint, a cycle); it never throws.
  function requestIdentity(config) {
    try {
      return canonical(config, []);
    } catch (err) {
      return null;
    }
  }

  function canonical(value, path) {
    if (value === undefined || value === null) return 'null';
    const type = typeof value;
    if (type === 'boolean' || type === 'string') return JSON.stringify(value);
    if (type === 'number') {
      return JSON.stringify(Number.isFinite(value) ? value : String(value));
    }
    if (type !== 'object') throw new TypeError('no canonical form');
    if (path.indexOf(value) !== -1) throw new TypeError('cycle');
    path.push(value);
    let text;
    if (Array.isArray(value) || ArrayBuffer.isView(value)) {
      const items = [];
      for (let i = 0; i < value.length; i++) items.push(canonical(value[i], path));
      text = '[' + items.join(',') + ']';
    } else {
      const parts = [];
      Object.keys(value).sort().forEach(function (key) {
        if (value[key] !== undefined) parts.push(JSON.stringify(key) + ':' + canonical(value[key], path));
      });
      text = '{' + parts.join(',') + '}';
    }
    path.pop();
    return text;
  }

  const pipeline = {
    STEPS: STEPS,
    DEFAULT_MAX_ATTEMPTS: DEFAULT_MAX_ATTEMPTS,
    /** A 'full' trace is downgraded to 'summary' for boards with more cells than this. */
    FULL_TRACE_MAX_CELLS: 300,
    GENERATOR_VERSION: GENERATOR_VERSION,
    SUPPORTED_GENERATOR_VERSIONS: SUPPORTED_GENERATOR_VERSIONS,
    WIRE_VERSION: WIRE_VERSION,
    normalizeConfig: normalizeConfig,
    run: run,
    runSteps: runSteps,
    compareCheckpoints: compareCheckpoints,
    requestIdentity: requestIdentity,
    toWire: toWire,
    fromWire: fromWire
  };

  SG.pipeline = pipeline;
})(typeof self !== 'undefined' ? self : globalThis);
