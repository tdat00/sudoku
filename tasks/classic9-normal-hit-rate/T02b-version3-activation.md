# T02b: Generator version 3: activation, pins, documents and artefact refresh

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §4.1, §4.4, §4.6 case 6, §5.2 D3, D5, D7, D9, §6 B4, T1, T5 to T7, T10, §8 P1 (second part, PA-1) |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` (entry: the commit of T02a) |
| Depends on | T02a (committed) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h; machine about 8 min in `M` (families `IDENT-T02b`, `H520-T02b` and its three file-only families, `WIRE-T02b` and its three, `GOLD-T02b` and its check: references 463 s, bound 2,546 s) plus the quick sets (about 13 min, not locked) |

## Goal

Make generator version 3 the current and only supported version, with the swap rule of T02a active for every
level and variant (owner decision Q-c9n-1 (a)), and land in the same commit everything that this moves: the quick
pins of version 2, the guides and the design document, and the two artefacts that pin puzzles, refreshed only through
their recorders and equal byte for byte to the pack author's expected files. After this commit a request without
options gets the version-3 puzzle, stored puzzles of version 2 still open as saved, and both quick sets are green.

## Authority and fixed points

- Plan §4.4 (version 3, `[3]`, no version-2 branch; history, cache, wires and exports), D5, D7 (artefacts only
  through their recorders, after a check whose change report is exactly the expected one), D9 (no new shown text),
  §6 T5 to T7, T10; owner decision Q-c9n-1 (a).
- Check-list PA-1 (this commit activates the staged rule), PA-3 (the exact expected artefacts), PA-4 (the exact list
  of moved quick pins), PA-5 (Greater-Than checked through the artefacts), PA-10 (the guides' example).
- Every edit below is given in full; apply it as written. The pack author applied edits A1 to N1 on top of T02a's in
  memory and ran the development check, the identity, the 520 records, the five wires and the complete quick sets
  with them (`O/pack-precheck/t02b-validate.ps1`; results in `O/pack-precheck/ov-t02b-run.txt` and
  `O/pack-precheck/ov-t02b-run/`): the results are the expected values of this task, and both refreshed files were
  byte-equal to the expected ones. The 14 goldens were recorded with the planned engine of the pre-check and all
  match (`O/pack-precheck/golden-v3/`, the merge-check in `ov-t02b-run.txt`).
- After edit A1 the digger no longer reads `ctx.generatorVersion` (the option still travels with the others); the
  tests of T02a keep passing `generatorVersion: 3` and stay as they are, except S-AV14-T05 (edit C3).
- Must not change: any other production file, `killer.js` (D6), the goldens' file
  `generator/tests/fixtures/replay-goldens.js`, the recorders, `locale.*`, the Player.

## Scope

- **Change:** `generator/js/engine/digger.js` (A1 to A3), `generator/js/engine/pipeline.js` (B1),
  `generator/tests/suites/pipeline.test.js` (C1 to C3), `cache.test.js` (D1), `digger.test.js` (E1),
  `export.test.js` (F1), `history.test.js` (G1 to G3), `digger-target.test.js` (H1, H2), `player.test.js` (I1),
  `generator/design.md` (J1 to J8), `DEVELOPERGUIDE.md` (K1, K2), `DEVELOPERGUIDE.vn.md` (L1, L2), `USERGUIDE.md`
  (M1), `USERGUIDE.vn.md` (N1); `generator/tests/fixtures/regression.js` and `generator/tests/fixtures/replay-wire.js`
  **only** through the families `H520-T02b-update` and `WIRE-T02b-write`.
- **Create:** `docs/classic9-normal-hit-rate/evidence/T02b/` (`entry.txt`, `pins.txt`, `smoke-before.txt`, `h520/`, `wire/`,
  `golden/`, `identity-*.json`, `hashes.txt`, `qs-g/`, `qs-p.json`, `runs.txt`, the console files, `report.md`).
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`): `generator/js/engine/digger.js,generator/js/engine/pipeline.js,generator/tests/suites/pipeline.test.js,generator/tests/suites/cache.test.js,generator/tests/suites/digger.test.js,generator/tests/suites/export.test.js,generator/tests/suites/history.test.js,generator/tests/suites/digger-target.test.js,generator/tests/suites/player.test.js,generator/tests/fixtures/regression.js,generator/tests/fixtures/replay-wire.js,generator/design.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,USERGUIDE.md,USERGUIDE.vn.md,docs/classic9-normal-hit-rate/evidence/T02b/,docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen** (`GUARD-HEAD`): `core player generator/js/variants generator/js/ui generator/js/worker generator/js/engine/difficulty.js generator/js/engine/events.js generator/js/engine/explain-data.js generator/js/engine/full-grid.js generator/js/engine/replay.js generator/js/engine/rng.js generator/js/engine/symmetry.js generator/tests/manual generator/tests/qualify.js generator/tests/perf.js generator/tests/replay-fixtures.js generator/tests/replay-goldens.js generator/tests/fixtures/replay-goldens.js generator/tests/fixtures/qualification-records.js generator/tests/fixtures/perf-helper.js generator/tests/fixtures/tool-records.js tasks docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/T02a docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T02b'` (it creates `evidence/T02b/entry.txt`, the T02a commit;
   task-owned untracked evidence is expected from here on).
2. **Activation.** Apply A1 to A3 (`digger.js`: the staged gate goes) and B1 (`pipeline.js`: version 3).
3. **Pins.** Apply C1 to I1. These are exactly the pins of PA-4 (10 version pins, the MS06c2 seed, the guides'
   example) plus the extension of S-AV14-T05 to the pipeline (plan §4.6 case 6) and the version-2 cases of the cache
   and the history (plan T5). No other test changes.
4. **Documents.** Apply J1 to N1.
5. **Development check (not a gate).** Each command in one call:
   `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=pipeline,cache,digger,export,history,digger-target,player,help *> ../docs/classic9-normal-hit-rate/evidence/T02b/pins.txt`:
   expected exit 0, `Tests: 704 total, 704 passed, 0 failed, 0 skipped`. Then
   `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=smoke *> ../docs/classic9-normal-hit-rate/evidence/T02b/smoke-before.txt`:
   expected exit 1, `Tests: 44 total, 43 passed, 1 failed`, the failure being exactly
   `the puzzle of classic9/normal with the first fixed seed is unchanged (regression hash)` (its record is refreshed
   in step 8). Any other result is a `QUESTION:`.
