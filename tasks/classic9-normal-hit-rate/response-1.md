# Response to review 1 (SA-Opus, pack author)

| Item | Value |
|---|---|
| Review | [review-1.md](review-1.md) (SA-Astra): not accepted; blocking findings B1 to B6 and four precision notes |
| Pack | `tasks/classic9-normal-hit-rate/`: `check-list.md`, T01, T02a, T02b, T03, T04, T05 (base `009920c3`, not committed) |
| Result | every finding checked against the code and the pack, all **applied**; **nothing rejected**; four additions beyond the review (section 4) and one disclosed deviation (section 6) |

`O` is `docs/classic9-normal-hit-rate/evidence/sa-opus/`, `E` is `docs/classic9-normal-hit-rate/evidence/sa-astra/`.
[V] means checked in the code or by a run.

## 1. Summary

- B1 to B6 are all correct [V] and applied. The review's replacement texts and code are used verbatim. The few
  wording adaptations are named in the tables below.
- The tools the review required exist and are self-tested:
  - runner version 2: 32 of 32;
  - `check-heavy-result.cjs`: 21 of 21, and three real records pass;
  - `check-qualification-cell.cjs`: 13 of 13, and the 135 retained T22b shards pass.

  T01 step 6 makes the developer run the three self-tests again on the committed tools.
- The new loops of T03 and T04 were run with fake commands: both print `LOOP SIMULATION PASS`.
- B6a and B6b were run through the lock: red 0 of 5, green 5 of 5, T02b focused 5 of 5, history and cache 188 of 188.
- The task list and its order are unchanged. Developer estimates rise from 11 h to 12.5 h. The manifest totals are
  unchanged: 22 families, 285 invocations, total bound 18,344 s, expected 6,653 s (about 1.85 h), largest bound
  436 s.
- The owner questions Q-c9n-1 and Q-c9n-2 and their Vietnamese text are unchanged. There is no new owner or supervisor
  question.

## 2. The findings

### B1: shared execution rules and the task entry

| Review item | Check | Applied |
|---|---|---|
| 1. 4.3 and 4.4 contradict each other | [V] the old first paragraph of 4.4 required `M` for every generating command, against the unlocked quick sets of 4.3 | check-list 4.4, first paragraph: the review's text, with one parenthesis naming the pack author's self-tests and result checkers as file-only checks; the development-check bullet: the review's text verbatim |
| 2. redirected commands before their folders exist | [V] | the task entry creates `evidence/<ID>/` before any redirect; the two checkers create the folder of their `--out` (`check-heavy-result.cjs:235`, `check-qualification-cell.cjs:162`) and T03 and T04 create `validation/` first; `node-runner.js --results` creates its parent folders |
| 3. `report.md` written before the empty-status check | [V] | check-list 4.3 "Task entry": the review's text and code verbatim; step 1 of each of the six tasks performs it with the literal ID; `entry.txt` is in every Create list, in 4.6 and in every final report |
| 4. the pack author's inputs are untracked | [V] | 4.3: the orchestrator commits the pack and every named tool, expected artefact and pre-check record (`O/pack-tools/`, `O/pack-precheck/`, `O/runs.txt`) before T01; no developer creates or repairs a tool (a missing one is a `QUESTION:`); the index and the T01 header make T01 depend on that pack-input commit; PA-14 |

### B2: the runner fails closed

The evidence column quotes `O/pack-precheck/runner-selftest.txt` (32 passed).

