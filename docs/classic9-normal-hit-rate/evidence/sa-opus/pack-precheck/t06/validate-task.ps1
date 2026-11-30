# SA-Opus pack pre-check for T06: the task file itself, end to end, file-only. (1) Every literal edit of
# tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md applies exactly once (../apply-edits.cjs, in memory);
# (2) the block of step 7, read from the task, run in a fresh process from Q:\git on a scratch copy of the page;
# (3) NORM of the 14 copies and their SHA-256 against the list of step 8, read from the task; (4) the blocks of steps
# 1, 9 (offers) and 14 (the identities; step 11 before the option (a) steps 10 to 12 were added), read from the task,
# run in fresh processes with their evidence folder replaced by a scratch one, steps 9 and 14 with the edits served in
# memory (../preload-overlay.cjs); (5) the focused count of step 9 from the records of run-2. Nothing in the tree
# changes; the scratch folders are removed. The option (a) steps 10 to 12 are simulated by option-a/t06-loop-sim.ps1.
# From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\validate-task.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\validate-task.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$T = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06'
$task = 'tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md'
$OV = "$T\ov-validate"
$S = "$T\scratch-validate"
if ((Test-Path $OV) -or (Test-Path $S)) { throw 'scratch exists already' }
$lines = [IO.File]::ReadAllLines((Resolve-Path $task).Path)

function Get-Block([string]$marker, [int]$nth = 1) {
  $i = 0
  while (-not $lines[$i].StartsWith($marker)) { $i++ }
  $found = 0
  while ($true) {
    while ($lines[$i].Trim() -ne '```powershell') { $i++ }
    $found++
    if ($found -eq $nth) { break }
    $i++
  }
  $indent = $lines[$i].Length - $lines[$i].TrimStart().Length
  $j = $i + 1
  while ($lines[$j].Trim() -ne '```') { $j++ }
  return (($lines[($i + 1)..($j - 1)] | ForEach-Object { if ($_.Length -ge $indent) { $_.Substring($indent) } else { '' } }) -join "`r`n") + "`r`n"
}
function Edit-Once([string]$text, [string]$old, [string]$new) {
  $n = ($text.Length - $text.Replace($old, '').Length) / [Math]::Max(1, $old.Length)
  if ($n -ne 1) { throw "expected one match of [$old], found $n" }
  return $text.Replace($old, $new)
}
function Run-Fresh([string]$name, [string]$code) {
  $file = "Q:\git\sudoku\$S\$name.ps1"
  [IO.File]::WriteAllText($file, $code, [Text.UTF8Encoding]::new($false))
  Push-Location Q:\git
  try { $out = @(pwsh -NoProfile -File $file 2>&1 | ForEach-Object { "$_" }); $exit = $LASTEXITCODE } finally { Pop-Location }
  return [pscustomobject]@{ out = $out; exit = $exit }
}

"== (1) the literal edits"
"edits in the task: $(@($lines | Where-Object { $_ -match '^#### Edit ' }).Count)"
node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs "--out=$OV" "--task=$task" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$map = Get-Content "$OV\map.json" -Raw | ConvertFrom-Json
$paths = @($map.PSObject.Properties.Name | Sort-Object)
"edited files: $($paths.Count)"
foreach ($rel in $paths) {
  $dest = Join-Path $S $rel
  New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
  Copy-Item $map.$rel $dest
}

"== (2) the block of step 7 on the scratch page"
$b7 = Edit-Once (Get-Block '7. **The table of the published page.**') "`$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path" "`$page = (Resolve-Path '$S\docs\difficulty-rating\qualification.md').Path"
$r = Run-Fresh 'step7' $b7
"exit $($r.exit): $($r.out -join ' | ')"

"== (3) NORM and the hashes of step 8"
node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs @($paths | ForEach-Object { (Join-Path $S $_) })
$b8 = Get-Block '8. **The bytes of the 14 files.**'
$want = [ordered]@{}
foreach ($m in [regex]::Matches($b8, "'([^']+)' = '([0-9A-F]{64})'")) { $want[$m.Groups[1].Value] = $m.Groups[2].Value }
$equal = 0
foreach ($rel in $want.Keys) {
  $have = (Get-FileHash (Join-Path $S $rel) -Algorithm SHA256).Hash
  if ($have -eq $want[$rel]) { $equal++ } else { "DIFFERS $rel (have $have)" }
}
"listed $($want.Count), edited $($paths.Count), the same paths: $((($want.Keys | Sort-Object) -join ',') -eq ($paths -join ','))"
"files equal to the expected bytes: $equal of $($want.Count)"

"== (4) the blocks of steps 1, 9 (offers) and 14 (the identities) in fresh processes"
$EV = "`$ev = 'docs\classic9-normal-hit-rate\evidence\T06'"
New-Item -ItemType Directory -Path "$S\ev" | Out-Null
$b1 = Edit-Once (Get-Block '1. Perform the task entry') $EV "`$ev = '$S\ev'"
$r = Run-Fresh 'step1' $b1
"step 1 (the tree as it is), exit $($r.exit):"
$r.out | ForEach-Object { "  $_" }
$env:NODE_OPTIONS = "--require Q:\git\sudoku\docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$OV"
$b9 = Edit-Once (Get-Block '9. **The offers and the focused suites.**' 1) $EV "`$ev = '$S\ev'"
$r = Run-Fresh 'step9' $b9
"step 9, the offers (the edits in memory), exit $($r.exit):"
$r.out | ForEach-Object { "  $_" }
$b11 = Edit-Once (Get-Block '14. **The identities (file-only).**') $EV "`$ev = '$S\ev'"
$r = Run-Fresh 'step11' $b11
"step 14 (the edits in memory), exit $($r.exit):"
$r.out | ForEach-Object { "  $($_.Substring(0, [Math]::Min(150, $_.Length)))" }
$env:NODE_OPTIONS = $null
$env:C9N_OVERLAY = $null

"== (5) the focused count of step 9 from run-2"
@'
const fs = require('fs');
const dir = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/run-2/qs-g';
const want = ['manual-corpus', 'help', 'variants-registry', 'perf-tooling', 'controls', 'store'];
const n = {};
let failed = 0;
fs.readdirSync(dir).forEach((f) => {
  JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')).results.tests.forEach((t) => {
    if (want.indexOf(t.suite) === -1) return;
    n[t.suite] = (n[t.suite] || 0) + 1;
    if (t.status !== 'pass') failed++;
  });
});
console.log(want.map((s) => s + ' ' + n[s]).join(', ') + '; total ' + want.reduce((a, s) => a + n[s], 0) + ', not passed ' + failed);
'@ | node -

Remove-Item -Recurse -Force $OV, $S
"scratch removed: $(-not (Test-Path $OV) -and -not (Test-Path $S))"