6. **Record identity after the activation (locked, in `M`).** Family `IDENT-T02b` (2 invocations). Expected in its
   console file: `IDENTITY EQUAL 40 rows (E pipeline), exact 39 of 40`, then
   `IDENTITY EQUAL 100 rows (O digger), exact 100 of 100`, each exit 0 (the 40 qualification inputs through the
   pipeline and the S-AV14 batch with its invariant checks, both without any option).
7. **The 520 records (locked, in `M`).** Family `H520-T02b` (26 invocations, each `exit=0`), then the file-only
   family `H520-T02b-check` (permitted exit 1). Expected in `console-H520-T02b-check.txt`, after the runner's own
   lines, exactly these lines of `perf.js`, then `exit=1`:

   ```text
   merged 26 ledgers: all 520 keys exactly once, recorded from the current sources
   CHANGED classic6/hard: seeds 21, 89, 144, 233, 4181, 6765
   CHANGED classic9/easy: seeds 3, 5, 21, 34, 987, 1597, 2584
   CHANGED classic9/normal: seeds 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 987, 1597, 2584, 6765, 10946
   CHANGED classic9/expert: seeds 13, 89, 233, 10946
   CHANGED diagonalX/easy: seeds 3, 8, 55, 89, 233, 1597, 4181
   CHANGED samurai/easy: seeds 8, 987
   CHANGED butterfly/normal: seeds 3, 610, 1597, 10946
   CHANGED flower/normal: seeds 2, 1597
   CHANGED wordoku/normal: seeds 3, 5, 8, 13, 21, 55, 233, 610, 2584, 4181, 6765, 10946
   regression hashes: 62 of 520 puzzles changed (merged ledgers, nothing generated)
   ```

8. **Stop point SP-1, then the hash refresh.** Continue only when the console of step 7 holds exactly those lines
   (the 62 keys of PA-3 and no other; no Greater-Than key among them, PA-5); otherwise stop with a `QUESTION:`
   quoting the console file and run nothing more. Then run the family `H520-T02b-update`: expected exit 0, the nine
   `CHANGED` lines of step 7 again, then `62 of 520 hashes differ from the current fixture` and
   `wrote generator/tests/fixtures/regression.js: 26 combinations x 20 seeds (merged ledgers, nothing generated)`.
   Compare the bytes, from `Q:\git\sudoku`:
   `(Get-FileHash generator\tests\fixtures\regression.js).Hash -eq (Get-FileHash docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\regression-v3.js).Hash`,
   written with both hashes to `evidence/T02b/hashes.txt`: expected `True`. Then the family `H520-T02b-recheck`:
   expected `regression hashes: all 520 puzzles unchanged (merged ledgers, nothing generated)`, exit 0. A `False` or
   another output is a `QUESTION:` (do not go on to step 9).
9. **The five wires (locked, in `M`).** Family `WIRE-T02b` (5 invocations, each `exit=0`), then the file-only family
   `WIRE-T02b-check` (permitted exit 1). Expected in `console-WIRE-T02b-check.txt`, after the runner's own lines,
   exactly these lines of `replay-fixtures.js`, then `exit=1`:

   ```text
   merged 5 ledgers: all 5 keys exactly once, recorded from the current sources
   G09: 11 fields differ from replay-wire.js
     generatorVersion: saved 2, fresh 3
     config.generatorVersion: saved 2, fresh 3
     work[4].ratings: saved 337, fresh 341
     work[4].localSearches[0].ratings: saved 69, fresh 73
     work[4].localSearches[0].shallowRatings: saved 69, fresh 73
     work[6].ratings: saved 253, fresh 257
     work[6].localSearches[0].ratings: saved 41, fresh 45
     work[6].localSearches[0].shallowRatings: saved 41, fresh 45
     work[7].ratings: saved 466, fresh 454
     work[7].localSearches[0].ratings: saved 198, fresh 186
     work[7].localSearches[0].shallowRatings: saved 198, fresh 186
   G10: 2 fields differ from replay-wire.js
     generatorVersion: saved 2, fresh 3
     config.generatorVersion: saved 2, fresh 3
   G11: 2 fields differ from replay-wire.js
     generatorVersion: saved 2, fresh 3
     config.generatorVersion: saved 2, fresh 3
   G12: 2 fields differ from replay-wire.js
     generatorVersion: saved 2, fresh 3
     config.generatorVersion: saved 2, fresh 3
   G13: 2 fields differ from replay-wire.js
     generatorVersion: saved 2, fresh 3
     config.generatorVersion: saved 2, fresh 3
   replay-wire.js differs; regenerate it with node tests/replay-fixtures.js --write only if the generator changed on purpose
   ```

10. **Stop point SP-2, then the wire refresh.** Continue only when the console of step 9 holds exactly those lines
    (G09: the two version fields and nine work counters of attempts 5, 7 and 8; the other four wires, Greater-Than's
    G11 and G12 among them, only their two version fields: PA-5); otherwise stop with a `QUESTION:`. Then the family
    `WIRE-T02b-write`: expected exit 0 and `wrote generator/tests/fixtures/replay-wire.js (21 lines) from the merged ledgers`.
    Compare the bytes of `generator\tests\fixtures\replay-wire.js` with
    `docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\replay-wire-v3.js` as in step 8 (appended to
    `hashes.txt`): expected `True`. Then the family `WIRE-T02b-recheck`: expected the five lines
    `G09: matches replay-wire.js` to `G13: matches replay-wire.js` and `replay-wire.js is up to date`, exit 0.
11. **The goldens (locked, in `M`).** Family `GOLD-T02b` (14 invocations, each `exit=0`), then `GOLD-T02b-check`:
    expected `merged 14 ledgers: all 14 keys exactly once, recorded from the current sources`, the fourteen lines
    `G01: matches replay-goldens.js` to `G14: matches replay-goldens.js` and `replay-goldens.js is up to date`, exit 0.
    Any golden that does not match is a `QUESTION:` (`generator/tests/fixtures/replay-goldens.js` is never rewritten
    in this pack).
