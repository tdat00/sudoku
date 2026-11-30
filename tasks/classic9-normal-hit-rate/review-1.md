# Task-pack review 1 — SA-Astra

- **Date:** 2026-11-29. **Base checked:** `009920c32770909d40086fde1a0dd1fa5dff288a`.
- **Verdict:** **not accepted yet**: blocking findings B1-B6 below. They concern execution/evidence controls,
  not the measured swap algorithm. No owner or supervisor question is necessary to make these corrections.
- **Labels:** **[V]** checked in source, retained evidence, or the limited run below; **[A]** proposed correction
  or cost interpretation. `O` means `docs\classic9-normal-hit-rate\evidence\sa-opus`.
- **Write boundary:** this review is the only file I wrote. Production, tests, fixtures, guides, other task files
  and both SA evidence trees were read-only.

## 1. Checks completed and points accepted

### Source and working tree

**[V]** `git status --porcelain --untracked-files=all` showed 209 changed/untracked paths before this review:
all were inside this task-pack directory or the SA evidence directories. There was no stray production,
Generator or Player result file outside them. `git diff --stat 009920c3 -- core generator\js player` was empty.
The author's disclosed misplaced output is not still present as an out-of-scope tracked/untracked change.

**[V]** Applied all **40 literal edits** of T02a, T02b and T05 to strings in memory, in task order:
all anchors had their declared occurrence counts; all resulting JavaScript parsed; the final digger had no staged
`netSwaps` variable and the pipeline had version 3. No file was written by that check.

**[V]** Rechecked the actual signatures/scopes used by the new tests:
`withRater`, `withAllowance`, `SHALLOW`, `SEED = 11` and `liveCaps` are in the enclosing MS05b1 describe
(`generator\tests\suites\pipeline.test.js:1803-1920`).
`digLevelSteps` carries `options.generatorVersion` into the search context
(`generator\js\engine\digger.js:1502-1540`).

### Staging, tests, pins and documents

- **[V] PA-1 is coherent:** the staged gate leaves supported/default generation on version 2; only direct calls
  explicitly asking for 3 exercise it. T02b removes the gate and activates version 3 together with the artefact
  refresh. Thus the user-visible activation and stale-smoke repair still land in one green commit. Splitting the
  preparatory work to respect the approximately three-hour task size does not need a new owner decision.
- **[V] Focused tests independently exercised:** virtual edits only, three separate Node processes:
  - B1 tests alone: `5 total, 0 passed, 5 failed`, exactly S-AV14-T01 through T05.
  - T02a staged edits: `5 total, 5 passed, 0 failed`.
  - T02a plus T02b edits: `5 total, 5 passed, 0 failed`, including the pipeline arm.
  The helper invocation `S-AV14-astra-pack-focused-virtual` completed in **4.586 s**, exit 0.
  This verifies the supplied pins; B6 still identifies a missing negative assertion.
- **[V] The seed-3 ->seed-4 target pin is justified:** the existing test explicitly assumes the result came from
  the last ordinary sample (`digger-target.test.js:1595-1609`). The new source changes seed 3 to a local-search
  winner; keeping its old premise would be wrong. H1/H2 preserve the target assertions instead of weakening them.
- **[V] PA-12 preserves test counts:** the pipeline, cache and history additions are arms of existing `it` cases.
  The cache rejects both prior generator versions. The history test should use the actual version-2/rating-3
  tuple as requested in B6.
- **[V] EN/VI edits are paired:** current version 3, retained B1/tail behaviour “since version 2”, recipe/seed drift,
  saved-puzzle preservation and the changed Easy replay example agree. The new design paragraph preserves the
  every-unit rule and does not change level definitions.
- **[A] N12 can remain deferred:** Killer Hell 2 has clue floor 0 and unit minimum 0, so this floor-crossing
  predicate does not change that cell's search. That is not a fresh verification that the old documentation
  example is accurate; retain the explicit “not re-measured” disclosure.

### Manifest and traceability

**[V]** Reading the builder as a module, without invoking its writer, reproduces:

| Quantity | Recomputed |
|---|---:|
| Families / invocations | 22 /285 |
| Locked / file-only bound sums | 17,324 /1,020 s |
| Total | 18,344 s |
| Expected manifest work | 6,653 s, approximately 1.85 h |
| Largest current invocation forecast | 436 s, mega16/hell1 qualification |
| Heavy selector inventories | 56 files, 317 tests |
| Selected tests by suite | difficulty 146; extra-regions 36; jigsaw 28; killer 4; variants 67; wordoku 36 |

**[V]** The traceability matrix has an assignment for every plan section, both owner decisions, D1-D10,
B1-B5, T1-T10, P0-P4 and N1-N10. The following operational gaps prevent that matrix from being acceptance evidence:

