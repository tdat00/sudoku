$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku\generator
$m = Get-Content ..\docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json -Raw | ConvertFrom-Json
$f = $m.families | Where-Object id -eq 'MANUAL-T06'
$rows = @()
foreach ($i in $f.invocations) {
  $sel = @($i.argv | Where-Object { $_ -match '^--(suite|filter|exact)=' })
  $file = "../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/option-a/t06-loop-sim/ev10/lists/$($i.label).json"
  $null = & node tests/node-runner.js @sel "--list-tests=$file" 2>&1
  $j = Get-Content $file -Raw | ConvertFrom-Json
  $rows += '{0} {1}' -f $i.label, @($j.tests).Count
}
$rows | Set-Content -Encoding utf8NoBOM ..\docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\ev10\lists.txt
Get-Content ..\docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\ev10\lists.txt
