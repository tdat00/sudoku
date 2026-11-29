<#
  Runs the invocations of one family of the approved run manifest of the task pack classic9-normal-hit-rate, in order,
  under the manifest's admission rule: a locked family through the machine's lock helper (Invoke-Dv3Node, 540 s kill),
  a file-only family directly with its bound as a deadline. Written by SA-Opus (pack author).

  Run it from Q:\git\sudoku in a PowerShell process of its own, so that the output of the commands is captured too:

    pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1 `
      -Manifest docs\classic9-normal-hit-rate\manifest\run-manifest.json -Family <family id> `
      -Evidence docs\classic9-normal-hit-rate\evidence\<task id> [-From <n>] [-To <n>] [-DryRun] `
      *>> docs\classic9-normal-hit-rate\evidence\<task id>\console-<family id>.txt

  -From and -To select invocations by their 1-based number in the family (default: all). -DryRun prints the plan
  and the admission of each selected invocation and runs nothing (it also works before the approval).
  Lock lines and file-only lines go to <Evidence>\runs.txt; the seconds used go to the ledger (-Ledger, default
  docs\classic9-normal-hit-rate\evidence\allowance.json): { families: { <id>: { used, runs: [ { n, label, exit,
  seconds, at } ] } } }. An invocation that is in the ledger already is never run again.
  Exit code: 0 when every selected invocation ran and ended with a permitted exit code; 1 when the run stopped (the
  manifest is not approved, an invocation is not admitted or ran already, an exit code is not permitted, a kill,
  a timeout or no timing slot: the STOP line says which); 2 for a usage error.
#>
param(
  [Parameter(Mandatory = $true)][string]$Manifest,
  [Parameter(Mandatory = $true)][string]$Family,
  [Parameter(Mandatory = $true)][string]$Evidence,
  [int]$From = 1,
  [int]$To = 0,
  [string]$Ledger = 'docs\classic9-normal-hit-rate\evidence\allowance.json',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$repo = 'Q:\git\sudoku'
Set-Location $repo
$utf8 = [Text.UTF8Encoding]::new($false)

function Out-Line([string]$text) {
  Write-Output $text
}

function Add-Run([string]$text) {
  $runs = Join-Path $repo (Join-Path $Evidence 'runs.txt')
  [IO.Directory]::CreateDirectory((Split-Path $runs)) | Out-Null
  [IO.File]::AppendAllText($runs, $text + "`r`n", $utf8)
}

function Stop-Run([string]$why) {
  Out-Line "STOP $why"
  exit 1
}

if (-not (Test-Path $Manifest)) { Out-Line "usage: no manifest $Manifest"; exit 2 }
$m = Get-Content $Manifest -Raw | ConvertFrom-Json
$f = @($m.families | Where-Object { $_.id -eq $Family })
if ($f.Count -ne 1) { Out-Line "usage: no family $Family in $Manifest"; exit 2 }
$f = $f[0]
$n = @($f.invocations).Count
if ($To -eq 0) { $To = $n }
if ($From -lt 1 -or $To -gt $n -or $From -gt $To) { Out-Line "usage: -From $From -To $To outside 1..$n"; exit 2 }
if (-not $DryRun -and $null -eq $m.approval) { Stop-Run 'the manifest is not approved (approval is null)' }

$ledgerPath = Join-Path $repo $Ledger
if (Test-Path $ledgerPath) {
  $book = Get-Content $ledgerPath -Raw | ConvertFrom-Json -AsHashtable
} else {
  $book = @{ families = @{} }
}
function Get-Entry([string]$id) {
  if (-not $book.families.ContainsKey($id)) { $book.families[$id] = @{ used = 0.0; runs = @() } }
  return $book.families[$id]
}
function Save-Book {
  $json = ($book | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n"
  [IO.File]::WriteAllText($ledgerPath, $json + "`r`n", $utf8)
}
function Test-Ran([string]$id, [int]$k) {
  if (-not $book.families.ContainsKey($id)) { return $false }
  return @($book.families[$id].runs | Where-Object { $_.n -eq $k }).Count -gt 0
}

function Get-Need($inv, [int]$k) {
  if ($null -eq $f.pool) {
    $used = (Get-Entry $f.id).used
    return @{ remainder = [double]$f.aggregateBoundSeconds - $used; need = [double]$inv.boundSeconds }
  }
  $pool = $m.pools.($f.pool)
  $used = 0.0
  $pending = 0.0
  foreach ($pid2 in $pool.families) {
    $pf = @($m.families | Where-Object { $_.id -eq $pid2 })[0]
    if ($book.families.ContainsKey($pid2)) { $used += $book.families[$pid2].used }
    if (-not $pf.locked) {
      for ($j = 1; $j -le @($pf.invocations).Count; $j++) {
        if (-not (Test-Ran $pid2 $j) -and -not ($pid2 -eq $f.id -and $j -eq $k)) {
          $pending += [double]$pf.invocations[$j - 1].boundSeconds
        }
      }
    }
  }
  $need = if ($f.locked) { [double]$m.commandCeilingSeconds + $pending } else { [double]$inv.boundSeconds + $pending }
  return @{ remainder = [double]$pool.totalBoundSeconds - $used; need = $need }
}

if ($f.locked -and -not $DryRun) { . (Join-Path $repo 'generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1') }
$cwd = if ($f.cwd -eq '.') { $repo } else { Join-Path $repo $f.cwd }
$ranCount = 0
for ($k = $From; $k -le $To; $k++) {
  $inv = $f.invocations[$k - 1]
  $argv = [string[]]@($inv.argv)
  $show = "node " + (($argv | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' ')
  if (Test-Ran $f.id $k) { Stop-Run "$($f.id) invocation $k ($($inv.label)) ran already" }
  $adm = Get-Need $inv $k
  $admitted = $adm.remainder -ge $adm.need
  Out-Line ("=== {0} {1}/{2} {3} (bound {4} s; remainder {5:N1} s, needs {6:N1} s): {7}" -f $f.id, $k, $n,
    $inv.label, $inv.boundSeconds, $adm.remainder, $adm.need, $show)
  if (-not $admitted) { Stop-Run "$($inv.label) is not admitted: remainder $($adm.remainder) s < $($adm.need) s" }
  if ($DryRun) { continue }
  $code = $null
  $seconds = $null
  $failure = $null
  Push-Location $cwd
  try {
    if ($f.locked) {
      $collected = [Collections.Generic.List[string]]::new()
      $allow1 = @($inv.exitCodes) -contains 1
      try {
        Invoke-Dv3Node -Task $inv.label -NodeArgs $argv -AllowExit1:$allow1 6>&1 |
          ForEach-Object { $collected.Add([string]$_); Out-Line ([string]$_) }
      } catch {
        $failure = [string]$_
      }
      foreach ($line in $collected) {
        $mm = [regex]::Match($line, 'exit=(-?\d+) seconds=([\d.]+)')
        if ($mm.Success) { $code = [int]$mm.Groups[1].Value; $seconds = [double]$mm.Groups[2].Value; Add-Run $line }
      }
      if ($null -ne $failure) {
        Add-Run "$($inv.label) THROWN: $failure"
        if ($null -eq $seconds) { $seconds = if ($failure -match '540-second') { 540.0 } else { 0.0 } }
      }
    } else {
      $si = [Diagnostics.ProcessStartInfo]::new('node')
      $si.UseShellExecute = $false
      $si.WorkingDirectory = $cwd
      foreach ($a in $argv) { $si.ArgumentList.Add($a) }
      $watch = [Diagnostics.Stopwatch]::StartNew()
      $p = [Diagnostics.Process]::Start($si)
      if (-not $p.WaitForExit([int]([double]$inv.boundSeconds * 1000))) {
        $all = Get-CimInstance Win32_Process
        $owned = [Collections.Generic.List[int]]::new()
        $owned.Add($p.Id)
        for ($i = 0; $i -lt $owned.Count; $i++) {
          foreach ($child in ($all | Where-Object ParentProcessId -EQ $owned[$i])) {
            if (-not $owned.Contains([int]$child.ProcessId)) { $owned.Add([int]$child.ProcessId) }
          }
        }
        for ($i = $owned.Count - 1; $i -ge 0; $i--) { Stop-Process -Id $owned[$i] -Force -ErrorAction SilentlyContinue }
        $failure = "deadline of $($inv.boundSeconds) s reached; the process tree was stopped"
        $seconds = [math]::Round($watch.Elapsed.TotalSeconds, 3)
        Add-Run "$($inv.label) THROWN: $failure"
      } else {
        $p.WaitForExit()
        $code = $p.ExitCode
        $seconds = [math]::Round($watch.Elapsed.TotalSeconds, 3)
        $line = "$($inv.label) exit=$code seconds=$seconds (file-only)"
        Add-Run $line
        Out-Line $line
      }
    }
  } finally {
    Pop-Location
  }
  $entry = Get-Entry $f.id
  $entry.used = [double]$entry.used + [double]$seconds
  $entry.runs = @($entry.runs) + @(@{ n = $k; label = $inv.label; exit = $code; seconds = $seconds;
      at = (Get-Date).ToString('yyyy-MM-ddTHH:mm:sszzz') })
  Save-Book
  $ranCount++
  if ($null -ne $failure) { Stop-Run "$($inv.label): $failure" }
  if (-not (@($inv.exitCodes) -contains $code)) {
    Stop-Run "$($inv.label) ended with exit $code, not one of $(@($inv.exitCodes) -join ', ')"
  }
}
$usedNow = if ($book.families.ContainsKey($f.id)) { $book.families[$f.id].used } else { 0 }
Out-Line ("FAMILY {0}: {1} invocation(s) {2}; used {3:N1} s of {4} s" -f $f.id, ($To - $From + 1),
  $(if ($DryRun) { 'planned (dry run)' } else { 'ran' }), $usedNow, $f.aggregateBoundSeconds)
exit 0
