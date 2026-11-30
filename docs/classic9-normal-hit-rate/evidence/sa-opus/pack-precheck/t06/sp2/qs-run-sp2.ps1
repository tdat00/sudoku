# SA-Opus pack pre-check of ruling T06-SP2 (classic9-normal-hit-rate T06): the complete Generator quick set (its
# eight shards of .github/scripts/generator-quick.json) and the complete Player quick set, with the final bytes of the
# amended T06 served in memory: the entry bytes of the 14 files (export-head.cjs), edits A1 to P5, the block of step 7
# and the amendment edits S1 to S39, read from the task file, then NORM (../../apply-edits.cjs and
# ../../preload-overlay.cjs). Every quick-set command goes through the machine's lock helper (one at a time, each below
# 540 s); nothing in the tree changes, and the scratch folders are removed at the end. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\sp2\qs-run-sp2.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\sp2\run-3.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1

$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$T = "$O\pack-precheck\t06\sp2"
$task = 'tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md'
$entry = 'ae34db83'
$label = 'run-3'
$dirEntry = "$T\qs-entry"
$dirFinal = "$T\qs-final"
$ovA = "$T\qs-ov-a"
$ovS = "$T\qs-ov-s"
$ovFinal = "$T\qs-ov-final"
$runDir = "$T\$label"
$runs = "Q:\git\sudoku\$O\runs.txt"
$GR = "../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/sp2/$label"
$work = @($dirEntry, $dirFinal, $ovA, $ovS, $ovFinal)
foreach ($d in $work + @($runDir)) { if (Test-Path $d) { throw "$d exists already" } }
$rels = @('DEVELOPERGUIDE.md', 'DEVELOPERGUIDE.vn.md', 'docs/difficulty-rating/qualification.md', 'generator/design.md',
  'generator/js/variants/extra-regions.js', 'generator/js/variants/jigsaw.js', 'generator/js/variants/wordoku.js',
  'generator/tests/fixtures/perf-helper.js', 'generator/tests/manual/extra-regions.test.js',
  'generator/tests/manual/jigsaw.test.js', 'generator/tests/manual/wordoku.test.js',
  'generator/tests/suites/manual-corpus.test.js', 'USERGUIDE.md', 'USERGUIDE.vn.md')
$taskLines = [IO.File]::ReadAllLines((Resolve-Path $task).Path)

function Get-TaskBlock([string]$marker) {
  $i = 0
  while (-not $taskLines[$i].StartsWith($marker)) { $i++ }
  while ($taskLines[$i].Trim() -ne '```powershell') { $i++ }
  $indent = $taskLines[$i].Length - $taskLines[$i].TrimStart().Length
  $j = $i + 1
  while ($taskLines[$j].Trim() -ne '```') { $j++ }
  return (($taskLines[($i + 1)..($j - 1)] | ForEach-Object { if ($_.Length -ge $indent) { $_.Substring($indent) } else { '' } }) -join "`r`n") + "`r`n"
}
function Copy-FromOverlay([string]$ov, [string]$dest) {
  $map = Get-Content "$ov\map.json" -Raw | ConvertFrom-Json
  foreach ($p in $map.PSObject.Properties) { Copy-Item $p.Value (Join-Path $dest $p.Name) -Force }
}
function Locked([string]$name, [string[]]$argv) {
  try {
    Invoke-Dv3Node -Task "S-AV14-opus-t06-sp2-$label-$name" -NodeArgs $argv -AllowExit1 6>&1 | Tee-Object -Append -FilePath $runs
  } catch {
    "PRECHECK-ERROR $name : $($_.Exception.Message)"
  }
}

"== the final bytes: $entry + A1 to P5 + step 7 + S1 to S39"
node "$T\export-head.cjs" "--out=$dirEntry" "--commit=$entry" @rels | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "export-head exit $LASTEXITCODE" }
node "$O/pack-precheck/apply-edits.cjs" "--out=$ovA" "--task=$task" "--base=$dirEntry" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits A1-P5 exit $LASTEXITCODE" }
foreach ($rel in $rels) {
  $to = Join-Path $dirFinal $rel
  New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item (Join-Path $dirEntry $rel) $to
}
Copy-FromOverlay $ovA $dirFinal
$block7 = (Get-TaskBlock '7. **The table of the published page.**').Replace("`$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path", "`$page = (Resolve-Path '$dirFinal\docs\difficulty-rating\qualification.md').Path")
$file7 = "Q:\git\sudoku\$T\qs-step7.ps1"
[IO.File]::WriteAllText($file7, $block7, [Text.UTF8Encoding]::new($false))
"step 7: $(@(pwsh -NoProfile -File $file7 2>&1 | ForEach-Object { "$_" }) -join ' | ')"
Remove-Item $file7
node "$O/pack-precheck/apply-edits.cjs" "--out=$ovS" "--task=$task" '--prefix=Amendment' "--base=$dirFinal" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits S1-S39 exit $LASTEXITCODE" }
Copy-FromOverlay $ovS $dirFinal
node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs @($rels | ForEach-Object { Join-Path $dirFinal $_ })
$expected = @{}
foreach ($line in Get-Content "$T\out\expected-hashes.txt") { $parts = $line -split '  ', 2; $expected[$parts[1]] = $parts[0] }
$same = @($rels | Where-Object { (Get-FileHash (Join-Path $dirFinal $_) -Algorithm SHA256).Hash -eq $expected[$_] }).Count
"final bytes equal to out\expected-hashes.txt: $same of $($rels.Count)"
if ($same -ne $rels.Count) { throw 'the final bytes differ from out\expected-hashes.txt' }
node "$O/pack-precheck/apply-edits.cjs" "--out=$ovFinal" "--task=$task" '--only=__none__' @($rels | ForEach-Object { "--file=$_=$(Join-Path $dirFinal $_)" }) | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "overlay exit $LASTEXITCODE" }

"== the quick sets, through the lock"
New-Item -ItemType Directory -Path $runDir | Out-Null
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$O\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$ovFinal"
Push-Location generator
$quick = Get-Content ..\.github\scripts\generator-quick.json -Raw | ConvertFrom-Json
foreach ($grp in $quick.groups) { foreach ($shard in $grp.shards) {
  Locked "qs-$($shard.id)" @('tests/node-runner.js', "--suite=$($shard.suites -join ',')", "--results=$GR/qs-g/$($shard.id).json")
} }
Pop-Location
Push-Location player
Locked 'qs-p' @('tests/node-runner.js', "--results=$GR/qs-p.json")
Pop-Location
$env:NODE_OPTIONS = $null
$env:C9N_OVERLAY = $null
foreach ($d in $work) { if (Test-Path $d) { Remove-Item -Recurse -Force $d } }
"== scratch removed: $(@($work | Where-Object { Test-Path $_ }).Count -eq 0)"
"== summary"
node "$O\pack-precheck\t06\qs-summary.cjs" $runDir
