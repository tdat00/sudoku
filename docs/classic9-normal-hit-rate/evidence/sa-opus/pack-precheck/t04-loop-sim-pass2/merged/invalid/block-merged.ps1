$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2\merged\invalid'
$q = Get-Content "$ev\qualification.json" -Raw | ConvertFrom-Json
$problems = @()
$codes = @{}
foreach ($c in $q.cells) {
  foreach ($r in $c.requests) {
    $where = "$($c.variant)/$($c.level) #$($r.index) (seed $($r.seed))"
    if ($null -ne $r.error) {
      $codes[$r.error] = 1 + [int]$codes[$r.error]
      if (@('budget.exceeded', 'fullGrid.workLimit') -notcontains $r.error) { $problems += "$where error $($r.error)" }
      continue
    }
    if ($r.valid -ne $true) { $problems += "$where valid $($r.valid)" }
    if ($r.solved -ne $true) { $problems += "$where solved $($r.solved)" }
    if ($r.exact -eq $true -and ($r.achieved -ne $c.level -or $r.approximate -ne $false)) {
      $problems += "$where exact with achieved $($r.achieved) and approximate $($r.approximate)"
    }
  }
}
$head = "merged record: $($q.cells.Count) cells, totals.invalid $($q.totals.invalid), problems $($problems.Count)"
@($head) + $problems + @($codes.Keys | Sort-Object | ForEach-Object { "error $_ x $($codes[$_])" }) |
  Set-Content -Encoding utf8NoBOM "$ev\merged-check.txt"
$head
