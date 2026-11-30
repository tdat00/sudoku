# T06 after the answer to Q-c9n-pub-1: the prepared changes

- **Author:** SA-Opus (pack author), 2026-11-30; for SA-Astra's review and the orchestrator.
- **Status:** applied on 2026-11-30. The owner answered "Q-c9n-pub-1 a" (Discord message 1576794152044208269, 09:57
  +07:00); the question message included the priced package (7 invocations, bound 365 s, the orchestrator's addendum,
  message 1576791177578029100), so the answer also approved the amendment. Section 1 is applied to T06, the plan and
  the check-list; the amendment is built at `docs/classic9-normal-hit-rate/manifest/amendment-t06/` (byte-equal to this
  folder's draft). Sections 2 and 3 are not applied. The orchestrator records the approval with
  `record-approval.ps1` (1.2, step 3).
- **Labels:** [V] verified by a file-only check or a run named here; [A] an assessment.

## 1. Answer (a): the newly registered manual tests run once, before acceptance

### 1.1 The package [V]

The family `MANUAL-T06` of the amendment `manifest/run-manifest.json` (this folder; built by
`O/pack-tools/build-amendment-t06.cjs`). It has seven locked invocations from `generator`, each permitting exit 0 and 1.
Together they select the 17 manual tests that T06's edits register (`O/pack-precheck/t06/inventory-diff.txt`: 17
added, 1 removed, the old Wordoku refusal title).

| # | Invocation | Selection | Tests | Reference s | Bound s |
|---:|---|---|---:|---:|---:|
| 1 | C9N-T06-extra-regions-diagonalX-easy | `--suite=extra-regions` `--filter=> diagonalX easy: 20 puzzles >` | 3 (I1-I3, I5/I6, CV6 200 ms) | 6.201 | 40 |
| 2 | C9N-T06-jigsaw-expert | `--suite=jigsaw` `--filter=> expert: 20 puzzles >` | 4 (I1-I3, I5/I6 with at least 18 of 20 exact, I7, CV6 900 ms) | 73.157 | 140 |
| 3 | C9N-T06-wordoku-normal | `--suite=wordoku` `--filter=> normal: 20 puzzles >` | 6 (I1-I3, the word, the solve, I5/I6 with at least 18 of 20 exact, symmetry, CV6 250 ms) | 7.900 | 42 |
| 4 | C9N-T06-variants-diagonalX-easy | `--suite=variants` `--filter=> variants: diagonalX > CV3 easy:` | 1 (3 puzzles, seeds 1-3) | 0.930 | 32 |
| 5 | C9N-T06-variants-jigsaw9-expert | `--suite=variants` `--filter=> variants: jigsaw9 > CV3 expert:` | 1 | 10.973 | 47 |
| 6 | C9N-T06-variants-wordoku-normal | `--suite=variants` `--filter=> variants: wordoku > CV3 normal:` | 1 | 1.185 | 32 |
| 7 | C9N-T06-wordoku-refusal | `--suite=wordoku` `--exact=wordoku > wordoku: variant definition and model (CV1, CV2) > refuses every level that the final qualification does not offer: hell1 and hell2` | 1 (no puzzle) | 1.000 | 32 |

The totals are 7 invocations, a locked bound of 365 s (6.1 min) and references adding up to 101.3 s.

- **Rule:** the bound rule of the approved manifest, `ceil(1.5 x ref + 30)` below 540 s, taken from
  `build-manifest.cjs` (`rules`).
- **References:** C x count x the T04 mean request time of the cell. C = 1.252 is the largest ratio of the actual
  seconds of MANUAL-T03 to that estimate, among its nine selections of at least 5 s, rounded to three decimals by the
  builder; `calibration.txt` keeps the full precision, hence its Jigsaw reference 73.168 s against the manifest's
  73.157 s (the integer bounds agree). Each bound covers C times the bootstrap p99.9 of the 20-request sum; the
  tightest is Jigsaw Expert, 140 s against 123.1 s. Transferring C to new populations remains an estimate, not proof.
- **Why seven invocations and not three CV6 tests:** the per-level cases reuse the same 20 generated puzzles, so
  adding them does not add generation requests (69 in all; 60 for CV6 alone). They do add uniqueness solves,
  re-ratings and, for Jigsaw, collected-step soundness checks. The references use a transfer factor calibrated on
  whole per-level groups, so they estimate that work. They are newly active assertions too. The three `CV3` tests
  add about 13 s of reference, and the refusal 1 s. A narrower variant is in 1.6.
