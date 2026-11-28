# T15: Solver hooks `onStep`, `stopBefore`, status `'aborted'`

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "Solver hooks", §6.2 T-2, T-4, T-5 (Q-IG5-2 (a); TD-6) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T14c and the SAs' admission rulings recorded |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.5 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

The logical solver can tell a caller each step it applies and can be stopped before a technique runs. This is the
plumbing the bounded refusal of version 2 (B1, T16) needs; without the hooks every solve, hint and rating is
exactly as today, in both apps.

## Authority and fixed points

- Plan §4.6 "Solver hooks": `onStep(id)` after each applied step; `stopBefore(id)` before each technique's `find`;
  true ends the solve with the new status `'aborted'` (not solved); an aborted solve is never completed by DFS,
  also with `stopOnStuck: false`; a value that is not a function raises `solver.invalidOption`; core stays unaware
  of difficulty; the Player passes neither; without them every path is unchanged (E0).
- Must not change: the order of finds, the budget checks, the report of a solve without hooks, `SG.logicalSolver`'s
  exports.

## Scope

- **Change:** `core/js/engine/logical-solver.js` (`STATUS_NAMES` `:37`, a constant `ABORTED = 3`, the SolveOptions
  and SolveReport comments `:49-69`, `normalizeOptions` `:74-97`, `iterate` `:237-302`);
  `core/tests/suites/logical-solver.test.js` (new `describe`); `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` ("Adding a
  technique" / "Thêm một kỹ thuật"); `generator/design.md` §13.6.
- **Create:** `H/evidence/T15/`.
- **Allowlist** (`SCOPE`): `core/js/engine/logical-solver.js,core/tests/suites/logical-solver.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T15/`.
- **Frozen** (`GUARD-HEAD`; in particular the digger stays as it is): `generator/js core/js/engine/techniques.js core/js/engine/tech-chain.js player USERGUIDE.md USERGUIDE.vn.md core/tests/fixtures generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty. No existing test pins `STATUS_NAMES` (checked at `372112c8`).

## Steps

1. `const ABORTED = 3;` after `CONTRADICTION`; `STATUS_NAMES = ['stuck', 'solved', 'contradiction', 'aborted']`.
2. `normalizeOptions`: for `onStep` and `stopBefore`: undefined or null gives `null` in `opts`; a function is kept;
   anything else throws `fail('solver.invalidOption', { option: '<name>', reason: 'not a function' }, '<name> must
   be a function')`.
3. `iterate(model, state, ladder, ctx, run)`: read `const stopBefore = ctx.options.stopBefore;` and `const onStep =
   ctx.options.onStep;` once; in the technique loop, before `tech.find(...)`:
   `if (stopBefore !== null && stopBefore(tech.id) === true) return ABORTED;`; after a step is applied and recorded
   (after the `if (collect) { ... }` block): `if (onStep !== null) onStep(tech.id);`.
4. `solve`: unchanged except that `solved` stays `outcome === SOLVED` and `solution` stays DFS only for `STUCK`, so
   an aborted solve has `solved: false`, `status: 'aborted'` and `solution: null`.
5. Comments: SolveOptions gains `onStep` ("called with the technique id after each applied step") and `stopBefore`
   ("called with the technique id before its `find`; true ends the solve with status 'aborted', never completed by
   DFS"); SolveReport's status list gains `'aborted'`.
6. Tests of the Tests table, `describe('logical solver: the step hooks (T15)', ...)`, on the `classic-easy` puzzle of
   `SG.fixtures.classic.unique` with `SG.classicModel.build(9)`.
7. Documents: `DEVELOPERGUIDE.md`, end of "Adding a technique": "`SG.logicalSolver.solve(model, givens, options)`
   also takes two optional hooks: `onStep(id)`, called after each applied step, and `stopBefore(id)`, called before
   each technique's `find`; when `stopBefore` returns true the solve ends with the status `'aborted'` (not solved,
   never completed by the DFS solver, even with `stopOnStuck: false`). A value that is not a function raises
   `solver.invalidOption`. The Generator's digger uses them for its bounded refusals; the Player passes neither."
   `DEVELOPERGUIDE.vn.md`, end of "Thêm một kỹ thuật": "`SG.logicalSolver.solve(model, givens, options)` còn nhận hai
   hàm móc tùy chọn: `onStep(id)`, được gọi sau mỗi bước được áp dụng, và `stopBefore(id)`, được gọi trước `find` của
   mỗi kỹ thuật; khi `stopBefore` trả về true, lần giải kết thúc với trạng thái `'aborted'` (chưa giải xong, không
   bao giờ được bộ giải DFS hoàn tất, kể cả khi `stopOnStuck: false`). Một giá trị không phải hàm gây lỗi
   `solver.invalidOption`. Bộ đào đề của Trình sinh đề dùng chúng cho các lần từ chối có giới hạn; Trình chơi không
   truyền hàm nào." `generator/design.md` §13.6: the options line gains `onStep?: (id) => void, stopBefore?: (id) =>
   boolean` and the status list `'aborted'`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/logical-solver.test.js` | `onStep sees every applied step in order` | `classic-easy`, `collectSteps: true`, `onStep` pushing ids | the ids equal `report.steps.map(s => s.technique)` |
| same | `stopBefore that never stops changes nothing` | the same with `stopBefore: function () { return false; }` | `status`, `steps`, `techniqueCounts`, `score` equal those without hooks |
| same | `stopBefore ends the solve as aborted` | `stopBefore` true for the first call | `status` `'aborted'`, `solved` false, `solution` null, `steps` empty |
| same | `an aborted solve is never completed by DFS` | the same with `stopOnStuck: false` | `solution` null |
| same | `the hooks must be functions` | `onStep` and `stopBefore` each `1`, `'x'`, `{}` | throws `solver.invalidOption`; `null` and `undefined` accepted |

## Documentation

Step 7 (both developer guides, `generator/design.md`).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G logical-solver,techniques,solver,digger,difficulty-floor,help` | generator | `0 failed` | 15 min |
| `QT-P logical-solver,help` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T15` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T15` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if an existing assertion pins `STATUS_NAMES` or the option list, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T15-B01 | Nothing a user sees changes, in either app | `E0`, `H520`, both quick sets | `H/evidence/T15/e0.txt`, `qs-p.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T15-T01 | The hooks behave as plan §4.6 states; aborted never DFS-completed | the tests | `H/evidence/T15/qt.txt` |
| T15-T02 | Both developer guides and design document the hooks; `help` green | `QT-G help`, `QT-P help` | the diff |
| T15-T03 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T15/runs.txt` |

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
| Start, end, duration | 2026-11-28 09:33 to 10:22 +07:00, 49 min (developer's own: 09:34:55 to 10:02) |
| Waiting for rulings | about 2 min (pack author on the propagation gap) |
| Agent id, model | `e70739c5-b447-402f-8e07-7a5ccae578a0`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 42 calls; 3,742,549 input, 21,413 output, 3,620,211 cache-read |
| AI credits | 88.20 |
| Questions and rulings | none. Gap ruled by SA-Opus: a throwing hook propagates, which is the right contract (finder and budget errors do too); T16's hooks only throw where the rating would already fail; T16 unchanged |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 46 paths`; `VERIFY-T15-E0-T15-cmp` `E0 EQUAL 55 keys`; `VERIFY-T15-H520-T15-merge` all 520 unchanged; `VERIFY-G-T15` 8 shards 0 failed (2444, 59, 159, 108, 1808, 75, 160, 70), 477.7 s; `VERIFY-P-T15` 3014 passed, 109.9 s; FMT ok |
| Commit | the commit "improve-generating-v5 T15: Solver hooks onStep, stopBefore, status aborted" |
| Issues and named items | None. Allowance: E0-T15 555.3 s of 1,280; H520-T15 272.3 of 750 |
