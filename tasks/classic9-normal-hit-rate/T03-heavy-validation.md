# T03: Heavy validation: the difficulty suite, the manual selections and the targeted GP check

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §4.5 (GP), §6 B1, B4, B5, T8, T9, §7, §8 P2, §9 N7 |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` (entry: the commit of T02b) |
| Depends on | T02b (committed) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h; machine about 17 min in `M` (families `GD-T03`, `MANUAL-T03`, `VARIANTS-T03`, `GP-T03`: references 1,006 s, bound 4,168 s), plus about 3 min of runner starts and result gates between the invocations |

## Goal

Run, on the version-3 source and only under the approved manifest, the heavy checks that the plan requires after the
activation: the whole manual `difficulty` suite (the S-AV14 assertion among them), the manual selections of plan T9,
and the targeted 50-run GP check of the seven cells of plan §4.5; validate every result before the next invocation,
stop at once on an incomplete result or a correctness failure, keep every numerical failure as it is with its class,
and wait for the pack author's ruling on any failure. Nothing in the repository changes except this task's evidence.

## Authority and fixed points

- Plan §6 B1 (the S-AV14 assertion, at least 90 of 100, the test unchanged), B4, B5 (a GP miss stays a failed
  measurement and needs a pack-author ruling; the owner decides any waiver; targets unchanged), T8 (the classic9 GD
  batches of the 7 offered levels and the confusion matrix pass, the Normal median-time check included), T9 (every
  selected manual case has a complete retained outcome; correctness and contract failures block; numerical
  availability or timing failures stay failed with their cause and need a pack-author ruling), N7 (the Normal median
  check is machine-dependent: 326 ms on the base source against 300, about 126 ms measured with the rule,
  `O/netswap-check-7000-7099.json` `summary.medianMs`).
- Check-list PA-6 (the whole `difficulty` suite in the 22 rows of MS18e), PA-7 (the manual selections), PA-8, PA-13
  (the result gate `O/pack-tools/check-heavy-result.cjs` and its classes; self-test
  `O/pack-precheck/heavy-selftest-pass2.txt`; the blocks of steps 2, 4 and 5 run with fake commands, each in a fresh
  process, `O/pack-precheck/t03-loop-sim-pass2.txt`; the first-pass loop simulation `O/pack-precheck/t03-loop-sim.txt`).
- The four families and their literal argv, selectors and bounds are in `M`; the selectors were checked by T01
  (`evidence/T01/lists.txt`, the inventories `evidence/T01/lists/<label>.json` that the gate compares with). Every
  test invocation of these families permits exit 0 and 1 (a failing test is an outcome for the gate, not a runner
  stop); `GP-T03` permits exit 0 only (`perf.js` without `--gate` always exits 0).
- Never re-run, shorten or relabel an invocation, never pass `SG_DEEP=1` or `--manual`, never edit a test, a budget,
  a target or a threshold.

## Scope

- **Create:** `docs/classic9-normal-hit-rate/evidence/T03/` (`entry.txt`, `gd/`, `manual/`, `variants/` with the`
  `--results` files the families write, `validation/` with the gate records, `loop.txt`, the console files,
  `outcomes.txt`, `gp.txt`, `runs.txt`, `report.md`).
- **Change:** nothing else.
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`): `docs/classic9-normal-hit-rate/evidence/T03/,docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen** (`GUARD-HEAD`): `core generator player tasks .github AGENTS.md USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/T01 docs/classic9-normal-hit-rate/evidence/T02a docs/classic9-normal-hit-rate/evidence/T02b docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T03'` (it creates `evidence/T03/entry.txt`, the T02b commit;
   task-owned untracked evidence is expected from here on). Then
   `Select-String -Path generator\js\engine\pipeline.js -Pattern 'const GENERATOR_VERSION = 3;'` gives exactly one
   match (else `QUESTION:`).