12. **Quick sets.** `QS-G` with `<ID>` = `T02b` and `QS-P`: every shard `0 failed`; the Generator quick set has
    4,953 tests (unchanged since T02a), the Player's 3,014.
13. `NORM` the console files, `pins.txt`, `smoke-before.txt` and `hashes.txt`; `FMT`; `SCOPE` with the Allowlist;
    `GUARD-HEAD` of Frozen.
14. `report.md`: the entry commit (`entry.txt`), every gate with its numbers, the change report of the 62 keys and of the wire
    fields (the lines of steps 7 and 9, with the cause: generator version 3, plan §4.4), and
    `git --no-pager diff --stat HEAD`.

### Edits

#### Edit A1 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once):

```js
    const additions = model.inequalities.length === 0;
    // Generator version 3 (S-AV14), staged until it is the current version: see the swap below.
    const netSwaps = ctx.generatorVersion === 3;
```

with:

```js
    const additions = model.inequalities.length === 0;
```

#### Edit A2 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once):

```js
            if (!(netSwaps && additions && kind >= 0.45)) {
```

with:

```js
            if (!(additions && kind >= 0.45)) {
```

#### Edit A3 — `generator/js/engine/digger.js`

Replace this text (it occurs exactly once, in the comment above `searchStrategy`):

```js
  // never a draw of the search stream. The clue floor and the unit minimum of the level are kept. Where the
```

with:

```js
  // never a draw of the search stream. A removal that alone would leave fewer clues than the floor of the
  // level (`minClues`) or a unit below its minimum (`minCluesPerUnit`) is not made; drawn as part of a swap,
  // it still shows its group, and the swap is made only when the candidate it gives keeps the floor and the
  // minimum in every unit of the model (generator version 3, S-AV14; a state may hold a unit below the
  // minimum already, as Killer's do, and then no such swap is made). Other moves keep their checks. Where the
```

#### Edit B1 — `generator/js/engine/pipeline.js`

Replace this text (it occurs exactly once):

```js
  const GENERATOR_VERSION = 2;
  const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([2]);
```

with:

```js
  const GENERATOR_VERSION = 3;
  const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([3]);
```

#### Edit C1 — `generator/tests/suites/pipeline.test.js`

Replace this text (it occurs exactly once):

```js
    it('the configuration carries the current generator version by default', function () {
      expect(P.normalizeConfig(base()).generatorVersion).toBe(2);
      expect(P.GENERATOR_VERSION).toBe(2);
      expect(P.SUPPORTED_GENERATOR_VERSIONS).toEqual([2]);
      expect(P.WIRE_VERSION).toBe(2);
    });

    it('tests may ask for version 2', function () {
      expect(P.normalizeConfig(base({ generatorVersion: 2 })).generatorVersion).toBe(2);
    });

    it('an unsupported version is refused', function () {
      [0, 1, 3, '1', 1.5, null].forEach(function (value) {
```

with:

```js
    it('the configuration carries the current generator version by default', function () {
      expect(P.normalizeConfig(base()).generatorVersion).toBe(3);
      expect(P.GENERATOR_VERSION).toBe(3);
      expect(P.SUPPORTED_GENERATOR_VERSIONS).toEqual([3]);
      expect(P.WIRE_VERSION).toBe(2);
    });

    it('tests may ask for version 3', function () {
      expect(P.normalizeConfig(base({ generatorVersion: 3 })).generatorVersion).toBe(3);
    });

    it('an unsupported version is refused', function () {
      [0, 1, 2, 4, '3', 1.5, null].forEach(function (value) {
```

#### Edit C2 — `generator/tests/suites/pipeline.test.js`

Replace this text (it occurs exactly once):

```js
    it('a result carries its generator version and is not timed', function () {
      expect(result().generatorVersion).toBe(2);
      expect(result().timed).toBe(false);
      expect(result().config.generatorVersion).toBe(2);
    });

    it('wire v2 carries the provenance and reads it back', function () {
      var wire = wireV2();
      expect(wire.v).toBe(2);
      expect(wire.generatorVersion).toBe(2);
      expect(wire.timed).toBe(false);
      expect(typeof wire.exact).toBe('boolean');
      var back = P.fromWire(wire);
      expect(back.generatorVersion).toBe(2);
```

with:

```js
    it('a result carries its generator version and is not timed', function () {
      expect(result().generatorVersion).toBe(3);
      expect(result().timed).toBe(false);
      expect(result().config.generatorVersion).toBe(3);
    });

    it('wire v2 carries the provenance and reads it back', function () {
      var wire = wireV2();
      expect(wire.v).toBe(2);
      expect(wire.generatorVersion).toBe(3);
      expect(wire.timed).toBe(false);
      expect(typeof wire.exact).toBe('boolean');
      var back = P.fromWire(wire);
      expect(back.generatorVersion).toBe(3);
```

#### Edit C3 — `generator/tests/suites/pipeline.test.js`

Replace this text (it occurs exactly once: the test S-AV14-T05 that T02a added):

```js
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
```

with:

```js
      it('S-AV14-T05: the same seed gives the same puzzle through the direct call, the pipeline and the ' +
        'cooperative stepper', function () {
        // seed 7010 of the S-AV14 batch: a shallow miss after 8 attempts before generator version 3
        var direct = Z.generate(model9, 'normal', SG.rng.create(7010), { generatorVersion: 3 });
        var stepped = SG.budget.drive(Z.generateSteps(model9, 'normal', SG.rng.create(7010),
          { generatorVersion: 3, cooperative: true }));
        var piped = P.run({ variantId: 'classic9', difficulty: 'normal', seed: 7010, trace: 'off' }, null);
        expect(direct.exact).toBe(true);
        expect(direct.attempts).toBe(2);
        expect(direct.rating.score).toBe(277);
        expect(Array.from(stepped.givens)).toEqual(Array.from(direct.givens));
        expect(stepped.attempts).toBe(direct.attempts);
        expect(stepped.work).toEqual(direct.work);
        expect(stepped.rating).toEqual(direct.rating);
        expect(piped.generatorVersion).toBe(3);
        expect(piped.exact).toBe(true);
        expect(Array.from(piped.givens)).toEqual(Array.from(direct.givens));
        expect(piped.attempts).toBe(direct.attempts);
        expect(piped.work).toEqual(direct.work);
        expect(piped.rating).toEqual(direct.rating);
      });
```

