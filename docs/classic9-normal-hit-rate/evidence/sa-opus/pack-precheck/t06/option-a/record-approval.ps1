# SA-Opus, for the orchestrator (T06 option (a), Q-c9n-pub-1): records the owner's approval of the amendment
# MANUAL-T06 (answer "Q-c9n-pub-1 a", Discord message 1576794152044208269, 2026-11-30T02:57:01.266Z, which approved
# the 7 invocations and the 365 s bound) in the manifest given as the only argument. It replaces the line
# ` "approval": null` (exactly once) by the object of the approved main manifest's format, keeps CRLF and the
# one-space indentation, and checks the result with the runner's own rule (run-family.ps1). File-only. From
# Q:\git\sudoku:
#
#   pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-precheck\t06\option-a\record-approval.ps1 `
#     docs\classic9-normal-hit-rate\manifest\amendment-t06\run-manifest.json
#
# Expected: `approval accepted by the runner's rule: True ({"status":"approved","owner":"tdat00",
# "messageId":"1576794152044208269","approvedAt":"2026-11-30T02:57:01.266Z"})`. A second run throws (the line is gone).
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$p = $args[0]
$t = [IO.File]::ReadAllText((Resolve-Path $p).Path)
$old = " `"approval`": null`r`n}"
$new = " `"approval`": {`r`n  `"status`": `"approved`",`r`n  `"owner`": `"tdat00`",`r`n  `"messageId`": `"1576794152044208269`",`r`n  `"approvedAt`": `"2026-11-30T02:57:01.266Z`"`r`n }`r`n}"
if (([regex]::Matches($t, [regex]::Escape($old))).Count -ne 1) { throw 'the approval line is not there exactly once' }
[IO.File]::WriteAllText((Resolve-Path $p).Path, $t.Replace($old, $new), [Text.UTF8Encoding]::new($false))
function Test-Text($value) {
  return $null -ne $value -and -not ($value -is [bool]) -and -not [string]::IsNullOrWhiteSpace([string]$value)
}
$m = Get-Content $p -Raw | ConvertFrom-Json -DateKind String
$ap = $m.approval
$approved = $ap -is [pscustomobject] -and $ap.status -is [string] -and $ap.status -eq 'approved' -and
  (Test-Text $ap.owner) -and (Test-Text $ap.messageId) -and (Test-Text $ap.approvedAt)
"approval accepted by the runner's rule: $approved ($($ap | ConvertTo-Json -Compress))"
