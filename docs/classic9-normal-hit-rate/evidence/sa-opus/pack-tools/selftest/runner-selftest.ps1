# Self-test of the family runner run-family.ps1 (task pack classic9-normal-hit-rate, SA-Opus; review 1, finding B2).
# File and process checks only: the commands are fake-child.cjs (no puzzle, no rating, no timing), run through the
# fake lock helper fake-helper.ps1 (the shared timing slot is not touched). From Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\selftest\runner-selftest.ps1 `
#     -Out docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\runner-selftest
#
# Prints one PASS or FAIL line per observation and `RUNNER SELFTEST <p> passed, <f> failed`; exit 0 when none failed.
param([Parameter(Mandatory = $true)][string]$Out)
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$O = 'docs\classic9-normal-hit-rate\evidence\sa-opus'
$runner = "$O\pack-tools\run-family.ps1"
$fake = "$O\pack-tools\selftest\fake-helper.ps1"
$child = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/selftest/fake-child.cjs'
if (Test-Path $Out) { throw "$Out exists already" }
New-Item -ItemType Directory -Path $Out | Out-Null
$outRel = $Out.Replace('\', '/')
$script:pass = 0
$script:fail = 0

function Check([string]$name, [bool]$ok, [string]$detail) {
  if ($ok) { $script:pass++ } else { $script:fail++ }
  $line = '{0} {1}{2}' -f $(if ($ok) { 'PASS' } else { 'FAIL' }), $name, $(if ($detail) { ': ' + $detail } else { '' })
  Write-Output $line
}

function Inv([string]$label, [int]$sleep, [int]$exit, [int]$bound, [int[]]$codes) {
  return [ordered]@{
    label = $label; exitCodes = $codes; referenceSeconds = 1; reference = 'selftest'; boundSeconds = $bound
    argv = @($child, "--marker=$outRel/markers/$label.txt", "--sleep=$sleep", "--exit=$exit", "--tag=$label")
  }
}

function Fam([string]$id, [bool]$locked, $invs, $pool) {
  $agg = 0
  foreach ($i in $invs) { $agg += $i.boundSeconds }
  return [ordered]@{ id = $id; task = 'selftest'; what = 'selftest'; locked = $locked; cwd = '.'; pool = $pool;
    invocations = @($invs); aggregateBoundSeconds = $agg }
}

function Write-Manifest([string]$name, $families, $approval, $pools) {
  $m = [ordered]@{ schema = 'c9n-manifest-1'; commandCeilingSeconds = 540; pools = $pools; families = @($families);
    approval = $approval }
  $path = "$Out\$name.json"
  $json = (($m | ConvertTo-Json -Depth 10) -replace "`r?`n", "`r`n") + "`r`n"
  [IO.File]::WriteAllText((Join-Path (Get-Location) $path), $json, [Text.UTF8Encoding]::new($false))
  return $path
}

function Run-Runner([string]$name, [string]$manifest, [string]$family, [string]$ledger, [string[]]$extra) {
  $file = "$Out\console-$name.txt"
  $args2 = @('-NoProfile', '-File', $runner, '-Manifest', $manifest, '-Family', $family, '-Evidence', "$Out\ev",
    '-Ledger', $ledger, '-Helper', $fake) + $extra
  & pwsh @args2 *> $file
  $code = $LASTEXITCODE
  return @{ exit = $code; text = (Get-Content $file -Raw) }
}

function Marker([string]$label) {
  return Test-Path "$Out\markers\$label.txt"
}

function Ledger([string]$ledger) {
  if (-not (Test-Path $ledger)) { return $null }
  return Get-Content $ledger -Raw | ConvertFrom-Json -AsHashtable
}

function Stop-Tree([int]$root) {
  $all = Get-CimInstance Win32_Process
  $owned = [Collections.Generic.List[int]]::new()
  $owned.Add($root)
  for ($i = 0; $i -lt $owned.Count; $i++) {
    foreach ($c in ($all | Where-Object ParentProcessId -EQ $owned[$i])) {
      if (-not $owned.Contains([int]$c.ProcessId)) { $owned.Add([int]$c.ProcessId) }
    }
  }
  for ($i = $owned.Count - 1; $i -ge 0; $i--) { Stop-Process -Id $owned[$i] -Force -ErrorAction SilentlyContinue }
}

function Wait-Started([string]$ledger, [int]$seconds) {
  $until = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $until) {
    try {
      if ((Test-Path $ledger) -and ((Get-Content $ledger -Raw) -match '"state": "started"')) { return $true }
    } catch {
      Start-Sleep -Milliseconds 50
    }
    Start-Sleep -Milliseconds 200
  }
  return $false
}

