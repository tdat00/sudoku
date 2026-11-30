# T06: Publish the three gained levels

| Item | Value |
|---|---|
| Feature, plan | classic9-normal-hit-rate, `docs/classic9-normal-hit-rate/plan.md` (Final; amendment of 2026-11-30, Q-c9n-pub-1 answered (a) the same day) §2 "Publication", 5.1 N4 and Q-c9n-pub-1, 5.2 D11-D14, §6 B6, T11 and T12, §8 P5, §9 N4, N13, N14 |
| Repository, branch, base | `Q:\git\sudoku`, `fix/classic9-normal-hit-rate`, `1d32d05c` (T05) |
| Depends on | T05 (`1d32d05c`); the owner's decision N4 (plan 5.1); the owner's answer (a) to Q-c9n-pub-1 (Discord message 1576794152044208269, 2026-11-30 09:57 +07:00), which also approved the amendment `MA` (7 invocations, bound 365 s), with that approval recorded in `MA`; SA-Astra's re-review of this package (`review-2.md`); the pack-input commit of this amendment (check-list 4.3) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h; machine about 2 min in `MA` (the family `MANUAL-T06`: 7 invocations, references 101 s, bound 365 s), plus the quick sets (about 10 min, not locked) and the focused suites (about 2 min) |

## Goal

Users can choose the three levels that the requalification of generator version 3 gained, Diagonal (X) easy, Jigsaw
expert and Wordoku normal, exactly as the record of T04 offers them (88 of the 135 cells), through the repository's
own publication mechanism (improve-generating-v5 T23): the support lists, the §9.1 targets, the quick assertions and
the manual suites' published lists that pin the offers, the published qualification page, `generator/design.md` and
both guides in both languages. The generation algorithm for an already accepted explicit variant, level, seed and
options request does not change; the accepted levels and the corrections and defaults of the Generator's form change
as the publication intends (for example, Wordoku now keeps Normal, the form's default level, instead of correcting it
to Easy). The regression records, the replay wires and goldens stay byte-equal, and both quick sets stay green with
their counts. Before acceptance, the 17 manual tests that the publication registers for the three cells run once, in
the family `MANUAL-T06` of the owner-approved amendment (Q-c9n-pub-1 (a)); their outcomes are kept as they are.

## Authority and fixed points

- Owner decision N4 (Discord message 1576762537700106342, 2026-11-30 07:51 +07:00; plan 5.1): publish the three
  gained cells. It is the request that `AGENTS.md` requires for changing the qualification lists
  (`difficultySupport`) and for editing the published lists of the heavy suites. The manual suites are edited (F1, G1,
  G2, H1, H2). The owner answered Q-c9n-pub-1 (a) (Discord message 1576794152044208269, 2026-11-30 09:57 +07:00;
  plan 5.1, D13, D14, N13): the 17 manual tests that the publication registers for the three cells run once, in the
  family `MANUAL-T06` of `MA`, after the edits and before acceptance; never another manual test, and never `--manual`
  or `--all`.
- Plan D11 (the rule and the three targets), D12 (the retained budgets of the manual suites do not change unless the
  owner authorizes a change on evidence), D13 (no recorder refresh; the validation package is `MANUAL-T06`), D14;
  acceptance B6, T11 and T12.
- `MA` is `docs/classic9-normal-hit-rate/manifest/amendment-t06/run-manifest.json`. It is approved: its `approval`
  is recorded by the orchestrator from the owner's answer, and it `amends` the manifest `M` of T01. Its family
  `MANUAL-T06` has 7 locked invocations with literal argv, bounds 40, 140, 42, 32, 47, 32 and 32 s, and permitted
  exits 0 and 1.
  - The runner is `O/pack-tools/run-family.ps1 -Manifest MA`, with the guarantees of check-list 4.4 and the same
    ledger `docs/classic9-normal-hit-rate/evidence/allowance.json`.
  - The gate is `O/pack-tools/check-heavy-result.cjs --manifest=MA --lists=docs/classic9-normal-hit-rate/evidence/T06/lists`,
    with the classes of PA-13. The I5 tests of Jigsaw and Wordoku end with the per-level hit-rate assertion
    (`expected <x> to be >= 0.9`). The gate classes its failure as `contract`, because only the named tests of PA-13
    are `availability`.
  - The pack author's pre-check is `O/pack-precheck/t06/option-a/`: the preflight, the dry run, the gate simulation
    and the loop simulation `t06-loop-sim.txt`.
- The record: `docs/classic9-normal-hit-rate/evidence/T04/qualification.json`. Its `support` (15 variants, 88 cells)
  is the target of the support lists; the three gained cells: diagonalX easy 36 of 40, p95 728.2621 ms; jigsaw9
  expert 36 of 40, p95 9,088.2879 ms; wordoku normal 40 of 40, p95 945.8374 ms. Its table
  `docs/classic9-normal-hit-rate/evidence/T04/qualification.md` (137 lines) becomes the table of the published page.
- The targets (D11, `min(board budget, max(the target of the level before, 0 when it has none, ceil(3 q)))`, board
  budget 10,000 ms): diagonalX easy max(80, 2,185) = **2,185**; jigsaw9 expert min(10,000, max(900, 27,265)) =
  **10,000**; wordoku normal max(2,921, 2,838) = **2,921**. Never compute or change a value here.
- Precedent: improve-generating-v5 T23 (`b16d4276`, `tasks/improve-generating-v5/T23-publication.md` and
  `T23-publication-table.md`).
- The pack author's pre-check `O/pack-precheck/t06/` (`O` is `docs/classic9-normal-hit-rate/evidence/sa-opus/`), every
  generating run through the lock: `run-1.txt` (the support lists and targets alone: exactly six quick failures, the
  ones that edits E1 to E13 and M1 to M3 cure), `run-2.txt` (the 54 edits before review 2 in memory: both complete
  quick sets green, 4,953 and 3,014 tests; it predates G2), `g2-check.txt` (the 55 edits in memory: `manual-corpus`, the
  quick suite that reads the manual suites, 53 of 53 passed), `manual-static.txt` (file-only: the assertions of the
  manual suites that read the offers and generate nothing, 45 of 45 with the 55 edits; without G2 the Wordoku refusal
  fails), `inventory-diff.txt` (file-only `--list-tests` of the manual suites: 17 tests registered by the edits, the
  old Wordoku refusal title gone), `expected-hashes.txt` (the SHA-256 of the 14 changed files after `NORM`, from this
  task's own 55 edits), `qualification-expected.md` (the expected published page), `check-support.cjs` (its runs
  below).
- Must not change: every file outside the Allowlist, in particular the engine other than the three support lists,
  `regression.js`, `replay-wire.js`, `replay-goldens.js`, every `BUDGET_MS`, threshold, seed formula and fixed
  diagnostic corpus of a manual suite, and every manual test title except the Wordoku refusal title of G2 (the public
  per-level registrations follow the offers by themselves), `perf.test.js` (its smoke substitution `wordoku/normal` →
  `wordoku/easy` stays: N14), `qualify.js`, `qualification-records.js`, the T04 record, the plan and the task pack.

## Scope

- **Create:** `docs/classic9-normal-hit-rate/evidence/T06/` (`entry.txt`, `support-before.txt`, `support-after.txt`,
  `focused.txt`, `focused.json`, `hashes.txt`, `lists/`, `lists.txt`, `manual/`, `validation/`, `console-MANUAL-T06.txt`,
  `loop.txt`, `outcomes.txt`, `runs.txt`, `qs-g/`, `qs-p.json`, `identity.txt`, `diff.txt`, `report.md`).
- **Change:** the 14 files of the edits below, and the ledger `docs/classic9-normal-hit-rate/evidence/allowance.json`
  (written by the runner only).
