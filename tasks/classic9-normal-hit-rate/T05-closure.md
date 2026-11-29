# T05: Closure of S-AV14

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §4.1 (the closure record and the two workflow comments), §8 P4, §9 |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` (entry: the commit of T04) |
| Depends on | T04 (committed), the pack author's rulings on T03 and T04, and the owner's decision on every `LOST` verdict of T04 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.25 h; machine 0 min (no generation; the checks below are file-only or quick suites) |

## Goal

Close S-AV14, once its assertion has actually passed, with one dated record that says what failed, why, what
changed, and every gate that proves it, with links to the evidence of T02a to T04 and the rulings; and update the two
CI workflow comments that still cite S-AV14 as an open failure, so that the new dated closure record and the two current
workflow comments agree on its disposition; historical reports retain their original observations (the difficulty-v3
documents and the evidence of earlier tasks are not rewritten).

## Authority and fixed points

- Plan §4.1: "`docs/classic9-normal-hit-rate/closure.md` (new): the dated S-AV14 closure record with its evidence;
  historical records are not rewritten"; "`.github/workflows/pull-request.yml:19`, `.github/workflows/pages.yml:19`:
  the comment that cites S-AV14 at 83 of 100".
- Every number of the record is copied from the named evidence or deterministically derived by the formulas of
  step 5; a number that the evidence does not hold is a `QUESTION:`, never an estimate.
- Must not change: everything except the Allowlist; in particular no workflow line other than the comment of edit P1
  (the jobs, limits and triggers stay byte for byte).

## Scope

- **Create:** `docs/classic9-normal-hit-rate/closure.md` (step 4), `docs/classic9-normal-hit-rate/evidence/T05/`
  (`entry.txt`, `commits.txt`, `precondition.txt`, `derived.txt`, `selftest.txt`, `qs-ui.txt`, `report.md`).
- **Change:** `.github/workflows/pull-request.yml` and `.github/workflows/pages.yml` (edits P1 and P2).
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`): `docs/classic9-normal-hit-rate/closure.md,.github/workflows/pull-request.yml,.github/workflows/pages.yml,docs/classic9-normal-hit-rate/evidence/T05/`.
- **Frozen** (`GUARD-HEAD`): `core generator player tasks AGENTS.md USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md docs/difficulty-v3 docs/difficulty-rating docs/classic9-normal-hit-rate/plan.md docs/classic9-normal-hit-rate/report.md docs/classic9-normal-hit-rate/clarifications.md docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/T01 docs/classic9-normal-hit-rate/evidence/T02a docs/classic9-normal-hit-rate/evidence/T02b docs/classic9-normal-hit-rate/evidence/T03 docs/classic9-normal-hit-rate/evidence/T04 docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra .github/scripts`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T05'` (it creates `evidence/T05/entry.txt`, the T04 commit;
   task-owned untracked evidence is expected from here on).