2. **The heavy invocations, one at a time, each validated before the next.** Run the invocations of `GD-T03`, then
   `MANUAL-T03`, then `VARIANTS-T03`, one at a time with the runner's `-From n -To n` (locked, in `M`), and after
   each one its result gate `check-heavy-result.cjs` (file-only, check-list 4.4 and 4.7). Keep all requests,
   selectors and counts: 22 + 29 + 5 invocations and 317 selected tests; never add `--bail`. From `Q:\git\sudoku`, as
   one async command (expected about 16 minutes, bound 3,901 s of `M`), then read its output until it ends:

   ```powershell
   $ErrorActionPreference = 'Stop'
   cd Q:\git\sudoku
   $manifestPath = 'docs\classic9-normal-hit-rate\manifest\run-manifest.json'
   $ev = 'docs\classic9-normal-hit-rate\evidence\T03'
   $runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
   $check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs'
   $mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
   New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
   $stop = $null
   foreach ($fam in 'GD-T03', 'MANUAL-T03', 'VARIANTS-T03') {
     $invs = @(($mf.families | Where-Object id -eq $fam).invocations)
     for ($k = 1; $k -le $invs.Count -and $null -eq $stop; $k++) {
       $label = $invs[$k - 1].label
       pwsh -NoProfile -File $runner -Manifest $manifestPath -Family $fam -Evidence $ev -From $k -To $k *>> "$ev\console-$fam.txt"
       $run = $LASTEXITCODE
       $line = (node $check "--manifest=$manifestPath" "--family=$fam" "--index=$k" "--out=$ev/validation/$label.json" 2>&1) -join ' '
       $gate = $LASTEXITCODE
       "$fam $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
       if ($run -ne 0) { $stop = "runner exit $run at $fam $k ($label)" }
       elseif ($gate -ne 0 -and $gate -ne 10) { $stop = "gate exit $gate at $fam $k ($label): $line" }
     }
     if ($null -ne $stop) { break }
   }
   if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
   else { 'HEAVY LOOP COMPLETE' }
   ```

   The gate (`--results` record against T01's inventory `evidence/T01/lists/<label>.json`; PA-13) exits 0 when the
   record is complete and every test passed, 10 when it is complete with numerical failures only (`timing`,
   `availability`), 1 for a blocking result (integrity: a missing, unreadable, incomplete, source-unstable,
   bailed or coverage-mismatched record, another time factor, a registration error; `contract`; `skipped`; the S-AV14
   assertion) and 2 for a usage error. Expected: `HEAVY LOOP COMPLETE` and 56 lines in `loop.txt`, each `runner=0`
   with `gate=0` (or `gate=10`).
3. **Stop point SP-1.** If the loop printed `STOP …` (a runner stop, a blocking result, a usage error), send a
   `QUESTION:` with the last line of `loop.txt`, the `validation/<label>.json` of that invocation and the end of its
   console file, and run nothing more: no other heavy invocation and no GP. The S-AV14 assertion failing is such a
   stop (it contradicts the identity of T02b). A permitted test failure (child exit 1) never stops the runner: its
   gate decides.
4. **GP check (locked, in `M`), only after `HEAVY LOOP COMPLETE`.** Run the family `GP-T03` (5 invocations: `perf.js`
   with 50 runs from seed 7000, `--ascii`): classic9 easy, normal and expert, classic6 hard, butterfly normal, flower
   normal, diagonalX normal. Expected runner exit 0. Then run the following self-contained file-only block. Shell
   variables from the completed asynchronous driver do not persist into this command:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T03'
   Select-String -Path "$ev\console-GP-T03.txt" -Pattern ' ok$| MISS$|cells meet their p95 target|^  \S+/\S+: p95' |
     ForEach-Object { $_.Line } | Set-Content -Encoding utf8NoBOM "$ev\gp.txt"
   ```

   Expected in `gp.txt`: seven cell lines (each ending in `ok` or `MISS`) and five summary lines (`3 of 3 cells meet
   their p95 target …`, then `1 of 1 cells meet their p95 target …` four times, when every cell is met), plus one
   `  <variant>/<level>: p95 …` line for each `MISS`. Fewer than seven cell lines is a `QUESTION:`.
5. **Outcomes (file-only).** Run the following self-contained file-only block to write every gate result in loop
   order into `outcomes.txt`, including the count line:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T03'
   $lines = @()
   $n = 0
   foreach ($row in @(Get-Content "$ev\loop.txt" | Where-Object { $_ -notlike 'STOP *' })) {
     $label = ($row -split ' ')[2]
     $v = Get-Content "$ev\validation\$label.json" -Raw | ConvertFrom-Json
     $lines += '{0}: {1} ({2} tests)' -f $label, $v.status, $v.tests
     foreach ($p in @($v.integrity)) { $n++; $lines += "  integrity BLOCKING $p" }
     foreach ($f in @($v.failures)) {
       $n++
       $lines += '  {0}{1} {2} :: {3}' -f $f.cls, $(if ($f.blocking) { ' BLOCKING' } else { '' }), $f.fullName, $f.message
     }
   }
   $lines += "not passed: $n"
   $lines | Set-Content -Encoding utf8NoBOM "$ev\outcomes.txt"
   "not passed: $n"
   ```

6. **Dispositions.** The class of every failure is the gate's, and the developer never decides one:

   | Class | Rule (applied by `check-heavy-result.cjs`, PA-13) | Disposition |
   |---|---|---|
   | integrity | a missing, unreadable, incomplete, source-unstable, bailed or coverage-mismatched record; another time factor; a registration error | blocks: the loop stops (SP-1), `QUESTION:` |
   | `contract` | every failure that is not `timing` or `availability`, whatever the name of its test (uniqueness, givens, solution, floors, proof, band, tier, symmetry, soundness, determinism, warnings, refusals, the word of Wordoku, the definitions and locale packs, and any unexpected exception such as a `TypeError`) | blocks: the loop stops (SP-1), `QUESTION:` (plan T9) |
   | `skipped` | a test whose status is `skip` | blocks: the case has no outcome (plan T9), `QUESTION:` |
   | `availability` | the numerical assertion `expected <x> to be >= <y>` of `hits the requested level in at least 90 % of the puzzles`, the numerical assertion `expected <x> to be <= <y>` of the confusion matrix, the exact error `<variant> <level>: none of <n> puzzles hit it` of a `CV3 <level>` test | a failed numerical result kept as it is (the S-AV14 assertion excepted: it blocks); collected, then one `QUESTION:` (pack-author ruling; the owner decides any waiver) |
   | `timing` | the numerical assertion `expected <x> to be < <y>` (or `<=`) of a `CV6:` or `(median time)` test, Killer's CV6 error `<level>: p95 <n> ms >= <limit> (x<factor>)`, the variants' `CV6 soft` error `<variant> <level> seed <n>: <ms> ms`, and every GP `MISS` | as `availability` (plan B5, N7); record the measured values; never re-run to get a better number |

   When `outcomes.txt` ends with `not passed: 0` and `gp.txt` has no `MISS`, there is nothing to rule on. Otherwise
   send one `QUESTION:` that lists every failure with its class, its full name, its message (and for a `MISS` its p95,
   target and ratio from `gp.txt`), and wait. They stay failed; T03 is accepted only with the rulings (and the
   owner's decisions where a ruling routes one to the owner).
7. `NORM` the console files, `loop.txt`, `outcomes.txt` and `gp.txt`; `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD`
   of Frozen.
8. `report.md`: the entry commit (`entry.txt`); the per-family totals; `loop.txt`, `outcomes.txt` and `gp.txt` copied
   in full; the seconds used per family (`runs.txt`); the rulings received.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/manual/difficulty.test.js` | `digger.generate: classic9 puzzles per level (hit rate, invariants I1-I7, time)` > `normal` > `hits the requested level in at least 90 % of the puzzles` (S-AV14) | classic9 Normal, `SG.rng.create(7000 + i)`, i = 0 to 99, no options | passes: 100 exact of 100 (T02a and T02b identity) |
| same | the 7 other tests of `normal` (I1, I2/I3/I6, I5, technique set, I7, symmetry, median time) | the same batch | pass; the median about 126 ms against `SG.test.timeLimit(150)` = 300 ms on this machine |
| same | the 8 tests of each of `veryEasy`, `easy`, `hard`, `expert`, `master`, `nightmare`, and `is a confusion matrix with its diagonal as the most common cell of every row` | the batches of seeds 7000 to 7099 | pass |
| same | the 14 other describes of the suite (rows `GD-rest-01` to `GD-rest-14`, 89 tests) | as in the suite | pass |
| `killer`, `jigsaw`, `wordoku`, `extra-regions` (manual) | the per-level describes of `MANUAL-T03` (I1 to I7 checks, CV6 p95, and the Wordoku word and symmetry checks) and Killer's CV6 | every offered level, 20 puzzles (8 for hell2) | pass, or a classified failure with a ruling |
| `variants` (manual) | CV0 to CV7 of classic6, samurai, sohei, butterfly and flower | the default volume (no `SG_DEEP`) | pass, or a classified failure with a ruling |
| `generator/tests/perf.js` | the seven GP cells | 50 runs from seed 7000 per cell | `p95 < target` (classic9 easy 2,342 ms, normal 2,627, expert 1,323; classic6 hard 350; butterfly normal 3,000; flower normal 8,000; diagonalX normal 200), or a `MISS` with a ruling |

## Documentation

None in this task: T05 records the results in the closure record.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the loop of step 2: `GD-T03`, `MANUAL-T03`, `VARIANTS-T03` one invocation at a time, each with its gate | `Q:\git\sudoku` | `HEAVY LOOP COMPLETE`; 56 lines in `loop.txt`, each `runner=0` and `gate=0` or `gate=10` | bound 1,351 + 1,318 + 1,232 s of `M` |
| SP-1 | `Q:\git\sudoku` | no `STOP` line in `loop.txt` | at once |
| family `GP-T03` (step 4) | `Q:\git\sudoku` | 5 invocations with exit 0; seven cell lines in `gp.txt` | bound 267 s |
| the outcomes of step 5 | `Q:\git\sudoku` | `not passed: 0` and no `MISS`, or one `QUESTION:` (step 6) | 2 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty | 1 min |

## Stop points and questions

- SP-1 (step 3): any `STOP` of the loop (a runner stop such as an overrun, a kill at 540 s, a missing receipt or no
  slot; a blocking gate result: integrity, `contract`, `skipped`, the S-AV14 assertion; a usage error) is a
  `QUESTION:` at once, with nothing more run (no GP); never re-run an invocation.
- Step 6: one `QUESTION:` for all numerical failures and misses; T03 is accepted only after the pack author's rulings
  (and the owner's decisions where a ruling routes one to the owner).
- Send `QUESTION:` (check-list 4.1) on anything else the task does not settle. Never decide it yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03-B01 | S-AV14 is fixed: the manual Normal batch hits its level in at least 90 of 100 puzzles with the test unchanged (plan B1) | `GD-normal` and its gate (`pass` or numerical only, never the S-AV14 failure) | `evidence/T03/gd/GD-normal.json`, `validation/C9N-T03-GD-normal.json`, `outcomes.txt` |
| T03-B02 | Every returned puzzle of the heavy checks is valid and unique with a sound, complete proof; a miss keeps its honest warnings (plan B4) | the contract tests of every family | `outcomes.txt` |
| T03-B03 | The seven GP cells have complete 50-run records against their targets; a miss is reported with its numbers, never hidden (plan B5) | `GP-T03` | `console-GP-T03.txt`, `gp.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03-T01 | The 146 tests of the manual difficulty suite have complete, inventory-equal outcomes; the GD batches of the seven offered levels and the confusion matrix pass, the Normal median check included (plan T8) | the gates of `GD-T03`, step 5 | `gd/*.json`, `validation/`, `outcomes.txt` |
| T03-T02 | Every selected manual case has a complete retained outcome (complete, source-stable, the inventory's tests exactly) and every failure its class and ruling (plan T9) | the gates of `MANUAL-T03` and `VARIANTS-T03`, steps 5 and 6 | `manual/*.json`, `variants/*.json`, `validation/`, `outcomes.txt`, `report.md` |
| T03-T03 | Only the evidence changed; every run is in `M` and in `runs.txt` | `SCOPE`, `GUARD-HEAD`; `runs.txt` | `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green (no test is added; every heavy outcome recorded, and every failure ruled)
- [ ] Documents updated (each language): none in this task
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed (evidence only); per family: invocations, exits,
seconds used; `loop.txt`, `outcomes.txt` and `gp.txt` in full; each AC row with its evidence; questions and
rulings; deviations; named items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T21:39:18+07:00 (dispatch; first call), end 2026-11-29T21:57:24+07:00 (acceptance), duration about 18 min (developer 21:39-21:55) |
| Waiting for rulings | 0 |
| Agent id, model | 83154454-9ee4-486b-ad56-9e6e8df94dc2, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 21 calls; input 1,366,598, output 14,810, cache-read 1,279,445 |
| AI credits | 49.39 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `outcomes.txt` ends `not passed: 0`; `loop.txt` 56 of 56 lines `runner=0 gate=0`, no STOP; `gd/GD-normal.json` 8 of 8 passed, the S-AV14 assertion `hits the requested level in at least 90 % of the puzzles` status pass (the exact count, 100 of 100 on seeds 7000-7099 with default options, is IDENT-T02b of T02b); `gp.txt` 7 of 7 cells ok; SCOPE `scope ok: 123 paths`; FMT `format ok: 123 files`; production, tests, tasks and guides unchanged |
| Commit | this commit (`classic9-normal-hit-rate T03: Heavy validation`) |
| Issues and named items | N7 recorded raw as passed (Normal median check); the heavy-suite record keeps only the pass status of the hit-rate assertion, not the count |
