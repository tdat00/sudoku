# SA-Opus pack pre-check, review 1 (findings B6a and B6b): runs the focused tests that changed, with the edits of
# T02a (red: edit B1 alone; green: all of T02a) and of T02a and T02b (with the expected fixtures) applied in memory.
# Every run goes through the machine's lock helper; outputs in pack-precheck/r2-validate/. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\r2-validate.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\r2-validate.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
$PC = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck'
$RUN = "$PC\r2-validate"
$runs = 'Q:\git\sudoku\docs\classic9-normal-hit-rate\evidence\sa-opus\runs.txt'
$RES = '../docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/r2-validate'
if (Test-Path $RUN) { throw "$RUN exists already" }
New-Item -ItemType Directory -Path $RUN | Out-Null
$t02a = 'tasks/classic9-normal-hit-rate/T02a-swap-rule-staged.md'
$t02b = 'tasks/classic9-normal-hit-rate/T02b-version3-activation.md'
$pcs = $PC.Replace('\', '/')
node "$pcs/apply-edits.cjs" "--out=$pcs/ov-r2-red" "--task=$t02a" --only=B1
node "$pcs/apply-edits.cjs" "--out=$pcs/ov-r2-green" "--task=$t02a"
node "$pcs/apply-edits.cjs" "--out=$pcs/ov-r2-t02b" "--task=$t02a" "--task=$t02b" `
  "--file=generator/tests/fixtures/regression.js=$pcs/regression-v3.js" `
  "--file=generator/tests/fixtures/replay-wire.js=$pcs/replay-wire-v3.js"

function Locked([string]$label, [string]$overlay, [string[]]$argv) {
  $env:NODE_OPTIONS = "--require Q:\git\sudoku\$PC\preload-overlay.cjs"
  $env:C9N_OVERLAY = "Q:\git\sudoku\$PC\$overlay"
  "== $label (overlay $overlay)"
  try {
    Invoke-Dv3Node -Task "S-AV14-opus-pack-$label" -NodeArgs $argv -AllowExit1 6>&1 | Tee-Object -Append -FilePath $runs
  } catch {
    "PRECHECK-ERROR $label : $($_.Exception.Message)"
  }
  $env:NODE_OPTIONS = $null
  $env:C9N_OVERLAY = $null
}

Push-Location generator
Locked 'r2-red' 'ov-r2-red' @('tests/node-runner.js', '--suite=pipeline', '--filter=S-AV14', "--results=$RES/red.json")
Locked 'r2-green' 'ov-r2-green' @('tests/node-runner.js', '--suite=pipeline', '--filter=S-AV14', "--results=$RES/green.json")
Locked 'r2-t02b-focused' 'ov-r2-t02b' @('tests/node-runner.js', '--suite=pipeline', '--filter=S-AV14',
  "--results=$RES/t02b-focused.json")
Locked 'r2-t02b-history-cache' 'ov-r2-t02b' @('tests/node-runner.js', '--suite=history,cache',
  "--results=$RES/t02b-history-cache.json")
Pop-Location
foreach ($o in 'ov-r2-red', 'ov-r2-green', 'ov-r2-t02b') { Remove-Item -LiteralPath (Join-Path $PC $o) -Recurse }
"== done"