| Review item | Applied | Evidence |
|---|---|---|
| approval null, false or pending | the runner accepts only `status: 'approved'` with a nonempty `owner`, `messageId` and `approvedAt`; the 4.5 approval paragraph is the review's text verbatim | null, false, pending and a missing `messageId`: each refused, exit 1, no command started, no ledger written |
| two drivers | an exclusive lease `<ledger>.lease` (CreateNew, FileShare None, DeleteOnClose: released even when the driver is killed) | "a second driver of a leased ledger stops before it starts a command" |
| an interruption after a durable start | `state: 'started'` is written atomically (a temporary file, then a move) before the child starts; an unresolved entry blocks every further dispatch | "the interrupted driver left its started entry and no lease"; "the interrupted invocation is not run again"; "an unresolved start blocks every further dispatch of the ledger" |
| a missing receipt or elapsed time | the terminal state `done` only with exactly one receipt (a valid exit, finite nonnegative seconds); no receipt or two receipts: `unknown`, charged with the wall time, stop; no timing slot: `not-started`, 0 s, stop | "a missing receipt is unknown and stops"; "the unknown command is charged, not zero: seconds 0.429"; "two receipts are unknown and stop"; "no timing slot is not-started, 0 s, and stops" |
| the last non-pooled invocation over its bound | the seconds are charged first, then the overrun stops the family (exit 1), the last invocation included; the same for the aggregate bound; the pooled rule of qualification is kept | "the last invocation above its bound is an overrun that stops"; "the overrun is charged and recorded: seconds 3.57"; pool admission: 600 >= 590 admitted, 580 < 590 refused |
| an expected child exit 1 | the entry keeps the child's exit; the `FAMILY` line appends `; command exits: <code> x <n>` | "a permitted command exit 1 ends the family with exit 0"; "its entry is done with exit 1" |
| the runner guarantees | check-list 4.4: the review's paragraph verbatim, with the list of `STOP` reasons | also: "a file-only command past its deadline is failed and stops" |
| the bound rule | `build-manifest.cjs` `checked()` (lines 58 to 66, used at 96 and 215) throws `Unadmitted forecast for <what>: <v> seconds; split or reprice before approval` unless the value is finite, above 0 and below 540; nothing is clamped; it covers the computed bounds, the fixed file-only forecasts and the four 300-second sweeps; the 4.5 and PA-8 text is the review's rule; T01 step 4 reports `-not (boundSeconds -gt 0 -and boundSeconds -lt 540)` (the review's `-ge 540`, extended to zero and non-numbers); T01-T02 says "every bound strictly below 540 s" | the trial manifest was rebuilt (`O/pack-precheck/manifest-trial/`): 22 families, 285 invocations, 17,324 + 1,020 = 18,344 s, largest bound 436 s, the same as before |

### B3: T03

| Review item | Applied | Evidence |
|---|---|---|
| the execution contract | T03 steps 1 to 8 rewritten; see the list below this table | `O/pack-precheck/t03-loop-sim.txt`: a pass, a numerical failure, then a contract failure, which stops the loop; nothing starts after it; `not passed: 2` |
| `check-heavy-result.cjs` | built as specified, with exits 0, 10, 1 and 2; see the list below this table | `O/pack-precheck/heavy-selftest.txt`, 21 passed; `O/pack-precheck/heavy-real/`: three real base records pass |
| the persisted `not passed: N` | step 5 writes it into `outcomes.txt` and prints it | the `outcomes.txt` of the simulation |
| PA-13 | rewritten with the classes and the stops | — |

The new T03 steps:

1. The task entry.
2. A literal loop over `GD-T03` (22 invocations), `MANUAL-T03` (29) and `VARIANTS-T03` (5), one invocation at a time
   with `-From n -To n`, and the gate after every invocation:
   - gate exit 0: continue;
   - gate exit 10 (numerical failures only): continue;
   - gate exit 1 or 2, or a runner exit other than 0: `STOP` and a `QUESTION:`.

   `HEAVY LOOP COMPLETE` is printed only after all 56 invocations. `--bail` is never added.
3. Stop point SP-1.
4. `GP-T03`, only after `HEAVY LOOP COMPLETE`.
5. The outcomes.
6. The dispositions table.
7. `NORM` and the checks.
8. The report.

What `check-heavy-result.cjs` checks:

