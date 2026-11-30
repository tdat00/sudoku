# SA-Opus pack pre-check of ruling T06-SP2 (classic9-normal-hit-rate T06, the owner's answers Q-c9n-pub-2 (a) and
# Q-c9n-pub-3 (a)): the amended task file end to end, file-only, on the bytes of the entry commit of T06 and on the
# developer's tree as it stands at SP-2. Nothing in the tree changes; the scratch folders are removed at the end.
#   (1) The bytes of the entry commit (export-head.cjs) + edits A1 to P5 (../../apply-edits.cjs) + the block of step 7,
#       read from the task, on a scratch page + the amendment edits S1 to S39 (`--prefix=Amendment`); NORM; the
#       SHA-256 of the 14 files against the list of step 8, read from the task; `jigsaw.js` and `jigsaw.test.js`
#       against the entry bytes.
#   (2) The resume: the block R1, read from the task, in a fresh process on the developer's tree (its record folder
#       replaced by a scratch copy of the seven records it reads); the amendment edits on a copy of the developer's 14
#       files; NORM; the same list of step 8.
#   (3) With the final bytes served in memory (../../preload-overlay.cjs): the blocks of steps 9 (the offers) and 14
#       (the identities), read from the task, in fresh processes; manual-static.cjs; the manual inventory
#       (`--list-tests`, file-only) against ../inventory-base.json. With the entry bytes in memory: the block of
#       step 1 (its record).
#   (4) The focused count of step 9 from the quick-set records of run-3 (qs-run-sp2.ps1), when they exist.
# From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\sp2\validate-sp2.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\sp2\validate-sp2.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$T = "$O\pack-precheck\t06\sp2"
$task = 'tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md'
$entry = 'ae34db83'
$B = "$T\scratch-entry"
$S = "$T\scratch-final"
$RS = "$T\scratch-resume"
$EVS = "$T\scratch-ev"
$OV1 = "$T\ov-1"
$OV2 = "$T\ov-2"
$OV3 = "$T\ov-final"
$OVB = "$T\ov-entry"
$OVR = "$T\ov-resume"
$scratch = @($B, $S, $RS, $EVS, $OV1, $OV2, $OV3, $OVB, $OVR)
foreach ($d in $scratch) { if (Test-Path $d) { throw "scratch $d exists already" } }
$rels = @('DEVELOPERGUIDE.md', 'DEVELOPERGUIDE.vn.md', 'docs/difficulty-rating/qualification.md', 'generator/design.md',
  'generator/js/variants/extra-regions.js', 'generator/js/variants/jigsaw.js', 'generator/js/variants/wordoku.js',
  'generator/tests/fixtures/perf-helper.js', 'generator/tests/manual/extra-regions.test.js',
  'generator/tests/manual/jigsaw.test.js', 'generator/tests/manual/wordoku.test.js',
  'generator/tests/suites/manual-corpus.test.js', 'USERGUIDE.md', 'USERGUIDE.vn.md')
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
  $file = "Q:\git\sudoku\$T\run-$name.ps1"
  [IO.File]::WriteAllText($file, $code, [Text.UTF8Encoding]::new($false))
  Push-Location Q:\git
  try { $out = @(pwsh -NoProfile -File $file 2>&1 | ForEach-Object { "$_" }); $exit = $LASTEXITCODE } finally { Pop-Location }
  Remove-Item $file
  return [pscustomobject]@{ out = $out; exit = $exit }
}
function Copy-Overlay([string]$ov, [string]$dest) {
  $map = Get-Content "$ov\map.json" -Raw | ConvertFrom-Json
  foreach ($p in $map.PSObject.Properties) {
    $to = Join-Path $dest $p.Name
    New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
    Copy-Item $p.Value $to -Force
  }
  return @($map.PSObject.Properties).Count
}
function Overlay-Of([string]$ov, [string]$dir) {
  $files = @($rels | ForEach-Object { "--file=$_=$(Join-Path $dir $_)" })
  node "$O/pack-precheck/apply-edits.cjs" "--out=$ov" "--task=$task" '--only=__none__' @files | Select-Object -Last 1
  if ($LASTEXITCODE -ne 0) { throw "overlay $ov exit $LASTEXITCODE" }
}
function Hash-Check([string]$dir, [string]$label) {
  $b8 = Get-Block '8. **The bytes of the 14 files.**'
  $want = [ordered]@{}
  foreach ($m in [regex]::Matches($b8, "'([^']+)' = '([^']+)'")) { $want[$m.Groups[1].Value] = $m.Groups[2].Value }
  $equal = 0
  foreach ($rel in $want.Keys) {
    $have = (Get-FileHash (Join-Path $dir $rel) -Algorithm SHA256).Hash
    if ($have -eq $want[$rel]) { $equal++ } else { "  DIFFERS $rel (have $have)" }
  }
  "  ${label}: listed $($want.Count), the same paths as the edited ones: $((($want.Keys | Sort-Object) -join ',') -eq (($rels | Sort-Object) -join ','))"
  "  ${label}: files equal to the expected bytes of step 8: $equal of $($want.Count)"
}

