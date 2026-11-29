# T02a: Swap rule staged under generator version 3, with its focused tests

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §4.2, §4.6, §5.2 D1 to D3, §6 B2, B4, T1 to T4, T10, §8 P1 (first part, PA-1) |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` |
| Depends on | T01, and the owner's approval of `docs/classic9-normal-hit-rate/manifest/run-manifest.json` recorded in its `approval` field |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h; machine about 7 min in `M` (families `H520-T02a`, `H520-T02a-merge`, `IDENT-T02a`: references 417 s, bound 1,571 s) plus the quick sets (about 10 min, not locked) |

## Goal

Add the measured floor rule of a local-search swap (plan §4.2) to the digger, active only when a caller asks for
generator version 3, so that this commit changes no puzzle anyone gets: the default stays version 2, the pipeline
still refuses 3, and every pinned puzzle is unchanged. Prove with five focused tests, written first and failing on
the current code, that the rule rates swaps at the clue floor and keeps the floor and the unit minimum of every unit,
and prove with the identity tool that, asked for version 3, the digger gives exactly the prototype's puzzles and work
on the three direct populations.

## Authority and fixed points

- Plan §4.2 (the rule and its properties), D1 (only that check changes), D2 (pure removals as today; a
  floor-crossing swap draw keeps its addition and is checked on the net clue count and **every** unit, never only the
  touched ones), D3 (identity with the prototype `O/probe.cjs` `swapReplacement`), D4 (nothing else changes), §4.6
  cases 1 to 4 and 6, §6 B2, B4, T1 (the three direct populations), T2, T3, T4.
- Check-list PA-1 (staging), PA-2 (identity references), PA-9 (test counts in the guides).
- The code of step 2 and the tests of step 1 are given in full below; apply them as written. They were run by the
  pack author on this tree, the code and tests in memory (`O/pack-precheck/ov-t02a-run.txt`): the five tests fail on
  the current code and pass with the code of step 2, both quick sets are green (4,953 and 3,014 tests), and the
  identity is the one of step 6 (100 of 100 with `generatorVersion: 3`; the default unchanged, 83 of 100).
- Must not change: `generator/js/engine/pipeline.js` (version 2 stays current; T02b), any other production file, any
  fixture, any existing test, `killer.js` (D6).

## Scope

- **Change:** `generator/js/engine/digger.js` (edits A1 to A3), `generator/tests/suites/pipeline.test.js` (edit B1),
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md` (edits C1 to C4).
- **Create:** `docs/classic9-normal-hit-rate/evidence/T02a/` (`entry.txt`, `red.txt`, `green.txt`, `qs-g/`, `qs-p.json`,
  `h520/`, the identity records, `runs.txt`, the console files, `report.md`).
- **Do not change:** everything else, in particular `core/`, `player/`, `generator/js/**` except `digger.js`,
  `generator/tests/fixtures/`, `generator/tests/manual/`, every test file except `pipeline.test.js`, the user guides,
  `locale.*`.