| Plan obligation | Pack route | Review |
|---|---|---|
| D1-D4, B2, T1-T4 | T02a/T02b | algorithm and literal tests valid; B6 corrects proof scope/assertions |
| D5/D7, T5-T7/T10 | T02b | coherent activation/refresh; B1/B2 affect executable gates |
| B1/B4/T8/T9 | T03 | B3: malformed/incomplete outcomes and crashes can pass the current diagnosis gate |
| B3/full 135-cell verdict | T04 | B4: unchanged verdicts can conceal invalid returned puzzles |
| D9/documents/P4 | T02b/T05 | guide edits valid; B5 fixes impossible closure inputs/claims |
| D10/B5/GP | T03 | correct seven cells/50 requests; numerical failure must remain failed |
| Future approvals/limits | T01/shared runner | B1/B2 must be resolved before approval/dispatch |

**[A] Pricing qualification:** the four 300-second sweep forecasts and the 54.3-second Jigsaw Nightmare reference
are explicitly estimates, not measured durations of those selected commands. The sweeps also execute grid checks,
independent uniqueness/soundness checks and determinism, not only the requests used in the mean-time formula
(`generator\tests\manual\variants.test.js:40-45,69-73,264-328`). I do not claim those estimates are proven bounds.
Keep their estimate labels and enforce the overrun disposition in B2. The 1.85-hour figure excludes the quick sets;
state that when presenting the total to the owner.

## B1 — Make the shared execution rules consistent and bootstrap tasks before redirection

**[V] Problems**

1. Check-list 4.3 makes quick sets unlocked gates outside `M`, but 4.4 says every generating command requires `M`
   and calls quick suites/file-only checks “development checks, never gate evidence”.
   T01's declared gates themselves include those file-only checks.
2. The first redirected commands target new evidence directories before any step creates them.
3. T02b/T03/T04/T05 say to write the entry commit to `report.md` and then require an empty status. Writing the
   report makes that status non-empty.
4. The pack-author tools/pre-check files are currently untracked inputs, not files present at `009920c3`.
   They must be committed/frozen before T01's clean-entry and Frozen guards can pass.

### Exact replacement: check-list 4.4, first paragraph and its development-check bullet

Replace the first paragraph with:

> Except for the quick-suite commands explicitly listed in 4.3, a command that generates puzzles, rates positions,
> performs a timing measurement or records an artefact runs only through an owner-approved family of `M`.
> Ordinary quick suites, including their fixture/generation work, follow 4.3: they are unlocked and outside `M`.
> Syntax, inventory, format, scope and other pure file-only checks explicitly named by a task may also run directly.
> A named command is gate evidence when the task names it as a gate; an additional exploratory check is not.

Replace the bullet ending “They are development checks, never gate evidence” with:

> Commands not covered by the preceding exceptions must not be hidden inside a quick/file-only label. No extra
> generation, rating, timing, recording, heavy or deep run is authorized by a development check. New real-work
> invocations require a priced manifest amendment before launch.

### Exact addition: check-list 4.3, “Task entry”

Add this text and code before the command table:

> Before T01 is dispatched, the orchestrator commits the accepted pack and all referenced pack-author tools,
> expected artefacts and pre-check evidence. `009920c3` remains the production base; the pack-input commit is
> recorded separately. No developer creates or repairs a missing pack-author tool.
>
> At fresh task entry, run the following once with `ID` equal to the task's literal ID. Check cleanliness **before**
> creating evidence, then retain `entry.txt`; do not repeat the empty-status check after writing task evidence.
> An existing `entry.txt` requires explicit resume instructions rather than overwriting evidence.

```powershell
Set-Location Q:\git\sudoku
$ID = '<literal current task ID: T01, T02a, T02b, T03, T04 or T05>'
$dirty = @(git --no-pager status --porcelain --untracked-files=all)
if ($LASTEXITCODE -ne 0 -or $dirty.Count -ne 0) { throw 'QUESTION: task entry is not clean' }
$entry = git rev-parse --verify HEAD
if ($LASTEXITCODE -ne 0) { throw 'QUESTION: cannot read entry commit' }
$ev = "docs\classic9-normal-hit-rate\evidence\$ID"
if (Test-Path "$ev\entry.txt") { throw 'QUESTION: entry evidence already exists; resume needs a ruling' }
New-Item -ItemType Directory -Force $ev | Out-Null
$entry | Set-Content -Encoding utf8NoBOM "$ev\entry.txt"
```

In the first step of **each** task, replace the clean-status/entry-report instruction with:

> Perform “Task entry” from check-list 4.3 with this task's ID. Use the retained `entry.txt` value in the final
> report. Continue with this task's remaining preflight checks; task-owned untracked evidence is now expected.

Add `entry.txt` to the evidence-file descriptions (the existing directory allowlists already permit it).
Do not delete the unrelated source-diff/version checks in those steps.

## B2 — The family runner must fail closed on approval, interrupted starts and cost overruns

**[V] Problems in `O\pack-tools\run-family.ps1`**

- Only `approval == null` is refused; `false` or a pending object is accepted.
- A run is journaled only after it finishes. If the driver is interrupted after launching Node but before
  `Save-Book`, a later invocation can run it again. Concurrent driver calls can also read the same old ledger.
