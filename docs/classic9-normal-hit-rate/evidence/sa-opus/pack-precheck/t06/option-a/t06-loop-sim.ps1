# SA-Opus pack pre-check for T06 option (a) (Q-c9n-pub-1; review 2, second pass, A1): the three new PowerShell blocks
# of T06 (step 10, the selector preflight; step 11, the controller of MANUAL-T06; step 12, the outcomes) are read from
# T06-publish-gained-levels.md and each is run in a fresh PowerShell process (pwsh -NoProfile -File), started from
# Q:\git (not the repository). The only changes to the task's code are exact replacements (each must match the stated
# number of times): the evidence folder of the simulation instead of T06's, the simulation manifest, the extra
# -Ledger/-Helper arguments of the runner and, for the exit and record faults, the gate path (fake-gate.cjs).
# - Step 10 is real and file-only: `--list-tests` on the 55 edits of T06 served in memory (../../apply-edits.cjs,
#   ../../preload-overlay.cjs), reading the built amendment docs/classic9-normal-hit-rate/manifest/amendment-t06.
# - Step 11 runs the real runner and the real gate (or fake-gate.cjs, which wraps it) on a simulation manifest of the
#   same seven labels, whose commands are the fake child of the runner self-test (it copies prepared --results records
#   written from the step-10 inventories) and whose lock helper is the fake one: no puzzle is generated, nothing is
#   timed, the machine's lock is not touched.
# - Step 12 runs only after `MANUAL LOOP COMPLETE`, as the task says.
# Scenarios:
# - Collected over all seven, then SP-2:
#   - pass;
#   - timing (the three CV6 tests);
#   - i1 (a genuine I1 failure: not unique);
#   - skip (a skipped case);
#   - mixed (CV6, the Jigsaw I5 hit rate and a CV3 level without a hit).
# - Stopped at SP-1, nothing started after:
#   - incomplete (an integrity problem);
#   - mismatch (the record's exit differs from the gate's);
#   - exit3 (an unexpected gate exit with a readable record);
#   - unreadable (invalid JSON);
#   - usage2 (a usage error without a record).
# From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\t06-loop-sim.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs/classic9-normal-hit-rate/evidence/sa-opus'
$A = "$O/pack-precheck/t06/option-a"
$S = "$A/t06-loop-sim"
$OV = "$A/ov-loop-sim"
$task = 'tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md'
if ((Test-Path $S) -or (Test-Path $OV)) { throw "$S or $OV exists already" }
New-Item -ItemType Directory -Path $S | Out-Null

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
function Edit-N([string]$text, [string]$old, [string]$new, [int]$count) {
  $n = ([regex]::Matches($text, [regex]::Escape($old))).Count
  if ($n -ne $count) { throw "expected $count match(es) of [$old], found $n" }
  return $text.Replace($old, $new)
}
function Run-Fresh([string]$file) {
  Push-Location Q:\git
  try { $out = @(pwsh -NoProfile -File $file 2>&1 | ForEach-Object { "$_" }); $code = $LASTEXITCODE } finally { Pop-Location }
  return [pscustomobject]@{ out = $out; exit = $code }
}
$T06EV = "`$ev = 'docs\classic9-normal-hit-rate\evidence\T06'"
$b10 = Get-Block '10. **The selector preflight'
$b11 = Get-Block '11. **The family '
$b12 = Get-Block '12. **Outcomes (file-only)'
"task blocks: step 10 $(@($b10 -split "`r`n").Count - 1) lines, step 11 $(@($b11 -split "`r`n").Count - 1) lines, step 12 $(@($b12 -split "`r`n").Count - 1) lines"

