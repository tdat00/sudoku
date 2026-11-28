# T17a: S7-tail: the bounded full-grid tail

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "S7-tail", §4.10, §6.2 T-10 (Q-IG5-2 (a); TD-1, IG-S-Q07) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T16 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 60 min (CENSUS and H520 inside the campaign manifest) |

## Goal

The full-grid search gains a bounded tail: after its 50 bounded restarts, the next restarts stay bounded on a Luby
schedule under a total work ceiling, and an exhausted ceiling is reported as an unknown outcome instead of searching
on without a bound (the S-AV11 request took 342.092 s; its five full-grid calls totalled 335.179 s). Nothing calls
it yet except the tests and the census, which proves that every grid found today is found unchanged; T17b makes the
digger use it under version 2.

## Authority and fixed points

- Plan §4.6 "S7-tail": option `tail: 'luby'`; restarts 0 to `maxRestarts - 1` unchanged; restart `maxRestarts + k -
  1` gets `maxBacktracks = threshold * luby(k)`; ceiling `C = max(2,500,000, 2 * maxRestarts * (threshold + 1))` on
  the call's total backtracks, each search at most `C - total - 1`; nothing left throws `fullGrid.workLimit`
  (distinct from `fullGrid.unsatisfiable`); tail restarts use the existing `fullGrid.restart` text; a ceiling stop
  emits the new step `fullGrid.limit`; bounded-mode inputs validated as finite safe integers; a test seam for a small
  ceiling. §4.10 texts (exact, step 6). §6.2 T-10.
- Pack-author rulings: the seam is `options.workCeiling`; an invalid bounded-mode input raises the existing
  `digger.invalidOption`; `luby` is exported as `SG.fullGrid.luby` for the schedule test; a restart event of the
  tail reports the search's actual, clipped `maxBacktracks` as its `limit`.
- Must not change: the default path (`tail` absent), the grids of every fork that completes within its restarts,
  `generator/js/variants/jigsaw.js`, the digger, version 1.

## Scope

- **Change:** `generator/js/engine/full-grid.js` (`generate` `:191-294`, its comment `:184-190`, a `luby` function,
  `SG.fullGrid` `:296`); `generator/js/engine/events.js` (one vocabulary entry after `fullGrid.restart` `:839`, the
  comment line `:803`); `generator/js/ui/locale.en.js`, `generator/js/ui/locale.vi.js` (two keys each);
  `generator/tests/suites/full-grid.test.js` (new cases); `H/lib/census-child.cjs` (enable `--tail=luby`);
  `generator/design.md` §6.2 (the paragraph beginning "For large / multi-grid boards", `:424`).
- **Create:** `H/evidence/T17a/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/full-grid.js,generator/js/engine/events.js,generator/js/ui/locale.en.js,generator/js/ui/locale.vi.js,generator/tests/suites/full-grid.test.js,generator/tests/artifacts/improve-generating-v5/lib/census-child.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T17a/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/variants generator/js/engine/digger.js core generator/tests/manual generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/census.cjs`
  → empty (the manual `jigsaw` suite is neither run nor edited).

## Steps

1. `function luby(k)`: unless `Number.isSafeInteger(k) && k >= 1`, throw `fail('digger.invalidOption', { option:
   'luby', value: String(k) })`; then, with numeric powers (no bit shift): `let size = 2; while (size - 1 < k) size
   *= 2; while (k !== size - 1) { size /= 2; if (k >= size) k -= size - 1; } return size / 2;`. It gives 1, 1, 2, 1,
   1, 2, 4, 1, 1, 2, 1, 1, 2, 4, 8 for k = 1 to 15 and `2 ** 31` for `2 ** 32 - 1`. `SG.fullGrid = { generate:
   generate, luby: luby };`.
2. `generate(model, rng, budget, options)`: `const tail = options.tail;` must be undefined or `'luby'` (else
   `fail('digger.invalidOption', { option: 'tail', value: String(tail) })`). With `'luby'`: `threshold` must be a
   safe integer of at least 1, `maxRestarts` a safe integer of at least 0, `C` = `options.workCeiling` when given (a
   safe integer of at least 1) else `Math.max(2500000, 2 * maxRestarts * (threshold + 1))`, each checked (else
   `digger.invalidOption` with the option name and `String(value)`). In the attempt loop, with the tail: `limit =
   attempt < maxRestarts ? threshold : threshold * luby(attempt - maxRestarts + 1)`; `remaining = C -
   stats.backtracks - 1`; when `remaining < 0`: `em.step('fullGrid', 'progress', 'fullGrid.limit', { backtracks:
   stats.backtracks })` and throw `fail('fullGrid.workLimit', { variantId: model.variantId })`; otherwise
   `searchOptions.maxBacktracks = Math.min(limit, remaining)`, and the restart events of this attempt carry
   `limit: searchOptions.maxBacktracks`. Without `tail`, the loop is exactly today's (`unlimited` after
   `maxRestarts`, `limit: threshold` in its events).