- Missing exit/elapsed output is not positively validated before completing the entry.
- There is no post-run allowance/forecast check. In particular the last non-pooled invocation can exceed its
  allowance and still return success because no later admission tests the remainder.
- The builder clamps forecasts to 540, and T01 checks `-gt 540`; the plan requires **below** 540.
  All current forecasts are <=436, so removing that clamp need not change the current totals.

The pack author must fix/test these read-only tools **before dispatch**, not leave the developer to repair them.

### Exact replacement: check-list 4.5 approval paragraph

> The owner approves the manifest after T01. The orchestrator records
> `approval: { status: 'approved', owner: 'tdat00', messageId: '<actual manifest-approval message>',
> approvedAt: '<ISO timestamp>' }` and commits it. Coverage approval Q-c9n-2 is not manifest approval.
> The runner accepts only this explicit approved status with nonempty provenance; null, false, missing or pending
> approval is refused before any process starts. The developer never edits this field.

### Exact addition: check-list 4.4, runner guarantees

> The runner holds an exclusive driver lease for the shared allowance ledger. Before launching any child it
> atomically persists the invocation's family/index/label with `state: 'started'`, its admission and start time.
> It replaces that entry with the terminal result only after obtaining a valid exit and finite nonnegative elapsed
> time. An unresolved `started` entry blocks further dispatch: it is unknown work, never zero or an unused slot.
> Every terminal entry, including failures, blocks an automatic retry. An interruption is reconciled by the
> orchestrator/pack author, and any additional run requires the owner's priced amendment.
>
> Every actual second is charged before deciding whether to continue. For a non-pooled family, an invocation above
> its `boundSeconds`, or cumulative use above `aggregateBoundSeconds`, is a recorded overrun and stops the family
> for a ruling, including when it was the last invocation. Qualification retains its explicit pooled rule:
> individual forecasts may be exceeded only while the reserved 540-second slot and remaining file-only allowance
> keep the pool admission valid. No missing timing/exit line is a successful completion.

Require file-only/fake-child self-tests before freezing the runner:

| Input/fault | Required observation |
|---|---|
| approval null, false or pending | no child launched |
| two drivers for the same ledger | at most one launches work |
| driver interrupted after durable start | next driver refuses the unresolved invocation |
| child completes but receipt/elapsed is absent | failed/unknown entry, no success or free retry |
| last non-pooled invocation exceeds its forecast/allowance | charged and stopped, not exit 0 |
| expected child exit 1 listed by the manifest | terminal receipt retained; family status distinguished from child status |

### Exact bound-rule correction

In `build-manifest.cjs`, replace:

```js
return Math.min(CEILING, Math.ceil(1.5 * seconds + 30));
```

with:

```js
const value = Math.ceil(1.5 * seconds + 30);
if (!(Number.isFinite(value) && value > 0 && value < CEILING)) {
  throw new Error('Unadmitted forecast: ' + value + ' seconds; split or reprice before approval');
}
return value;
```

Replace the `min(540, …)` rule text in the builder/check-list with:

> `ceil(1.5 x referenceSeconds + 30)`, refused when >=540; no clamping. The four explicit 300-second sweep
> forecasts and fixed file-only forecasts are also validated as finite, positive and <540.

In T01 step 4 change `-gt 540` to `-ge 540`, and T01-T02 from “no bound above 540 s” to “every bound strictly below
540 s”. Rebuild the trial manifest and synchronize any changed exact totals before resubmitting the pack.

## B3 — T03 currently continues after contract failures and can miss incomplete results

**[V]** T03 step 3 says “Otherwise go on, whatever the other outcomes.” Each family permits child exit 1, so a
correctness failure, registration failure or incomplete result can be followed by dozens of further runs.
The outcome script merely prints `complete`/`sourceStable`; it never enforces them, inventory coverage or file
presence. A zero-test/incomplete result with no failed test rows can produce `not passed: 0`.
Additionally, a `TypeError` or generation exception in a test named `CV6...` is currently classified as timing.
That is not a numerical timing result.

### Exact replacement: T03 steps 2-8 execution/disposition contract and PA-13