"== (1) the entry bytes ($entry) + A1 to P5 + step 7 + S1 to S39"
node "$T\export-head.cjs" "--out=$B" "--commit=$entry" @rels | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "export-head exit $LASTEXITCODE" }
"edits A1 to P5: $(@($lines | Where-Object { $_ -match '^#### Edit ' }).Count); amendment edits: $(@($lines | Where-Object { $_ -match '^#### Amendment ' }).Count)"
node "$O/pack-precheck/apply-edits.cjs" "--out=$OV1" "--task=$task" "--base=$B" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits A1-P5 exit $LASTEXITCODE" }
New-Item -ItemType Directory -Path $S | Out-Null
foreach ($rel in $rels) { $to = Join-Path $S $rel; New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null; Copy-Item (Join-Path $B $rel) $to }
"copied from the overlay of A1 to P5: $(Copy-Overlay $OV1 $S)"
$b7 = Edit-Once (Get-Block '7. **The table of the published page.**') "`$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path" "`$page = (Resolve-Path '$S\docs\difficulty-rating\qualification.md').Path"
$b7 = Edit-Once $b7 "`$rows = (Resolve-Path 'docs\classic9-normal-hit-rate\evidence\T04\qualification.md').Path" "`$rows = (Resolve-Path 'Q:\git\sudoku\docs\classic9-normal-hit-rate\evidence\T04\qualification.md').Path"
$r = Run-Fresh 'step7' $b7
"step 7 on the scratch page, exit $($r.exit): $($r.out -join ' | ')"
node "$O/pack-precheck/apply-edits.cjs" "--out=$OV2" "--task=$task" '--prefix=Amendment' "--base=$S" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits S1-S39 exit $LASTEXITCODE" }
"copied from the overlay of S1 to S39: $(Copy-Overlay $OV2 $S)"
node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs @($rels | ForEach-Object { Join-Path $S $_ })
Hash-Check $S 'from the entry'
foreach ($rel in 'generator/js/variants/jigsaw.js', 'generator/tests/manual/jigsaw.test.js') {
  "  $rel equal to the entry bytes: $((Get-FileHash (Join-Path $S $rel)).Hash -eq (Get-FileHash (Join-Path $B $rel)).Hash)"
}
New-Item -ItemType Directory -Force "$T\out" | Out-Null
Copy-Item "$S\docs\difficulty-rating\qualification.md" "$T\out\qualification-expected.md" -Force
@($rels | ForEach-Object { '{0}  {1}' -f (Get-FileHash (Join-Path $S $_) -Algorithm SHA256).Hash, $_ }) |
  Set-Content -Encoding utf8NoBOM "$T\out\expected-hashes.txt"
"  written: out\qualification-expected.md, out\expected-hashes.txt"

"== (2) the resume on the developer's tree"
New-Item -ItemType Directory -Path $EVS | Out-Null
foreach ($f in 'hashes.txt', 'support-after.txt', 'focused.txt', 'focused.json', 'lists.txt', 'loop.txt', 'outcomes.txt') {
  Copy-Item "docs\classic9-normal-hit-rate\evidence\T06\$f" "$EVS\$f"
}
$EV = "`$ev = 'docs\classic9-normal-hit-rate\evidence\T06'"
$bR1 = Edit-Once (Get-Block '- **R1. The start state (file-only).**') $EV "`$ev = 'Q:\git\sudoku\$EVS'"
$bR1 = Edit-Once $bR1 'Set-Location Q:\git\sudoku' 'Set-Location Q:\git\sudoku'
$r = Run-Fresh 'R1' $bR1
"R1 on the developer's tree, exit $($r.exit):"
$r.out | Select-Object -Last 2 | ForEach-Object { "  $_" }
New-Item -ItemType Directory -Path $RS | Out-Null
foreach ($rel in $rels) { $to = Join-Path $RS $rel; New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null; Copy-Item $rel $to }
node "$O/pack-precheck/apply-edits.cjs" "--out=$OVR" "--task=$task" '--prefix=Amendment' "--base=$RS" | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits S1-S39 on the developer's copy exit $LASTEXITCODE" }
"copied from the overlay of S1 to S39: $(Copy-Overlay $OVR $RS)"
node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs @($rels | ForEach-Object { Join-Path $RS $_ })
Hash-Check $RS 'resumed'

