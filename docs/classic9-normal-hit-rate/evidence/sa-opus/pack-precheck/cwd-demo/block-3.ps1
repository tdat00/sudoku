$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$m = Get-Content docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\cwd-demo\no-such-manifest.json -Raw | ConvertFrom-Json
$bad = 0
foreach ($f in $m.families) { foreach ($i in $f.invocations) {
  $dir = if ($f.cwd -eq '.') { 'Q:\git\sudoku' } else { Join-Path 'Q:\git\sudoku' $f.cwd }
  if (-not (Test-Path (Join-Path $dir $i.argv[0]))) { "missing: $($f.id) $($i.label) $($i.argv[0])"; $bad++ }
  if (-not ($i.boundSeconds -gt 0 -and $i.boundSeconds -lt 540)) { "not below 540: $($i.label)"; $bad++ } } }
"argv check: $bad problems" | Tee-Object docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\cwd-demo\argv-missing.txt
