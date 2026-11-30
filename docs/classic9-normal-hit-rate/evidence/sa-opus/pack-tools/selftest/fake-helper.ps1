# Fake lock helper of the runner self-test (task pack classic9-normal-hit-rate, SA-Opus). It defines Invoke-Dv3Node
# with the interface and the output of generator/tests/artifacts/difficulty-v3/MS18c/invoke-dv3node.ps1, without the
# machine's lock files, so that the runner can be tested (and interrupted) without touching the shared timing slot.
#   C9N_FAKE_THROW    a message to throw before any command starts (for example 'No timing slot; report to the
#                     orchestrator')
#   C9N_FAKE_RECEIPT  'none': no receipt line; 'twice': two receipt lines; else the normal single line
function Invoke-Dv3Node {
  param([string]$Task, [string[]]$NodeArgs, [switch]$AllowExit1)
  if ($env:C9N_FAKE_THROW) { throw $env:C9N_FAKE_THROW }
  $si = [Diagnostics.ProcessStartInfo]::new('node')
  $si.UseShellExecute = $false
  $si.WorkingDirectory = (Get-Location).Path
  foreach ($arg in $NodeArgs) { $si.ArgumentList.Add($arg) }
  $start = Get-Date
  $p = [Diagnostics.Process]::Start($si)
  if (-not $p.WaitForExit(540000)) { throw '540-second limit reached; record the timeout' }
  $global:LASTEXITCODE = $p.ExitCode
  $line = "$Task exit=$($p.ExitCode) seconds=$([math]::Round(((Get-Date)-$start).TotalSeconds,3))"
  if ($env:C9N_FAKE_RECEIPT -ne 'none') { Write-Host $line }
  if ($env:C9N_FAKE_RECEIPT -eq 'twice') { Write-Host $line }
  if ($p.ExitCode -ne 0 -and -not ($AllowExit1 -and $p.ExitCode -eq 1)) {
    throw "$Task command failed: $($p.ExitCode)"
  }
}
