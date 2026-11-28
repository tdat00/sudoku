# T18a: Version-2 activation and the change report

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "Activation and artifacts", §4.5 (earlier-version note from T18, this task), §6.1 B-3, §6.2 T-12 (Q-IG5-2 (a); TD-6) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T17b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 100 min (E1, SAV11, H520 and ARTIFACT-CHECK inside the campaign manifest) |

## Goal

Version 2 (B1 and the bounded full-grid tail) becomes the generator everyone gets, once, after its gates passed.
Every artifact whose content the activation changes is named with its cause before anything is rewritten, so the
pack author can authorise exactly that refresh (T18b). Old history recipes now always say that they will be
generated again by the current generator.

## Authority and fixed points

- Plan §4.6 "Activation and artifacts": the current version becomes 2; the version-1 branches go; both quick sets
  run; the 520 check runs; every changed key is named with its cause (e1 or census on that key); fixtures are
  rewritten only in the refresh (T18b) and only as listed; expected: no hash change, some Generation Steps reasons
  change. §4.5: from T18 (this task) the earlier-version note shows for every recipe entry. §6.2 T-12. Check-list
  4.9 (the activation and its refresh as one unit when a quick-pinned artifact fails).
- Pack-author rulings: `SUPPORTED_GENERATOR_VERSIONS` becomes `[2]` (a request for 1 is refused); the records of
  `E1 T18a` become the version-2 baseline `H/baseline/e0-v2` through the validated, file-only
  `H/tools/rebaseline.cjs` (check-list 4.6); the existing assertions of step 5 are the only ones this task updates;
  the historical snapshot test of T10b keeps its literal versions 1 and 2.
- Must not change: any fixture, hash, golden, `help-examples.js` (T18b only), the texts.

## Scope

