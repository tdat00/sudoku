# T01: Priced run manifest

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final at `009920c3`) §8 P0, §4.5, §5.1 Q-c9n-2 (a) |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `009920c3` |
| Depends on | the Final plan and the pack-input commit (check-list 4.3); nothing runs before this task |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.25 h; machine 0 min in `M` (file-only: no puzzle is generated; about 2 min of `--list-tests` and about 2 min of the pack author's self-tests) |

## Goal

Write the priced run manifest of every timed, heavy and recording command that the pack will run, so that the owner
approves one known cost before any of them starts, and every command is checked before the approval: its families,
argv, working folders, exit codes and bounds, and the selectors of the heavy tests.

## Authority and fixed points

- Plan §8 P0: "task pack and priced run manifest approved, each invocation below 540 s; no timed, heavy or recording
  run before the manifest approval". §4.5 (the 135-cell qualification, the 7-cell GP check), §5.1 Q-c9n-2 (a).
- Check-list 4.4 and 4.5 (the runner, the manifest, the approval), PA-8 (bound rule, references, pooled gate).
- The builder `O/pack-tools/build-manifest.cjs`, the runner `O/pack-tools/run-family.ps1`, the two result checkers and
  their self-tests (check-list 4.7, PA-13 to PA-15) are the pack author's tools: run them, never edit them; a missing
  or failing one is a `QUESTION:`. The manifest is built, never written by hand.
- Must not change: any file outside the Allowlist (no production file, test, fixture, guide or task file).

## Scope

- **Create:** `docs/classic9-normal-hit-rate/manifest/run-manifest.json`,
  `docs/classic9-normal-hit-rate/manifest/run-manifest.md`, `docs/classic9-normal-hit-rate/evidence/T01/`
  (`entry.txt`, `build.txt`, `dry-run.txt`, `lists/`, `lists.txt`, `argv.txt`, `selftest/`, `selftest-*.txt`,
  `report.md`).
- **Change:** nothing.
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`): `docs/classic9-normal-hit-rate/manifest/,docs/classic9-normal-hit-rate/evidence/T01/`.
- **Frozen** (`GUARD-HEAD`): `core generator player tasks .github AGENTS.md README.md USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md docs/classic9-normal-hit-rate/plan.md docs/classic9-normal-hit-rate/report.md docs/classic9-normal-hit-rate/clarifications.md docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T01'` (it creates `evidence/T01/entry.txt`; use that value in the
   final report). Then, from `Q:\git\sudoku`: `git --no-pager diff --stat 009920c3 HEAD -- core generator player` must
   be empty, else stop with a `QUESTION:`. Task-owned untracked evidence is expected from here on.
2. Build, from `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-manifest.cjs --out=docs/classic9-normal-hit-rate/manifest *> docs/classic9-normal-hit-rate/evidence/T01/build.txt
   "exit=$LASTEXITCODE"
   ```

   Expected: `exit=0` and `build.txt` holding exactly the line
   `MANIFEST 22 families, 285 invocations, locked bound 17324 s, file-only bound 1020 s, total 18344 s`.
   Any other line is a `QUESTION:` (its inputs R1 to R3 changed); do not build again.
3. Dry run of every family (no command runs, no lock is taken), from `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $fams = 'H520-T02a','H520-T02a-merge','IDENT-T02a','IDENT-T02b','H520-T02b','H520-T02b-check','H520-T02b-update',
     'H520-T02b-recheck','WIRE-T02b','WIRE-T02b-check','WIRE-T02b-write','WIRE-T02b-recheck','GOLD-T02b',
     'GOLD-T02b-check','GD-T03','MANUAL-T03','VARIANTS-T03','GP-T03','Q-T04','Q-T04-merge','VERIFY-T02a','VERIFY-T02b'
   foreach ($f in $fams) {
     pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1 `
       -Manifest docs\classic9-normal-hit-rate\manifest\run-manifest.json -Family $f `
       -Evidence docs\classic9-normal-hit-rate\evidence\T01 -DryRun *>> docs\classic9-normal-hit-rate\evidence\T01\dry-run.txt
     if ($LASTEXITCODE -ne 0) { throw "dry run of $f exit $LASTEXITCODE" }
   }
   ```

   Expected: no throw; `dry-run.txt` ends each family with `FAMILY <id>: <n> invocation(s) planned (dry run); used
   0.0 s of <bound> s`, with `<n>` = 26, 1, 3, 2, 26, 1, 1, 1, 5, 1, 1, 1, 14, 1, 22, 29, 5, 5, 135, 1, 1, 3 in the
   order above. The dry run writes no `runs.txt` and no ledger.
