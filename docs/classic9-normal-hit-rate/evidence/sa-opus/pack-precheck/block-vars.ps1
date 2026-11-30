# SA-Opus pack pre-check, review 1 second pass (finding B8): every PowerShell block of the task pack is parsed with the
# PowerShell parser. A block is in order when it starts with `$ErrorActionPreference = 'Stop'` and its location
# (Set-Location or cd to an absolute folder) and when it assigns every variable it reads: a task block runs in a
# fresh process (the developer's shell keeps no state between calls), so such a variable would be empty there. The
# template blocks of check-list 4.4 hold `<placeholders>`; their parse error is expected. File-only: nothing is run.
# From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\block-vars.ps1 `
#     *> docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\block-vars.txt
#
# -Scan <path>, ... scans those Markdown files instead of the pack (review 2: the prepared blocks of option (a)).
param([string[]]$Scan = @())
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$automatic = @('_', 'PSItem', 'true', 'false', 'null', 'LASTEXITCODE', 'Matches', 'args', 'input', 'this', 'PWD', 'HOME',
  'ErrorActionPreference', 'PSScriptRoot', 'PSCommandPath', 'Host')
$files = if ($Scan.Count -gt 0) { @($Scan | ForEach-Object { Get-Item $_ }) } else {
  @(Get-ChildItem tasks\classic9-normal-hit-rate\*.md | Where-Object { $_.Name -notmatch '^(review|response)-' } |
    Sort-Object Name) }
$blocks = 0
$open = 0
foreach ($file in $files) {
  $lines = [IO.File]::ReadAllLines($file.FullName)
  $step = '(before the steps)'
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '^(\d+)\. ') { $step = "step $($Matches[1])" }
    elseif ($lines[$i] -match '^#{2,4} (.+)$') { $step = $Matches[1] }
    if ($lines[$i].Trim() -ne '```powershell') { continue }
    $indent = $lines[$i].Length - $lines[$i].TrimStart().Length
    $start = $i + 1
    $j = $start
    while ($lines[$j].Trim() -ne '```') { $j++ }
    $code = ($lines[$start..($j - 1)] | ForEach-Object { if ($_.Length -ge $indent) { $_.Substring($indent) } else { $_.TrimStart() } }) -join "`n"
    $i = $j
    $blocks++
    $tokens = $null
    $errors = $null
    $ast = [System.Management.Automation.Language.Parser]::ParseInput($code, [ref]$tokens, [ref]$errors)
    $assigned = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.AssignmentStatementAst] }, $true) | ForEach-Object {
      $_.Left.FindAll({ param($n) $n -is [System.Management.Automation.Language.VariableExpressionAst] }, $true) |
        ForEach-Object { [void]$assigned.Add($_.VariablePath.UserPath) }
    }
    $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.ForEachStatementAst] }, $true) |
      ForEach-Object { [void]$assigned.Add($_.Variable.VariablePath.UserPath) }
    $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.ParameterAst] }, $true) |
      ForEach-Object { [void]$assigned.Add($_.Name.VariablePath.UserPath) }
    $used = @($ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.VariableExpressionAst] }, $true) |
      ForEach-Object { $_.VariablePath.UserPath } | Where-Object { $_ -notmatch '^env:' -and $automatic -notcontains $_ } |
      Sort-Object -Unique)
    $free = @($used | Where-Object { -not $assigned.Contains($_) })
    $where = '{0}:{1} ({2})' -f $file.Name, ($start + 1), $step
    $head = @($code -split "`n" | Where-Object { $_.Trim() -ne '' } | Select-Object -First 2)
    $init = ($head.Count -eq 2) -and ($head[0].Trim() -eq "`$ErrorActionPreference = 'Stop'") -and
      ($head[1].Trim() -match '^(Set-Location|cd) Q:\\git\\sudoku(\\generator|\\player)?$')
    if (-not $init) { $open++; "INIT $where : the block does not start with the error setting and its location" }
    if ($errors.Count -gt 0) { "PARSE ERROR $where : $($errors[0].Message)" }
    if ($free.Count -gt 0) { $open++; "FREE $where : " + (($free | ForEach-Object { '$' + $_ }) -join ', ') }
    elseif ($init) { "ok   $where" }
  }
}
"BLOCKS $blocks parsed; $open problem(s) (INIT: no error setting and location at the start; FREE: a variable read but not assigned)"