- **Allowlist** (`SCOPE`): `generator/js/engine/digger.js,generator/tests/suites/pipeline.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,docs/classic9-normal-hit-rate/evidence/T02a/,docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen** (`GUARD-HEAD`): `core player generator/js/engine/pipeline.js generator/js/variants generator/js/ui generator/js/worker generator/tests/fixtures generator/tests/manual generator/tests/qualify.js generator/tests/perf.js USERGUIDE.md USERGUIDE.vn.md tasks docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. **Task entry, then tests first.** Perform the task entry of check-list 4.3 with `$ID = 'T02a'` (it creates`
   `evidence/T02a/entry.txt`; task-owned untracked evidence is expected from here on). Apply edit B1 (the new describe
   in `pipeline.test.js`), then run (one call, in `Q:\git\sudoku\generator`):
   `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=pipeline --filter=S-AV14 *> ../docs/classic9-normal-hit-rate/evidence/T02a/red.txt`.
   Expected: exit 1, `Tests: 5 total, 0 passed, 5 failed`, the failures being exactly `S-AV14-T01` to `S-AV14-T05`.
   Any other result is a `QUESTION:`.
2. **The rule.** Apply edits A1, A2 and A3 to `generator/js/engine/digger.js`. Then
   `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=pipeline --filter=S-AV14 *> ../docs/classic9-normal-hit-rate/evidence/T02a/green.txt`:
   expected exit 0, `Tests: 5 total, 5 passed, 0 failed`.
3. **Documents.** Apply edits C1 to C4.
4. **Quick sets.** `QS-G` with `<ID>` = `T02a` and `QS-P`: every shard `0 failed`. The Generator quick set now has
   4,953 tests (the shard `pipeline` 174), the Player's is unchanged.
5. **The default path is unchanged (locked, in `M`).** Run the family `H520-T02a` (26 invocations), then the family
   `H520-T02a-merge` (check-list 4.4). Expected: 26 lines `exit=0`, then the merge-check's console output
   `merged 26 ledgers: all 520 keys exactly once, recorded from the current sources` and
   `regression hashes: all 520 puzzles unchanged (merged ledgers, nothing generated)`, exit 0. Any changed key is a
   `QUESTION:` (the staged rule leaked into the default path).
6. **Record identity of version 3 (locked, in `M`).** Run the family `IDENT-T02a` (3 invocations). Expected, in its
   console file: `IDENTITY EQUAL 100 rows (O digger), exact 100 of 100`, then
   `IDENTITY EQUAL 400 rows (O digger), exact 399 of 400`, then `IDENTITY EQUAL 100 rows (E digger), exact 100 of
   100`, each exit 0. An `IDENTITY DIFFER` is a `QUESTION:` with the first differences it prints.
7. `NORM` the console files and `red.txt`, `green.txt`; `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen.
8. `report.md`: the entry commit (`entry.txt`), every gate with its numbers, and the diff stat
   (`git --no-pager diff --stat HEAD`).

### Edits

#### Edit A1 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once):

```js
    for (i = 0; i < group.length; i++) {
      const us = model.cellUnits[group[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]++;
    }
    return ok;
  }

  // Instrumentation of the dig loops. `NO_TRACE` is what a quiet emitter gets: every method does nothing, so
```

with:

```js
    for (i = 0; i < group.length; i++) {
      const us = model.cellUnits[group[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]++;
    }
    return ok;
  }

  // Would the candidate of a swap (the cells of `removed` cleared, those of `added` shown) keep at least
  // `minClues` clues and at least `minPerUnit` clues in every unit of the model? Every unit is checked, not
  // only the ones the swap touches: a state may hold a unit below the minimum already (Killer digs without
  // one), and such a swap is not made. No group to show (`added` null) is a no. `unitClues` (the clues per
  // unit of the state the swap starts from) is left unchanged.
  function swapKeepsFloors(model, unitClues, clues, removed, added, minClues, minPerUnit) {
    if (added === null || clues - removed.length + added.length < minClues) return false;
    if (minPerUnit <= 0) return true;
    let i;
    let j;
    for (i = 0; i < removed.length; i++) {
      const us = model.cellUnits[removed[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]--;
    }
    for (i = 0; i < added.length; i++) {
      const us = model.cellUnits[added[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]++;
    }
    let ok = true;
    for (i = 0; i < unitClues.length && ok; i++) if (unitClues[i] < minPerUnit) ok = false;
    for (i = 0; i < removed.length; i++) {
      const us = model.cellUnits[removed[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]++;
    }
    for (i = 0; i < added.length; i++) {
      const us = model.cellUnits[added[i]];
      for (j = 0; j < us.length; j++) unitClues[us[j]]--;
    }
    return ok;
  }

  // Instrumentation of the dig loops. `NO_TRACE` is what a quiet emitter gets: every method does nothing, so
```

#### Edit A2 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once):

```js
    const additions = model.inequalities.length === 0;
```

with:

```js
    const additions = model.inequalities.length === 0;
    // Generator version 3 (S-AV14), staged until it is the current version: see the swap below.
    const netSwaps = ctx.generatorVersion === 3;
```

#### Edit A3 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once):

```js
        const kind = rng.next();
        const full = groups.filter(function (g) { return isFull(g, cand); });
        if (kind < 0.9 && full.length > 0) {
          removed = full[rng.int(full.length)];
          if (clues - removed.length < ctx.minClues ||
              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit))) {
            stats.skipped++;
            continue;
          }
          for (let i = 0; i < removed.length; i++) cand[removed[i]] = 0;
        }
        if (additions && (kind >= 0.45 || removed === null)) {
          const empty = groups.filter(function (g) { return g !== removed && isEmpty(g, cand); });
          if (empty.length > 0) {
            added = empty[rng.int(empty.length)];
            for (let i = 0; i < added.length; i++) cand[added[i]] = solution[added[i]];
          }
        }
        if (removed === null && added === null) {
          stats.skipped++;
          continue;
        }
```

with:

```js
        const kind = rng.next();
        const full = groups.filter(function (g) { return isFull(g, cand); });
        // A removal that alone would leave fewer clues than the floor, or a unit below its minimum, is
        // not made; drawn as a swap, it still shows its group and the swap is judged on the candidate it
        // gives, before the memo, the uniqueness check and the rating.
        let netCheck = false;
        if (kind < 0.9 && full.length > 0) {
          removed = full[rng.int(full.length)];
          if (clues - removed.length < ctx.minClues ||
              (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit))) {
            if (!(netSwaps && additions && kind >= 0.45)) {
              stats.skipped++;
              continue;
            }
            netCheck = true;
          }
          for (let i = 0; i < removed.length; i++) cand[removed[i]] = 0;
        }
        if (additions && (kind >= 0.45 || removed === null)) {
          const empty = groups.filter(function (g) { return g !== removed && isEmpty(g, cand); });
          if (empty.length > 0) {
            added = empty[rng.int(empty.length)];
            for (let i = 0; i < added.length; i++) cand[added[i]] = solution[added[i]];
          }
        }
        if (netCheck &&
            !swapKeepsFloors(model, unitClues, clues, removed, added, ctx.minClues, ctx.minCluesPerUnit)) {
          stats.skipped++;
          continue;
        }
        if (removed === null && added === null) {
          stats.skipped++;
          continue;
        }
```

#### Edit B1 — `generator/tests/suites/pipeline.test.js`

Replace this text (it occurs exactly once; it is the end of the describe `recovery: shallow allowance (MS05r3)`
and of the describe `digger: exactness needs the tier of the level (MS05b1)`):

```js
        expect(SG.dfs.countSolutions(bound.model, bound.givens, 2)).toBe(1);
      }, 60000);
    });
  });
```

with:

```js
        expect(SG.dfs.countSolutions(bound.model, bound.givens, 2)).toBe(1);
      }, 60000);
    });

    // S-AV14 (classic9-normal-hit-rate T02a): the floor rule of a local-search swap of generator version 3. The
    // search starts from a real dug puzzle with the scripted shallow rating SHALLOW of the seam above, so its state
    // never moves and every rated candidate is one move from that puzzle; SG.difficulty.rate and
    // SG.dfs.countSolutions record the candidates that reach the rating and the uniqueness check.
    describe('recovery: swaps at the clue floor (S-AV14)', function () {
      var V3 = { generatorVersion: 3, maxProposals: 4000 };

      function cluesOf(givens) {
        var n = 0;
        for (var i = 0; i < givens.length; i++) if (givens[i] !== 0) n++;
        return n;
      }

      function unitsOf(givens) {
        return model9.units.map(function (unit) {
          return Array.from(unit).filter(function (c) { return givens[c] !== 0; }).length;
        });
      }

      /** The move from `base` to `cand`, and whether its clearing alone would break a floor of the search. */
      function moveOf(base, cand, minClues, minPerUnit) {
        var removed = [];
        var added = [];
        for (var c = 0; c < base.length; c++) {
          if (base[c] !== 0 && cand[c] === 0) removed.push(c);
          if (base[c] === 0 && cand[c] !== 0) added.push(c);
        }
        var cleared = unitsOf(base);
        removed.forEach(function (c) { model9.cellUnits[c].forEach(function (u) { cleared[u]--; }); });
        var crossing = removed.length > 0 && (cluesOf(base) - removed.length < minClues ||
          removed.some(function (c) {
            return model9.cellUnits[c].some(function (u) { return cleared[u] < minPerUnit; });
          }));
        return {
          removed: removed.length, added: added.length, clues: cluesOf(cand), centre: cand[40] !== 0,
          swap: removed.length > 0 && added.length > 0, crossing: crossing,
          unitsOk: unitsOf(cand).every(function (k) { return k >= minPerUnit; })
        };
      }

      /**
       * One attempt with one sample on the grid of `seed`: the puzzle SG.digger.dig makes with the clue floor
       * `digFloor`, rated SHALLOW, then the local search with the shallow allowance `allowance` and the options V3
       * and `extra`. Returns the dug puzzle, the record of the search and the moves of every rated candidate and of
       * every uniqueness check of a candidate other than the dug puzzle.
       */
      function searchFrom(seed, digFloor, allowance, extra) {
        var base = null;
        var checked = [];
        var realCount = SG.dfs.countSolutions;
        var out = null;
        var rated = null;
        SG.dfs.countSolutions = function (model, givens, limit, slice) {
          if (slice !== undefined) checked.push(Int32Array.from(givens));
          return realCount.apply(this, arguments);
        };
        try {
          withAllowance(allowance, function () {
            withRater(function () { return SHALLOW; }, function (calls) {
              out = Z.generate(model9, 'normal', SG.rng.create(seed), Object.assign({
                strategy: function (model, solution, level, rng, o) {
                  liveCaps = o.caps;
                  var dug = Z.dig(model, solution, rng.fork('base'), { minClues: digFloor });
                  base = dug.givens;
                  return { givens: dug.givens, clues: dug.clues, stats: dug.stats, rating: SHALLOW };
                },
                maxAttempts: 1, digTries: 1
              }, V3, extra));
              rated = calls.map(function (call) { return call.givens; });
            });
          });
        } finally {
          SG.dfs.countSolutions = realCount;
        }
        var spec = D.spec('normal', model9);
        var minClues = extra.minClues !== undefined ? extra.minClues : spec.minClues;
        var minPerUnit = extra.minCluesPerUnit !== undefined ? extra.minCluesPerUnit : spec.minCluesPerUnit;
        var key = Array.from(base).join(',');
        return {
          base: base,
          search: out.work[0].localSearches[0],
          rated: rated.map(function (g) { return moveOf(base, g, minClues, minPerUnit); }),
          checked: checked.filter(function (g) { return Array.from(g).join(',') !== key; })
            .map(function (g) { return moveOf(base, g, minClues, minPerUnit); })
        };
      }

      function recordOf(search) {
        return [search.ratings, search.proposals, search.firstShallowAt, search.shallowRatings,
          search.shallowLimit, search.capHit];
      }

      function count(moves, pick) {
        return moves.filter(pick).length;
      }

      it('S-AV14-T01: at the clue floor the search rates swaps, and every rated candidate keeps the floor and ' +
        'the unit minimum', function () {
        // the puzzle of seed 11 dug to the floor 29 of Normal has 29 clues, the centre among them: every removal
        // alone breaks the floor, so before generator version 3 only its 26 additions were ever rated
        var r = searchFrom(SEED, 29, 40, {});
        expect(cluesOf(r.base)).toBe(29);
        expect(r.base[40]).not.toBe(0);
        expect(recordOf(r.search)).toEqual([40, 406, 0, 40, 40, 'shallow']);
        expect(count(r.rated, function (m) { return m.swap; })).toBe(17);
        expect(count(r.rated, function (m) { return m.swap && m.crossing; })).toBe(17);
        expect(count(r.rated, function (m) { return m.removed === 0; })).toBe(23);
        r.rated.forEach(function (m) {
          expect(m.clues).toBeGreaterThanOrEqual(29);
          expect(m.unitsOk).toBe(true);
        });
      });

      it('S-AV14-T02: a swap whose candidate breaks the clue floor is skipped before the uniqueness check and ' +
        'the rating; the centre for a pair raises the count by one', function () {
        // the same puzzle with the search's floor at 30: a pair for a pair gives 29 clues and is skipped, the
        // centre for a pair gives 30 and is made; every addition gives 31
        var r = searchFrom(SEED, 29, 40, { minClues: 30 });
        expect(cluesOf(r.base)).toBe(29);
        expect(recordOf(r.search)).toEqual([27, 4000, 0, 27, 40, 'proposals']);
        expect(count(r.rated, function (m) { return m.clues < 30; })).toBe(0);
        expect(count(r.checked, function (m) { return m.clues < 30; })).toBe(0);
        var swaps = r.rated.filter(function (m) { return m.swap; });
        expect(swaps.length).toBe(1);
        expect([swaps[0].removed, swaps[0].added, swaps[0].clues, swaps[0].centre]).toEqual([1, 2, 30, false]);
        expect(count(r.rated, function (m) { return m.removed === 0; })).toBe(26);
      });

      it('S-AV14-T03: a pair for the empty centre lowers the count by one: checked at a floor it keeps, skipped ' +
        'before the check at a floor it breaks', function () {
        // seed 1 dug to 29 gives 30 clues without the centre; its pair-for-centre swaps give 29 clues
        var keeps = searchFrom(1, 29, 40, { minClues: 29 });
        var breaks = searchFrom(1, 29, 40, { minClues: 30 });
        expect(cluesOf(keeps.base)).toBe(30);
        expect(keeps.base[40]).toBe(0);
        function pairForCentre(m) { return m.removed === 2 && m.added === 1 && m.clues === 29 && m.centre; }
        expect(count(keeps.checked, pairForCentre)).toBe(7);
        expect(count(breaks.checked, pairForCentre)).toBe(0);
        // those seven are not unique, so both searches rate the same 40 candidates on the same draws
        expect(recordOf(keeps.search)).toEqual([40, 285, 0, 40, 40, 'shallow']);
        expect(recordOf(breaks.search)).toEqual(recordOf(keeps.search));
        expect(count(keeps.rated, function (m) { return m.swap; })).toBe(18);
      });

      it('S-AV14-T04: a swap that alone breaks the unit minimum is made only when every unit of its candidate ' +
        'keeps it; additions and other moves keep their checks', function () {
        // no clue floor (minClues 0): only the unit minimum decides. With 1 every unit of the puzzle meets it, and
        // one swap whose clearing would empty a unit refills it
        var one = searchFrom(SEED, 29, 400, { minClues: 0, minCluesPerUnit: 1, maxProposals: 20000 });
        expect(recordOf(one.search)).toEqual([68, 20000, 0, 68, 400, 'proposals']);
        expect(count(one.rated, function (m) { return m.swap && m.crossing; })).toBe(1);
        one.rated.forEach(function (m) { expect(m.unitsOk).toBe(true); });
        expect(count(one.checked, function (m) {
          return m.swap && m.crossing && !m.unitsOk;
        })).toBe(0);
        // with 2 one unit of the puzzle is below the minimum already (as on a Killer board): a crossing swap is
        // made only when its candidate repairs that unit too; additions and other moves are rated as before
        var two = searchFrom(SEED, 29, 400, { minClues: 0, minCluesPerUnit: 2, maxProposals: 20000 });
        expect(unitsOf(two.base).filter(function (k) { return k < 2; }).length).toBe(1);
        expect(recordOf(two.search)).toEqual([61, 20000, 0, 61, 400, 'proposals']);
        var crossing = two.rated.filter(function (m) { return m.swap && m.crossing; });
        expect(crossing.length).toBe(2);
        crossing.forEach(function (m) { expect(m.unitsOk).toBe(true); });
        expect(count(two.checked, function (m) {
          return m.swap && m.crossing && !m.unitsOk;
        })).toBe(0);
        expect(count(two.rated, function (m) { return !(m.swap && m.crossing) && !m.unitsOk; })).toBe(48);
      });

      it('S-AV14-T05: the same seed gives the same puzzle through the direct call and the cooperative stepper',
        function () {
          // seed 7010 of the S-AV14 batch: a shallow miss after 8 attempts before generator version 3
          var direct = Z.generate(model9, 'normal', SG.rng.create(7010), { generatorVersion: 3 });
          var stepped = SG.budget.drive(Z.generateSteps(model9, 'normal', SG.rng.create(7010),
            { generatorVersion: 3, cooperative: true }));
          expect(direct.exact).toBe(true);
          expect(direct.attempts).toBe(2);
          expect(direct.rating.score).toBe(277);
          expect(Array.from(stepped.givens)).toEqual(Array.from(direct.givens));
          expect(stepped.attempts).toBe(direct.attempts);
          expect(stepped.work).toEqual(direct.work);
          expect(stepped.rating).toEqual(direct.rating);
        });
    });
  });
```

#### Edit C1 — `DEVELOPERGUIDE.md` (3 occurrences)

Replace every occurrence of this text (exactly 3):

```text
4,948
```

with:

```text
4,953
```

#### Edit C2 — `DEVELOPERGUIDE.vn.md` (3 occurrences)

Replace every occurrence of this text (exactly 3):

```text
4.948
```

with:

```text
4.953
```

#### Edit C3 — `generator/design.md` (2 occurrences)

Replace every occurrence of this text (exactly 2):

```text
4,948
```

with:

```text
4,953
```

#### Edit C4 — `generator/design.md`

Replace this text (it occurs exactly once, at the end of the row of `pipeline.test.js` in §15.2):

```text
and scripted no-hit runs of mega16 and mega12 that execute exactly two and eight, and four, attempts) |
```

with:

```text
and scripted no-hit runs of mega16 and mega12 that execute exactly two and eight, and four, attempts); and, under `recovery: swaps at the clue floor (S-AV14)`, the floor rule of a local-search swap of generator version 3 (§6.8) on scripted ratings: swaps rated at the clue floor, a swap whose candidate breaks the floor skipped before the uniqueness check and the rating, a pair for the empty centre and the centre for a pair, every unit of the candidate checked against the unit minimum (a unit already below it, as on a Killer board, included), and the same puzzle through the direct and the cooperative call |
```

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/pipeline.test.js` | `S-AV14-T01: at the clue floor the search rates swaps, and every rated candidate keeps the floor and the unit minimum` | seed 11, dig floor 29 (29 clues with the centre), Normal's floor 29, allowance 40, `maxProposals` 4000, `generatorVersion` 3 | search record `[40, 406, 0, 40, 40, 'shallow']`; 17 swaps rated, all crossing; 23 additions; every rated candidate at least 29 clues and every unit at least 1 |
| same | `S-AV14-T02: a swap whose candidate breaks the clue floor is skipped before the uniqueness check and the rating; the centre for a pair raises the count by one` | as T01 with `minClues` 30 | `[27, 4000, 0, 27, 40, 'proposals']`; no rated or checked candidate below 30; one swap, the centre for a pair (removed 1, added 2, 30 clues, centre empty); 26 additions |
| same | `S-AV14-T03: a pair for the empty centre lowers the count by one: checked at a floor it keeps, skipped before the check at a floor it breaks` | seed 1, dig floor 29 (30 clues, centre empty), `minClues` 29 and 30 | 7 uniqueness checks of a pair for the centre at 29, none at 30; both records `[40, 285, 0, 40, 40, 'shallow']`; 18 swaps rated |
| same | `S-AV14-T04: a swap that alone breaks the unit minimum is made only when every unit of its candidate keeps it; additions and other moves keep their checks` | seed 11, dig floor 29, `minClues` 0, `minCluesPerUnit` 1 and 2, allowance 400, `maxProposals` 20000 | with 1: `[68, 20000, 0, 68, 400, 'proposals']`, 1 crossing swap, every rated candidate meets the minimum, no uniqueness-checked crossing swap breaks it; with 2: one unit of the puzzle below 2, `[61, 20000, 0, 61, 400, 'proposals']`, 2 crossing swaps, both meet the minimum in every unit, no uniqueness-checked crossing swap breaks it, 48 other rated candidates below it |
| same | `S-AV14-T05: the same seed gives the same puzzle through the direct call and the cooperative stepper` | classic9 Normal seed 7010, `generatorVersion` 3 | exact, attempt 2, score 277; the stepper gives the same givens, attempts, work and rating |
| `QS-G`, `QS-P` | every quick test | the staged rule, version 2 current | `0 failed`; Generator 4,953 tests |

## Documentation

Edits C1 to C4: the quick-test count (4,948 to 4,953) in both developer guides and design.md (PA-9), and the row of
`pipeline.test.js` in design.md §15.2. The rule itself, the version and the user guides change in T02b, when version
3 becomes current.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node tests/node-runner.js --suite=pipeline --filter=S-AV14` (step 1, before A1 to A3) | generator | exit 1; 5 failed (`red.txt`) | 2 min |
| the same (step 2, after A1 to A3) | generator | exit 0; 5 passed (`green.txt`) | 2 min |
| `QS-G` (`T02a`), `QS-P` | generator, player | every shard `0 failed`; 4,953 Generator tests | 20 min, 10 min |
| family `H520-T02a`, then `H520-T02a-merge` (check-list 4.4) | `Q:\git\sudoku` | 26 `exit=0`; `regression hashes: all 520 puzzles unchanged (merged ledgers, nothing generated)`, exit 0 | bound 1,200 s and 60 s |
| family `IDENT-T02a` | `Q:\git\sudoku` | the three `IDENTITY EQUAL` lines of step 6 | bound 311 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty | 1 min |

## Stop points and questions

- Stop before step 5 if `M` has no approval recorded (`approval` null): the runner refuses anyway.
- Stop and send a `QUESTION:` when: `red.txt` is not exactly the five failures; a quick test other than the five new
  ones fails; a regression key changes in step 5; an identity differs in step 6; a family stops (exit 1).
- Send `QUESTION:` (check-list 4.1) on anything else the task does not settle. Never decide it yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02a-B01 | No user gets another puzzle from this commit: every pinned puzzle of the default generator is unchanged | step 5: all 520 records unchanged; the quick sets | `evidence/T02a/console-H520-T02a-merge.txt`, `qs-g/` |
| T02a-B02 | Asked for version 3, the digger hits classic9 Normal on the batch (100 of 100) and on the holdout (100 of 100), as the prototype did (plan B2) | step 6 | `evidence/T02a/console-IDENT-T02a.txt`, `identity-*.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02a-T01 | The five focused cases fail on the current code and pass with the rule (plan T2) | steps 1 and 2 | `red.txt`, `green.txt` |
| T02a-T02 | Record identity on all three direct populations; fresh batch invariant checks on 7000-7099. The 7100-7499 and 8000-8099 results reproduce their already checked reference puzzles and ratings under the unchanged solver/model sources; this is reference-check reuse, not a second fresh invariant sweep (plan T1, D3, B4; PA-2) | family `IDENT-T02a` | `identity-7000-7099.json`, `identity-7100-7499.json`, `identity-8000-8099.json` |
| T02a-T03 | The default path is unchanged: 520 of 520 records | family `H520-T02a`, `H520-T02a-merge` | `h520/`, console files |
| T02a-T04 | The complete quick sets are green, the existing cap, counter, allowance and determinism tests included (plan T3, T4) | `QS-G`, `QS-P` | `qs-g/*.json`, `qs-p.json` |
| T02a-T05 | Only the Allowlist changed; no export, option or shown text was added | `SCOPE`, `GUARD-HEAD`; the diff | `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed; gate results with numbers (red and green counts,
every quick shard, the 520 check, the three identity lines: fresh invariant checks on the batch 7000-7099 only, the
other two populations reproduce their checked references, PA-2; `FMT`, `SCOPE`, `GUARD-HEAD`, the seconds used per
family); each AC row with its evidence; questions and rulings; deviations; named items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T20:27:47+07:00 (dispatch; first call), end 2026-11-29T21:01:08+07:00 (acceptance), duration about 34 min (developer 20:27-20:48; orchestrator re-runs about 11 min) |
| Waiting for rulings | 0 |
| Agent id, model | c7c9ad5e-a051-4e37-826c-4faeeb39b3f4, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 34 calls; input 2,639,099, output 20,181, cache-read 2,539,904 |
| AI credits | 70.38 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | focused `--suite=pipeline --filter=S-AV14` 5 of 5 passed; family VERIFY-T02a `regression hashes: all 520 puzzles unchanged`, 0.7 s of 60 s (`console-VERIFY-T02a.txt`); QS-G eight shards 4,953 passed, 0 failed (2444+59+159+108+1864+75+174+70), 500 s; QS-P 3,014 passed, 0 failed, 111 s; FMT `format ok: 53 files`; diff limited to the five Allowlist files plus evidence |
| Commit | this commit (`classic9-normal-hit-rate T02a: Swap rule staged under generator version 3, with its focused tests`) |
| Issues and named items | N11 (staged `netSwaps` gate, removed by T02b); local Node v26.13.0 (CI uses 24) |