3. The exhausted-without-solution branch (`result.found === 0 && !result.aborted`) keeps `fullGrid.unsatisfiable`
   in both modes.
4. Comment of `generate`: document `tail` (`'luby'`: the bounded tail), `workCeiling` (the test seam), the
   schedule, the ceiling and the two outcomes (`fullGrid.workLimit`: unknown; `fullGrid.unsatisfiable`: no grid).
5. `events.js`: after the `fullGrid.restart` entry, `entry('step', 'fullGrid', 'progress', 'fullGrid.limit',
   'summary', ['backtracks']),`; the comment line `:803` becomes "3 fullGrid: start, clear, fixed, seed, place,
   conflict, backtrack, restart, limit, end."
6. Texts (exact; a text longer than the line is split with `' +` as the neighbouring keys are, lines at most 110
   characters): `locale.en.js`, after `fullGrid.restart_other`: `'fullGrid.limit': 'Work limit reached after
   {backtracks} dead ends.'`; after `error.fullGrid.unsatisfiable`: `'error.fullGrid.workLimit': 'The search for a
   complete grid of {variantId} reached its work limit. Try another seed.'`. `locale.vi.js`, the same places:
   `'fullGrid.limit': 'Đã chạm giới hạn công việc sau {backtracks} ngõ cụt.'` and `'error.fullGrid.workLimit':
   'Việc tìm lưới đầy đủ cho {variantId} đã chạm giới hạn công việc. Hãy thử seed khác.'`.
7. `H/lib/census-child.cjs`: `--tail=luby` now passes `tail: 'luby'` in the options of `SG.fullGrid.generate` (T02c
   reserved it for this task); without it nothing changes. `H/selftest.cjs`, `caseTimingArguments` (part c, `:1045-1050`
   at `dd2ce3aa`): the spawned child gets `'--tail=bogus'` instead of `'--tail=luby'`, the assertion becomes
   `assert(refused.status === 1 && /--tail must be luby/.test(refused.stderr), 'an unknown tail is refused');`, so
   that the case still refuses before any census (ruling on T17a: with the option enabled, `--tail=luby` would run a
   real jigsaw9 census). Run `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=c` once after
   the edit, as a development check (file-only, about 0.2 s): `selftest c ok`.
8. `generator/design.md` §6.2, at the end of the paragraph beginning "For large / multi-grid boards" (`:424`): "With
   `tail: 'luby'` (generator version 2, improve-generating-v5) the restarts after the first `maxRestarts` stay
   bounded too, `threshold * luby(k)` for the k-th, under a ceiling of `max(2,500,000, 2 * maxRestarts * (threshold
   + 1))` failed guesses for the call; reaching it throws `fullGrid.workLimit` (unknown, not unsatisfiable) after
   the step `fullGrid.limit`."