$approved = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = 'selftest'; approvedAt = '2026-11-29T18:00:00+07:00' }

# 1. Approval: null, false, pending, an approved one without provenance: refused before any process starts.
$cases = [ordered]@{
  null = $null
  false = $false
  pending = [ordered]@{ status = 'pending'; owner = 'tdat00'; messageId = 'x'; approvedAt = '2026-11-29T18:00:00+07:00' }
  nomessage = [ordered]@{ status = 'approved'; owner = 'tdat00'; messageId = ''; approvedAt = '2026-11-29T18:00:00+07:00' }
}
foreach ($c in $cases.Keys) {
  $label = "approval-$c"
  $man = Write-Manifest "m-$label" @((Fam 'A' $true @((Inv $label 0 0 30 @(0))) $null)) $cases[$c] $null
  $r = Run-Runner $label $man 'A' "$Out\ledger-$label.json" @()
  Check "approval $c is refused" ($r.exit -eq 1 -and $r.text -match 'STOP the manifest is not approved') "exit $($r.exit)"
  Check "approval $c starts no command and writes no ledger" (-not (Marker $label) -and -not (Test-Path "$Out\ledger-$label.json")) ''
}

# 2. Dry run before the approval: plans, writes nothing, takes no lease.
$man = Write-Manifest 'm-dry' @((Fam 'D' $true @((Inv 'dry-1' 0 0 30 @(0)), (Inv 'dry-2' 0 0 30 @(0))) $null)) $null $null
$r = Run-Runner 'dry' $man 'D' "$Out\ledger-dry.json" @('-DryRun')
Check 'a dry run works before the approval' ($r.exit -eq 0 -and $r.text -match 'FAMILY D: 2 invocation\(s\) planned \(dry run\); used 0\.0 s of 60 s') "exit $($r.exit)"
Check 'a dry run starts nothing and writes no ledger' (-not (Marker 'dry-1') -and -not (Test-Path "$Out\ledger-dry.json") -and -not (Test-Path "$Out\ledger-dry.json.lease")) ''

# 3. Approved: two commands run; a second run of the family is refused (ran already).
$man = Write-Manifest 'm-ok' @((Fam 'OK' $true @((Inv 'ok-1' 100 0 30 @(0)), (Inv 'ok-2' 100 0 30 @(0))) $null)) $approved $null
$r = Run-Runner 'ok' $man 'OK' "$Out\ledger-ok.json" @()
$b = Ledger "$Out\ledger-ok.json"
Check 'an approved family runs' ($r.exit -eq 0 -and $r.text -match 'FAMILY OK: 2 invocation\(s\) ran; used [\d.]+ s of 60 s; command exits: 0 x 2') "exit $($r.exit)"
Check 'both entries are done with a receipt' ($null -ne $b -and @($b.families.OK.runs | Where-Object { $_.state -eq 'done' -and $_.exit -eq 0 }).Count -eq 2) ''
Check 'the lease is released at the end' (-not (Test-Path "$Out\ledger-ok.json.lease")) ''
$r = Run-Runner 'ok-again' $man 'OK' "$Out\ledger-ok.json" @()
Check 'a terminal entry blocks a second run' ($r.exit -eq 1 -and $r.text -match 'ran already \(state done\)') "exit $($r.exit)"

# 4. A permitted exit 1 is a terminal receipt; the family status is distinguished from the command status.
$man = Write-Manifest 'm-exit1' @((Fam 'E1' $true @((Inv 'exit1-1' 0 1 30 @(0, 1))) $null)) $approved $null
$r = Run-Runner 'exit1' $man 'E1' "$Out\ledger-exit1.json" @()
$b = Ledger "$Out\ledger-exit1.json"
Check 'a permitted command exit 1 ends the family with exit 0' ($r.exit -eq 0 -and $r.text -match 'command exits: 1 x 1') "exit $($r.exit)"
Check 'its entry is done with exit 1' (@($b.families.E1.runs | Where-Object { $_.state -eq 'done' -and $_.exit -eq 1 }).Count -eq 1) ''

# 5. An exit code that is not permitted stops the family.
$man = Write-Manifest 'm-exit3' @((Fam 'E3' $true @((Inv 'exit3-1' 0 3 30 @(0)), (Inv 'exit3-2' 0 0 30 @(0))) $null)) $approved $null
$r = Run-Runner 'exit3' $man 'E3' "$Out\ledger-exit3.json" @()
Check 'a command exit that is not permitted stops the family' ($r.exit -eq 1 -and $r.text -match 'ended with exit 3' -and -not (Marker 'exit3-2')) "exit $($r.exit)"