- **Paths.** It resolves the result path from the invocation's argv and the inventory from its label.
- **Integrity.**
  - The record is present and has `complete` and `sourceStable` true.
  - `registrationErrors` is `[]` and `bailed` is false.
  - The time factor is 2, the inventory's.
  - The selection is the inventory's.
  - The tests are exactly the `(suite, ordinal, fullName)` set of `evidence/T01/lists/<label>.json`: none missing,
    extra or duplicated.
  - The counts are consistent.

  This is logical identity, not the source hash.
- **Classes.**
  - `timing` only for:
    - the finite numerical `expected X to be <` (or `<=`) `Y` assertion of a `CV6:` or `(median time)` test;
    - the variants' `CV6 soft` error `<id> <level> seed <n>: <ms> ms`;
    - Killer's p95 error (section 4).
  - `availability` only for the numerical hit-rate (`>=`) and confusion (`<=`) assertions and the exact CV3 no-hit
    error.
  - `skipped` blocks.
  - Everything else is `contract`.
  - The S-AV14 assertion blocks: it contradicts the identity.

The self-test cases include every case the review named:

- the base record, 83 of 100 and 326 ms;
- a TypeError in a CV6 test;
- `complete: false` with no failed row;
- a missing record;
- a duplicate and an omitted ordinal;
- a skip;
- `sourceStable: false`.

It also covers another time factor, a registration error, the Killer and variants forms and the usage errors.

### B4: T04

| Review item | Applied | Evidence |
|---|---|---|
| a correctness gate per cell | `check-qualification-cell.cjs`, built as specified with exits 0, 1 and 2; see the list below this table | `O/pack-precheck/qual-selftest.txt`, 13 passed; see the list below this table |
| a per-cell loop | T04 step 3: the 135 `Q-T04` invocations one at a time with `-From n -To n`, the gate after each, a stop at the first nonzero exit, progress at 45, 90 and 135, then `QUALIFICATION LOOP COMPLETE` | `O/pack-precheck/t04-loop-sim.txt`: two valid cells pass, the invalid one stops the loop, the next cell never starts |
| after the merge | step 6 applies the same rules to the merged `qualification.json` and requires `totals.invalid` 0, expecting `merged record: 135 cells, totals.invalid 0, problems 0`; step 5 expects no `qualify: CORRECTNESS:` line (`qualify --merge` prints it but exits 0) | the code of steps 6 and 7 was run on a byte copy of the T22b record (section 4) |
| the key coverage and the persisted summary | step 7: the review's code verbatim | `cells 135; offered 85 -> 85; lost 0; gained 0` on that copy |
| the tool named in 4.7 and in the task's inputs | 4.7, the T04 Authority section, PA-15 | — |

What `check-qualification-cell.cjs` checks:

- It resolves the cell and its shard from the argv, and the shard holds exactly that cell.
- The header is unchanged: protocol, seedBase, acceptance, guardMs, `machine.jobs` 4, probe 0, earlyStop and rating
  version 3.
- It runs `qualificationRecords.checkCell` with the T22b attempts.
- Every returned puzzle is `valid` and `solved`, and every exact one has the requested level without the approximate
  warning.
- `budget.exceeded` and `fullGrid.workLimit` count as bounded misses; any other error code blocks.

The self-test blocks on each of these:

- the review's counterexample: request #13 of classic9 Normal changed to `valid: false` under the unchanged offered
  36/40;
- an unsolved puzzle;
- an exact request with the approximate warning;
- an unexpected error code;
- another job count;
- an inconsistent summary;
- another cell;
- a missing shard;
- the usage errors.

It also passes the 135 retained T22b shards.

### B5: T05