- **Verified file-only:**
  - `preflight.txt`: with the 55 edits the selections give 3, 4, 6, 1, 1, 1, 1 tests; without them none (no file,
    exit 1).
  - `dry-run.txt`: the runner's dry run with this manifest; its refusal before any process while `approval` is null;
    the gate before any run reports the missing record.
  - `gate-sim.txt`: the gate on synthetic records from the seven inventories:
    - every test passing gives exit 0;
    - a failing CV6 test is `timing`, exit 10;
    - the Jigsaw per-level hit rate is `contract`, exit 1, with no integrity problem;
    - a CV3 level without a hit is `availability`, exit 10;
    - an incomplete record is an integrity problem, exit 1.
  - `main-unchanged.txt`: the approved manifest is unchanged.

### 1.2 Before the dispatch (orchestrator and owner)

1. Build the amendment where the tasks read it (file-only):
   `cd Q:\git\sudoku; node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-amendment-t06.cjs --out=docs/classic9-normal-hit-rate/manifest/amendment-t06`.
   Expected: `AMENDMENT 1 family, 7 invocations, locked bound 365 s, reference 101.3 s (C 1.252), json sha256
   ef33933ba6ff4b2e0a12956184bc6bc7eefaadf43f451464394c894ef6589fce`, the bytes of this folder's draft. Another value
   means that R5, R6 or the approved manifest changed: stop and ask the pack author. **Done by the pack author on
   2026-11-30**, with that line; both files equal the draft.
2. Send `amendment-t06/run-manifest.md` to the owner. The owner approves the amendment: 7 invocations, 365 s bound.
   An answer (a) to Q-c9n-pub-1 that names these numbers is that approval; otherwise ask for it. **Given**: the
   question message stated the package (7 invocations, 365 s), and the answer was "Q-c9n-pub-1 a".
3. Record the approval in `amendment-t06/run-manifest.json`. The runner refuses any other value. The tool
   `record-approval.ps1` (this folder) does it and checks it with the runner's own rule:
   `pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\record-approval.ps1 docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json`.
   - It replaces the line ` "approval": null` with the object below, in the format of the approved main manifest
     (one-space indentation, CRLF, `messageId` a string):

     ```text
      "approval": {
       "status": "approved",
       "owner": "tdat00",
       "messageId": "1576794152044208269",
       "approvedAt": "2026-11-30T02:57:01.266Z"
      }
     ```

   - Expected: `approval accepted by the runner's rule: True (…)`. It was tested on a copy (`approval-check.txt`).
4. Commit the amendment with the reissued T06 and the plan and check-list changes of 1.3 to 1.5. This is the
   pack-input commit: its subject must not start with `classic9-normal-hit-rate T0`.

### 1.3 The changes to T06

`MA` below is `docs/classic9-normal-hit-rate/manifest/amendment-t06/run-manifest.json`.

**Header**

- **Depends on:** add "the owner's answer (a) to Q-c9n-pub-1 (Discord `<id>`) and the approved amendment `MA`".
- **Estimate:** "developer 2.5 h; machine about 2 min in `MA` (the family `MANUAL-T06`: 7 invocations, references
  101 s, bound 365 s), plus the quick sets (about 10 min, not locked) and the focused suites (about 2 min)".

**Goal:** append "Before acceptance, the 17 manual tests that the publication registers for the three cells run once,
in the family `MANUAL-T06` of the owner-approved amendment (Q-c9n-pub-1 (a)); their outcomes are kept as they are."

**Authority and fixed points**

- In the first bullet, replace "Whether the manual tests … this version of the task runs no manual suite." with:
  "The owner answered Q-c9n-pub-1 (a) (Discord `<id>`). The 17 manual tests that the publication registers for the
  three cells run once, in the family `MANUAL-T06` of `MA`, after the edits and before acceptance. Never another
  manual test, and never `--manual` or `--all`."