9. Gates in the order of the table. `CENSUS`: the 13 invocations of the family `CENSUS-T17a`, one per MS18c variant
   except `classic4` and `classic6`: `Invoke-Dv3Node -Task 'IG5-T17a-census-<variant>' -NodeArgs
   @('generator/tests/artifacts/improve-generating-v5/census.cjs', '--variant=<variant>', '--a=372112c8', '--b=tree',
   '--tail-b=luby', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T17a/census-<variant>.json')`;
   the sums over the 13 files must be 21,978 fork pairs and 3,969 model pairs, every one equal.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/full-grid.test.js` | `luby gives the standard schedule` | `SG.fullGrid.luby(k)`, k = 1 to 15, and `2 ** 32 - 1` | `[1, 1, 2, 1, 1, 2, 4, 1, 1, 2, 1, 1, 2, 4, 8]`; `2 ** 31` |
| same | `luby refuses what is not a positive safe integer` | 0, 1.5, `2 ** 53` | each throws `digger.invalidOption` |
| same | `the tail leaves a grid found within its restarts unchanged` | classic9, jigsaw9 and samurai models, seeds 1 to 5, the suite's `generate` helper with and without `tail: 'luby'` | equal grids and `stats` |
| same | `a small ceiling ends with workLimit, never more than C` | `SG.fixtures.models.boxGrid('tail16', 4, 4)` (the sixteen-digit test board of the suite, `:403`), `fastSeed: false`, `restartThreshold: 1`, `maxRestarts: 1`, `workCeiling: 5`, `tail: 'luby'`, seeds 1 to 20, a fresh `stats` per call | each call returns a grid that `SG.model.isSolution` accepts or throws `fullGrid.workLimit`; `stats.backtracks <= 5` after every call |
| same | `the ceiling is exact for a search that never finds a grid` | `SG.classicModel.build(4)`; `SG.dfs.searchFrom` replaced (put back in `finally`) by a function that records `options.maxBacktracks` and returns `{ found: 0, solution: null, backtracks: options.maxBacktracks + 1, aborted: true }`; `generate(model, 1, null, { fastSeed: false, restartThreshold: 1, maxRestarts: 1, workCeiling: 5, tail: 'luby', stats: stats })` | throws `fullGrid.workLimit`; the recorded limits are `[1, 1, 0]`; `stats.backtracks` is 5 |
| same | `a completed search without a grid stays unsatisfiable` | the suite's `k4-two-digits` model (two digits, no fixed cells, `:374-379`) with `tail: 'luby'` | throws `fullGrid.unsatisfiable` |
| same | `the tail with a trace gives the same outcome` | the small-ceiling case with `emit: SG.events.createEmitter('full', function (e) { out.push(e); })` (as the suite's test at `:435-446`) | the same grid or error per seed as without `emit`; a `fullGrid.limit` event before each `fullGrid.workLimit`; every `fullGrid.restart` event's `i18nArgs.limit` is at most 4 (`C - 1`) |
| same | `bounded-mode inputs are checked` | `tail: 'luby'` with `restartThreshold` 0, `maxRestarts` -1, `workCeiling` 1.5; `tail: 'x'` | each throws `digger.invalidOption` |

## Documentation

Step 8 (`generator/design.md`); the two texts of step 6. No guide change (no caller yet; T17b updates the guides).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G full-grid,events,i18n,help,ui-contract` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `CENSUS-T17a` (step 9) | `Q:\git\sudoku` | `CENSUS EQUAL` each; 21,978 forks and 3,969 models in sum | 540 s each |
| `H520 T17a` | generator | merge-check exit 0 (version 1 unchanged) | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a census variant differs or the sums differ from 21,978 and 3,969, if a test of the default
  path changes, or if `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17a-B01 | Every MS18c grid and model is unchanged under the tail | `CENSUS` | `H/evidence/T17a/census-*.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T17a-T01 | Ceiling never exceeded; unknown and unsatisfiable kept apart; the schedule holds for every safe integer | the tests | `H/evidence/T17a/qt.txt` |
| T17a-T02 | Trace on and off give the same outcome; texts in both languages | the tests; `i18n` | `qt.txt` |
| T17a-T03 | Version 1 unchanged; every locked command inside the approved manifest | `H520`, `runs.txt` | `h520/`, `H/evidence/T17a/runs.txt` |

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
| Start, end, duration | 2026-11-28 11:06 +07:00 → 11:47 +07:00, 41 min (developer reported 11:05–11:36) |
| Waiting for rulings | about 28 min (Q1, Q2 sent to SA-Opus 11:12, ruling relayed about 11:40) |
| Agent id, model | `02797bb3-b2ff-4f25-ba22-04b7254585b3`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 76 calls; 9,197,034 input, 44,382 output, 8,882,230 cache-read |
| AI credits | 211.90 |
| Questions and rulings | Q1 (FMT on pre-existing over-length locale lines): (c), implemented in the tool — the length limit applies only to lines the feature added or changed (against 372112c8) and to new files; check-list 4.2 amended. Q2 (stale selftest case c): (b) — selftest.cjs added to the allowlist, step 7 uses --tail=bogus and /--tail must be luby/. Deviation (fullGrid.limit emitted whatever stepEvents is; extra mocked test) accepted. Pack amendment 0c722cce |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 54 paths`; `VERIFY-T17a-H520-T17a-merge` all 520 unchanged; `selftest.cjs --part=c` `selftest c ok`; `VERIFY-G-T17a` 8 shards 0 failed (2444, 59, 159, 108, 1826, 75, 160, 70), 479.4 s; `VERIFY-P-T17a` 3014 passed, 109.7 s; FMT `format ok: 1053 files` |
| Commit | the commit "improve-generating-v5 T17a: S7-tail: the bounded full-grid tail" |
| Issues and named items | None new. Developer gaps: every census variant shows tailForks 0 (no MS18c fork reaches restart 50; grid identity proven by absence, past-50 behaviour by unit tests); the census-child.cjs "reserved for T17a" refusal is now unreachable; T17b decides who shows fullGrid.limit in the pipeline. Unnamed additions accepted: MIN_WORK_CEILING constant and checkSafeInteger helper (they carry the task formula). Allowance: CENSUS-T17a 64.9 s of 580; H520-T17a 274.3 of 750 |
