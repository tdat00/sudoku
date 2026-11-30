# SA-Opus pack pre-check, review 1 second pass (findings B7 and B8, applied to T04 as to T03): the three PowerShell
# blocks of task T04 (step 3, the loop; step 6, the merged-record gate; step 7, the verdicts) are read from
# T04-requalification.md and each is run in a fresh PowerShell process (pwsh -NoProfile -File), started from Q:\git
# (not the repository). The only changes to the task's code are exact replacements (each must match once): the
# folders and files of the simulation instead of T04's, the simulation manifest, and the extra -Ledger/-Helper
# arguments of the runner. The fake commands copy retained T22b shards (fake-child.cjs), the runner uses the fake lock
# helper and a ledger of its own; steps 6 and 7 read byte copies of the T22b merged record (deleted at the end). No
# puzzle is generated and nothing is timed. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim-pass2.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs/classic9-normal-hit-rate/evidence/sa-opus'
$S = "$O/pack-precheck/t04-loop-sim-pass2"
$SW = $S -replace '/', '\'
$task = 'tasks\classic9-normal-hit-rate\T04-requalification.md'
$T22B = 'generator/tests/artifacts/improve-generating-v5/evidence/T22b'
if (Test-Path $S) { throw "$S exists already" }
New-Item -ItemType Directory -Path "$S/fixtures" | Out-Null

function Get-Block([string]$marker) {
  $lines = [IO.File]::ReadAllLines((Resolve-Path $task).Path)
  $at = -1
  for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i].StartsWith($marker)) { $at = $i; break } }
  if ($at -lt 0) { throw "no step starting with $marker" }
  $i = $at
  while ($lines[$i].Trim() -ne '```powershell') { $i++ }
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
function Write-Text([string]$file, [string]$text) {
  [IO.File]::WriteAllText("Q:\git\sudoku\$file", $text, [Text.UTF8Encoding]::new($false))
}
function Run-Fresh([string]$file) {
  Push-Location Q:\git
  try { $out = @(pwsh -NoProfile -File "Q:\git\sudoku\$file" 2>&1 | ForEach-Object { "$_" }); $code = $LASTEXITCODE }
  finally { Pop-Location }
  return [pscustomobject]@{ out = $out; exit = $code }
}
$T04EV = "`$ev = 'docs\classic9-normal-hit-rate\evidence\T04'"
$loopCode = Get-Block '3. **The 135 cells, one at a time'
$mergedCode = Get-Block '6. **The correctness gate again'
$verdictCode = Get-Block '7. **Verdicts against T22b'
"task blocks: loop $(@($loopCode -split "`r`n").Count - 1) lines, merged gate $(@($mergedCode -split "`r`n").Count - 1) lines, verdicts $(@($verdictCode -split "`r`n").Count - 1) lines"

# Fixtures: three retained T22b shards, one more classic9 normal shard with an invalid returned puzzle under its
# unchanged offered verdict (summary recomputed by the unchanged helper), and the merged records of steps 6 and 7: a
# byte copy of T22b's, one with an invalid returned puzzle, one without its last cell.
Copy-Item "$T22B/cells/classic9-normal.json", "$T22B/cells/mega16-hell1.json", "$T22B/cells/classic9-easy.json" "$S/fixtures/"
New-Item -ItemType Directory -Path "$S/merged/good", "$S/merged/invalid", "$S/merged/short" | Out-Null
Copy-Item "$T22B/qualification.json" "$S/merged/good/qualification.json"
@'
const fs = require('fs');
const vm = require('vm');
const S = process.argv[2];
const T22B = process.argv[3];
const sandbox = vm.createContext({});
vm.runInContext(fs.readFileSync('generator/tests/fixtures/qualification-records.js', 'utf8'), sandbox);
const lib = vm.runInContext('SG.fixtures.qualificationRecords', sandbox);
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1).replace(/\n/g, '\r\n') + '\r\n');
const shard = JSON.parse(fs.readFileSync(S + '/fixtures/classic9-normal.json', 'utf8'));
const cell = shard.cells[0];
cell.requests.filter((r) => r.hit === false && r.error === undefined)[0].valid = false;
cell.summary = JSON.parse(JSON.stringify(lib.decide({ done: cell.requests, budget: cell.budget,
  stopped: cell.summary.stopped }, false)));