- Add the bullet:
  "`MA` (approved; `amends` the manifest of T01) and its family `MANUAL-T06`: 7 locked invocations with literal argv,
  bounds 40, 140, 42, 32, 47, 32 and 32 s, permitted exits 0 and 1.
  - The runner is `O/pack-tools/run-family.ps1 -Manifest MA`, with the guarantees of check-list 4.4 and the same
    ledger `docs/classic9-normal-hit-rate/evidence/allowance.json`.
  - The gate is `O/pack-tools/check-heavy-result.cjs --manifest=MA --lists=docs/classic9-normal-hit-rate/evidence/T06/lists`,
    with the classes of PA-13.
  - The pack author's pre-check is `O/pack-precheck/t06/option-a/` (preflight, dry run, gate simulation)."

**Scope**

- **Create:** add `lists/`, `lists.txt`, `manual/`, `validation/`, `console-MANUAL-T06.txt`, `loop.txt`,
  `outcomes.txt` and `runs.txt`.
- **Allowlist:** add `docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen:** add `docs/classic9-normal-hit-rate/manifest`.

**Step 5:** replace "Never run a manual suite (no `--suite=` naming one, no `--manual`, no `--all`)." with "Never run
a manual suite outside the family `MANUAL-T06` of step 11 (no other `--suite=` naming one, no `--manual`, no `--all`)."

**New steps.** Insert three steps after step 9 and renumber the rest: old 10 becomes 13, 11 becomes 14, 12 becomes 15,
13 becomes 16 and 14 becomes 17. In the new step 16, `NORM` also covers `lists.txt`, `loop.txt`, `outcomes.txt` and
`console-MANUAL-T06.txt`.

10. **The selector preflight (file-only: `--list-tests` registers the tests and runs none).** In one call:

    ```powershell
    $ErrorActionPreference = 'Stop'
    Set-Location Q:\git\sudoku\generator
    $m = Get-Content ..\docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json -Raw | ConvertFrom-Json
    $f = $m.families | Where-Object id -eq 'MANUAL-T06'
    $rows = @()
    foreach ($i in $f.invocations) {
      $sel = @($i.argv | Where-Object { $_ -match '^--(suite|filter|exact)=' })
      $file = "../docs/classic9-normal-hit-rate/evidence/T06/lists/$($i.label).json"
      $null = & node tests/node-runner.js @sel "--list-tests=$file" 2>&1
      $j = Get-Content $file -Raw | ConvertFrom-Json
      $rows += '{0} {1}' -f $i.label, @($j.tests).Count
    }
    $rows | Set-Content -Encoding utf8NoBOM ..\docs\classic9-normal-hit-rate\evidence\T06\lists.txt
    Get-Content ..\docs\classic9-normal-hit-rate\evidence\T06\lists.txt
    ```

    Expected `lists.txt`, seven lines in this order:
    - `C9N-T06-extra-regions-diagonalX-easy 3`
    - `C9N-T06-jigsaw-expert 4`
    - `C9N-T06-wordoku-normal 6`
    - `C9N-T06-variants-diagonalX-easy 1`
    - `C9N-T06-variants-jigsaw9-expert 1`
    - `C9N-T06-variants-wordoku-normal 1`
    - `C9N-T06-wordoku-refusal 1`

    A throw (a selection without a test writes no file) or another count is a `QUESTION:`.
11. **The family `MANUAL-T06` (locked, in `MA`), one invocation at a time, each followed by its gate.** Run one
    invocation at a time and validate its result before the next. Only the known gate exits 0, 1 and 10, with a
    readable, matching validation record and no integrity problem, permit diagnostic collection to continue within
    these seven approved invocations. Exit 1 retains its blocking meaning for acceptance; it is not treated as
    numerical-only. A runner stop, any other gate exit (including 2 or 3), an unreadable or mismatched validation
    record or an integrity problem stops the sequence at SP-1. No invocation is retried. Run it as one async command
    (expected about 2 minutes, bound 365 s of `MA`), then read its output until it ends:

    ```powershell
    $ErrorActionPreference = 'Stop'
    Set-Location Q:\git\sudoku
    $manifestPath = 'docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json'
    $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
    $runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
    $check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs'
    $fam = 'MANUAL-T06'
    $mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
    $invs = @(($mf.families | Where-Object id -eq $fam).invocations)
    New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
    $stop = $null
    for ($k = 1; $k -le $invs.Count -and $null -eq $stop; $k++) {
      $label = $invs[$k - 1].label
      pwsh -NoProfile -File $runner -Manifest $manifestPath -Family $fam -Evidence $ev -From $k -To $k *>> "$ev\console-$fam.txt"
      $run = $LASTEXITCODE
      $out = "$ev\validation\$label.json"
      $line = (node $check "--manifest=$manifestPath" "--family=$fam" "--index=$k" "--lists=$ev\lists" "--out=$out" 2>&1) -join ' '
      $gate = $LASTEXITCODE
      "$fam $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
      if ($run -ne 0) { $stop = "runner exit $run at $fam $k ($label)" }
      elseif ($gate -notin @(0, 1, 10)) { $stop = "gate exit $gate at $fam $k ($label): $line" }
      else {
        try {
          $v = Get-Content $out -Raw | ConvertFrom-Json
          if ($null -eq $v -or $v.exit -ne $gate) { $stop = "gate receipt mismatch at $fam $k ($label)" }
          elseif (@($v.integrity).Count -gt 0) { $stop = "integrity at $fam $k ($label): $line" }
        } catch { $stop = "unreadable validation at $fam $k ($label): $_" }
      }
    }
    if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
    else { 'MANUAL LOOP COMPLETE' }
    ```

    The gate exits 0 when the record is complete and every test passed, 10 when it is complete with numerical
    failures only (`timing`, `availability`), 1 for a blocking result and 2 for a usage error (PA-13); its validation
    record repeats that exit in its field `exit`. Expected: `MANUAL LOOP COMPLETE` and seven lines in `loop.txt`, each
    `runner=0` with `gate=0`, `gate=10` or `gate=1`. `MANUAL LOOP COMPLETE` describes collection, not a passing gate:
    seven complete records can still contain blocking failures, and SP-2 applies to every failed or skipped case. A
    `STOP …` is stop point SP-1. After SP-1, a pack-author ruling may provide an explicit continuation range of
    **unused** invocations under the approved allowance; never restart at invocation 1 after a partial run and never
    overwrite an outcome.
12. **Outcomes (file-only), only after `MANUAL LOOP COMPLETE`** (after a `STOP`, SP-1 applies and this step waits for
    the ruling). In one call:

    ```powershell
    $ErrorActionPreference = 'Stop'
    Set-Location Q:\git\sudoku
    $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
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

    Dispositions:
    - **`not passed: 0`:** nothing to rule on; go on with step 13.
    - **Any other count:** stop point SP-2. Send one `QUESTION:` that lists every line of `outcomes.txt` that is not a
      pass (class, full name, message), and wait for the rulings and dispositions that the pack author routes.
    - Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance. An ambiguous I5 failure
      first needs the pack author's classification ruling. A verified numerical availability/timing failure may receive
      the owner's disposition under the existing plan; an actual violation of the fixed correctness criteria is not
      accepted merely as an N13 named item under this approval.
    - Never re-run an invocation, and never change a budget, a threshold, a test or a published list to make a check
      pass.
    - The quick sets of step 13 run only after the dispositions.