#### Edit D1 — `generator/tests/suites/cache.test.js`

Replace this text (it occurs exactly once):

```js
        const second = C.configKey(Object.assign({ generatorVersion: 2 }, base));
        expect(first.endsWith('|g2|r3')).toBe(true);
        expect(second).toBe(first);
        expect(C.configKey(Object.assign({ generatorVersion: 1 }, base))).toBe(null);
      });

      it('a stored entry of generator version 1 is never served', function () {
        const wire = wireOf(runOnce(EASY));
        wire.generatorVersion = 1;
        wire.config.generatorVersion = 1;
        refuses(wire);
        expect(C.configKey(EASY).endsWith('|g1|r3')).toBe(false);
      });
```

with:

```js
        const second = C.configKey(Object.assign({ generatorVersion: 3 }, base));
        expect(first.endsWith('|g3|r3')).toBe(true);
        expect(second).toBe(first);
        expect(C.configKey(Object.assign({ generatorVersion: 2 }, base))).toBe(null);
        expect(C.configKey(Object.assign({ generatorVersion: 1 }, base))).toBe(null);
      });

      it('a stored entry of generator version 1 or 2 is never served', function () {
        [1, 2].forEach(function (version) {
          const wire = wireOf(runOnce(EASY));
          wire.generatorVersion = version;
          wire.config.generatorVersion = version;
          refuses(wire);
          expect(C.configKey(EASY).endsWith('|g' + version + '|r3')).toBe(false);
        });
      });
```

#### Edit E1 — `generator/tests/suites/digger.test.js`

Replace this text (it occurs exactly once):

```js
        SG.pipeline.run({ variantId: 'jigsaw9', difficulty: 'normal', seed: 1, trace: 'off', generatorVersion: 2 },
          null);
```

with:

```js
        SG.pipeline.run({ variantId: 'jigsaw9', difficulty: 'normal', seed: 1, trace: 'off' }, null);
```

#### Edit F1 — `generator/tests/suites/export.test.js`

Replace this text (it occurs exactly once):

```js
      expect(E.toJson(r, CTX).provenance).toEqual({ generatorVersion: 2, ratingVersion: 3,
```

with:

```js
      expect(E.toJson(r, CTX).provenance).toEqual({ generatorVersion: 3, ratingVersion: 3,
```

#### Edit G1 — `generator/tests/suites/history.test.js`

Replace this text (it occurs exactly once):

```js
      expect(e.generatorVersion).toBe(2);
      expect(e.ratingVersion).toBe(3);
      expect(e.mode).toBe('canonical');
      expect(/^[0-9a-f]{16}$/.test(e.digest)).toBe(true);
      expect(e.id).toBe(['stored', H.keyOf(r.config, r.seed), 'g2', 'r3', 'canonical', e.digest].join('|'));
```

with:

```js
      expect(e.generatorVersion).toBe(3);
      expect(e.ratingVersion).toBe(3);
      expect(e.mode).toBe('canonical');
      expect(/^[0-9a-f]{16}$/.test(e.digest)).toBe(true);
      expect(e.id).toBe(['stored', H.keyOf(r.config, r.seed), 'g3', 'r3', 'canonical', e.digest].join('|'));
```

#### Edit G2 — `generator/tests/suites/history.test.js`

Replace this text (it occurs exactly once):

```js
      expect(back.generatorVersion).toBe(2);
      expect(back.timed).toBe(false);
```

with:

```js
      expect(back.generatorVersion).toBe(3);
      expect(back.timed).toBe(false);
```

#### Edit G3 — `generator/tests/suites/history.test.js`

Replace this text (it occurs exactly once: the test `a saved puzzle of an earlier generator and rating version
restores as it was`):

```js
      var base = realResult('classic4', 'veryEasy', 3);
      var old = Object.assign({}, base, {
        generatorVersion: 1,
        config: Object.assign({}, base.config, { generatorVersion: 1 }),
        rating: Object.assign({}, base.rating, { ratingVersion: 2 })
      });
      var storage = fakeStorage();
      H.createList({ storage: storage }).add(H.entryOf(old));
      var saved = H.createList({ storage: storage }).list()[0];
      var back = withoutEngine(function () { return H.restore(saved); });
      expect(back.generatorVersion).toBe(1);
      expect(back.rating).toEqual(old.rating);
      expect(back.rating.ratingVersion).toBe(2);
      expect(back.exact).toBe(old.exact);
      expect(givensOf(back)).toEqual(givensOf(old));
      expect(Array.from(back.solution)).toEqual(Array.from(old.solution));
      expect(SG.pipeline.toWire(back).model).toEqual(SG.pipeline.toWire(old).model);
    });
```

with:

```js
      var base = realResult('classic4', 'veryEasy', 3);
      [
        { generator: 1, rating: 2 },
        { generator: 2, rating: 3 }
      ].forEach(function (version) {
        var old = Object.assign({}, base, {
          generatorVersion: version.generator,
          config: Object.assign({}, base.config, { generatorVersion: version.generator }),
          rating: Object.assign({}, base.rating, { ratingVersion: version.rating })
        });
        var storage = fakeStorage();
        H.createList({ storage: storage }).add(H.entryOf(old));
        var saved = H.createList({ storage: storage }).list()[0];
        var back = withoutEngine(function () { return H.restore(saved); });
        expect(back.generatorVersion).toBe(version.generator);
        expect(back.rating).toEqual(old.rating);
        expect(back.rating.ratingVersion).toBe(version.rating);
        expect(back.exact).toBe(old.exact);
        expect(givensOf(back)).toEqual(givensOf(old));
        expect(Array.from(back.solution)).toEqual(Array.from(old.solution));
        expect(SG.pipeline.toWire(back).model).toEqual(SG.pipeline.toWire(old).model);
      });
    });
```

#### Edit H1 — `generator/tests/suites/digger-target.test.js`