> Run the invocations of `GD-T03`, then `MANUAL-T03`, then `VARIANTS-T03`, one at a time using the existing
> `-From n -To n` selector. Validate each result before launching the next invocation. Keep all existing requests,
> selectors and counts: 22 +29 +5 invocations and 317 selected tests; do not use `--bail`.
>
> For each invocation, require its expected `--results` file, `complete === true`, `sourceStable === true`,
> no registration errors, and exactly the `(suite, ordinal, fullName)` set in
> `evidence/T01/lists/<invocation label>.json`, with no missing, extra or duplicate test. Compare logical inventory
> identity, not T01's old source hash. Require the recorded local time factor to match the declared gate.
> A missing/invalid/incomplete/changed-source/coverage-mismatched record is an integrity failure and stops the task.
>
> Classify only complete outcomes. A skip or unrecognized exception is blocking. `timing` requires a known timing
> assertion and its numerical failure, not merely a CV6 title:
> - `AssertionError` with finite numerical `expected X to be < Y` or `<= Y`, in the named CV6/median tests; or
> - the variants CV6 sanity `Error` matching `<variant> <level> seed <integer>: <finite number> ms`.
> A hit-rate/confusion assertion is `availability` only for its finite numerical assertion failure. CV3 no-hit
> availability requires the exact `Error` form `<variant> <level>: none of <integer> puzzles hit it`.
> All other errors are `contract`, irrespective of the test name.
>
> Stop immediately after an invocation with a contract, integrity or skipped-case result, and send `QUESTION:`;
> do not run the remaining families. The Normal hit-rate failure also stops immediately because it contradicts
> the prior identity. Other validated numerical failures may be collected across the remaining approved
> invocations, but remain failed and all require the final pack-author/owner dispositions before acceptance.
> Run `GP-T03` only after no blocking heavy result remains; retain its seven cells and every MISS as specified.

**[A] Required concrete tooling before re-review:** implement this as the pack-author's read-only
`O/pack-tools/check-heavy-result.cjs`, with:

```text
node O/pack-tools/check-heavy-result.cjs --manifest=<M> --family=<id> --index=<1-based n>
  --out=docs/classic9-normal-hit-rate/evidence/T03/validation/<label>.json
```

It resolves the result path from the invocation's argv and the inventory from its label; output contains
coverage/integrity problems and each failed test's class/full name/message. Exit **0** = complete all-pass,
**10** = complete numerical failures only, **1** = blocking result, **2** = usage error. T03 must give the literal
loop that handles all four statuses, not leave the developer to invent it. This is a pure file gate outside `M`
under corrected B1; it adds no generation invocation.

Retain `outcomes.txt`, and append its computed `not passed: N` line to that file as well as printing it.
Test the checker on: the retained 83/100 +326 ms baseline; a TypeError in a CV6 case; `complete:false` with zero
failed rows; a missing result; a duplicate/omitted ordinal; a skipped test; and `sourceStable:false`.

## B4 — A protocol-valid unchanged qualification verdict can still contain an invalid puzzle

**[V]** `qualification-records.js:192-230` validates the outcome shape and recomputes `hit`; it does not forbid
`valid:false`. Its summary counts invalid rows (`:152,609`). T04 compares only verdicts.

**[V] Pure-data counterexample:** copied the retained classic9 Normal cell in memory, changed one existing miss to
`valid:false`, recomputed its summary using the unchanged helper: `checkCell(...)` returned no problems,
the verdict remained **offered, 36/40**, and `invalid` became **1**. T04's current script would print `same` and
never ask a question. No puzzle was generated for this demonstration.

### Exact addition: T04, before the verdict comparison

> Before accepting any cell and again after the merge, independently enforce the qualification correctness gate.
> For each returned-puzzle row (no `error` field), require `valid === true` and `solved === true`; require every
> exact row to have the requested achieved level and no approximate warning. Any invalid/unsolved/inconsistent
> completed result is a contract failure, even in a hidden cell or an unchanged `offered` verdict.
> Record every error code separately. `budget.exceeded` and `fullGrid.workLimit` remain explicit bounded
> non-success outcomes counted as misses by the unchanged protocol; any other error requires an immediate
> pack-author ruling. Cancellation or an incomplete process is not a completed numerical miss.
>
> Validate each cell shard after it finishes, before dispatching the next cell; a blocking result stops the
> sequence. Keep the 135 original cells/jobs/seeds/early-stop rules unchanged. Do not wait until all 135 cells
> finish to discover an invalid returned puzzle.

Replace step 3's unconditional 45-cell batches with:

> Drive the same `Q-T04` invocations with `-From n -To n`, validating each returned shard under the preceding gate.
> The outer driver may remain async and report progress at 45/90/135, but it never launches the next cell after a
> blocking result. These are still the same 135 invocations, not a re-run or a changed qualification population.

The pack author supplies the read-only tool `O/pack-tools/check-qualification-cell.cjs` before dispatch:

```text
node O/pack-tools/check-qualification-cell.cjs --manifest=<M> --index=<1-based Q-T04 index>
  --out=docs/classic9-normal-hit-rate/evidence/T04/validation/<label>.json
```

It resolves the expected cell and shard from `Q-T04`'s argv, checks that the shard contains that cell, validates
the unchanged jobs/guard/acceptance settings and the request records with the existing pure
`qualificationRecords.checkCell` helper, and applies the correctness/error rules above. Its output retains every
problem and the counts/error-code histogram; exit 0 means no blocking problem (bounded misses remain misses),
1 means a blocking record, 2 means invalid invocation. The task gives the literal per-cell loop and stops on
either nonzero status. Add the tool to check-list 4.7 and the task's named inputs; do not edit the qualifier.

### Exact correction: T04 step 5

Before building `$was`/`$lines`, add:

