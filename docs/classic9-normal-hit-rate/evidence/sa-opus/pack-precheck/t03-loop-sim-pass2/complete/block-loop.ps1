$ErrorActionPreference = 'Stop'
cd Q:\git\sudoku
$manifestPath = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2\complete\manifest.json'
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2\complete\ev'
$runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs'
$mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
$stop = $null
foreach ($fam in 'GD-T03', 'MANUAL-T03', 'VARIANTS-T03') {
  $invs = @(($mf.families | Where-Object id -eq $fam).invocations)
  for ($k = 1; $k -le $invs.Count -and $null -eq $stop; $k++) {
    $label = $invs[$k - 1].label
    pwsh -NoProfile -File $runner -Manifest $manifestPath -Family $fam -Evidence $ev -From $k -To $k -Ledger 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2\complete\ledger.json' -Helper 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1' *>> "$ev\console-$fam.txt"
    $run = $LASTEXITCODE
    $line = (node $check "--manifest=$manifestPath" "--family=$fam" "--index=$k" "--out=$ev/validation/$label.json" "--lists=docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t03-loop-sim-pass2/lists" 2>&1) -join ' '
    $gate = $LASTEXITCODE
    "$fam $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
    if ($run -ne 0) { $stop = "runner exit $run at $fam $k ($label)" }
    elseif ($gate -ne 0 -and $gate -ne 10) { $stop = "gate exit $gate at $fam $k ($label): $line" }
  }
  if ($null -ne $stop) { break }
}
if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
else { 'HEAVY LOOP COMPLETE' }