4. Argv check (file-only), from `Q:\git\sudoku`: every first argv element exists relative to its family's folder:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $m = Get-Content docs\classic9-normal-hit-rate\manifest\run-manifest.json -Raw | ConvertFrom-Json
   $bad = 0
   foreach ($f in $m.families) { foreach ($i in $f.invocations) {
     $dir = if ($f.cwd -eq '.') { 'Q:\git\sudoku' } else { Join-Path 'Q:\git\sudoku' $f.cwd }
     if (-not (Test-Path (Join-Path $dir $i.argv[0]))) { "missing: $($f.id) $($i.label) $($i.argv[0])"; $bad++ }
     if (-not ($i.boundSeconds -gt 0 -and $i.boundSeconds -lt 540)) { "not below 540: $($i.label)"; $bad++ } } }
   "argv check: $bad problems" | Tee-Object docs\classic9-normal-hit-rate\evidence\T01\argv.txt
   ```

   Expected: `argv check: 0 problems`.
5. Selector check (file-only: `--list-tests` registers the tests and runs none), from `Q:\git\sudoku\generator`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku\generator
   $m = Get-Content ..\docs\classic9-normal-hit-rate\manifest\run-manifest.json -Raw | ConvertFrom-Json
   $rows = @()
   foreach ($id in 'GD-T03','MANUAL-T03','VARIANTS-T03') {
     $f = $m.families | Where-Object id -eq $id
     foreach ($i in $f.invocations) {
       $sel = @($i.argv | Where-Object { $_ -match '^--(suite|filter|exact)=' })
       $file = "../docs/classic9-normal-hit-rate/evidence/T01/lists/$($i.label).json"
       $null = & node tests/node-runner.js @sel "--list-tests=$file" 2>&1
       $j = Get-Content $file -Raw | ConvertFrom-Json
       $rows += "{0} {1}" -f $i.label, $j.tests.Count } }
   $rows | Set-Content -Encoding utf8NoBOM ..\docs\classic9-normal-hit-rate\evidence\T01\lists.txt
   ```

   Expected `lists.txt` (56 lines, in this order): GD-normal, GD-veryEasy, GD-easy, GD-hard, GD-expert, GD-master,
   GD-nightmare 8 each; GD-confusion 1; GD-rest-01 to GD-rest-14: 4, 8, 4, 6, 9, 15, 4, 7, 2, 7, 10, 5, 5, 3;
   killer-veryEasy, killer-easy, killer-normal, killer-cv6 1 each; jigsaw-veryEasy, -easy, -normal, -hard, -master,
   -nightmare, -hell2 4 each; wordoku-veryEasy, -easy, -hard, -expert, -master, -nightmare 6 each;
   extra-regions-diagonalX-veryEasy, -normal, -hard, -master, -nightmare, -hell2 and the same six of hyper 3 each;
   variants-classic6 10, variants-samurai 14, variants-sohei 15, variants-butterfly 15, variants-flower 13 (each line
   is `C9N-T03-<name> <count>`). A count of 0 or a different count is a `QUESTION:`.