**Tests:** add one row per invocation of `MANUAL-T06`:

| Test file | Case name | Input | Expected |
|---|---|---|---|
| the manual suite named | its tests as listed in `lists/<label>.json` | the selection in `MA` | an outcome for every listed test; a pass or a failure kept with its class |

**Commands and gates:** add three rows:

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the preflight of step 10 | generator | the seven lines of `lists.txt` | 1 min |
| the loop of step 11 | `Q:\git\sudoku` | `MANUAL LOOP COMPLETE`, seven lines in `loop.txt` | bound 365 s of `MA` |
| the outcomes of step 12 | `Q:\git\sudoku` | `not passed: <n>` | 1 min |

**Stop points:** add:
- **SP-1:** a `STOP` line of step 11: a runner stop, a gate exit other than 0, 1 and 10 (including 2 or 3), an
  unreadable or mismatched validation record, or an integrity problem. No invocation is retried; a continuation of
  unused invocations needs an explicit pack-author ruling (never restart at invocation 1, never overwrite an outcome).
- **SP-2:** `not passed` above 0 in step 12 (every failed or skipped case).

For both, send a `QUESTION:` with the last line of `loop.txt` or the lines of `outcomes.txt`, the
`validation/<label>.json` concerned and the end of `console-MANUAL-T06.txt`, and run nothing more.

