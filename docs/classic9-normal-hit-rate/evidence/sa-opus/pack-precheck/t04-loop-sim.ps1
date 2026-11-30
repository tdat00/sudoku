# SA-Opus pack pre-check, review 1 (finding B4): simulation of the loop of task T04 (step 3) with fake commands. The
# fake commands copy prepared shards into place (two retained T22b shards, then one changed in memory to hold an
# invalid returned puzzle under its unchanged offered verdict), the runner uses the fake lock helper and a ledger of its
# own; everything else is the code of the task. No puzzle is generated. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t04-loop-sim.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs/classic9-normal-hit-rate/evidence/sa-opus'
$S = "$O/pack-precheck/t04-loop-sim"
$T22B = 'generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells'
if (Test-Path $S) { throw "$S exists already" }
New-Item -ItemType Directory -Path "$S/fixtures" | Out-Null
Copy-Item "$T22B/classic9-normal.json" "$S/fixtures/classic9-normal.json"
Copy-Item "$T22B/mega16-hell1.json" "$S/fixtures/mega16-hell1.json"
Copy-Item "$T22B/classic9-easy.json" "$S/fixtures/classic9-easy.json"
@'
const fs = require('fs');
const vm = require('vm');
const S = process.argv[2];
const sandbox = vm.createContext({});
vm.runInContext(fs.readFileSync('generator/tests/fixtures/qualification-records.js', 'utf8'), sandbox);
const lib = vm.runInContext('SG.fixtures.qualificationRecords', sandbox);
const shard = JSON.parse(fs.readFileSync(S + '/fixtures/classic9-normal.json', 'utf8'));
const cell = shard.cells[0];
cell.requests.filter((r) => r.hit === false && r.error === undefined)[0].valid = false;
cell.summary = JSON.parse(JSON.stringify(lib.decide({ done: cell.requests, budget: cell.budget,
  stopped: cell.summary.stopped }, false)));
fs.writeFileSync(S + '/fixtures/classic9-normal-invalid-fixture.json',
  JSON.stringify(shard, null, 1).replace(/\n/g, '\r\n') + '\r\n');
'@ | node - $S

$child = "$O/pack-tools/selftest/fake-child.cjs"
function Cell([string]$variant, [string]$level, [string]$fixture) {
  $label = "C9N-T04-$variant-$level"
  return [ordered]@{ label = $label; exitCodes = @(0); referenceSeconds = 1; reference = 'sim'; boundSeconds = 30
    argv = @($child, "--marker=$S/markers/$label.txt", "--copy=$S/fixtures/$fixture.json", "--variant=$variant",
      "--level=$level", '--jobs=4', '--quiet', "--json=$S/cells/$variant-$level.json") }
}
# The third cell names classic9/normal so that its changed shard is checked as that cell.
$cells = @((Cell 'classic9' 'normal' 'classic9-normal'), (Cell 'mega16' 'hell1' 'mega16-hell1'))
$third = Cell 'classic9' 'normal' 'classic9-normal-invalid-fixture'
$third.label = 'C9N-T04-classic9-normal-invalid'
$third.argv[1] = "--marker=$S/markers/third.txt"
$third.argv[7] = "--json=$S/cells/classic9-normal-invalid.json"
$fourth = Cell 'classic9' 'easy' 'classic9-easy'
$manifest = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540
  pools = [ordered]@{ qualification = [ordered]@{ families = @('Q-T04'); totalBoundSeconds = 5000 } }
  approval = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'sim'; approvedAt = '2026-11-29T19:00:00+07:00' }
  families = @([ordered]@{ id = 'Q-T04'; task = 'sim'; what = 'sim'; locked = $true; cwd = '.'; pool = 'qualification'
      invocations = @($cells[0], $cells[1], $third, $fourth); aggregateBoundSeconds = 120 }) }
[IO.File]::WriteAllText("Q:\git\sudoku\$S\manifest.json", ((($manifest | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n"),
  [Text.UTF8Encoding]::new($false))

# The loop of T04 step 3, with three differences only: the manifest and evidence of the simulation, and the extra
# arguments -Ledger/-Helper of the runner.
$manifestPath = "$S\manifest.json"
$ev = "$S\ev"
$runner = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1'
$check = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-qualification-cell.cjs'
$mf = Get-Content $manifestPath -Raw | ConvertFrom-Json
$cells = @(($mf.families | Where-Object id -eq 'Q-T04').invocations)
New-Item -ItemType Directory -Force "$ev\validation" | Out-Null
$stop = $null
for ($k = 1; $k -le $cells.Count -and $null -eq $stop; $k++) {
  $label = $cells[$k - 1].label
  pwsh -NoProfile -File $runner -Manifest $manifestPath -Family Q-T04 -Evidence $ev -From $k -To $k `
    -Ledger "$S\ledger.json" -Helper docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\fake-helper.ps1 `
    *>> "$ev\console-Q-T04.txt"
  $run = $LASTEXITCODE
  $line = (node $check "--manifest=$manifestPath" "--index=$k" "--out=$ev/validation/$label.json" 2>&1) -join ' '
  $gate = $LASTEXITCODE
  "Q-T04 $k $label runner=$run gate=$gate $line" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"
  if ($run -ne 0) { $stop = "runner exit $run at Q-T04 $k ($label)" }
  elseif ($gate -ne 0) { $stop = "gate exit $gate at Q-T04 $k ($label): $line" }
  elseif ($k % 45 -eq 0) { "progress: $k of $($cells.Count) cells" }
}
if ($null -ne $stop) { "STOP $stop" | Add-Content -Encoding utf8NoBOM "$ev\loop.txt"; "STOP $stop" }
else { 'QUALIFICATION LOOP COMPLETE' }

'--- loop.txt'
Get-Content "$ev\loop.txt"
'--- observations'
$okFlow = (Test-Path "$S\markers\third.txt") -and -not (Test-Path "$S\markers\C9N-T04-classic9-easy.txt")
$okLoop = (@(Get-Content "$ev\loop.txt")[-1] -like 'STOP gate exit 1 at Q-T04 3 (C9N-T04-classic9-normal-invalid)*')
$okFirst = (@(Get-Content "$ev\loop.txt")[0] -like '*runner=0 gate=0 QUALIFICATION classic9/normal: ok*') -and
  (@(Get-Content "$ev\loop.txt")[1] -like '*runner=0 gate=0 QUALIFICATION mega16/hell1: ok*budget.exceeded 9*')
"LOOP SIMULATION " + $(if ($okFlow -and $okLoop -and $okFirst) { 'PASS' } else { 'FAIL' }) +
  " (two valid cells pass: $okFirst; stops at the invalid puzzle under its offered verdict: $okLoop; the next cell never starts: $okFlow)"
