<#
  Runs the invocations of one family of the approved run manifest of the task pack classic9-normal-hit-rate, in order,
  under the manifest's admission rule: a locked family through the machine's lock helper (Invoke-Dv3Node, 540 s kill),
  a file-only family directly with its bound as a deadline. Written by SA-Opus (pack author); version 2 (review 1,
  finding B2: fail closed on the approval, on an interrupted start and on an overrun).

  Run it from Q:\git\sudoku in a PowerShell process of its own, so that the output of the commands is captured too:

    pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1 `
      -Manifest docs\classic9-normal-hit-rate\manifest\run-manifest.json -Family <family id> `
      -Evidence docs\classic9-normal-hit-rate\evidence\<task id> [-From <n>] [-To <n>] [-DryRun] `
      *>> docs\classic9-normal-hit-rate\evidence\<task id>\console-<family id>.txt

  -From and -To select invocations by their 1-based number in the family (default: all). -DryRun prints the plan
  and the admission of each selected invocation and runs nothing (it also works before the approval, and it takes
  no lease and writes nothing). -Ledger (default docs\classic9-normal-hit-rate\evidence\allowance.json) and -Helper
  (default the lock helper of MS18c) exist for the runner's own tests; the tasks never pass them.

  Guarantees:
  - Approval: only `approval: { status: 'approved', owner, messageId, approvedAt }` (the three texts not empty) is
    accepted; null, false, a missing field or another status stops before any process starts.
  - Lease: the run holds `<ledger>.lease` (created new, exclusive, deleted when the run ends, also when it is killed);
    a second driver of the same ledger stops before it starts any process.
  - Journal: before it starts a command the runner writes the invocation to the ledger with `state: 'started'`, its
    admission and its start time; it replaces that entry with the terminal one (`done`, `failed`, `unknown` or
    `not-started`) only afterwards. A `started` entry left by an interrupted run blocks every further dispatch of
    the ledger (unknown work, never zero), and every terminal entry blocks a second run of its invocation. Both are
    reconciled by the orchestrator and the pack author; another run needs a priced amendment approved by the owner.
  - Receipt: a locked command is `done` only with exactly one helper line `<label> exit=<code> seconds=<s>` (a whole
    exit code, a finite number of seconds of at least 0); without it the entry is `unknown` and charged with the
    runner's own wall time. "No timing slot" and "Timing-slot race; no command started" are `not-started` (0 s).
  - Charge and overrun: every second is charged before the runner decides whether to go on. In a family without a
    pool, an invocation above its `boundSeconds` or a family total above `aggregateBoundSeconds` is an overrun that
    stops the run, the last invocation included. In the pool `qualification` a cell may exceed its own forecast,
    but the pool total above `totalBoundSeconds` stops the run, and the admission of every next invocation keeps
    540 s plus the file-only bounds still to run.
  - Exit code: 0 when every selected invocation ended with a permitted exit code (the FAMILY line lists the exits of
    the commands); 1 when the run stopped (the STOP line says why); 2 for a usage error.
  Lock lines and terminal states go to <Evidence>\runs.txt; the ledger is { schema: 'c9n-allowance-2', families:
  { <id>: { used, runs: [ { n, label, state, admission, startedAt, endedAt, exit, seconds, overrun, note } ] } } }.
#>
param(
  [Parameter(Mandatory = $true)][string]$Manifest,
  [Parameter(Mandatory = $true)][string]$Family,
  [Parameter(Mandatory = $true)][string]$Evidence,
  [int]$From = 1,
  [int]$To = 0,
  [string]$Ledger = 'docs\classic9-normal-hit-rate\evidence\allowance.json',
  [string]$Helper = 'generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$repo = 'Q:\git\sudoku'
Set-Location $repo
$utf8 = [Text.UTF8Encoding]::new($false)
$lease = $null

function Out-Line([string]$text) {
  Write-Output $text
}

function Add-Run([string]$text) {
  $runs = Join-Path $repo (Join-Path $Evidence 'runs.txt')
  [IO.Directory]::CreateDirectory((Split-Path $runs)) | Out-Null
  [IO.File]::AppendAllText($runs, $text + "`r`n", $utf8)
}

function Close-Lease {
  if ($null -ne $script:lease) {
    $script:lease.Dispose()
    $script:lease = $null
  }
}

function Stop-Run([string]$why) {
  Out-Line "STOP $why"
  Close-Lease
  exit 1
}

function Now-Text {
  return (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss.fffzzz')
}

function Test-Text($value) {
  # a non-empty value (ConvertFrom-Json reads an ISO time as a DateTime and a long number as a number)
  return $null -ne $value -and -not ($value -is [bool]) -and -not [string]::IsNullOrWhiteSpace([string]$value)
}

if (-not (Test-Path $Manifest)) { Out-Line "usage: no manifest $Manifest"; exit 2 }
$m = Get-Content $Manifest -Raw | ConvertFrom-Json -DateKind String
$f = @($m.families | Where-Object { $_.id -eq $Family })
if ($f.Count -ne 1) { Out-Line "usage: no family $Family in $Manifest"; exit 2 }
$f = $f[0]
$n = @($f.invocations).Count
if ($To -eq 0) { $To = $n }
if ($From -lt 1 -or $To -gt $n -or $From -gt $To) { Out-Line "usage: -From $From -To $To outside 1..$n"; exit 2 }

if (-not $DryRun) {
  $ap = $m.approval
  $approved = $ap -is [pscustomobject] -and $ap.status -is [string] -and $ap.status -eq 'approved' -and
    (Test-Text $ap.owner) -and (Test-Text $ap.messageId) -and (Test-Text $ap.approvedAt)
  if (-not $approved) {
    $shown = if ($null -eq $ap) { 'null' } else { ($ap | ConvertTo-Json -Compress -Depth 4) }
    Stop-Run "the manifest is not approved (approval is $shown; it needs status 'approved', owner, messageId and approvedAt)"
  }
}

$ledgerPath = Join-Path $repo $Ledger
if (-not $DryRun) {
  [IO.Directory]::CreateDirectory((Split-Path $ledgerPath)) | Out-Null
  try {
    $script:lease = [IO.FileStream]::new($ledgerPath + '.lease', [IO.FileMode]::CreateNew, [IO.FileAccess]::Write,
      [IO.FileShare]::None, 4096, [IO.FileOptions]::DeleteOnClose)
    $mark = $utf8.GetBytes("$PID|$Family|$(Now-Text)")
    $script:lease.Write($mark, 0, $mark.Length)
    $script:lease.Flush()
  } catch {
    $script:lease = $null
    Stop-Run "the ledger $Ledger is leased by another driver ($($ledgerPath).lease exists): no command was started"
  }
}

if (Test-Path $ledgerPath) {
  $book = Get-Content $ledgerPath -Raw | ConvertFrom-Json -AsHashtable -DateKind String
} else {
  $book = @{ schema = 'c9n-allowance-2'; families = @{} }
}
if ($book.schema -ne 'c9n-allowance-2' -or -not ($book.families -is [hashtable])) {
  Stop-Run "the ledger $Ledger is not a c9n-allowance-2 ledger"
}

function Get-Entry([string]$id) {
  if (-not $book.families.ContainsKey($id)) { $book.families[$id] = @{ used = 0.0; runs = @() } }
  return $book.families[$id]
}

function Save-Book {
  $json = ($book | ConvertTo-Json -Depth 12) -replace "`r?`n", "`r`n"
  $tmp = $ledgerPath + '.tmp'
  [IO.File]::WriteAllText($tmp, $json + "`r`n", $utf8)
  [IO.File]::Move($tmp, $ledgerPath, $true)
}

function Get-Runs([string]$id, [int]$k) {
  if (-not $book.families.ContainsKey($id)) { return @() }
  return @($book.families[$id].runs | Where-Object { $_.n -eq $k })
}

function Get-Unresolved {
  $open = @()
  foreach ($id in $book.families.Keys) {
    foreach ($r in @($book.families[$id].runs)) {
      if ($r.state -eq 'started') { $open += "$id $($r.n) $($r.label) (started $($r.startedAt))" }
    }
  }
  return $open
}

function Get-PoolUsed($pool) {
  $used = 0.0
  foreach ($pid2 in $pool.families) {
    if ($book.families.ContainsKey($pid2)) { $used += [double]$book.families[$pid2].used }
  }
  return $used
}

function Get-Need($inv, [int]$k) {
  if ($null -eq $f.pool) {
    $used = (Get-Entry $f.id).used
    return @{ remainder = [double]$f.aggregateBoundSeconds - $used; need = [double]$inv.boundSeconds }
  }
  $pool = $m.pools.($f.pool)
  $pending = 0.0
  foreach ($pid2 in $pool.families) {
    $pf = @($m.families | Where-Object { $_.id -eq $pid2 })[0]
    if (-not $pf.locked) {
      for ($j = 1; $j -le @($pf.invocations).Count; $j++) {
        if ((Get-Runs $pid2 $j).Count -eq 0 -and -not ($pid2 -eq $f.id -and $j -eq $k)) {
          $pending += [double]$pf.invocations[$j - 1].boundSeconds
        }
      }
    }
  }
  $need = if ($f.locked) { [double]$m.commandCeilingSeconds + $pending } else { [double]$inv.boundSeconds + $pending }
  return @{ remainder = [double]$pool.totalBoundSeconds - (Get-PoolUsed $pool); need = $need }
}

if (-not $DryRun) {
  $open = @(Get-Unresolved)
  if ($open.Count -gt 0) {
    Stop-Run ("the ledger holds an unresolved started entry (interrupted run, unknown work): " + ($open -join '; ') +
      '; it is reconciled by the orchestrator and the pack author before any further run')
  }
}
if ($f.locked -and -not $DryRun) { . (Join-Path $repo $Helper) }
$cwd = if ($f.cwd -eq '.') { $repo } else { Join-Path $repo $f.cwd }
$exits = [ordered]@{}
for ($k = $From; $k -le $To; $k++) {
  $inv = $f.invocations[$k - 1]
  $argv = [string[]]@($inv.argv)
  $show = "node " + (($argv | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' ')
  $before = @(Get-Runs $f.id $k)
  if ($before.Count -gt 0) { Stop-Run "$($f.id) invocation $k ($($inv.label)) ran already (state $($before[0].state))" }
  $adm = Get-Need $inv $k
  Out-Line ("=== {0} {1}/{2} {3} (bound {4} s; remainder {5:N1} s, needs {6:N1} s): {7}" -f $f.id, $k, $n,
    $inv.label, $inv.boundSeconds, $adm.remainder, $adm.need, $show)
  if (-not ($adm.remainder -ge $adm.need)) {
    Stop-Run "$($inv.label) is not admitted: remainder $($adm.remainder) s < $($adm.need) s"
  }
  if ($DryRun) { continue }

  $entry = Get-Entry $f.id
  $run = @{ n = $k; label = $inv.label; state = 'started'; startedAt = (Now-Text); endedAt = $null; exit = $null;
    seconds = $null; overrun = $false; note = $null;
    admission = @{ remainder = [double]$adm.remainder; need = [double]$adm.need } }
  $entry.runs = @($entry.runs) + @($run)
  Save-Book

  $code = $null
  $seconds = $null
  $state = $null
  $note = $null
  $watch = [Diagnostics.Stopwatch]::StartNew()
  Push-Location $cwd
  try {
    if ($f.locked) {
      $collected = [Collections.Generic.List[string]]::new()
      $allow1 = @($inv.exitCodes) -contains 1
      $thrown = $null
      try {
        Invoke-Dv3Node -Task $inv.label -NodeArgs $argv -AllowExit1:$allow1 6>&1 |
          ForEach-Object { $collected.Add([string]$_); Out-Line ([string]$_) }
      } catch {
        $thrown = [string]$_
      }
      $wall = [math]::Round($watch.Elapsed.TotalSeconds, 3)
      $pattern = '^' + [regex]::Escape($inv.label) + ' exit=(-?\d+) seconds=(\d+(?:\.\d+)?)$'
      $receipts = @($collected | Where-Object { $_ -match $pattern })
      foreach ($line in $receipts) { Add-Run $line }
      if ($receipts.Count -eq 1) {
        $mm = [regex]::Match($receipts[0], $pattern)
        $code = [int]$mm.Groups[1].Value
        $seconds = [double]$mm.Groups[2].Value
        if (-not ([double]::IsFinite($seconds) -and $seconds -ge 0)) {
          $state = 'unknown'; $note = "receipt with an invalid time: $($receipts[0])"; $code = $null; $seconds = $wall
        } else {
          $state = 'done'
          if ($null -ne $thrown -and $thrown -notmatch 'command failed') { $note = "helper: $thrown" }
        }
      } elseif ($receipts.Count -gt 1) {
        $state = 'unknown'; $note = "$($receipts.Count) receipts for one command"; $seconds = $wall
      } elseif ($null -ne $thrown -and ($thrown -match 'No timing slot' -or $thrown -match 'no command started')) {
        $state = 'not-started'; $note = "helper: $thrown"; $seconds = 0.0
      } elseif ($null -ne $thrown -and $thrown -match '540-second') {
        $state = 'failed'; $note = "helper: $thrown"; $seconds = [math]::Max(540.0, $wall)
      } else {
        $state = 'unknown'
        $note = if ($null -ne $thrown) { "helper: $thrown (no receipt)" } else { 'no receipt line from the helper' }
        $seconds = $wall
      }
    } else {
      $si = [Diagnostics.ProcessStartInfo]::new('node')
      $si.UseShellExecute = $false
      $si.WorkingDirectory = $cwd
      foreach ($a in $argv) { $si.ArgumentList.Add($a) }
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
        $state = 'failed'
        $note = "deadline of $($inv.boundSeconds) s reached; the process tree was stopped"
        $seconds = [math]::Round($watch.Elapsed.TotalSeconds, 3)
      } else {
        $p.WaitForExit()
        $code = $p.ExitCode
        $seconds = [math]::Round($watch.Elapsed.TotalSeconds, 3)
        $state = 'done'
        $line = "$($inv.label) exit=$code seconds=$seconds (file-only)"
        Add-Run $line
        Out-Line $line
      }
    }
  } finally {
    Pop-Location
  }

  $entry.used = [double]$entry.used + [double]$seconds
  $overrun = $null
  if ($null -eq $f.pool) {
    if ([double]$seconds -gt [double]$inv.boundSeconds) {
      $overrun = "$($inv.label) used $seconds s, above its bound of $($inv.boundSeconds) s"
    } elseif ([double]$entry.used -gt [double]$f.aggregateBoundSeconds) {
      $overrun = "family $($f.id) used $($entry.used) s, above its allowance of $($f.aggregateBoundSeconds) s"
    }
  } else {
    $pool = $m.pools.($f.pool)
    $poolUsed = Get-PoolUsed $pool
    if ($poolUsed -gt [double]$pool.totalBoundSeconds) {
      $overrun = "pool $($f.pool) used $poolUsed s, above its allowance of $($pool.totalBoundSeconds) s"
    }
  }
  $terminal = @{ n = $k; label = $inv.label; state = $state; startedAt = $run.startedAt; endedAt = (Now-Text);
    exit = $code; seconds = $seconds; overrun = ($null -ne $overrun); note = $note; admission = $run.admission }
  $runsNow = @($entry.runs)
  for ($i = 0; $i -lt $runsNow.Count; $i++) { if ($runsNow[$i].n -eq $k) { $runsNow[$i] = $terminal } }
  $entry.runs = $runsNow
  Save-Book
  if ($state -ne 'done') {
    Add-Run "$($inv.label) STATE $state seconds=$seconds$(if ($note) { ': ' + $note })"
    Stop-Run "$($inv.label) is $state ($note); charged $seconds s"
  }
  $key = [string]$code
  $exits[$key] = 1 + [int]$exits[$key]
  if ($null -ne $overrun) {
    Add-Run "$($inv.label) OVERRUN: $overrun"
    Stop-Run "overrun: $overrun"
  }
  if (-not (@($inv.exitCodes) -contains $code)) {
    Stop-Run "$($inv.label) ended with exit $code, not one of $(@($inv.exitCodes) -join ', ')"
  }
}
$usedNow = if ($book.families.ContainsKey($f.id)) { [double]$book.families[$f.id].used } else { 0 }
$exitText = if ($exits.Count -gt 0) { '; command exits: ' + (($exits.Keys | ForEach-Object { "$_ x $($exits[$_])" }) -join ', ') } else { '' }
Out-Line ("FAMILY {0}: {1} invocation(s) {2}; used {3:N1} s of {4} s{5}" -f $f.id, ($To - $From + 1),
  $(if ($DryRun) { 'planned (dry run)' } else { 'ran' }), $usedNow, $f.aggregateBoundSeconds, $exitText)
Close-Lease
exit 0