- **Do not change:** everything else.
- **Allowlist** (`SCOPE`):
  `generator/js/variants/extra-regions.js,generator/js/variants/jigsaw.js,generator/js/variants/wordoku.js,generator/tests/fixtures/perf-helper.js,generator/tests/suites/manual-corpus.test.js,generator/tests/manual/extra-regions.test.js,generator/tests/manual/jigsaw.test.js,generator/tests/manual/wordoku.test.js,generator/design.md,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,docs/difficulty-rating/qualification.md,docs/classic9-normal-hit-rate/evidence/T06/,docs/classic9-normal-hit-rate/evidence/allowance.json`.
- **Frozen** (`GUARD-HEAD`): `core player generator/js/engine generator/js/ui generator/js/worker generator/js/variants/classic.js generator/js/variants/greater-than.js generator/js/variants/killer.js generator/js/variants/mega.js generator/js/variants/multigrid.js generator/js/variants/registry.js generator/tests/fixtures/regression.js generator/tests/fixtures/replay-wire.js generator/tests/fixtures/replay-goldens.js generator/tests/fixtures/qualification-records.js generator/tests/qualify.js generator/tests/perf.js generator/tests/manual/perf.test.js generator/tests/manual/difficulty.test.js generator/tests/manual/variants.test.js generator/tests/manual/killer.test.js generator/tests/manual/greater-than.test.js tasks .github README.md docs/classic9-normal-hit-rate/plan.md docs/classic9-normal-hit-rate/manifest docs/classic9-normal-hit-rate/evidence/T04 docs/classic9-normal-hit-rate/evidence/sa-opus docs/classic9-normal-hit-rate/evidence/sa-astra`
  → both outputs empty.

## Steps

1. Perform the task entry of check-list 4.3 with `$ID = 'T06'` (it creates `evidence/T06/entry.txt`, the entry commit;
   task-owned untracked evidence is expected from here on). Then, in one call, record the offers before the change
   (file-only: `check-support.cjs` loads the engine sources and generates nothing):

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-support.cjs `
     --record=docs/classic9-normal-hit-rate/evidence/T04/qualification.json *> "$ev\support-before.txt"
   "exit=$LASTEXITCODE"
   Get-Content "$ev\support-before.txt"
   ```

   Expected: `exit=1`, three lines `DIFFERS diagonalX: …(+easy)`, `DIFFERS jigsaw9: …(+expert)`,
   `DIFFERS wordoku: …(+normal)` and the last line
   `SUPPORT DIFFERS 3 of 15 variants: diagonalX +easy; jigsaw9 +expert; wordoku +normal`. Any other result is a
   `QUESTION:`.
2. **The support lists.** Apply edits A1 and A2 (`extra-regions.js`: one list per board), B1 (`jigsaw.js`) and C1
   (`wordoku.js`).
3. **The targets.** Apply edits D1 to D4 (`perf-helper.js`: three rows and the comment).
4. **The quick assertions.** Apply edits E1 to E13 (`generator/tests/suites/manual-corpus.test.js`).
5. **The manual suites, edit only.** Apply edits F1 (`jigsaw.test.js`), G1 and G2 (`wordoku.test.js`: the published
   list and the directly coupled refusal assertion and title), H1 and H2 (`extra-regions.test.js`). Never run a manual
   suite outside the family `MANUAL-T06` of step 11 (no other `--suite=` naming one, no `--manual`, no `--all`).
6. **The documents.** Apply edits J1 to J10 (`generator/design.md`), K1 and K2 (`DEVELOPERGUIDE.md`), L1 and L2
   (`DEVELOPERGUIDE.vn.md`), M1 to M5 (`USERGUIDE.md`), N1 to N5 (`USERGUIDE.vn.md`) and P1 to P5
   (`docs/difficulty-rating/qualification.md`).
7. **The table of the published page.** After P1 to P5, replace its 135 rows by the 135 rows of the T04 table, in
   one call:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path
   $rows = (Resolve-Path 'docs\classic9-normal-hit-rate\evidence\T04\qualification.md').Path
   $live = [IO.File]::ReadAllLines($page)
   $rec = [IO.File]::ReadAllLines($rows)
   $head = '| variant | level | n | hits | rate | p50 | p95 | max | budget | verdict |'
   $at = @(0..($live.Count - 1) | Where-Object { $live[$_] -eq $head })
   if ($at.Count -ne 1 -or $rec.Count -ne 137 -or $rec[0] -ne $head -or $rec[1] -ne $live[$at[0] + 1] -or
       $live.Count -ne $at[0] + 137 -or $live[$at[0] + 2] -notlike '| classic4 | veryEasy |*' -or
       $live[$live.Count - 1] -notlike '| wordoku | hell2 |*') {
     throw 'QUESTION: the table of docs/difficulty-rating/qualification.md is not where step 7 expects it'
   }
   $out = @($live[0..($at[0] + 1)]) + @($rec[2..136])
   [IO.File]::WriteAllText($page, (($out -join "`r`n") + "`r`n"), [Text.UTF8Encoding]::new($false))
   "table rows replaced: 135; lines: $($out.Count)"
   ```

   Expected: `table rows replaced: 135; lines: 352`. A throw is a `QUESTION:`; never edit the rows by hand.
8. **The bytes of the 14 files.** `NORM` the 14 files, in one call:
   `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs generator/js/variants/extra-regions.js generator/js/variants/jigsaw.js generator/js/variants/wordoku.js generator/tests/fixtures/perf-helper.js generator/tests/suites/manual-corpus.test.js generator/tests/manual/extra-regions.test.js generator/tests/manual/jigsaw.test.js generator/tests/manual/wordoku.test.js generator/design.md USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md docs/difficulty-rating/qualification.md`
   (expected `normalized 14 files`), then, in one call:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
   $want = [ordered]@{
     'DEVELOPERGUIDE.md' = 'C8A3AD06ED44151A46821F0C4916AB4CE639D59E2A6C0F95B76537E8F8231431'
     'DEVELOPERGUIDE.vn.md' = 'ADF54636B4904BC05689C941FE335063C8248503F4F33E2D35BE97827F095399'
     'docs/difficulty-rating/qualification.md' = '0D78186F1C728D75ABFA7802FF796ADFEF7B7A87901303C26E0C9396D3DC2873'
     'generator/design.md' = '8BA47326B3B6174CFDDEDACA8AC43F6B73F9ED7313DD8D1C41FD0DC0928A2D24'
     'generator/js/variants/extra-regions.js' = '5B73AA4D75D04F81782B8B049AACFA1FB9475B718846FE7AD38108C1D13E9877'
     'generator/js/variants/jigsaw.js' = '6C385B1AB3BB11055E536727C133E9656D2FABF04A33DE4B7113A15BBD8B23C7'
     'generator/js/variants/wordoku.js' = '4BA13CA4DDE6F0F292BC6FA178F1E28BA5A7492A5DEFE69146112B97B8B55E34'
     'generator/tests/fixtures/perf-helper.js' = 'EDBBCCAAE8365292C4B4A3ECCBEB2604F33C784E851229E54208BD6FCEAAA882'
     'generator/tests/manual/extra-regions.test.js' = '3F285F6288C76A682D1C6C1A0161F011AE5F05F6F75F653B4410782C015F52ED'
     'generator/tests/manual/jigsaw.test.js' = 'E8AD577130661EA98243AD2F1C136E1AEABC6529979596113353433C46458BA7'
     'generator/tests/manual/wordoku.test.js' = '4449F5DD81DD2FA761D7D1910563830FD8E4888A78AEB7048DF855B96A752D52'
     'generator/tests/suites/manual-corpus.test.js' = 'A8F5DB3E009D32F6BA7CD01BE7EA2A7C2D0617EDB4B500C0B3BCDB873AFB5B8C'
     'USERGUIDE.md' = '984176AD6789F78D307330EFC48F6B60BB94ABF5EFA3FAD3FCE12E93D93D85A4'
     'USERGUIDE.vn.md' = '32D414DF9878539CA8F5789D7D635D52E376C2C82851F11F74E4F29421D17C19'
   }
   $lines = foreach ($rel in $want.Keys) {
     $have = (Get-FileHash $rel -Algorithm SHA256).Hash
     '{0} {1}' -f $(if ($have -eq $want[$rel]) { 'EQUAL ' } else { "DIFFERS (have $have)" }), $rel
   }
   $equal = @($lines | Where-Object { $_ -like 'EQUAL *' }).Count
   @($lines) + @("files equal to the expected bytes: $equal of 14") | Set-Content -Encoding utf8NoBOM "$ev\hashes.txt"
   Get-Content "$ev\hashes.txt"
   ```

   Expected: 14 lines `EQUAL …` and `files equal to the expected bytes: 14 of 14`. A `DIFFERS` line means that an
   edit was not applied exactly (compare the file with its edits) or that step 7 was run before P1 to P5: fix only
   that and run the block again; if it still differs, `QUESTION:` with the line. The published page alone is also
   `O/pack-precheck/t06/qualification-expected.md` (the same SHA-256 `0D78…2873`).