**Acceptance criteria:**
- Add **T06-T06**: "Each of the 17 newly registered manual tests of the three cells has a complete retained outcome.
  Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; an ambiguous I5 failure
  first has the pack author's classification ruling; a verified numerical availability/timing failure has the owner's
  disposition. No budget, threshold, test or published list was changed to obtain a pass." Verified by steps 10 to 12;
  evidence `lists.txt`, `loop.txt`, `validation/`, `outcomes.txt`, `runs.txt`.
- In **T06-T05**, replace "no manual suite runs in this task" with "the manual suites run only in `MANUAL-T06`".

**Checklist:** replace "the renamed manual Wordoku refusal test is not run here" with "the 17 newly registered manual
tests ran once in `MANUAL-T06` (`outcomes.txt`)".

### 1.4 The changes to the plan

- 5.1 gets the row "Q-c9n-pub-1 | (a): the 17 newly registered manual tests of the three cells run once, in
  `MANUAL-T06`, before T06 acceptance; amendment approved (365 s) | owner | <date> | question `review-2.md` §3,
  answer `<id>`".
- D12 is unchanged. D13 becomes: "No recorder refresh. The validation package of T06 is the family `MANUAL-T06` of
  the approved amendment (Q-c9n-pub-1 (a))."
- In D14, §2, P5 and N13, replace "Manual execution and the N13 disposition are pending …" with: "The 17 newly
  registered manual tests run once in `MANUAL-T06` before T06 acceptance (Q-c9n-pub-1 (a)). Correctness failures
  block acceptance; a verified numerical failure gets the owner's disposition. Budgets change only on the owner's
  authorization." (Review 2, second pass, A1: the first wording, "Each failure keeps its class and gets the owner's
  disposition", is refined so that an approval of diagnostic collection is no waiver of the correctness criteria.)
- The line "Amendment status" is removed when both architects accept (plan Final again).

### 1.5 The changes to the check-list

- **Register:** a row for Q-c9n-pub-1 (a).
- **Traceability:** the rows of D13, D14 and N13 point to T06 steps 10 to 12.
- **4.3:** the pack-input commit adds `MA`.
- **4.7:** a row for `MA`.
- **N13:** routed to "T06 (`MANUAL-T06`), then the owner's dispositions".

### 1.6 Narrower variant (only if the owner asks for the CV6 checks alone; not selected)

Invocations 1 to 3 use `--exact=<the full name of the CV6 test>` instead of their `--filter`; invocations 4 to 7 are
dropped. The full names are the three `CV6:` lines of `inventory-diff.txt`. The bounds stay 40, 140 and 42 s, for a
total bound of 222 s, and 60 generation requests instead of 69. CV6-only keeps the same conservative forecasts; it is
not an assertion of an identical total runtime. The I1 to I7 tests and the three `CV3` tests would then stay
unverified (N13). The owner selected the seven-invocation package and its 365 s amendment: this variant is never
substituted for it, and no selector is added.

### 1.7 Conditional empirical-resampling assessment [A]

This is an assessment from the T04 record, not a forecast (`outcome-assessment.txt`: 100,000 resamplings of the 40
requests per cell). The manual corpora use other seeds and run serially.

| Cell | CV6 limit (budget x 2) | T04 requests at or above it | Fraction of surrogate resamples failing the statistic | Per-level hit rate |
|---|---|---|---|---|
| diagonalX easy (19th of 20) | 400 ms | 7 of 40 | about 0.89 | none per level |
| jigsaw9 expert (20th of 20) | 1,800 ms | 25 of 40 | about 1.00 | at least 18 of 20 exact in about 0.68 of binomial draws at the T04 rate (36 of 40) |
| wordoku normal (19th of 20) | 500 ms | 11 of 40 | about 0.99 | at least 18 of 20 exact at the T04 rate (40 of 40); 40 of 40 does not establish a probability of 1 for the distinct manual population |

These fractions describe resampling the T04 requests under the script's assumptions, not calibrated failure
probabilities for the fixed manual seeds, trace/options and host conditions. They support investigating the risk; they
do not prove a future outcome or a bound. The actual tests decide their own results. Whatever they are, each failure
gets its required disposition before T06 can be accepted:
- a correctness, soundness, uniqueness, skipped-case or integrity problem blocks acceptance, and an ambiguous I5
  failure first needs the pack author's classification ruling;