Replace this text (it occurs exactly once):

```js
        var result = SG.pipeline.run({ variantId: 'classic9', difficulty: 'easy', seed: 3, trace: 'summary' },
          function (e) { events.push(e); });
```

with:

```js
        // seed 4: attempt 4, sample 5 under generator versions 2 and 3. Under version 3 the result of seed 3
        // comes from a local search that continues an earlier sample, so it carries that sample's target
        var result = SG.pipeline.run({ variantId: 'classic9', difficulty: 'easy', seed: 4, trace: 'summary' },
          function (e) { events.push(e); });
```

#### Edit H2 — `generator/tests/suites/digger-target.test.js`

Replace this text (it occurs exactly once):

```js
        var expected = P.targetFor(spec, SG.rng.create(3).fork('dig#' + at.attempt + '.' + at.sample));
```

with:

```js
        var expected = P.targetFor(spec, SG.rng.create(4).fork('dig#' + at.attempt + '.' + at.sample));
```

#### Edit I1 — `generator/tests/suites/player.test.js`

Replace this text (it occurs exactly once):

```js
    it('the example of the guides: Classic 9x9 easy, seed 3, replays in 7 steps (26 with every move shown)',
      function () {
        var views = viewsOf(realResult('classic9', 'easy', 3));
        expect(views.compact.steps.map(function (s) { return s.table.score; })).toEqual(
          [0, 15, 26, 44, 46, 100, 100]);
        expect(kinds(views.compact.steps)).toEqual(
          ['solution', 'random', 'random', 'random', 'guided', 'guided', 'final']);
        expect(views.details.steps.length).toBe(26);
        expect(views.compact.steps[6].args.clues).toBe(34);
      });
```

with:

```js
    it('the example of the guides: Classic 9x9 easy, seed 3, replays in 8 steps (28 with every move shown)',
      function () {
        var views = viewsOf(realResult('classic9', 'easy', 3));
        expect(views.compact.steps.map(function (s) { return s.table.score; })).toEqual(
          [0, 17, 28, 44, 46, 47, 104, 104]);
        expect(kinds(views.compact.steps)).toEqual(
          ['solution', 'random', 'random', 'random', 'guided', 'search', 'search', 'final']);
        expect(views.details.steps.length).toBe(28);
        expect(views.compact.steps[7].args.clues).toBe(34);
      });
```

#### Edit J1 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
Under generator version 2 (B1) the bounded oracles stop a solve
```

with:

```text
Since generator version 2 (B1) the bounded oracles stop a solve
```

#### Edit J2 — `generator/design.md`

Replace this text (it occurs exactly once, in the pseudocode of "Complete algorithm (as built)"):

```text
            local search from the closest sample of the attempt            # symmetric groups: remove / swap /
                                                                           # add (Greater-Than: remove signs)
```

with:

```text
            local search from the closest sample of the attempt            # symmetric groups: remove / swap /
                                                                           # add (Greater-Than: remove signs);
                                                                           # a swap at a floor is judged on
                                                                           # the puzzle it gives (version 3)
```

#### Edit J3 — `generator/design.md`

Replace this text (it occurs exactly once: the start of the blockquote "The shallow-search allowance"):

```text
> **The shallow-search allowance (difficulty v3, R5).**
```

with:

```text
> **Swaps at the clue floor (generator version 3, S-AV14).** A proposal of the local search on cells draws its kind, then the full group to clear and, for a swap, the empty group to show. A removal that alone would leave fewer clues than the floor `minClues`, or a unit below `minCluesPerUnit`, is still not made as a pure removal; drawn as part of a swap it now shows its group (one more random draw, over the empty groups) and the swap is judged on the candidate it gives: it is made only when that candidate keeps at least `minClues` clues and at least `minCluesPerUnit` in **every** unit of the model, not only in the units the swap touches (a Killer state can hold a unit below the minimum already, and such a swap is then not made). A refused swap counts as a proposal and a skipped move, as before, and never reaches the memo, the uniqueness check, the rating, the keeper or a checkpoint; an accepted one is logged as before (`accept`, then `reveal` with `reason: 'search'`). Greater-Than's sign moves and the boards without additions are unchanged, draws included. Under generator version 2 such a swap was skipped on its removal alone, so a puzzle dug to its floor could only gain clues in the search: 17 of the 100 seeds of the manual classic9 Normal batch (7000 to 7099) ended shallow (16) or below the band (1). With the rule the batch is 100 of 100 exact, and the seeds 7100 to 7499 are 399 of 400 ([docs/classic9-normal-hit-rate/report.md](../docs/classic9-normal-hit-rate/report.md)). The caps, the allowance, the counters and the dig log keep their meaning; 62 of the 520 regression records, the work counters of the replay wire G09 and the version fields of the five wires changed with the version.
>
> **The shallow-search allowance (difficulty v3, R5).**
```

#### Edit J4 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
Example: Classic 9×9, *easy*, seed 3 replays in 7 steps (26 with every move shown): Full solution (score 0); Random removals ×3 (scores 15, 26, 44); Choosing clues to remove ×2 (46, 100); Finished puzzle, 34 clues (100).
```

with:

```text
Example: Classic 9×9, *easy*, seed 3 replays in 8 steps (28 with every move shown): Full solution (score 0); Random removals ×3 (scores 17, 28, 44); Choosing clues to remove (46); Adjusting the puzzle ×2 (47, 104); Finished puzzle, 34 clues (104).
```

#### Edit J5 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
SG.pipeline.GENERATOR_VERSION (2), SUPPORTED_GENERATOR_VERSIONS ([2]), WIRE_VERSION
```

with:

```text
SG.pipeline.GENERATOR_VERSION (3), SUPPORTED_GENERATOR_VERSIONS ([3]), WIRE_VERSION
```

#### Edit J6 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
generatorVersion = SG.pipeline.GENERATOR_VERSION (2, the only supported value) }
```

with:

```text
generatorVersion = SG.pipeline.GENERATOR_VERSION (3, the only supported value) }
```

