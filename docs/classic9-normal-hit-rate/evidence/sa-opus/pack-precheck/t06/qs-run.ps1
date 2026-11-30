# SA-Opus pack pre-check for T06 (classic9-normal-hit-rate): the complete Generator quick set (its eight shards of
# .github/scripts/generator-quick.json) and the complete Player quick set, with the edits of a draft applied in
# memory (an overlay written by ../apply-edits.cjs, served by ../preload-overlay.cjs). Every command goes through the
# machine's lock helper (one at a time, each below 540 s); nothing in the tree changes. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\qs-run.ps1 -Draft <draft.md>
#     -Label <label> [-Files <repo path>=<source>, ...] *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\<label>.txt
param([Parameter(Mandatory = $true)][string]$Draft, [Parameter(Mandatory = $true)][string]$Label, [string[]]$Files = @())
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1

$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$T = "$O\pack-precheck\t06"
$OV = "$T\ov-$Label"
$RUN = "$T\$Label"
$runs = "Q:\git\sudoku\$O\runs.txt"
$GR = "../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/$Label"
if (Test-Path $OV) { throw "$OV exists already" }
if (Test-Path $RUN) { throw "$RUN exists already" }
New-Item -ItemType Directory -Path $RUN | Out-Null

function Locked([string]$name, [string[]]$argv) {
  try {
    Invoke-Dv3Node -Task "S-AV14-opus-t06-$Label-$name" -NodeArgs $argv -AllowExit1 6>&1 | Tee-Object -Append -FilePath $runs
  } catch {
    "PRECHECK-ERROR $name : $($_.Exception.Message)"
  }
}

"== overlay of $Draft"
node "$O/pack-precheck/apply-edits.cjs" "--out=$OV" "--task=$Draft" @($Files | ForEach-Object { "--file=$_" })
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$O\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$OV"

Push-Location generator
$q = Get-Content ..\.github\scripts\generator-quick.json -Raw | ConvertFrom-Json
foreach ($grp in $q.groups) { foreach ($s in $grp.shards) {
  Locked "qs-$($s.id)" @('tests/node-runner.js', "--suite=$($s.suites -join ',')", "--results=$GR/qs-g/$($s.id).json")
} }
Pop-Location
Push-Location player
Locked 'qs-p' @('tests/node-runner.js', "--results=$GR/qs-p.json")
Pop-Location
$env:NODE_OPTIONS = $null
$env:C9N_OVERLAY = $null
Remove-Item -Recurse -Force $OV
"== overlay removed: $(-not (Test-Path $OV))"
"== summary"
node "$T\qs-summary.cjs" $RUN
