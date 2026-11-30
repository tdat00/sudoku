# SA-Opus pack pre-check for T06: the expected published qualification page. It applies the literal edits P1 to P5
# (draft-2-qual.md) with ../apply-edits.cjs, then runs the row-replacement block of T06 (table-block.ps1, the same
# text as the task's, with only the page path replaced by the expected copy) in a fresh process. File-only. From
# Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\expected-qual.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\expected-qual.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$T = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06'
$OV = "$T\ov-qual"
$EXP = "$T\qualification-expected.md"
if ((Test-Path $OV) -or (Test-Path $EXP)) { throw 'the scratch overlay or the expected file exists already' }
node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs "--out=$OV" "--task=$T\draft-2-qual.md"
if ($LASTEXITCODE -ne 0) { throw "apply-edits exit $LASTEXITCODE" }
$map = Get-Content "$OV\map.json" -Raw | ConvertFrom-Json
Copy-Item $map.'docs/difficulty-rating/qualification.md' $EXP
Remove-Item -Recurse -Force $OV
$block = [IO.File]::ReadAllText((Resolve-Path "$T\table-block.ps1").Path)
$old = "`$page = (Resolve-Path 'docs\difficulty-rating\qualification.md').Path"
if (($block.Length - $block.Replace($old, '').Length) / $old.Length -ne 1) { throw 'no single page line' }
$sim = $block.Replace($old, "`$page = (Resolve-Path '$EXP').Path")
[IO.File]::WriteAllText("Q:\git\sudoku\$T\table-block-sim.ps1", $sim, [Text.UTF8Encoding]::new($false))
Push-Location Q:\git
$out = @(pwsh -NoProfile -File "Q:\git\sudoku\$T\table-block-sim.ps1" 2>&1 | ForEach-Object { "$_" })
$code = $LASTEXITCODE
Pop-Location
Remove-Item "$T\table-block-sim.ps1"
"block exit $code"
$out
$e = [IO.File]::ReadAllLines((Resolve-Path $EXP).Path)
$r = [IO.File]::ReadAllLines((Resolve-Path 'docs\classic9-normal-hit-rate\evidence\T04\qualification.md').Path)
"expected lines: $($e.Count); its last 135 lines equal the T04 rows: " +
  ((($e[($e.Count - 135)..($e.Count - 1)]) -join "`n") -eq (($r[2..136]) -join "`n"))
"sha256: " + (Get-FileHash $EXP -Algorithm SHA256).Hash
@'
const cf = require('./docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-format.cjs');
const p = cf.checkFile('HEAD', 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/qualification-expected.md');
console.log('format of the expected page: ' + (p.length === 0 ? 'no problem' : p.join('; ')));
'@ | node -