2. **The task commits.** From `Q:\git\sudoku`; pack-input, approval or other documentation commits are not task
   commits:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $c = @(git --no-pager log --reverse --format="%H %s" 009920c3..HEAD --grep="^classic9-normal-hit-rate T0")
   $commits = [ordered]@{}
   foreach ($id in 'T01', 'T02a', 'T02b', 'T03', 'T04') {
     $hit = @($c | Where-Object { $_ -match "^[0-9a-f]{40} classic9-normal-hit-rate ${id}: " })
     if ($hit.Count -ne 1) { throw "QUESTION: $($hit.Count) commits of $id" }
     $commits[$id] = $hit[0]
   }
   @($commits.Values) | Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\T05\commits.txt
   ```

   Expected: no throw; `commits.txt` holds five lines, T01, T02a, T02b, T03 and T04 in this order.
3. **Closure precondition.** Before writing `closure.md` or changing the CI comments, from `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $normal = Get-Content docs\classic9-normal-hit-rate\evidence\T03\gd\GD-normal.json -Raw | ConvertFrom-Json
   $hit = @($normal.results.tests | Where-Object {
     $_.name -eq 'hits the requested level in at least 90 % of the puzzles'
   })
   if (-not $normal.complete -or -not $normal.sourceStable -or $hit.Count -ne 1 -or $hit[0].status -ne 'pass') {
     throw 'QUESTION: S-AV14 has no actual passing assertion; do not write closed or change the workflow comments'
   }
   'S-AV14 assertion passed' | Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\T05\precondition.txt
   ```

   A waiver of a measurement does not turn a failed assertion into a passed one: on a throw, stop with the
   `QUESTION:`; any other disposition needs an explicitly revised closure from the pack author, not this template.
4. **The closure record.** Create `docs/classic9-normal-hit-rate/closure.md` with exactly the sections below, in this
   order, replacing each `<…>` with the value named there: copied from the named evidence or deterministically
   derived by the formulas of step 5; never estimated or inferred from a missing field.

   ```text
   # S-AV14 closure: classic9 Normal hit rate

   - **Date:** <the date of the T04 commit, `git log -1 --format=%cs <the T04 hash of commits.txt>`>.
   - **Finding:** S-AV14, the manual heavy test `generator/tests/manual/difficulty.test.js`, describe
     `digger.generate: classic9 puzzles per level (hit rate, invariants I1-I7, time)` > `normal` >
     `hits the requested level in at least 90 % of the puzzles`: 83 of 100 exact on the seeds 7000 to 7099 at
     `78153fcb` (16 shallow, 1 below the band; every miss after its 8 attempts), kept as a recorded finding by
     `2b5bc354`.
   - **Status:** closed by generator version 3 (owner decision Q-c9n-1 (a), 2026-11-29); the test is unchanged.

   ## Cause

   The local search of an attempt skipped a swap as soon as its removal alone would cross the clue floor or a unit
   minimum, before it showed the swap's group, so a puzzle dug to its floor could only gain clues and a shallow
   classic9 Normal sample rarely became exact (plan D1, report §3).

   ## Change

   - `generator/js/engine/digger.js`: a swap whose removal alone crosses a floor keeps its addition and is judged on
     the candidate it gives, against the clue floor and every unit minimum (`swapKeepsFloors`; plan §4.2, D2).
   - `generator/js/engine/pipeline.js`: `GENERATOR_VERSION` 3, `SUPPORTED_GENERATOR_VERSIONS` `[3]` (plan D5).
   - Commits: <the T02a and T02b lines of `evidence/T05/commits.txt`>.

   ## Evidence

   | Gate | Result | Evidence |
   |---|---|---|
   | Focused tests fail on the base code and pass with the rule (plan T2) | <the `Tests:` line of `evidence/T02a/red.txt`>; <the `Tests:` line of `evidence/T02a/green.txt`> | `evidence/T02a/red.txt`, `green.txt` |
   | Record identity with the prototype (plan D3, T1) | <the five `IDENTITY` lines: three in `evidence/T02a/console-IDENT-T02a.txt` and two in `evidence/T02b/console-IDENT-T02b.txt`, covering four distinct populations and a repeated post-activation batch; fresh invariant checks on the batch 7000-7099 only> | `evidence/T02a/identity-*.json`, `evidence/T02b/identity-*.json` |
   | Regression records (plan T6) | <the unique child-output line beginning `regression hashes:` in `evidence/T02b/console-H520-T02b-check.txt`>; refreshed, byte-equal to the expected file (<the `True` lines of `evidence/T02b/hashes.txt`>) | `evidence/T02b/console-H520-T02b-*.txt`, `hashes.txt` |
   | Replay wires and goldens (plan T7) | <the field lines of `evidence/T02b/console-WIRE-T02b-check.txt`>; <the unique child-output line `replay-goldens.js is up to date` in `evidence/T02b/console-GOLD-T02b-check.txt`> | `evidence/T02b/console-WIRE-T02b-*.txt`, `console-GOLD-T02b-check.txt` |
   | Quick sets (plan T10) | Generator <the sum of `results.total` across the eight Generator records of `evidence/T02b/qs-g/`> tests, Player <the `results.total` of `evidence/T02b/qs-p.json`>; every record complete and sourceStable, with `results.failed` 0 and `results.skipped` 0 | `evidence/T02b/qs-g/`, `qs-p.json` |
   | The S-AV14 assertion and the GD suite (plan B1, T8) | <the line `C9N-T03-GD-normal: …` of `evidence/T03/outcomes.txt`>; <the number of lines of `outcomes.txt` that start with `C9N-T03-GD-`> rows | `evidence/T03/gd/`, `validation/`, `outcomes.txt` |
   | Manual selections and the variants sweep (plan T9) | <the persisted `not passed: N` line of `evidence/T03/outcomes.txt`, plus every failure and its ruling> | `evidence/T03/outcomes.txt`, `report.md` |
   | Targeted GP check (plan B5) | <the seven cell lines and five summary lines of `evidence/T03/gp.txt`, and the ruling of each `MISS`> | `evidence/T03/gp.txt` |
   | Requalification of the 135 cells (plan B3, B4) | <the unique line starting `cells 135;` in `evidence/T04/verdicts.txt`>; <the head line of `evidence/T04/merged-check.txt`>; <every `LOST` line with the owner's decision, every `GAINED` line> | `evidence/T04/qualification.md`, `merged-check.txt`, `verdicts.txt` |

   ## Rulings and decisions

   <every `QUESTION:` of T02a to T04 with its ruling, as recorded in the execution logs of the task files, one line
   each: task, question, ruling, by whom; or the line "None.">

   ## Residual items

   - N1: Killer's local search resolves the unit minimum from the spec while its dig uses none; kept (plan D6).
   - N2: a full §9.1 GP campaign after version 3 (seven cells measured in T03).
   - N3: residual classic9 Normal misses (7130; qualification input 13, seed 3579566116) are honest fallbacks.
   - N4 and N9: <the `GAINED` cells of T04, or "no hidden cell qualified">, for a later owner publication decision.
   - N5: pure removals at the floor stay skipped. N6: the shallow region of classic9 Normal. N7: the Normal
     median check is machine-dependent.
   - N12: the Killer *hell 2* example of `generator/design.md` §7.3 is not pinned by a test and was not re-measured.
   ```

   Write the `<…>` values as plain text or code spans, with the paths relative to `docs/classic9-normal-hit-rate/`
   as above (`evidence/T02a/red.txt` means `docs/classic9-normal-hit-rate/evidence/T02a/red.txt`). A named value
   that is missing, or a "unique" line that occurs zero or two times, is a `QUESTION:`.
5. **The derived values (file-only).** From `Q:\git\sudoku`, write the values of the quick-set row and the counted
   lines into `evidence/T05/derived.txt` and copy them from there:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $e = 'docs\classic9-normal-hit-rate\evidence'
   $g = @(Get-ChildItem "$e\T02b\qs-g\*.json" | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json })
   $pl = Get-Content "$e\T02b\qs-p.json" -Raw | ConvertFrom-Json
   $bad = @(@($g) + @($pl) | Where-Object { -not $_.complete -or -not $_.sourceStable -or
     $_.results.failed -ne 0 -or $_.results.skipped -ne 0 })
   if ($g.Count -ne 8 -or $bad.Count -ne 0) { throw 'QUESTION: the quick records of T02b are not 8 complete green records' }
   $unique = foreach ($pair in @(@("$e\T02b\console-H520-T02b-check.txt", '^regression hashes:'),
       @("$e\T02b\console-GOLD-T02b-check.txt", '^replay-goldens\.js is up to date$'),
       @("$e\T04\verdicts.txt", '^cells 135;'))) {
     $m2 = @(Select-String -Path $pair[0] -Pattern $pair[1])
     if ($m2.Count -ne 1) { throw "QUESTION: $($m2.Count) lines '$($pair[1])' in $($pair[0])" }
     $m2[0].Line }
   $gdRows = @(Select-String -Path "$e\T03\outcomes.txt" -Pattern '^C9N-T03-GD-').Count
   @("generator quick tests: $(($g | ForEach-Object { $_.results.total } | Measure-Object -Sum).Sum)",
     "player quick tests: $($pl.results.total)", "GD rows: $gdRows") + @($unique) |
     Set-Content -Encoding utf8NoBOM "$e\T05\derived.txt"
   Get-Content "$e\T05\derived.txt"
   ```

   Expected: no throw; `generator quick tests: 4953`, `player quick tests: 3014`, `GD rows: 22`, then the three unique
   lines.
