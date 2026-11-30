$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim\incomplete\ev'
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
