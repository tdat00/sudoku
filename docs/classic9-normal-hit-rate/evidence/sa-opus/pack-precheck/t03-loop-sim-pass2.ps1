# SA-Opus pack pre-check, review 1 second pass (finding B8): the three PowerShell blocks of task T03 (step 2, the loop;
# step 4, the GP lines; step 5, the outcomes) are read from T03-heavy-validation.md and each is run in a fresh
# PowerShell process (pwsh -NoProfile -File), started from Q:\git (not the repository), with prepared input files. The
# only changes to the task's code are exact replacements (each must match once): the evidence folder of the
# simulation instead of T03's, the simulation manifest, and the extra -Ledger/-Helper (runner) and --lists (gate)
# arguments. The fake commands copy prepared --results records (fake-child.cjs), the runner uses the fake lock helper
# and a ledger of its own, and the GP console file is a prepared perf.js output: no puzzle is generated, nothing is
# timed and GP is not run. Two scenarios: `complete` (every gate 0 or 10) and `stop` (a contract result). From
# Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim-pass2.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs/classic9-normal-hit-rate/evidence/sa-opus'
$S = "$O/pack-precheck/t03-loop-sim-pass2"
$task = 'tasks\classic9-normal-hit-rate\T03-heavy-validation.md'
if (Test-Path $S) { throw "$S exists already" }
New-Item -ItemType Directory -Path "$S/fixtures", "$S/lists" | Out-Null

function Get-Block([string]$marker) {
  $lines = [IO.File]::ReadAllLines((Resolve-Path $task).Path)
  $at = -1
  for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i] -like "$marker*") { $at = $i; break } }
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
$T03EV = "`$ev = 'docs\classic9-normal-hit-rate\evidence\T03'"
$loopCode = Get-Block '2. **The heavy invocations'
$gpCode = Get-Block '4. **GP check'
$outCode = Get-Block '5. **Outcomes'
"task blocks: loop $(@($loopCode -split "`r`n").Count - 1) lines, GP $(@($gpCode -split "`r`n").Count - 1) lines, outcomes $(@($outCode -split "`r`n").Count - 1) lines"

# Fixtures: a passing, a numerical-only and a contract record of the GD-normal selection, from the retained base record.
@'
const fs = require('fs');
const S = process.argv[2];
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1).replace(/\n/g, '\r\n') + '\r\n');
const base = read('docs/classic9-normal-hit-rate/evidence/sa-opus/gd-normal-reference.json');
const list = read('docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/lists/t03/C9N-T03-GD-normal.json');
function variant(fn) {
  const r = JSON.parse(JSON.stringify(base));
  r.results.tests.forEach(fn);
  const t = r.results.tests;
  r.results.passed = t.filter((x) => x.status === 'pass').length;
  r.results.failed = t.filter((x) => x.status === 'fail').length;
  return r;
}
const ok = (t) => { t.status = 'pass'; t.error = null; };
write(S + '/fixtures/pass.json', variant(ok));
write(S + '/fixtures/numerical.json', variant((t) => { if (/^hits/.test(t.name)) ok(t); }));
write(S + '/fixtures/contract.json', variant((t) => {
  if (/^hits/.test(t.name)) ok(t);
  if (/median time/.test(t.name)) t.error = { name: 'TypeError', message: 'x is undefined', stack: '' };
}));
['SIM-GD-1', 'SIM-GD-2', 'SIM-MAN-1', 'SIM-MAN-2', 'SIM-VAR-1'].forEach((l) => write(S + '/lists/' + l + '.json', list));
'@ | node - $S

# The GP console file of the complete scenario: what the runner and perf.js print for the five GP-T03 invocations
# (perf.js output format of generator/tests/perf.js:483-521, the runner's lines of run-family.ps1), flower a MISS.
function Perf([string]$label, [int]$k, [string]$argv, [string[]]$cells, [string]$summary, [string[]]$misses) {
  $out = @("=== GP-T03 $k/5 $label (bound 60 s; remainder 200.0 s, needs 60.0 s): node $argv",
    'Sudoku Generator performance  (node v26.13.0, AMD EPYC 7763 64-Core Processor, 50 runs per cell, trace summary, seed 7000)',
    'p95 target = design.md section 9.1; cells = variant x level the variant offers', '',
    'variant     level        target      p50      p95      max     mean   result')
  $out += $cells
  $out += @('', $summary)
  if ($misses.Count -gt 0) { $out += 'Misses:'; $out += $misses }
  $out += @("$label exit=0 seconds=12.5", "FAMILY GP-T03: 1 invocation(s) ran; used 12.5 s of 267 s; command exits: 0 x 1")
  return $out
}
$gp = @()
$gp += Perf 'C9N-T03-gp-classic9' 1 'tests/perf.js --variant=classic9 --level=easy,normal,expert --runs=50 --ascii' @(
  'classic9    easy         120 ms     40.1     70.2     90.3     45.0   ok',
  '            normal       300 ms     98.0    180.5    250.0    110.2   ok',
  '            expert       2 s         400      900     1500      500   ok') '3 of 3 cells meet their p95 target (100 %, acceptance: at least 90 %)' @()
