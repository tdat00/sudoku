$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$manifestPath = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\unreadable\manifest.json'
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\unreadable\ev'
$runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/option-a/fake-gate.cjs'
$fam = 'MANUAL-T06'
$mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
$invs = @(($mf.families | Where-Object id -eq $fam).invocations)
New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
$stop = $null
for ($k = 1; $k -le $invs.Count -and $null -eq $stop; $k++) {
  $label = $invs[$k - 1].label
  pwsh -NoProfile -File $runner -Manifest $manifestPath -Family $fam -Evidence $ev -From $k -To $k -Ledger 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\unreadable\ledger.json' -Helper 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1' *>> "$ev\console-$fam.txt"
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
