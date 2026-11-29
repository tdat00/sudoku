# SA-Opus pack pre-check, review 1 second pass (B8, the location as shell state): T01 step 4 (the argv check) read
# from T01-run-manifest.md, once without its first two lines (the block as it was) and once as it is now, each run in
# a fresh PowerShell process started from Q:\git, the developer's likely starting folder. The manifest is the trial
# manifest of the pre-check and the output file goes to this script's folder (exact replacements). Q:\git\docs does
# not exist, so the old block, which resolves its relative paths under Q:\git, can neither read nor write a file.
# File-only: no puzzle, no engine. From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\cwd-demo.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\cwd-demo.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$S = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\cwd-demo'
if (Test-Path $S) { throw "$S exists already" }
if (Test-Path Q:\git\docs) { throw 'Q:\git\docs exists: the demonstration would not be file-safe' }
New-Item -ItemType Directory -Path $S | Out-Null
$lines = [IO.File]::ReadAllLines((Resolve-Path tasks\classic9-normal-hit-rate\T01-run-manifest.md).Path)
$at = 0
while (-not $lines[$at].StartsWith('4. Argv check')) { $at++ }
while ($lines[$at].Trim() -ne '```powershell') { $at++ }
$end = $at + 1
while ($lines[$end].Trim() -ne '```') { $end++ }
$code = @($lines[($at + 1)..($end - 1)] | ForEach-Object { $_.Substring(3) })
if ($code[0] -ne "`$ErrorActionPreference = 'Stop'" -or $code[1] -ne 'Set-Location Q:\git\sudoku') { throw 'unexpected head' }
function Fix([string[]]$block, [string]$manifest, [string]$out) {
  $text = ($block -join "`r`n") + "`r`n"
  foreach ($pair in @(@('docs\classic9-normal-hit-rate\manifest\run-manifest.json', $manifest),
      @('docs\classic9-normal-hit-rate\evidence\T01\argv.txt', $out))) {
    if (($text.Length - $text.Replace($pair[0], '').Length) / $pair[0].Length -ne 1) { throw "no single $($pair[0])" }
    $text = $text.Replace($pair[0], $pair[1])
  }
  return $text
}
$trial = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\manifest-trial\run-manifest.json'
$runs = [ordered]@{
  'a. the block as it was (no error setting, no location)' = Fix $code[2..($code.Count - 1)] $trial "$S\argv-old.txt"
  'b. the block as it is now' = Fix $code $trial "$S\argv-new.txt"
  'c. the block as it is now, its manifest missing' = Fix $code "$S\no-such-manifest.json" "$S\argv-missing.txt"
}
$k = 0
foreach ($name in $runs.Keys) {
  $k++
  [IO.File]::WriteAllText("Q:\git\sudoku\$S\block-$k.ps1", $runs[$name], [Text.UTF8Encoding]::new($false))
  Push-Location Q:\git
  try { $out = @(pwsh -NoProfile -File "Q:\git\sudoku\$S\block-$k.ps1" 2>&1 | ForEach-Object { "$_" }); $code2 = $LASTEXITCODE }
  finally { Pop-Location }
  "=== $name (started from Q:\git): exit $code2"
  $out | Where-Object { $_.Trim() -ne '' } | ForEach-Object { $_.TrimEnd() }
}
'--- observations'
"files written: $((@(Get-ChildItem $S -Filter 'argv-*.txt' -Name)) -join ', ')"
"Q:\git\docs exists afterwards: $(Test-Path Q:\git\docs)"