9. **The offers and the focused suites.** In one call each:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-support.cjs `
     --record=docs/classic9-normal-hit-rate/evidence/T04/qualification.json *> "$ev\support-after.txt"
   "exit=$LASTEXITCODE"
   Get-Content "$ev\support-after.txt"
   ```

   Expected: `exit=0` and the one line
   `SUPPORT EQUAL 15 variants, 88 cells (docs/classic9-normal-hit-rate/evidence/T04/qualification.json)`.

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku\generator
   node tests/node-runner.js --suite=manual-corpus,help,variants-registry,perf-tooling,controls,store `
     --results=../docs/classic9-normal-hit-rate/evidence/T06/focused.json *> ..\docs\classic9-normal-hit-rate\evidence\T06\focused.txt
   "exit=$LASTEXITCODE"
   Select-String -Path ..\docs\classic9-normal-hit-rate\evidence\T06\focused.txt -Pattern '^Tests:'
   ```

   Expected: `exit=0` and `Tests:  269 total, 269 passed, 0 failed, 0 skipped` (manual-corpus 53, help 30,
   variants-registry 12, perf-tooling 31, controls 52, store 91). A failure is a `QUESTION:` with its name and
   message; never edit a test that the edits do not name.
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

    Expected `lists.txt`, seven lines in this order: `C9N-T06-extra-regions-diagonalX-easy 3`,
    `C9N-T06-jigsaw-expert 4`, `C9N-T06-wordoku-normal 6`, `C9N-T06-variants-diagonalX-easy 1`,
    `C9N-T06-variants-jigsaw9-expert 1`, `C9N-T06-variants-wordoku-normal 1`, `C9N-T06-wordoku-refusal 1`. A throw (a
    selection without a test writes no file) or another count is a `QUESTION:`.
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
13. **Both quick sets.** `QS-G` with `<ID>` = `T06`, then `QS-P` (check-list 4.3). Expected: every shard `0 failed`
    and no throw; the eight Generator records 2,444 (`core-shared`), 59 (`steps`), 159 (`replay`), 108 (`mega`),
    1,864 (`own-fast`), 75 (`digger-target`), 174 (`pipeline`) and 70 (`player`) tests, 4,953 in all; the Player
    3,014. Any failure or other count is a `QUESTION:`.
14. **The identities (file-only).** In one call:

    ```powershell
    $ErrorActionPreference = 'Stop'
    Set-Location Q:\git\sudoku
    $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
    $rec = Get-Content docs\classic9-normal-hit-rate\evidence\T04\qualification.json -Raw | ConvertFrom-Json
    $print = node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --print
    if ($LASTEXITCODE -ne 0) { throw "QUESTION: check-identity.cjs --print exit $LASTEXITCODE" }
    $pub = $print | ConvertFrom-Json
    $policy = ($rec.attemptPolicy | ConvertTo-Json -Compress -Depth 5) -eq ($pub.attemptPolicy | ConvertTo-Json -Compress -Depth 5)
    @("measured (T04 record): engine.sources $($rec.engine.sources) at $($rec.engine.commit), qualifierHash $($rec.qualifierHash), ratingVersion $($rec.ratingVersion)",
      "publication (check-identity.cjs --print): $print",
      "engine.sources: measured $($rec.engine.sources), publication $($pub.engine.sources)",
      "qualifierHash equal: $($rec.qualifierHash -eq $pub.qualifierHash)",
      "attemptPolicy equal: $policy",
      "ratingVersion: $($pub.ratingVersion)") | Set-Content -Encoding utf8NoBOM "$ev\identity.txt"
    Get-Content "$ev\identity.txt"
    ```

    Expected: `engine.sources: measured 6ecac0da89dfd593, publication 468efabe824e9728` (the support lists are engine
    files, so the publication identity differs from the measured one, plan T11), `qualifierHash equal: True`,
    `attemptPolicy equal: True`, `ratingVersion: 3`. Another publication value after step 8 showed 14 `EQUAL` is a
    `QUESTION:`.
15. **The diff record (file-only).** In one call:

    ```powershell
    $ErrorActionPreference = 'Stop'
    Set-Location Q:\git\sudoku
    $ev = 'docs\classic9-normal-hit-rate\evidence\T06'
    @('git --no-pager diff --stat HEAD') + @(git --no-pager diff --stat HEAD) + @('git --no-pager status --porcelain') +
      @(git --no-pager status --porcelain) | Set-Content -Encoding utf8NoBOM "$ev\diff.txt"
    Get-Content "$ev\diff.txt"
    ```

    Expected: 15 changed files in the stat (`15 files changed`: the 14 and the ledger
    `docs/classic9-normal-hit-rate/evidence/allowance.json`) and, in the status, those 15 (` M`) and the untracked
    `docs/classic9-normal-hit-rate/evidence/T06/`; nothing else.
16. `NORM` the evidence text files (`support-before.txt`, `support-after.txt`, `focused.txt`, `hashes.txt`,
    `lists.txt`, `console-MANUAL-T06.txt`, `loop.txt`, `outcomes.txt`, `identity.txt`, `diff.txt`); `FMT`; `SCOPE` with
    the Allowlist; `GUARD-HEAD` of Frozen.
17. `report.md`: the entry commit (`entry.txt`); the before and after lines of `check-support.cjs`; the table
    replacement line; `hashes.txt`; the focused totals; `lists.txt`, `loop.txt` and `outcomes.txt` copied in full; the
    seconds used by `MANUAL-T06` (`runs.txt`); the dispositions received; the quick-set totals; `identity.txt`;
    `diff.txt`; the gate results with their numbers; each AC row with its evidence; questions and rulings; deviations;
    named items (N13, N14 and any new one).

### Edits

#### Edit A1 — `generator/js/variants/extra-regions.js`

Replace this text (it occurs exactly once):

```js
  /** Levels both boards offer (final qualification, docs/difficulty-rating/qualification.md). */
  const LEVELS = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

with:

```js
  /**
   * Levels each board offers (docs/difficulty-rating/qualification.md): the final qualification's, with
   * diagonalX easy added by the requalification of generator version 3 (classic9-normal-hit-rate).
   */
  const LEVELS = Object.freeze({
    diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
    hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
  });
```

#### Edit A2 — `generator/js/variants/extra-regions.js`

Replace this text (it occurs exactly once):

```js
      difficultySupport: LEVELS.slice(),
```

with:

```js
      difficultySupport: LEVELS[id].slice(),
```

#### Edit B1 — `generator/js/variants/jigsaw.js`

Replace this text (it occurs exactly once):

```js
    difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
```

with:

```js
    difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
```

#### Edit C1 — `generator/js/variants/wordoku.js`

Replace this text (it occurs exactly once):

```js
      difficultySupport: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'],
