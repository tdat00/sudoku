// Performance (warn only), regression hashes of generated puzzles (design.md 9.1 and 9.2) and the cost ratios
// of the events.
//
//  - "perf": a few cells of the table of design.md section 9.1 with few runs each. It never fails the build:
//    a cell over its p95 target is reported as a skipped test with the numbers as the reason (the full
//    measurement is the job of `node tests/perf.js`).
//  - "regression": for 20 fixed seeds and the combinations of SG.fixtures.perfTools.COMBOS, the puzzle that
//    the pipeline gives must hash to the value recorded in tests/fixtures/regression.js. This one DOES fail:
//    it is how an optimisation proves that it did not change any puzzle. After a change that is meant to
//    alter puzzles, record the new hashes with `node tests/perf.js --update-hashes` (or run this suite with
//    SG_UPDATE_HASHES=1).
//  - "instrumented generators: what the events cost": the three generation-cost ratios of the events
//    ('off', 'summary' and 'full' against no emitter), moved here unchanged from the pipeline suite
//    (MS07f, S-OD8). They are timing assertions that DO fail, and a manual run is the only run of them: no
//    pull request runs them. The structural event tests and the short digging and full-grid cost tests
//    stay in the quick suite.
(function () {
  'use strict';

  var root = typeof self !== 'undefined' ? self : globalThis;
  var SG = root.SG;
  var tools = SG.fixtures && SG.fixtures.perfTools;

  var SLOW = 120000;
  var PERF_RUNS = 5;
  /**
   * The cells that the suite times: cheap enough for about 20 s, and one of every kind of variant. MS18c: the
   * final qualification hides greaterThan/normal and wordoku/normal, so the declared public smoke selection takes
   * their nearest offered levels (easier on a tie), greaterThan/easy and wordoku/easy; a fixed diagnostic request
   * is not touched by this.
   */
  var PERF_CELLS = ['classic4/veryEasy', 'classic9/veryEasy', 'classic9/normal', 'classic9/hard',
    'classic9/master', 'classic9/nightmare', 'diagonalX/normal', 'hyper/normal', 'jigsaw9/normal',
    'wordoku/easy', 'killer/veryEasy', 'killer/normal', 'greaterThan/easy', 'mega12/normal',
    'mega16/veryEasy', 'butterfly/veryEasy', 'samurai/veryEasy', 'flower/veryEasy', 'sohei/veryEasy'];

  function envFlag(name) {
    return typeof process !== 'undefined' && process.env && process.env[name] === '1';
  }

  describe('perf: generation time against design.md section 9.1 (warn only, ' + PERF_RUNS + ' runs per cell)',
    function () {
      if (!tools) {
        it('needs tests/fixtures/perf-helper.js (not loaded on this page)', function () {
          SG.test.skip('tests/fixtures/perf-helper.js is not loaded');
        });
        return;
      }

      it('every cell of the table is a variant and a level that the variant offers, and every column ' +
        'it offers has a cell', function () {
        expect(tools.cells().length).toBeGreaterThan(40);
        Object.keys(tools.PERF_TARGETS).forEach(function (variant) {
          var offered = SG.variants.get(variant).difficultySupport;
          Object.keys(tools.PERF_TARGETS[variant]).forEach(function (level) {
            expect(offered).toContain(level);
          });
          tools.TARGET_LEVELS.forEach(function (level) {
            if (offered.indexOf(level) !== -1) expect(tools.PERF_TARGETS[variant][level]).toBeGreaterThan(0);
          });
        });
      });

      var byKey = {};
      if (tools) tools.cells().forEach(function (c) { byKey[c.key] = c; });
      PERF_CELLS.forEach(function (key) {
        it(key + ': p95 within the target of design.md 9.1', function () {
          var cell = byKey[key];
          if (!cell) SG.test.skip(key + ' is not a cell of the table');
          var r = tools.measure(cell.variant, cell.level, PERF_RUNS);
          if (!(r.p95 < cell.target)) {
            SG.test.skip('WARNING ' + key + ': p95 ' + r.p95.toFixed(1) + ' ms (max ' + r.max.toFixed(1) +
              ' ms) is over the target of ' + cell.target + ' ms; warn only, see node tests/perf.js');
          }
        }, SLOW);
      });
    });

  describe('regression: puzzles of fixed seeds are unchanged (hashes of tests/fixtures/regression.js)',
    function () {
      if (!tools) {
        it('needs tests/fixtures/perf-helper.js (not loaded on this page)', function () {
          SG.test.skip('tests/fixtures/perf-helper.js is not loaded');
        });
        return;
      }

      it('the hash covers the givens, the solution, the cages, the signs, the regions and the symbols',
        function () {
          function result(variant, level, seed) {
            return SG.pipeline.run({ variantId: variant, difficulty: level, seed: seed, trace: 'off' }, null);
          }
          var base = result('classic4', 'veryEasy', 1);
          var again = result('classic4', 'veryEasy', 1);
          expect(tools.hash64(tools.serialize(again))).toBe(tools.hash64(tools.serialize(base)));
          expect(tools.hash64(tools.serialize(result('classic4', 'veryEasy', 2))))
            .not.toBe(tools.hash64(tools.serialize(base)));
          expect(tools.hash64('')).toBe('811c9dc52545f491');
          expect(tools.hash64('a')).toHaveLength(16);

          function changed(r, edit) {
            var copy = Object.assign({}, r, {
              givens: Int32Array.from(r.givens),
              solution: Int32Array.from(r.solution),
              model: Object.assign({}, r.model, { layout: Object.assign({}, r.model.layout) })
            });
            edit(copy);
            return tools.hash64(tools.serialize(copy)) !== tools.hash64(tools.serialize(r));
          }
          expect(changed(base, function (c) { c.givens[0] += 1; })).toBe(true);
          expect(changed(base, function (c) { c.solution[3] += 1; })).toBe(true);
          expect(changed(base, function (c) {
            c.model.layout.cellRegion = Int32Array.from(c.model.layout.cellRegion).fill(0);
          })).toBe(true);
          expect(changed(base, function (c) { c.model.symbols = { mode: 'x', labels: ['q'] }; })).toBe(true);

          var killer = result('killer', 'easy', 1);
          expect(killer.model.cages.length).toBeGreaterThan(0);
          expect(changed(killer, function (c) {
            c.model.cages = killer.model.cages.map(function (cage, k) {
              return k === 0 ? { cells: cage.cells, sum: cage.sum + 1, distinct: cage.distinct } : cage;
            });
          })).toBe(true);

          var gt = SG.fixtures.toolRecords.withRequestedLevel('greaterThan', 'normal', function () {
            return result('greaterThan', 'normal', 1);
          }).value;
          expect(gt.model.inequalities.length).toBeGreaterThan(0);
          expect(changed(gt, function (c) {
            c.model.inequalities = gt.model.inequalities.slice(1);
          })).toBe(true);
        }, SLOW);

      if (envFlag('SG_UPDATE_HASHES') && SG.test.node) {
        it('SG_UPDATE_HASHES=1: records the hashes of the current code in tests/fixtures/regression.js',
          function () {
            var node = SG.test.node;
            var file = node.path.join(node.root, 'tests', 'fixtures', 'regression.js');
            node.fs.writeFileSync(file, tools.render(tools.recordAll()));
            SG.test.skip('tests/fixtures/regression.js was rewritten from the current code; run again ' +
              'without SG_UPDATE_HASHES to check');
          }, 600000);
        return;
      }

      var recorded = SG.fixtures.regression;
      if (!recorded) {
        it('needs tests/fixtures/regression.js (not loaded or not generated yet)', function () {
          SG.test.skip('tests/fixtures/regression.js is missing: run node tests/perf.js --update-hashes');
        });
        return;
      }

      it('the fixture pins the same 20 seeds and the combinations of the helper, every variant at least once',
        function () {
          expect(recorded.seeds).toEqual(tools.SEEDS);
          expect(tools.SEEDS).toHaveLength(20);
          tools.COMBOS.forEach(function (combo) {
            expect(recorded.hashes[combo.key]).toBeTruthy();
            expect(recorded.hashes[combo.key]).toHaveLength(20);
            recorded.hashes[combo.key].forEach(function (h) { expect(/^[0-9a-f]{16}$/.test(h)).toBe(true); });
          });
          expect(Object.keys(recorded.hashes)).toHaveLength(tools.COMBOS.length);
          var pinned = {};
          tools.COMBOS.forEach(function (combo) { pinned[combo.variant] = true; });
          SG.variants.list().forEach(function (def) {
            expect(pinned[def.id]).toBe(true);
            // The pins are chosen for speed (see COMBOS); a pin may keep a level the variant hides since MS18c,
            // which still generates and hashes (owner decision of 2026-11-29). Each pin is a level of the ladder.
            tools.COMBOS.filter(function (c) { return c.variant === def.id; }).forEach(function (c) {
              expect(SG.difficulty.levelIndex(c.level)).toBeGreaterThanOrEqual(0);
            });
          });
        });

      tools.COMBOS.forEach(function (combo) {
        it(combo.key + ': ' + tools.SEEDS.length + ' seeds give the recorded puzzles', function () {
          var expected = recorded.hashes[combo.key];
          var changed = [];
          tools.SEEDS.forEach(function (seed, i) {
            if (tools.hashOf(combo.variant, combo.level, seed) !== expected[i]) changed.push(seed);
          });
          if (changed.length > 0) {
            throw new Error(combo.key + ': the puzzle of seed ' + changed.join(', ') + ' changed (' +
              changed.length + ' of ' + tools.SEEDS.length + '). An optimisation must not change puzzles; ' +
              'if the change is meant, record it with node tests/perf.js --update-hashes');
          }
        }, SLOW);
      });
    });

  describe('instrumented generators: what the events cost', function () {
    var E = SG.events;
    var model9 = SG.variants.get('classic9').build({}, null);

    function now() {
      return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    }

    /** The workload of one measurement: `work(emit)` runs it, `emit` is undefined, or an emitter. */
    function emitFor(mode, log) {
      if (mode === 'none') return undefined;
      return E.createEmitter(mode, function (e) { log.push(e); });
    }

    /** Best time of `work` per mode over interleaved rounds (the minimum is the least noisy statistic). */
    function bestTimes(work, modes, rounds) {
      var best = {};
      var log = [];
      modes.forEach(function (m) { best[m] = Infinity; });
      work(undefined);
      for (var r = 0; r < rounds; r++) {
        for (var k = 0; k < modes.length; k++) {
          var mode = modes[(k + r) % modes.length];
          log.length = 0;
          var emit = emitFor(mode, log);
          var t0 = now();
          work(emit);
          var dt = now() - t0;
          if (dt < best[mode]) best[mode] = dt;
        }
      }
      return best;
    }

    /**
     * The cost of `mode` relative to no emitter, as the smallest ratio seen over up to `attempts`
     * measurements, stopping at the first one under `limit`. Timing on a busy machine is noisy by a few
     * percent in either direction; a real overhead above the limit shows in every attempt, noise does not.
     */
    function costRatio(work, mode, limit, attempts) {
      var smallest = Infinity;
      for (var a = 0; a < attempts && smallest >= limit; a++) {
        var t = bestTimes(work, ['none', mode], 6);
        smallest = Math.min(smallest, t[mode] / t.none);
      }
      return smallest;
    }

    function generateWork(emit) {
      var opts = emit === undefined ? {} : { emit: emit };
      for (var s = 1; s <= 24; s++) SG.digger.generate(model9, 'easy', SG.rng.create(s), opts);
      for (var m = 1; m <= 2; m++) SG.digger.generate(model9, 'normal', SG.rng.create(m), opts);
    }

    it("generating puzzles: verbosity 'off' costs less than 2%", function () {
      expect(costRatio(generateWork, 'off', 1.02, 5)).toBeLessThan(1.02);
    }, 120000);

    it("generating puzzles: verbosity 'summary' costs less than 10%", function () {
      expect(costRatio(generateWork, 'summary', 1.10, 4)).toBeLessThan(1.10);
    }, 120000);

    it("generating puzzles: verbosity 'full' costs less than 35%", function () {
      expect(costRatio(generateWork, 'full', 1.35, 4)).toBeLessThan(1.35);
    }, 120000);
  });
})();
