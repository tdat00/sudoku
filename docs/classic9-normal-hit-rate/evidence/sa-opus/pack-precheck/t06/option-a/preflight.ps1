# SA-Opus pack pre-check for T06 option (a) (Q-c9n-pub-1): the selector preflight of the family MANUAL-T06, file-only
# (`--list-tests` registers the selected tests and runs none; no puzzle, no lock), as T06 would run it after its edits.
# With -Overlay the 55 edits of T06 are served in memory (../../apply-edits.cjs, ../../preload-overlay.cjs); without
# it the tree is read as it is. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\preflight.ps1 `
#     -Lists <new folder> [-Overlay] *> <log>
param([Parameter(Mandatory = $true)][string]$Lists, [switch]$Overlay)
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$A = "$O\pack-precheck\t06\option-a"
$manifestPath = "$A\manifest\run-manifest.json"
if (Test-Path $Lists) { throw "$Lists exists already" }
New-Item -ItemType Directory -Path $Lists | Out-Null
$OV = "$A\ov-preflight"
if ($Overlay) {
  if (Test-Path $OV) { throw "$OV exists already" }
  node "$O/pack-precheck/apply-edits.cjs" "--out=$OV" "--task=tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md" |
    Select-Object -Last 1
  if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
  $env:NODE_OPTIONS = "--require Q:\git\sudoku\$O\pack-precheck\preload-overlay.cjs"
  $env:C9N_OVERLAY = "Q:\git\sudoku\$OV"
}
$m = Get-Content $manifestPath -Raw | ConvertFrom-Json
$f = $m.families | Where-Object id -eq 'MANUAL-T06'
$rel = '../' + ($Lists -replace '\\', '/')
Push-Location generator
$rows = @()
foreach ($i in $f.invocations) {
  $sel = @($i.argv | Where-Object { $_ -match '^--(suite|filter|exact)=' })
  $file = "$rel/$($i.label).json"
  $null = & node tests/node-runner.js @sel "--list-tests=$file" 2>&1
  $code = $LASTEXITCODE
  $count = if (Test-Path $file) { @((Get-Content $file -Raw | ConvertFrom-Json).tests).Count } else { 'none' }
  $rows += '{0} {1} (expected {2}; exit {3})' -f $i.label, $count, $i.expectedTests, $code
}
Pop-Location
if ($Overlay) {
  $env:NODE_OPTIONS = $null
  $env:C9N_OVERLAY = $null
  Remove-Item -Recurse -Force $OV
}
$rows
"overlay: $([bool]$Overlay); scratch removed: $(-not (Test-Path $OV))"
