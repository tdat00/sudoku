# T17b: S7-tail: grid retries and skipped attempts on the version-2 path

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "S7-tail", §4.10, §6.1 B-3, §6.2 T-10 (Q-IG5-2 (a); TD-1, IG-S-Q07) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T17a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 25 min (SAV11 and H520 inside the campaign manifest) |

## Goal

Under generator version 2 the digger asks for every full grid with the bounded tail of T17a; a grid that reaches its
ceiling is retried twice with other forks, and an attempt whose three grids all reach it is skipped and says so,
instead of announcing a complete grid. S-AV11 (today the request took 342.092 s; its five full-grid calls totalled
335.179 s) then completes inside the 120 s guard with its archived puzzle. Version 1 does not change.

## Authority and fixed points

- Plan §4.6 "S7-tail": `tail: 'luby'` passed only by the digger's grid call under version 2 (the Jigsaw layout check
  keeps its node budget); the digger retries with `grid#a.1` and `grid#a.2`, then counts and skips the attempt;
  every attempt so ended fails the request with `error.fullGrid.workLimit`. §4.10 texts, including
  `fullGrid.retry` and `fullGrid.skipped` (added to plan §4.10 during break-tasks, review 1 finding 14).
  §6.1 B-3, §6.2 T-10.
- Pack-author rulings (review 1, finding 14): a retry emits `fullGrid.retry` before the next fork; three exhausted
  forks end the stage with `fullGrid.skipped` instead of `fullGrid.end`; both stage runners gain a private optional
  `scope.endKey` (absent: `stepId + '.end'`, today's behaviour).
- Must not change: version 1, `generator/js/variants/jigsaw.js`, the grids of every fork that completes, the
  default end event of every step.

## Scope

- **Change:** `generator/js/engine/digger.js` (`createStageSteps` `:107-127`, the grid step of `generateAttempts`
  `:2060-2077`, the end of the attempt loop and the final checks `:2186-2190`); `generator/js/engine/events.js`
  (`createStageRunner` `:590-605`, two vocabulary entries after `fullGrid.end` `:841`, the comment line `:803`);
  `generator/js/ui/locale.en.js`, `generator/js/ui/locale.vi.js` (two keys each); `generator/tests/suites/digger.test.js`
  (new cases); `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (step 7).
- **Create:** `H/sav11.cjs`, `H/evidence/T17b/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/digger.js,generator/js/engine/events.js,generator/js/ui/locale.en.js,generator/js/ui/locale.vi.js,generator/tests/suites/digger.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/sav11.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T17b/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/variants generator/js/engine/full-grid.js core generator/tests/manual generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Both stage runners (`createStageSteps` of `digger.js` and `createStageRunner` of `events.js`): the end event
   becomes `emitter.step(stepId, 'end', scope.endKey || stepId + '.end', scope.args, scope.metrics);` and the
   `scope` object is created as `{ args: undefined, metrics: undefined, endKey: undefined }`. Nothing else changes.
2. `digger.js`, the grid step of `generateAttempts`: `const v2 = options.generatorVersion === 2;` the forks tried are
   `'grid#' + attempt` and, under v2 only, `'grid#' + attempt + '.1'` and `'grid#' + attempt + '.2'`, in that order;
   each call is `SG.fullGrid.generate(model, rng.fork(<fork>), budget, gridOptions)` with a fresh `gridStats = {}`
   and `gridOptions = { emit: em, stepEvents: false, stats: gridStats }`, plus `gridOptions.tail = 'luby'` under v2
   only (under version 1 the object has no `tail` key, exactly as today); an error whose `code` is
   `'fullGrid.workLimit'` moves to the next fork after `em.retry('fullGrid', 'fullGrid.retry', { attempt: attempt,
   retry: r })` (r = 1 before `.1`, 2 before `.2`); any other error propagates; a grid ends the step as today
   (`scope.metrics` as today). When the three forks end so, the step sets `scope.endKey = 'fullGrid.skipped'`,
   `scope.args = { attempt: attempt }` and returns null. Under version 1 there is one fork and no `tail`, as today.
3. After the stage: `attempts++;` (as today), then `if (solution === null) { skipped++; continue; }` (`let skipped
   = 0;` next to `attempts`). Before the `digger.noRatedPuzzle` check: `if (best === null && skipped === attempts &&
   attempts > 0) throw fail('fullGrid.workLimit', { variantId: model.variantId });`.
4. `events.js` vocabulary, after `entry('step', 'fullGrid', 'end', 'fullGrid.end', 'off'),`:
   `entry('retry', 'fullGrid', 'progress', 'fullGrid.retry', 'summary', ['attempt', 'retry']),` and
   `entry('step', 'fullGrid', 'end', 'fullGrid.skipped', 'off', ['attempt']),`; the comment line `:803` (as T17a
   left it) becomes "3 fullGrid: start, clear, fixed, seed, place, conflict, backtrack, restart, limit, end; under
   generator version 2 also retry (a `retry` event) and skipped (the end of a skipped attempt)."
5. Texts (exact; split with `' +` as the neighbouring keys are, lines at most 110 characters): `locale.en.js`, after
   `fullGrid.limit`: `'fullGrid.retry': 'Attempt {attempt}: trying grid retry {retry} of 2.'` and
   `'fullGrid.skipped': 'Attempt {attempt}: all three complete-grid searches reached their work limit; skipping
   this attempt.'`; `locale.vi.js`, the same place: `'fullGrid.retry': 'Lần thử {attempt}: thử lại lưới lần {retry}
   trong 2 lần.'` and `'fullGrid.skipped': 'Lần thử {attempt}: cả ba lần tìm lưới đầy đủ đều chạm giới hạn công
   việc; bỏ qua lần thử này.'`.
6. Tests of the Tests table in `digger.test.js`, `describe('digger: grid retries under version 2 (T17b)', ...)`.
   `S(tag)` = `SG.rng.create(1).fork(tag).seed` (a fork depends on the seed and the tag only, `rng.js:2-3`); the
   stub replaces `SG.fullGrid.generate` (put back in `finally`), records `{ seed: rng.seed, options }` per call,
   throws `new SG.errors.GenerationError('fullGrid.workLimit', { variantId: model.variantId })` for the seeds it is
   given and otherwise calls the original; the request is `SG.digger.generate(SG.classicModel.build(4), 'veryEasy',
   SG.rng.create(1), { maxAttempts: 2, generatorVersion: <v>, emit: SG.events.createEmitter('summary', sink) })`.
7. Documents: `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream", after the B1 sentence of T16: "It
   also bounds the full-grid search after its 50 restarts (a Luby schedule under a total ceiling; the outcome
   `fullGrid.workLimit` means unknown): the digger then tries two more grids (`fullGrid.retry`) and skips the
   attempt (`fullGrid.skipped`) when all three end so; a request whose every attempt is skipped fails with
   `fullGrid.workLimit`." `DEVELOPERGUIDE.vn.md`, the same place: "Nó cũng giới hạn việc tìm lưới đầy đủ sau 50 lần
   khởi động lại (lịch Luby dưới một trần tổng; kết quả `fullGrid.workLimit` nghĩa là chưa biết): khi đó bộ đào đề
   thử thêm hai lưới nữa (`fullGrid.retry`) và bỏ qua lần thử (`fullGrid.skipped`) khi cả ba đều kết thúc như vậy;
   một yêu cầu mà mọi lần thử đều bị bỏ qua sẽ thất bại với `fullGrid.workLimit`."
8. S-AV11: `H/sav11.cjs --generator-version=<n> --out=<file>` (`--generator-version` optional): loads the tree
   engine with `H/lib/load.cjs`; `const done = SG.fixtures.toolRecords.withRequestedLevel('jigsaw9', 'expert',
   function () { return SG.pipeline.run({ variantId: 'jigsaw9', difficulty: 'expert', seed: 1111, trace: 'off' }
   (with `generatorVersion` when given), null, SG.budget.create({ ms: 120000 })); });` and `const result =
   done.value;`, timed with `performance.now()` around the call; `digest` = SHA-256 (hex) of
   `Array.from(result.givens).join(',') + '|' + Array.from(result.solution).join(',')` (the digest of
   `generator/tests/artifacts/difficulty-v3/MS18e/profile-s-av11.cjs:92`); `archived` =
   `result.outcome.puzzleDigest` of `docs/difficulty-v3/evidence/MS18e/profile/s-av11/record-1.json`
   (`ce02aeaf5d2fdefa47df447f2b8f7057b5816607e9acf0140f8cb15c39550a2e`). It writes `{ ms, digest, archived, exact,
   attempts, score, error }` (CRLF) and prints `SAV11 MATCH <ms> ms` with exit 0 only when the request completed,
   `digest === archived` and `ms < 120000`; otherwise `SAV11 DIFFER`, `SAV11 OVERRUN <ms> ms` or `SAV11 ERROR
   <code>`, exit 1. An error or an overrun is a failure, never retried.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/digger.test.js` | `a grid that reaches its ceiling is retried twice, then the attempt is skipped` | the stub throwing for `S('grid#1')`, `S('grid#1.1')`, `S('grid#1.2')`; version 2 | the recorded seeds are exactly `[S('grid#1'), S('grid#1.1'), S('grid#1.2'), S('grid#2')]`; every call has `tail: 'luby'`; the result's `attempts` is 2 |
| same | `the events say retry and skipped, never complete` | the same run's events | for attempt 1: `fullGrid.start`, `fullGrid.retry` (`{ attempt: 1, retry: 1 }`), `fullGrid.retry` (`{ attempt: 1, retry: 2 }`), `fullGrid.skipped` (`{ attempt: 1 }`) and no `fullGrid.end`; attempt 2 ends with `fullGrid.end` |
| same | `a retry that finds a grid ends as complete` | the stub throwing for `S('grid#1')` only; version 2 | seeds `[S('grid#1'), S('grid#1.1')]` first; events `fullGrid.start`, `fullGrid.retry` (`retry: 1`), `fullGrid.end` for attempt 1 |
| same | `a request whose every attempt reaches the ceiling fails with workLimit` | the stub throwing for every seed; version 2, `maxAttempts` 2 | throws `fullGrid.workLimit`; six calls |
| same | `version 1 never passes the tail` | the stub throwing for nothing; version 1 | one call per attempt; no call's options has a `tail` key |
| same | `the Jigsaw layout check keeps its own node budget and no tail` | `SG.pipeline.run({ variantId: 'jigsaw9', difficulty: 'normal', seed: 1, trace: 'off', generatorVersion: 2 }, null)` with `SG.fullGrid.generate` and `SG.budget.create` spied (both put back in `finally`; the second records the budgets made with `{ nodes: 4000 }`) | every call whose options have `restartThreshold` and no `stats` (the layout check, `jigsaw.js:610`) receives one of the recorded `{ nodes: 4000 }` budgets and has neither `tail` nor `workCeiling`; every call whose options have `stats` (the digger) has `tail: 'luby'` |
| same | `the default end event is unchanged` | `SG.events.createStageRunner` with a collecting emitter, a step whose body leaves `scope.endKey` unset, and one that sets it to `'fullGrid.skipped'` | the first ends with `fullGrid.end`, the second with `fullGrid.skipped` |

## Documentation

Step 7 (both developer guides); the texts of step 5.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G digger,full-grid,pipeline,events,steps,i18n,help,ui-contract` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `SAV11-T17b`: `Invoke-Dv3Node -Task 'IG5-T17b-sav11' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/sav11.cjs', '--generator-version=2', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T17b/sav11.json')` | `Q:\git\sudoku` | `SAV11 MATCH <ms> ms`, `ms` below 120,000 | 540 s |
| `H520 T17b` | generator | merge-check exit 0 (version 1 unchanged) | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if S-AV11 does not give `SAV11 MATCH`, if a test of version 1 changes, if `H520` differs, or if
  the archived MS18e record cannot be read.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17b-B01 | S-AV11 completes inside the guard and returns the archived puzzle | `SAV11` | `H/evidence/T17b/sav11.json` |
| T17b-B02 | A skipped attempt never says that its grid is complete; texts in both languages | the event tests; `i18n` | `H/evidence/T17b/qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17b-T01 | Forks, retries, skip count and the final `workLimit` exactly as specified; the Jigsaw check keeps its budget | the tests | `qt.txt` |
| T17b-T02 | The default end event of every step unchanged | the stage-runner test; quick sets | `qt.txt`, `qs-g.txt` |
| T17b-T03 | Version 1 unchanged; every locked command inside the approved manifest | `H520`, `runs.txt` | `h520/`, `H/evidence/T17b/runs.txt` |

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
| Start, end, duration | 2026-11-28 11:49 +07:00 → 12:21 +07:00, 32 min (developer reported 11:47–12:09) |
| Waiting for rulings | none |
| Agent id, model | `97f7eddd-0d38-451b-88ce-95409bdd993d`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 48 calls; 4,681,636 input, 28,152 output, 4,542,324 cache-read |
| AI credits | 108.40 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 41 paths`; `VERIFY-T17b-H520-T17b-merge` all 520 unchanged; `VERIFY-G-T17b` 8 shards 0 failed (2444, 59, 159, 108, 1833, 75, 160, 70), 479.9 s; `VERIFY-P-T17b` 3014 passed, 110.2 s; FMT `format ok: 1090 files` |
| Commit | the commit "improve-generating-v5 T17b: S7-tail: grid retries and skipped attempts on the version-2 path" |
| Issues and named items | None new. SAV11 setup failure (exit 2 after 0.083 s, wrong digest path, nothing written) re-run once under 4.4: MATCH 3,405 ms. Unnamed changes accepted: fork loop in the grid step (same events and order), guide B1 line broken after "(B1)." (whitespace only), test helpers and stub "all", sav11.cjs exit-2 handling, NORM on console captures. Gaps: skip path seen only with a stub; no H520 request reached the ceiling; fullGrid.limit already shows at summary level, nothing changed. Allowance: SAV11-T17b 3.7 s of 540; H520-T17b 272.7 of 750 |