$gp += Perf 'C9N-T03-gp-classic6' 2 'tests/perf.js --variant=classic6 --level=hard --runs=50 --ascii' @(
  'classic6    hard          60 ms     20.0     35.0     40.0     22.0   ok') '1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)' @()
$gp += Perf 'C9N-T03-gp-butterfly' 3 'tests/perf.js --variant=butterfly --level=normal --runs=50 --ascii' @(
  'butterfly   normal       1 s         200      400      600      250   ok') '1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)' @()
$gp += Perf 'C9N-T03-gp-flower' 4 'tests/perf.js --variant=flower --level=normal --runs=50 --ascii' @(
  'flower      normal       1 s         600     1250     1400      700   MISS') '0 of 1 cells meet their p95 target (0 %, acceptance: at least 90 %)' @(
  '  flower/normal: p95 1250 ms against 1 s (x1.25), max 1400 ms')
$gp += Perf 'C9N-T03-gp-diagonalX' 5 'tests/perf.js --variant=diagonalX --level=normal --runs=50 --ascii' @(
  'diagonalX   normal       300 ms     50.0     90.0    120.0     60.0   ok') '1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)' @()

$child = "$O/pack-tools/selftest/fake-child.cjs"
$helper = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1'
function Inv([string]$dir, [string]$label, [string]$fixture) {
  return [ordered]@{ label = $label; exitCodes = @(0, 1); referenceSeconds = 1; reference = 'sim'; boundSeconds = 30
    argv = @($child, "--marker=$dir/markers/$label.txt", "--copy=$S/fixtures/$fixture.json", "--results=$dir/res/$label.json") }
}
function Fam([string]$id, $invs) {
  return [ordered]@{ id = $id; task = 'sim'; what = 'sim'; locked = $true; cwd = '.'; pool = $null; invocations = @($invs);
    aggregateBoundSeconds = 30 * @($invs).Count }
}
$scenarios = [ordered]@{ complete = @('pass', 'numerical', 'pass', 'pass', 'pass'); stop = @('pass', 'numerical', 'contract', 'pass', 'pass') }
$verdicts = @()
foreach ($name in $scenarios.Keys) {
  $dir = "$S/$name"
  $fx = $scenarios[$name]
  New-Item -ItemType Directory -Path "$dir/ev" | Out-Null
  $manifest = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540; pools = $null
    approval = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'sim'; approvedAt = '2026-11-29T19:00:00+07:00' }
    families = @((Fam 'GD-T03' @((Inv $dir 'SIM-GD-1' $fx[0]), (Inv $dir 'SIM-GD-2' $fx[1]))),
      (Fam 'MANUAL-T03' @((Inv $dir 'SIM-MAN-1' $fx[2]), (Inv $dir 'SIM-MAN-2' $fx[3]))),
      (Fam 'VARIANTS-T03' @((Inv $dir 'SIM-VAR-1' $fx[4])))) }
  [IO.File]::WriteAllText("Q:\git\sudoku\$dir\manifest.json", ((($manifest | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n"),
    [Text.UTF8Encoding]::new($false))
  $simEv = "`$ev = '" + ($dir -replace '/', '\') + "\ev'"
  $loop = Edit-Once $loopCode "`$manifestPath = 'docs\classic9-normal-hit-rate\manifest\run-manifest.json'" ("`$manifestPath = '" + ($dir -replace '/', '\') + "\manifest.json'")
  $loop = Edit-Once $loop $T03EV $simEv
  $loop = Edit-Once $loop '-From $k -To $k *>>' ("-From `$k -To `$k -Ledger '" + ($dir -replace '/', '\') + "\ledger.json' -Helper '$helper' *>>")
  $loop = Edit-Once $loop '"--out=$ev/validation/$label.json" 2>&1' ('"--out=$ev/validation/$label.json" "--lists=' + $S + '/lists" 2>&1')
  $gpBlock = Edit-Once $gpCode $T03EV $simEv
  $outBlock = Edit-Once $outCode $T03EV $simEv
  foreach ($b in @(@('block-loop.ps1', $loop), @('block-gp.ps1', $gpBlock), @('block-outcomes.ps1', $outBlock))) {
    [IO.File]::WriteAllText("Q:\git\sudoku\$dir\$($b[0])", $b[1], [Text.UTF8Encoding]::new($false))
  }
  if ($name -eq 'complete') {
    [IO.File]::WriteAllText("Q:\git\sudoku\$dir\ev\console-GP-T03.txt", (($gp -join "`r`n") + "`r`n"), [Text.UTF8Encoding]::new($false))
  }
  # Each block in a fresh process, started from Q:\git; the driver defines no $ev of its own.
  Push-Location Q:\git
  try {
    $loopOut = @(pwsh -NoProfile -File "Q:\git\sudoku\$dir\block-loop.ps1" 2>&1 | ForEach-Object { "$_" })
    $gpOut = if ($name -eq 'complete') { @(pwsh -NoProfile -File "Q:\git\sudoku\$dir\block-gp.ps1" 2>&1 | ForEach-Object { "$_" }) } else { @() }
    $outOut = @(pwsh -NoProfile -File "Q:\git\sudoku\$dir\block-outcomes.ps1" 2>&1 | ForEach-Object { "$_" })
  } finally { Pop-Location }
  "=== scenario $name"
  "--- the loop block's output"
  $loopOut
  "--- loop.txt"
  Get-Content "$dir/ev/loop.txt"
  if ($name -eq 'complete') {
    "--- the GP block's output (none expected)"
    $gpOut
    "--- gp.txt"
    Get-Content "$dir/ev/gp.txt"
  }
  "--- the outcomes block's output"
  $outOut
  "--- outcomes.txt"
  Get-Content "$dir/ev/outcomes.txt"
  $ran = @(Get-ChildItem "$dir/markers" -Name)
  "commands started: $($ran -join ', ')"
  if ($name -eq 'complete') {
    $g = @(Get-Content "$dir/ev/gp.txt")
    $cellLines = @($g | Where-Object { $_ -match ' (ok|MISS)$' }).Count
    $summaryLines = @($g | Where-Object { $_ -match 'cells meet their p95 target' }).Count
    $missLines = @($g | Where-Object { $_ -match '^  \S+/\S+: p95' }).Count
    $ok = ($loopOut[-1] -eq 'HEAVY LOOP COMPLETE') -and ($ran.Count -eq 5) -and ($cellLines -eq 7) -and ($summaryLines -eq 5) -and
      ($missLines -eq 1) -and ($g.Count -eq 13) -and (@(Get-Content "$dir/ev/outcomes.txt")[-1] -eq 'not passed: 1') -and
      ($outOut[-1] -eq 'not passed: 1') -and ($gpOut.Count -eq 0)
    $verdicts += "complete: $ok (HEAVY LOOP COMPLETE; 5 commands; gp.txt 13 lines = 7 cell, 5 summary, 1 miss: $cellLines, $summaryLines, $missLines; persisted not passed: 1)"
  } else {
    $ok = ($loopOut[-1] -like 'STOP gate exit 1 at MANUAL-T03 1 (SIM-MAN-1)*') -and ($ran.Count -eq 3) -and
      -not (Test-Path "$dir/markers/SIM-MAN-2.txt") -and -not (Test-Path "$dir/markers/SIM-VAR-1.txt") -and
      (@(Get-Content "$dir/ev/outcomes.txt")[-1] -eq 'not passed: 2') -and ($outOut[-1] -eq 'not passed: 2')
    $verdicts += "stop: $ok (STOP at MANUAL-T03 1; 3 commands, SIM-MAN-2 and SIM-VAR-1 never started; persisted not passed: 2)"
  }
}
'--- observations'
$stray = @('Q:\gp.txt', 'Q:\outcomes.txt', 'Q:\loop.txt', 'Q:\console-GP-T03.txt', 'Q:\git\gp.txt', 'Q:\git\outcomes.txt',
  'docs\classic9-normal-hit-rate\evidence\T03') | Where-Object { Test-Path $_ }
"files outside the simulation folder: $(if ($stray.Count -eq 0) { 'none' } else { $stray -join ', ' })"
$verdicts
"LOOP SIMULATION " + $(if (($verdicts | Where-Object { $_ -like '*: False *' }).Count -eq 0 -and $stray.Count -eq 0) { 'PASS' } else { 'FAIL' })