```powershell
$oldKeys = @($old.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
$newKeys = @($new.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
if ($oldKeys.Count -ne 135 -or $newKeys.Count -ne 135 -or
    @($oldKeys | Sort-Object -Unique).Count -ne 135 -or
    @($newKeys | Sort-Object -Unique).Count -ne 135 -or
    @(Compare-Object ($oldKeys | Sort-Object) ($newKeys | Sort-Object)).Count -ne 0) {
  throw 'QUESTION: qualification key coverage differs'
}
```

Replace the final write/summary statements with:

```powershell
$summary = "cells {0}; offered {1} -> {2}; lost {3}; gained {4}" -f $new.cells.Count,
  $old.totals.offered, $new.totals.offered,
  @($lines | Where-Object { $_ -like 'LOST *' }).Count,
  @($lines | Where-Object { $_ -like 'GAINED *' }).Count
@($lines) + @($summary) |
  Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\T04\verdicts.txt
$summary
```

The summary is currently console-only, while T05 requires it inside `verdicts.txt`.
Using T22b's offered verdicts is correct at this base: its `support` equals the 85 published offers. The validator
must preserve that baseline and not publish GAINED cells.

## B5 — T05 names evidence that does not exist and overstates closure scope

**[V]** These are deterministic schema/output mismatches, not stylistic preferences.

### Exact replacements in T05

| Location/current text | Replacement |
|---|---|
| Goal and T05-B01: “no document of the repository [still] says/calls it open” | “the new dated closure record and the two current workflow comments agree on its disposition; historical reports retain their original observations” |
| Step 2: “copied, never computed” | “copied from the named evidence or deterministically derived by the formulas below; never estimated or inferred from a missing field” |
| Record-identity row: “the four `IDENTITY` lines” | “the five `IDENTITY` lines: three in T02a and two in T02b, covering four distinct populations and a repeated post-activation batch” |
| Hash row: “the last line of `console-H520-T02b-check.txt`” | “the unique child-output line beginning `regression hashes:` in `console-H520-T02b-check.txt`” |
| Golden row: “the last line of `console-GOLD-T02b-check.txt`” | “the unique child-output line `replay-goldens.js is up to date` in `console-GOLD-T02b-check.txt`” |
| Quick row: “sum of the `total` ... / the `total` ...” | “sum of `results.total` across the eight Generator records / Player `results.total`; require every record complete and sourceStable, with `results.failed === 0` and `results.skipped === 0`” |
| Manual row: the console-only `not passed` value | “the persisted `not passed: N` line of T03's corrected `outcomes.txt`, plus every failure and its ruling” |
| Qualification row: summary from `verdicts.txt` | keep after B4 persists the summary; require exactly one line starting `cells 135;` |

The runner appends receipt/FAMILY lines after child output; its last line is not the perf/golden result.
Quick JSON has no top-level `total` (confirmed against `O/pack-precheck/ov-t02b-run/qs-g/pipeline.json`).

Replace the instruction that `009920c3..HEAD` contains exactly five commits with:

> Collect task commits with
> `git --no-pager log --reverse --format="%H %s" 009920c3..HEAD --grep="^classic9-normal-hit-rate T0"`.
> Select each required task ID once by its exact `<ID>:` subject prefix; stop on a missing or duplicate match.
> Pack-input, approval or other documentation commits are not task commits.

### Required closure precondition

Add before writing `closure.md` or changing the CI comments:

```powershell
$normal = Get-Content docs\classic9-normal-hit-rate\evidence\T03\gd\GD-normal.json -Raw | ConvertFrom-Json
$hit = @($normal.results.tests | Where-Object {
  $_.name -eq 'hits the requested level in at least 90 % of the puzzles'
})
if (-not $normal.complete -or -not $normal.sourceStable -or $hit.Count -ne 1 -or $hit[0].status -ne 'pass') {
  throw 'QUESTION: S-AV14 has no actual passing assertion; do not write closed or change the workflow comments'
}
```

A waiver of a measurement does not turn a failed assertion into a passed one.
Any intended different disposition requires an explicit revised closure, not the unconditional “closed” template.

## B6 — Close the unit-floor test gap and make compatibility/check claims exact

### B6a. T02a Edit B1, S-AV14-T04

**[V]** T04 checks unit floors of **rated** crossing swaps but not the recorded uniqueness calls. A unit-invalid
candidate could incorrectly reach DFS and be rejected there, leaving these rating assertions and work counters
unchanged. The plan requires refusal before uniqueness, as the clue-floor tests already check.

After the existing `one.rated` unit assertion, insert:

```js
        expect(count(one.checked, function (m) {
          return m.swap && m.crossing && !m.unitsOk;
        })).toBe(0);
```

After the `crossing.forEach` assertion for `two`, insert:

```js
        expect(count(two.checked, function (m) {
          return m.swap && m.crossing && !m.unitsOk;
        })).toBe(0);
```

These are assertions in the existing test, not new `it` cases; the 4,953 count stays.

### B6b. T02b Edit G3: exercise an actual prior production tuple