#### Edit J7 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
(`SG.pipeline.GENERATOR_VERSION`, 2 since improve-generating-v5 T18a; it is the only value of `SUPPORTED_GENERATOR_VERSIONS`, so a request for another one is refused)
```

with:

```text
(`SG.pipeline.GENERATOR_VERSION`, 3 since classic9-normal-hit-rate T02b, before it 2 since improve-generating-v5 T18a; it is the only value of `SUPPORTED_GENERATOR_VERSIONS`, so a request for another one is refused)
```

#### Edit J8 — `generator/design.md`

Replace this text (it occurs exactly once: the end of the row of `pipeline.test.js` in §15.2 that T02a wrote):

```text
and the same puzzle through the direct and the cooperative call |
```

with:

```text
and the same puzzle through the direct call, the pipeline and the cooperative stepper |
```

#### Edit K1 — `DEVELOPERGUIDE.md`

Replace this text (it occurs exactly once):

```text
version of the search that made it (`SG.pipeline.GENERATOR_VERSION`, 2 since improve-generating-v5 T18a; it is the only
value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`), and `timed`, false unless
the result was returned at the time limit. Version 2 refuses a bounded
removal as too hard as soon as its score is bound to reach the band's upper edge (B1). It also bounds the full-grid
search after its 50 restarts (a Luby schedule under a total ceiling; the outcome `fullGrid.workLimit` means
unknown): the digger then tries two more grids (`fullGrid.retry`) and skips the attempt (`fullGrid.skipped`) when
all three end so; a request whose every attempt is skipped fails with `fullGrid.workLimit`. `result.exact` is a
```

with:

```text
version of the search that made it (`SG.pipeline.GENERATOR_VERSION`, 3 since classic9-normal-hit-rate T02b, 2 before
it since improve-generating-v5 T18a; it is the only value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`), and `timed`,
false unless the result was returned at the time limit. Since version 2 the digger refuses a bounded
removal as too hard as soon as its score is bound to reach the band's upper edge (B1). It also bounds the full-grid
search after its 50 restarts (a Luby schedule under a total ceiling; the outcome `fullGrid.workLimit` means
unknown): the digger then tries two more grids (`fullGrid.retry`) and skips the attempt (`fullGrid.skipped`) when
all three end so; a request whose every attempt is skipped fails with `fullGrid.workLimit`. Version 3 also judges a
swap of the local search whose removal alone would leave fewer clues than the level's floor, or a unit below its
minimum, on the puzzle the swap gives: it is made when that puzzle keeps the floor and the minimum of every unit
(before, it was skipped, so a puzzle dug to its floor could only gain clues; S-AV14). `result.exact` is a
```

#### Edit K2 — `DEVELOPERGUIDE.md`

Replace this text (it occurs exactly once):

```text
of the move, R8C6, alone gives 47), which is framed. A Classic 9×9 *easy* puzzle with seed 3 replays in 7 steps
(26 with every move shown): the full solution, three steps of random removals (scores 15, 26 and 44), two
steps of the guided dig (46 and 100) and the finished puzzle with 34 clues.
```

with:

```text
of the move, R8C6, alone gives 47), which is framed. A Classic 9×9 *easy* puzzle with seed 3 replays in 8 steps
(28 with every move shown): the full solution, three steps of random removals (scores 17, 28 and 44), one
step of the guided dig (46), two steps of the local search that adjusts the puzzle (47 and 104) and the finished
puzzle with 34 clues.
```

#### Edit L1 — `DEVELOPERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
của thuật toán tìm kiếm đã tạo ra nó (`SG.pipeline.GENERATOR_VERSION`, là 2 kể từ improve-generating-v5 T18a; đó là giá trị
duy nhất của `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`), và `timed`, là false trừ khi kết quả được trả về khi hết thời gian. Phiên bản 2
từ chối một lần bỏ ô có giới hạn là quá khó ngay khi điểm của nó chắc chắn chạm cận
trên của dải (B1). Nó cũng giới hạn việc tìm lưới đầy đủ sau 50 lần khởi động lại (lịch Luby dưới một trần tổng;
kết quả `fullGrid.workLimit` nghĩa là chưa biết): khi đó bộ đào đề thử thêm hai lưới nữa (`fullGrid.retry`) và bỏ
qua lần thử (`fullGrid.skipped`) khi cả ba đều kết thúc như vậy; một yêu cầu mà mọi lần thử đều bị bỏ qua sẽ thất
bại với `fullGrid.workLimit`. `result.exact` là một giá trị
```

with:

```text
của thuật toán tìm kiếm đã tạo ra nó (`SG.pipeline.GENERATOR_VERSION`, là 3 kể từ classic9-normal-hit-rate T02b, trước đó
là 2 kể từ improve-generating-v5 T18a; đó là giá trị duy nhất của `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`), và
`timed`, là false trừ khi kết quả được trả về khi hết thời gian. Từ phiên bản 2, bộ đào đề
từ chối một lần bỏ ô có giới hạn là quá khó ngay khi điểm của nó chắc chắn chạm cận
trên của dải (B1). Nó cũng giới hạn việc tìm lưới đầy đủ sau 50 lần khởi động lại (lịch Luby dưới một trần tổng;
kết quả `fullGrid.workLimit` nghĩa là chưa biết): khi đó bộ đào đề thử thêm hai lưới nữa (`fullGrid.retry`) và bỏ
qua lần thử (`fullGrid.skipped`) khi cả ba đều kết thúc như vậy; một yêu cầu mà mọi lần thử đều bị bỏ qua sẽ thất
bại với `fullGrid.workLimit`. Phiên bản 3 còn đánh giá một lần đổi chỗ của tìm kiếm cục bộ mà riêng phần bỏ số đã làm
số cho sẵn ít hơn sàn của mức, hay làm một đơn vị thấp hơn mức tối thiểu của nó, trên chính đề mà lần đổi chỗ tạo ra:
lần đổi chỗ được thực hiện khi đề đó giữ được sàn và mức tối thiểu của mọi đơn vị (trước đây nó bị bỏ qua, nên một đề
đã đào tới sàn chỉ có thể thêm số cho sẵn; S-AV14). `result.exact` là một giá trị
```

#### Edit L2 — `DEVELOPERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
trong 7 bước (26 bước khi hiện từng thay đổi): lời giải đầy đủ, ba bước xóa ngẫu nhiên (điểm 15, 26 và 44), hai
bước đào có định hướng (46 và 100) và đề hoàn chỉnh với 34 số cho sẵn.
```

with:

```text
trong 8 bước (28 bước khi hiện từng thay đổi): lời giải đầy đủ, ba bước xóa ngẫu nhiên (điểm 17, 28 và 44), một
bước đào có định hướng (46), hai bước tìm kiếm cục bộ điều chỉnh đề (47 và 104) và đề hoàn chỉnh với 34 số cho sẵn.
```

#### Edit M1 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
puzzle; puzzles saved in the history since the previous version keep opening as they were saved. The history
```

