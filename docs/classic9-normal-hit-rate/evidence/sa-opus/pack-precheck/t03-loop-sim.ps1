# SA-Opus pack pre-check, review 1 (finding B3): simulation of the loop of task T03 (steps 2 and 5) with fake commands.
# The fake commands copy prepared --results records into place (fake-child.cjs --copy/--results), the runner uses the
# fake lock helper and a ledger of its own, and the gate reads inventories of its own; everything else is the code of
# the task. No puzzle is generated. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t03-loop-sim.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs/classic9-normal-hit-rate/evidence/sa-opus'
$S = "$O/pack-precheck/t03-loop-sim"
if (Test-Path $S) { throw "$S exists already" }
New-Item -ItemType Directory -Path "$S/fixtures", "$S/lists" | Out-Null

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

$child = "$O/pack-tools/selftest/fake-child.cjs"
function Inv([string]$label, [string]$fixture) {
  return [ordered]@{ label = $label; exitCodes = @(0, 1); referenceSeconds = 1; reference = 'sim'; boundSeconds = 30
    argv = @($child, "--marker=$S/markers/$label.txt", "--copy=$S/fixtures/$fixture.json", "--results=$S/res/$label.json") }
}
function Fam([string]$id, $invs) {
  return [ordered]@{ id = $id; task = 'sim'; what = 'sim'; locked = $true; cwd = '.'; pool = $null; invocations = @($invs);
    aggregateBoundSeconds = 30 * @($invs).Count }
}
$manifest = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540; pools = $null
  approval = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'sim'; approvedAt = '2026-11-29T19:00:00+07:00' }
  families = @((Fam 'GD-T03' @((Inv 'SIM-GD-1' 'pass'), (Inv 'SIM-GD-2' 'numerical'))),
    (Fam 'MANUAL-T03' @((Inv 'SIM-MAN-1' 'contract'), (Inv 'SIM-MAN-2' 'pass'))),
    (Fam 'VARIANTS-T03' @((Inv 'SIM-VAR-1' 'pass')))) }
[IO.File]::WriteAllText("Q:\git\sudoku\$S\manifest.json", ((($manifest | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n"),
  [Text.UTF8Encoding]::new($false))

# The loop of T03 step 2, with three differences only: the manifest and evidence of the simulation, and the extra
# arguments -Ledger/-Helper (runner) and --lists (gate).
$manifestPath = "$S\manifest.json"
$ev = "$S\ev"
$runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs'
$mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
$stop = $null
foreach ($fam in 'GD-T03', 'MANUAL-T03', 'VARIANTS-T03') {
  $invs = @(($mf.families | Where-Object id -eq $fam).invocations)
  for ($k = 1; $k -le $invs.Count -and $null -eq $stop; $k++) {
    $label = $invs[$k - 1].label
    pwsh -NoProfile -File $runner -Manifest $manifestPath -Family $fam -Evidence $ev -From $k -To $k -Ledger "$S\ledger.json" `
      -Helper docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1 *>> "$ev\console-$fam.txt"
    $run = $LASTEXITCODE
    $line = (node $check "--manifest=$manifestPath" "--family=$fam" "--index=$k" "--out=$ev/validation/$label.json" "--lists=$S/lists" 2>&1) -join ' '
    $gate = $LASTEXITCODE
    "$fam $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
    if ($run -ne 0) { $stop = "runner exit $run at $fam $k ($label)" }
    elseif ($gate -ne 0 -and $gate -ne 10) { $stop = "gate exit $gate at $fam $k ($label): $line" }
  }
  if ($null -ne $stop) { break }
}
if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
else { 'HEAVY LOOP COMPLETE' }

# The outcomes of T03 step 5, unchanged.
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

'--- loop.txt'
Get-Content "$ev\loop.txt"
'--- outcomes.txt'
Get-Content "$ev\outcomes.txt"
'--- observations'
$ran = @(Get-ChildItem "$S\markers" -Name)
"commands started: $($ran -join ', ')"
$okFlow = ($ran.Count -eq 3) -and -not (Test-Path "$S\markers\SIM-MAN-2.txt") -and -not (Test-Path "$S\markers\SIM-VAR-1.txt")
$okLoop = (@(Get-Content "$ev\loop.txt")[-1] -like 'STOP gate exit 1 at MANUAL-T03 1 (SIM-MAN-1)*')
$okCount = (@(Get-Content "$ev\outcomes.txt")[-1] -eq 'not passed: 2')
"LOOP SIMULATION " + $(if ($okFlow -and $okLoop -and $okCount) { 'PASS' } else { 'FAIL' }) +
  " (stops after the contract result: $okFlow; STOP line: $okLoop; not passed 2: $okCount)"