# 6. A command without a receipt is unknown, charged with the wall time, and never run again.
$env:C9N_FAKE_RECEIPT = 'none'
$man = Write-Manifest 'm-norec' @((Fam 'NR' $true @((Inv 'norec-1' 300 0 30 @(0))) $null)) $approved $null
$r = Run-Runner 'norec' $man 'NR' "$Out\ledger-norec.json" @()
$env:C9N_FAKE_RECEIPT = $null
$b = Ledger "$Out\ledger-norec.json"
$e = @($b.families.NR.runs)[0]
Check 'a missing receipt is unknown and stops' ($r.exit -eq 1 -and $r.text -match 'is unknown' -and $e.state -eq 'unknown') "exit $($r.exit), state $($e.state)"
Check 'the unknown command is charged, not zero' ([double]$e.seconds -gt 0 -and [double]$b.families.NR.used -gt 0) "seconds $($e.seconds)"
$r = Run-Runner 'norec-again' $man 'NR' "$Out\ledger-norec.json" @()
Check 'the unknown entry blocks a free retry' ($r.exit -eq 1 -and $r.text -match 'ran already \(state unknown\)') "exit $($r.exit)"

# 7. Two receipts for one command are unknown too.
$env:C9N_FAKE_RECEIPT = 'twice'
$man = Write-Manifest 'm-tworec' @((Fam 'TR' $true @((Inv 'tworec-1' 0 0 30 @(0))) $null)) $approved $null
$r = Run-Runner 'tworec' $man 'TR' "$Out\ledger-tworec.json" @()
$env:C9N_FAKE_RECEIPT = $null
Check 'two receipts are unknown and stop' ($r.exit -eq 1 -and $r.text -match '2 receipts for one command') "exit $($r.exit)"

# 8. No timing slot: not started, 0 s, no command, no free retry.
$env:C9N_FAKE_THROW = 'No timing slot; report to the orchestrator'
$man = Write-Manifest 'm-noslot' @((Fam 'NS' $true @((Inv 'noslot-1' 0 0 30 @(0))) $null)) $approved $null
$r = Run-Runner 'noslot' $man 'NS' "$Out\ledger-noslot.json" @()
$env:C9N_FAKE_THROW = $null
$b = Ledger "$Out\ledger-noslot.json"
$e = @($b.families.NS.runs)[0]
Check 'no timing slot is not-started, 0 s, and stops' ($r.exit -eq 1 -and $e.state -eq 'not-started' -and [double]$e.seconds -eq 0 -and -not (Marker 'noslot-1')) "exit $($r.exit), state $($e.state)"

# 9. The last invocation of a family above its bound is charged and stopped (overrun), not exit 0.
$man = Write-Manifest 'm-over' @((Fam 'OV' $true @((Inv 'over-1' 0 0 30 @(0)), (Inv 'over-2' 3500 0 2 @(0))) $null)) $approved $null
$r = Run-Runner 'over' $man 'OV' "$Out\ledger-over.json" @()
$b = Ledger "$Out\ledger-over.json"
$e = @($b.families.OV.runs | Where-Object { $_.n -eq 2 })[0]
Check 'the last invocation above its bound is an overrun that stops' ($r.exit -eq 1 -and $r.text -match 'STOP overrun: over-2 used [\d.]+ s, above its bound of 2 s') "exit $($r.exit)"
Check 'the overrun is charged and recorded' ($e.state -eq 'done' -and $e.overrun -eq $true -and [double]$e.seconds -gt 2) "seconds $($e.seconds)"

# 10. A file-only command past its deadline is stopped and failed.
$man = Write-Manifest 'm-deadline' @((Fam 'DL' $false @((Inv 'deadline-1' 4000 0 1 @(0))) $null)) $approved $null
$r = Run-Runner 'deadline' $man 'DL' "$Out\ledger-deadline.json" @()
$b = Ledger "$Out\ledger-deadline.json"
$e = @($b.families.DL.runs)[0]
Check 'a file-only command past its deadline is failed and stops' ($r.exit -eq 1 -and $e.state -eq 'failed' -and $e.note -match 'deadline') "exit $($r.exit), state $($e.state)"