with:

```text
puzzle; puzzles saved in the history since the previous version keep opening as they were saved. Generator version 3
changes the search once more: when a puzzle has as few clues as its level allows, the generator may now exchange
clues (clear some and show others) as long as the puzzle keeps that minimum, so Classic 9×9 at the normal level
reaches its level far more often. A link to a seed, or a history entry that keeps only its recipe, may therefore give
another puzzle in some variants and levels; puzzles saved in the history keep opening as they were saved. The history
```

#### Edit N1 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
trước nó có thể cho ra đề khác; các đề đã lưu trong lịch sử từ phiên bản trước vẫn mở đúng như khi lưu.
```

with:

```text
trước nó có thể cho ra đề khác; các đề đã lưu trong lịch sử từ phiên bản trước vẫn mở đúng như khi lưu.
Trình sinh đề phiên bản 3 lại đổi cách tìm kiếm một lần nữa: khi một đề chỉ còn ít số cho sẵn nhất mà mức của nó cho
phép, trình sinh đề giờ có thể đổi số cho sẵn (bỏ số ở một số ô và hiện số ở một số ô khác) miễn là đề vẫn giữ được
mức tối thiểu đó, nhờ vậy Sudoku Cổ điển 9×9 ở mức trung bình đạt đúng mức thường xuyên hơn nhiều. Vì thế một liên
kết tới một seed, hay một mục lịch sử chỉ giữ công thức, có thể cho ra đề khác ở một số biến thể và mức độ; các đề đã
lưu trong lịch sử vẫn mở đúng như khi lưu.
```

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/pipeline.test.js` | `the configuration carries the current generator version by default` | `normalizeConfig` of classic4 veryEasy seed 1 | `generatorVersion` 3; `GENERATOR_VERSION` 3; `SUPPORTED_GENERATOR_VERSIONS` `[3]`; `WIRE_VERSION` 2 |
| same | `tests may ask for version 3` (was `tests may ask for version 2`) | `generatorVersion: 3` | 3 |
| same | `an unsupported version is refused` | `0, 1, 2, 4, '3', 1.5, null` | each `pipeline.invalidOption` with `option` `generatorVersion` |
| same | `a result carries its generator version and is not timed` | the result of classic4 veryEasy seed 1 | `generatorVersion` 3, `timed` false, `config.generatorVersion` 3 |
| same | `wire v2 carries the provenance and reads it back` | its wire | `v` 2, `generatorVersion` 3, read back 3 |
| same | `S-AV14-T05: the same seed gives the same puzzle through the direct call, the pipeline and the cooperative stepper` | classic9 Normal 7010: `Z.generate`, `Z.generateSteps` (cooperative), `P.run` without options | all three: the same givens, attempts (2), work and rating (score 277); the pipeline result exact, version 3 |
| `cache.test.js` | `the key holds the generator and the rating version` | classic4 veryEasy seed 5 | the key ends `|g3|r3`; version 3 gives the same key; versions 2 and 1 give null |
| same | `a stored entry of generator version 1 or 2 is never served` (was `… version 1 …`) | the wire of classic9 easy seed 5 with version 1, then 2, in `generatorVersion` and `config` | refused (`GenerationError`); the current key does not end `|g1|r3` or `|g2|r3` |
| `digger.test.js` | `the Jigsaw layout check keeps its own node budget and no tail` | jigsaw9 Normal seed 1, no `generatorVersion` (version 3) | as before: layout calls on their own 4,000-node budgets without tail or ceiling; digger calls with `tail: 'luby'` |
| `export.test.js` | `a document of a generated puzzle states its provenance` | classic4 veryEasy seed 1 | `provenance` `{ generatorVersion: 3, ratingVersion: 3, exact, timed: false }` |
| `history.test.js` | `a generated result gives a stored entry with its provenance` | classic9 easy seed 3 | `generatorVersion` 3; the id holds `g3` |
| same | `a stored entry restores the puzzle without generating` | the same entry | restored `generatorVersion` 3 |
| same | `a saved puzzle of an earlier generator and rating version restores as it was` | classic4 veryEasy seed 3 recorded as generator version 1 with rating version 2, then as generator version 2 with rating version 3 (the two real earlier producers) | each restores without generating, with its own version, rating, givens, solution and model |
| `digger-target.test.js` | `the pipeline result carries the target of the sample that is the result, and its wire the same value` | classic9 easy seed 4 (was 3) | exact; the target of `dig#4.5` in the result, the verdict and the wire |
| `player.test.js` | `the example of the guides: Classic 9x9 easy, seed 3, replays in 8 steps (28 with every move shown)` (was `… 7 steps (26 …)`) | classic9 easy seed 3 | compact scores `[0, 17, 28, 44, 46, 47, 104, 104]`; kinds `solution, random ×3, guided, search ×2, final`; 28 detail steps; 34 clues in step 7 |
| `smoke.test.js` (unchanged) | `the puzzle of classic9/normal with the first fixed seed is unchanged (regression hash)` | classic9 Normal seed 1 | fails before step 8 (`smoke-before.txt`), passes after the refresh |
| `QS-G`, `QS-P` | every quick test | version 3 current, refreshed artefacts | `0 failed`; 4,953 and 3,014 tests |

## Documentation

