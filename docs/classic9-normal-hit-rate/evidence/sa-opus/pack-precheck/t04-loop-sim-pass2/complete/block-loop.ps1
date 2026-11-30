$ErrorActionPreference = 'Stop'
cd Q:\git\sudoku
$manifestPath = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\complete\manifest.json'
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\complete\ev'
$runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-qualification-cell.cjs'
$mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
$cells = @(($mf.families | Where-Object id -eq 'Q-T04').invocations)
New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
$stop = $null
for ($k = 1; $k -le $cells.Count -and $null -eq $stop; $k++) {
  $label = $cells[$k - 1].label
  pwsh -NoProfile -File $runner -Manifest $manifestPath -Family Q-T04 -Evidence $ev -From $k -To $k -Ledger 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\complete\ledger.json' -Helper 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1' `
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
