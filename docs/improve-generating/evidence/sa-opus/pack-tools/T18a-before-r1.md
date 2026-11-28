# T18a: Version-2 activation and the change report

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "Activation and artifacts", §4.5 (earlier-version note from T18), §6.1 B-3, §6.2 T-12 (Q-IG5-2 (a); TD-6) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T17b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h, machine about 90 min (E1, SAV11, H520 and ARTIFACT-CHECK inside the campaign manifest) |

## Goal

Version 2 (B1 and the bounded full-grid tail) becomes the generator everyone gets, once, after its gates passed.
Every artifact whose content the activation changes is named with its cause before anything is rewritten, so the
pack author can authorise exactly that refresh (T18b). Old history recipes now always say that they will be
generated again by the current generator.

## Authority and fixed points

- Plan §4.6 "Activation and artifacts": the current version becomes 2; the version-1 branches go; both quick sets
  run; the 520 check runs; every changed key is named with its cause (e1 or census on that key); fixtures are
  rewritten only in the refresh (T18b) and only as listed; expected: no hash change, some Generation Steps reasons
  change. §4.5: from T18 the earlier-version note shows for every recipe entry. §6.2 T-12.
- Pack-author rulings: `SUPPORTED_GENERATOR_VERSIONS` becomes `[2]` (a request for 1 is refused); the records of
  `E1 T18a` become the version-2 baseline `H/baseline/e0-v2` (check-list 4.6); the existing assertions of step 5
  are the only ones this task updates.
- Must not change: any fixture, hash, golden, `help-examples.js` (T18b only), the texts.

## Scope

- **Change:** `generator/js/engine/pipeline.js` (`GENERATOR_VERSION = 2`, `SUPPORTED_GENERATOR_VERSIONS =
  Object.freeze([2])`); `generator/js/engine/digger.js` (`b1: options.generatorVersion === 2` becomes `b1: true` in
  both places; the grid step's `v2` becomes `true`; the comments that say "under version 2" say "always");
  `generator/js/ui/history.js` (`madeEarlier`: `return entry.kind !== 'stored';`); the tests of step 5;
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `USERGUIDE.md`, `USERGUIDE.vn.md`, `generator/design.md` (step 6).
- **Create:** `H/evidence/T18a/` (`change-report.md` and the gate outputs), `H/baseline/e0-v2/` (step 4).
- **Do not change:** `generator/tests/fixtures/**`, `player/js/ui/help-examples.js`, `core/`, `tasks/`. Guard:
  `GUARD-HEAD generator/tests/fixtures player core`
  → empty.

## Steps

1. Record the entry commit. Make the code changes of Scope.
2. Run `QS-G` and `QS-P`; the only failures allowed before step 5 are the assertions step 5 lists.
3. `H520 T18a` (check-only, never `--update-hashes`): record which of the 26 keys and seeds differ.
4. `E1 T18a` (the tree arm without `--generator-version`, since 2 is now the default), then `SAV11` (`sav11.cjs`
   without `--generator-version`); after `E1 EQUAL`, copy the tree records `H/evidence/T18a/e1-*.json` to
   `H/baseline/e0-v2/e0-<k>.json` (the same files, renamed; no new run).
5. Existing assertions this task updates, and no others (by test name):
   - `pipeline.test.js`, `describe('pipeline: generator version and wire v2 (T09a)')`: the expected default version
     and the result's and wire's `generatorVersion` 1 become 2; the refused list becomes `[0, 1, 3, '1', 1.5,
     null]`; `tests may ask for version 2` stays.
   - `digger.test.js` (T16): `no hook without a finite upper edge or under version 1` keeps only its finite-edge
     half and is renamed `no hook without a finite upper edge`; the test `version 2 refuses as too hard where
     version 1 said techniques, nothing else` is removed (version 1 no longer exists; its evidence is `E1 T16`).
   - `digger.test.js` (T17): `version 1 never passes the tail` becomes `the digger always passes the tail` (the stub
     sees `tail: 'luby'` on every grid call).
   - `history.test.js`: in `describe('history: the panel says which entries were made by an earlier version
     (MS17a)')` and the MS17b case, every recipe now shows the note and the explanation title (`notes(panel)` all
     true; titles `EN_TITLE`); the T10a and T10b expectations of `generatorVersion` 1 become 2.
   - `export.test.js` (T11): the expected `provenance.generatorVersion` 1 becomes 2.
6. Documents: `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream": "(`SG.pipeline.GENERATOR_VERSION`,
   1 today; only tests and the harness ask for another value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`, never the
   page or the address)" becomes "(`SG.pipeline.GENERATOR_VERSION`, 2 since improve-generating-v5 T18; it is the only
   value of `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`)" and "Version 2 (current from improve-generating-v5 T18)"
   becomes "Version 2"; "Puzzle history": the note shows for every recipe (an entry of an older list). The same in
   `DEVELOPERGUIDE.vn.md` ("(`SG.pipeline.GENERATOR_VERSION`, là 2 kể từ improve-generating-v5 T18; đó là giá trị
   duy nhất của `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`)", "Phiên bản 2"). `USERGUIDE.md`, "Rating version
   compatibility": add "This version also changes how the generator searches (generator version 2), so a link to a
   seed made before it may give another puzzle; puzzles saved in the history since the previous version keep
   opening as they were saved." `USERGUIDE.vn.md`: "Phiên bản này cũng đổi cách trình sinh đề tìm kiếm (trình sinh
   đề phiên bản 2), nên một liên kết tới một seed tạo trước nó có thể cho ra đề khác; các đề đã lưu trong lịch sử
   từ phiên bản trước vẫn mở đúng như khi lưu." `generator/design.md` §13.9: `GENERATOR_VERSION (2)`,
   `SUPPORTED_GENERATOR_VERSIONS ([2])`.