write(S + '/fixtures/classic9-normal-invalid.json', shard);
const merged = JSON.parse(fs.readFileSync(T22B + '/qualification.json', 'utf8'));
const bad = JSON.parse(JSON.stringify(merged));
bad.cells.filter((c) => c.variant === 'classic9' && c.level === 'normal')[0].requests
  .filter((r) => r.error === undefined)[0].valid = false;
write(S + '/merged/invalid/qualification.json', bad);
const short = JSON.parse(JSON.stringify(merged));
short.cells.pop();
write(S + '/merged/short/qualification.json', short);
'@ | node - $S $T22B

$child = "$O/pack-tools/selftest/fake-child.cjs"
$helper = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1'
function Cell([string]$dir, [string]$variant, [string]$level, [string]$fixture) {
  $label = "C9N-T04-$variant-$level-$fixture"
  return [ordered]@{ label = $label; exitCodes = @(0); referenceSeconds = 1; reference = 'sim'; boundSeconds = 30
    argv = @($child, "--marker=$dir/markers/$label.txt", "--copy=$S/fixtures/$fixture.json", "--variant=$variant",
      "--level=$level", '--jobs=4', '--quiet', "--json=$dir/cells/$label.json") }
}
$scenarios = [ordered]@{
  complete = @(@('classic9', 'normal', 'classic9-normal'), @('mega16', 'hell1', 'mega16-hell1'), @('classic9', 'easy', 'classic9-easy'))
  stop = @(@('classic9', 'normal', 'classic9-normal'), @('mega16', 'hell1', 'mega16-hell1'),
    @('classic9', 'normal', 'classic9-normal-invalid'), @('classic9', 'easy', 'classic9-easy'))
}
$verdicts = @()
foreach ($name in $scenarios.Keys) {
  $dir = "$S/$name"
  $dw = $dir -replace '/', '\'
  New-Item -ItemType Directory -Path "$dir/ev" | Out-Null
  $invs = @($scenarios[$name] | ForEach-Object { Cell $dir $_[0] $_[1] $_[2] })
  $manifest = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540
    pools = [ordered]@{ qualification = [ordered]@{ families = @('Q-T04'); totalBoundSeconds = 5000 } }
    approval = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'sim'; approvedAt = '2026-11-29T19:00:00+07:00' }
    families = @([ordered]@{ id = 'Q-T04'; task = 'sim'; what = 'sim'; locked = $true; cwd = '.'; pool = 'qualification'
        invocations = $invs; aggregateBoundSeconds = 30 * $invs.Count }) }
  Write-Text "$dir\manifest.json" ((($manifest | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n")
  $loop = Edit-Once $loopCode "`$manifestPath = 'docs\classic9-normal-hit-rate\manifest\run-manifest.json'" "`$manifestPath = '$dw\manifest.json'"
  $loop = Edit-Once $loop $T04EV "`$ev = '$dw\ev'"
  $loop = Edit-Once $loop ('-From $k -To $k ' + '`') ("-From `$k -To `$k -Ledger '$dw\ledger.json' -Helper '$helper' " + '`')
  Write-Text "$dir\block-loop.ps1" $loop
  $r = Run-Fresh "$dir\block-loop.ps1"
  "=== scenario $name"
  "--- the loop block's output (exit $($r.exit))"
  $r.out
  "--- loop.txt"
  Get-Content "$dir/ev/loop.txt"
  $ran = @(Get-ChildItem "$dir/markers" -Name)
  "commands started: $($ran -join ', ')"
  if ($name -eq 'complete') {
    $ok = ($r.out[-1] -eq 'QUALIFICATION LOOP COMPLETE') -and ($ran.Count -eq 3) -and
      (@(Get-Content "$dir/ev/loop.txt" | Where-Object { $_ -like '*runner=0 gate=0 QUALIFICATION *: ok*' }).Count -eq 3)
    $verdicts += "loop complete: $ok (QUALIFICATION LOOP COMPLETE; 3 cells, each runner=0 gate=0)"
  } else {
    $ok = ($r.out[-1] -like 'STOP gate exit 1 at Q-T04 3 (C9N-T04-classic9-normal-classic9-normal-invalid)*valid is false*') -and
      ($ran.Count -eq 3) -and -not (Test-Path "$dir/markers/C9N-T04-classic9-easy-classic9-easy.txt")
    $verdicts += "loop stop: $ok (STOP at cell 3, the invalid puzzle under its offered verdict; cell 4 never started)"
  }
}

# Steps 6 and 7 in fresh processes on the merged records.
foreach ($m in 'good', 'invalid', 'short') {
  $mw = "$SW\merged\$m"
  Write-Text "$S\merged\$m\block-merged.ps1" (Edit-Once $mergedCode $T04EV "`$ev = '$mw'")
  $v = Edit-Once $verdictCode '$new = Get-Content docs\classic9-normal-hit-rate\evidence\T04\qualification.json' "`$new = Get-Content $mw\qualification.json"
  $v = Edit-Once $v 'Set-Content -Encoding utf8NoBOM docs\classic9-normal-hit-rate\evidence\T04\verdicts.txt' "Set-Content -Encoding utf8NoBOM $mw\verdicts.txt"
  Write-Text "$S\merged\$m\block-verdicts.ps1" $v
  $g = Run-Fresh "$S\merged\$m\block-merged.ps1"
  $w = Run-Fresh "$S\merged\$m\block-verdicts.ps1"
  "=== merged record: $m"
  "--- step 6 output (exit $($g.exit))"
  $g.out
  "--- step 7 output (exit $($w.exit))"
  $w.out | Select-Object -Last 3
  switch ($m) {
    'good' {
      $ok = ($g.out[-1] -eq 'merged record: 135 cells, totals.invalid 0, problems 0') -and
        (@(Get-Content "$S/merged/good/merged-check.txt")[0] -eq 'merged record: 135 cells, totals.invalid 0, problems 0') -and
        ($w.out[-1] -eq 'cells 135; offered 85 -> 85; lost 0; gained 0') -and
        (@(Get-Content "$S/merged/good/verdicts.txt" | Where-Object { $_ -like 'cells 135;*' }).Count -eq 1) -and
        (@(Get-Content "$S/merged/good/verdicts.txt" | Where-Object { $_ -like 'same *' }).Count -eq 135)
      $verdicts += "merged good: $ok (135 cells, totals.invalid 0, problems 0; 135 same; cells 135; offered 85 -> 85)"
    }
    'invalid' {
      $ok = ($g.out[-1] -eq 'merged record: 135 cells, totals.invalid 0, problems 1') -and
        (@(Get-Content "$S/merged/invalid/merged-check.txt")[1] -like 'classic9/normal #* valid False')
      $verdicts += "merged invalid: $ok (the invalid returned puzzle is a problem although the record's totals.invalid is 0)"
    }
    'short' {
      $ok = ($w.exit -ne 0) -and (($w.out -join ' ') -like '*QUESTION: qualification key coverage differs*') -and
        -not (Test-Path "$S/merged/short/verdicts.txt")
      $verdicts += "merged short: $ok (134 cells: the key coverage throws before verdicts.txt is written)"
    }
  }
}
Remove-Item "$S/merged/good/qualification.json", "$S/merged/invalid/qualification.json", "$S/merged/short/qualification.json"
'--- observations'
$stray = @('Q:\merged-check.txt', 'Q:\verdicts.txt', 'Q:\loop.txt', 'Q:\git\loop.txt', 'docs\classic9-normal-hit-rate\evidence\T04') |
  Where-Object { Test-Path $_ }
"files outside the simulation folder: $(if ($stray.Count -eq 0) { 'none' } else { $stray -join ', ' })"
"the three merged-record copies deleted: $(-not (Test-Path "$S/merged/good/qualification.json"))"
$verdicts
"LOOP SIMULATION " + $(if (($verdicts | Where-Object { $_ -like '*: False *' }).Count -eq 0 -and $stray.Count -eq 0) { 'PASS' } else { 'FAIL' })