Edits J1 to N1: generator version 3 in `generator/design.md` (§6.8: the B1 sentence, the pseudocode and the new
blockquote "Swaps at the clue floor"; the §7.3 example; the §13.9 API lines; the §15.2 row) and in both developer
guides (the version paragraph and the example) and both user guides (what changes for links, recipes and saved
puzzles). The Killer *hell 2* example in the same paragraph of design.md §7.3 is not pinned by a test and stays as it
is (named item N12).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| development check of step 5 (`pins.txt`, `smoke-before.txt`) | generator | 704 passed; smoke exactly 1 failed (the classic9/normal hash) | 5 min |
| family `IDENT-T02b` | `Q:\git\sudoku` | the two `IDENTITY EQUAL` lines of step 6 | bound 114 s |
| families `H520-T02b`, `H520-T02b-check` | `Q:\git\sudoku` | 26 `exit=0`; the lines of step 7, exit 1 | bound 1,200 s and 60 s |
| SP-1; families `H520-T02b-update`, `H520-T02b-recheck`; the byte comparison | `Q:\git\sudoku` | exit 0; `True`; `all 520 puzzles unchanged`, exit 0 | 60 s each |
| families `WIRE-T02b`, `WIRE-T02b-check` | `Q:\git\sudoku` | 5 `exit=0`; the lines of step 9, exit 1 | bound 242 s and 60 s |
| SP-2; families `WIRE-T02b-write`, `WIRE-T02b-recheck`; the byte comparison | `Q:\git\sudoku` | exit 0; `True`; up to date, exit 0 | 60 s each |
| families `GOLD-T02b`, `GOLD-T02b-check` | `Q:\git\sudoku` | 14 `exit=0`; all 14 match, exit 0 | bound 570 s and 60 s |
| `QS-G` (`T02b`), `QS-P` | generator, player | every shard `0 failed`; 4,953 and 3,014 tests | 20 min, 10 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty | 1 min |

## Stop points and questions

- SP-1 (before the hash refresh) and SP-2 (before the wire refresh): continue only on the exact expected change
  report; otherwise `QUESTION:` with the console file, and run nothing more.
- Stop with a `QUESTION:` when: the development check of step 5 differs; an identity differs; a byte comparison is
  `False`; a golden does not match; a quick test fails after the refresh; a family stops (exit 1).
- Send `QUESTION:` (check-list 4.1) on anything else the task does not settle. Never decide it yourself; never
  re-run a family.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02b-B01 | A request without options gets the version-3 puzzle: the S-AV14 batch is 100 of 100 exact, with fresh invariant checks, and the 40 qualification inputs give exactly the prototype's checked puzzles (39 of 40 exact; reference-check reuse, PA-2) | step 6 | `console-IDENT-T02b.txt`, `identity-*.json` |
| T02b-B02 | Stored puzzles of generator versions 1 and 2 open as saved; version-1 and version-2 cache entries are never served | `history.test.js`, `cache.test.js` in `QS-G` | `qs-g/own-fast.json` |
| T02b-B03 | The guides tell users and developers what version 3 changes, in English and Vietnamese, with the measured example | edits J1 to N1; both `help` suites | the diff; `qs-g/own-fast.json`, `qs-p.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02b-T01 | `GENERATOR_VERSION` 3, `SUPPORTED_GENERATOR_VERSIONS` `[3]`, no version-2 branch and no gate left in the digger (plan D5, T5) | edits A1, A2, B1; `pipeline.test.js` T09a | the diff; `qs-g/pipeline.json` |
| T02b-T02 | The regression records change exactly in the 62 keys of PA-3 and the refreshed `regression.js` equals the expected file (plan T6, D7) | steps 7 and 8 | `console-H520-T02b-check.txt`, `hashes.txt`, `console-H520-T02b-recheck.txt` |
| T02b-T03 | The wires change exactly in the expected fields and `replay-wire.js` equals the expected file; the 14 goldens match unchanged; Greater-Than's G11 and G12 change only in their version fields (plan T7, PA-5) | steps 9 to 11 | `console-WIRE-T02b-*.txt`, `hashes.txt`, `console-GOLD-T02b-check.txt` |
| T02b-T04 | The route agreement of plan §4.6 case 6 through the pipeline | S-AV14-T05 | `qs-g/pipeline.json` |
| T02b-T05 | Both complete quick sets are green after the refresh (plan T10) | `QS-G`, `QS-P` | `qs-g/*.json`, `qs-p.json` |
| T02b-T06 | Only the Allowlist changed; the fixtures changed only through their recorders | `SCOPE`, `GUARD-HEAD`; `runs.txt` | `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed; gate results with numbers (the development check, the two identity lines, the 62
keys and the wire fields of the change reports, both byte comparisons, the recheck lines, the golden check, every
quick shard, `FMT`, `SCOPE`, `GUARD-HEAD`, the seconds used per family); each AC row with its evidence; questions and
rulings; deviations; named items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T21:01:22+07:00 (dispatch; first call), end 2026-11-29T21:39:02+07:00 (acceptance), duration about 38 min (developer 21:01-21:26; orchestrator stop-point checks and re-runs) |
| Waiting for rulings | about 1 min in total (SP-1 at 21:10, SP-2 at about 21:18: "continue" given by the orchestrator after checking the exact expected lines) |
| Agent id, model | 89f734e7-25cd-4296-8bdf-ecafc84aa9ac, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 43 calls; input 3,525,937, output 29,930, cache-read 3,419,675 |
| AI credits | 90.69 |
| Questions and rulings | none; SP-1 and SP-2 continued on the exact expected change reports (verified line by line by the orchestrator) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | SP-1 console 62 of 520 exact match; SP-2 console G09 11 fields, G10-G13 version only, exact match; family VERIFY-T02b 3 of 3 exit 0 (hashes all 520 unchanged, wires up to date, goldens up to date), 1.7 s of 180 s; SCOPE `scope ok: 100 paths`; GUARD-HEAD both empty; FMT `format ok: 100 files`; `netSwaps` 0 occurrences in digger.js; QS-G 4,953 passed, 0 failed, 450 s; QS-P 3,014 passed, 0 failed, 111 s |
| Commit | this commit (`classic9-normal-hit-rate T02b: Generator version 3: activation, pins, documents and artefact refresh`) |
| Issues and named items | N12 unchanged (Killer hell 2 example); developer disclosures: check families print runner exit=0 with command exit 1 (permitted), extra console files of the quick shards |