| Review item | Applied |
|---|---|
| Goal and T05-B01 | the review's text |
| "copied, never computed" | step 4 and the Authority section: "copied from the named evidence or deterministically derived by the formulas of step 5; never estimated or inferred from a missing field"; step 5 writes `derived.txt` and requires 4953, 3014 and `GD rows: 22` |
| the identity row | "the five `IDENTITY` lines: three in T02a and two in T02b, covering four distinct populations and a repeated post-activation batch" |
| the hash and golden rows | the unique child-output lines `regression hashes:` and `replay-goldens.js is up to date` |
| the quick row | the sum of `results.total` over the eight Generator records, and the Player `results.total`; every record complete and sourceStable, with `failed` 0 and `skipped` 0 |
| the manual row | the persisted `not passed: N` line of `outcomes.txt`, with every failure and its ruling |
| the qualification row | exactly one line starting `cells 135;` |
| the commit collection | step 2: the review's `git log --grep` command; each ID selected once by its exact `<ID>:` subject prefix; a missing or duplicate match throws; the result goes to `commits.txt` |
| the closure precondition | step 3: the review's code verbatim, writing `precondition.txt`; its field names were checked against `O/gd-normal-reference.json` (`complete`, `sourceStable`, `results.tests[].name`, `status`, and the test name of `difficulty.test.js:1270`); without a passing assertion nothing says closed and the CI comments stay |

T05 "Commands and gates" has three new rows: the commit selection, the precondition and the derived values. Its
final report names `entry.txt`, `commits.txt`, `precondition.txt` and `derived.txt`.

### B6: the unit-floor test gap and exact claims

| Review item | Applied | Evidence |
|---|---|---|
| B6a | T02a Edit B1 (S-AV14-T04) has the two assertions verbatim: no new `it`, the 4,953 count is unchanged; the Tests row says "no uniqueness-checked crossing swap breaks it" | `O/pack-precheck/r2-validate.txt` (through the lock): red 0 of 5 on the current code, green 5 of 5 with the rule |
| B6b | T02b Edit G3 uses the tuples `{ generator: 1, rating: 2 }` and `{ generator: 2, rating: 3 }`, with `version.generator` and `version.rating` in the new block only; the Tests row and PA-12 name the two tuples | the same file: T02b focused 5 of 5; history and cache 188 of 188 |
| B6c | T02a-T02 is the review's criterion; the traceability row and the final report make the same distinction; `identity.cjs` now refuses `--check` on an E reference before it loads the engine (exit 2) | `O/pack-precheck/identity-e-check-refusal.txt`; the two reused references carry their own checks: `O/pop-netswap-7100-7499.json` has 400 rows with `invariantFailures` (0 failures) and `E/net-swap-8000-8099.json` has 100 rows with `validation` |

## 3. The precision notes

| Note | Applied |
|---|---|
| PA-5 | the code proof is stated next to G11, G12 and the 40 hashes: `digger.js:1765` `const additions = model.inequalities.length === 0`, so the escape condition is false, `netCheck` never becomes true, `swapKeepsFloors` is never called and no new random draw is reached; it is limited to models with inequalities |
| Pricing | 4.5: the four 300-second sweeps and the Jigsaw Nightmare reference (54.3 s) are labelled R4 estimates; they are never lowered after a fast run, and an overrun follows 4.4 |
| Owner cost text | 4.5 and T01 step 8: "about 1.85 h of machine time for the manifest families, plus the explicitly separate quick sets and the orchestration and waits of the tasks" |
| No blanket retuning | nothing changed: the 62 hashes, the 11 and 2 wire fields, the seed-4 premise and the EN/VI examples stay; unexpected differences still stop for a ruling |

## 4. Beyond the review

1. **Killer's CV6 error is classed as timing.**
   - Killer's CV6 throws an `Error`, not an assertion, with the message
     `<level>: p95 <n> ms >= <limit> (x<f>)` (`generator/tests/manual/killer.test.js:1177-1178`).
   - The checker classes that exact finite form as `timing`: self-test "Killer CV6 over its budget", exit 10.
   - Any other Killer error is `contract`: "Killer CV6 with another error", exit 1.
   - Without this rule, a Killer budget overrun would have stopped T03 as a contract failure.