"== (3) the final bytes in memory"
Overlay-Of $OV3 $S
Overlay-Of $OVB $B
$env:NODE_OPTIONS = "--require Q:\git\sudoku\$O\pack-precheck\preload-overlay.cjs"
$env:C9N_OVERLAY = "Q:\git\sudoku\$OVB"
New-Item -ItemType Directory -Path "$EVS\fresh" | Out-Null
$b1 = Edit-Once (Get-Block '1. Perform the task entry') $EV "`$ev = 'Q:\git\sudoku\$EVS\fresh'"
$r = Run-Fresh 'step1' $b1
"step 1 (its record; the entry bytes in memory), exit $($r.exit):"
$r.out | ForEach-Object { "  $_" }
$env:C9N_OVERLAY = "Q:\git\sudoku\$OV3"
$b9 = Edit-Once (Get-Block '9. **The offers and the focused suites.**' 1) $EV "`$ev = 'Q:\git\sudoku\$EVS\fresh'"
$r = Run-Fresh 'step9' $b9
"step 9, the offers, exit $($r.exit):"
$r.out | ForEach-Object { "  $_" }
$b14 = Edit-Once (Get-Block '14. **The identities (file-only).**') $EV "`$ev = 'Q:\git\sudoku\$EVS\fresh'"
$r = Run-Fresh 'step14' $b14
"step 14, exit $($r.exit):"
$r.out | ForEach-Object { "  $($_.Substring(0, [Math]::Min(150, $_.Length)))" }
"manual-static (the final page):"
node "$O/pack-precheck/t06/manual-static.cjs" "--page=$S/docs/difficulty-rating/qualification.md" | Select-String -Pattern '^(FAIL|MANUAL STATIC|support:)' | ForEach-Object { "  $_" }
"  exit $LASTEXITCODE"
"manual inventory (--list-tests, file-only):"
Push-Location generator
$inv = "../$($T.Replace('\', '/'))/scratch-ev/inventory-sp2.json"
$null = & node tests/node-runner.js --manual "--list-tests=$inv" 2>&1
Pop-Location
$env:NODE_OPTIONS = $null
$env:C9N_OVERLAY = $null
@'
const fs = require('fs');
const [base, now] = process.argv.slice(-2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const name = (t) => t.fullName || [t.suite].concat(t.path || [], [t.name]).join(' > ');
const a = new Set(base.tests.map(name));
const b = new Set(now.tests.map(name));
const added = [...b].filter((n) => !a.has(n));
const removed = [...a].filter((n) => !b.has(n));
console.log('  base ' + a.size + ' tests, final ' + b.size + '; added ' + added.length + ', removed ' + removed.length);
added.forEach((n) => console.log('  + ' + n));
removed.forEach((n) => console.log('  - ' + n));
'@ | node - "$O\pack-precheck\t06\inventory-base.json" "$EVS\inventory-sp2.json"

"== (4) the focused count of step 9 from run-3"
if (Test-Path "$T\run-3\qs-g") {
@'
const fs = require('fs');
const dir = process.argv[process.argv.length - 1];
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
console.log('  ' + want.map((s) => s + ' ' + n[s]).join(', ') + '; total ' + want.reduce((a, s) => a + n[s], 0) + ', not passed ' + failed);
'@ | node - "$T\run-3\qs-g"
} else { '  run-3 not present yet' }

foreach ($d in $scratch) { if (Test-Path $d) { Remove-Item -Recurse -Force $d } }
"scratch removed: $(@($scratch | Where-Object { Test-Path $_ }).Count -eq 0)"