# Step 10: real, file-only, with the 55 edits in memory.
$ev10 = "$S/ev10"
$s10 = Edit-N $b10 '"../docs/classic9-normal-hit-rate/evidence/T06/lists/$($i.label).json"' ('"../' + $ev10 + '/lists/$($i.label).json"') 1
$s10 = Edit-N $s10 '..\docs\classic9-normal-hit-rate\evidence\T06\lists.txt' ('..\' + ($ev10 -replace '/', '\') + '\lists.txt') 2
[IO.File]::WriteAllText("Q:\git\sudoku\$S\block-10.ps1", $s10, [Text.UTF8Encoding]::new($false))
node "$O/pack-precheck/apply-edits.cjs" "--out=$OV" "--task=$task" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$($O -replace '/', '\')\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$($OV -replace '/', '\')"
try { $r10 = Run-Fresh "Q:\git\sudoku\$S\block-10.ps1" } finally { $env:NODE_OPTIONS = $null; $env:C9N_OVERLAY = $null }
Remove-Item -Recurse -Force $OV
'=== step 10 (real --list-tests, the 55 edits in memory)'
"exit $($r10.exit)"
$r10.out
$want10 = @('C9N-T06-extra-regions-diagonalX-easy 3', 'C9N-T06-jigsaw-expert 4', 'C9N-T06-wordoku-normal 6',
  'C9N-T06-variants-diagonalX-easy 1', 'C9N-T06-variants-jigsaw9-expert 1', 'C9N-T06-variants-wordoku-normal 1',
  'C9N-T06-wordoku-refusal 1')
$ok10 = ((@(Get-Content "$ev10/lists.txt") -join '|') -eq ($want10 -join '|'))
$verdicts = @("step 10: $ok10 (lists.txt is the seven expected lines)")

$labels = @($want10 | ForEach-Object { ($_ -split ' ')[0] })
$child = "$O/pack-tools/selftest/fake-child.cjs"
$helper = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1'
$realGate = "`$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs'"
$fakeGate = "`$check = '$A/fake-gate.cjs'"
# name = fixture kind, fake-gate fault ('' for the real gate), expected end: complete gates / not passed, or the stop.
$scenarios = @(
  @{ name = 'pass'; fault = ''; gates = '0,0,0,0,0,0,0'; notPassed = 0 },
  @{ name = 'timing'; fault = ''; gates = '10,10,10,0,0,0,0'; notPassed = 3 },
  @{ name = 'i1'; fault = ''; gates = '0,1,0,0,0,0,0'; notPassed = 1 },
  @{ name = 'skip'; fault = ''; gates = '0,0,1,0,0,0,0'; notPassed = 1 },
  @{ name = 'mixed'; fault = ''; gates = '10,1,10,0,10,0,0'; notPassed = 5 },
  @{ name = 'incomplete'; fault = ''; stop = 'STOP integrity at MANUAL-T06 3 (C9N-T06-wordoku-normal)*'; started = 3 },
  @{ name = 'mismatch'; fault = 'mismatch@2'; stop = 'STOP gate receipt mismatch at MANUAL-T06 2 (C9N-T06-jigsaw-expert)'; started = 2 },
  @{ name = 'exit3'; fault = 'exit3@2'; stop = 'STOP gate exit 3 at MANUAL-T06 2 (C9N-T06-jigsaw-expert)*'; started = 2 },
  @{ name = 'unreadable'; fault = 'unreadable@2'; stop = 'STOP unreadable validation at MANUAL-T06 2 (C9N-T06-jigsaw-expert)*'; started = 2 },
  @{ name = 'usage2'; fault = 'usage2@2'; stop = 'STOP gate exit 2 at MANUAL-T06 2 (C9N-T06-jigsaw-expert)*'; started = 2 }
)
foreach ($sc in $scenarios) {
  $name = $sc.name
  $dir = "$S/$name"
  New-Item -ItemType Directory -Path "$dir/ev/lists", "$dir/fixtures" | Out-Null
  Copy-Item "$ev10/lists/*.json" "$dir/ev/lists/"
  @'
const fs = require('fs');
const [dir, scenario, joined] = process.argv.slice(-3);
const labels = joined.split(',');
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1).replace(/\n/g, '\r\n') + '\r\n');
labels.forEach((label) => {
  const list = JSON.parse(fs.readFileSync(dir + '/ev/lists/' + label + '.json', 'utf8'));
  const tests = list.tests.map((t) => ({ suite: t.suite, name: t.fullName.split(' > ').pop(), fullName: t.fullName,
    status: 'pass', ms: 1, reason: '', error: null, ordinal: t.ordinal }));
  const fail = (start, error) => {
    const t = tests.find((x) => x.name.indexOf(start) === 0);
    if (!t) throw new Error(label + ': no test ' + start);
    t.status = 'fail';
    t.error = error;
  };
  const record = { schema: list.schema, app: list.app, timeFactor: 2, selection: list.selection, complete: true,
    sourceStable: true, registrationErrors: [], results: { total: 0, passed: 0, failed: 0, skipped: 0, bailed: false,
      ms: 1, tests: tests, suites: [], benches: [] } };
  const cv6 = { 'C9N-T06-extra-regions-diagonalX-easy': '812.4 to be < 400', 'C9N-T06-jigsaw-expert': '9411.2 to be < 1800',
    'C9N-T06-wordoku-normal': '1003.7 to be < 500' };
  if ((scenario === 'timing' || scenario === 'mixed') && cv6[label]) {
    fail('CV6:', { name: 'AssertionError', message: 'expected ' + cv6[label] });
  }
  if (scenario === 'mixed' && label === 'C9N-T06-jigsaw-expert') {
    fail('I5:', { name: 'AssertionError', message: 'expected 0.85 to be >= 0.9' });
  }
  if (scenario === 'mixed' && label === 'C9N-T06-variants-jigsaw9-expert') {
    fail('CV3 expert:', { name: 'Error', message: 'jigsaw9 expert: none of 3 puzzles hit it' });
  }
  if (scenario === 'i1' && label === 'C9N-T06-jigsaw-expert') {
    fail('I1:', { name: 'Error', message: 'puzzle 0 is not unique' });
  }
  if (scenario === 'skip' && label === 'C9N-T06-wordoku-normal') {
    const t = tests.find((x) => x.name.indexOf('the word appears') === 0);
    t.status = 'skip';
    t.reason = 'skipped (simulated)';
  }
  if (scenario === 'incomplete' && label === 'C9N-T06-wordoku-normal') record.complete = false;
  const r = record.results;
  r.total = tests.length;
  r.passed = tests.filter((t) => t.status === 'pass').length;
  r.failed = tests.filter((t) => t.status === 'fail').length;
  r.skipped = tests.filter((t) => t.status === 'skip').length;
  write(dir + '/fixtures/' + label + '.json', record);
});
'@ | node - $dir $name ($labels -join ',')
  if ($LASTEXITCODE -ne 0) { throw "fixtures of $name failed" }
  $invs = @($labels | ForEach-Object {
    [ordered]@{ label = $_; exitCodes = @(0, 1); referenceSeconds = 1; reference = 'sim'; boundSeconds = 30
      argv = @($child, "--marker=$dir/markers/$_.txt", "--copy=$dir/fixtures/$_.json", "--results=$dir/res/$_.json") } })
  $manifest = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540; pools = [ordered]@{}
    approval = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'sim'; approvedAt = '2026-11-30T03:00:00.000Z' }
    families = @([ordered]@{ id = 'MANUAL-T06'; task = 'sim'; what = 'sim'; locked = $true; cwd = '.'; pool = $null
      invocations = $invs; aggregateBoundSeconds = 30 * $invs.Count }) }
  [IO.File]::WriteAllText("Q:\git\sudoku\$dir\manifest.json", ((($manifest | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n"),
    [Text.UTF8Encoding]::new($false))
  $simEv = "`$ev = '" + ($dir -replace '/', '\') + "\ev'"
  $s11 = Edit-N $b11 "`$manifestPath = 'docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json'" ("`$manifestPath = '" + ($dir -replace '/', '\') + "\manifest.json'") 1
  $s11 = Edit-N $s11 $T06EV $simEv 1
  $s11 = Edit-N $s11 '-From $k -To $k *>>' ("-From `$k -To `$k -Ledger '" + ($dir -replace '/', '\') + "\ledger.json' -Helper '$helper' *>>") 1
  if ($sc.fault) { $s11 = Edit-N $s11 $realGate $fakeGate 1 }
  $s12 = Edit-N $b12 $T06EV $simEv 1
  [IO.File]::WriteAllText("Q:\git\sudoku\$dir\block-11.ps1", $s11, [Text.UTF8Encoding]::new($false))
  [IO.File]::WriteAllText("Q:\git\sudoku\$dir\block-12.ps1", $s12, [Text.UTF8Encoding]::new($false))
  $env:C9N_FAKE_GATE = $sc.fault
  try { $r11 = Run-Fresh "Q:\git\sudoku\$dir\block-11.ps1" } finally { $env:C9N_FAKE_GATE = $null }
  "=== scenario $name$(if ($sc.fault) { " (fake gate: $($sc.fault))" })"
  '--- the loop block (step 11)'
  $r11.out
  '--- loop.txt'
  Get-Content "$dir/ev/loop.txt"
  $ran = @(if (Test-Path "$dir/markers") { Get-ChildItem "$dir/markers" -Name })
  "commands started: $($ran.Count)"
  if ($sc.ContainsKey('gates')) {
    $r12 = Run-Fresh "Q:\git\sudoku\$dir\block-12.ps1"
    '--- the outcomes block (step 12)'
    $r12.out
    '--- outcomes.txt'
    Get-Content "$dir/ev/outcomes.txt"
    $gates = @(Get-Content "$dir/ev/loop.txt" | Where-Object { $_ -notlike 'STOP *' } |
      ForEach-Object { ([regex]::Match($_, 'gate=(\d+)')).Groups[1].Value })
    $last = @(Get-Content "$dir/ev/outcomes.txt")[-1]
    $ok = ($r11.out[-1] -eq 'MANUAL LOOP COMPLETE') -and ($ran.Count -eq 7) -and (($gates -join ',') -eq $sc.gates) -and
      ($last -eq "not passed: $($sc.notPassed)") -and ($r12.out[-1] -eq "not passed: $($sc.notPassed)")
    $verdicts += "${name}: $ok (MANUAL LOOP COMPLETE; 7 commands; gates $($gates -join ','); not passed: $($sc.notPassed)$(if ($sc.notPassed -gt 0) { ', SP-2' }))"
  } else {
    $next = $labels[$sc.started]
    $ok = ($r11.out[-1] -like $sc.stop) -and ($ran.Count -eq $sc.started) -and -not (Test-Path "$dir/markers/$next.txt") -and
      (@(Get-Content "$dir/ev/loop.txt")[-1] -like $sc.stop)
    $verdicts += "${name}: $ok ($($r11.out[-1].Substring(0, [Math]::Min(90, $r11.out[-1].Length))); $($sc.started) commands, $next never started; SP-1)"
  }
}
'--- observations'
$stray = @('Q:\loop.txt', 'Q:\outcomes.txt', 'Q:\git\loop.txt', 'Q:\git\outcomes.txt', 'Q:\git\lists.txt',
  'docs\classic9-normal-hit-rate\evidence\T06') | Where-Object { Test-Path $_ }
"files outside the simulation folder: $(if ($stray.Count -eq 0) { 'none' } else { $stray -join ', ' })"
$verdicts
"LOOP SIMULATION " + $(if (($verdicts | Where-Object { $_ -like '*: False *' }).Count -eq 0 -and $stray.Count -eq 0) { 'PASS' } else { 'FAIL' })