2. **New rows in check-list 4.7.** They name the two checkers, the self-tests, `heavy-real/` and the two loop
   simulations.
3. **T04 steps 6 and 7 tested on the real T22b record.**
   - The code ran on a byte copy of `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`
     (SHA-256 `7B5852F2B204510B9D7A4292A1348D0F9A22A97B577DF77C8999F774B8124BB2`), with its input paths pointed at
     `O/pack-precheck/t04-sim/`. The copy was deleted afterwards.
   - Step 6 printed `merged record: 135 cells, totals.invalid 0, problems 0` and `error budget.exceeded x 9`.
   - Step 7 printed 135 `same` lines and `cells 135; offered 85 -> 85; lost 0; gained 0`.
   - Both outputs are kept: `t04-sim/merged-check.txt` and `t04-sim/verdicts.txt`.
4. **Re-checks of the pack after the edits.**
   - The literal edits of T02a, T02b and T05 all apply to an overlay copy (`O/pack-precheck/apply-edits.cjs`; the
     overlay was deleted).
   - The six task files keep the template headings.
   - Every `step N` reference was checked against the step it names.
   - The three self-tests, run into a scratch folder, pass `FMT` together with their outputs, so the `NORM` list of
     T01 step 7 is enough.

## 5. Task list, estimates and manifest

| Task | Depends on | Developer h (before) | Machine |
|---|---|---|---|
| T01 | the Final plan and the pack-input commit | 1.25 (1) | 0 min in `M`; about 2 min of `--list-tests` and 2 min of self-tests |
| T02a | T01 and the owner's approval recorded in `M` | 2.5 | about 7 min in `M` (bound 1,571 s), plus the quick sets (about 10 min) |
| T02b | T02a | 3 | about 8 min in `M` (bound 2,546 s), plus the quick sets (about 13 min) |
| T03 | T02b | 2.5 (2) | about 17 min in `M` (bound 4,168 s), plus about 3 min of gates |
| T04 | T03 | 2 (1.5) | about 80 min in `M` (pool bound 9,819 s), plus about 4 min of gates |
| T05 | T04 | 1.25 (1) | 0 |

The developer total is 12.5 h (11 h before). The manifest is unchanged: 22 families, 285 invocations, locked bound
17,324 s, file-only bound 1,020 s, total 18,344 s, expected 6,653 s (about 1.85 h).

For the orchestrator:
- before T01, commit the pack-input: the pack, `O/pack-tools/`, `O/pack-precheck/` and `O/runs.txt`;
- after T01, record the approval in the format of 4.5.

## 6. Deviation (disclosed)

1. **What happened.**
   - I meant to show the E-reference refusal of `identity.cjs`, but picked `O/pop-netswap-7100-7499.json`, which is an O
     reference: `--check` is valid for it.
   - The command started generating the 400 Normal puzzles **without the lock**.
   - I stopped it after about 30 s, around 18:41 to 18:42 +07:00. It wrote no file and left no process.
2. **Effect on other runs.**
   - At 18:43 neither lock file existed (`%TEMP%\dv3-sudoku.lock`, `%TEMP%\dv3-timing.lock`).
   - No runs log shows a locked run after 18:18 (`O/runs.txt`, `E/runs.txt`, last written 14:05).
   - So I believe no timed run overlapped. It is still a breach of the lock rule.
3. **The intended check.** It was then made with the E reference `E/net-swap-8000-8099.json`
   (`O/pack-precheck/identity-e-check-refusal.txt`): refused in 0.08 s, before the engine loads.

## 7. Checks of this round

- `FMT` (`node O/pack-tools/check-format.cjs`): `format ok: 284 files`.
- `git status` shows changes only under `tasks/classic9-normal-hit-rate/` (untracked) and under `O`.
- `git diff --stat 009920c3 -- core generator player .github` is empty.
- `review-1.md` is unchanged: last written at 17:55, before this round.
- No commit.

## Second pass