**[V]** Generator version 2 at the base produces **rating version 3**. The proposed `[1, 2]` loop stamps both
cases with rating version 2, so the newly added case is not the actual version-2 snapshot combination required by
plan T5.

Replace the new loop's `[1, 2].forEach(function (version) {` with:

```js
      [
        { generator: 1, rating: 2 },
        { generator: 2, rating: 3 }
      ].forEach(function (version) {
```

Within that **new** replacement block only, use `version.generator` for both generator-version fields and the
restored generator assertion, and `version.rating` for the recorded/restored rating-version fields/assertion.
Keep the other snapshot equality and `withoutEngine` assertions. Update its Tests row and PA-12 wording to name
the two tuples. This retains the original older-version case and adds the actual previous producer, without a
new test count.

### B6c. T02a-T02 and identity coverage claims

**[V]** Only `C9N-T02a-ident-batch` and the repeated T02b batch pass `--check`. The 400-input and holdout calls
perform identity comparison, not fresh per-puzzle invariant checks; E-route `--check` is not implemented correctly
by the current identity helper (`eRow` produces no `invariantFailures`).

Replace T02a-T02's criterion with:

> Record identity on all three direct populations; fresh batch invariant checks on 7000-7099. The 7100-7499 and
> 8000-8099 results reproduce their already checked reference puzzles and ratings under the unchanged solver/model
> sources; this is reference-check reuse, not a second fresh invariant sweep.

Use the same distinction in the traceability row and final-report instructions. Do not simply add `--check` to
the E call: first implementing that mode and repricing its invocation would be a different validation change.
The full four-population identity obligation is already covered by the supplied tool.

## 2. Further precision notes, not additional blocking changes

- **PA-5:** hash/wire equality does not itself record RNG calls. Its convincing additional proof is the code:
  for an entry model with inequalities, `additions` is false, the new escape condition is false, `netCheck` never
  becomes true, and no new RNG call is reached. State that proof explicitly alongside G11/G12 and the 40 hashes;
  do not generalize it to every model merely named Greater-Than.
- **Pricing:** keep 300-second sweeps and the Jigsaw Nightmare mean extrapolation labelled R4 assumptions.
  Do not lower them after a fast run; an overrun follows B2, not a retry. The current forecasts are all <540.
- **Owner cost text:** say “approximately 1.85 h for the manifest families, plus the explicitly separate quick
  sets and orchestration/waits”, not 1.85 h for the whole implementation. The task headers already separate most
  of these costs.
- **No blanket retuning:** all 62 hash and 11/2 wire-field expectations, the seed-4 sample premise and EN/VI
  example replacements remain justified. Unexpected differences still stop for a ruling.

## 3. Review method and measurements

**[V] File-only:** inspected all six tasks, check-list, final plan, the builder/runner/identity/format tools,
pre-checks and named code seams; rebuilt the manifest object without calling its writer; reconciled all 56 frozen
inventories; applied the 40 literal edits to strings and compiled their JavaScript without executing it.
The qualification counterexample was synthetic record validation only.

**[V] One bounded focused-test verification:** sourced
`generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1` from `Q:\git\sudoku`, then invoked
`Invoke-Dv3Node -Task 'S-AV14-astra-pack-focused-virtual' -NodeArgs @('-e', $script)`.
The inline driver read the task edit blocks, overlaid `fs.readFileSync` in memory, and launched three sequential
`node -` children with the generated program supplied through stdin. Each child required the real Generator runner
with `--suite=pipeline --filter=S-AV14`, no `--results`, under a 30-second child bound. No overlay or test-output
file was created. Results are in section 1.

The first setup attempt supplied the large overlay program via `node -e`; Windows rejected the child launch with
`ENAMETOOLONG` (PID 0, no test/engine started), helper exit 1 in **0.104 s**. It wrote nothing. Changing only that
transport to stdin produced the one successful **4.586-second** run; no completed test population was retried.

**[A] Next step:** the pack author corrects the executable gate tools and task wording, supplies their static/fake
failure-case checks, and resubmits the pack. These fixes implement existing authority; no new owner/supervisor
choice is requested. The owner still approves the rebuilt priced manifest before any implementation-family run.

## Second pass

**2026-11-29, SA-Astra. Verdict: not accepted yet.** The corrections address B1-B6, but the new result gates have
one fail-open case (B7), and T03's post-processing assumes shell state that will not exist (B8). Both are technical
corrections within the approved plan; there is no new owner or supervisor question.

### Rechecked and accepted

- **[V]** Read all revised task files, `response-1.md`, every file under `O/pack-tools/`, and the retained checks
  cited below. The clean-entry order, frozen pack-input commit, explicit quick/file-only exceptions, runner
  approval/lease/start journal/receipts/overrun handling, per-invocation loops and closure precondition address the
  corresponding first-pass findings.
- **[V]** The runner's 32 observations and the checkers' 21 and 13 are present in `runner-selftest.txt`,
  `heavy-selftest.txt` and `qual-selftest.txt` under `O/pack-precheck/`. Their cases do not cover B7.