6. **The CI comments.** Apply edits P1 and P2.
7. **Checks.** In one call: `cd Q:\git\sudoku; node .github/scripts/generator-quick.selftest.js *> docs/classic9-normal-hit-rate/evidence/T05/selftest.txt`:
   expected `67 checks, 0 failed`, exit 0. Then `QT-G ui-contract` and `QT-P ui-contract` (they read `pages.yml`), each
   in one call:
   `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=ui-contract *>> ../docs/classic9-normal-hit-rate/evidence/T05/qs-ui.txt`
   and `cd Q:\git\sudoku\player; node tests/node-runner.js --suite=ui-contract *>> ../docs/classic9-normal-hit-rate/evidence/T05/qs-ui.txt`:
   expected `68 passed` and `63 passed`, `0 failed`.
8. `NORM` `commits.txt`, `precondition.txt`, `derived.txt`, `selftest.txt` and `qs-ui.txt`; `FMT`; `SCOPE` with the
   Allowlist; `GUARD-HEAD` of Frozen; and `git --no-pager diff HEAD -- .github/workflows` shows only the lines of edits
   P1 and P2.
9. `report.md`: the entry commit (`entry.txt`), the checks with their numbers, and `git --no-pager diff --stat HEAD`.

### Edits

#### Edit P1 — `.github/workflows/pull-request.yml`

Replace this text (it occurs exactly once):

```text
#    and MS18e (evidence/MS18e): GD ran (one assertion fails, S-AV14: classic9 Normal 83 of 100), 32 selectors of the
```