SA-Astra's second pass (appended to `review-1.md`, 2026-11-29): B7, B8 and four precision corrections. All are
checked against the code and the pack and **applied as written**; **nothing is rejected**. Three additions go
beyond the text, each in the same direction (fail closed, no shell state): an inventory of no test is an integrity
problem; every PowerShell block of the pack, not only the two of T03, is self-contained; T04's blocks are simulated
in fresh processes as T03's are.

### B7: the result checkers and a JSON root that is not an object

| Item | Check | Applied | Evidence |
|---|---|---|---|
| the cause | [V] the earlier `check-heavy-result.cjs` checked only inside `if (record && list)` and `check-qualification-cell.cjs` only inside `if (shard)` | — | `O/pack-precheck/b7-red.txt`: the earlier checkers, rebuilt by reversing the correction, exit 0 on all 12 malformed roots (`pass (null tests)`, `ok (no summary)`); the current ones exit 1 |
| the correction | — | `readObject` and the read replacements verbatim, in both checkers | the same file |
| the self-tests | — | the four replacements (`undefined` for a missing file, `!== undefined` in both writers) and the 8 + 4 cases verbatim | `O/pack-precheck/heavy-selftest-pass2.txt`: 30 passed; `O/pack-precheck/qual-selftest-pass2.txt`: 17 passed, the 135 retained T22b shards included; outputs kept in `heavy-selftest-pass2/` and `qual-selftest-pass2/` |
| addition: an inventory of no test | [V] an inventory and a record of zero tests passed the earlier checker (exit 0, `pass (0 tests)`) | `the inventory lists no tests` is an integrity problem, and the inventory's tests are read only from an array; one more self-test case, so 30 and not 29 | `b7-red.txt`, case 27: before exit 0, now exit 1 |
| the references | — | T01 step 6 expects `HEAVY SELFTEST 30 passed, 0 failed` and `QUALIFICATION SELFTEST 17 passed, 0 failed`; check-list 4.7, PA-13 and PA-15; the Authority sections of T03 and T04 | the runner stays at 32; no invocation or allowance changes |
| the real records | — | — | `O/pack-precheck/heavy-real/checks-pass2.txt`: the three real base records still pass with the corrected checker |

The first-pass records `heavy-selftest.txt` (21) and `qual-selftest.txt` (13) are kept as they were.

### B8: shell state does not survive a tool call

| Item | Check | Applied | Evidence |
|---|---|---|---|
| the cause | [V] parsed with the PowerShell parser before the correction: `$ev` was read but not assigned in exactly two blocks, T03 steps 4 and 5, and in no other block | the two replacement texts and the three first lines of each block, verbatim | `O/pack-precheck/block-vars.txt` (after: 18 blocks, 0 problems) |
| the simulation | — | `O/pack-precheck/t03-loop-sim-pass2.ps1` reads the three blocks of T03 (steps 2, 4 and 5) from the task file and runs each with `pwsh -NoProfile -File`, started from `Q:\git`; the only changes are exact replacements for the simulation paths and the fake runner and gate arguments | see the list below this table |
| addition: every block | the location and the error setting are shell state too | a new bullet in check-list 4.3; 16 more blocks start with `$ErrorActionPreference = 'Stop'` and their location; inline commands with a relative path start with their own `cd`; see the lists below this table | `block-vars.txt`, `stop-semantics.txt`, `cwd-demo.txt` |
| addition: T04 | T04's loop and post-processing run in the same way | `O/pack-precheck/t04-loop-sim-pass2.ps1` reads T04 steps 3, 6 and 7 from the task file and runs each in a fresh process started from `Q:\git` | see the list below this table |

What `t03-loop-sim-pass2.txt` shows (`LOOP SIMULATION PASS`):
- **Complete loop.** `HEAVY LOOP COMPLETE` after 5 commands.
  - `gp.txt` has 13 lines: 7 cell lines, 5 summary lines and 1 miss line. They come from a prepared `perf.js` console
    file with one `MISS`.
  - `outcomes.txt` ends with the persisted `not passed: 1`.