6. Self-tests of the pack author's tools (file and process checks only: fake commands, no puzzle, no lock), from
   `Q:\git\sudoku`:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T01'
   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\runner-selftest.ps1 `
     -Out "$ev\selftest\runner" *> "$ev\selftest-runner.txt"
   "runner exit=$LASTEXITCODE"
   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/selftest/heavy-selftest.cjs `
     --out=docs/classic9-normal-hit-rate/evidence/T01/selftest/heavy *> "$ev\selftest-heavy.txt"
   "heavy exit=$LASTEXITCODE"
   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/selftest/qual-selftest.cjs `
     --out=docs/classic9-normal-hit-rate/evidence/T01/selftest/qual *> "$ev\selftest-qual.txt"
   "qual exit=$LASTEXITCODE"
   ```

   Expected: the three exits 0 and the last lines `RUNNER SELFTEST 32 passed, 0 failed`,
   `HEAVY SELFTEST 30 passed, 0 failed` and `QUALIFICATION SELFTEST 17 passed, 0 failed`. A failed observation is a
   `QUESTION:` (the tool is the pack author's; never repair it).
7. `NORM` `docs/classic9-normal-hit-rate/evidence/T01/build.txt`, `dry-run.txt`, `argv.txt`, `lists.txt` and the three
   `selftest-*.txt`; then `FMT`, `SCOPE` with the Allowlist and `GUARD-HEAD` of Frozen.
8. Write `docs/classic9-normal-hit-rate/evidence/T01/report.md`: the entry commit (`entry.txt`); the build line; the
   table of `run-manifest.md` (copied); the dry-run, selector and self-test results; and, last, the request: "The
   owner approves `docs/classic9-normal-hit-rate/manifest/run-manifest.json` (22 families, 285 invocations, total
   bound 18,344 s; expected about 1.85 h of machine time for the manifest families, plus the explicitly separate quick
   sets and the orchestration and waits of the tasks) before T02a runs any family; the orchestrator records it as`
   `approval: { status: 'approved', owner: 'tdat00', messageId, approvedAt }`."

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| — | no new test | the manifest is checked by steps 2 to 5, the pack author's tools by step 6 | as stated there |

## Documentation

`run-manifest.md` (written by the builder) is the owner's summary. No guide changes.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the build of step 2 | `Q:\git\sudoku` | `exit=0`; the `MANIFEST` line of step 2 | 1 min |
| the dry runs of step 3 | `Q:\git\sudoku` | no throw; 22 `FAMILY` lines with the counts of step 3 | 3 min |
| the argv check of step 4 | `Q:\git\sudoku` | `argv check: 0 problems` | 1 min |
| the selector check of step 5 | `Q:\git\sudoku\generator` | the 56 counts of step 5 | 5 min |
| the self-tests of step 6 | `Q:\git\sudoku` | the three `SELFTEST` lines of step 6, each exit 0 | 5 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok`; `scope ok`; both empty | 1 min |

## Stop points and questions

- Stop and send a `QUESTION:` when the task entry is not clean, or the build line, a dry-run count, the argv check, a
  selector count or a self-test differs from this task.
- **Stop at the end.** The orchestrator sends `run-manifest.md` to the owner; nothing in `M` runs before the approval
  is recorded in `M` (`approval: { status: 'approved', owner, messageId, approvedAt }`, check-list 4.5), by the
  orchestrator, not by the developer.
- Send `QUESTION:` (check-list 4.1) on anything else that the task does not settle. Never decide it yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T01-B01 | The owner can approve one priced manifest that covers every timed, heavy and recording run of the pack before any of them starts | `run-manifest.md` with the totals and the families | `docs/classic9-normal-hit-rate/manifest/run-manifest.md`, `evidence/T01/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T01-T01 | The manifest is the builder's output with the expected totals | the build line of step 2 | `evidence/T01/build.txt` |
| T01-T02 | Every family plans in the runner; every argv names an existing script; every bound strictly below 540 s | steps 3 and 4 | `evidence/T01/dry-run.txt`, `argv.txt` |
| T01-T03 | Every heavy selector selects the expected tests | step 5 | `evidence/T01/lists.txt`, `lists/` |
| T01-T04 | Nothing outside the Allowlist changed | `SCOPE`, `GUARD-HEAD` | `report.md` |
| T01-T05 | The committed runner and result checkers behave as specified before any family runs (check-list 4.4, PA-13 to PA-15) | step 6 | `evidence/T01/selftest-*.txt`, `selftest/` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done; nothing outside the scope changed (guard output)
- [ ] Tests added and green, full gate green (no test in this task: the checks of steps 2 to 6 are green)
- [ ] Documents updated (each language): none needed
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed; gate results with numbers (the build line, the 22
dry-run counts, the argv check, the 56 selector counts, the three self-test lines, `FMT`, `SCOPE`, `GUARD-HEAD`); each AC
row with its evidence; questions and rulings; deviations; named items for later.

## Execution log (filled by the orchestrator, not by the developer)

| Field | Value |
|---|---|
| Start, end, duration | start 2026-11-29T19:37:46+07:00 (dispatch; first call), end 2026-11-29T19:42:02+07:00 (acceptance), duration about 10 min (developer 19:37:55-19:40:30) |
| Waiting for rulings | 0 |
| Agent id, model | 49495854-5a1d-4286-b5ca-ce4a502f464e, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 15 calls; input 821,464, output 10,598, cache-read 756,133 |
| AI credits | 34.49 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | FMT ormat ok: 360 files; SCOPE scope ok: 360 paths; GUARD-HEAD both outputs empty; build.txt MANIFEST 22 families, 285 invocations, locked bound 17324 s, file-only bound 1020 s, total 18344 s; argv.txt rgv check: 0 problems |
| Commit | this commit (classic9-normal-hit-rate T01: Priced run manifest) |
| Issues and named items | none new; the manifest approval is pending (owner, check-list 4.5) |