7. Change report (`H/evidence/T18a/change-report.md`): run the `ARTIFACT-CHECK` row (the five `replay-fixtures.js
   --ids=<id> --check` and the fourteen `replay-goldens.js --ids=<id> --check`, from `generator/`, each through the
   lock); list every changed regression key and seed (step 3), every changed wire fixture and golden (this step)
   with the field that differs and its cause (B1 reason, S7 tail, provenance format), the S-AV11 outcome, and the
   artifacts expected unchanged (`help-examples.js`: the Player's hints on saved puzzles, E0). End with the request
   for the pack author's list.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| the assertions of step 5 | as listed | as listed | green with the new expectations |
| `QS-G`, `QS-P` | every quick test | version 2 current | `0 failed` |

## Documentation

Step 6 (both guides in both languages, design).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `H520 T18a` (check-only) | generator | 26 `exit=0`; the merge-check result recorded (0 or 1 with the changed keys) | 26 x 540 s |
| `E1 T18a` | `Q:\git\sudoku` | `E1 EQUAL <n> keys (<r> refusal-reason changes)` | 6 x 540 s |
| `SAV11` | `Q:\git\sudoku` | `SAV11 MATCH` | 540 s |
| `ARTIFACT-CHECK` (step 7) | generator | each exit 0 or 1, recorded | 540 s each |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

The merge-check is run with `-AllowExit1` semantics: run it directly (`node tests/perf.js
"--hash-merge=<dir>" --check-hashes`, not locked: it generates nothing) and record its exit code and output.

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if `E1` differs beyond refusal reasons or `SAV11` does not match.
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
| T18a-T02 | The version-2 baseline is the E1-equal record set | `H/baseline/e0-v2/` | the files |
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
| Start, end, duration | |
| Waiting for rulings | |
| Agent id, model | |
| Calls; input, output and cache-read tokens | |
| AI credits | |
| Questions and rulings | |
| Fix rounds | |
| Gates re-run by the orchestrator | |
| Commit | |
| Issues and named items | |
