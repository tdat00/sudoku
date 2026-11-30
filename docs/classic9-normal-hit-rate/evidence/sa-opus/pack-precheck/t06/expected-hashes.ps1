# SA-Opus pack pre-check for T06: the expected bytes of the 14 files that T06 changes. It applies the literal edits
# of the task file itself (55 edits since review 2, G2 included; until then the 54 edits of draft-2.md and
# draft-2-qual.md) with ../apply-edits.cjs, runs the row-replacement block of T06 (table-block.ps1) on the copy of the
# published qualification page, normalizes every copy with the repository's NORM tool, checks its format, and writes
# the SHA-256 of each (expected-hashes.txt). Scratch copies are removed. File-only. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\expected-hashes.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\expected-hashes-run.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$T = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06'
$OV = "$T\ov-hashes"
$S = "$T\scratch-expected"
if ((Test-Path $OV) -or (Test-Path $S)) { throw 'scratch exists already' }
node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs "--out=$OV" "--task=tasks\classic9-normal-hit-rate\T06-publish-gained-levels.md" |
  Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$map = Get-Content "$OV\map.json" -Raw | ConvertFrom-Json
$paths = @($map.PSObject.Properties.Name | Sort-Object)
foreach ($rel in $paths) {
  $dest = Join-Path $S $rel
  New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
  Copy-Item $map.$rel $dest
}
Remove-Item -Recurse -Force $OV
# The table block of T06 on the copy of the page, in a fresh process (only its page path differs).
$block = [IO.File]::ReadAllText((Resolve-Path "$T\table-block.ps1").Path)
$old = "`$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path"
$sim = $block.Replace($old, "`$page = (Resolve-Path '$S\docs\difficulty-rating\qualification.md').Path")
if ($sim -eq $block) { throw 'no page line' }
[IO.File]::WriteAllText("Q:\git\sudoku\$T\table-block-sim.ps1", $sim, [Text.UTF8Encoding]::new($false))
$out = @(pwsh -NoProfile -File "Q:\git\sudoku\$T\table-block-sim.ps1" 2>&1 | ForEach-Object { "$_" })
Remove-Item "$T\table-block-sim.ps1"
"table block: $($out -join ' ')"
node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs @($paths | ForEach-Object { (Join-Path $S $_) })
$lines = @()
foreach ($rel in $paths) {
  $lines += '{0}  {1}' -f (Get-FileHash (Join-Path $S $rel) -Algorithm SHA256).Hash, $rel
}
$lines | Set-Content -Encoding utf8NoBOM "$T\expected-hashes.txt"
$lines
"the page equals qualification-expected.md: " + ((Get-FileHash (Join-Path $S 'docs\difficulty-rating\qualification.md')).Hash -eq
  (Get-FileHash "$T\qualification-expected.md").Hash)
$check = @'
const fs = require('fs');
const cf = require('./docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-format.cjs');
const S = process.argv[2];
const paths = process.argv.slice(3);
let bad = 0;
paths.forEach((rel) => {
  const p = cf.checkFile('HEAD', S + '/' + rel);
  if (p.length) { bad += p.length; console.log('FORMAT ' + rel + ': ' + p.slice(0, 3).join('; ')); }
  if (/^generator\/js\//.test(rel)) {
    const now = fs.readFileSync(S + '/' + rel, 'utf8').split('\r\n');
    const before = new Set(fs.readFileSync(rel, 'utf8').split('\r\n'));
    now.forEach((line, i) => {
      if (!before.has(line) && line.length > 110) { bad++; console.log('LONG ' + rel + ':' + (i + 1) + ' ' + line.length); }
    });
  }
});
console.log('format of the 14 expected files: ' + (bad === 0 ? 'no problem' : bad + ' problem(s)'));
'@
$check | node - ($S -replace '\\', '/') @($paths)
Remove-Item -Recurse -Force $S
"scratch removed: $(-not (Test-Path $S))"