- **[V] Killer CV6 addition accepted.** `generator/tests/manual/killer.test.js:1166-1178` throws exactly the
  numerical `Error` form recognized by `KILLER_CV6`. Calling `classOf` directly classifies
  `Error: normal: p95 12000 ms >= 10850 (x2)` as `timing`; the same message as a `TypeError`, and an unrelated
  `Error`, remain `contract`. The measurement remains failed and needs a ruling; no threshold or waiver changed.
- **[V]** Reapplied all 40 literal edits to strings: 16 files, every anchor count correct, all nine resulting
  JavaScript files parse, the added/changed engine text respects 110 columns, the final staged gate is absent and
  the pipeline is version 3. No source was written.
- **[V]** The four records in `O/pack-precheck/r2-validate/` are complete and source-stable: red 0/5, staged 5/5,
  active 5/5, history/cache 188/188. B6's unit-floor assertions and real earlier-version tuples are in the edits.
- **[V]** Recomputed the manifest: 22 families, 285 invocations, bounds 17,324 +1,020 =18,344 s, expected 6,653 s,
  largest forecast 436 s. Before this appendix, `FMT` passed all 284 changed/untracked text files, all changes
  were in the allowed task/evidence directories, and the production/test/workflow diff from `009920c3` was empty.
- **[V/A]** The unlocked aborted identity run is disclosed in `response-1.md` §6, not accepted as measurement or
  identity evidence. A later absence of lock files alone would not prove absence of overlap; I make no independent
  no-overlap claim. This review generated/rated no puzzles and ran no timed campaign.

### B7 — Both result checkers accept non-object JSON as success

**[V] Cause:** `check-heavy-result.cjs:150-157` parses the result and inventory but checks them only inside
`if (record && list)`. `check-qualification-cell.cjs:105-107` similarly uses `if (shard)`. Valid JSON whose root is
`null`, `false`, `0` or `""` therefore skips every check, leaves the problem arrays empty and returns exit 0.
This violates the required integrity gate; a parsed non-record is not a completed passing run.

**[V] File-only reproduction:** called the exported `check` functions with the retained
`O/pack-precheck/manifest-trial/run-manifest.json`, the GD-normal inventory, and the T22b reference; overlaid
`fs.existsSync`/`fs.readFileSync` in memory only for the result, inventory or shard:

| Input | Actual result before this correction |
|---|---|
| Retained Normal 83/100 result and its real inventory | exit 1, eight tests, `availability` and `timing` |
| Heavy result replaced by each of `null`, `false`, `0`, `""` | exit 0, `status: 'pass'`, `tests: null`, no integrity problem |
| Inventory replaced by `null`, with the actual failed Normal result still present | exit 0, `status: 'pass'`, `tests: null` |
| Valid retained Normal qualification cell | exit 0, 36/40 |
| Qualification shard replaced by each of `null`, `false`, `0`, `""` | exit 0, `status: 'ok'`, `summary: null`, no integrity problem |

#### Exact tool correction

In **both** `O/pack-tools/check-heavy-result.cjs` and `O/pack-tools/check-qualification-cell.cjs`, immediately after
`readJson`, add:

```js
function readObject(file, label, problems) {
  try {
    const value = readJson(file);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      problems.push(label + ' must be a JSON object');
      return null;
    }
    return value;
  } catch (err) {
    problems.push(label + ' does not parse: ' + err.message);
    return null;
  }
}
```

In `check-heavy-result.cjs`, replace:

```js
  if (!fs.existsSync(listPath)) integrity.push('no inventory ' + rel(listPath));
  else {
    try { list = readJson(listPath); } catch (err) { integrity.push('the inventory does not parse: ' + err.message); }
  }
  if (!fs.existsSync(resultsPath)) integrity.push('no results record ' + rel(resultsPath));
  else {
    try { record = readJson(resultsPath); } catch (err) { integrity.push('the results record does not parse: ' + err.message); }
  }
```

with:

```js
  if (!fs.existsSync(listPath)) integrity.push('no inventory ' + rel(listPath));
  else list = readObject(listPath, 'the inventory', integrity);
  if (!fs.existsSync(resultsPath)) integrity.push('no results record ' + rel(resultsPath));
  else record = readObject(resultsPath, 'the results record', integrity);
```

In `check-qualification-cell.cjs`, replace:

```js
  if (!fs.existsSync(shardPath)) integrity.push('no shard ' + rel(shardPath));
  else {
    try { shard = readJson(shardPath); } catch (err) { integrity.push('the shard does not parse: ' + err.message); }
  }
```

with:

```js
  if (!fs.existsSync(shardPath)) integrity.push('no shard ' + rel(shardPath));
  else shard = readObject(shardPath, 'the shard', integrity);
```

**[V] Proposed correction checked in memory:** all 16 checks passed: the twelve malformed-root cases (four roots
times result/inventory/shard), a valid heavy record, the actual S-AV14 failure, a valid qualification cell and the
invalid-puzzle/unchanged-verdict counterexample. No tool or evidence file was changed for this check.

