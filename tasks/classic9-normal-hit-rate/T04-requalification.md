# T04: Requalification of the 135 cells

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §4.5 (qualification), §5.1 Q-c9n-2 (a), §5.2 D10, §6 B3, §8 P3, §9 N4, N9 |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` (entry: the commit of T03) |
| Depends on | T03 (committed, with the pack author's rulings on any of its failures) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h (plus about 85 min of waiting for the runs); machine about 80 min in `M` (family `Q-T04`, 135 cells, and `Q-T04-merge`: expected about 4,770 s, pool bound 9,819 s), plus about 4 min of runner starts and cell gates between the cells |

## Goal

Requalify all 135 variant-level cells under the unchanged protocol of `generator/tests/qualify.js` on the version-3
source (owner decision Q-c9n-2 (a)), validate every cell before the next one and the merged record once more (an
invalid or unsolved returned puzzle blocks the task even under an unchanged verdict), merge them into one record, and
report, against the record of improve-generating-v5 T22b, every cell whose verdict changed: a currently offered cell that loses its verdict blocks
the task until the owner decides (plan B3); a hidden cell that now qualifies is reported, not published.

## Authority and fixed points

- Plan §4.5: the unchanged protocol (jobs 4, 40 then 100 inputs, its own 2/10/30 s budgets), all 135 cells (the
  hidden large-board cells included), one merged record on the version-3 source; offers follow that record only by
  a separate owner publication decision. D10: the qualification is not a GP measurement. B3.
- Check-list 4.4 and 4.5: the pooled qualification gate of `M` (before a cell, the remainder of the pool must cover
  540 s plus the bounds of the file-only invocations still to run). PA-15: the cell gate
  `O/pack-tools/check-qualification-cell.cjs` (self-test `O/pack-precheck/qual-selftest-pass2.txt`: an invalid puzzle
  under an unchanged offered verdict and a shard that is not a JSON object are caught, the 135 retained T22b shards
  pass; the blocks of steps 3, 6 and 7 run with fake commands and copies of the T22b record, each in a fresh process,
  `O/pack-precheck/t04-loop-sim-pass2.txt`). The gate reads the qualifier's own helpers and changes nothing of
  the protocol.
- The reference of the current offers is `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`
  (135 cells, 85 offered, 50 hidden; its `support` is the published `difficultySupport`).
- Not in this task: any change to `difficultySupport`, `docs/difficulty-rating/qualification.md`,
  `generator/tests/fixtures/qualification-records.js`, `generator/tests/qualify.js`, a budget, a seed or a threshold
  (publication is a later owner decision, named item N4).

## Scope

- **Create:** `docs/classic9-normal-hit-rate/evidence/T04/` (`entry.txt`, `cells/` with the 135 shards, `validation/`
  with the cell gates, `loop.txt`, `qualification.json` and `qualification.md` from the merge, `merged-check.txt`,
  `verdicts.txt`, `identity.txt`, `runs.txt`, the console files, `report.md`).
- **Change:** nothing else.
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`): `docs/classic9-normal-hit-rate/evidence/T04/,docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen** (`GUARD-HEAD`): `core generator player tasks .github AGENTS.md USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md docs/difficulty-rating docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/T01 docs/classic9-normal-hit-rate/evidence/T02a docs/classic9-normal-hit-rate/evidence/T02b docs/classic9-normal-hit-rate/evidence/T03 docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T04'` (it creates `evidence/T04/entry.txt`, the T03 commit;
   task-owned untracked evidence is expected from here on).
2. **Source identity (file-only).** From `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T04'
   $t02b = @(git --no-pager log --format=%H --grep="^classic9-normal-hit-rate T02b:" 009920c3..HEAD)
   if ($t02b.Count -ne 1) { throw "QUESTION: $($t02b.Count) commits of T02b" }
   $entry = (Get-Content "$ev\entry.txt" -Raw).Trim()
   $paths = @('core', 'generator/js', 'generator/tests/qualify.js', 'generator/tests/fixtures/qualification-records.js')
   $diff = @(git --no-pager diff --stat $t02b[0] $entry -- $paths)
   if ($LASTEXITCODE -ne 0) { throw "QUESTION: git diff exit $LASTEXITCODE" }
   @("source identity: git --no-pager diff --stat $($t02b[0]) $entry -- $($paths -join ' ')") + $diff +
     @("diff lines: $($diff.Count)") | Set-Content -Encoding utf8NoBOM "$ev\identity.txt"
   Get-Content "$ev\identity.txt"
   ```

   Expected: no throw; `identity.txt` holds exactly two lines, `source identity: git --no-pager diff --stat <the T02b
   commit> <the entry commit of entry.txt> -- core generator/js generator/tests/qualify.js
   generator/tests/fixtures/qualification-records.js` and `diff lines: 0` (the qualified source is the one T03
   validated). A `diff lines:` value other than 0 is a `QUESTION:`. The record is never empty: `FMT` refuses an empty
   file (check-list 4.6; ruling T04-R1, `ruling-T04-1.md`).
