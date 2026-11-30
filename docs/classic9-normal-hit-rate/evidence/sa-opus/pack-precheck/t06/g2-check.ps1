# SA-Opus pack pre-check for T06, review 2 (T06-R1): the quick suite that reads the manual suites (manual-corpus.test.js
# registers them in a sandbox and checks their selectors, ladders and published lists), with the 55 edits of the
# corrected task in memory (G2 included; run-2 had the 54 edits before review 2). Through the machine's lock helper;
# nothing in the tree changes. It does not execute the Wordoku refusal test itself (a manual test): its expected set
# is checked file-only by manual-static.cjs. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\g2-check.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\g2-check.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$T = "$O\pack-precheck\t06"
$OV = "$T\ov-g2"
$RUN = "$T\g2-check"
if ((Test-Path $OV) -or (Test-Path $RUN)) { throw 'scratch or record exists already' }
New-Item -ItemType Directory -Path $RUN | Out-Null
node "$O/pack-precheck/apply-edits.cjs" "--out=$OV" "--task=tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md" |
  Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$O\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$OV"
Push-Location generator
try {
  Invoke-Dv3Node -Task 'S-AV14-opus-t06-g2-manual-corpus' -AllowExit1 -NodeArgs @('tests/node-runner.js',
    '--suite=manual-corpus', '--results=../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/g2-check/manual-corpus.json') 6>&1 |
    Tee-Object -Append -FilePath "Q:\git\sudoku\$O\runs.txt"
} finally {
  Pop-Location
  $env:NODE_OPTIONS = $null
  $env:C9N_OVERLAY = $null
  Remove-Item -Recurse -Force $OV
}
$r = Get-Content "$RUN\manual-corpus.json" -Raw | ConvertFrom-Json
$tests = @($r.results.tests)
'manual-corpus: {0} tests, {1} passed, {2} failed, {3} skipped; complete {4}, sourceStable {5}' -f $tests.Count,
  @($tests | Where-Object status -eq 'pass').Count, @($tests | Where-Object status -eq 'fail').Count,
  @($tests | Where-Object status -eq 'skip').Count, $r.complete, $r.sourceStable
"scratch removed: $(-not (Test-Path $OV))"
