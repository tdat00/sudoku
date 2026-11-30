# SA-Opus pack pre-check (break-tasks, S-AV14), read-only on the repository: runs, with the edits of T02a and T02b
# applied in memory (overlays written by apply-edits.cjs, served by preload-overlay.cjs), every check that task
# T02b asks for, so that its expected values are the measured ones. Every command that generates, rates or times
# goes through the machine's lock helper; the outputs go to pack-precheck/ov-t02b-run/.
#
# The two overlays are made first, from Q:\git\sudoku (they are scratch copies of the edited files and are removed
# after the run; these commands make them again):
#   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs
#     --out=docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/ov-t02b-engine
#     --task=tasks/classic9-normal-hit-rate/T02a-swap-rule-staged.md
#     --task=tasks/classic9-normal-hit-rate/T02b-version3-activation.md
#   the same with --out=.../ov-t02b-full and
#     --file=generator/tests/fixtures/regression.js=docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/regression-v3.js
#     --file=generator/tests/fixtures/replay-wire.js=docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/replay-wire-v3.js
#
# Note on the run of 2026-11-29 (ov-t02b-run.txt): the path variable was then named $G, which PowerShell does not
# tell apart from the loop variable $g of the quick shards, so the --results files of the quick sets went to
# generator\@{id=...}\qs-g\ and player\@{id=...}\; they were moved unchanged to ov-t02b-run\qs-g\ and
# ov-t02b-run\qs-p.json and the stray folders removed (the tree is clean). The variable is $GR now.
#
# Run:
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t02b-validate.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\ov-t02b-run.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1

$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$PC = "$O\pack-precheck"
$RUN = "$PC\ov-t02b-run"
$runs = "Q:\git\sudoku\$O\runs.txt"
$GR = '../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/ov-t02b-run'
$TOOL = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/identity.cjs'
if (Test-Path $RUN) { throw "$RUN exists already" }
New-Item -ItemType Directory -Path $RUN, "$RUN\h520", "$RUN\wire", "$RUN\qs-g" | Out-Null

function Locked([string]$label, [string[]]$argv, [switch]$Exit1) {
  try {
    if ($Exit1) { Invoke-Dv3Node -Task "S-AV14-opus-pack-$label" -NodeArgs $argv -AllowExit1 6>&1 |
        Tee-Object -Append -FilePath $runs }
    else { Invoke-Dv3Node -Task "S-AV14-opus-pack-$label" -NodeArgs $argv 6>&1 | Tee-Object -Append -FilePath $runs }
  } catch {
    "PRECHECK-ERROR $label : $($_.Exception.Message)"
  }
}

$env:NODE_OPTIONS = "--require Q:\git\sudoku\$PC\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$PC\ov-t02b-engine"
"== overlay $env:C9N_OVERLAY"

Push-Location generator
"== step 5: development check"
Locked 't02b-pins' @('tests/node-runner.js', '--suite=pipeline,cache,digger,export,history,digger-target,player,help',
  "--results=$GR/pins.json") -Exit1
Locked 't02b-smoke-before' @('tests/node-runner.js', '--suite=smoke', "--results=$GR/smoke-before.json") -Exit1
Pop-Location

"== step 6: identity"
Locked 't02b-ident-qual40' @($TOOL, '--reference=docs/classic9-normal-hit-rate/evidence/sa-astra/net-swap-qualification40.json',
  "--out=$PC/ov-t02b-run/identity-qualification40.json")
Locked 't02b-ident-batch' @($TOOL, '--reference=docs/classic9-normal-hit-rate/evidence/sa-opus/netswap-check-7000-7099.json',
  "--out=$PC/ov-t02b-run/identity-7000-7099.json", '--check')

Push-Location generator
"== step 7: the 520 records"
$keys = 'classic4/veryEasy', 'classic6/veryEasy', 'classic6/hard', 'classic9/veryEasy', 'classic9/easy',
  'classic9/normal', 'classic9/hard', 'classic9/expert', 'classic9/master', 'classic9/nightmare', 'mega12/normal',
  'mega16/easy', 'diagonalX/easy', 'diagonalX/nightmare', 'hyper/hard', 'jigsaw9/normal', 'jigsaw9/master',
  'killer/easy', 'killer/hard', 'greaterThan/normal', 'greaterThan/hard', 'samurai/easy', 'sohei/veryEasy',
  'butterfly/normal', 'flower/normal', 'wordoku/normal'
foreach ($k in $keys) {
  $d = $k.Replace('/', '-')
  Locked "t02b-h520-$d" @('tests/perf.js', "--hash-key=$k", "--hash-record=$GR/h520/$d.json")
}
"== step 7: check (file-only)"
node tests/perf.js "--hash-merge=$GR/h520" --check-hashes
"h520-check exit=$LASTEXITCODE"
"== step 8: update into a copy (file-only)"
node tests/perf.js "--hash-merge=$GR/h520" --update-hashes "--hash-out=$GR/regression.js"
"h520-update exit=$LASTEXITCODE"

"== step 9: the five wires"
foreach ($id in 'G09', 'G10', 'G11', 'G12', 'G13') {
  Locked "t02b-wire-$id" @('tests/replay-fixtures.js', "--ids=$id", "--record=$GR/wire/$id.json")
}
"== step 9: check (file-only)"
node tests/replay-fixtures.js "--merge=$GR/wire" --check
"wire-check exit=$LASTEXITCODE"
"== step 10: write into a copy (file-only)"
node tests/replay-fixtures.js "--merge=$GR/wire" --write "--out=$GR/replay-wire.js"
"wire-write exit=$LASTEXITCODE"
Pop-Location

"== byte comparisons"
"regression.js equal: " + ((Get-FileHash "$RUN\regression.js").Hash -eq (Get-FileHash "$PC\regression-v3.js").Hash)
"replay-wire.js equal: " + ((Get-FileHash "$RUN\replay-wire.js").Hash -eq (Get-FileHash "$PC\replay-wire-v3.js").Hash)

"== step 11: the golden merge-check on the pre-check ledgers (preload-v3, file-only)"
$env:C9N_OVERLAY = $null
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$PC\preload-v3.cjs"
Push-Location generator
node tests/replay-goldens.js '--merge=../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/golden-v3' --check
"golden-check exit=$LASTEXITCODE"
node tests/replay-fixtures.js '--merge=../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/wire-v3' --check
"wire-v3-check exit=$LASTEXITCODE"
Pop-Location

"== step 12: quick sets on the refreshed state"
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$PC\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$PC\ov-t02b-full"
Push-Location generator
"-- after the refresh: the recheck of the 520 records and of the wires (file-only)"
node tests/perf.js "--hash-merge=$GR/h520" --check-hashes
"h520-recheck exit=$LASTEXITCODE"
node tests/replay-fixtures.js "--merge=$GR/wire" --check
"wire-recheck exit=$LASTEXITCODE"
$q = Get-Content ..\.github\scripts\generator-quick.json -Raw | ConvertFrom-Json
foreach ($g in $q.groups) { foreach ($s in $g.shards) {
  Locked "t02b-qs-$($s.id)" @('tests/node-runner.js', "--suite=$($s.suites -join ',')", "--results=$GR/qs-g/$($s.id).json")
} }
Pop-Location
Push-Location player
Locked 't02b-qs-p' @('tests/node-runner.js', "--results=$GR/qs-p.json")
Pop-Location
"== done"
