# T17: S7-tail on the version-2 path

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "S7-tail", §4.10, §6.1 B-3, §6.2 T-10 (Q-IG5-2 (a); TD-1, IG-S-Q07) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T16 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 80 min (CENSUS, SAV11 and H520 inside the campaign manifest) |

## Goal

Under generator version 2, a full grid that the restart loop cannot find within its 50 bounded restarts no longer
runs one unbounded search for minutes (S-AV11: 342 s): the tail restarts stay bounded on a Luby schedule under a
total work ceiling, an exhausted ceiling is reported as an unknown outcome, and the digger retries that grid twice
with other forks before skipping the attempt. Every grid that today completes within its restarts is unchanged.

## Authority and fixed points

- Plan §4.6 "S7-tail": option `tail: 'luby'`, passed only by the digger's grid call under version 2 (the Jigsaw
  layout check keeps its node budget); restarts 0 to `maxRestarts - 1` unchanged; restart `maxRestarts + k - 1`
  gets `maxBacktracks = threshold * luby(k)`; ceiling `C = max(2,500,000, 2 * maxRestarts * (threshold + 1))` on the
  call's total backtracks, each search at most `C - total - 1`; nothing left throws `fullGrid.workLimit` (distinct
  from `fullGrid.unsatisfiable`); the digger retries with `grid#a.1` and `grid#a.2`, then counts and skips the
  attempt; every attempt so ended fails the request with `error.fullGrid.workLimit`; tail restarts use the existing
  `fullGrid.restart` text; a ceiling stop emits the new step `fullGrid.limit`; bounded-mode inputs validated as
  finite safe integers; a test seam for a small ceiling. §4.10 texts (exact, step 6). §6.2 T-10.
- Pack-author rulings: the seam is `options.workCeiling`; an invalid bounded-mode input raises the existing
  `digger.invalidOption`; the retry and the skip are shown by the events that follow (no further new text).
- Must not change: the default path (`tail` absent), the grids of every fork that completes within its restarts,
  `generator/js/variants/jigsaw.js`, version 1.

## Scope

- **Change:** `generator/js/engine/full-grid.js` (`generate` `:184-292`, its comment `:177-183`, a `luby` function);
  `generator/js/engine/digger.js` (the grid step of `generateAttempts` `:2062-2077`, the end of the attempt loop and
  the final checks `:2186-2190`); `generator/js/engine/events.js` (one vocabulary entry next to `fullGrid.restart`
  `:839`); `generator/js/ui/locale.en.js`, `generator/js/ui/locale.vi.js` (two keys);
  `generator/tests/suites/full-grid.test.js`, `generator/tests/suites/digger.test.js` (new cases); `H/lib/census-child.cjs`
  (enable `--tail=luby`); `generator/design.md` §6.8 or the full-grid paragraph, `DEVELOPERGUIDE.md`,
  `DEVELOPERGUIDE.vn.md` (step 9).
- **Create:** `H/sav11.cjs`, `H/evidence/T17/`.
- **Do not change:** `generator/js/variants/**`, `core/`, `generator/tests/manual/**` (the manual `jigsaw` suite is
  neither run nor edited), the fixtures. Guard:
  `GUARD-HEAD generator/js/variants core generator/tests/manual generator/tests/fixtures player`
  → empty.

## Steps

1. `function luby(k)` (k from 1): `let m = 1; while ((1 << m) - 1 < k) m++; if ((1 << m) - 1 === k) return
   1 << (m - 1); return luby(k - (1 << (m - 1)) + 1);`. It gives 1, 1, 2, 1, 1, 2, 4, 1, 1, 2, 1, 1, 2, 4, 8 for
   k = 1 to 15 (a test pins these).
2. `generate(model, rng, budget, options)`: `const tail = options.tail;` must be undefined or `'luby'` (else
   `digger.invalidOption`, option `tail`). With `'luby'`: `threshold` must be a safe integer of at least 1,
   `maxRestarts` a safe integer of at least 0, `C` = `options.workCeiling` when given (a safe integer of at least 1)
   else `Math.max(2500000, 2 * maxRestarts * (threshold + 1))`, each checked (else `digger.invalidOption` with the
   option name and value). In the attempt loop, for `attempt >= maxRestarts`: `limit = threshold * luby(attempt -
   maxRestarts + 1)`; for every attempt, `remaining = C - stats.backtracks - 1`; when `remaining < 0`: emit
   `em.step('fullGrid', 'progress', 'fullGrid.limit', { backtracks: stats.backtracks })` and throw
   `fail('fullGrid.workLimit', { variantId: model.variantId })`; otherwise `maxBacktracks = Math.min(limit,
   remaining)` (`limit` = `threshold` before `maxRestarts`). Without `tail`, the loop is exactly today's.