#### Exact self-test additions and current-pack expectations

The self-tests currently use falsiness to mean “missing file”, so merely passing `null` to `add` does not exercise
this bug. Make these exact changes:

| File | Current | Replacement |
|---|---|---|
| `selftest/heavy-selftest.cjs`, case `a missing result record` | the `record` argument `null` | `undefined` |
| same, case-file writer | `if (c.record) write(path.join(OUT, 'res', file), c.record);` | `if (c.record !== undefined) write(path.join(OUT, 'res', file), c.record);` |
| `selftest/qual-selftest.cjs`, case `a missing shard` | the `shard` argument `null` | `undefined` |
| same, case-file writer | `if (c.shard) write(path.join(OUT, 'cells', file), c.shard);` | `if (c.shard !== undefined) write(path.join(OUT, 'cells', file), c.shard);` |

Before `const manifest` in `heavy-selftest.cjs`, add:

```js
[null, false, 0, ''].forEach((value, i) => {
  add('a non-object result: ' + JSON.stringify(value), 'ROOT-RESULT-' + i, LIST_GD, value, 1, [], 'integrity');
  add('a non-object inventory: ' + JSON.stringify(value), 'ROOT-LIST-' + i, value,
    pass(pass(clone(BASE), HIT), MEDIAN), 1, [], 'integrity');
});
```

The distinct labels are necessary: the current writer keeps only one inventory file per label.
Before `const manifest` in `qual-selftest.cjs`, add:

```js
[null, false, 0, ''].forEach((value) => {
  add('a non-object shard: ' + JSON.stringify(value), 'classic9', 'normal', value, 1,
    (r) => r.integrity.length > 0 && r.summary === null);
});
```

Retain the new checks under distinct review-2 output paths. Update the current tool references in check-list 4.7
and PA-13/PA-15, and T01 step 6's expected last lines to `HEAVY SELFTEST 29 passed, 0 failed` and
`QUALIFICATION SELFTEST 17 passed, 0 failed`. The runner remains 32. The 135 retained-cell control remains; no
generation invocation or manifest allowance changes. Preserve `response-1.md`'s historical observations.

### B8 — T03 post-processing loses the asynchronous driver's `$ev`

**[V]** T03 step 2 explicitly runs as an asynchronous command which the developer reads until it ends.
The later PowerShell calls start fresh. Steps 4 and 5 (`T03-heavy-validation.md:102-116`) nevertheless say
“the same `$ev`” and do not assign it. Their paths then become `\console-GP-T03.txt`, `\gp.txt`, `\loop.txt` and
`\outcomes.txt`, not task evidence paths. The current simulation runs the driver and outcomes in the same process
(`O/pack-precheck/t03-loop-sim.ps1`), masking this problem.

**[V] File-only check:** PowerShell AST inspection found one `$ev` assignment in the driver's block and zero in
each post-processing block; a fresh process had no `ev` variable and produced the rooted strings above.
No root-path file was read or written.

#### Exact replacements

In T03 step 4, replace:

> Then, from `Q:\git\sudoku` (the same `$ev`):

with:

> Then run the following self-contained file-only block. Shell variables from the completed asynchronous driver
> do not persist into this command:

In T03 step 5, replace:

> From `Q:\git\sudoku` (the same `$ev`), write every gate result in the order of the loop into `outcomes.txt`, the
> count line included:

with:

> Run the following self-contained file-only block to write every gate result in loop order into `outcomes.txt`,
> including the count line:

At the start of **each** of those two existing PowerShell blocks, insert:

```powershell
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$ev = 'docs\classic9-normal-hit-rate\evidence\T03'
```

Keep the remaining code and population unchanged. Extend the file-only simulation to execute the two
post-processing blocks in fresh PowerShell processes, with prepared input files and its explicit simulation path;
require the expected GP lines and persisted `not passed` line in that directory. Do not generate puzzles or
re-run GP to test this correction.

### Remaining precision corrections

These are not additional blocking findings, but make the revised references accurate:

| File/section | Current | Replacement |
|---|---|---|
| check-list traceability, §4.1 workflow comments | `T05 step 3` | `T05 step 6 (after the precondition of step 3)` |
| check-list traceability, §4.1 closure record | `T05 step 2` | `T05 steps 4 and 5 (after the precondition of step 3)` |
| check-list traceability, §6 T2 | `T02a steps 1 and 3 (red, then green)` | `T02a steps 1 and 2 (red, then green)` |
| T04 step 5 | `a first console line` | `the child-output line beginning` |

The last correction matters because `run-family.ps1` writes its `=== ...` line before the qualifier's output.

**Method disclosure:** this pass used direct reads, in-memory source/record overlays and file-only parsing, not
new engine runs. One proposed-fix check first stopped at `ENOENT` for a non-retained self-test folder, before any
check or write; using the retained trial manifest and in-memory records then produced the 16/16 result above.
Only this review was written.