# 11. Pool admission: a locked cell needs 540 s plus the file-only bounds still to run.
$pools = [ordered]@{ q = [ordered]@{ families = @('Q', 'QM'); totalBoundSeconds = 600 } }
$fq = Fam 'Q' $true @((Inv 'pool-1' 0 0 30 @(0))) 'q'
$fm = Fam 'QM' $false @((Inv 'poolmerge-1' 0 0 50 @(0))) 'q'
$man = Write-Manifest 'm-pool-ok' @($fq, $fm) $approved $pools
$r = Run-Runner 'pool-ok' $man 'Q' "$Out\ledger-pool-ok.json" @()
Check 'a cell is admitted when the pool keeps 540 s plus the merge (600 >= 590)' ($r.exit -eq 0 -and (Marker 'pool-1')) "exit $($r.exit)"
$pools2 = [ordered]@{ q = [ordered]@{ families = @('Q', 'QM'); totalBoundSeconds = 580 } }
$fq2 = Fam 'Q' $true @((Inv 'pool2-1' 0 0 30 @(0))) 'q'
$fm2 = Fam 'QM' $false @((Inv 'pool2merge-1' 0 0 50 @(0))) 'q'
$man = Write-Manifest 'm-pool-no' @($fq2, $fm2) $approved $pools2
$r = Run-Runner 'pool-no' $man 'Q' "$Out\ledger-pool-no.json" @()
Check 'a cell is refused when the pool cannot keep 540 s plus the merge (580 < 590)' ($r.exit -eq 1 -and $r.text -match 'is not admitted' -and -not (Marker 'pool2-1')) "exit $($r.exit)"

# 12. Two drivers of one ledger: at most one starts work.
$man = Write-Manifest 'm-lease' @((Fam 'LA' $true @((Inv 'lease-a' 6000 0 30 @(0))) $null), (Fam 'LB' $true @((Inv 'lease-b' 0 0 30 @(0))) $null)) $approved $null
$ledger = "$Out\ledger-lease.json"
$pa = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput "$Out\console-lease-a.txt" -ArgumentList @('-NoProfile', '-File', $runner, '-Manifest', $man, '-Family', 'LA', '-Evidence', "$Out\ev", '-Ledger', $ledger, '-Helper', $fake)
$started = Wait-Started $ledger 30
$r = Run-Runner 'lease-b' $man 'LB' $ledger @()
Check 'a second driver of a leased ledger stops before it starts a command' ($started -and $r.exit -eq 1 -and $r.text -match 'is leased by another driver' -and -not (Marker 'lease-b')) "started $started, exit $($r.exit)"
$pa.WaitForExit()
$b = Ledger $ledger
Check 'the first driver finishes its command' (@($b.families.LA.runs | Where-Object { $_.state -eq 'done' }).Count -eq 1 -and -not $b.families.ContainsKey('LB')) ''

# 13. A driver interrupted after the durable start: the next driver refuses the unresolved invocation and any other.
$man = Write-Manifest 'm-int' @((Fam 'IA' $true @((Inv 'int-a' 30000 0 60 @(0))) $null), (Fam 'IB' $true @((Inv 'int-b' 0 0 30 @(0))) $null)) $approved $null
$ledger = "$Out\ledger-int.json"
$pa = Start-Process pwsh -PassThru -NoNewWindow -RedirectStandardOutput "$Out\console-int-a.txt" -ArgumentList @('-NoProfile', '-File', $runner, '-Manifest', $man, '-Family', 'IA', '-Evidence', "$Out\ev", '-Ledger', $ledger, '-Helper', $fake)
$started = Wait-Started $ledger 30
Start-Sleep -Milliseconds 500
Stop-Tree $pa.Id
Start-Sleep -Milliseconds 500
Check 'the interrupted driver left its started entry and no lease' ($started -and ((Get-Content $ledger -Raw) -match '"state": "started"') -and -not (Test-Path "$ledger.lease")) "started $started"
$r = Run-Runner 'int-again' $man 'IA' $ledger @()
Check 'the interrupted invocation is not run again' ($r.exit -eq 1 -and $r.text -match 'unresolved started entry') "exit $($r.exit)"
$r = Run-Runner 'int-other' $man 'IB' $ledger @()
Check 'an unresolved start blocks every further dispatch of the ledger' ($r.exit -eq 1 -and $r.text -match 'unresolved started entry' -and -not (Marker 'int-b')) "exit $($r.exit)"

# The files of the self-test in the format of the repository (UTF-8, CRLF, no trailing space, one final CRLF): the
# consoles of the background drivers hold the raw output of their commands.
Get-ChildItem -Path $Out -Recurse -File -Include *.txt, *.json | ForEach-Object {
  $text = [IO.File]::ReadAllText($_.FullName) -replace "`r?`n", "`n"
  $lines = @($text.Split("`n") | ForEach-Object { $_.TrimEnd() })
  $n = $lines.Count
  while ($n -gt 0 -and $lines[$n - 1] -eq '') { $n-- }
  $body = if ($n -gt 0) { ($lines[0..($n - 1)] -join "`r`n") + "`r`n" } else { '' }
  [IO.File]::WriteAllText($_.FullName, $body, [Text.UTF8Encoding]::new($false))
}
Write-Output ("RUNNER SELFTEST {0} passed, {1} failed" -f $script:pass, $script:fail)
if ($script:fail -gt 0) { exit 1 }
exit 0