3. The exhausted-without-solution branch (`result.found === 0 && !result.aborted`) keeps `fullGrid.unsatisfiable`
   in both modes; the restart event of a tail restart carries its actual `limit`.
4. Comment of `generate`: document `tail`, `workCeiling`, the schedule, the ceiling and the two outcomes.
5. `events.js`: after the `fullGrid.restart` entry, `entry('step', 'fullGrid', 'progress', 'fullGrid.limit',
   'summary', ['backtracks'])`.
6. Texts (exact): `locale.en.js` `'fullGrid.limit': 'Work limit reached after {backtracks} dead ends.'` and
   `'error.fullGrid.workLimit': 'The search for a complete grid of {variantId} reached its work limit. Try another
   seed.'`; `locale.vi.js` `'fullGrid.limit': 'Đã chạm giới hạn công việc sau {backtracks} ngõ cụt.'` and
   `'error.fullGrid.workLimit': 'Việc tìm lưới đầy đủ cho {variantId} đã chạm giới hạn công việc. Hãy thử seed
   khác.'` (next to the other `fullGrid.*` and `error.fullGrid.*` keys).
7. `digger.js`, grid step: `const v2 = options.generatorVersion === 2;` the forks tried are `'grid#' + attempt`
   and, under v2 only, `'grid#' + attempt + '.1'` and `'grid#' + attempt + '.2'`, in that order; each call passes
   `tail: v2 ? 'luby' : undefined` (with today's other options); an error whose `code` is `'fullGrid.workLimit'`
   moves to the next fork, any other error propagates; when the three forks end so, the step returns null. After
   the step: when the grid is null, `attempts++`, `skipped++` and `continue` with the next attempt. Before the
   `digger.noRatedPuzzle` check: `if (best === null && skipped === attempts && attempts > 0) throw
   fail('fullGrid.workLimit', { variantId: model.variantId });`.
8. `H/lib/census-child.cjs`: `--tail=luby` now passes `{ tail: 'luby' }` (T02c reserved it for this task).
9. Documents: `generator/design.md`, the full-grid paragraph (§6.8 or §8, where `restartThreshold` is described):
   "Under generator version 2 the digger calls the full-grid search with `tail: 'luby'`: after the 50 bounded
   restarts the next ones are bounded too (`threshold * luby(k)`), under a ceiling of `max(2,500,000, 2 *
   maxRestarts * (threshold + 1))` failed guesses for the call; reaching it is `fullGrid.workLimit` (unknown, not
   unsatisfiable); the digger then tries the forks `grid#a.1` and `grid#a.2` and skips the attempt when all three
   end so." `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream", after the B1 sentence of T16: "It
   also bounds the full-grid search after its 50 restarts (a Luby schedule under a total ceiling; the outcome
   `fullGrid.workLimit` means unknown, and the digger tries two more grids before it skips the attempt)."
   `DEVELOPERGUIDE.vn.md`, the same place: "Nó cũng giới hạn việc tìm lưới đầy đủ sau 50 lần khởi động lại (lịch
   Luby dưới một trần tổng; kết quả `fullGrid.workLimit` nghĩa là chưa biết, và bộ đào đề thử thêm hai lưới nữa
   trước khi bỏ qua lần thử)."
10. S-AV11: create `H/sav11.cjs` (`--generator-version=<n>` optional, `--out=<file>`): loads the tree engine with
    `H/lib/load.cjs`; runs `SG.fixtures.toolRecords.withRequestedLevel('jigsaw9', 'expert', function () { return
    SG.pipeline.run({ variantId: 'jigsaw9', difficulty: 'expert', seed: 1111, trace: 'off' }, null,
    SG.budget.create({ ms: 120000 })); })` (`generatorVersion` added to the configuration when given), timed with
    `performance.now()`; `digest` = SHA-256 (hex) of `givens.join(',') + '|' + solution.join(',')` (the digest
    of `generator/tests/artifacts/difficulty-v3/MS18e/profile-s-av11.cjs:92`); `archived` =
    `result.outcome.puzzleDigest` of `docs/difficulty-v3/evidence/MS18e/profile/s-av11/record-1.json`
    (`ce02aeaf5d2fdefa47df447f2b8f7057b5816607e9acf0140f8cb15c39550a2e`); writes `{ ms, digest, archived, equal,
    exact, attempts, score, error }` and prints `SAV11 MATCH <ms> ms` (exit 0) or `SAV11 DIFFER` / `SAV11 ERROR
    <code>` (exit 1).
## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/full-grid.test.js` | `luby gives the standard schedule` | k = 1 to 15 | `[1, 1, 2, 1, 1, 2, 4, 1, 1, 2, 1, 1, 2, 4, 8]` |
| same | `the tail leaves a grid found within its restarts unchanged` | classic9, jigsaw9, samurai models, seeds 1 to 5, with and without `tail: 'luby'` | equal grids and `stats` |
| same | `a small ceiling ends with workLimit, never more than C` | classic9, `restartThreshold: 1`, `maxRestarts: 1`, `workCeiling: 5`, `tail: 'luby'`, seeds 1 to 20 | each call returns a grid or throws `fullGrid.workLimit`; `stats.backtracks <= 5` always; at least one throws |
| same | `a completed search without a grid stays unsatisfiable` | a model whose fixed cells clash only after propagation of guesses (the suite's existing unsatisfiable case), with `tail: 'luby'` | throws `fullGrid.unsatisfiable` |
| same | `the tail with a trace gives the same grid` | the small-ceiling case with `emit` at verbosity full | same outcome; a `fullGrid.limit` event when it throws |
| same | `bounded-mode inputs are checked` | `tail: 'luby'` with `restartThreshold` 0, `maxRestarts` -1, `workCeiling` 1.5, `tail: 'x'` | each throws `digger.invalidOption` |
| `generator/tests/suites/digger.test.js` | `a grid that reaches its ceiling is retried twice, then the attempt is skipped` | `SG.fullGrid.generate` replaced by a stub that throws `fullGrid.workLimit` for the fork names it is told; version 2 | the forks asked are `grid#1`, `grid#1.1`, `grid#1.2`, then `grid#2`; the result comes from attempt 2; `attempts` counts both |
| same | `a request whose every attempt reaches the ceiling fails with workLimit` | the stub throwing for every fork, `maxAttempts` 2 | throws `fullGrid.workLimit` |
| same | `version 1 never passes the tail` | the stub recording options, version 1 | no call with `tail` |

## Documentation

Step 9 (design and both developer guides); the two texts of step 6.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G full-grid,digger,pipeline,model,i18n,events,help` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `CENSUS`: for each variant of row `CENSUS`, `Invoke-Dv3Node -Task 'IG5-T17-census-<variant>' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/census.cjs', '--variant=<variant>', '--a=tree', '--b=tree', '--tail-b=luby', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T17/census-<variant>.json')` | `Q:\git\sudoku` | `CENSUS EQUAL` each; 21,978 forks in sum | 540 s each |
| `SAV11`: `Invoke-Dv3Node -Task 'IG5-T17-sav11' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/sav11.cjs', '--generator-version=2', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T17/sav11.json')` | `Q:\git\sudoku` | `SAV11 MATCH`, within 120,000 ms | 540 s |
| `H520 T17` | generator | merge-check exit 0 (version 1 unchanged) | 26 x 540 s |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance (`sav11.cjs` is
  written by this task; the row `SAV11` admits its run).
- Stop and report if a census variant differs, if S-AV11 does not complete or gives another puzzle, if a test of
  version 1 changes, or if the archived MS18e puzzle cannot be found.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17-B01 | S-AV11 completes inside the guard and returns the archived puzzle | `SAV11` | `H/evidence/T17/sav11.json` |
| T17-B02 | Every MS18c grid and model is unchanged under the tail | `CENSUS` | `H/evidence/T17/census-*.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17-T01 | Ceiling never exceeded; unknown and unsatisfiable kept apart; retries and skip as specified | the tests | `H/evidence/T17/qt.txt` |
| T17-T02 | Trace on and off give the same grid; texts in both languages | the tests; `i18n` | `qt.txt` |
| T17-T03 | Version 1 unchanged | `H520`, quick sets | `h520/` |
| T17-T04 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T17/runs.txt` |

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