with:

```text
#    and MS18e (evidence/MS18e): GD ran (one assertion failed there, S-AV14: classic9 Normal 83 of 100; closed by
#    generator version 3, docs/classic9-normal-hit-rate/closure.md), 32 selectors of the
```

#### Edit P2 — `.github/workflows/pages.yml`

Replace this text (it occurs exactly once):

```text
#    and MS18e (evidence/MS18e): GD ran (one assertion fails, S-AV14: classic9 Normal 83 of 100), 32 selectors of the
```

with:

```text
#    and MS18e (evidence/MS18e): GD ran (one assertion failed there, S-AV14: classic9 Normal 83 of 100; closed by
#    generator version 3, docs/classic9-normal-hit-rate/closure.md), 32 selectors of the
```

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `.github/scripts/generator-quick.selftest.js` | its 67 checks (it reads both workflows) | the edited workflows | `67 checks, 0 failed` |
| `generator/tests/suites/ui-contract.test.js`, `player/tests/suites/ui-contract.test.js` | `the Pages workflow of the repository publishes this app and the code it shares` and the rest of each suite | the edited `pages.yml` | `0 failed` (68 and 63 tests) |

## Documentation

`docs/classic9-normal-hit-rate/closure.md` (English, as the other records of `docs/`); the two workflow comments. No
guide changes (T02b documented version 3).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the commit selection of step 2 | `Q:\git\sudoku` | no throw; five lines in `commits.txt` | 1 min |
| the closure precondition of step 3 | `Q:\git\sudoku` | no throw; `precondition.txt` | 1 min |
| the derived values of step 5 | `Q:\git\sudoku` | no throw; `generator quick tests: 4953`, `player quick tests: 3014`, `GD rows: 22` and the three unique lines | 1 min |
| `node .github/scripts/generator-quick.selftest.js` | `Q:\git\sudoku` | `67 checks, 0 failed`, exit 0 | 1 min |
| `QT-G ui-contract`, `QT-P ui-contract` | generator, player | `0 failed` | 2 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen; the workflow diff | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty; only P1 and P2 | 1 min |

## Stop points and questions

- Stop with a `QUESTION:` when the task commits are not exactly one each (step 2), the S-AV14 assertion has not
  actually passed (step 3: then nothing says closed and the CI comments stay), an evidence file of steps 4 and 5 does
  not hold the value the record names, or a ruling or an owner decision of T03 or T04 is missing.
- Send `QUESTION:` (check-list 4.1) on anything else the task does not settle. Never decide it yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T05-B01 | S-AV14 is recorded as closed, with the cause, the change and every gate, only after its assertion passed; the new dated closure record and the two current workflow comments agree on its disposition; historical reports retain their original observations | `precondition.txt`; `closure.md`; edits P1 and P2; `Select-String -Path .github\workflows\*.yml -Pattern 'one assertion fails'` gives no match | `precondition.txt`, `closure.md`, `report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T05-T01 | Every number of `closure.md` is copied from the named evidence or derived by the formulas of step 5 | review against the files of steps 2 to 5 | `closure.md`, `commits.txt`, `derived.txt` |
| T05-T02 | The workflows change only in the comment; their checks pass | the workflow diff; the selftest; both `ui-contract` suites | `selftest.txt`, `qs-ui.txt` |
| T05-T03 | Only the Allowlist changed | `SCOPE`, `GUARD-HEAD` | `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green (no test is added; the selftest and both `ui-contract` suites green)
- [ ] Documents updated (each language): `closure.md` in English (records of `docs/` are English only)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed; `commits.txt`, `precondition.txt` and
`derived.txt`; the checks with their numbers; each AC row with its evidence; questions and rulings; deviations; named
items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T23:31:11+07:00 (dispatch), end 2026-11-29T23:34:43+07:00 (acceptance), duration about 3 min (developer 23:31-23:33) |
| Waiting for rulings | 0 |
| Agent id, model | 49dccb37-ba14-4c9d-b16d-8764697d558d, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 21 calls; input 1,401,309, output 15,202, cache-read 1,343,492 |
| AI credits | 43.09 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `precondition.txt` `S-AV14 assertion passed`; `commits.txt` five task commits T01-T04; workflow diff comment lines only (P1, P2); `generator-quick.selftest.js` `67 checks, 0 failed`; QT-G ui-contract 68 passed; QT-P ui-contract 63 passed; SCOPE `scope ok: 10 paths`; FMT `format ok: 10 files` |
| Commit | this commit (`classic9-normal-hit-rate T05: Closure of S-AV14`) |
| Issues and named items | carried: N1, N2, N3, N4/N9 (three gained hidden cells, owner publication decision), N5, N6, N7, N12 |