- a verified numerical (timing or availability) failure gets the owner's disposition: keep it failed as a named item,
  align the retained budget (a separate authorized change, D12) or withdraw the level from this publication (a change
  of N4's scope).

### 1.8 Applied on 2026-11-30, with these additions

The changes of 1.3 to 1.5 are applied as written. These additions were found while applying them:

- **T06 step 15** (the diff record) expects 15 changed files: the 14 and the runner's ledger
  `docs/classic9-normal-hit-rate/evidence/allowance.json`. **T06-T02** names the ledger and `MA`. The Scope's Change line
  names the ledger as written by the runner only.
- **T06 Authority** says that the gate classes the Jigsaw and Wordoku per-level hit-rate assertion, inside an I5 test, as
  `contract` (PA-13 names only other tests as `availability`).
- **The plan** gets acceptance criterion **T12**: the 17 tests once in `MANUAL-T06`, each with its outcome and every
  failure with the owner's disposition. The check-list gets **PA-17**, the loop policy of `MANUAL-T06`.
- **The stop points** of T06 add: the preflight throwing or counting otherwise; `MA` never changed by the
  developer; the approval recorded before the dispatch.
- **`validate-task.ps1`** reads the identities block as step 14 (it was step 11).
- **`t06-loop-sim.ps1`** runs T06 steps 10 to 12 from the task in fresh processes, with the result
  `LOOP SIMULATION PASS` (`t06-loop-sim.txt`):
  - step 10 is real and file-only: 3, 4, 6, 1, 1, 1, 1 tests;
  - steps 11 and 12 use the real runner and gate, the fake child and the fake lock helper;
  - scenarios: pass; mixed, where the loop runs all seven after a `contract` result and reports `not passed: 5`;
    stop, where an integrity problem stops the loop after the third invocation.
- **Review 2, second pass, A1** (applied on 2026-11-30, 10:30 +07:00): the loop of step 11 continues only after the
  known gate exits 0, 1 and 10 with a readable validation record whose `exit` matches the process exit and no integrity
  problem; any other gate exit (2, 3, …), an unreadable or mismatched record, an integrity problem or a runner stop is
  SP-1, and no invocation is retried. `MANUAL LOOP COMPLETE` means collection, not a pass. Step 12 runs only after it.
  Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; an ambiguous I5 failure
  first needs the pack author's classification ruling; only a verified numerical failure may get the owner's
  disposition. Steps 11 and 12 of 1.3 above are the applied text. The simulation now has ten scenarios, the exit and
  record faults through `fake-gate.cjs`: pass, timing, a genuine I1 failure, a skip and mixed failures are collected
  over all seven; an incomplete record, a mismatched receipt, an unreadable record and the gate exits 3 and 2 stop
  the loop, and nothing starts after them.

## 2. Answer (b): explicit deferral

**T06:** as in the pack. In the first Authority bullet, replace "Whether the manual tests … this version of the task
runs no manual suite." with: "The owner answered Q-c9n-pub-1 (b) (Discord `<id>`). T06 proceeds without the manual
tests that the publication registers. They stay unverified (N13): an unrun test is not a pass, and a later actual
failure gets its disposition when it is observed. No retuning is authorized." Add the answer to **Depends on**.

**Plan:**
- 5.1 gets the row "Q-c9n-pub-1 | (b): publish without the newly registered manual tests; N13 deferred explicitly |
  owner | <date> | question `review-2.md` §3, answer `<id>`".
- D13 becomes: "No recorder refresh. T06 runs quick suites and file-only checks only (Q-c9n-pub-1 (b))."
- In D14, §2, P5 and N13, the pending sentence becomes: "Manual execution deferred by the owner (Q-c9n-pub-1 (b));
  N13 stays open: the newly registered manual tests are unverified, and a later actual failure needs its disposition."
- The prepared amendment of section 1 is not built. This folder stays as the record of the priced alternative.

**Check-list:** the same rows as in 1.5, with (b).

## 3. Answer (c): T06 deferred

- T06 is not dispatched.
- In the plan, P5 waits for the separate performance work and its approval.
- N4's scope stays approved, but its timing changes.
- The orchestrator asks the owner whether the branch is still pushed and the pull request opened without T06 (N4
  asked for the push and the pull request after the publication).
- Nothing of section 1 is built.
