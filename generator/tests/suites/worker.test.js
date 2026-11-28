// The resumable pipeline, the generation worker and the generation client (design.md 9.3):
//
//  - core: `SG.pipeline.runSteps` / `SG.digger.generateSteps` give the same events and the same puzzle as the
//    synchronous `run` / `generate`, whatever the size of the slices; the active clock; the wire format that
//    carries a result across `postMessage` (the model is rebuilt and the lazy extensions are switched on)
//  - the Killer cage layout (`postGenerate.steps`) and the Greater-Than sign dig (`digSigns` with
//    `cooperative`) are sliced: same events and results, and no slice longer than one layout search / a few
//    thousand nodes (counted with the budget, not timed)
//  - the client against fake workers: handshake, protocol, batching, cancellation, overlapping runs, session
//    isolation, errors, fallback to the main thread, dispose
//  - the real js/worker/gen.worker.js in a vm context behind a fake Worker (Node only): the same files in the
//    same order as SOURCE_FILES, batching, cancellation, results identical to the main thread mode
//  - the main thread mode with a fake scheduler: slices, cancellation at a slice boundary, active time
(function () {
  'use strict';

  var root = typeof self !== 'undefined' ? self : globalThis;
  var SG = root.SG;
  var P = SG.pipeline;
  var D = SG.digger;
  var node = SG.test.node;
  var SLOW = 120000;
  var CLIENT = SG.workerClient;

  function tick() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /** Resolves when `predicate()` holds; rejects after `ms` (default 4 s). */
  function until(predicate, ms) {
    var limit = Date.now() + (ms || 4000);
    return new Promise(function (resolve, reject) {
      (function poll() {
        if (predicate()) resolve();
        else if (Date.now() > limit) reject(new Error('condition not reached: ' + predicate));
        else setTimeout(poll, 1);
      })();
    });
  }

  /** The error of a promise that must reject (a handler is attached at once: no unhandled rejection). */
  function failure(promise) {
    return promise.then(function () {
      throw new Error('expected a rejection');
    }, function (err) { return err; });
  }

  function expectCode(err, code) {
    expect(err instanceof SG.errors.GenerationError).toBe(true);
    expect(err.code).toBe(code);
    return err;
  }

  function tickingClock(step) {
    var t = 0;
    return function () { t += step; return t; };
  }

  function cfg(extra) {
    return Object.assign({ variantId: 'classic9', difficulty: 'normal', seed: 1, trace: 'summary' }, extra);
  }

  // MS18c: qualification hides some levels of these fixed requests (Killer Hard and Master, diagonalX and Hyper
  // Easy): the variant offers the level for the length of the call only, and the exact array is put back in
  // `finally`. A stepper is driven to its end inside the call.
  function asRequested(variantId, level, fn) {
    return SG.fixtures.toolRecords.withRequestedLevel(variantId, level, fn).value;
  }

  /** Events without time stamps, sequence numbers, time throttled `metric` events and the elapsed time. */
  function shape(events) {
    return events.filter(function (e) { return e.type !== 'metric'; }).map(function (e) {
      var copy = Object.assign({}, e);
      delete copy.t;
      delete copy.seq;
      if (copy.metrics && copy.metrics.elapsedMs !== undefined) {
        copy.metrics = Object.assign({}, copy.metrics, { elapsedMs: 0 });
      }
      return copy;
    });
  }

  function runSync(config) {
    var events = [];
    var result = asRequested(config.variantId, config.difficulty, function () {
      return P.run(config, function (e) { events.push(e); });
    });
    return { result: result, events: events };
  }

  /** Runs the stepper `size` steps per slice; returns { result, events, yields }. */
  function runSliced(config, size, extra) {
    return asRequested(config.variantId, config.difficulty, function () {
      var events = [];
      var options = Object.assign({ cooperative: true }, extra);
      var steps = P.runSteps(config, function (e) { events.push(e); }, null, options);
      var yields = 0;
      var step;
      for (;;) {
        for (var i = 0; i < size; i++) {
          step = steps.next();
          if (step.done) break;
          yields++;
        }
        if (step.done) break;
      }
      return { result: step.value, events: events, yields: yields };
    });
  }

  function expectSameResult(a, b) {
    expect(a.givens).toEqual(b.givens);
    expect(a.solution).toEqual(b.solution);
    expect(a.rating).toEqual(b.rating);
    expect(typeof a.exact).toBe('boolean');
    expect(a.exact).toBe(b.exact);
    expect(a.seed).toBe(b.seed);
    expect(a.config).toEqual(b.config);
    expect(a.attempts).toBe(b.attempts);
    expect(a.warnings).toEqual(b.warnings);
    expect(a.model).toEqual(b.model);
    expect(a.work).toEqual(b.work);
    expect(a.target).toBe(b.target);
    expect(Object.keys(a.timings)).toEqual(Object.keys(b.timings));
  }

  var CASES = [
    { variantId: 'classic4', difficulty: 'veryEasy', seed: 1, trace: 'full' },
    { variantId: 'classic9', difficulty: 'normal', seed: 7, trace: 'summary' },
    { variantId: 'classic9', difficulty: 'hard', seed: 3, trace: 'off' },
    { variantId: 'classic9', difficulty: 'master', seed: 11, trace: 'summary', maxAttempts: 1 },
    { variantId: 'classic9', difficulty: 'nightmare', seed: 42, trace: 'summary', maxAttempts: 1 },
    { variantId: 'killer', difficulty: 'easy', seed: 2, trace: 'summary' },
    { variantId: 'greaterThan', difficulty: 'easy', seed: 5, trace: 'summary' },
    { variantId: 'jigsaw9', difficulty: 'normal', seed: 4, trace: 'summary' },
    { variantId: 'mega12', difficulty: 'normal', seed: 1, trace: 'summary' },
    { variantId: 'wordoku', difficulty: 'easy', seed: 9, trace: 'summary',
      variantOptions: { language: 'vi' } },
    { variantId: 'samurai', difficulty: 'veryEasy', seed: 2, trace: 'full' },
    { variantId: 'diagonalX', difficulty: 'master', seed: 6, trace: 'summary' }
  ];

  function caseName(c) {
    return c.variantId + '/' + c.difficulty + ' seed ' + c.seed + ' trace ' + c.trace;
  }

  describe('SG.budget: active clock and stepper helpers', function () {
    it('createClock counts only while it runs', function () {
      var raw = 100;
      var clock = SG.budget.createClock(function () { return raw; });
      expect(clock.now()).toBe(0);
      expect(clock.running).toBe(false);
      raw = 150;
      expect(clock.now()).toBe(0);
      clock.resume();
      raw = 170;
      expect(clock.now()).toBe(20);
      expect(clock.running).toBe(true);
      clock.resume();
      raw = 180;
      clock.pause();
      expect(clock.now()).toBe(30);
      raw = 100000;
      expect(clock.now()).toBe(30);
      clock.pause();
      clock.resume();
      raw = 100005;
      expect(clock.now()).toBe(35);
    });

    it('drive runs a stepper to its end and returns its value; other values pass through', function () {
      function* three() {
        yield 1;
        yield 2;
        return 'end';
      }
      expect(SG.budget.drive(three())).toBe('end');
      expect(SG.budget.drive(7)).toBe(7);
      expect(SG.budget.isSteps(three())).toBe(true);
      expect(SG.budget.isSteps({ givens: [] })).toBe(false);
      expect(SG.budget.isSteps(null)).toBe(false);
      expect(SG.budget.isSteps([1, 2])).toBe(false);
    });
  });

  describe('SG.pipeline.runSteps: the same run as SG.pipeline.run', function () {
    CASES.forEach(function (c) {
      it(caseName(c) + ': slices of 1 step, of 25 steps and run() give one puzzle and trace', function () {
        var sync = runSync(c);
        var one = runSliced(c, 1);
        var many = runSliced(c, 25);
        expectSameResult(one.result, sync.result);
        expectSameResult(many.result, sync.result);
        expect(shape(one.events)).toEqual(shape(sync.events));
        expect(shape(many.events)).toEqual(shape(sync.events));
        // It really was sliced: more yields than the seven steps.
        expect(one.yields).toBeGreaterThan(6);
      }, SLOW);
    });

    it('with a deterministic clock even the time stamps and the metric events are identical', function () {
      ['classic9', 'killer', 'jigsaw9'].forEach(function (variantId) {
        var c = cfg({ variantId: variantId, difficulty: 'normal', seed: 21 });
        var straight = runSliced(c, 1e9, { now: tickingClock(1), cooperative: false });
        var sliced = runSliced(c, 1, { now: tickingClock(1) });
        expect(sliced.events).toEqual(straight.events);
        expect(sliced.result.timings).toEqual(straight.result.timings);
        expect(straight.events.filter(function (e) { return e.type === 'metric'; }).length)
          .toBeGreaterThan(0);
      });
    }, SLOW);

    it('cooperative: false never yields', function () {
      var steps = P.runSteps(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }), null, null,
        { cooperative: false });
      var first = steps.next();
      expect(first.done).toBe(true);
      expect(first.value.givens.length).toBe(16);
    });

    it('abandoning a run with return() stops it quietly: no error event, nothing more happens', function () {
      var events = [];
      var steps = P.runSteps(cfg(), function (e) { events.push(e); }, null, {});
      for (var i = 0; i < 40; i++) steps.next();
      var seen = events.length;
      expect(seen).toBeGreaterThan(3);
      expect(steps.return('stop').done).toBe(true);
      expect(steps.next().done).toBe(true);
      expect(events.length).toBe(seen);
      expect(events.some(function (e) { return e.type === 'error' || e.type === 'done'; })).toBe(false);
    });

    it('an error comes out of the next() that reaches it, after its error event, as from run()', function () {
      var events = [];
      var budget = SG.budget.create({ nodes: 30 });
      var steps = P.runSteps(cfg({ difficulty: 'nightmare', seed: 5 }), function (e) { events.push(e); },
        budget);
      var thrown = null;
      try {
        for (var i = 0; i < 1e6; i++) if (steps.next().done) break;
      } catch (err) {
        thrown = err;
      }
      expectCode(thrown, 'budget.exceeded');
      expect(events[events.length - 1].type).toBe('error');
      expect(events[events.length - 1].i18nKey).toBe('error.budget.exceeded');
      var plain = null;
      try {
        P.run(cfg({ difficulty: 'nightmare', seed: 5 }), null, SG.budget.create({ nodes: 30 }));
      } catch (err) {
        plain = err;
      }
      expectCode(plain, 'budget.exceeded');
    });

    it('an invalid configuration throws from the first next(), with its error event', function () {
      var events = [];
      var steps = P.runSteps({ variantId: 'nope' }, function (e) { events.push(e); });
      var thrown = null;
      try {
        steps.next();
      } catch (err) {
        thrown = err;
      }
      expectCode(thrown, 'variant.unknown');
      expect(events.filter(function (e) { return e.type === 'error'; })).toHaveLength(1);
    });

    it('time given away between slices is charged to nothing: timings, event times, time limit', function () {
      var offset = 0;
      var clock = SG.budget.createClock(function () { return performance.now() + offset; });
      var budget = SG.budget.create({ ms: 5000, now: clock.now });
      var events = [];
      var steps = P.runSteps(cfg({ variantId: 'killer', difficulty: 'normal', seed: 2 }),
        function (e) { events.push(e); }, budget, { now: clock.now });
      var step;
      var slices = 0;
      for (;;) {
        clock.resume();
        step = steps.next();
        clock.pause();
        if (step.done) break;
        slices++;
        offset += 1e6;
      }
      expect(slices).toBeGreaterThan(50);
      var total = 0;
      Object.keys(step.value.timings).forEach(function (id) { total += step.value.timings[id]; });
      expect(total).toBeLessThan(5000);
      var last = events[events.length - 1];
      expect(last.type).toBe('done');
      expect(last.t).toBeLessThan(5000);
      expect(budget.isCancelled).toBe(false);
    }, SLOW);
  });

  describe('SG.digger: resumable forms', function () {
    it('generate(), generateSteps() and a plain stage runner (the old `stage` option) agree', function () {
      var model = SG.variants.get('classic9').build({}, null);
      var spec = { cooperative: false };
      function options(extra) {
        return Object.assign({ maxAttempts: 3 }, spec, extra);
      }
      var plainEvents = [];
      var plainEmitter = SG.events.createEmitter('summary', function (e) { plainEvents.push(e); },
        { now: tickingClock(1) });
      var viaStage = D.generate(model, 'normal', SG.rng.create(31), options({
        emit: plainEmitter, stage: SG.events.createStageRunner(plainEmitter, { now: tickingClock(1) })
      }));
      var direct = D.generate(model, 'normal', SG.rng.create(31), options({}));
      var stepped = SG.budget.drive(D.generateSteps(model, 'normal', SG.rng.create(31),
        options({ cooperative: true })));
      expect(viaStage.givens).toEqual(direct.givens);
      expect(stepped.givens).toEqual(direct.givens);
      expect(stepped.rating).toEqual(direct.rating);
      expect(stepped.samples).toBe(direct.samples);
      expect(plainEvents.length).toBeGreaterThan(10);
    });

    it('digStage returns the result, and with `cooperative` the generator of it', function () {
      var model = SG.variants.get('classic9').build({}, null);
      var solution = SG.fullGrid.generate(model, SG.rng.create(3), null);
      var plain = D.digStage(model, solution, 'normal', SG.rng.create(4), {});
      expect(SG.budget.isSteps(plain)).toBe(false);
      expect(plain.givens.length).toBe(81);
      var steps = D.digStage(model, solution, 'normal', SG.rng.create(4), { cooperative: true });
      expect(SG.budget.isSteps(steps)).toBe(true);
      var yields = 0;
      var step;
      while (!(step = steps.next()).done) yields++;
      expect(yields).toBeGreaterThan(20);
      expect(step.value.givens).toEqual(plain.givens);
      expect(step.value.clues).toBe(plain.clues);
    });

    it('a variant hook with a resumable twin (hook.steps) is sliced when cooperating', function () {
      var model = SG.variants.get('classic9').build({}, null);
      var calls = { steps: 0, plain: 0 };
      function hook() {
        calls.plain++;
        return undefined;
      }
      hook.steps = function* () {
        calls.steps++;
        for (var i = 0; i < 5; i++) yield;
        return undefined;
      };
      function run(cooperative) {
        var steps = D.generateSteps(model, 'easy', SG.rng.create(17),
          { cooperative: cooperative, postGenerate: hook, maxAttempts: 2 });
        var yields = 0;
        var step;
        while (!(step = steps.next()).done) yields++;
        return { puzzle: step.value, yields: yields };
      }
      var sliced = run(true);
      var whole = run(false);
      expect(calls.steps).toBeGreaterThan(0);
      expect(calls.plain).toBeGreaterThan(0);
      expect(whole.yields).toBe(0);
      expect(sliced.yields).toBeGreaterThan(5 * calls.steps);
      expect(sliced.puzzle.givens).toEqual(whole.puzzle.givens);
    });

    it('a strategy that wraps digStage (the Killer one) is sliced inside the dig; one that does not is not',
      function () {
        var killer = runSliced(cfg({ variantId: 'killer', difficulty: 'hard', seed: 3 }), 1);
        // One sample of a Killer dig is hundreds of oracle calls and candidates, not a handful of steps.
        expect(killer.yields).toBeGreaterThan(100);
        var model = SG.variants.get('classic9').build({}, null);
        var solution = SG.fullGrid.generate(model, SG.rng.create(3), null);
        function atOnce(m, s, level, rng, options) {
          return D.digStage(m, s, level, rng, Object.assign({}, options, { cooperative: false }));
        }
        var steps = D.digLevelSteps(model, solution, 'normal', SG.rng.create(9),
          { cooperative: true, strategy: atOnce });
        var yields = 0;
        while (!steps.next().done) yields++;
        // Only the boundaries of its three steps are left.
        expect(yields).toBeLessThan(6);
      }, SLOW);
  });

  describe('Resumable variant work: Killer layout and Greater-Than sign dig', function () {
    // Seeds picked for the work they need: the Killer ones repair the layout (split / merge / reveal),
    // the Greater-Than ones run several rounds of the sign dig. The Killer puzzles of these seeds are in the
    // band but need no technique of the level, so a full run would search on for all eight attempts: one
    // attempt (the one that repairs the layout) is the work these checks are about.
    var SLICED = [
      { variantId: 'killer', difficulty: 'hard', seed: 5, trace: 'full', maxAttempts: 1 },
      { variantId: 'killer', difficulty: 'master', seed: 2, trace: 'summary', maxAttempts: 1 },
      { variantId: 'greaterThan', difficulty: 'hard', seed: 3, trace: 'full' },
      { variantId: 'greaterThan', difficulty: 'master', seed: 2, trace: 'summary' }
    ];
    /** A search of the layout check is cut off at this many nodes (ANALYSIS_NODES of killer.js). */
    var ANALYSIS_NODES = 30000;

    /** What the pipeline hands the hooks of a variant on its first attempt (same streams, same grid). */
    function firstAttempt(variantId, level, seed) {
      var def = SG.variants.get(variantId);
      var master = SG.rng.create(seed);
      var model = def.build({}, master.fork('model'));
      var solution = SG.fullGrid.generate(model, master.fork('grid#1'), null);
      return {
        model: model,
        solution: solution,
        rng: master.fork('extra#1'),
        level: level,
        spec: asRequested(variantId, level, function () { return SG.difficulty.spec(level, model); }),
        attempt: 1,
        budget: null,
        emit: null,
        variantId: variantId
      };
    }

    function count(steps) {
      var yields = 0;
      var step;
      while (!(step = steps.next()).done) yields++;
      return { value: step.value, yields: yields };
    }

    /**
     * Runs the stepper with a counting budget and returns, per pipeline step, the most budget nodes (search
     * nodes, propagation and solver steps) that one slice spent, and how many slices there were. The slice
     * belongs to the step that is current when it ends. Nodes are the proxy for time: deterministic, and
     * about 2.5 microseconds each in the layout searches.
     */
    function sliceWork(config) {
      return asRequested(config.variantId, config.difficulty, function () {
        var budget = SG.budget.create({});
        var current = null;
        var steps = P.runSteps(config, function (e) {
          if (e.stepId) current = e.stepId;
        }, budget, { cooperative: true });
        var longest = {};
        var slices = {};
        var spent = 0;
        var step;
        do {
          step = steps.next();
          var used = budget.nodes - spent;
          spent = budget.nodes;
          longest[current] = Math.max(longest[current] || 0, used);
          slices[current] = (slices[current] || 0) + 1;
        } while (!step.done);
        return { longest: longest, slices: slices };
      });
    }

    SLICED.forEach(function (c) {
      it(caseName(c) + ': slices of 1 step, of 25 steps and run() give one puzzle and trace', function () {
        var sync = runSync(c);
        var one = runSliced(c, 1);
        var many = runSliced(c, 25);
        expectSameResult(one.result, sync.result);
        expectSameResult(many.result, sync.result);
        expect(shape(one.events)).toEqual(shape(sync.events));
        expect(shape(many.events)).toEqual(shape(sync.events));
        if (c.variantId === 'killer') {
          var info = SG.killer.layoutInfo(sync.result.model);
          expect(info.repairs.length).toBeGreaterThan(0);
          expect(SG.killer.layoutInfo(one.result.model)).toEqual(info);
          expect(SG.killer.layoutInfo(many.result.model)).toEqual(info);
        }
      }, SLOW);
    });

    it('the Killer hook has a resumable twin: same layout, same repair record, many yields', function () {
      var hook = SG.variants.get('killer').postGenerate;
      expect(typeof hook.steps).toBe('function');
      var plain = hook(firstAttempt('killer', 'hard', 5));
      var stepped = count(hook.steps(firstAttempt('killer', 'hard', 5)));
      expect(stepped.value.cages).toEqual(plain.cages);
      expect(stepped.value.layout.overlays).toEqual(plain.layout.overlays);
      expect(SG.killer.layoutInfo(stepped.value)).toEqual(SG.killer.layoutInfo(plain));
      expect(SG.killer.layoutInfo(plain).repairs.length).toBeGreaterThan(5);
      expect(stepped.yields).toBeGreaterThan(20);
    }, SLOW);

    it('the Killer layout of a level that skips the check is one piece with a single yield', function () {
      var hook = SG.variants.get('killer').postGenerate;
      var plain = hook(firstAttempt('killer', 'normal', 5));
      var stepped = count(hook.steps(firstAttempt('killer', 'normal', 5)));
      expect(stepped.value.cages).toEqual(plain.cages);
      expect(stepped.yields).toBeLessThan(3);
    });

    it('the sign dig returns the result, and with `cooperative` the generator of it', function () {
      var ctx = firstAttempt('greaterThan', 'hard', 3);
      var model = SG.variants.get('greaterThan').postGenerate(ctx);
      function dig(extra) {
        return SG.greaterThan.digSigns(model, ctx.solution, 'hard', SG.rng.create(8),
          Object.assign({ spec: ctx.spec }, extra));
      }
      var plain = dig({});
      expect(SG.budget.isSteps(plain)).toBe(false);
      var steps = dig({ cooperative: true });
      expect(SG.budget.isSteps(steps)).toBe(true);
      var stepped = count(steps);
      expect(stepped.yields).toBeGreaterThan(50);
      expect(stepped.value.givens).toEqual(plain.givens);
      expect(stepped.value.clues).toBe(plain.clues);
      expect(stepped.value.stats).toEqual(plain.stats);
      expect(stepped.value.model.inequalities).toEqual(plain.model.inequalities);
    }, SLOW);

    it('one slice of the Killer layout never exceeds one search of its check',
      function () {
        [SLICED[0], SLICED[1]].forEach(function (c) {
          var work = sliceWork(c);
          // The whole layout of an attempt is 80 000 to 160 000 nodes.
          expect(work.longest.extraStructure).toBeLessThan(ANALYSIS_NODES + 1000);
          expect(work.slices.extraStructure).toBeGreaterThan(20);
        });
      }, SLOW);

    it('one slice of the Greater-Than sign dig is a few thousand nodes at most',
      function () {
        [SLICED[2], SLICED[3]].forEach(function (c) {
          var work = sliceWork(c);
          // The whole dig of a sample is 100 000 to 230 000 nodes; a slice is one sign candidate: its
          // uniqueness check and its solve with the techniques of the level (the forcing chains of the master
          // set make a solve a few thousand nodes longer).
          expect(work.longest.dig).toBeLessThan(16000);
          expect(work.slices.dig).toBeGreaterThan(100);
        });
      }, SLOW);
  });

  describe('SG.pipeline.toWire / fromWire: a result across postMessage', function () {
    var WIRE_CASES = [
      ['classic4', 'veryEasy'], ['classic6', 'veryEasy'], ['classic9', 'easy'], ['diagonalX', 'easy'],
      ['hyper', 'easy'], ['jigsaw9', 'easy'], ['killer', 'easy'], ['greaterThan', 'easy'],
      ['mega12', 'veryEasy'], ['mega16', 'veryEasy'], ['samurai', 'veryEasy'], ['sohei', 'veryEasy'],
      ['butterfly', 'veryEasy'], ['flower', 'veryEasy'], ['wordoku', 'easy']
    ];

    /** Switches the lazy extensions off, as in a page that never built a Killer or a Greater-Than model. */
    function withoutExtensions(fn) {
      var hadIneq = SG.constraints.listExtensions().indexOf(SG.ineq.EXTENSION_ID) !== -1;
      var hadKiller = SG.constraints.listExtensions().indexOf(SG.comboTable.extension.id) !== -1;
      SG.comboTable.disablePropagation();
      SG.constraints.unregisterExtension(SG.ineq.EXTENSION_ID);
      try {
        fn();
      } finally {
        if (hadKiller) SG.comboTable.enablePropagation('killer');
        if (hadIneq) SG.ineq.ensureExtension();
      }
    }

    WIRE_CASES.forEach(function (pair) {
      it(pair[0] + ': a cloned wire result gives an equal, frozen, valid model with exactly one solution',
        function () {
          var made = asRequested(pair[0], pair[1], function () {
            return P.run({ variantId: pair[0], difficulty: pair[1], seed: 13, trace: 'off' }, null);
          });
          var wire = structuredClone(P.toWire(made));
          withoutExtensions(function () {
            var back = P.fromWire(wire);
            expectSameResult(back, made);
            expect(back.model).not.toBe(made.model);
            expect(Object.isFrozen(back.model)).toBe(true);
            expect(SG.model.validate(back.model).ok).toBe(true);
            expect(SG.dfs.countSolutions(back.model, back.givens, 2)).toBe(1);
            expect(SG.model.isSolution(back.model, back.solution)).toBe(true);
            if (back.model.cages.length > 0) {
              expect(SG.constraints.listExtensions()).toContain(SG.comboTable.extension.id);
            }
            if (back.model.inequalities.length > 0) {
              expect(SG.constraints.listExtensions()).toContain(SG.ineq.EXTENSION_ID);
            }
          });
        }, SLOW);
    });

    it('without the extensions a Killer model would be solved without its cages: that is why they are set',
      function () {
        var made = P.run({ variantId: 'killer', difficulty: 'easy', seed: 13, trace: 'off' }, null);
        var wire = structuredClone(P.toWire(made));
        withoutExtensions(function () {
          var rebuilt = SG.model.create(wire.model);
          // Nothing registered: the cage sums are not enforced.
          expect(SG.dfs.countSolutions(rebuilt, made.givens, 2)).toBe(2);
          var back = P.fromWire(wire);
          expect(SG.dfs.countSolutions(back.model, back.givens, 2)).toBe(1);
        });
      });

    it('wordoku in its Vietnamese fallback keeps its word, its letters and its fallback warning-free result',
      function () {
        var fellBack = SG.wordoku.resolveWordList('vi').fellBack;
        var made = P.run({ variantId: 'wordoku', difficulty: 'easy', seed: 4, trace: 'off',
          variantOptions: { language: 'vi' } }, null);
        var back = P.fromWire(structuredClone(P.toWire(made)));
        expect(SG.wordoku.describe(back.model)).toEqual(SG.wordoku.describe(made.model));
        expect(back.model.symbols).toEqual(made.model.symbols);
        expect(back.model.symbols.mode).toBe('word');
        expect(typeof fellBack).toBe('boolean');
        expect(SG.dfs.countSolutions(back.model, back.givens, 2)).toBe(1);
      });

    it('the wire object is plain data: structured cloning keeps every field', function () {
      var made = P.run({ variantId: 'greaterThan', difficulty: 'easy', seed: 2, trace: 'off' }, null);
      var wire = P.toWire(made);
      expect(wire.model.cellUnits).toBeUndefined();
      expect(wire.model.peers).toBeUndefined();
      expect(typeof wire.v).toBe('number');
      expect(structuredClone(wire)).toEqual(wire);
    });

    it('MS05a-T01: exact crosses the wire as true, false or absent (absent is false, never inferred)',
      function () {
        var made = P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' }, null);
        function wireOf(result) { return structuredClone(P.toWire(result)); }
        [true, false].forEach(function (flag) {
          var wire = wireOf(Object.assign({}, made, { exact: flag }));
          expect(wire.v).toBe(2);
          expect(wire.exact).toBe(flag);
          expect(P.fromWire(wire).exact).toBe(flag);
        });
        // A result without the field is not exact, and its wire says so.
        var bare = Object.assign({}, made);
        delete bare.exact;
        expect(wireOf(bare).exact).toBe(false);
        expect(P.fromWire(wireOf(bare)).exact).toBe(false);
        // A version-1 wire written before the flag (a cached entry) decodes as false, even when the level names match.
        var old = Object.assign(wireOf(Object.assign({}, made, { exact: true })), { v: 1 });
        delete old.exact;
        delete old.generatorVersion;
        delete old.timed;
        var rebuilt = P.fromWire(old);
        expect(rebuilt.rating.level).toBe(rebuilt.config.difficulty);
        expect(rebuilt.exact).toBe(false);
        [1, 'true', {}, null].forEach(function (odd) {
          expect(P.fromWire(Object.assign({}, old, { exact: odd })).exact).toBe(false);
        });
      });

    it('MS05r3-T02: the work crosses the wire as owned plain data, nested records copied', function () {
      var made = P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' }, null);
      expect(SG.digger.copyWork(made.work)).toEqual(made.work);
      var work = [
        { ratings: 40, proposals: 900, maxRatings: 1024, maxProposals: 32768, localSearches: [
          { ratings: 30, proposals: 880, firstShallowAt: 2, shallowRatings: 28, shallowLimit: 64,
            capHit: 'shallow' },
          { ratings: 0, proposals: 0, firstShallowAt: null, shallowRatings: 0, shallowLimit: null,
            capHit: null }] },
        { ratings: 9, proposals: 3, maxRatings: 1024, maxProposals: 32768, localSearches: [
          { ratings: 9, proposals: 3, firstShallowAt: 0, shallowRatings: 9, shallowLimit: null,
            capHit: 'ratings' },
          { ratings: 1, proposals: 3, firstShallowAt: null, shallowRatings: 0, shallowLimit: 256,
            capHit: 'proposals' }] }
      ];
      var source = Object.assign({}, made, { work: work });
      var wire = P.toWire(source);
      expect(wire.work).toEqual(work);
      expect(wire.work).not.toBe(work);
      expect(wire.work[0].localSearches).not.toBe(work[0].localSearches);
      expect(wire.work[0].localSearches[0]).not.toBe(work[0].localSearches[0]);
      // plain counters and nothing else: no timing is part of the work
      expect(Object.keys(wire.work[0])).toEqual(['ratings', 'proposals', 'maxRatings', 'maxProposals',
        'localSearches']);
      expect(Object.keys(wire.work[0].localSearches[0])).toEqual(['ratings', 'proposals', 'firstShallowAt',
        'shallowRatings', 'shallowLimit', 'capHit']);
      var cloned = structuredClone(wire);
      expect(cloned).toEqual(wire);
      var back = P.fromWire(cloned);
      expect(back.work).toEqual(work);
      // each side owns its copy: changing one changes neither the other nor the wire
      back.work[0].localSearches[0].ratings = 999;
      work[1].localSearches[1].capHit = null;
      expect(cloned.work[0].localSearches[0].ratings).toBe(30);
      expect(wire.work[1].localSearches[1].capHit).toBe('proposals');
      expect(P.fromWire(cloned).work[0].localSearches[0].ratings).toBe(30);
      expect(P.fromWire(cloned).work).not.toBe(P.fromWire(cloned).work);
    });

    it('MS05r3-T02: a real result carries its work over the wire; no work stays unavailable, never zero',
      function () {
        var made = P.run({ variantId: 'classic9', difficulty: 'master', seed: 1, trace: 'off', maxAttempts: 1 },
          null);
        expect(made.work.length).toBeGreaterThanOrEqual(1);
        var back = P.fromWire(structuredClone(P.toWire(made)));
        expect(back.work).toEqual(made.work);
        expect(back.work).not.toBe(made.work);
        // a result without work, a wire from before the work existed and a malformed one: unavailable
        var bare = Object.assign({}, made);
        delete bare.work;
        var wire = structuredClone(P.toWire(bare));
        expect('work' in wire).toBe(false);
        expect(P.fromWire(wire).work).toBe(undefined);
        var old = structuredClone(P.toWire(made));
        delete old.work;
        expect(P.fromWire(old).work).toBe(undefined);
        var good = { ratings: 1, proposals: 0, maxRatings: 1024, maxProposals: 32768, localSearches: [] };
        var search = { ratings: 1, proposals: 1, firstShallowAt: null, shallowRatings: 0, shallowLimit: null,
          capHit: null };
        [null, 'x', {}, [null], [{ ratings: 1 }], [Object.assign({}, good, { ratings: -1 })],
          [Object.assign({}, good, { ratings: 1.5 })], [Object.assign({}, good, { localSearches: null })],
          [Object.assign({}, good, { localSearches: [Object.assign({}, search, { capHit: 'other' })] })],
          [Object.assign({}, good, { localSearches: [Object.assign({}, search, { shallowLimit: Infinity })] })],
          [Object.assign({}, good, { localSearches: [Object.assign({}, search, { firstShallowAt: -1 })] })],
          [Object.assign({}, good, { localSearches: [null] })]].forEach(function (odd, k) {
          var tampered = structuredClone(P.toWire(made));
          tampered.work = odd;
          expect([k, P.fromWire(tampered).work]).toEqual([k, undefined]);
          expect('work' in P.toWire(Object.assign({}, made, { work: odd }))).toBe(false);
        });
        // the same fields that were there are all there: nothing else of the result moved
        var restored = P.fromWire(structuredClone(P.toWire(made)));
        expectSameResult(restored, made);
      }, SLOW);

    it('MS06c1-T01: the target crosses the wire as a number, zero or null; a wire from before it is null',
      function () {
        var made = P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' }, null);
        function wireOf(result) { return structuredClone(P.toWire(result)); }
        // a fresh request in a finite band has the target its sample drew: the result, its wire and the rebuilt
        // result all say the same finite number (the producer's draw and origin are proved in `digger-target`)
        expect(Number.isFinite(made.target)).toBe(true);
        expect(wireOf(made).target).toBe(made.target);
        expect(P.fromWire(wireOf(made)).target).toBe(made.target);
        [812.5, 0, -3, null].forEach(function (value) {
          var source = Object.assign({}, made, { target: value });
          var wire = wireOf(source);
          expect(wire.v).toBe(2);
          expect(wire.target).toBe(value);
          expect(P.fromWire(wire).target).toBe(value);
          // a number is a copy: a later change of the source or of a rebuilt result reaches no other
          source.target = 5;
          var back = P.fromWire(wire);
          back.target = 6;
          expect(wire.target).toBe(value);
          expect(P.fromWire(wire).target).toBe(value);
        });
        // a result without the field has none, never a midpoint of its band and never its score
        var bare = Object.assign({}, made);
        delete bare.target;
        expect(wireOf(bare).target).toBe(null);
        // a wire written before the field (a cached entry) and any value that is not a finite number: null
        var old = wireOf(Object.assign({}, made, { target: 812.5 }));
        delete old.target;
        expect(P.fromWire(old).target).toBe(null);
        [undefined, NaN, Infinity, -Infinity, '812', true, {}, []].forEach(function (odd, k) {
          expect([k, P.fromWire(Object.assign({}, old, { target: odd })).target]).toEqual([k, null]);
          expect([k, P.toWire(Object.assign({}, made, { target: odd })).target]).toEqual([k, null]);
        });
        var rebuilt = P.fromWire(old);
        expect(rebuilt.target).not.toBe(rebuilt.rating.score);
        // an old wire decodes to null for the target alone: everything else of the fresh result is the same
        expectSameResult(rebuilt, Object.assign({}, made, { target: null }));
      });

    it('MS05b1-T05: a shallow fallback crosses the wire with exact false and its two warnings', function () {
      var made = P.run({ variantId: 'classic9', difficulty: 'nightmare', seed: 6, trace: 'off',
        maxAttempts: 1 }, null);
      expect(made.exact).toBe(false);
      expect(made.warnings).toEqual(['difficulty.approximate', 'difficulty.shallow']);
      var back = P.fromWire(structuredClone(P.toWire(made)));
      expectSameResult(back, made);
      expect(back.exact).toBe(false);
      expect(back.warnings).toEqual(['difficulty.approximate', 'difficulty.shallow']);
    }, SLOW);

    it('refuses data that is not of its version', function () {
      expectCode((function () { try { P.fromWire({ v: 99 }); } catch (e) { return e; } })(), 'unexpected');
      expectCode((function () { try { P.fromWire(null); } catch (e) { return e; } })(), 'unexpected');
    });
  });

  /** A Worker stand-in that records what the page posts and lets the test say what the worker answers. */
  function createFakeWorker(options) {
    var opts = options || {};
    var w = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      posted: [],
      terminated: false,
      postMessage: function (message) {
        if (opts.failPost && opts.failPost(message)) throw new Error('DataCloneError');
        var copy = structuredClone(message);
        w.posted.push(copy);
        if (copy.type === 'ping' && opts.pong !== false) {
          Promise.resolve().then(function () {
            w.say({ type: 'pong', id: copy.id, ok: opts.pongOk !== false });
          });
        }
        if (copy.type === 'cancel' && opts.ack) {
          Promise.resolve().then(function () { w.say({ type: 'cancelled', session: copy.session }); });
        }
      },
      terminate: function () { w.terminated = true; },
      say: function (message) {
        if (w.onmessage) w.onmessage({ data: structuredClone(message) });
      },
      ofType: function (type) {
        return w.posted.filter(function (m) { return m.type === type; });
      }
    };
    return w;
  }

  /** A factory that hands out fake workers and records them (and the URLs asked for). */
  function createFactory(options) {
    var made = [];
    var urls = [];
    function factory(url) {
      urls.push(url);
      if (options && options.throws) throw new Error('SecurityError');
      var w = createFakeWorker(options && options.workers ? options.workers[made.length] : options);
      made.push(w);
      return w;
    }
    factory.made = made;
    factory.urls = urls;
    return factory;
  }

  var wireClassic4 = null;
  function classic4Wire() {
    if (wireClassic4 === null) {
      wireClassic4 = P.toWire(P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' },
        null));
    }
    return wireClassic4;
  }

  function makeClient(extra) {
    var factory = createFactory(extra && extra.factory);
    var client = CLIENT.create(Object.assign({
      workerFactory: factory, readyTimeoutMs: 40, killAfterMs: 30
    }, extra));
    client.factory = factory;
    return client;
  }

  describe('SG.workerClient: handshake and mode', function () {
    it('creates the worker once, pings it, and reports mode worker after the pong', function () {
      var client = makeClient({ workerUrl: 'x/gen.worker.js' });
      expect(client.mode).toBe('worker');
      return client.ready().then(function (mode) {
        expect(mode).toBe('worker');
        expect(client.mode).toBe('worker');
        expect(client.factory.made).toHaveLength(1);
        expect(client.factory.urls).toEqual(['x/gen.worker.js']);
        expect(client.factory.made[0].posted.map(function (m) { return m.type; })).toEqual(['ping']);
        return client.ready();
      }).then(function () {
        expect(client.factory.made).toHaveLength(1);
        client.dispose();
      });
    });

    it('falls back to the main thread when the worker cannot be constructed (file://, CSP, old browser)',
      function () {
        var client = makeClient({ factory: { throws: true } });
        return client.ready().then(function (mode) {
          expect(mode).toBe('main');
          expect(client.mode).toBe('main');
          client.dispose();
        });
      });

    it('falls back when the worker never answers the handshake, and terminates it', function () {
      var client = makeClient({ factory: { pong: false }, readyTimeoutMs: 20 });
      var started = Date.now();
      return client.ready().then(function (mode) {
        expect(mode).toBe('main');
        expect(Date.now() - started).toBeLessThan(1000);
        expect(client.factory.made[0].terminated).toBe(true);
        expect(client.factory.made[0].onmessage).toBeNull();
      });
    });

    it('falls back when the worker answers that its scripts failed to load, or raises an error', function () {
      var loadFailed = makeClient({ factory: { pongOk: false } });
      var errored = makeClient({ factory: { pong: false } });
      var pending = errored.ready();
      errored.factory.made[0].onerror({ message: 'blocked' });
      return Promise.all([loadFailed.ready(), pending]).then(function (modes) {
        expect(modes).toEqual(['main', 'main']);
        expect(loadFailed.factory.made[0].terminated).toBe(true);
        expect(errored.factory.made[0].terminated).toBe(true);
      });
    });

    it('forceMode main never creates a worker; forceMode worker does not fall back', function () {
      var forcedMain = makeClient({ forceMode: 'main' });
      expect(forcedMain.mode).toBe('main');
      var forcedWorker = makeClient({ forceMode: 'worker', factory: { throws: true } });
      return forcedMain.ready().then(function (mode) {
        expect(mode).toBe('main');
        expect(forcedMain.factory.made).toHaveLength(0);
        return failure(forcedWorker.ready());
      }).then(function (err) {
        expect(err instanceof Error).toBe(true);
        return failure(forcedWorker.generate(cfg()));
      }).then(function (err) {
        expectCode(err, 'unexpected');
      });
    });

    it('guesses before the detection, then settles; without Worker support it is the main thread',
      function () {
        var bare = CLIENT.create({ yieldFn: function () { return Promise.resolve(); } });
        expect(['worker', 'main']).toContain(bare.mode);
        return bare.ready().then(function (mode) {
          expect(['worker', 'main']).toContain(mode);
          expect(bare.mode).toBe(mode);
          if (typeof root.Worker !== 'function') expect(mode).toBe('main');
          bare.dispose();
        });
      });

    it('the shared client has the whole interface', function () {
      ['generate', 'cancel', 'ready', 'dispose', 'create'].forEach(function (name) {
        expect(typeof CLIENT[name]).toBe('function');
      });
      expect(['worker', 'main']).toContain(CLIENT.mode);
      CLIENT.dispose();
    });
  });

  describe('SG.workerClient: protocol, sessions and cancellation (fake worker)', function () {
    function start(client, extra) {
      var events = [];
      var promise = client.generate(cfg(extra), function (e) { events.push(e); });
      var guarded = promise.then(function (r) { return { ok: true, value: r }; },
        function (err) { return { ok: false, value: err }; });
      return { events: events, promise: promise, settled: guarded };
    }

    function sent(client) {
      return client.factory.made[0].ofType('generate');
    }

    /** The first worker answers its first run with a finished classic4 result. */
    function answerDone(client) {
      client.factory.made[0].say({ type: 'done', session: sent(client)[0].session, result: classic4Wire() });
    }

    it('posts generate with the session, the config and the options; forwards events; rehydrates done',
      function () {
        var client = makeClient({ chunkMs: 7, batchMs: 9, maxBatch: 11, budgetMs: 1234 });
        var run = start(client, { seed: 3 });
        return until(function () { return sent(client).length === 1; }).then(function () {
          var message = sent(client)[0];
          expect(message.config).toEqual(cfg({ seed: 3 }));
          expect(message.options).toEqual({ chunkMs: 7, batchMs: 9, maxBatch: 11, budgetMs: 1234 });
          var w = client.factory.made[0];
          w.say({ type: 'events', session: message.session, events: [{ seq: 0 }, { seq: 1 }] });
          w.say({ type: 'events', session: message.session, events: [{ seq: 2 }] });
          expect(run.events.map(function (e) { return e.seq; })).toEqual([0, 1, 2]);
          w.say({ type: 'done', session: message.session, result: classic4Wire() });
          return run.promise;
        }).then(function (result) {
          expect(result.givens).toEqual(classic4Wire().givens);
          expect(Object.isFrozen(result.model)).toBe(true);
          expect(client.cancel()).toBe(false);
          client.dispose();
        });
      });

    it('an error message rejects with a GenerationError carrying code and arguments', function () {
      var client = makeClient();
      var run = start(client);
      return until(function () { return sent(client).length === 1; }).then(function () {
        client.factory.made[0].say({
          type: 'error',
          session: sent(client)[0].session,
          error: {
            code: 'budget.exceeded', i18nArgs: { reason: 'time', limitMs: 5 }, name: 'GenerationError'
          }
        });
        return run.settled;
      }).then(function (outcome) {
        expect(outcome.ok).toBe(false);
        expectCode(outcome.value, 'budget.exceeded');
        expect(outcome.value.i18nArgs).toEqual({ reason: 'time', limitMs: 5 });
        client.dispose();
      });
    });

    it('a result that cannot be rebuilt rejects the run', function () {
      var client = makeClient();
      var run = start(client);
      return until(function () { return sent(client).length === 1; }).then(function () {
        client.factory.made[0].say({ type: 'done', session: sent(client)[0].session, result: { v: 0 } });
        return run.settled;
      }).then(function (outcome) {
        expect(outcome.ok).toBe(false);
        expectCode(outcome.value, 'unexpected');
        client.dispose();
      });
    });

    it('cancel() rejects at once with budget.cancelled, tells the worker, and drops what comes after',
      function () {
        var client = makeClient({ factory: { ack: false } });
        var run = start(client);
        var began;
        return until(function () { return sent(client).length === 1; }).then(function () {
          var w = client.factory.made[0];
          var session = sent(client)[0].session;
          w.say({ type: 'events', session: session, events: [{ seq: 0 }] });
          began = performance.now();
          expect(client.cancel()).toBe(true);
          return run.settled.then(function (outcome) {
            expect(performance.now() - began).toBeLessThan(200);
            expect(outcome.ok).toBe(false);
            expectCode(outcome.value, 'budget.cancelled');
            expect(w.ofType('cancel')).toEqual([{ type: 'cancel', session: session }]);
            // The worker is still running it for a while: whatever it sends is ignored.
            w.say({ type: 'events', session: session, events: [{ seq: 1 }, { seq: 2 }] });
            w.say({ type: 'done', session: session, result: classic4Wire() });
            expect(run.events).toHaveLength(1);
            expect(client.cancel()).toBe(false);
            client.dispose();
          });
        });
      });

    it('an overlapping generate cancels the old run cleanly and starts the new one only when the worker ' +
      'has answered the cancel', function () {
      var client = makeClient({ factory: { ack: false } });
      var first = start(client, { seed: 1 });
      var second;
      var w;
      return until(function () { return sent(client).length === 1; }).then(function () {
        w = client.factory.made[0];
        var oldSession = sent(client)[0].session;
        w.say({ type: 'events', session: oldSession, events: [{ seq: 0, from: 'old' }] });
        second = start(client, { seed: 2 });
        return first.settled.then(function (outcome) {
          expectCode(outcome.value, 'budget.cancelled');
          return tick();
        }).then(function () {
          // The new run waits: the worker has not said that it is free.
          expect(sent(client)).toHaveLength(1);
          expect(w.ofType('cancel')).toHaveLength(1);
          w.say({ type: 'events', session: oldSession, events: [{ seq: 1, from: 'old' }] });
          w.say({ type: 'cancelled', session: oldSession });
          return until(function () { return sent(client).length === 2; });
        }).then(function () {
          var newSession = sent(client)[1].session;
          expect(newSession).not.toBe(oldSession);
          expect(sent(client)[1].config.seed).toBe(2);
          // A late message of the old run: nobody gets it.
          w.say({ type: 'events', session: oldSession, events: [{ seq: 2, from: 'old' }] });
          w.say({ type: 'events', session: newSession, events: [{ seq: 0, from: 'new' }] });
          w.say({ type: 'done', session: oldSession, result: classic4Wire() });
          w.say({ type: 'done', session: newSession, result: classic4Wire() });
          return second.settled;
        }).then(function (outcome) {
          expect(outcome.ok).toBe(true);
          expect(first.events.map(function (e) { return e.from; })).toEqual(['old']);
          expect(second.events.map(function (e) { return e.from; })).toEqual(['new']);
          client.dispose();
        });
      });
    });

    it('a worker that does not answer the cancel in time is terminated and replaced, and the waiting run ' +
      'goes to the new one', function () {
      var client = makeClient({ factory: { ack: false }, killAfterMs: 15 });
      var first = start(client, { seed: 1 });
      var second;
      return until(function () { return sent(client).length === 1; }).then(function () {
        second = start(client, { seed: 2 });
        return first.settled;
      }).then(function () {
        return until(function () { return client.factory.made.length === 2; });
      }).then(function () {
        expect(client.factory.made[0].terminated).toBe(true);
        return until(function () { return client.factory.made[1].ofType('generate').length === 1; });
      }).then(function () {
        var fresh = client.factory.made[1];
        expect(fresh.ofType('ping')).toHaveLength(1);
        expect(fresh.ofType('generate')[0].config.seed).toBe(2);
        fresh.say({ type: 'done', session: fresh.ofType('generate')[0].session, result: classic4Wire() });
        return second.settled;
      }).then(function (outcome) {
        expect(outcome.ok).toBe(true);
        client.dispose();
      });
    });

    it('an answer to the cancel in time keeps the worker (no terminate, no new worker)', function () {
      var client = makeClient({ factory: { ack: true }, killAfterMs: 25 });
      var first = start(client, { seed: 1 });
      return until(function () { return sent(client).length === 1; }).then(function () {
        client.cancel();
        return first.settled;
      }).then(function () {
        return sleep(60);
      }).then(function () {
        expect(client.factory.made).toHaveLength(1);
        expect(client.factory.made[0].terminated).toBe(false);
        client.dispose();
      });
    });

    it('the worker dying mid-run rejects that run, and the next run gets a new worker', function () {
      var client = makeClient();
      var first = start(client, { seed: 1 });
      return until(function () { return sent(client).length === 1; }).then(function () {
        client.factory.made[0].onerror({ message: 'out of memory', preventDefault: function () {} });
        return first.settled;
      }).then(function (outcome) {
        expectCode(outcome.value, 'unexpected');
        expect(outcome.value.i18nArgs.message).toBe('out of memory');
        expect(client.factory.made[0].terminated).toBe(true);
        var second = start(client, { seed: 2 });
        return until(function () { return client.factory.made.length === 2; }).then(function () {
          return until(function () { return client.factory.made[1].ofType('generate').length === 1; });
        }).then(function () {
          expect(client.mode).toBe('worker');
          client.cancel();
          return second.settled;
        });
      }).then(function () {
        client.dispose();
      });
    });

    it('a config that cannot be cloned rejects the run and leaves the worker usable', function () {
      var client = makeClient({ factory: { failPost: function (m) { return m.type === 'generate' &&
        typeof m.config.variantOptions === 'function'; } } });
      var bad = start(client, { variantOptions: function () {} });
      return bad.settled.then(function (outcome) {
        expect(outcome.ok).toBe(false);
        expectCode(outcome.value, 'unexpected');
        var good = start(client, { seed: 2 });
        return until(function () { return sent(client).length === 1; }).then(function () {
          answerDone(client);
          return good.settled;
        });
      }).then(function (outcome) {
        expect(outcome.ok).toBe(true);
        client.dispose();
      });
    });

    it('a consumer that throws does not lose the other events; one that cancels ends the batch', function () {
      var client = makeClient();
      var seen = [];
      var logged = [];
      var realError = console.error;
      console.error = function (err) { logged.push(err); };
      var promise = client.generate(cfg(), function (e) {
        seen.push(e.seq);
        if (e.seq === 1) throw new Error('consumer bug');
        if (e.seq === 3) client.cancel();
      });
      var guarded = failure(promise);
      return until(function () { return sent(client).length === 1; }).then(function () {
        client.factory.made[0].say({ type: 'events', session: sent(client)[0].session,
          events: [{ seq: 0 }, { seq: 1 }, { seq: 2 }, { seq: 3 }, { seq: 4 }, { seq: 5 }] });
        return guarded;
      }).then(function (err) {
        console.error = realError;
        expectCode(err, 'budget.cancelled');
        expect(seen).toEqual([0, 1, 2, 3]);
        expect(logged).toHaveLength(1);
        client.dispose();
      }, function (err) {
        console.error = realError;
        throw err;
      });
    });

    it('dispose() rejects the run, terminates the worker, clears the timers, and the client starts over',
      function () {
        var client = makeClient({ factory: { ack: false }, killAfterMs: 20 });
        var run = start(client, { seed: 1 });
        var w;
        return until(function () { return sent(client).length === 1; }).then(function () {
          w = client.factory.made[0];
          client.dispose();
          return run.settled;
        }).then(function (outcome) {
          expectCode(outcome.value, 'budget.cancelled');
          expect(w.terminated).toBe(true);
          expect(w.onmessage).toBeNull();
          expect(w.onerror).toBeNull();
          // A late message into the void is harmless, and the kill timer does not fire on the new worker.
          w.say({ type: 'events', session: 1, events: [{ seq: 0 }] });
          var again = start(client, { seed: 2 });
          return until(function () { return client.factory.made.length === 2; }).then(function () {
            return sleep(40);
          }).then(function () {
            expect(client.factory.made[1].terminated).toBe(false);
            client.cancel();
            return again.settled;
          });
        }).then(function () {
          client.dispose();
          expect(client.factory.made[1].terminated).toBe(true);
        });
      });

    it('independent clients do not disturb each other', function () {
      var a = makeClient();
      var b = makeClient();
      var runA = start(a, { seed: 1 });
      var runB = start(b, { seed: 2 });
      return Promise.all([
        until(function () { return sent(a).length === 1; }),
        until(function () { return b.factory.made[0] && b.factory.made[0].ofType('generate').length === 1; })
      ]).then(function () {
        expect(a.cancel()).toBe(true);
        expect(b.cancel()).toBe(true);
        return Promise.all([runA.settled, runB.settled]);
      }).then(function (outcomes) {
        outcomes.forEach(function (o) { expectCode(o.value, 'budget.cancelled'); });
        a.dispose();
        b.dispose();
      });
    });

    it('a second generate while the first still waits for the handshake runs only the second', function () {
      var client = makeClient();
      var first = start(client, { seed: 1 });
      var second = start(client, { seed: 2 });
      return first.settled.then(function (outcome) {
        expectCode(outcome.value, 'budget.cancelled');
        return until(function () { return sent(client).length === 1; });
      }).then(function () {
        expect(sent(client)[0].config.seed).toBe(2);
        answerDone(client);
        return second.settled;
      }).then(function (outcome) {
        expect(outcome.ok).toBe(true);
        client.dispose();
      });
    });
  });

  describe('SG.workerClient: checkpoints (T19b)', function () {
    var CONFIG = { variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' };

    function at(attempt, sourceRank, ordinal) {
      return { attempt: attempt, sourceRank: sourceRank, ordinal: ordinal };
    }

    function valid(session, config, quality, origin, wire) {
      return {
        type: 'checkpoint',
        session: session,
        request: P.requestIdentity(config),
        generatorVersion: P.GENERATOR_VERSION,
        wireVersion: P.WIRE_VERSION,
        origin: origin,
        quality: quality,
        result: structuredClone(wire || classic4Wire())
      };
    }

    /** A running generation of `config` on a fake worker that answered the handshake. */
    function begin(config) {
      var client = makeClient();
      var run = { client: client, outcome: null };
      run.promise = client.generate(config, null).then(function (r) {
        run.outcome = { ok: true, value: r };
      }, function (err) {
        run.outcome = { ok: false, value: err };
      });
      return until(function () { return client.factory.made[0].ofType('generate').length === 1; })
        .then(function () {
          run.session = client.factory.made[0].ofType('generate')[0].session;
          run.say = client.factory.made[0].say;
          return run;
        });
    }

    /** Runs `body(calls)` with `P.compareCheckpoints` spied; `calls` lists `{ a, b }`, the arguments. */
    function spied(body) {
      var original = P.compareCheckpoints;
      var calls = [];
      P.compareCheckpoints = function (a, b) {
        calls.push({ a: a, b: b });
        return original(a, b);
      };
      return Promise.resolve().then(function () { return body(calls); }).then(function (value) {
        P.compareCheckpoints = original;
        return value;
      }, function (err) {
        P.compareCheckpoints = original;
        throw err;
      });
    }

    function sentinelOf(run, config, calls) {
      var before = calls.length;
      run.say(valid(run.session, config, 9, at(1, 0, 3)));
      expect(calls).toHaveLength(before + 1);
      return calls[before];
    }

    function finish(run) {
      expect(run.outcome).toBeNull();
      expect(run.client.cancel()).toBe(true);
      return run.promise.then(function () {
        expectCode(run.outcome.value, 'budget.cancelled');
        run.client.dispose();
      });
    }

    it('the client keeps the best valid checkpoint', function () {
      return spied(function (calls) {
        return begin(CONFIG).then(function (run) {
          run.say(valid(run.session, CONFIG, 5, at(1, 0, 1)));
          run.say(valid(run.session, CONFIG, 3, at(1, 0, 2)));
          expect(calls).toHaveLength(1);
          expect(calls[0].a.quality).toBe(3);
          expect(calls[0].b.quality).toBe(5);
          var last = sentinelOf(run, CONFIG, calls);
          expect(last.a.quality).toBe(9);
          expect(last.b.quality).toBe(3);
          return finish(run);
        });
      });
    });

    it('arrival order does not matter', function () {
      var orders = [[[5, 1], [3, 2]], [[3, 2], [5, 1]]];
      return orders.reduce(function (chain, order) {
        return chain.then(function () {
          return spied(function (calls) {
            return begin(CONFIG).then(function (run) {
              order.forEach(function (pair) {
                run.say(valid(run.session, CONFIG, pair[0], at(1, 0, pair[1])));
              });
              expect(sentinelOf(run, CONFIG, calls).b.quality).toBe(3);
              return finish(run);
            });
          });
        });
      }, Promise.resolve());
    });

    var BAD = [
      ['another session', function (m) { m.session += 1; }],
      ['another request', function (m) { m.request = P.requestIdentity(Object.assign({}, CONFIG, { seed: 6 })); }],
      ['generatorVersion 1', function (m) { m.generatorVersion = 1; }],
      ['inner generatorVersion 1', function (m) { m.result.generatorVersion = 1; }],
      ['timed result', function (m) { m.result.timed = true; }],
      ['exact deleted', function (m) { delete m.result.exact; }],
      ['model deleted', function (m) { delete m.result.model; }],
      ['givens cut', function (m) { m.result.givens = m.result.givens.slice(0, 15); }],
      ['sourceRank 3', function (m) { m.origin.sourceRank = 3; }],
      ['attempt 0', function (m) { m.origin.attempt = 0; }],
      ['quality NaN', function (m) { m.quality = NaN; }]
    ];

    var BAD_WITH_SAME_REQUEST = [
      ['config difficulty', function (m) { m.result.config.difficulty = 'easy'; }],
      ['config maxAttempts', function (m) { m.result.config.maxAttempts = 3; }],
      ['config deleted', function (m) { delete m.result.config; }],
      ['givens deleted', function (m) { delete m.result.givens; }],
      ['givens as a plain array', function (m) { m.result.givens = Array.from(m.result.givens); }],
      ['ordinal above the sample tries', function (m) { m.origin.ordinal = 13; }],
      ['ordinal of the structure source', function (m) { m.origin.sourceRank = 2; m.origin.ordinal = 2; }],
      ['origin null', function (m) { m.origin = null; }],
      ['result deleted', function (m) { delete m.result; }],
      ['wireVersion 1', function (m) { m.wireVersion = 1; }],
      ['seed of another request', function (m) { m.result.seed = 6; m.result.config.seed = 6; }],
      ['solution damaged', function (m) { m.result.solution[0] = m.result.solution[0] % 4 + 1; }],
      ['a given that differs', function (m) {
        var i = m.result.givens.findIndex(function (v) { return v !== 0; });
        m.result.givens[i] = m.result.solution[i] % 4 + 1;
      }],
      ['rating without a level', function (m) { delete m.result.rating.level; }]
    ];

    function ignoresEach(list) {
      return spied(function (calls) {
        return begin(CONFIG).then(function (run) {
          run.say(valid(run.session, CONFIG, 3, at(1, 0, 2)));
          list.forEach(function (bad) {
            var message = valid(run.session, CONFIG, 1, at(1, 0, 1));
            bad[1](message);
            run.say(message);
          });
          expect(calls).toHaveLength(0);
          expect(sentinelOf(run, CONFIG, calls).b.quality).toBe(3);
          return finish(run);
        });
      });
    }

    it('a bad checkpoint is ignored and keeps the good one', function () {
      return ignoresEach(BAD);
    });

    it('a matching request string does not admit another configuration or damaged data', function () {
      return ignoresEach(BAD_WITH_SAME_REQUEST);
    });

    it('numeric seeds are compared after normalization', function () {
      var seeds = [-1, 4294967303];
      return seeds.reduce(function (chain, seed) {
        return chain.then(function () {
          var config = Object.assign({}, CONFIG, { seed: seed });
          var wire = P.toWire(P.run(config, null));
          return spied(function (calls) {
            return begin(config).then(function (run) {
              run.say(valid(run.session, config, 4, at(1, 0, 1), wire));
              run.say(valid(run.session, config, 9, at(1, 0, 2), wire));
              expect(calls).toHaveLength(1);
              expect(calls[0].b.quality).toBe(4);
              return finish(run);
            });
          });
        });
      }, Promise.resolve());
    });

    it('a seed that was not supplied is only checked to be a uint32', function () {
      var config = { variantId: 'classic4', difficulty: 'veryEasy', trace: 'off' };
      return spied(function (calls) {
        return begin(config).then(function (run) {
          run.say(valid(run.session, config, 3, at(1, 0, 1)));
          run.say(valid(run.session, config, 9, at(1, 0, 2)));
          expect(calls).toHaveLength(1);
          var wrong = valid(run.session, config, 1, at(1, 0, 1));
          wrong.result.seed = 1.5;
          wrong.result.config.seed = 1.5;
          run.say(wrong);
          expect(calls).toHaveLength(1);
          return finish(run);
        });
      });
    });

    it('the main-thread lane keeps checkpoints by the same rule', function () {
      var configs = [
        { variantId: 'classic9', difficulty: 'hard', seed: 7, trace: 'off' },
        { variantId: 'classic9', difficulty: 'master', seed: 15, trace: 'off' }
      ];
      var compared = 0;
      return configs.reduce(function (chain, c) {
        return chain.then(function () {
          var client = CLIENT.create({
            forceMode: 'main', chunkMs: 0, yieldFn: function () { return Promise.resolve(); }
          });
          return spied(function (calls) {
            return client.generate(c, null).then(function (result) {
              calls.forEach(function (call) {
                [call.a, call.b].forEach(function (cp) {
                  expect(typeof cp.quality).toBe('number');
                  expect(typeof cp.origin.attempt).toBe('number');
                  expect(cp.result.model.cellCount).toBe(81);
                  expect(Object.prototype.toString.call(cp.result.givens)).toBe('[object Int32Array]');
                });
              });
              compared += calls.length;
              expectSameResult(result, runSync(c).result);
              client.dispose();
            });
          });
        });
      }, Promise.resolve()).then(function () {
        expect(compared).toBeGreaterThan(0);
      });
    }, SLOW);
  });

  // A clock and timers that the test moves by hand (the injectable `now`, `setTimer` and `clearTimer`).
  function fakeTime() {
    var now = 0;
    var nextId = 1;
    var live = [];
    var time = {
      cleared: [],
      now: function () { return now; },
      set: function (ms) { now = ms; },
      setTimer: function (fn, ms) {
        var timer = { id: nextId++, fn: fn, at: now + ms };
        live.push(timer);
        return timer.id;
      },
      clearTimer: function (id) {
        time.cleared.push(id);
        live = live.filter(function (t) { return t.id !== id; });
      },
      pending: function () { return live.length; },
      fire: function (ms) {
        now = ms;
        var due = live.filter(function (t) { return t.at <= now; });
        live = live.filter(function (t) { return t.at > now; });
        due.forEach(function (t) { t.fn(); });
      }
    };
    return time;
  }

  describe('worker client: the request-wall deadline (T20a)', function () {
    var CONFIG = { variantId: 'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' };
    var DEADLINE = 120000;
    var fullResult = null;

    function at(attempt, sourceRank, ordinal) {
      return { attempt: attempt, sourceRank: sourceRank, ordinal: ordinal };
    }

    function cp(quality, origin, extra) {
      return Object.assign({ quality: quality, origin: origin, exact: true, warnings: [] }, extra);
    }

    function wireMessage(session, c) {
      var wire = structuredClone(classic4Wire());
      wire.exact = c.exact;
      wire.warnings = c.warnings;
      return {
        type: 'checkpoint',
        session: session,
        request: P.requestIdentity(CONFIG),
        generatorVersion: P.GENERATOR_VERSION,
        wireVersion: P.WIRE_VERSION,
        origin: c.origin,
        quality: c.quality,
        result: wire
      };
    }

    function resultOf(c) {
      if (fullResult === null) fullResult = P.run(CONFIG, null);
      return Object.assign({}, fullResult, { exact: c.exact, warnings: c.warnings });
    }

    /** The stand-in for `SG.pipeline.runSteps` of the main lane: the test feeds it checkpoints or an error. */
    function* fakeSteps(run, options) {
      try {
        for (;;) {
          while (run.queue.length > 0) {
            var c = run.queue.shift();
            options.onCheckpoint({ quality: c.quality, origin: c.origin, result: resultOf(c) });
          }
          if (run.failure !== null) {
            var failure = run.failure;
            run.failure = null;
            if (failure.at !== undefined) run.time.set(failure.at);
            throw failure.error;
          }
          yield;
        }
      } finally {
        run.returned = true;
      }
    }

    /**
     * A generation of CONFIG in a mode ('worker': the suite's fake worker; 'main': `forceMode: 'main'`
     * with a replaced `SG.pipeline.runSteps`) on the fake clock. `run.end()` puts everything back.
     */
    function newRun(mode, extra) {
      var time = fakeTime();
      var options = Object.assign({
        now: time.now, setTimer: time.setTimer, clearTimer: time.clearTimer
      }, extra);
      var run = {
        mode: mode, time: time, outcome: null, queue: [], failure: null, returned: false, gates: [],
        original: null
      };
      function record(promise) {
        return promise.then(function (value) {
          run.outcome = { ok: true, value: value };
        }, function (err) {
          run.outcome = { ok: false, value: err };
        });
      }
      if (mode === 'worker') {
        run.client = makeClient(options);
        run.promise = record(run.client.generate(CONFIG, null));
        run.whenReady = function () {
          return until(function () { return run.client.factory.made[0].ofType('generate').length === 1; })
            .then(function () {
              run.worker = run.client.factory.made[0];
              run.session = run.worker.ofType('generate')[0].session;
              return run;
            });
        };
        run.checkpoint = function (list) {
          list.forEach(function (c) { run.worker.say(wireMessage(run.session, c)); });
          return Promise.resolve();
        };
        run.fail = function (code, args, when) {
          if (when !== undefined) time.set(when);
          run.worker.say({ type: 'error', session: run.session, error: { code: code, i18nArgs: args } });
          return Promise.resolve();
        };
        run.stopped = function () {
          expect(run.worker.ofType('cancel')).toEqual([{ type: 'cancel', session: run.session }]);
        };
      } else {
        run.original = P.runSteps;
        P.runSteps = function (config, onEvent, budget, stepOptions) { return fakeSteps(run, stepOptions); };
        run.client = CLIENT.create(Object.assign({
          forceMode: 'main',
          chunkMs: 0,
          yieldFn: function () { return new Promise(function (resolve) { run.gates.push(resolve); }); }
        }, options));
        run.promise = record(run.client.generate(CONFIG, null));
        run.whenReady = function () {
          return until(function () { return run.gates.length === 1; }).then(function () { return run; });
        };
        // Lets the next slice run (it flushes the queue and the failure) and waits for the one after it.
        run.advance = function () {
          var n = run.gates.length;
          run.gates[n - 1]();
          return until(function () { return run.gates.length === n + 1 || run.outcome !== null; });
        };
        run.checkpoint = function (list) {
          run.queue = run.queue.concat(list);
          return run.advance();
        };
        run.fail = function (code, args, when) {
          run.failure = { error: new SG.errors.GenerationError(code, args), at: when };
          return run.advance();
        };
        run.stopped = function () { expect(run.returned).toBe(true); };
      }
      run.end = function () {
        if (run.original !== null) P.runSteps = run.original;
        run.gates.forEach(function (gate) { gate(); });
        run.client.dispose();
      };
      return run;
    }

    async function withRun(mode, extra, body) {
      var run = newRun(mode, extra);
      try {
        await run.whenReady();
        return await body(run);
      } finally {
        run.end();
      }
    }

    function eachMode(body) {
      return ['worker', 'main'].reduce(function (chain, mode) {
        return chain.then(function () { return body(mode); });
      }, Promise.resolve());
    }

    function expectFailure(run, code) {
      expect(run.outcome.ok).toBe(false);
      return expectCode(run.outcome.value, code);
    }

    it('a checkpoint before the deadline is returned timed (both modes)', function () {
      return eachMode(function (mode) {
        return [true, false].reduce(function (chain, exact) {
          return chain.then(function () {
            return withRun(mode, {}, async function (run) {
              await run.checkpoint([cp(5, at(1, 0, 1), { exact: exact, warnings: ['kept'] })]);
              expect(run.outcome).toBeNull();
              run.time.fire(DEADLINE);
              await run.promise;
              expect(run.outcome.ok).toBe(true);
              var result = run.outcome.value;
              expect(result.timed).toBe(true);
              expect(result.exact).toBe(exact);
              expect(result.warnings).toEqual(['generation.timed', 'kept']);
              expect(result.seed).toBe(5);
              expect(result.givens.length).toBe(16);
              run.stopped();
              expect(run.time.cleared).toHaveLength(1);
              expect(run.time.pending()).toBe(0);
            });
          });
        }, Promise.resolve());
      });
    });

    it('no checkpoint gives the failure (both modes)', function () {
      return eachMode(function (mode) {
        return withRun(mode, {}, async function (run) {
          run.time.fire(DEADLINE);
          await run.promise;
          var err = expectFailure(run, 'budget.exceeded');
          expect(err.i18nArgs.reason).toBe('time');
          run.stopped();
        });
      });
    });

    it('the best by the comparator, not by arrival (both modes)', function () {
      var keeper = cp(5, at(1, 1, 3), { warnings: ['keeper'] });
      var sample = cp(5, at(1, 0, 4), { warnings: ['sample'] });
      return eachMode(function (mode) {
        return [[keeper, sample], [sample, keeper]].reduce(function (chain, order) {
          return chain.then(function () {
            return withRun(mode, {}, async function (run) {
              await run.checkpoint([order[0]]);
              await run.checkpoint([order[1]]);
              run.time.fire(DEADLINE);
              await run.promise;
              expect(run.outcome.ok).toBe(true);
              expect(run.outcome.value.warnings).toEqual(['generation.timed', 'sample']);
            });
          });
        }, Promise.resolve());
      });
    });

    it('nothing after the latch replaces the answer, and a timed result is never cached', async function () {
      var factory = createFactory();
      var time = fakeTime();
      var client = CLIENT.create({
        workerFactory: factory, readyTimeoutMs: 40, killAfterMs: 5000,
        now: time.now, setTimer: time.setTimer, clearTimer: time.clearTimer
      });
      var app = {
        client: client,
        on: function () { return function () {}; },
        getStore: function () { return { get: function () { return SG.store.defaults(); } }; },
        getClient: function () { return app.client; },
        setClient: function (next) { app.client = next; }
      };
      var before = SG.cache.stats().count;
      try {
        expect(SG.cache.init(app)).toBe(true);
        var promise = app.client.generate(CONFIG, null);
        await until(function () { return factory.made.length === 1 &&
          factory.made[0].ofType('generate').length === 1; });
        var w = factory.made[0];
        var session = w.ofType('generate')[0].session;
        w.say(wireMessage(session, cp(5, at(1, 0, 1), { warnings: ['first'] })));
        time.fire(DEADLINE);
        var timed = await promise;
        expect(timed.warnings).toEqual(['generation.timed', 'first']);
        w.say(wireMessage(session, cp(1, at(1, 0, 1), { warnings: ['better'] })));
        w.say({ type: 'done', session: session, result: classic4Wire() });
        w.say({ type: 'cancelled', session: session });
        await sleep(30);
        expect(timed.warnings).toEqual(['generation.timed', 'first']);
        expect(timed.timed).toBe(true);
        expect(SG.cache.stats().count).toBe(before);
        var again = app.client.generate(CONFIG, null);
        await until(function () { return w.ofType('generate').length === 2; });
        w.say({ type: 'done', session: w.ofType('generate')[1].session, result: classic4Wire() });
        expect((await again).timed).toBe(false);
        await sleep(30);
        expect(SG.cache.stats().count).toBe(before + 1);
      } finally {
        SG.cache.clear();
        SG.cache.destroy();
        client.dispose();
      }
    });

    it('cancellation and other errors stay what they are (both modes)', function () {
      var cases = [
        ['cancel', function (run) { expect(run.client.cancel()).toBe(true); return Promise.resolve(); },
          'budget.cancelled'],
        ['error', function (run) { return run.fail('digger.noRatedPuzzle', {}); }, 'digger.noRatedPuzzle'],
        ['nodes', function (run) { return run.fail('budget.exceeded', { reason: 'nodes' }); },
          'budget.exceeded']
      ];
      return eachMode(function (mode) {
        return cases.reduce(function (chain, c) {
          return chain.then(function () {
            return withRun(mode, {}, async function (run) {
              await run.checkpoint([cp(5, at(1, 0, 1))]);
              await c[1](run);
              await run.promise;
              var err = expectFailure(run, c[2]);
              if (c[0] === 'nodes') expect(err.i18nArgs.reason).toBe('nodes');
              expect(run.time.pending()).toBe(0);
            });
          });
        }, Promise.resolve());
      });
    });

    it('a time error before the deadline is an error', function () {
      return withRun('worker', {}, async function (run) {
        await run.checkpoint([cp(5, at(1, 0, 1))]);
        await run.fail('budget.exceeded', { reason: 'time' }, 60000);
        await run.promise;
        var err = expectFailure(run, 'budget.exceeded');
        expect(err.i18nArgs.reason).toBe('time');
        expect(run.time.pending()).toBe(0);
      });
    });

    it('at the deadline a time error is the deadline and another error stays an error (both modes)',
      function () {
        return eachMode(function (mode) {
          return withRun(mode, {}, async function (run) {
            await run.checkpoint([cp(5, at(1, 0, 1), { warnings: ['kept'] })]);
            await run.fail('budget.exceeded', { reason: 'time' }, DEADLINE);
            await run.promise;
            expect(run.outcome.ok).toBe(true);
            expect(run.outcome.value.timed).toBe(true);
            expect(run.outcome.value.warnings).toEqual(['generation.timed', 'kept']);
          }).then(function () {
            return withRun(mode, {}, async function (run) {
              await run.checkpoint([cp(5, at(1, 0, 1))]);
              await run.fail('digger.noRatedPuzzle', {}, DEADLINE);
              await run.promise;
              expectFailure(run, 'digger.noRatedPuzzle');
            });
          }).then(function () {
            return withRun(mode, {}, async function (run) {
              await run.fail('budget.exceeded', { reason: 'time' }, DEADLINE);
              await run.promise;
              expect(expectFailure(run, 'budget.exceeded').i18nArgs.reason).toBe('time');
            });
          });
        });
      });

    it('a cancel message and the deadline', function () {
      return withRun('worker', {}, async function (run) {
        await run.checkpoint([cp(5, at(1, 0, 1))]);
        run.time.set(DEADLINE - 1);
        expect(run.client.cancel()).toBe(true);
        run.time.fire(DEADLINE);
        await run.promise;
        expectFailure(run, 'budget.cancelled');
        expect(run.time.cleared).toHaveLength(1);
        expect(run.time.pending()).toBe(0);
        run.stopped();
      });
    });

    it('the deadline counts waiting and startup time', async function () {
      var run = newRun('worker', { factory: { pong: false }, readyTimeoutMs: 200000 });
      try {
        var w = run.client.factory.made[0];
        run.time.set(119000);
        w.say({ type: 'pong', id: w.ofType('ping')[0].id, ok: true });
        await run.whenReady();
        run.time.set(119500);
        await run.checkpoint([cp(5, at(1, 0, 1), { warnings: ['kept'] })]);
        run.time.fire(DEADLINE);
        await run.promise;
        expect(run.outcome.ok).toBe(true);
        expect(run.outcome.value.timed).toBe(true);
        expect(run.outcome.value.warnings).toEqual(['generation.timed', 'kept']);
      } finally {
        run.end();
      }
    });

    it('a deadline while waiting for readiness prevents the dispatch', async function () {
      var run = newRun('worker', { factory: { pong: false }, readyTimeoutMs: 200000 });
      try {
        var w = run.client.factory.made[0];
        run.time.fire(DEADLINE);
        await run.promise;
        var err = expectFailure(run, 'budget.exceeded');
        expect(err.i18nArgs.reason).toBe('time');
        w.say({ type: 'pong', id: w.ofType('ping')[0].id, ok: true });
        await sleep(30);
        expect(w.ofType('generate')).toHaveLength(0);
        expect(run.time.cleared).toHaveLength(1);
      } finally {
        run.end();
      }
    });

    it('the worker is freed by its acknowledgement', function () {
      return withRun('worker', { killAfterMs: 5000 }, async function (run) {
        await run.checkpoint([cp(5, at(1, 0, 1))]);
        run.time.fire(DEADLINE);
        await run.promise;
        expect(run.outcome.ok).toBe(true);
        var second = run.client.generate(CONFIG, null);
        await sleep(30);
        expect(run.worker.ofType('generate')).toHaveLength(1);
        run.worker.say({ type: 'cancelled', session: run.session });
        await until(function () { return run.worker.ofType('generate').length === 2; });
        var next = run.worker.ofType('generate')[1];
        expect(run.client.factory.made).toHaveLength(1);
        run.worker.say({ type: 'done', session: next.session, result: classic4Wire() });
        expect((await second).givens.length).toBe(16);
      });
    });

    it('a worker that never acknowledges is replaced after killAfterMs', function () {
      return withRun('worker', { killAfterMs: 20 }, async function (run) {
        await run.checkpoint([cp(5, at(1, 0, 1))]);
        run.time.fire(DEADLINE);
        await run.promise;
        expect(run.outcome.ok).toBe(true);
        var second = run.client.generate(CONFIG, null);
        var made = run.client.factory.made;
        await until(function () { return made.length === 2 && made[1].ofType('generate').length === 1; });
        expect(run.worker.terminated).toBe(true);
        var fresh = run.client.factory.made[1];
        fresh.say({ type: 'done', session: fresh.ofType('generate')[0].session, result: classic4Wire() });
        expect((await second).givens.length).toBe(16);
      });
    });
  });

  // The main thread mode (real engine, fake scheduler)

  describe('SG.workerClient: main thread mode (cooperative slices)', function () {
    function mainClient(extra) {
      var yields = { count: 0 };
      var client = CLIENT.create(Object.assign({
        forceMode: 'main',
        chunkMs: 0,
        yieldFn: function () {
          yields.count++;
          return Promise.resolve();
        }
      }, extra));
      client.yields = yields;
      return client;
    }

    it('works in slices: many turns for the page, batches of events, the very puzzle of SG.pipeline.run',
      function () {
        var client = mainClient();
        var events = [];
        var batches = 0;
        var c = cfg({ variantId: 'killer', difficulty: 'normal', seed: 8 });
        return client.generate(c, function (e) { events.push(e); batches++; }).then(function (result) {
          var sync = runSync(c);
          expectSameResult(result, sync.result);
          expect(shape(events)).toEqual(shape(sync.events));
          expect(client.yields.count).toBeGreaterThan(100);
          expect(client.mode).toBe('main');
          client.dispose();
        });
      }, SLOW);

    it('the slice is as long as chunkMs says: a frozen clock means one slice, a slow one one step',
      function () {
        var frozen = mainClient({ chunkMs: 12, now: function () { return 5; } });
        var c = cfg({ variantId: 'classic4', difficulty: 'veryEasy' });
        return frozen.generate(c).then(function () {
          expect(frozen.yields.count).toBe(0);
          var coarse = 0;
          var slow = mainClient({ chunkMs: 12, now: function () { coarse += 100; return coarse; } });
          return slow.generate(c).then(function () {
            var steps = runSliced(c, 1);
            expect(slow.yields.count).toBe(steps.yields);
          });
        });
      });

    it('cancel() at a slice boundary rejects at once, stops the work, and no event follows', function () {
      var gates = [];
      var client = mainClient({
        yieldFn: function () { return new Promise(function (resolve) { gates.push(resolve); }); }
      });
      var events = [];
      var run = failure(client.generate(cfg(), function (e) { events.push(e); }));
      return until(function () { return gates.length === 1; }).then(function () {
        var seen = events.length;
        expect(seen).toBeGreaterThan(0);
        var began = performance.now();
        expect(client.cancel()).toBe(true);
        return run.then(function (err) {
          expect(performance.now() - began).toBeLessThan(200);
          expectCode(err, 'budget.cancelled');
          gates[0]();
          return tick();
        }).then(function () {
          expect(gates).toHaveLength(1);
          expect(events).toHaveLength(seen);
          client.dispose();
        });
      });
    });

    it('overlapping generates: the old one is cancelled, the new one sees only its own events', function () {
      var gates = [];
      var hold = true;
      var client = mainClient({
        yieldFn: function () {
          if (!hold) return Promise.resolve();
          return new Promise(function (resolve) { gates.push(resolve); });
        }
      });
      var firstEvents = [];
      var secondEvents = [];
      var first = failure(client.generate(cfg({ seed: 1 }), function (e) { firstEvents.push(e); }));
      return until(function () { return gates.length === 1; }).then(function () {
        var heard = firstEvents.length;
        hold = false;
        var second = client.generate(cfg({ seed: 2, difficulty: 'easy' }), function (e) {
          secondEvents.push(e);
        });
        return first.then(function (err) {
          expectCode(err, 'budget.cancelled');
          gates[0]();
          return second;
        }).then(function (result) {
          expect(firstEvents).toHaveLength(heard);
          expect(gates).toHaveLength(1);
          expect(result.seed).toBe(2);
          var seeds = secondEvents.filter(function (e) { return e.i18nKey === 'configure.config'; })
            .map(function (e) { return e.i18nArgs.seed; });
          expect(seeds).toEqual([2]);
          expect(secondEvents[secondEvents.length - 1].type).toBe('done');
          client.dispose();
        });
      });
    }, SLOW);

    it('an error of the pipeline rejects with it, after its events were delivered', function () {
      var client = mainClient();
      var events = [];
      var run = failure(client.generate({ variantId: 'nope' }, function (e) { events.push(e); }));
      return run.then(function (err) {
        expectCode(err, 'variant.unknown');
        expect(events.map(function (e) { return e.type; })).toContain('error');
        client.dispose();
      });
    });

    it('the request-wall deadline counts a wait between slices', async function () {
      var time = fakeTime();
      var original = P.runSteps;
      var returned = false;
      P.runSteps = function* () {
        try {
          yield;
          yield;
          yield;
        } finally {
          returned = true;
        }
      };
      var client = mainClient({
        budgetMs: 5000,
        now: time.now,
        setTimer: time.setTimer,
        clearTimer: time.clearTimer,
        yieldFn: function () {
          time.set(time.now() + 6000);
          return Promise.resolve();
        }
      });
      try {
        var err = await failure(client.generate(cfg({ variantId: 'jigsaw9', seed: 3 })));
        expectCode(err, 'budget.exceeded');
        expect(err.i18nArgs.reason).toBe('time');
        expect(returned).toBe(true);
      } finally {
        P.runSteps = original;
        client.dispose();
      }
    });

    it('the budget still stops a run that is too slow (active time)', function () {
      var clock = 0;
      // Every read of the clock moves it 10 ms: the budget of 50 ms is gone after a few steps.
      var client = CLIENT.create({
        forceMode: 'main',
        budgetMs: 50,
        chunkMs: 0,
        now: function () { clock += 10; return clock; },
        yieldFn: function () { return Promise.resolve(); }
      });
      return failure(client.generate(cfg({ difficulty: 'nightmare', seed: 5 }))).then(function (err) {
        expectCode(err, 'budget.exceeded');
        client.dispose();
      });
    }, SLOW);

    it('with no stepper-friendly yield function it still uses MessageChannel or timers without leaking',
      function () {
        var client = CLIENT.create({ forceMode: 'main', chunkMs: 1 });
        var events = 0;
        var config = cfg({ variantId: 'classic4', difficulty: 'veryEasy' });
        return client.generate(config, function () { events++; })
          .then(function (result) {
            expect(result.givens.length).toBe(16);
            expect(events).toBeGreaterThan(5);
            client.dispose();
          });
      });
  });

  // The replay job: the worker and the page run `SG.replay.prepare` for the client's `replay(result)`

  var replayData = null;
  function replayResult() {
    if (replayData === null) {
      var config = SG.store.toConfig({ variantId: 'classic9', difficulty: 'expert', seed: '3275974478' });
      replayData = { result: P.run(config, null) };
      replayData.analysis = SG.replay.analyse(replayData.result);
    }
    return replayData.result;
  }

  function replayAnalysis() {
    replayResult();
    return replayData.analysis;
  }

  function plain(value) {
    return JSON.parse(JSON.stringify(value, function (key, v) {
      return ArrayBuffer.isView(v) ? Array.from(v) : v;
    }));
  }

  // The analysis as data, without its work counts: `checks` differs between two analyses (see replay.js).
  function stable(analysis) {
    return plain(Object.assign({}, analysis, {
      ratings: analysis.ratings.map(function (r) { return Object.assign({}, r, { checks: 0 }); }),
      stats: Object.assign({}, analysis.stats, { checks: 0 })
    }));
  }

  function expectSameAnalysis(actual, expected) {
    expect(stable(actual)).toEqual(stable(expected));
  }

  function isInt32(value) {
    return Object.prototype.toString.call(value) === '[object Int32Array]';
  }

  function positionsOfReplay() {
    return replayAnalysis().stats.positions;
  }

  /** Runs `body(counter)` with `SG.replay.prepare` replaced by `replacement` (or counting the real one). */
  function withPrepare(replacement, body) {
    var original = SG.replay.prepare;
    var counter = { calls: 0, args: [] };
    SG.replay.prepare = function () {
      counter.calls++;
      counter.args.push(Array.prototype.slice.call(arguments));
      return (replacement || original).apply(this, arguments);
    };
    function restore() { SG.replay.prepare = original; }
    var outcome;
    try {
      outcome = body(counter);
    } catch (err) {
      restore();
      throw err;
    }
    return Promise.resolve(outcome).then(function (value) {
      restore();
      return value;
    }, function (err) {
      restore();
      throw err;
    });
  }

  /** Counts the calls of the generation pipeline while `body` runs (a run on the page makes at least one). */
  function withPipelineCount(body) {
    var run = P.run;
    var steps = P.runSteps;
    var counter = { calls: 0 };
    P.run = function () { counter.calls++; return run.apply(this, arguments); };
    P.runSteps = function () { counter.calls++; return steps.apply(this, arguments); };
    function restore() {
      P.run = run;
      P.runSteps = steps;
    }
    return Promise.resolve().then(function () { return body(counter); }).then(function (value) {
      restore();
      return value;
    }, function (err) {
      restore();
      throw err;
    });
  }

  /** An iterator that yields `yields`, then returns `analysis`: what `SG.replay.prepare` gives its users. */
  function stubPrepare(yields, analysis) {
    return function () {
      var i = 0;
      return {
        next: function () {
          if (i < yields.length) return { done: false, value: yields[i++] };
          return { done: true, value: analysis };
        },
        return: function () { return { done: true, value: undefined }; }
      };
    };
  }

  describe('SG.workerClient: replay (fake worker)', function () {
    function sentReplays(client) {
      return client.factory.made.length === 0 ? [] : client.factory.made[0].ofType('replay');
    }

    function begin(client, options) {
      var progress = [];
      var promise = client.replay(replayResult(), Object.assign({
        onProgress: function (p) { progress.push(p); }
      }, options));
      var settled = promise.then(function (value) { return { ok: true, value: value }; },
        function (err) { return { ok: false, value: err }; });
      return { progress: progress, promise: promise, settled: settled };
    }

    function posted(client) {
      return client.factory.made[0].ofType('replay');
    }

    function waitSent(client, count) {
      return until(function () { return client.factory.made.length > 0 && posted(client).length === count; });
    }

    it('posts replay with the session, the plain wire data and the slice length; progress and the answer ' +
      'reach the page; other sessions are ignored', function () {
      var client = makeClient({ chunkMs: 7 });
      var run = begin(client);
      return waitSent(client, 1).then(function () {
        var message = posted(client)[0];
        expect(Object.keys(message).sort()).toEqual(['options', 'result', 'session', 'type']);
        expect(message.options).toEqual({ chunkMs: 7 });
        expect(message.result).toEqual(SG.replay.toPlainWire(replayResult()));
        expect(JSON.parse(JSON.stringify(message.result))).toEqual(message.result);
        var w = client.factory.made[0];
        w.say({ type: 'replayProgress', session: message.session + 50, done: 9, total: 32 });
        w.say({ type: 'replayProgress', session: message.session, done: 3, total: 32 });
        w.say({ type: 'replayProgress', session: message.session, done: 3, total: 32 });
        w.say({ type: 'replayProgress', session: message.session, done: 5, total: 32 });
        w.say({ type: 'replayDone', session: message.session + 50, analysis: { marker: 'other' } });
        expect(run.progress).toEqual([{ done: 3, total: 32 }, { done: 5, total: 32 }]);
        w.say({ type: 'replayDone', session: message.session,
          analysis: { marker: 'mine', moves: [{ values: Int32Array.of(1, 2) }] } });
        return run.promise;
      }).then(function (analysis) {
        expect(analysis.marker).toBe('mine');
        expect(isInt32(analysis.moves[0].values)).toBe(true);
        expect(client.cancelReplay()).toBe(false);
        client.dispose();
      });
    });

    it('a consumer of the progress that throws is logged and does not stop the replay', function () {
      var client = makeClient();
      var logged = [];
      var realError = console.error;
      console.error = function (err) { logged.push(err); };
      var run = begin(client, { onProgress: function () { throw new Error('consumer bug'); } });
      return waitSent(client, 1).then(function () {
        var session = posted(client)[0].session;
        client.factory.made[0].say({ type: 'replayProgress', session: session, done: 1, total: 2 });
        client.factory.made[0].say({ type: 'replayDone', session: session, analysis: { marker: 1 } });
        return run.settled;
      }).then(function (outcome) {
        console.error = realError;
        expect(outcome.ok).toBe(true);
        expect(logged).toHaveLength(1);
        client.dispose();
      }, function (err) {
        console.error = realError;
        throw err;
      });
    });

    it('a replayError rejects with a GenerationError that carries the code and the arguments; an answer ' +
      'that is no analysis rejects too', function () {
      var client = makeClient();
      var run = begin(client);
      return waitSent(client, 1).then(function () {
        client.factory.made[0].say({ type: 'replayError', session: posted(client)[0].session,
          error: { code: 'unexpected', i18nArgs: { message: 'no log' }, name: 'Error', message: 'no log' } });
        return run.settled;
      }).then(function (outcome) {
        expect(outcome.ok).toBe(false);
        expectCode(outcome.value, 'unexpected');
        expect(outcome.value.i18nArgs).toEqual({ message: 'no log' });
        var next = begin(client);
        return waitSent(client, 2).then(function () {
          client.factory.made[0].say({ type: 'replayDone', session: posted(client)[1].session, analysis: 7 });
          return next.settled;
        });
      }).then(function (outcome) {
        expect(outcome.ok).toBe(false);
        expectCode(outcome.value, 'unexpected');
        client.dispose();
      });
    });

    it('cancelReplay() rejects at once with budget.cancelled, tells the worker, drops what follows, and ' +
      'answers false when idle', function () {
      var client = makeClient({ factory: { ack: false } });
      expect(client.cancelReplay()).toBe(false);
      var run = begin(client);
      return waitSent(client, 1).then(function () {
        var w = client.factory.made[0];
        var session = posted(client)[0].session;
        w.say({ type: 'replayProgress', session: session, done: 1, total: 32 });
        var began = performance.now();
        expect(client.cancelReplay()).toBe(true);
        return run.settled.then(function (outcome) {
          expect(performance.now() - began).toBeLessThan(200);
          expectCode(outcome.value, 'budget.cancelled');
          expect(w.ofType('cancel')).toEqual([{ type: 'cancel', session: session }]);
          w.say({ type: 'replayProgress', session: session, done: 2, total: 32 });
          w.say({ type: 'replayDone', session: session, analysis: { marker: 'late' } });
          expect(run.progress).toEqual([{ done: 1, total: 32 }]);
          expect(client.cancelReplay()).toBe(false);
          client.dispose();
        });
      });
    });

    it('a replay while a generation runs is refused as busy; the generation is not disturbed', function () {
      var client = makeClient();
      var events = [];
      var generation = client.generate(cfg(), function (e) { events.push(e); });
      return failure(client.replay(replayResult())).then(function (err) {
        expectCode(err, 'unexpected');
        expect(err.i18nArgs.message).toBe('busy');
        return until(function () { return client.factory.made.length > 0 &&
          client.factory.made[0].ofType('generate').length === 1; });
      }).then(function () {
        var w = client.factory.made[0];
        expect(w.ofType('replay')).toHaveLength(0);
        w.say({ type: 'done', session: w.ofType('generate')[0].session, result: classic4Wire() });
        return generation;
      }).then(function (result) {
        expect(result.givens).toEqual(classic4Wire().givens);
        client.dispose();
      });
    });

    it('a generation cancels the running replay and is sent only when the worker has answered', function () {
      var client = makeClient({ factory: { ack: false } });
      var run = begin(client);
      var generation;
      var w;
      var replaySession;
      return waitSent(client, 1).then(function () {
        w = client.factory.made[0];
        replaySession = posted(client)[0].session;
        generation = client.generate(cfg({ seed: 2 }), null);
        return run.settled;
      }).then(function (outcome) {
        expectCode(outcome.value, 'budget.cancelled');
        return tick();
      }).then(function () {
        expect(w.ofType('cancel')).toEqual([{ type: 'cancel', session: replaySession }]);
        expect(w.ofType('generate')).toHaveLength(0);
        w.say({ type: 'replayProgress', session: replaySession, done: 4, total: 32 });
        w.say({ type: 'cancelled', session: replaySession });
        return until(function () { return w.ofType('generate').length === 1; });
      }).then(function () {
        expect(w.ofType('generate')[0].config.seed).toBe(2);
        expect(run.progress).toEqual([]);
        w.say({ type: 'done', session: w.ofType('generate')[0].session, result: classic4Wire() });
        return generation;
      }).then(function () {
        client.dispose();
      });
    });

    it('a generation sent after the worker answered the cancel works the same with an acknowledging worker',
      function () {
        var client = makeClient({ factory: { ack: true } });
        var run = begin(client);
        var generation;
        return waitSent(client, 1).then(function () {
          generation = client.generate(cfg({ seed: 3 }), null);
          return run.settled;
        }).then(function (outcome) {
          expectCode(outcome.value, 'budget.cancelled');
          return until(function () { return client.factory.made[0].ofType('generate').length === 1; });
        }).then(function () {
          var w = client.factory.made[0];
          expect(w.posted.map(function (m) { return m.type; })).toEqual(
            ['ping', 'replay', 'cancel', 'generate']);
          w.say({ type: 'done', session: w.ofType('generate')[0].session, result: classic4Wire() });
          return generation;
        }).then(function () {
          client.dispose();
        });
      });

    it('a new replay replaces the running one; a replay after a cancelled generation waits for the worker',
      function () {
        var client = makeClient({ factory: { ack: false } });
        var first = begin(client);
        var second;
        var w;
        return waitSent(client, 1).then(function () {
          w = client.factory.made[0];
          second = begin(client);
          return first.settled;
        }).then(function (outcome) {
          expectCode(outcome.value, 'budget.cancelled');
          return tick();
        }).then(function () {
          expect(posted(client)).toHaveLength(1);
          w.say({ type: 'cancelled', session: posted(client)[0].session });
          return waitSent(client, 2);
        }).then(function () {
          var session = posted(client)[1].session;
          expect(session).not.toBe(posted(client)[0].session);
          w.say({ type: 'replayDone', session: posted(client)[0].session, analysis: { marker: 'old' } });
          w.say({ type: 'replayDone', session: session, analysis: { marker: 'new' } });
          return second.promise;
        }).then(function (analysis) {
          expect(analysis.marker).toBe('new');
          // Now a generation that is cancelled, and a replay that has to wait behind it.
          var generation = failure(client.generate(cfg({ seed: 4 }), null));
          return until(function () { return w.ofType('generate').length === 1; }).then(function () {
            expect(client.cancel()).toBe(true);
            return generation;
          });
        }).then(function () {
          var third = begin(client);
          return tick().then(function () {
            expect(posted(client)).toHaveLength(2);
            w.say({ type: 'cancelled', session: w.ofType('generate')[0].session });
            return waitSent(client, 3);
          }).then(function () {
            w.say({ type: 'replayDone', session: posted(client)[2].session, analysis: { marker: 'third' } });
            return third.promise;
          });
        }).then(function (analysis) {
          expect(analysis.marker).toBe('third');
          client.dispose();
        });
      });

    it('a worker that does not answer the cancel of a replay is terminated, and the next replay goes to a ' +
      'new worker', function () {
      var client = makeClient({ factory: { ack: false }, killAfterMs: 15 });
      var first = begin(client);
      var second;
      return waitSent(client, 1).then(function () {
        expect(client.cancelReplay()).toBe(true);
        second = begin(client);
        return first.settled;
      }).then(function () {
        return until(function () { return client.factory.made.length === 2; });
      }).then(function () {
        expect(client.factory.made[0].terminated).toBe(true);
        return until(function () { return client.factory.made[1].ofType('replay').length === 1; });
      }).then(function () {
        var fresh = client.factory.made[1];
        fresh.say({ type: 'replayDone', session: fresh.ofType('replay')[0].session,
          analysis: { marker: 'b' } });
        return second.promise;
      }).then(function (analysis) {
        expect(analysis.marker).toBe('b');
        client.dispose();
      });
    });

    it('the worker dying mid-replay rejects it; a replay that was waiting goes to a new worker', function () {
      var client = makeClient();
      var first = begin(client);
      return waitSent(client, 1).then(function () {
        client.factory.made[0].onerror({ message: 'out of memory', preventDefault: function () {} });
        return first.settled;
      }).then(function (outcome) {
        expectCode(outcome.value, 'unexpected');
        expect(outcome.value.i18nArgs.message).toBe('out of memory');
        expect(client.factory.made[0].terminated).toBe(true);
        var second = begin(client);
        return until(function () { return client.factory.made.length === 2; }).then(function () {
          return until(function () { return client.factory.made[1].ofType('replay').length === 1; });
        }).then(function () {
          var fresh = client.factory.made[1];
          fresh.say({ type: 'replayDone', session: fresh.ofType('replay')[0].session,
            analysis: { marker: 'c' } });
          return second.promise;
        });
      }).then(function () {
        client.dispose();
      });
    });

    it('a result that cannot be sent rejects the replay and leaves the worker usable', function () {
      var client = makeClient();
      return failure(client.replay({})).then(function (err) {
        expectCode(err, 'unexpected');
        var run = begin(client);
        return waitSent(client, 1).then(function () {
          client.factory.made[0].say({ type: 'replayDone', session: posted(client)[0].session,
            analysis: { marker: 'ok' } });
          return run.promise;
        });
      }).then(function (analysis) {
        expect(analysis.marker).toBe('ok');
        client.dispose();
      });
    });

    it('dispose() rejects the replay and terminates the worker', function () {
      var client = makeClient({ factory: { ack: false } });
      var run = begin(client);
      return waitSent(client, 1).then(function () {
        client.dispose();
        return run.settled;
      }).then(function (outcome) {
        expectCode(outcome.value, 'budget.cancelled');
        expect(client.factory.made[0].terminated).toBe(true);
      });
    });

    it('the shared client and the created clients expose replay and cancelReplay', function () {
      ['replay', 'cancelReplay'].forEach(function (name) {
        expect(typeof CLIENT[name]).toBe('function');
        expect(typeof makeClient()[name]).toBe('function');
      });
      expect(CLIENT.cancelReplay()).toBe(false);
      CLIENT.dispose();
    });
  });

  describe('SG.workerClient: replay when the worker is gone (nothing runs on the page alone)', function () {
    /** A client whose first worker starts and whose replacements cannot be built. */
    function brittleClient(extra) {
      var made = [];
      var client = CLIENT.create(Object.assign({
        readyTimeoutMs: 40,
        killAfterMs: 30,
        yieldFn: function () { return Promise.resolve(); },
        paintFn: function () { return null; },
        chunkMs: 0,
        workerFactory: function () {
          if (made.length > 0) throw new Error('SecurityError');
          var w = createFakeWorker();
          made.push(w);
          return w;
        }
      }, extra));
      client.made = made;
      client.kill = function () { made[0].onerror({ message: 'died', preventDefault: function () {} }); };
      return client;
    }

    it('a worker that fails after ready() without consent: budget.cancelled / replayConsentRequired, ' +
      'nothing runs on the page', function () {
      return withPrepare(null, function (counter) {
        var client = brittleClient();
        return client.ready().then(function (mode) {
          expect(mode).toBe('worker');
          client.kill();
          return failure(client.replay(replayResult()));
        }).then(function (err) {
          expectCode(err, 'budget.cancelled');
          expect(err.i18nArgs.reason).toBe('replayConsentRequired');
          return failure(client.replay(replayResult(), { allowMain: false }));
        }).then(function (err) {
          expect(err.i18nArgs.reason).toBe('replayConsentRequired');
          expect(counter.calls).toBe(0);
          client.dispose();
        });
      });
    });

    it('with the explicit consent the same failure runs the replay on the page, once', function () {
      return withPrepare(null, function (counter) {
        var client = brittleClient();
        return client.ready().then(function () {
          client.kill();
          return client.replay(replayResult(), { allowMain: true });
        }).then(function (analysis) {
          expectSameAnalysis(analysis, replayAnalysis());
          expect(counter.calls).toBe(1);
          client.dispose();
        });
      });
    });

    it('forceMode worker: a generation that needs a replacement worker is rejected, no run on the page; ' +
      'the default mode still falls back', function () {
      return withPipelineCount(function (counter) {
        var forced = brittleClient({ forceMode: 'worker' });
        return forced.ready().then(function () {
          forced.kill();
          return failure(forced.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' })));
        }).then(function (err) {
          expectCode(err, 'unexpected');
          expect(counter.calls).toBe(0);
          forced.dispose();
          var auto = brittleClient();
          return auto.ready().then(function () {
            auto.kill();
            return auto.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }));
          }).then(function (result) {
            expect(result.givens.length).toBe(16);
            expect(counter.calls).toBeGreaterThan(0);
            expect(auto.mode).toBe('main');
            auto.dispose();
          });
        });
      });
    });

    it('forceMode worker: a replay is rejected too, even with the consent', function () {
      return withPrepare(null, function (counter) {
        var client = brittleClient({ forceMode: 'worker' });
        return client.ready().then(function () {
          client.kill();
          return failure(client.replay(replayResult(), { allowMain: true }));
        }).then(function (err) {
          expectCode(err, 'unexpected');
          expect(counter.calls).toBe(0);
          client.dispose();
        });
      });
    });
  });

  describe('SG.workerClient: replay on the page (main mode, only when asked)', function () {
    function mainReplayClient(extra) {
      var yields = { count: 0 };
      var made = { count: 0 };
      var client = CLIENT.create(Object.assign({
        forceMode: 'main',
        chunkMs: 0,
        workerFactory: function () { made.count++; throw new Error('no worker expected'); },
        paintFn: function () { return null; },
        yieldFn: function () {
          yields.count++;
          return Promise.resolve();
        }
      }, extra));
      client.yields = yields;
      client.workersMade = made;
      return client;
    }

    it('runs in slices, reports every count of positions once, and resolves with the analysis of ' +
      'SG.replay.analyse', function () {
      var client = mainReplayClient();
      var progress = [];
      return client.replay(replayResult(), {
        allowMain: true, onProgress: function (p) { progress.push(p); }
      }).then(function (analysis) {
        var n = positionsOfReplay();
        expectSameAnalysis(analysis, replayAnalysis());
        expect(isInt32(analysis.moves[1].values)).toBe(true);
        expect(progress.map(function (p) { return p.done; })).toEqual(
          Array.apply(null, Array(n)).map(function (x, i) { return i + 1; }));
        expect(progress.every(function (p) { return p.total === n; })).toBe(true);
        expect(client.yields.count).toBeGreaterThan(n);
        expect(client.workersMade.count).toBe(0);
        expect(client.cancelReplay()).toBe(false);
        client.dispose();
      });
    });

    it('cancelReplay() between two slices rejects at once, stops the work, and no progress follows',
      function () {
        var gates = [];
        var client = mainReplayClient({
          yieldFn: function () { return new Promise(function (resolve) { gates.push(resolve); }); }
        });
        var progress = [];
        var run = failure(client.replay(replayResult(), {
          allowMain: true, onProgress: function (p) { progress.push(p); }
        }));
        return until(function () { return gates.length === 1; }).then(function () {
          expect(progress).toEqual([{ done: 1, total: positionsOfReplay() }]);
          var began = performance.now();
          expect(client.cancelReplay()).toBe(true);
          return run.then(function (err) {
            expect(performance.now() - began).toBeLessThan(200);
            expectCode(err, 'budget.cancelled');
            gates[0]();
            return tick();
          });
        }).then(function () {
          expect(gates).toHaveLength(1);
          expect(progress).toHaveLength(1);
          expect(client.cancelReplay()).toBe(false);
          client.dispose();
        });
      });

    it('a consumer that cancels inside its progress callback ends the replay without resolving it',
      function () {
        var client = mainReplayClient();
        var calls = 0;
        return failure(client.replay(replayResult(), {
          allowMain: true,
          onProgress: function () {
            calls++;
            if (calls === 2) client.cancelReplay();
          }
        })).then(function (err) {
          expectCode(err, 'budget.cancelled');
          return tick();
        }).then(function () {
          expect(calls).toBe(2);
          client.dispose();
        });
      });

    it('without allowMain: true nothing runs: budget.cancelled with the reason replayConsentRequired',
      function () {
        return withPrepare(null, function (counter) {
          var client = mainReplayClient();
          return failure(client.replay(replayResult())).then(function (err) {
            expectCode(err, 'budget.cancelled');
            expect(err.i18nArgs.reason).toBe('replayConsentRequired');
            return failure(client.replay(replayResult(), { allowMain: false, onProgress: function () {} }));
          }).then(function (err) {
            expect(err.i18nArgs.reason).toBe('replayConsentRequired');
            return failure(client.replay(replayResult(), { allowMain: 'yes' }));
          }).then(function (err) {
            expect(err.i18nArgs.reason).toBe('replayConsentRequired');
            expect(counter.calls).toBe(0);
            expect(client.yields.count).toBe(0);
            client.dispose();
          });
        });
      });

    it('a replay during a generation is refused as busy', function () {
      var gates = [];
      var client = mainReplayClient({
        yieldFn: function () { return new Promise(function (resolve) { gates.push(resolve); }); }
      });
      var generation = failure(client.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }), null));
      return until(function () { return gates.length === 1; }).then(function () {
        return failure(client.replay(replayResult(), { allowMain: true }));
      }).then(function (err) {
        expectCode(err, 'unexpected');
        expect(err.i18nArgs.message).toBe('busy');
        expect(client.cancel()).toBe(true);
        return generation;
      }).then(function (err) {
        expectCode(err, 'budget.cancelled');
        client.dispose();
      });
    });

    it('a generation cancels a running replay, whose work stops', function () {
      var gates = [];
      var client = mainReplayClient({
        yieldFn: function () { return new Promise(function (resolve) { gates.push(resolve); }); }
      });
      var progress = [];
      var replay = failure(client.replay(replayResult(), {
        allowMain: true, onProgress: function (p) { progress.push(p); }
      }));
      var generation;
      return until(function () { return gates.length === 1; }).then(function () {
        generation = failure(client.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }), null));
        return replay;
      }).then(function (err) {
        expectCode(err, 'budget.cancelled');
        gates[0]();
        return tick();
      }).then(function () {
        expect(progress).toHaveLength(1);
        expect(client.cancel()).toBe(true);
        return generation;
      }).then(function (err) {
        expectCode(err, 'budget.cancelled');
        client.dispose();
      });
    });

    it('nothing starts by itself: creating a client, ready(), mode and generations never call ' +
      'SG.replay.prepare; one replay with the consent calls it once', function () {
      return withPrepare(null, function (counter) {
        var mainClient = mainReplayClient();
        var workerClient = makeClient();
        expect(mainClient.mode).toBe('main');
        var generation = workerClient.generate(cfg(), null);
        return mainClient.ready().then(function () {
          return mainClient.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }), null);
        }).then(function () {
          return until(function () { return workerClient.factory.made.length > 0 &&
            workerClient.factory.made[0].ofType('generate').length === 1; });
        }).then(function () {
          var w = workerClient.factory.made[0];
          w.say({ type: 'done', session: w.ofType('generate')[0].session, result: classic4Wire() });
          return generation;
        }).then(function () {
          expect(workerClient.mode).toBe('worker');
          expect(counter.calls).toBe(0);
          expect(workerClient.factory.made[0].ofType('replay')).toHaveLength(0);
          return mainClient.replay(replayResult(), { allowMain: true });
        }).then(function () {
          expect(counter.calls).toBe(1);
          mainClient.dispose();
          workerClient.dispose();
        });
      });
    });

    it('an analysis that throws rejects with that error; a result that is no puzzle too', function () {
      var boom = new Error('boom');
      return withPrepare(function () { throw boom; }, function () {
        var client = mainReplayClient();
        return failure(client.replay(replayResult(), { allowMain: true })).then(function (err) {
          expect(err).toBe(boom);
          client.dispose();
        });
      }).then(function () {
        var client = mainReplayClient();
        return failure(client.replay({ givens: null }, { allowMain: true })).then(function (err) {
          expect(err instanceof Error).toBe(true);
          client.dispose();
        });
      });
    });

    it('reports the last count before it completes: a one-slice iterator, repeated counts of the ' +
      'explanations, and a fallback that yields nothing', function () {
      var order = [];
      function watch(name) {
        return {
          allowMain: true,
          onProgress: function (p) { order.push(name + ':' + p.done + '/' + p.total); }
        };
      }
      function finish(name) { return function () { order.push(name + ':resolved'); }; }
      var oneSlice = stubPrepare([{ done: 1, total: 1 }], { stats: { positions: 1 } });
      var repeated = stubPrepare([{ done: 1, total: 2 }, { done: 2, total: 2 }, { done: 2, total: 2 },
        { done: 2, total: 2 }], { stats: { positions: 2 } });
      var nothing = stubPrepare([], { stats: { positions: 3 } });
      return withPrepare(oneSlice, function () {
        return mainReplayClient({ chunkMs: 1e9, now: function () { return 0; } })
          .replay(replayResult(), watch('one')).then(finish('one'));
      }).then(function () {
        return withPrepare(repeated, function () {
          return mainReplayClient().replay(replayResult(), watch('rep')).then(finish('rep'));
        });
      }).then(function () {
        return withPrepare(nothing, function () {
          return mainReplayClient().replay(replayResult(), watch('none')).then(finish('none'));
        });
      }).then(function () {
        expect(order).toEqual(['one:1/1', 'one:resolved', 'rep:1/2', 'rep:2/2', 'rep:resolved',
          'none:3/3', 'none:resolved']);
      });
    });
  });

  describe('SG.app.directClient: replay (the client of a page without SG.workerClient)', function () {
    var direct = SG.app && SG.app.directClient;

    it('resolves with the analysis of SG.replay.analyse, in slices, reporting each count once', function () {
      var progress = [];
      return direct.replay(replayResult(), {
        allowMain: true, onProgress: function (p) { progress.push(p); }
      }).then(function (analysis) {
        var n = positionsOfReplay();
        expectSameAnalysis(analysis, replayAnalysis());
        expect(isInt32(analysis.moves[1].values)).toBe(true);
        expect(progress.length).toBeGreaterThan(0);
        expect(progress[progress.length - 1]).toEqual({ done: n, total: n });
        for (var i = 1; i < progress.length; i++) {
          expect(progress[i].done).toBeGreaterThan(progress[i - 1].done);
        }
        expect(direct.cancelReplay()).toBe(false);
      });
    });

    it('cancelReplay() rejects with budget.cancelled: before the first slice, and from its own progress ' +
      'callback', function () {
      var pending = failure(direct.replay(replayResult(), { allowMain: true }));
      expect(direct.cancelReplay()).toBe(true);
      expect(direct.cancelReplay()).toBe(false);
      return pending.then(function (err) {
        expectCode(err, 'budget.cancelled');
        var calls = 0;
        return failure(direct.replay(replayResult(), {
          allowMain: true,
          onProgress: function () {
            calls++;
            direct.cancelReplay();
          }
        })).then(function (second) {
          expectCode(second, 'budget.cancelled');
          return sleep(30).then(function () { expect(calls).toBe(1); });
        });
      });
    });

    it('needs allowMain: true, and a newer replay replaces the running one', function () {
      return withPrepare(null, function (counter) {
        return failure(direct.replay(replayResult())).then(function (err) {
          expectCode(err, 'budget.cancelled');
          expect(err.i18nArgs.reason).toBe('replayConsentRequired');
          expect(counter.calls).toBe(0);
          var first = failure(direct.replay(replayResult(), { allowMain: true }));
          var second = direct.replay(replayResult(), { allowMain: true });
          return first.then(function (replaced) {
            expectCode(replaced, 'budget.cancelled');
            return second;
          });
        }).then(function (analysis) {
          expectSameAnalysis(analysis, replayAnalysis());
        });
      });
    });

    it('a generation cancels the running replay; a replay while a generation waits to paint is busy',
      function () {
        var config = cfg({ variantId: 'classic4', difficulty: 'veryEasy' });
        var running = failure(direct.replay(replayResult(), { allowMain: true }));
        var generation = direct.generate(config, null);
        return running.then(function (err) {
          expectCode(err, 'budget.cancelled');
          return failure(direct.replay(replayResult(), { allowMain: true }));
        }).then(function (err) {
          expectCode(err, 'unexpected');
          expect(err.i18nArgs.message).toBe('busy');
          return generation;
        }).then(function (result) {
          expect(result.givens.length).toBe(16);
        });
      });

    it('rejects with the error of an analysis that throws, and reports the last count first', function () {
      var boom = new Error('boom');
      var order = [];
      return withPrepare(function () { throw boom; }, function () {
        return failure(direct.replay(replayResult(), { allowMain: true }));
      }).then(function (err) {
        expect(err).toBe(boom);
        var oneSlice = stubPrepare([{ done: 1, total: 1 }], { stats: { positions: 1 } });
        return withPrepare(oneSlice, function () {
          return direct.replay(replayResult(), {
            allowMain: true, onProgress: function (p) { order.push('progress:' + p.done); }
          }).then(function () { order.push('resolved'); });
        });
      }).then(function () {
        var nothing = stubPrepare([], { stats: { positions: 3 } });
        return withPrepare(nothing, function () {
          return direct.replay(replayResult(), {
            allowMain: true, onProgress: function (p) { order.push('progress:' + p.done); }
          }).then(function () { order.push('resolved'); });
        });
      }).then(function () {
        // The latest yield of a slice is kept even when the same slice then returns the analysis.
        var late = stubPrepare([{ done: 1, total: 3 }, { done: 2, total: 3 }], { stats: { positions: 3 } });
        return withPrepare(late, function () {
          return direct.replay(replayResult(), {
            allowMain: true, onProgress: function (p) { order.push('progress:' + p.done); }
          }).then(function () { order.push('resolved'); });
        });
      }).then(function () {
        expect(order).toEqual(['progress:1', 'resolved', 'progress:3', 'resolved', 'progress:2', 'progress:3',
          'resolved']);
      });
    });
  });

  // The real worker script in a vm context behind a fake Worker (Node only)

  describe('js/worker/gen.worker.js', function () {
    if (!node) {
      it('needs Node (vm) to run the worker script outside a browser', function () {
        SG.test.skip('browser: the worker is checked in a real Worker');
      });
      return;
    }

    var workerPath = node.path.join(node.root, 'js', 'worker', 'gen.worker.js');
    var workerSource = node.fs.readFileSync(workerPath, 'utf8');
    var sources = {};

    function readSource(abs) {
      if (sources[abs] === undefined) sources[abs] = node.fs.readFileSync(abs, 'utf8');
      return sources[abs];
    }

    function scriptsOf(text) {
      var block = /const SCRIPTS = \[([\s\S]*?)\];/.exec(text)[1];
      return block.split('\n').map(function (line) { return /'([^']+)'/.exec(line); })
        .filter(Boolean).map(function (m) { return m[1]; });
    }

    /**
     * Runs gen.worker.js in its own global scope, with an `importScripts` that reads the files the way a
     * worker would (relative to js/worker/), and a Worker stand-in in front of it. The worker's event loop is
     * a list of tasks that the test runs, so the order of messages and slices is under its control.
     */
    function createLoopback(options) {
      var opts = options || {};
      var tasks = [];
      var ctx = node.vm.createContext({});
      var toWorkerRealm = node.vm.runInContext('(function (text) { return JSON.parse(text); })', ctx);
      var w = {
        onmessage: null,
        onerror: null,
        terminated: false,
        fromWorker: [],
        toWorker: [],
        loaded: [],
        tasks: tasks,
        postMessage: function (message) {
          // Strict like a real postMessage, then rebuilt in the realm of the worker (its own prototypes).
          var copy = toWorkerRealm(JSON.stringify(structuredClone(message)));
          w.toWorker.push(copy);
          tasks.push(function () { ctx.onmessage({ data: copy }); });
        },
        terminate: function () {
          w.terminated = true;
          tasks.length = 0;
        },
        ofType: function (type) {
          return w.fromWorker.filter(function (m) { return m.type === type; });
        },
        /** Runs up to `n` tasks of the worker (all when omitted); returns how many ran. */
        run: function (n) {
          var ran = 0;
          while (tasks.length > 0 && (n === undefined || ran < n)) {
            tasks.shift()();
            ran++;
          }
          return ran;
        }
      };
      ctx.self = ctx;
      ctx.setTimeout = function (fn) { tasks.push(fn); return tasks.length; };
      ctx.structuredClone = structuredClone;
      ctx.performance = performance;
      ctx.console = console;
      ctx.importScripts = function () {
        if (opts.failLoad) throw new Error('NetworkError: ' + opts.failLoad);
        for (var i = 0; i < arguments.length; i++) {
          var abs = node.path.resolve(node.root, 'js', 'worker', arguments[i]);
          w.loaded.push(node.path.relative(node.root, abs).split('\\').join('/'));
          node.vm.runInContext(readSource(abs), ctx, { filename: abs });
        }
      };
      ctx.postMessage = function (message) {
        var copy = structuredClone(message);
        w.fromWorker.push(copy);
        if (w.onmessage && !w.holdReplies) w.onmessage({ data: copy });
      };
      node.vm.runInContext(workerSource, ctx, { filename: workerPath });
      w.context = ctx;
      return w;
    }

    /** A client whose worker is a loopback and whose event loop runs by itself, one task at a time. */
    function loopClient(options) {
      var loop = createLoopback(options);
      var timer = null;
      var running = true;
      function pump() {
        if (!running) return;
        loop.run(1);
        timer = setImmediate(pump);
      }
      var client = CLIENT.create(Object.assign({ workerFactory: function () { return loop; } }, options));
      var originalDispose = client.dispose;
      client.dispose = function () {
        running = false;
        if (timer !== null) clearImmediate(timer);
        originalDispose();
      };
      client.loop = loop;
      if (!options || !options.manual) timer = setImmediate(pump);
      else running = false;
      return client;
    }

    it('loads in a bare global scope, loads exactly that list, and answers the handshake', function () {
      var w = createLoopback();
      expect(w.loaded).toEqual(scriptsOf(workerSource).map(function (rel) {
        return node.path.relative(node.root, node.path.resolve(node.root, 'js', 'worker', rel))
          .split('\\').join('/');
      }));
      expect(typeof w.context.SG.pipeline.runSteps).toBe('function');
      expect(w.context.SG.workerClient).toBeUndefined();
      expect(w.context.SG.app).toBeUndefined();
      w.postMessage({ type: 'ping', id: 4 });
      w.run();
      expect(w.fromWorker).toEqual([{ type: 'pong', id: 4, ok: true }]);
    });

    it('a failed import is reported by the handshake and by every generate', function () {
      var w = createLoopback({ failLoad: 'blocked' });
      w.postMessage({ type: 'ping', id: 1 });
      w.postMessage({ type: 'generate', session: 3, config: cfg() });
      w.run();
      expect(w.fromWorker[0].ok).toBe(false);
      expect(w.fromWorker[0].error.code).toBe('unexpected');
      expect(w.fromWorker[1].type).toBe('error');
      expect(w.fromWorker[1].session).toBe(3);
      var fallback = loopClient({ failLoad: 'blocked', readyTimeoutMs: 500 });
      return fallback.ready().then(function (mode) {
        expect(mode).toBe('main');
        expect(fallback.loop.terminated).toBe(true);
        fallback.dispose();
      });
    });

    it('runs a generation in slices and speaks the protocol: batches of events, then done', function () {
      var w = createLoopback();
      var c = cfg({ variantId: 'classic9', difficulty: 'normal', seed: 12 });
      w.postMessage({ type: 'generate', session: 7, config: c,
        options: { chunkMs: 0, batchMs: 1e9, maxBatch: 6 } });
      var slices = w.run();
      expect(slices).toBeGreaterThan(50);
      var types = w.fromWorker.map(function (m) { return m.type; });
      expect(types[types.length - 1]).toBe('done');
      expect(types.slice(0, -1).every(function (t) {
        return t === 'events' || t === 'checkpoint';
      })).toBe(true);
      w.ofType('checkpoint').forEach(function (m) { expect(m.session).toBe(7); });
      var events = [];
      w.ofType('events').forEach(function (m, i, list) {
        expect(m.session).toBe(7);
        expect(m.events.length).toBeGreaterThan(0);
        expect(m.events.length).toBeLessThan(7);
        if (i < list.length - 1) expect(m.events).toHaveLength(6);
        events = events.concat(m.events);
      });
      var sync = runSync(c);
      expect(shape(events)).toEqual(shape(sync.events));
      var done = w.ofType('done')[0];
      expect(done.session).toBe(7);
      expectSameResult(P.fromWire(done.result), sync.result);
    }, SLOW);

    it('flushes by time at the slice boundaries when batchMs is small', function () {
      var w = createLoopback();
      var c = cfg({ seed: 3 });
      w.postMessage({ type: 'generate', session: 1, config: c,
        options: { chunkMs: 0, batchMs: 0, maxBatch: 100000 } });
      w.run();
      var batches = w.ofType('events');
      expect(batches.length).toBeGreaterThan(20);
      var events = [];
      batches.forEach(function (m) { events = events.concat(m.events); });
      expect(shape(events)).toEqual(shape(runSync(c).events));
    }, SLOW);

    it('a cancel between slices stops the run at the next boundary, and is answered', function () {
      var w = createLoopback();
      w.postMessage({ type: 'generate', session: 2, config: cfg({ variantId: 'samurai', difficulty: 'normal',
        seed: 3 }), options: { chunkMs: 0 } });
      w.run(8);
      expect(w.fromWorker.filter(function (m) { return m.type === 'done'; })).toHaveLength(0);
      w.postMessage({ type: 'cancel', session: 2 });
      var before = w.tasks.length;
      expect(before).toBeGreaterThan(1);
      // One more slice may run before the message is read; after the message nothing runs.
      var ran = w.run();
      expect(ran).toBeLessThan(4);
      expect(w.ofType('cancelled')).toEqual([{ type: 'cancelled', session: 2 }]);
      expect(w.ofType('done')).toHaveLength(0);
      expect(w.ofType('error')).toHaveLength(0);
      // The worker is free: the next generate runs to its end.
      w.postMessage({ type: 'generate', session: 3,
        config: cfg({ variantId: 'classic4', difficulty: 'veryEasy' }) });
      w.run();
      expect(w.ofType('done').map(function (m) { return m.session; })).toEqual([3]);
    }, SLOW);

    it('a new generate replaces a run in progress; a cancel for another session changes nothing',
      function () {
        var w = createLoopback();
        w.postMessage({ type: 'generate', session: 1, config: cfg({ seed: 1 }), options: { chunkMs: 0 } });
        w.run(5);
        w.postMessage({ type: 'cancel', session: 99 });
        w.run(3);
        w.postMessage({ type: 'generate', session: 2, config: cfg({ seed: 2 }), options: { chunkMs: 0 } });
        w.run();
        expect(w.ofType('done').map(function (m) { return m.session; })).toEqual([2]);
        var sessions = w.ofType('events').map(function (m) { return m.session; });
        expect(sessions.every(function (s) { return s === 1 || s === 2; })).toBe(true);
        expect(w.ofType('cancelled').map(function (m) { return m.session; })).toEqual([99]);
      }, SLOW);

    it('reports an error of the pipeline as plain data after its events', function () {
      var w = createLoopback();
      w.postMessage({ type: 'generate', session: 5, config: { variantId: 'nope' } });
      w.run();
      var types = w.fromWorker.map(function (m) { return m.type; });
      expect(types).toEqual(['events', 'error']);
      var error = w.ofType('error')[0].error;
      expect(error.code).toBe('variant.unknown');
      expect(error.i18nArgs).toBeTruthy();
      expect(w.ofType('events')[0].events[w.ofType('events')[0].events.length - 1].type).toBe('error');
      var err = SG.i18n && SG.i18n.tError ? SG.i18n.tError(error) : '';
      expect(typeof err).toBe('string');
    });

    it('stops a run that exceeds its time limit (active time) with budget.exceeded', function () {
      var w = createLoopback();
      w.postMessage({ type: 'generate', session: 6, config: cfg({ difficulty: 'nightmare', seed: 5 }),
        options: { budgetMs: 0.000001, chunkMs: 0 } });
      w.run();
      var error = w.ofType('error')[0];
      expect(error).toBeTruthy();
      expect(['budget.exceeded']).toContain(error.error.code);
    }, SLOW);

    it('ignores messages it does not know', function () {
      var w = createLoopback();
      w.postMessage(null);
      w.postMessage({ type: 'what' });
      w.postMessage('text');
      w.run();
      expect(w.fromWorker).toEqual([]);
    });

    var SAME_CASES = [
      { variantId: 'classic9', difficulty: 'normal', seed: 5, trace: 'summary' },
      { variantId: 'classic6', difficulty: 'veryEasy', seed: 2, trace: 'full' },
      { variantId: 'killer', difficulty: 'easy', seed: 3, trace: 'summary' },
      { variantId: 'greaterThan', difficulty: 'easy', seed: 4, trace: 'summary' },
      { variantId: 'jigsaw9', difficulty: 'easy', seed: 2, trace: 'summary' },
      { variantId: 'wordoku', difficulty: 'easy', seed: 6, trace: 'summary',
        variantOptions: { language: 'vi' } },
      { variantId: 'samurai', difficulty: 'veryEasy', seed: 1, trace: 'summary' },
      { variantId: 'flower', difficulty: 'veryEasy', seed: 1, trace: 'full' },
      { variantId: 'mega16', difficulty: 'veryEasy', seed: 1, trace: 'summary' }
    ];

    SAME_CASES.forEach(function (c) {
      it(caseName(c) + ': worker mode and main thread mode give identical results and traces', function () {
        var worker = loopClient();
        var main = CLIENT.create({
          forceMode: 'main', chunkMs: 0, yieldFn: function () { return Promise.resolve(); }
        });
        var workerEvents = [];
        var mainEvents = [];
        var sync = runSync(c);
        return worker.generate(c, function (e) { workerEvents.push(e); }).then(function (viaWorker) {
          expect(worker.mode).toBe('worker');
          return main.generate(c, function (e) { mainEvents.push(e); }).then(function (viaMain) {
            expect(main.mode).toBe('main');
            expectSameResult(viaWorker, viaMain);
            expectSameResult(viaWorker, sync.result);
            expect(shape(workerEvents)).toEqual(shape(mainEvents));
            expect(shape(workerEvents)).toEqual(shape(sync.events));
            expect(workerEvents.length).toBeGreaterThan(5);
            expect(SG.model.validate(viaWorker.model).ok).toBe(true);
            expect(SG.dfs.countSolutions(viaWorker.model, viaWorker.givens, 2)).toBe(1);
            worker.dispose();
            main.dispose();
          });
        });
      }, SLOW);
    });

    it('the real worker file and pipeline give their best checkpoint at the request deadline (T20b)',
      function () {
        var clock = 0;
        var client = loopClient({ manual: true, chunkMs: 0, batchMs: 0, now: function () { return clock; } });
        var loop = client.loop;
        var settled = null;
        var before = 0;
        client.generate(cfg({ variantId: 'classic9', difficulty: 'master', seed: 15, trace: 'off' }), null)
          .then(function (r) { settled = { ok: true, value: r }; },
            function (e) { settled = { ok: false, value: e }; });
        return until(function () {
          loop.run(1);
          return loop.ofType('checkpoint').length > 0;
        }, 30000).then(function () {
          before = loop.ofType('checkpoint').length;
          clock = 120000;
          return until(function () {
            loop.run(1);
            return settled !== null;
          }, 30000);
        }).then(function () {
          expect(settled.ok).toBe(true);
          var r = settled.value;
          var best = P.fromWire(loop.ofType('checkpoint')[before - 1].result);
          expect(r.timed).toBe(true);
          expect(r.warnings[0]).toBe('generation.timed');
          expect(r.exact).toBe(best.exact);
          expect(Array.from(r.givens)).toEqual(Array.from(best.givens));
          expect(r.rating.score).toBe(best.rating.score);
          expect(loop.toWorker.some(function (m) { return m.type === 'cancel'; })).toBe(true);
          loop.run();
          expect(loop.ofType('cancelled')).toHaveLength(1);
          expect(loop.ofType('done')).toHaveLength(0);
          client.dispose();
        });
      }, SLOW);

    it('cancel through the client in worker mode: rejected at once, the worker stops within a slice',
      function () {
        var client = loopClient({ manual: true, killAfterMs: 5000, chunkMs: 0, batchMs: 0 });
        var loop = client.loop;
        var events = [];
        var run = failure(client.generate(cfg({ variantId: 'samurai', difficulty: 'normal', seed: 4 }),
          function (e) { events.push(e); }));
        // The page's turn: run the worker's tasks one at a time until the generate message was sent.
        return until(function () {
          loop.run(1);
          return loop.toWorker.some(function (m) { return m.type === 'generate'; });
        }).then(function () {
          loop.run(40);
          expect(events.length).toBeGreaterThan(0);
          expect(loop.ofType('done')).toHaveLength(0);
          var began = performance.now();
          expect(client.cancel()).toBe(true);
          return run.then(function (err) {
            expect(performance.now() - began).toBeLessThan(200);
            expectCode(err, 'budget.cancelled');
            var seen = events.length;
            // The worker reads the cancel before its next slice and stops.
            expect(loop.run()).toBeLessThan(4);
            expect(loop.ofType('done')).toHaveLength(0);
            expect(loop.ofType('cancelled')).toHaveLength(1);
            expect(loop.terminated).toBe(false);
            expect(events).toHaveLength(seen);
            client.dispose();
          });
        });
      }, SLOW);

    it('overlapping generates through the client in worker mode: only the second finishes, no events mix',
      function () {
        var client = loopClient({ chunkMs: 0, batchMs: 0 });
        var first = [];
        var second = [];
        var firstRun = failure(client.generate(cfg({ variantId: 'samurai', difficulty: 'normal', seed: 1 }),
          function (e) { first.push(e); }));
        return until(function () { return first.length > 0; }).then(function () {
          var secondRun = client.generate(cfg({ variantId: 'jigsaw9', difficulty: 'easy', seed: 2 }),
            function (e) { second.push(e); });
          return firstRun.then(function (err) {
            expectCode(err, 'budget.cancelled');
            return secondRun;
          });
        }).then(function (result) {
          expect(result.config.variantId).toBe('jigsaw9');
          var heard = first.length;
          return tick().then(function () {
            expect(first).toHaveLength(heard);
            second.forEach(function (e) {
              if (e.i18nKey === 'configure.config') expect(e.i18nArgs.variantId).toBe('jigsaw9');
              if (e.i18nKey === 'buildModel.model') expect(e.i18nArgs.variantId).toBe('jigsaw9');
            });
            expect(second[second.length - 1].type).toBe('done');
            expect(client.loop.terminated).toBe(false);
            client.dispose();
          });
        });
      }, SLOW);

    function replayMessage(session, options, mutate) {
      var wire = SG.replay.toPlainWire(replayResult());
      if (mutate) mutate(wire);
      return { type: 'replay', session: session, result: wire, options: options };
    }

    function range(n) {
      return Array.apply(null, Array(n)).map(function (x, i) { return i + 1; });
    }

    function doneValues(messages) {
      return messages.map(function (m) { return m.done; });
    }

    it('replays in slices: progress 1…N with total N, then the analysis of SG.replay.analyse, ' +
      'its boards still Int32Arrays', function () {
      var n = positionsOfReplay();
      var w = createLoopback();
      w.postMessage(replayMessage(5, { chunkMs: 0 }));
      expect(w.run()).toBeGreaterThan(n);
      expect(w.fromWorker.every(function (m) { return m.session === 5; })).toBe(true);
      var progress = w.ofType('replayProgress');
      expect(doneValues(progress)).toEqual(range(n));
      expect(progress.every(function (m) { return m.total === n; })).toBe(true);
      expect(w.fromWorker[w.fromWorker.length - 1].type).toBe('replayDone');
      expect(w.fromWorker.filter(function (m) { return m.type !== 'replayProgress'; })).toHaveLength(1);
      var analysis = w.ofType('replayDone')[0].analysis;
      expectSameAnalysis(analysis, replayAnalysis());
      expect(isInt32(analysis.moves[1].values)).toBe(true);
      expect(analysis.views.details.steps.length).toBeGreaterThan(5);
    });

    it('with the default slice it answers at least the last progress, then done; options guards are ' +
      'passed only when positive numbers', function () {
      var w = createLoopback();
      w.postMessage(replayMessage(6, undefined));
      w.run();
      var n = positionsOfReplay();
      var answers = w.fromWorker.filter(function (m) { return m.session === 6; });
      expect(answers.length).toBeGreaterThan(1);
      expect(answers[answers.length - 1].type).toBe('replayDone');
      expect(answers[answers.length - 2]).toEqual({ type: 'replayProgress', session: 6, done: n, total: n });
      expect(w.ofType('replayDone')).toHaveLength(1);
      var seen = [];
      w = createLoopback();
      w.context.SG.replay.prepare = function (result, options) {
        seen.push(options);
        return stubPrepare([], { stats: { positions: 1 } })();
      };
      w.postMessage(replayMessage(8, { rateNodes: 123, countNodes: -4, probeNodes: 'many', chunkMs: 0 }));
      w.postMessage(replayMessage(9, { countNodes: 5, probeNodes: 7 }));
      w.postMessage(replayMessage(10));
      w.run();
      expect(JSON.parse(JSON.stringify(seen))).toEqual(
        [{ rateNodes: 123 }, { countNodes: 5, probeNodes: 7 }, {}]);
    });

    it('a cancel between slices stops the replay at the next boundary, is answered, and frees the worker',
      function () {
        var w = createLoopback();
        w.postMessage(replayMessage(5, { chunkMs: 0 }));
        w.run(3);
        expect(w.ofType('replayDone')).toHaveLength(0);
        w.postMessage({ type: 'cancel', session: 5 });
        expect(w.run()).toBeLessThan(4);
        expect(w.ofType('cancelled')).toEqual([{ type: 'cancelled', session: 5 }]);
        expect(w.ofType('replayDone')).toHaveLength(0);
        expect(w.ofType('replayError')).toHaveLength(0);
        expect(doneValues(w.ofType('replayProgress'))).toEqual(range(w.ofType('replayProgress').length));
        expect(w.ofType('replayProgress').length).toBeLessThan(6);
        w.postMessage(replayMessage(6, { chunkMs: 0 }));
        w.run();
        expect(w.ofType('replayDone').map(function (m) { return m.session; })).toEqual([6]);
        // A cancel for another session changes nothing.
        w.postMessage(replayMessage(7, { chunkMs: 0 }));
        w.run(3);
        w.postMessage({ type: 'cancel', session: 99 });
        w.run();
        expect(w.ofType('replayDone').map(function (m) { return m.session; })).toEqual([6, 7]);
      });

    it('a generation, a replay and a cancel pre-empt a replay; nothing of a dropped job is sent after',
      function () {
        var w = createLoopback();
        var quick = cfg({ variantId: 'classic4', difficulty: 'veryEasy' });
        w.postMessage(replayMessage(5, { chunkMs: 0 }));
        w.run(2);
        w.postMessage({ type: 'generate', session: 6, config: quick, options: { chunkMs: 0 } });
        w.run();
        expect(w.ofType('replayDone')).toHaveLength(0);
        expect(w.ofType('done').map(function (m) { return m.session; })).toEqual([6]);
        expect(w.ofType('replayProgress').every(function (m) { return m.session === 5; })).toBe(true);
        expect(w.ofType('replayProgress').length).toBeLessThan(4);

        w = createLoopback();
        w.postMessage({ type: 'generate', session: 7, config: cfg({ seed: 12 }), options: { chunkMs: 0 } });
        w.run(2);
        w.postMessage(replayMessage(8, { chunkMs: 0 }));
        w.run();
        expect(w.ofType('done')).toHaveLength(0);
        expect(w.ofType('error')).toHaveLength(0);
        expect(w.ofType('replayDone').map(function (m) { return m.session; })).toEqual([8]);

        w = createLoopback();
        w.postMessage(replayMessage(9, { chunkMs: 0 }));
        w.run(2);
        w.postMessage(replayMessage(10, { chunkMs: 0 }));
        w.run();
        expect(w.ofType('replayDone').map(function (m) { return m.session; })).toEqual([10]);
        expect(w.ofType('cancelled')).toEqual([]);
        var older = w.ofType('replayProgress').filter(function (m) { return m.session === 9; });
        expect(older.length).toBeLessThan(4);
      }, SLOW);

    it('answers a replayError for a failed load, data that is not a puzzle, an iterator that throws and an ' +
      'analysis that cannot be sent', function () {
      var w = createLoopback({ failLoad: 'blocked' });
      w.postMessage(replayMessage(3, {}));
      w.run();
      expect(w.fromWorker).toHaveLength(1);
      expect(w.fromWorker[0].type).toBe('replayError');
      expect(w.fromWorker[0].session).toBe(3);
      expect(w.fromWorker[0].error.code).toBe('unexpected');

      w = createLoopback();
      w.postMessage({ type: 'replay', session: 4, result: { v: 999 }, options: {} });
      w.postMessage({ type: 'replay', session: 5, options: {} });
      w.postMessage({ type: 'replay', session: 6, result: null });
      w.run();
      expect(w.fromWorker.map(function (m) { return m.type + ':' + m.session; })).toEqual(
        ['replayError:4', 'replayError:5', 'replayError:6']);
      w.fromWorker.forEach(function (m) {
        expect(typeof m.error.code).toBe('string');
        expect(m.error.i18nArgs).toBeTruthy();
      });
      // The worker is free: the next job runs to its end.
      w.postMessage(replayMessage(7, { chunkMs: 0 }));
      w.run();
      expect(w.ofType('replayDone').map(function (m) { return m.session; })).toEqual([7]);

      w = createLoopback();
      w.context.SG.replay.prepare = function* () { throw new Error('rating failed'); };
      w.postMessage(replayMessage(8, {}));
      w.run();
      expect(w.fromWorker).toHaveLength(1);
      expect(w.fromWorker[0].type).toBe('replayError');
      expect(w.fromWorker[0].error.i18nArgs.message).toBe('rating failed');

      w = createLoopback();
      w.context.SG.replay.prepare = stubPrepare([{ done: 1, total: 1 }],
        { stats: { positions: 1 }, broken: function () {} });
      w.postMessage(replayMessage(9, {}));
      w.run();
      expect(w.fromWorker.map(function (m) { return m.type; })).toEqual(['replayProgress', 'replayError']);
      expect(w.ofType('replayError')[0].session).toBe(9);
      expect(w.ofType('error')).toHaveLength(0);
    });

    it('reports the final count before replayDone, once: a one-slice job, repeated counts of the ' +
      'explanations, a conservative analysis that yields nothing (real data without a log)', function () {
      var w = createLoopback();
      w.context.SG.replay.prepare = stubPrepare([{ done: 1, total: 1 }], { stats: { positions: 1 } });
      w.postMessage(replayMessage(1, { chunkMs: 1e9 }));
      w.run();
      expect(w.fromWorker.map(function (m) { return m.type + ':' + m.done; })).toEqual(
        ['replayProgress:1', 'replayDone:undefined']);

      w = createLoopback();
      w.context.SG.replay.prepare = stubPrepare([{ done: 1, total: 2 }, { done: 2, total: 2 },
        { done: 2, total: 2 }, { done: 2, total: 2 }], { stats: { positions: 2 } });
      w.postMessage(replayMessage(2, { chunkMs: 0 }));
      w.run();
      expect(w.fromWorker.map(function (m) { return m.type + ':' + m.done; })).toEqual(
        ['replayProgress:1', 'replayProgress:2', 'replayDone:undefined']);

      w = createLoopback();
      w.context.SG.replay.prepare = stubPrepare([{ done: 1, total: 3 }, { done: 2, total: 3 }],
        { stats: { positions: 3 } });
      w.postMessage(replayMessage(4, { chunkMs: 1e9 }));
      w.run();
      expect(w.fromWorker.map(function (m) { return m.type + ':' + m.done; })).toEqual(
        ['replayProgress:2', 'replayProgress:3', 'replayDone:undefined']);

      w = createLoopback();
      w.postMessage(replayMessage(3, {}, function (wire) { delete wire.digLog; }));
      w.run();
      var analysis = w.ofType('replayDone')[0].analysis;
      expect(analysis.fallback).toBe('noLog');
      var positions = analysis.stats.positions;
      expect(w.fromWorker.map(function (m) { return m.type; })).toEqual(['replayProgress', 'replayDone']);
      expect(w.ofType('replayProgress')[0]).toEqual({ type: 'replayProgress', session: 3, done: positions,
        total: positions });
    });

    it('through the client in worker mode: progress, then the analysis of SG.replay.analyse', function () {
      var client = loopClient({ chunkMs: 0 });
      var progress = [];
      return client.replay(replayResult(), {
        onProgress: function (p) { progress.push(p); }
      }).then(function (analysis) {
        var n = positionsOfReplay();
        expect(client.mode).toBe('worker');
        expectSameAnalysis(analysis, replayAnalysis());
        expect(isInt32(analysis.moves[1].values)).toBe(true);
        expect(progress.map(function (p) { return p.done; })).toEqual(range(n));
        expect(progress.every(function (p) { return p.total === n; })).toBe(true);
        client.dispose();
      });
    });

    it('through the client in worker mode: a generation pre-empts the replay, a replay waits behind a ' +
      'cancelled generation, a cancelReplay frees the worker', function () {
      var client = loopClient({ chunkMs: 0, batchMs: 0 });
      var seen = [];
      var replay = failure(client.replay(replayResult(), { onProgress: function (p) { seen.push(p); } }));
      return until(function () { return seen.length > 0; }).then(function () {
        var generation = client.generate(cfg({ variantId: 'classic4', difficulty: 'veryEasy' }), null);
        return replay.then(function (err) {
          expectCode(err, 'budget.cancelled');
          var heard = seen.length;
          return generation.then(function (result) {
            expect(result.givens.length).toBe(16);
            expect(seen.length).toBe(heard);
          });
        });
      }).then(function () {
        var generation = failure(client.generate(cfg({ variantId: 'samurai', difficulty: 'normal', seed: 4 }),
          null));
        return tick().then(function () {
          expect(client.cancel()).toBe(true);
          return generation;
        });
      }).then(function () {
        return client.replay(replayResult());
      }).then(function (analysis) {
        expectSameAnalysis(analysis, replayAnalysis());
        var again = failure(client.replay(replayResult()));
        expect(client.cancelReplay()).toBe(true);
        return again;
      }).then(function (err) {
        expectCode(err, 'budget.cancelled');
        return client.replay(replayResult());
      }).then(function (analysis) {
        expectSameAnalysis(analysis, replayAnalysis());
        expect(client.loop.terminated).toBe(false);
        client.dispose();
      });
    }, SLOW);

    describe('js/worker/gen.worker.js: checkpoints (T19b)', function () {
      var IMPROVING = { variantId: 'classic9', difficulty: 'master', seed: 15, trace: 'off' };

      it('the worker posts only improvements', function () {
        [{ variantId: 'classic9', difficulty: 'hard', seed: 7, trace: 'off' }, IMPROVING].forEach(function (c) {
          var w = createLoopback();
          w.postMessage({ type: 'generate', session: 2, config: c, options: { chunkMs: 0 } });
          w.run();
          var checkpoints = w.ofType('checkpoint');
          expect(checkpoints.length).toBeGreaterThan(0);
          if (c === IMPROVING) expect(checkpoints.length).toBeGreaterThan(1);
          checkpoints.forEach(function (m, i) {
            expect(m.session).toBe(2);
            expect(m.request).toBe(P.requestIdentity(c));
            expect(m.generatorVersion).toBe(P.GENERATOR_VERSION);
            expect(m.wireVersion).toBe(P.WIRE_VERSION);
            expect(m.result.v).toBe(P.WIRE_VERSION);
            if (i > 0) expect(P.compareCheckpoints(m, checkpoints[i - 1])).toBeLessThan(0);
          });
          expect(w.ofType('done')).toHaveLength(1);
        });
      }, SLOW);

      it('an invalid configuration keeps its usual error path', function () {
        var bad = { variantId: 'nope', difficulty: 'easy', seed: 1 };
        var main = makeClient({ forceMode: 'main' });
        return failure(main.generate(bad, null)).then(function (err) {
          expectCode(err, 'variant.unknown');
          main.dispose();
          var client = makeClient();
          var run = failure(client.generate(bad, null));
          return until(function () { return client.factory.made[0].ofType('generate').length === 1; })
            .then(function () {
              expect(client.factory.made[0].ofType('generate')).toHaveLength(1);
              expect(client.cancel()).toBe(true);
              return run;
            }).then(function (cancelled) {
              expectCode(cancelled, 'budget.cancelled');
              client.dispose();
            });
        }).then(function () {
          var w = createLoopback();
          w.postMessage({ type: 'generate', session: 3, config: bad });
          w.run();
          var errors = w.ofType('error');
          expect(errors).toHaveLength(1);
          expect(errors[0].session).toBe(3);
          expect(errors[0].error.code).toBe('variant.unknown');
          expect(w.ofType('checkpoint')).toHaveLength(0);
        });
      });
    });
  });
})();