3. **The 135 cells, one at a time, each validated before the next.** Drive the same `Q-T04` invocations (locked, in
   `M`, pooled) with the runner's `-From n -To n`, and after each cell its correctness gate
   `check-qualification-cell.cjs` (file-only, check-list 4.4 and 4.7, PA-15). These are the same 135 invocations, not a
   re-run or a changed qualification population: the cells, jobs, seeds, budgets and early-stop rules are unchanged.
   From `Q:\git\sudoku`, as one async command (expected about 80 minutes; read its output, with a progress line at 45,
   90 and 135 cells, until it ends):

   ```powershell
   $ErrorActionPreference = 'Stop'
   cd Q:\git\sudoku
   $manifestPath = 'docs\classic9-normal-hit-rate\manifest\run-manifest.json'
   $ev = 'docs\classic9-normal-hit-rate\evidence\T04'
   $runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
   $check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-qualification-cell.cjs'
   $mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
   $cells = @(($mf.families | Where-Object id -eq 'Q-T04').invocations)
   New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
   $stop = $null
   for ($k = 1; $k -le $cells.Count -and $null -eq $stop; $k++) {
     $label = $cells[$k - 1].label
     pwsh -NoProfile -File $runner -Manifest $manifestPath -Family Q-T04 -Evidence $ev -From $k -To $k `
       *>> "$ev\console-Q-T04.txt"
     $run = $LASTEXITCODE
     $line = (node $check "--manifest=$manifestPath" "--index=$k" "--out=$ev/validation/$label.json" 2>&1) -join ' '
     $gate = $LASTEXITCODE
     "Q-T04 $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
     if ($run -ne 0) { $stop = "runner exit $run at Q-T04 $k ($label)" }
     elseif ($gate -ne 0) { $stop = "gate exit $gate at Q-T04 $k ($label): $line" }
     elseif ($k % 45 -eq 0) { "progress: $k of $($cells.Count) cells" }
   }
   if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
   else { 'QUALIFICATION LOOP COMPLETE' }
   ```

   The gate checks the shard of the cell: its protocol, seed base, acceptance, guard, jobs (4), probe (0), early stop
   and rating version (3); exactly the cell of the invocation; `qualificationRecords.checkCell` (the requests, the
   rounds, the early-stop proof and the summary) with the board size and attempts of the cell in the T22b record; and
   the correctness rules: every request that returned a puzzle (no `error`) has `valid === true` and
   `solved === true`, every exact one the requested achieved level and no approximate warning, even in a hidden cell
   or under an unchanged `offered` verdict. `budget.exceeded` and `fullGrid.workLimit` remain explicit bounded
   non-success outcomes counted as misses by the unchanged protocol; any other error code needs an immediate
   pack-author ruling. A cancellation or an incomplete process is not a completed numerical miss: the runner stops on
   it. Expected: `QUALIFICATION LOOP COMPLETE` and 135 lines in `loop.txt`, each `runner=0 gate=0`.
4. **Stop point SP-1.** If the loop printed `STOP …`, send a `QUESTION:` with the last line of `loop.txt`, the
   `validation/<label>.json` of that cell and the end of `console-Q-T04.txt`, and run nothing more (no merge).
5. **Merge (file-only, in `M`, pooled).** Run the family `Q-T04-merge`. Expected exit 0 and the child-output line
   beginning `qualify: merged 135 cells from 135 shards, <requests> requests, <offered> offered, <hidden> hidden
   (<stopped> stopped early), jobs 4, …, rating version 3, …` (the runner's `===` line comes before it), and no
   `qualify: CORRECTNESS:` line; it writes `qualification.json` and `qualification.md`.
6. **The correctness gate again, on the merged record (file-only).** From `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T04'
   $q = Get-Content "$ev\qualification.json" -Raw | ConvertFrom-Json
   $problems = @()
   $codes = @{}
   foreach ($c in $q.cells) {
     foreach ($r in $c.requests) {
       $where = "$($c.variant)/$($c.level) #$($r.index) (seed $($r.seed))"
       if ($null -ne $r.error) {
         $codes[$r.error] = 1 + [int]$codes[$r.error]
         if (@('budget.exceeded', 'fullGrid.workLimit') -notcontains $r.error) { $problems += "$where error $($r.error)" }
         continue
       }
       if ($r.valid -ne $true) { $problems += "$where valid $($r.valid)" }
       if ($r.solved -ne $true) { $problems += "$where solved $($r.solved)" }
       if ($r.exact -eq $true -and ($r.achieved -ne $c.level -or $r.approximate -ne $false)) {
         $problems += "$where exact with achieved $($r.achieved) and approximate $($r.approximate)"
       }
     }
   }
   $head = "merged record: $($q.cells.Count) cells, totals.invalid $($q.totals.invalid), problems $($problems.Count)"
   @($head) + $problems + @($codes.Keys | Sort-Object | ForEach-Object { "error $_ x $($codes[$_])" }) |
     Set-Content -Encoding utf8NoBOM "$ev\merged-check.txt"
   $head
   ```

   Expected: `merged record: 135 cells, totals.invalid 0, problems 0` (and one line `error <code> x <n>` per bounded
   error code). Any problem is a contract failure: `QUESTION:`.
7. **Verdicts against T22b (file-only).** From `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $old = Get-Content generator\tests\artifacts\improve-generating-v5\evidence\T22b\qualification.json -Raw | ConvertFrom-Json
   $new = Get-Content docs\classic9-normal-hit-rate\evidence\T04\qualification.json -Raw | ConvertFrom-Json
   $oldKeys = @($old.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
   $newKeys = @($new.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
   if ($oldKeys.Count -ne 135 -or $newKeys.Count -ne 135 -or
       @($oldKeys | Sort-Object -Unique).Count -ne 135 -or
       @($newKeys | Sort-Object -Unique).Count -ne 135 -or
       @(Compare-Object ($oldKeys | Sort-Object) ($newKeys | Sort-Object)).Count -ne 0) {
     throw 'QUESTION: qualification key coverage differs'
   }
   $was = @{}
   foreach ($c in $old.cells) { $was["$($c.variant)/$($c.level)"] = $c.summary }
   $lines = foreach ($c in $new.cells) {
     $k = "$($c.variant)/$($c.level)"; $o = $was[$k]; $n = $c.summary
     $kind = if ($o.verdict -eq $n.verdict) { 'same' } elseif ($o.verdict -eq 'offered') { 'LOST' } else { 'GAINED' }
     "{0} {1}: {2} -> {3} (hits {4}/{5} -> {6}/{7}; p95 {8} -> {9} ms; stopped {10} -> {11})" -f $kind, $k,
       $o.verdict, $n.verdict, $o.hits, $o.n, $n.hits, $n.n, $o.p95, $n.p95, $o.stopped, $n.stopped }
   $summary = "cells {0}; offered {1} -> {2}; lost {3}; gained {4}" -f $new.cells.Count,
     $old.totals.offered, $new.totals.offered,
     @($lines | Where-Object { $_ -like 'LOST *' }).Count,
     @($lines | Where-Object { $_ -like 'GAINED *' }).Count
   @($lines) + @($summary) |
     Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\T04\verdicts.txt
   $summary
   ```

   Expected: no throw; `verdicts.txt` holds 135 cell lines and, last, exactly one line starting `cells 135;`. Using the
   offered verdicts of T22b is correct at this base: its `support` equals the 85 published offers; nothing is
   published here.
8. **Stop point SP-2 (plan B3).** If a line starts with `LOST`, send a `QUESTION:` for the owner (through the pack
   author) that lists every `LOST` line, and wait: the task is not accepted until the owner decides. `GAINED` lines
   are reported in `report.md` as candidates for a later publication decision (named items N4, N9); nothing is
   published.
9. `NORM` the console files, `identity.txt`, `loop.txt`, `merged-check.txt` and `verdicts.txt`; `FMT`; `SCOPE` with
   the Allowlist; `GUARD-HEAD` of Frozen.
10. `report.md`: the entry commit (`entry.txt`); the merge line; the totals (cells, requests, offered, hidden, stopped
    early); the head line of `merged-check.txt` and its error codes; the summary line of step 7; every `LOST` and
    `GAINED` line; classic9 Normal's line (expected
    `same classic9/normal: offered -> offered (hits 36/40 -> 39/40; …)`: its first 40 inputs are the 40 of T02b's
    identity, 39 of them exact); the seconds used (`runs.txt`, the pool's total).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/qualify.js` (the tool, unchanged) | the 135 cells of the protocol | its own seeds, inputs and budgets | one shard per cell, each passing its gate (valid, solved, consistent, bounded errors only); one merged record with `totals.invalid` 0; every currently offered cell offered again, or a `LOST` line for the owner |

## Documentation

None in this task: T05 cites the record in the closure. Publication of a changed verdict is a later owner decision.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the identity diff of step 2 | `Q:\git\sudoku` | no throw; `identity.txt`: two lines, the second `diff lines: 0` | 1 min |
| the loop of step 3: `Q-T04` one cell at a time, each with its gate | `Q:\git\sudoku` | `QUALIFICATION LOOP COMPLETE`; 135 lines `runner=0 gate=0` in `loop.txt` | pool bound 9,819 s with the merge |
| family `Q-T04-merge` (step 5) | `Q:\git\sudoku` | exit 0; the merge line; no `CORRECTNESS` line | bound 300 s |
| the merged-record gate of step 6 | `Q:\git\sudoku` | `merged record: 135 cells, totals.invalid 0, problems 0` | 1 min |
| the verdict script of step 7 | `Q:\git\sudoku` | no throw; the `cells 135;` line in `verdicts.txt` | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty | 1 min |

## Stop points and questions

- Stop with a `QUESTION:` when step 2 throws or `identity.txt` does not end with `diff lines: 0`, the loop prints `STOP` (SP-1: a runner stop,
  an integrity, correctness or unexpected-error result of a cell gate; nothing more runs), the merge stops or prints a
  `CORRECTNESS` line, the merged-record gate finds a problem, or the verdict script throws.
- SP-2: any `LOST` verdict goes to the owner (plan B3); the task waits for the decision.
- Send `QUESTION:` (check-list 4.1) on anything else the task does not settle. Never decide it yourself; never re-run
  a cell.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T04-B01 | No currently offered cell loses its offer under generator version 3, or the owner has decided on each one that does (plan B3) | step 7, SP-2 | `verdicts.txt`, `report.md` |
| T04-B02 | Hidden cells that now qualify are named for a later publication decision; nothing is published | step 7 | `verdicts.txt` (`GAINED` lines), `report.md` |
| T04-B03 | Every puzzle the qualification returned is valid, unique and completely proved, in every cell, whatever its verdict (plan B4) | the cell gates of step 3 and the merged-record gate of step 6 | `validation/`, `loop.txt`, `merged-check.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T04-T01 | One merged record of the 135 cells on the version-3 source, under the unchanged protocol (Q-c9n-2 (a), D10) | steps 2, 3 and 5 | `identity.txt`, `cells/`, `qualification.json`, `qualification.md` |
| T04-T02 | Every cell ran inside the pooled allowance of `M` | the runner | `runs.txt`, `docs/classic9-normal-hit-rate/evidence/allowance.json` |
| T04-T03 | Only the evidence changed | `SCOPE`, `GUARD-HEAD` | `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green (no test is added; the 135 cells ran, passed their gates and merged)
- [ ] Documents updated (each language): none in this task
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed (evidence only); the loop result; the merge line
and totals; the head line of `merged-check.txt`; the `cells 135;` line of `verdicts.txt` with every `LOST` and`
`GAINED` line; the seconds used in all; each AC row with its evidence; questions and
rulings; deviations; named items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T21:57:40+07:00 (dispatch; first call), end 2026-11-29T23:30:53+07:00 (acceptance), duration about 93 min (developer 21:57-23:29; the 135-cell loop about 80 min) |
| Waiting for rulings | about 7 min (QUESTION 1 at 23:22, ruling T04-R1 relayed at about 23:29) |
| Agent id, model | feca3927-5c9a-4922-97c5-797938511472, claude-sonnet-5.5; ruling by SA-Opus 1989744e-85a8-4f92-8a8f-d8f675be0bd6, claude-opus-5.5 |
| Calls; input, output and cache-read tokens | developer 40 calls; input 2,787,178, output 17,625, cache-read 2,638,931. SA ruling 16 calls; input 6,368,655, output 32,465, cache-read 5,955,419 |
| AI credits | developer 81.07; SA ruling 390.65 |
| Questions and rulings | QUESTION 1 (FMT refuses the empty `identity.txt` that step 2 expected) -> ruling T04-R1 (neither option; step 2 amended to write an explicit never-empty record), pack amendment `d96c66fb` |
| Fix rounds | 0 (one ruling round) |
| Gates re-run by the orchestrator | `identity.txt` the two expected lines, `diff lines: 0`; `merged-check.txt` `135 cells, totals.invalid 0, problems 0` (budget.exceeded x 9, mega16/hell1, hidden); `verdicts.txt` `cells 135; offered 85 -> 88; lost 0; gained 3`; classic9/normal 36/40 -> 39/40; `loop.txt` 135 of 135 `runner=0 gate=0`; SCOPE `scope ok: 282 paths`; FMT `format ok: 282 files`; production, tests, tasks and guides unchanged |
| Commit | this commit (`classic9-normal-hit-rate T04: Requalification of the 135 cells`) |
| Issues and named items | N4/N9: three hidden cells now qualify (diagonalX/easy 36/40, jigsaw9/expert 36/40, wordoku/normal 40/40), reported only; their publication is a separate owner decision |