- **Stopping loop.** `STOP` at `MANUAL-T03 1`; the next two commands never start; `outcomes.txt` ends with
  `not passed: 2`.
- **No other files.** Nothing was written outside the simulation folder, GP was not run and no puzzle was generated.

The 16 more blocks:

| File | Blocks |
|---|---|
| check-list | the task entry, `QS-G` and the runner command |
| T01 | steps 2 to 6 |
| T03 | step 2 |
| T04 | steps 2, 3, 6 and 7 |
| T05 | steps 2, 3 and 5 |

The inline commands with their own `cd`:

| File | Commands |
|---|---|
| T02a | steps 1 and 2 |
| T02b | step 5 (two) |
| T05 | step 7 (three) |
| check-list | `QS-P` |

What the two pre-checks show:
- `stop-semantics.txt`: with `'Stop'`, a missing file stops a block, but a native exit code or stderr does not.
- `cwd-demo.txt`, T01 step 4 started from `Q:\git`:
  - as it was: exit 0, with two errors and no result line;
  - as it is now: the real check of the trial manifest;
  - with its manifest missing: exit 1.

What `t04-loop-sim-pass2.txt` shows (`LOOP SIMULATION PASS`):
- **Complete loop.** 3 cells, then `QUALIFICATION LOOP COMPLETE`.
- **Stopping loop.** The loop stops at the invalid puzzle under its offered verdict; the fourth cell never starts.
- **Steps 6 and 7 on a byte copy of the T22b record.**
  - Step 6: `merged record: 135 cells, totals.invalid 0, problems 0`.
  - Step 7: 135 `same` lines and `cells 135; offered 85 -> 85; lost 0; gained 0`.
- **A copy with an invalid returned puzzle.** Step 6 reports `problems 1`, although `totals.invalid` is 0.
- **A copy without its last cell.** Step 7 throws `QUESTION: qualification key coverage differs` and writes no
  verdicts file.
- The three copies were deleted.

### The precision corrections

| Place | Now |
|---|---|
| check-list traceability, §4.1 the two workflow comments | `T05 step 6 (after the precondition of step 3)` |
| check-list traceability, §4.1 `closure.md` | `T05 steps 4 and 5 (after the precondition of step 3)` |
| check-list traceability, §6 T2 | `T02a steps 1 and 2 (red, then green)` |
| T04 step 5 | "the child-output line beginning `qualify: merged …`", with "(the runner's `===` line comes before it)" |

Every other step reference of the check-list was checked against the steps of the tasks: each is correct.

### The aborted identity run

I agree with SA-Astra:
- the run aborted in section 6 is neither a measurement nor identity evidence;
- that no lock file existed afterwards does not prove that nothing overlapped.

My sentence in section 6 is a belief, not a verified claim. Section 6 stays as it was written.

### What did not change

- **Tasks.** The task list and its order are unchanged.
- **Estimates.** The developer estimates stay at 12.5 h: no step is added, and the self-tests take a few seconds
  more.
- **Manifest.** 22 families, 285 invocations, total bound 18,344 s, expected 6,653 s; no new invocation.
- **Owner questions.** Q-c9n-1 and Q-c9n-2 and their Vietnamese text are unchanged.
- **Production files.** No production code, test or guide changed.
- **Runs.** No engine run, no lock and no commit in this pass.

### Checks of the second pass

- `FMT`: `format ok: 636 files`.
- `apply-edits.cjs` on T02a, T02b and T05: every literal edit applies (the overlay was deleted). The step numbers of
  the six tasks are unchanged.
- `git diff --stat 009920c3 -- core generator player .github` is empty.
- `git status` shows changes only under `tasks/classic9-normal-hit-rate/` and `O`.
- I did not edit `review-1.md`: it was last written at 19:03, by SA-Astra's second pass.