```

with:

```js
      difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'],
```

#### Edit D1 — `generator/tests/fixtures/perf-helper.js`

Replace this text (it occurs exactly once):

```js
    diagonalX: row(80, null, 200, 500, null, 1200, 10000, null, 3000),
```

with:

```js
    diagonalX: row(80, 2185, 200, 500, null, 1200, 10000, null, 3000),
```

#### Edit D2 — `generator/tests/fixtures/perf-helper.js`

Replace this text (it occurs exactly once):

```js
    jigsaw9: row(150, 1905, 350, 900, null, 2000, 10000, null, 10000),
```

with:

```js
    jigsaw9: row(150, 1905, 350, 900, 10000, 2000, 10000, null, 10000),
```

#### Edit D3 — `generator/tests/fixtures/perf-helper.js`

Replace this text (it occurs exactly once):

```js
    wordoku: row(100, 2921, null, 600, 600, 1500, 1500, null, null),
```

with:

```js
    wordoku: row(100, 2921, 2921, 600, 600, 1500, 1500, null, null),
```

#### Edit D4 — `generator/tests/fixtures/perf-helper.js`

Replace this text (it occurs exactly once):

```js
   * budget in all six cases; the other 79 targets are kept, without a refit or a cascade.
   */
```

with:

```js
   * budget in all six cases; the other 79 targets are kept, without a refit or a cascade.
   * classic9-normal-hit-rate (T06): the three cells that the requalification of generator version 3 offers
   * (diagonalX easy, jigsaw9 expert, wordoku normal) take the same rule from the raw q of
   * docs/classic9-normal-hit-rate/evidence/T04/qualification.json: 2185, 10000 (the budget) and 2921 (the target
   * of the level before); the other 85 targets are kept, without a refit or a cascade.
   */
```

#### Edit E1 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        { suite: 'jigsaw', id: 'jigsaw9',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
```

with:

```js
        { suite: 'jigsaw', id: 'jigsaw9',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
```

#### Edit E2 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        { suite: 'wordoku', id: 'wordoku', published: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'],
```

with:

```js
        { suite: 'wordoku', id: 'wordoku',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'],
```

#### Edit E3 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        var published = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
        ['diagonalX', 'hyper'].forEach(function (id) {
          expect(levelsOf(b, id)).toEqual(published);
```

with:

```js
        var published = {
          diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
          hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
        };
        ['diagonalX', 'hyper'].forEach(function (id) {
          expect(levelsOf(b, id)).toEqual(published[id]);
```

#### Edit E4 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
              if (published.indexOf(level) !== -1) expectOne('extra-regions', filter, name);
```

with:

```js
              if (published[id].indexOf(level) !== -1) expectOne('extra-regions', filter, name);
```

#### Edit E5 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
        'extra-regions': ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
        wordoku: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare']
```

with:

```js
        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
        'extra-regions': {
          diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
          hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
        },
        wordoku: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare']
```

#### Edit E6 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
          expect(p.PUBLISHED).toEqual(PUBLISHED[a.name]);
          expect(levelsOf(b, a.groups(b)[0].id)).toEqual(PUBLISHED[a.name]);
```

with:

```js
          expect(p.PUBLISHED).toEqual(PUBLISHED[a.name]);
          a.groups(b).forEach(function (g) {
            var published = a.name === 'extra-regions' ? PUBLISHED[a.name][g.id] : PUBLISHED[a.name];
            expect(levelsOf(b, g.id)).toEqual(published);
          });
```

#### Edit E7 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED
      // are offered again with a new one (improve-generating-v5).
```

with:

```js
      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED
      // (improve-generating-v5) and the 3 listed in ADDED_C9N (classic9-normal-hit-rate) are offered again with a
      // new one.
```

#### Edit E8 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000
      };
```

with:

```js
        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000
      };
      // The 3 targets of the cells that classic9-normal-hit-rate offers again (T06: the rule of design.md 9.1 applied
      // to the raw p95 of docs/classic9-normal-hit-rate/evidence/T04/qualification.json, the requalification of
      // generator version 3; the task is tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md), written out
      // here and never read from the table under test: key -> p95 target in ms. Each key is a cell that MS18c hid
      // and that had a target in OLD.
      var ADDED_C9N = { 'diagonalX/easy': 2185, 'jigsaw9/expert': 10000, 'wordoku/normal': 2921 };
```

#### Edit E9 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
      it('has one positive target for each of the 85 offered cells of the registry, 62 unchanged, 17 ' +
        'recalibrated (MS18d) and 6 added (improve-generating-v5), and none for the 50 others (33 removed, 17 ' +
        'never offered)', function () {
```

with:

```js
      it('has one positive target for each of the 88 offered cells of the registry, 62 unchanged, 17 ' +
        'recalibrated (MS18d), 6 added (improve-generating-v5) and 3 added (classic9-normal-hit-rate), and none ' +
        'for the 47 others (30 removed, 17 never offered)', function () {
```

#### Edit E10 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        var added = [];
        var removed = 0;
```

with:

```js
        var added = [];
        var addedC9n = [];
        var removed = 0;
```

#### Edit E11 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
              var again = Object.prototype.hasOwnProperty.call(ADDED, key);
              if (recalibrated) updated.push(key);
              if (again) added.push(key);
              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :
                OLD[def.id][i]]);
```

with:

```js
              var again = Object.prototype.hasOwnProperty.call(ADDED, key);
              var gained = Object.prototype.hasOwnProperty.call(ADDED_C9N, key);
              if (recalibrated) updated.push(key);
              if (again) added.push(key);
              if (gained) addedC9n.push(key);
              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :
                gained ? ADDED_C9N[key] : OLD[def.id][i]]);
```

#### Edit E12 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        expect(offered).toHaveLength(85);
        expect([removed, never]).toEqual([33, 17]);
        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 additions
        // are used on offered cells and positive whole numbers; 62 are kept.
        expect(Object.keys(RECALIBRATED)).toHaveLength(17);
        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());
        expect(Object.keys(ADDED)).toHaveLength(6);
        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());
        expect(offered.length - updated.length - added.length).toBe(62);
```

with:

```js
        expect(offered).toHaveLength(88);
        expect([removed, never]).toEqual([30, 17]);
        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 and the 3
        // additions are used on offered cells and positive whole numbers; 62 are kept.
        expect(Object.keys(RECALIBRATED)).toHaveLength(17);
        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());
        expect(Object.keys(ADDED)).toHaveLength(6);
        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());
        expect(Object.keys(ADDED_C9N)).toHaveLength(3);
        expect(addedC9n.slice().sort()).toEqual(Object.keys(ADDED_C9N).sort());
        expect(offered.length - updated.length - added.length - addedC9n.length).toBe(62);
