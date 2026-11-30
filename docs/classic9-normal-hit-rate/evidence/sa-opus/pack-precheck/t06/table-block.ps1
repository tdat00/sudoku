$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path
$rows = (Resolve-Path 'docs\classic9-normal-hit-rate\evidence\T04\qualification.md').Path
$live = [IO.File]::ReadAllLines($page)
$rec = [IO.File]::ReadAllLines($rows)
$head = '| variant | level | n | hits | rate | p50 | p95 | max | budget | verdict |'
$at = @(0..($live.Count - 1) | Where-Object { $live[$_] -eq $head })
if ($at.Count -ne 1 -or $rec.Count -ne 137 -or $rec[0] -ne $head -or $rec[1] -ne $live[$at[0] + 1] -or
    $live.Count -ne $at[0] + 137 -or $live[$at[0] + 2] -notlike '| classic4 | veryEasy |*' -or
    $live[$live.Count - 1] -notlike '| wordoku | hell2 |*') {
  throw 'QUESTION: the table of docs/difficulty-rating/qualification.md is not where step 7 expects it'
}
$out = @($live[0..($at[0] + 1)]) + @($rec[2..136])
[IO.File]::WriteAllText($page, (($out -join "`r`n") + "`r`n"), [Text.UTF8Encoding]::new($false))
"table rows replaced: 135; lines: $($out.Count)"
