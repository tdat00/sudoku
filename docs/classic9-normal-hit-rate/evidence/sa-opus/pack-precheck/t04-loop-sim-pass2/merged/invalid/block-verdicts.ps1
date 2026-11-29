$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$old = Get-Content generator\tests\artifacts\improve-generating-v5\evidence\T22b\qualification.json -Raw | ConvertFrom-Json
$new = Get-Content docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\merged\invalid\qualification.json -Raw | ConvertFrom-Json
$oldKeys = @($old.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
$newKeys = @($new.cells | ForEach-Object { "$($_.variant)/$($_.level)" })
if ($oldKeys.Count -ne 135 -or $newKeys.Count -ne 135 -or
    @($oldKeys | Sort-Object -Unique).Count -ne 135 -or
    @($newKeys | Sort-Object -Unique).Count -ne 135 -or
    @(Compare-Object ($oldKeys | Sort-Object) ($newKeys | Sort-Object)).Count -ne 0) {
  throw 'QUESTION: qualification key coverage differs'
}
$was = @{}
foreach ($c in $old.cells) { $was["$($c.variant)/$($c.level)"] = $c.summary }
$lines = foreach ($c in $new.cells) {
  $k = "$($c.variant)/$($c.level)"; $o = $was[$k]; $n = $c.summary
  $kind = if ($o.verdict -eq $n.verdict) { 'same' } elseif ($o.verdict -eq 'offered') { 'LOST' } else { 'GAINED' }
  "{0} {1}: {2} -> {3} (hits {4}/{5} -> {6}/{7}; p95 {8} -> {9} ms; stopped {10} -> {11})" -f $kind, $k,
    $o.verdict, $n.verdict, $o.hits, $o.n, $n.hits, $n.n, $o.p95, $n.p95, $o.stopped, $n.stopped }
$summary = "cells {0}; offered {1} -> {2}; lost {3}; gained {4}" -f $new.cells.Count,
  $old.totals.offered, $new.totals.offered,
  @($lines | Where-Object { $_ -like 'LOST *' }).Count,
  @($lines | Where-Object { $_ -like 'GAINED *' }).Count
@($lines) + @($summary) |
  Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\merged\invalid\verdicts.txt
$summary
