$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$ev = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2\complete\ev'
Select-String -Path "$ev\console-GP-T03.txt" -Pattern ' ok$| MISS$|cells meet their p95 target|^  \S+/\S+: p95' |
  ForEach-Object { $_.Line } | Set-Content -Encoding utf8NoBOM "$ev\gp.txt"