```

#### Edit E13 — `generator/tests/suites/manual-corpus.test.js`

Replace this text (it occurs exactly once):

```js
        Object.keys(ADDED).forEach(function (key) {
          var value = ADDED[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        var cells = tools.cells().map(function (c) { return c.key; });
        expect(cells).toHaveLength(85);
```

with:

```js
        Object.keys(ADDED).forEach(function (key) {
          var value = ADDED[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        Object.keys(ADDED_C9N).forEach(function (key) {
          var value = ADDED_C9N[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        var cells = tools.cells().map(function (c) { return c.key; });
        expect(cells).toHaveLength(88);
```

#### Edit F1 — `generator/tests/manual/jigsaw.test.js`

Replace this text (it occurs exactly once):

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

with:

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'];
```

#### Edit G1 — `generator/tests/manual/wordoku.test.js`

Replace this text (it occurs exactly once):

```js
  var PUBLISHED = ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'];
```

with:

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'];
```

#### Edit G2 — `generator/tests/manual/wordoku.test.js`

Replace this text (it occurs exactly once):

```js
    it('refuses every level that the final qualification does not offer: normal, hell1 and hell2', function () {
      var refused = SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; });
      expect(refused).toEqual(['normal', 'hell1', 'hell2']);
```

with:

```js
    it('refuses every level that the final qualification does not offer: hell1 and hell2', function () {
      var refused = SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; });
      expect(refused).toEqual(['hell1', 'hell2']);
```

#### Edit H1 — `generator/tests/manual/extra-regions.test.js`

Replace this text (it occurs exactly once):

```js
  /** The levels of the final qualification (docs/difficulty-rating/qualification.md), the same for both variants. */
  var PUBLISHED = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

with:

```js
  /**
   * The levels of the final qualification (docs/difficulty-rating/qualification.md), per variant: diagonalX also
   * offers easy since the requalification of generator version 3 (classic9-normal-hit-rate).
   */
  var PUBLISHED = {
    diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
    hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
  };
```

#### Edit H2 — `generator/tests/manual/extra-regions.test.js`

Replace this text (it occurs exactly once):

```js
          expect(SG.variants.get(id).difficultySupport).toEqual(PUBLISHED);
          SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; })
```

with:

```js
          expect(SG.variants.get(id).difficultySupport).toEqual(PUBLISHED[id]);
          SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED[id].indexOf(level) === -1; })
```

#### Edit J1 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
85 of the 135 (variant, level) pairs (79 in the final rating v3 qualification; six more since the requalification of improve-generating-v5, [qualification-v5.md](../docs/improve-generating/qualification-v5.md))
```

with:

```text
88 of the 135 (variant, level) pairs (79 in the final rating v3 qualification; six more since the requalification of improve-generating-v5, [qualification-v5.md](../docs/improve-generating/qualification-v5.md); three more since the requalification of generator version 3, [closure.md](../docs/classic9-normal-hit-rate/closure.md))
```

#### Edit J2 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
| `mega16`, `jigsaw9` | veryEasy … hard, master … nightmare, hell2 |
| `diagonalX`, `hyper` | veryEasy, normal … hard, master … nightmare, hell2 |
```

with:

```text
| `mega16` | veryEasy … hard, master … nightmare, hell2 |
| `jigsaw9` | veryEasy … nightmare, hell2 |
| `diagonalX` | veryEasy … hard, master … nightmare, hell2 |
| `hyper` | veryEasy, normal … hard, master … nightmare, hell2 |
```

#### Edit J3 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
| `wordoku` | veryEasy … easy, hard … nightmare |
```

with:

```text
| `wordoku` | veryEasy … nightmare |
```

#### Edit J4 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
no refit, no cascade and no GP measurement (`tasks/improve-generating-v5/T23-publication-table.md`).
```

with:

```text
no refit, no cascade and no GP measurement (`tasks/improve-generating-v5/T23-publication-table.md`). classic9-normal-hit-rate (T06): the three cells in *italics* below that the requalification of generator version 3 offers (`docs/classic9-normal-hit-rate/evidence/T04/qualification.json`) take the same rule from their raw p95 q: diagonalX `easy` max(80, ceil(3 × 728.2621) = 2,185) = 2,185 ms; jigsaw9 `expert` min(10,000, max(900, ceil(3 × 9,088.2879) = 27,265)) = 10,000 ms, the budget; wordoku `normal` max(2,921, ceil(3 × 945.8374) = 2,838) = 2,921 ms, the target of `easy`; the other 85 targets are kept, also diagonalX `normal` (200 ms), now below the new `easy` (2,185 ms): no refit, no cascade and no GP measurement (`tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md`).
```

#### Edit J5 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
| `diagonalX` | < 80 ms | — | < 200 ms | < 500 ms | — | < 1.2 s | **< 10 s** | — | < 3 s |
```

with:

```text
| `diagonalX` | < 80 ms | *< 2.185 s* | < 200 ms | < 500 ms | — | < 1.2 s | **< 10 s** | — | < 3 s |
```

#### Edit J6 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
| `jigsaw9` | < 150 ms | **< 1.905 s** | < 350 ms | < 900 ms | — | < 2 s | *< 10 s* | — | **< 10 s** |
| `wordoku` | < 100 ms | **< 2.921 s** | — | < 600 ms | < 600 ms | < 1.5 s | < 1.5 s | — | — |
```

with:

```text
| `jigsaw9` | < 150 ms | **< 1.905 s** | < 350 ms | < 900 ms | *< 10 s* | < 2 s | *< 10 s* | — | **< 10 s** |
| `wordoku` | < 100 ms | **< 2.921 s** | *< 2.921 s* | < 600 ms | < 600 ms | < 1.5 s | < 1.5 s | — | — |
```

#### Edit J7 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
Six of them are offered again since improve-generating-v5, with the targets in *italics* above.
```

with:

```text
Nine of them are offered again, with the targets in *italics* above: six since improve-generating-v5 and three since classic9-normal-hit-rate (diagonalX `easy`, jigsaw9 `expert`, wordoku `normal`).
```

#### Edit J8 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
The six cells added by improve-generating-v5 have no GP measurement; their targets come from the rule above.
```

with:

```text
The six cells added by improve-generating-v5 and the three added by classic9-normal-hit-rate have no GP measurement; their targets come from the rule above.
```

#### Edit J9 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
the performance table (85 positive targets for the 85 offered cells, 62 unchanged, 17 recalibrated by MS18d and 6 added by improve-generating-v5, each checked against the old table and explicit lists of the 17 and the 6 written out in the test, never read from the table under test; 33 removed, 17 never offered;
```

with:

```text
the performance table (88 positive targets for the 88 offered cells, 62 unchanged, 17 recalibrated by MS18d, 6 added by improve-generating-v5 and 3 added by classic9-normal-hit-rate, each checked against the old table and explicit lists of the 17, the 6 and the 3 written out in the test, never read from the table under test; 30 removed, 17 never offered;
```

#### Edit J10 — `generator/design.md`

Replace this text (it occurs exactly once):

```text
**Seven contrasts remain** (retained base ms, before the factor → §9.1 GP target ms), offered levels only: **manual suite, p95 (CV6):** `jigsaw.test.js` Hell 2 5,000 → 10,000;
```

with:

```text
**Ten contrasts remain** (retained base ms, before the factor → §9.1 GP target ms), offered levels only: **manual suite, p95 (CV6):** `jigsaw.test.js` Hell 2 5,000 → 10,000, and three since classic9-normal-hit-rate (T06) publishes their levels: `jigsaw.test.js` Expert 900 → 10,000, `wordoku.test.js` Normal 250 → 2,921 and `extra-regions.test.js` Easy 200 → 2,185 (its one table for both boards; Diagonal X only, Hyper does not offer Easy);
```

#### Edit K1 — `DEVELOPERGUIDE.md`

Replace this text (it occurs exactly once):

```text
Nightmare 3,000 → 10,000. Seven retained base values (ms, before the factor) still differ from the §9.1 target of an
offered level: Jigsaw 9 Hell 2 5,000 → 10,000 (manual CV6); `difficulty.test.js` classic9 medians (not a p95) Easy
```

with:

```text
Nightmare 3,000 → 10,000. Ten retained base values (ms, before the factor) still differ from the §9.1 target of an
offered level: Jigsaw 9 Hell 2 5,000 → 10,000 and, since classic9-normal-hit-rate publishes their levels, Jigsaw 9
Expert 900 → 10,000, Wordoku Normal 250 → 2,921 and Diagonal X Easy 200 → 2,185 (`extra-regions`, one table for both
boards; Hyper does not offer Easy) (manual CV6); `difficulty.test.js` classic9 medians (not a p95) Easy
```

#### Edit K2 — `DEVELOPERGUIDE.md`

Replace this text (it occurs exactly once):

```text
  Samurai hell 2, Sohei nightmare) take their targets from the rule of `generator/design.md` §9.1 and have no GP
  measurement.
```

with:

```text
  Samurai hell 2, Sohei nightmare) take their targets from the rule of `generator/design.md` §9.1 and have no GP
  measurement. The same holds for the three cells that classic9-normal-hit-rate offers (Diagonal X easy, Jigsaw
  expert, Wordoku normal).
```

#### Edit L1 — `DEVELOPERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
10.000. Còn bảy giá trị gốc giữ lại (ms, trước khi nhân hệ số) khác mục tiêu §9.1 của một mức được cung cấp: Jigsaw 9
Hell 2 5.000 → 10.000 (CV6 thủ công); trung vị (không phải p95) classic9 của `difficulty.test.js` Easy 150 → 2.342,
```

with:

```text
10.000. Còn mười giá trị gốc giữ lại (ms, trước khi nhân hệ số) khác mục tiêu §9.1 của một mức được cung cấp: Jigsaw 9
Hell 2 5.000 → 10.000 và, từ khi classic9-normal-hit-rate cung cấp các mức đó, Jigsaw 9 Expert 900 → 10.000, Wordoku
Normal 250 → 2.921 và Diagonal X Easy 200 → 2.185 (`extra-regions`, một bảng chung cho hai bàn; Hyper không có mức
Easy) (CV6 thủ công); trung vị (không phải p95) classic9 của `difficulty.test.js` Easy 150 → 2.342,
```

#### Edit L2 — `DEVELOPERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
  mộng) lấy mục tiêu theo quy tắc của `generator/design.md` §9.1 và chưa có số đo GP.
```

with:

```text
  mộng) lấy mục tiêu theo quy tắc của `generator/design.md` §9.1 và chưa có số đo GP. Ba ô mà
  classic9-normal-hit-rate cung cấp (Đường chéo (X) dễ, Ghép hình chuyên gia, Chữ (Wordoku) trung bình) cũng vậy.
```

#### Edit M1 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
| `diagonalX` | Diagonal Sudoku (X) | 9 | 81 | veryEasy, normal–hard, master–nightmare, hell2 |
```

with:

```text
| `diagonalX` | Diagonal Sudoku (X) | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

#### Edit M2 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
| `jigsaw9` | Jigsaw Sudoku | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

with:

```text
| `jigsaw9` | Jigsaw Sudoku | 9 | 81 | veryEasy–nightmare, hell2 |
```

#### Edit M3 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
| `wordoku` | Wordoku | 9 | 81 | veryEasy–easy, hard–nightmare |
```

with:

```text
| `wordoku` | Wordoku | 9 | 81 | veryEasy–nightmare |
```

#### Edit M4 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
only the levels in the table above, 85 of the 135 combinations of
```

with:

```text
only the levels in the table above, 88 of the 135 combinations of
```

#### Edit M5 — `USERGUIDE.md`

Replace this text (it occurs exactly once):

```text
- **The hardest levels are the slowest**: of the 85 offered levels, 49 have a 95th percentile under one second.
  The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.5 s),
  Samurai hell 2 (22.0 s), Monster 16×16 hell 2 (21.6 s) and nightmare (16.5 s), Sohei hell 2 (15.1 s), Butterfly
  nightmare (11.5 s) and hell 2 (11.0 s), then Mega 12×12 hell 2, Flower hell 2 and Greater-Than hell 2 (8.1 to
  8.7 s). Single requests took up to 36.5 s (Sohei nightmare); the page stops a generation after 120 seconds (see
  **Time limit** above). These times come from the latest qualification, and qualification.md lists all of them.
  No host-load screen was recorded for this qualification; these are not strict-quiet timing evidence or
  guarantees for another run or device.
```

with:

```text
- **The hardest levels are the slowest**: of the 88 offered levels, 52 have a 95th percentile under one second.
  The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.3 s),
  Samurai hell 2 (22.1 s), Monster 16×16 hell 2 (21.2 s) and nightmare (16.7 s), Sohei hell 2 (15.3 s), Butterfly
  nightmare (11.5 s) and hell 2 (11.0 s), then Flower hell 2, Jigsaw expert, Mega 12×12 hell 2 and Greater-Than
  hell 2 (8.3 to 9.4 s). Single requests took up to 36.6 s (Sohei nightmare); the page stops a generation after
  120 seconds (see **Time limit** above). These times come from the latest qualification, and qualification.md
  lists all of them. No host-load screen was recorded for this qualification; these are not strict-quiet timing
  evidence or guarantees for another run or device.
```

#### Edit N1 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
| `diagonalX` | Sudoku Đường chéo (X) | 9 | 81 | veryEasy, normal–hard, master–nightmare, hell2 |
```

with:

```text
| `diagonalX` | Sudoku Đường chéo (X) | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

#### Edit N2 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
| `jigsaw9` | Sudoku Ghép hình | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

with:

```text
| `jigsaw9` | Sudoku Ghép hình | 9 | 81 | veryEasy–nightmare, hell2 |
```

#### Edit N3 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
| `wordoku` | Sudoku Chữ (Wordoku) | 9 | 81 | veryEasy–easy, hard–nightmare |
```

with:

```text
| `wordoku` | Sudoku Chữ (Wordoku) | 9 | 81 | veryEasy–nightmare |
```

#### Edit N4 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
chỉ có các mức trong bảng trên, 85 trong 135 tổ hợp biến thể và mức.
```

with:

```text
chỉ có các mức trong bảng trên, 88 trong 135 tổ hợp biến thể và mức.
```

#### Edit N5 — `USERGUIDE.vn.md`

Replace this text (it occurs exactly once):

```text
- **Các mức khó nhất chậm nhất**: trong 85 mức được cung cấp, 49 mức có phân vị 95 dưới một giây. Chậm nhất là các
  mức địa ngục và ác mộng của bàn cờ lớn: Sohei ác mộng (phân vị 95 là 29,5 giây), Samurai địa ngục 2 (22,0 giây),
  Quái vật 16×16 địa ngục 2 (21,6 giây) và ác mộng (16,5 giây), Sohei địa ngục 2 (15,1 giây), Cánh bướm ác mộng
  (11,5 giây) và địa ngục 2 (11,0 giây), rồi Khổng lồ 12×12 địa ngục 2, Bông hoa địa ngục 2 và So sánh địa ngục 2
  (8,1 đến 8,7 giây). Có yêu cầu đơn lẻ mất đến 36,5 giây (Sohei ác mộng); trang dừng một lần tạo đề sau 120 giây
  (xem **Giới hạn thời gian** ở trên). Các thời gian này lấy từ lần kiểm định gần nhất, và qualification.md liệt kê
  đủ. Lần kiểm định này không ghi lại số đo tải nền của máy; đây không phải bằng chứng về thời gian trên máy hoàn
  toàn yên tĩnh hay bảo đảm cho lần chạy hoặc thiết bị khác.
```

with:

```text
- **Các mức khó nhất chậm nhất**: trong 88 mức được cung cấp, 52 mức có phân vị 95 dưới một giây. Chậm nhất là các
  mức địa ngục và ác mộng của bàn cờ lớn: Sohei ác mộng (phân vị 95 là 29,3 giây), Samurai địa ngục 2 (22,1 giây),
  Quái vật 16×16 địa ngục 2 (21,2 giây) và ác mộng (16,7 giây), Sohei địa ngục 2 (15,3 giây), Cánh bướm ác mộng
  (11,5 giây) và địa ngục 2 (11,0 giây), rồi Bông hoa địa ngục 2, Ghép hình chuyên gia, Khổng lồ 12×12 địa ngục 2 và
  So sánh địa ngục 2 (8,3 đến 9,4 giây). Có yêu cầu đơn lẻ mất đến 36,6 giây (Sohei ác mộng); trang dừng một lần tạo
  đề sau 120 giây (xem **Giới hạn thời gian** ở trên). Các thời gian này lấy từ lần kiểm định gần nhất, và
  qualification.md liệt kê đủ. Lần kiểm định này không ghi lại số đo tải nền của máy; đây không phải bằng chứng về
  thời gian trên máy hoàn toàn yên tĩnh hay bảo đảm cho lần chạy hoặc thiết bị khác.
```

#### Edit P1 — `docs/difficulty-rating/qualification.md`

Replace this text (it occurs exactly once):

```text
Since improve-generating-v5 (2026-11-28) the offers follow the requalification of the final source (record
`generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`, report
[qualification-v5.md](../improve-generating/qualification-v5.md)): six levels are offered again (greaterThan
normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare) and none is removed.
"Levels offered" and "Table" below are that record; "Last run", "Removed levels", "Two close misses" and "Hidden in
rating v2 and still hidden" describe the final rating v3 qualification (MS18c) and stay as its record.
```

with:

```text
From improve-generating-v5 (2026-11-28) the offers followed the requalification of the final source (record
`generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`, report
[qualification-v5.md](../improve-generating/qualification-v5.md)): six levels were offered again (greaterThan
normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare) and none was removed.

Since classic9-normal-hit-rate (2026-11-30) the offers follow the requalification of generator version 3: the same
135 cells under the unchanged protocol, run on 2026-11-29 from 21:58 to 23:19 (UTC+7) on an AMD EPYC 7763 (16
logical processors, 64 GB, Windows 10.0.26300, Node v26.13.0, four workers; 4,885 s from the first start to the
last end), engine sources `6ecac0da89dfd593` at `33dd934b`: 4,462 requests, 88 levels offered, 47 hidden, no
invalid puzzle (record `docs/classic9-normal-hit-rate/evidence/T04/qualification.json`, closure
[closure.md](../classic9-normal-hit-rate/closure.md)). Three levels are offered again (diagonalX easy, jigsaw9
expert, wordoku normal) and none is removed. "Levels offered" and "Table" below are that record; "Last run",
"Removed levels", "Two close misses" and "Hidden in rating v2 and still hidden" describe the final rating v3
qualification (MS18c) and stay as its record.
```

#### Edit P2 — `docs/difficulty-rating/qualification.md`

Replace this text (it occurs exactly once):

```text
The `difficultySupport` lists, in global level order: 85 of the 135 pairs (rating v2: 118; the final
rating v3 qualification: 79).
```

with:

```text
The `difficultySupport` lists, in global level order: 88 of the 135 pairs (rating v2: 118; the final
rating v3 qualification: 79; improve-generating-v5: 85).
```

#### Edit P3 — `docs/difficulty-rating/qualification.md`

Replace this text (it occurs exactly once):

```text
| diagonalX | veryEasy, normal, hard, master, nightmare, hell2 | 9 | 6 |
```

with:

```text
| diagonalX | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
```

#### Edit P4 — `docs/difficulty-rating/qualification.md`

Replace this text (it occurs exactly once):

```text
| jigsaw9 | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
```

with:

```text
| jigsaw9 | veryEasy, easy, normal, hard, expert, master, nightmare, hell2 | 9 | 8 |
```

#### Edit P5 — `docs/difficulty-rating/qualification.md`

Replace this text (it occurs exactly once):

```text
| wordoku | veryEasy, easy, hard, expert, master, nightmare | 8 | 6 |
```

with:

```text
| wordoku | veryEasy, easy, normal, hard, expert, master, nightmare | 8 | 7 |
```

## Tests

No quick test is added or removed; the performance-table test of `manual-corpus.test.js` is renamed, so the quick
counts stay 4,953 and 3,014. The existing per-level templates of the manual suites register the three newly offered
levels by themselves (13 tests, and 3 `CV3` tests of the `variants` sweep). The Wordoku refusal test is renamed and its
expected refused set becomes `hell1, hell2` (G2); its rejection checks remain. Exactly the 17 selected manual tests run
in `MANUAL-T06` (steps 10 to 12), subject to SP-1 and SP-2; no other manual test is authorized.

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/manual-corpus.test.js` | `jigsaw: "> <level>: <count> puzzles > I5:" selects one test per published level, none for a hidden one` | the registry with jigsaw9 expert; the manual `jigsaw` suite read in memory | green: one `I5:` and one `CV6:` per published level (8), none for `hell1` |
| same | `wordoku: "> <level>: <count> puzzles > I5:" selects one test per published level, none for a hidden one` | the registry with wordoku normal | green: 7 published levels, none for `hell1` |
| same | `extra-regions: "> <variant> <level>: <count> puzzles > I5:" selects one test per variant and published level, none for a hidden one` | one published list per board (E3, E4) | green: diagonalX 7 levels, hyper 6 |
| same | `lists the fixed ladder and the published levels of every suite: killer and extra-regions nine, wordoku eight, and no corpus is built by reading the lazy keys` | the `PUBLISHED` of the five manual suites read in memory (F1, G1, H1), every group's registry list (E5, E6) | green |
| same | `has one positive target for each of the 88 offered cells of the registry, 62 unchanged, 17 recalibrated (MS18d), 6 added (improve-generating-v5) and 3 added (classic9-normal-hit-rate), and none for the 47 others (30 removed, 17 never offered)` (renamed from "… 85 offered cells …") | `PERF_TARGETS` (D1 to D3), `ADDED_C9N` (E8) | green: 88 offered, 30 removed, 17 never offered, 62 kept, the three targets 2,185, 10,000 and 2,921 |
| `generator/tests/suites/help.test.js` (unchanged) | `mentions every registered variant id, with its digits, cell count and levels right` | the variants tables of both user guides (M1 to M3, N1 to N3) | green |
| `generator/tests/manual/wordoku.test.js` (manual; `MANUAL-T06` invocation 7) | `refuses every level that the final qualification does not offer: hell1 and hell2` (renamed from "… normal, hell1 and hell2") | the ladder minus the new `PUBLISHED` (G1, G2) | exactly `['hell1', 'hell2']`; the existing loop checks `difficulty.unsupportedLevel` for both. The earlier static check is retained (`O/pack-precheck/t06/manual-static.txt`); the current run's evidence is `manual/wordoku-refusal.json` and its validation record |
| `generator/tests/manual/extra-regions.test.js` (manual; `MANUAL-T06` invocation 1) | the 3 tests of `diagonalX easy: 20 puzzles` (I1-I3; I5/I6; `CV6: … budget of 200 ms`) | seeds 10100-10119, the fixed corpus | an outcome for each; a pass, or a failure kept with its class (step 12) |
| `generator/tests/manual/jigsaw.test.js` (manual; invocation 2) | the 4 tests of `expert: 20 puzzles` (I1-I3; I5/I6 with at least 18 of 20 exact; I7; `CV6: … budget of 900 ms`) | seeds 1100-1119 | the same |
| `generator/tests/manual/wordoku.test.js` (manual; invocation 3) | the 6 tests of `normal: 20 puzzles` (I1-I3; the word; the solve; I5/I6 with at least 18 of 20 exact; the symmetry; `CV6: … budget of 250 ms`) | seeds 300-319, the placement cycle | the same |
| `generator/tests/manual/variants.test.js` (manual; invocations 4 to 6) | `CV3 easy: puzzles at the supported level` of `variants: diagonalX`; `CV3 expert: …` of `variants: jigsaw9`; `CV3 normal: …` of `variants: wordoku` | seeds 1 to 3 | the same (at least one of the 3 exact, and the warnings of every miss) |
| both quick sets (unchanged) | every test | the edited tree | 4,953 and 3,014 passed, 0 failed, 0 skipped |

## Documentation

Step 6, every edit in both languages where the text exists in both: `USERGUIDE.md` and `USERGUIDE.vn.md` (the levels
of Diagonal (X), Jigsaw and Wordoku in the variants table, 88 of the 135 combinations, the slowest levels from the
T04 record), `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md` (the ten retained base values that differ from a target,
the three cells without a GP measurement), `generator/design.md` (§5 offers, §9.1 targets and their rule, §15 and
§15.1) and `docs/difficulty-rating/qualification.md` (its introduction, "Levels offered" and "Table"). No user-visible
text of the apps changes: the level lists of the Generator's form and of its help dialog are read from
`difficultySupport`.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the before state of step 1 | `Q:\git\sudoku` | `exit=1`; `SUPPORT DIFFERS 3 of 15 variants: diagonalX +easy; jigsaw9 +expert; wordoku +normal` | 1 min |
| the table block of step 7 | `Q:\git\sudoku` | `table rows replaced: 135; lines: 352` | 1 min |
| the bytes of step 8 | `Q:\git\sudoku` | `files equal to the expected bytes: 14 of 14` | 1 min |
| the offers of step 9 | `Q:\git\sudoku` | `exit=0`; `SUPPORT EQUAL 15 variants, 88 cells (…)` | 1 min |
| the focused suites of step 9 | `Q:\git\sudoku\generator` | `exit=0`; `Tests:  269 total, 269 passed, 0 failed, 0 skipped` | 5 min |
| the preflight of step 10 | `Q:\git\sudoku\generator` | the seven lines of `lists.txt` (3, 4, 6, 1, 1, 1, 1) | 1 min |
| the loop of step 11 (`MANUAL-T06`, locked) | `Q:\git\sudoku` | `MANUAL LOOP COMPLETE` (collection, not a passing gate); seven lines in `loop.txt`, each `runner=0` and `gate=0`, `1` or `10` | bound 365 s of `MA` |
| the outcomes of step 12 | `Q:\git\sudoku` | `not passed: <n>` (0: go on; otherwise SP-2) | 1 min |
| `QS-G` (`<ID>` = `T06`), `QS-P` | generator, player | every shard `0 failed`; 4,953 and 3,014 | 20 min, 10 min |
| the identities of step 14 | `Q:\git\sudoku` | `publication 468efabe824e9728`; `qualifierHash equal: True`; `attemptPolicy equal: True`; `ratingVersion: 3` | 1 min |
| the diff record of step 15 | `Q:\git\sudoku` | the 14 files, the ledger and the evidence folder, nothing else | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | `format ok: <n> files`; `scope ok: <n> paths`; both outputs empty | 1 min |

## Stop points and questions

- Do not start before the orchestrator has recorded the owner's approval in `MA` (`approval: { status: 'approved',
  owner, messageId, approvedAt }`, from the answer to Q-c9n-pub-1), SA-Astra has re-reviewed this package
  (`tasks/classic9-normal-hit-rate/review-2.md`) and the orchestrator has committed this amendment of the pack (the
  plan, the check-list, this task, `review-2.md`, `response-2.md`, `MA` and the files of `O` that check-list 4.3 names)
  and dispatches T06.
- Stop with a `QUESTION:` when: step 1 does not show exactly the three differences; an edit does not find its text
  exactly once (never adapt an edit); the table block throws; a file stays `DIFFERS` in step 8; `check-support.cjs`
  is not `EQUAL` in step 9; a focused or quick test fails, or a count differs; the preflight of step 10 throws or
  counts otherwise; the publication identity differs; `SCOPE` or `GUARD-HEAD` reports a path.
- **SP-1:** a `STOP` line of step 11: a runner stop, a gate exit other than 0, 1 and 10 (including 2 or 3), an
  unreadable or mismatched validation record, or an integrity problem. No invocation is retried; a continuation of
  **unused** invocations needs an explicit pack-author ruling (never restart at invocation 1, never overwrite an
  outcome). **SP-2:** `not passed` above 0 in step 12 (every failed or skipped case). At either, send a `QUESTION:`
  with the last line of `loop.txt` or the lines of `outcomes.txt`, the `validation/<label>.json` concerned and the end
  of `console-MANUAL-T06.txt`, and run nothing more until the ruling: no invocation again, no quick set.
- Never run a manual suite outside `MANUAL-T06`, nor `perf.js`, `qualify.js`, `soak.js` or a recorder, and never
  change a `BUDGET_MS`, a threshold, a test, a published list, `MA`, a regression record, a wire or a golden: the
  publication needs no recorder (plan D13), and its manual validation is `MANUAL-T06` only (plan D14, Q-c9n-pub-1 (a)).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T06-B01 | Users are offered exactly the 88 cells of the requalification record: diagonalX easy, jigsaw9 expert and wordoku normal are added, and no other offer changes (plan B6) | `check-support.cjs` before (3 differences) and after (`EQUAL 15 variants, 88 cells`) | `support-before.txt`, `support-after.txt` |
| T06-B02 | Both user guides list the new levels and counts in both languages, and the published qualification page is the T04 record | the `help` suites; the bytes of step 8 (the page equals the expected page) | `focused.txt`, `qs-g/`, `hashes.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T06-T01 | `PERF_TARGETS` holds the three targets of D11 (2,185, 10,000 and 2,921 ms) and keeps the other 85 | the renamed performance-table test of `manual-corpus.test.js`; the bytes of `perf-helper.js` | `focused.txt`, `hashes.txt` |
| T06-T02 | Only the 14 allowlisted files and the runner's ledger change; the regression records, wires and goldens, `MA` and every other frozen path are unchanged (plan T11) | `SCOPE`, `GUARD-HEAD`, the diff record | `diff.txt`, `report.md` |
| T06-T03 | Both complete quick sets are green with unchanged counts, 4,953 and 3,014 (plan T11) | `QS-G`, `QS-P` | `qs-g/`, `qs-p.json` |
| T06-T04 | The measured and the publication identities are recorded separately: engine sources `6ecac0da89dfd593` → `468efabe824e9728`, the qualifier, the attempt policy and the rating version unchanged (plan T11) | step 14 | `identity.txt` |
| T06-T05 | The manual suites' published lists and the directly coupled Wordoku refusal assertion and title (G2) follow the offers (one list per board for `extra-regions`), with every `BUDGET_MS` unchanged; the manual suites run only in `MANUAL-T06` (plan D12, D14; Q-c9n-pub-1 (a)) | the manual-corpus tests read them in memory; the bytes of the three suites | `focused.txt`, `hashes.txt` |
| T06-T06 | Each of the 17 newly registered manual tests of the three cells has a complete retained outcome. Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; an ambiguous I5 failure first has the pack author's classification ruling; a verified numerical availability/timing failure has the owner's disposition. No budget, threshold, test or published list was changed to obtain a pass (plan T12, Q-c9n-pub-1 (a)) | steps 10 to 12; SP-1, SP-2 and their rulings | `lists.txt`, `loop.txt`, `validation/`, `outcomes.txt`, `runs.txt`, `report.md` |

## Checklist (the developer confirms every item in the final report)

- [ ] Every step done
- [ ] Nothing outside the scope changed (the outputs of `SCOPE` and `GUARD-HEAD`)
- [ ] Tests added and green, full gate green (no quick test added; the renamed quick test green; both quick sets
      green; the 17 newly registered manual tests ran once in `MANUAL-T06`, each with its outcome in `outcomes.txt`
      and every failure ruled on)
- [ ] Documents updated (each language: both user guides, both developer guides; `design.md` and the published
      qualification page)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report (the developer's reply)

Start and end times; the entry commit (`entry.txt`); files changed (the 14, the ledger and the evidence); the lines
of `support-before.txt` and `support-after.txt`; the table line of step 7; `hashes.txt`; the focused totals;
`lists.txt`, `loop.txt` and `outcomes.txt`, with the seconds of `MANUAL-T06` (`runs.txt`) and the dispositions
received; the quick-set totals; `identity.txt`; `diff.txt`; the gate results with their numbers; each AC row with its
evidence; questions and rulings; deviations; named items for later (N13, N14 and any new one).

## Execution log (filled by the orchestrator, not by the developer)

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