- **Change:** `generator/js/engine/pipeline.js` (`GENERATOR_VERSION = 2`, `SUPPORTED_GENERATOR_VERSIONS =
  Object.freeze([2])`); `generator/js/engine/digger.js` (`b1: options.generatorVersion === 2` becomes `b1: true` in
  both places; the grid step's `v2` becomes `true`; the comments that say "under version 2" say "always");
  `generator/js/ui/history.js` (`madeEarlier`: `return entry.kind !== 'stored';`); the tests of step 5;
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `USERGUIDE.md`, `USERGUIDE.vn.md`, `generator/design.md` (step 6).
- **Create:** `H/tools/rebaseline.cjs`, `H/baseline/e0-v2/` (step 4), `H/evidence/T18a/` (`change-report.md` and the
  gate outputs).
- **Allowlist** (`SCOPE`): `generator/js/engine/pipeline.js,generator/js/engine/digger.js,generator/js/ui/history.js,generator/tests/suites/pipeline.test.js,generator/tests/suites/cache.test.js,generator/tests/suites/digger.test.js,generator/tests/suites/digger-target.test.js,generator/tests/suites/history.test.js,generator/tests/suites/export.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,USERGUIDE.md,USERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/tools/rebaseline.cjs,generator/tests/artifacts/improve-generating-v5/baseline/e0-v2/,generator/tests/artifacts/improve-generating-v5/evidence/T18a/`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/fixtures player core tasks generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline/e0 generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Record the entry commit. Make the code changes of Scope.
2. Run `QS-G` and `QS-P`. The only failures allowed before step 5 are the assertions step 5 lists. A quick failure
   caused by a changed artifact that a quick suite reads (for example a replay golden read by
   `generator/tests/suites/replay.test.js:658-675`) is not fixed here: stop with a `QUESTION:` (check-list 4.9).
   Ruling of 2026-11-28 on the first run: `digger-target.test.js` failed because its reference oracle predates B1
   (no artifact changed); step 5 now lists it. That `QS-G` (`qs-g.txt`) is reported as superseded, because
   `QUICK-G-T18a` has no complete run left (check-list 4.5). After the step-5 update the developer runs
   `QT-G digger-target,digger` as development checks and no second complete set. The orchestrator's `VERIFY-G-T18a`
   and `VERIFY-P-T18a` on the final tree are the quick-set evidence. `NORM` both step-2 files before the final report.
3. `H520 T18a` (check-only, never `--update-hashes`): the 26 locked records, then the file-only merge-check
   `node tests/perf.js "--hash-merge=<dir>" --check-hashes` run directly (exit 0 or 1, recorded with its output);
   record which keys and seeds differ.
4. `E1 T18a`: the six invocations of the family `E1-T18a` (the tree arm without `--generator-version`, since 2 is
   now the default; `--out=generator/tests/artifacts/improve-generating-v5/evidence/T18a/e1/e1-<k>.json`), then
   `E1-T18a-cmp` (`--version-a=1 --version-b=2`), then `SAV11-T18a` (`sav11.cjs` without `--generator-version`,
   `--out=generator/tests/artifacts/improve-generating-v5/evidence/T18a/sav11.json`). After `E1 EQUAL`, the family
   `REBASE-T18a` (file-only): `node generator/tests/artifacts/improve-generating-v5/tools/rebaseline.cjs
   --in=generator/tests/artifacts/improve-generating-v5/evidence/T18a/e1
   --out=generator/tests/artifacts/improve-generating-v5/baseline/e0-v2
   --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json`. `rebaseline.cjs` reads every
   `*.json` of `--in` with `validateRecordFile`, requires `comparisonMode: 'e1'`, `instrument: 'full'`, the
   population digest of `--population`, every population key exactly once, every request `outcome: 'ok'`,
   `options` equal to `{}` and `effective.generatorVersion` 2; it writes, for each input file `e1-<k>.json`, the
   file `e0-<k>.json` with the same requests, `instrument`, `recorder`, `identity` and `population`,
   `comparisonMode: 'e0'` and `rebasedFrom: { mode: 'e1', file: 'e1-<k>.json', sha256: <SHA-256 of the input
   bytes> }` (the form of T02a step 4), each output validated with `validateRecordFile` of `H/lib/instrument.cjs`
   before it is written, and prints `REBASED <n> keys` (exit 0), else the first problem (exit 1). Nothing is renamed
   by hand. The second invocation of `REBASE-T18a` (file-only) compares the complete new baseline with itself:
   `node generator/tests/artifacts/improve-generating-v5/compare.cjs --mode=e0
   --a=generator/tests/artifacts/improve-generating-v5/baseline/e0-v2
   --b=generator/tests/artifacts/improve-generating-v5/baseline/e0-v2
   --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json`, expected `E0 EQUAL <count>
   keys` with `<count>` = `corpus.count`.
5. Existing assertions this task updates, and no others (by test name):
   - `pipeline.test.js`, `describe('pipeline: generator version and wire v2 (T09a)')`: in `the configuration
     carries the current generator version by default`, `a result carries its generator version and is not timed`
     and `wire v2 carries the provenance and reads it back` the expected `generatorVersion` 1 becomes 2 (in the first,
     also `expect(P.GENERATOR_VERSION).toBe(1)` becomes `toBe(2)` and
     `expect(P.SUPPORTED_GENERATOR_VERSIONS).toEqual([1, 2])` becomes `.toEqual([2])`); in `an
     unsupported version is refused` the list becomes `[0, 1, 3, '1', 1.5, null]`; `tests may ask for version 2`
     stays.
   - `cache.test.js`, `describe('schema 4 and the provenance in the key (T09b)')`: `the key holds the generator and
     the rating version` becomes: the default key ends with `'|g2|r3'`; the key with `generatorVersion: 2` is the
     same; `C.configKey` with `generatorVersion: 1` is `null`. Add next to it `a stored entry of generator version 1
     is never served`: `wireOf(runOnce(EASY))` with `generatorVersion: 1` and `config.generatorVersion: 1` is refused
     by `C.deserialize` (`GenerationError`), and `C.configKey(EASY)` does not end with `'|g1|r3'`.
   - `digger.test.js` (T16): `version 1 never passes the hooks` becomes `the default request passes the hooks` (the
     same spy; `SG.pipeline.run` without `generatorVersion`; some call has `stopBefore`); `version 2 refuses as too
     hard where version 1 said techniques, nothing else` is removed (version 1 no longer exists; its evidence is
     `E1 T16`); `no hook without a finite upper edge` stays.
   - `digger.test.js` (T17b): `version 1 never passes the tail` becomes `the digger always passes the tail` (the stub
     throwing for nothing, the request without `generatorVersion`; every call has `tail: 'luby'`).
   - `digger-target.test.js` (MS06c2): `SG.digger.digStage` now always sets the B1 hooks, so the reference oracle
     `boundedOf` (its doc comment and function, lines 30-44) takes them as `removalObjective` does
     (`digger.js:787`, `:806-817`), and solves every B1 stop again without the hooks. Replace those lines with the
     block below. No assertion of the replay (`every candidate, winner and end of 29 passes …` and the cases that
     share it) changes. A failure of the new `expect` is a `QUESTION:` (it would mean that B1 hid a puzzle of the
     band).

     ```js
       /**
        * The contract of the typed objective of a score-targeted removal, worked out apart from the digger's
        * own objective: the restricted solve of the level's techniques, with the B1 hooks of
        * `SG.digger.b1Guard` when the band has an upper edge (the digger always sets them since generator
        * version 2), then refused 'tooHard' (the hooks stopped the solve, or the score reaches the maximum) or
        * 'techniques' (not solved), else the score and whether the solve used a technique of the level's tier.
        * A stopped solve is solved again without the hooks: it must not finish below the maximum (B1 changes
        * only the reason of a refusal).
        */
       function boundedOf(model, spec, givens) {
         function solve(hooked) {
           var options = {
             allowedTechniques: spec.allowedTechniques, collectSteps: false, assumeUniqueness: false, budget: null
           };
           if (hooked) {
             var guard = Z.b1Guard(givens, spec.max, spec.allowedTechniques);
             options.onStep = guard.onStep;
             options.stopBefore = guard.stopBefore;
           }
           return SG.logicalSolver.solve(model, givens, options);
         }
         var report = solve(spec.max !== Infinity);
         if (report.status === 'aborted') {
           var plain = solve(false);
           expect(plain.solved && D.classify(plain, model).score < spec.max).toBe(false);
           return refused('tooHard');
         }
         if (!report.solved) return refused('techniques');
         var score = D.classify(report, model).score;
         if (score >= spec.max) return refused('tooHard');
         var used = spec.tierTechniques.some(function (id) { return report.techniqueCounts[id] > 0; });
         return bounded(score, D.levelIndex(spec.level) === 0 || spec.tierTechniques.length === 0 || used);
       }
     ```
   - `history.test.js`: in `describe('history: the panel says which entries were made by an earlier version
     (MS17a)')` and the MS17b case, every recipe now shows the note and the explanation title (`notes(panel)` all
     true; titles `EN_TITLE`); in `describe('history: stored puzzles (T10b)')` the expected `generatorVersion` 1 of
     `a generated result gives a stored entry with its provenance` and `a stored entry restores the puzzle without
     generating` becomes 2. The test `a saved puzzle of an earlier generator and rating version restores as it was`
     does not change: its literals 1 and 2 stay.
   - `export.test.js` (T11): in `a document of a generated puzzle states its provenance` the expected
     `generatorVersion` 1 becomes 2.
   - Not changed, because they derive the other version from the result itself: `cache.test.js` `the producer must
     match its configuration` and `a stored wire whose producer was changed is not served` (T09b), and
     `history.test.js` `damaged stored data is dropped when read` (T10b). A failure of one of them is a `QUESTION:`.
6. Documents: `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream": "(`SG.pipeline.GENERATOR_VERSION`,
   1 today; only tests and the harness ask for another value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`, never the
   page or the address)" becomes "(`SG.pipeline.GENERATOR_VERSION`, 2 since improve-generating-v5 T18a; it is the only
   value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`)" and "Version 2 (current from improve-generating-v5 T18a)"
   becomes "Version 2"; "Puzzle history": the note shows for every recipe (an entry of an older list). The same in
   `DEVELOPERGUIDE.vn.md` ("(`SG.pipeline.GENERATOR_VERSION`, là 2 kể từ improve-generating-v5 T18a; đó là giá trị
   duy nhất của `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`)", "Phiên bản 2"). `USERGUIDE.md`, "Rating version
   compatibility": add "This version also changes how the generator searches (generator version 2), so a link to a
   seed made before it may give another puzzle; puzzles saved in the history since the previous version keep
   opening as they were saved." `USERGUIDE.vn.md`: "Phiên bản này cũng đổi cách trình sinh đề tìm kiếm (trình sinh
   đề phiên bản 2), nên một liên kết tới một seed tạo trước nó có thể cho ra đề khác; các đề đã lưu trong lịch sử
   từ phiên bản trước vẫn mở đúng như khi lưu." `generator/design.md` §13.9: `GENERATOR_VERSION (2)`,
   `SUPPORTED_GENERATOR_VERSIONS ([2])`; §13.13, the list of internal `SG.digger` seams gains "`b1Guard(givens, max,
   allowed)` (T16: the B1 hooks of the bounded oracles)" (named item of T16).
7. Change report (`H/evidence/T18a/change-report.md`): run the family `ARTIFACT-CHECK-T18a` (19 locked invocations
   from `Q:\git\sudoku\generator`, each with `-AllowExit1`: `Invoke-Dv3Node -Task 'IG5-T18a-wire-<id>' -AllowExit1
   -NodeArgs @('tests/replay-fixtures.js', '--ids=<id>', '--check')` for G09 to G13, and `Invoke-Dv3Node -Task
   'IG5-T18a-golden-<id>' -AllowExit1 -NodeArgs @('tests/replay-goldens.js', '--ids=<id>', '--check')` for G01 to
   G14); list every changed regression key and seed (step 3), every changed wire fixture and golden (this step)
   with the field that differs and its cause (B1 reason, S7 tail, provenance format), the S-AV11 outcome, and the
   artifacts expected unchanged (`help-examples.js`: the Player's hints on saved puzzles, E0). End with the request
   for the pack author's list.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| the assertions of step 5 | as listed | as listed | green with the new expectations |
| `cache.test.js` | `a stored entry of generator version 1 is never served` | as step 5 | refused; the default key never ends with `'\|g1\|r3'` |
| `digger-target.test.js` | `every candidate, winner and end of 29 passes …` (the replay, with `boundedOf` of step 5) | the 29 seeded passes | green; every B1 stop is also refused by the solve without the hooks |
| `QS-G`, `QS-P` | every quick test | version 2 current | `0 failed` |

## Documentation

Step 6 (both guides in both languages, design).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `H520 T18a` (check-only) | generator | 26 `exit=0`; the merge-check result recorded (exit 0 or 1 with the changed keys) | 26 x 540 s |
| `E1-T18a`, `E1-T18a-cmp` | `Q:\git\sudoku` | `E1 EQUAL <n> keys (<r> refusal-reason changes)` | 6 x 540 s |
| `SAV11-T18a` | `Q:\git\sudoku` | `SAV11 MATCH` | 540 s |
| `REBASE-T18a` (file-only, its two invocations of step 4) | `Q:\git\sudoku` | `REBASED <n> keys`, `n` = `corpus.count`; then `E0 EQUAL <n> keys` | 3 min |
| `ARTIFACT-CHECK-T18a` (step 7) | generator | each `exit=0` or `exit=1`, recorded | 540 s each |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if `E1` differs beyond refusal reasons or `SAV11` does not match.
- Stop with a `QUESTION:` (check-list 4.9) when a quick suite fails because an artifact it reads changed: T18a is
  then not committed failing; the pack author joins the activation and its listed refresh into one green unit.
- **Stop at the end** with `change-report.md`: the pack author writes `tasks/improve-generating-v5/T18-artifact-list.md`;
  nothing is refreshed in this task.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T18a-B01 | Version 2 is the generator; S-AV11 completes inside the guard with its archived puzzle | the gates | `H/evidence/T18a/change-report.md` |
| T18a-B02 | Every change of output is named with its cause before any artifact is rewritten | `change-report.md` | the report |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T18a-T01 | Only the assertions of step 5 changed | the diff of the tests | the report |
| T18a-T02 | The version-2 baseline is the validated E1-equal record set, each file valid under the frozen schema and the whole set equal to itself | `REBASED`; the self-comparison | `H/baseline/e0-v2/`, `H/evidence/T18a/rebase.txt` |
| T18a-T03 | Both guides in both languages and design updated; `help` green | `QT-G help`, `QT-P help` | the diff |
| T18a-T04 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T18a/runs.txt` |

## Checklist

The developer confirms every item in the final report:

- [ ] Every step done; nothing outside the scope changed (guard command output)
- [ ] Tests added and green; the full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report

The developer's reply: start and end times; files changed; gate results with numbers; each AC row with its
evidence; questions and rulings; deviations; named items for later.

## Execution log

Filled by the orchestrator, not by the developer.

| Field | Value |
|---|---|
| Start, end, duration | 2026-11-28 12:22 +07:00 → 13:21 +07:00, 59 min (developer reported 12:22:32–13:08:37) |
| Waiting for rulings | about 9 min (Q1, Q2 sent to SA-Opus about 12:38, ruling relayed about 12:47) |
| Agent id, model | `8e2a05dd-053e-4317-9d95-212d56b6da34`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 106 calls; 16,076,144 input, 67,298 output, 15,663,633 cache-read |
| AI credits | 327.05 |
| Questions and rulings | Q1 (digger-target.test.js reference oracle without B1, 1 of 75 failed): A accepted with an added check — file allowlisted, step-5 block (boundedOf takes the b1Guard hooks; each stopped solve re-solved without hooks must not finish below the band maximum). Q2: continue steps 3-7, no second complete QS-G; the orchestrator VERIFY-G/P are the evidence. Changes beyond the task text (history.test.js renames, loop, remove-entry, g1->g2; guides; design.md; digger.js v2 variable) ruled legitimate. Pack amendment 944d46a9; artifact list 087c20d7 |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 82 paths`; `VERIFY-T18a-H520-T18a-merge` all 520 unchanged; `VERIFY-T18a-E1-T18a-cmp` `E1 EQUAL 55 keys (255 refusal-reason changes)`; `VERIFY-T18a-REBASE-T18a` `E0 EQUAL 55 keys`; `VERIFY-G-T18a` 8 shards 0 failed (2444, 59, 159, 108, 1833, 75, 160, 70), 489.6 s; `VERIFY-P-T18a` 3014 passed, 110.8 s; FMT ok |
| Commit | the commit "improve-generating-v5 T18a: Version-2 activation and the change report" |
| Issues and named items | QUICK-G-T18a superseded (digger-target 1 failed before the ruling; 4.5). ARTIFACT-CHECK: wire fixtures G09-G13 differ (provenance v2; G09 five reasons techniques->tooHard), goldens G01-G14 match -> T18-artifact-list.md (087c20d7). N-9 extended, N-15 added (unreachable history.open.title branch; digger.js no longer reads options.generatorVersion). Gap: S7 tail unchanged by inference only. Allowance: E1-T18a 491.4 of 1,470; H520-T18a 292.7 of 870; ARTIFACT-CHECK-T18a 147.2 of 560 |
