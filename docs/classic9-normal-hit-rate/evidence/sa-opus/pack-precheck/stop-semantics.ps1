# SA-Opus pack pre-check, review 1 second pass (finding B8): what `$ErrorActionPreference = 'Stop'` changes in the
# PowerShell of this machine for the constructs of the task blocks. A native command's exit code and its stderr do
# not stop a block; a missing input file does. Runs node -e only (no engine). From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\stop-semantics.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\stop-semantics.txt
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
"pwsh $($PSVersionTable.PSVersion); PSNativeCommandUseErrorActionPreference=$PSNativeCommandUseErrorActionPreference"
node -e "process.exit(3)"
"1. native exit 3 without output: continues, exit=$LASTEXITCODE"
$x = (node -e "console.error('boom on stderr'); process.exit(2)" 2>&1) -join ' '
"2. native stderr through 2>&1 and -join: continues, exit=$LASTEXITCODE, text=$x"
$f = 'docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\stop-semantics-append.txt'
if (Test-Path $f) { Remove-Item $f }
node -e "console.log('out'); console.error('err'); process.exit(1)" *>> $f
"3. native stdout and stderr appended with *>>: continues, exit=$LASTEXITCODE, file lines=$(@(Get-Content $f).Count)"
Remove-Item $f
try { $null = Get-Content 'Q:\git\sudoku\no-such-file.json' -Raw; '4. missing file: continued (unexpected)' }
catch { "4. Get-Content of a missing file: throws ($($_.Exception.GetType().Name))" }
try { Select-String -Path 'Q:\git\sudoku\no-such-file.txt' -Pattern 'x' | Out-Null; '5. continued (unexpected)' }
catch { "5. Select-String on a missing file: throws ($($_.Exception.GetType().Name))" }
try { 'x' | Set-Content -Encoding utf8NoBOM 'Q:\git\sudoku\no-such-folder\x.txt'; '6. continued (unexpected)' }
catch { "6. Set-Content into a missing folder: throws ($($_.Exception.GetType().Name))" }
