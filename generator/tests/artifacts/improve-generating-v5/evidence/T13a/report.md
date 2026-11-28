# T13a final report (Dev-Sonnet)

**Result: `NOT BUILT wall=1.049 cpu=1.007`.** T13a stops here for the pack author's admission ruling. N4 is not
implemented and T13b is not started.

## Times

- Start: 2026-11-28T07:53:35+07:00 (first command 07:53:38). End: 2026-11-28T08:03+07:00 (about 10 min).
- Entry commit (`git rev-parse HEAD` before any edit): `6d039e5a9c3361bde070056f380108d4f198db66` (the task text
  names `372112c8` as the pack base; HEAD is the T12 commit). `git status` was clean; no production file changed.

## Files changed

Created: `H/candidates/n4-journal.cjs`, `H/lib/candidate-child.cjs`, `H/tools/admission.cjs`,
`H/evidence/T13a/` (`entry.txt`, `candidate.sha256`, `admit-1.jsonl`, `admit-2.jsonl`, `admission.txt`,
`admission.md`, `selftest.txt`, `runs.txt`, `report.md`). Changed: `H/plain.cjs` (`--patch-b`, `--pilot`, `patched`,
exported `seedsOf`), `H/selftest.cjs` (part `e`, three cases), `docs/improve-generating/harness.md` (section
"Admission", layout rows, the `plain.cjs` command row). No guide, design or production change.

## Gates (all from `Q:\git\sudoku`)

| Gate | Result | Time |
|---|---|---|
| `SELFTEST-T13a`: `selftest.cjs --part=e` (file-only) | `selftest e ok`, exit 0 (`selftest.txt`) | 3.765 s |
| `ADMIT-T13a` `IG5-T13a-admit-1` (`killer/hell2:1-4`) | `exit=0 seconds=106.103`, 16 lines, all `ok` | 106.103 s |
| `ADMIT-T13a` `IG5-T13a-admit-2` (`killer/hell2:5-5`) | `exit=0 seconds=35.708`, 4 lines, all `ok` | 35.708 s |
| `ADMIT-T13a-stat`: `tools/admission.cjs --in=H/evidence/T13a` (file-only) | `NOT BUILT wall=1.049 cpu=1.007`, exit 0 (`admission.txt`) | 0.092 s |
| `FMT` | `format ok: 832 files` | seconds |
| `SCOPE` with the allowlist | `scope ok: 14 paths` | seconds |
| `GUARD-HEAD` of the Frozen paths | both outputs empty | seconds |

Locked seconds used: 141.811 of the 950 admitted for `ADMIT-T13a` (two blocks, each far under 540 s, no setup
failure, no retry, no unlisted run). `allowance.json` was read before each locked run (used 0 of 950) and not edited.

Development checks (not gate evidence): `node --check` of the new files; `selftest.cjs --part=e` twice while
building (the first run failed on my own test of the confirmation seeds, fixed in the test); `selftest.cjs --part=c`
(ok, 0.19 s) after the `plain.cjs` change.

## Admission data for the ruling (`admission.md`, `admission.txt`)

| Slot | wall | cpu |
|---|---|---|
| 1 | 1.017 | 1.014 |
| 2 | 1.055 | 1.015 |
| 3 | 1.030 | 0.974 |
| 4 | 1.105 | 1.039 |
| 5 | 1.040 | 0.993 |
| geometric mean | **1.049** | **1.007** |

Rule: wall at least 1.15 and CPU at least 1.0 over the five `pilot:killer/hell2` slots. Wall 1.049 is below 1.15:
`NOT BUILT`. The four `readyMs`/`cpuMs` of every slot are in `admission.md`. Candidate SHA-256
`76d38c1e4f4b361360a739a8ff0b005891bb99519b7ab171b5a569342320a4cb`, `patchSha`
`f8a460031513230e41f08584c69267408fddfc888413d9092f15240257c1e4ce`. All 20 executions `outcome: ok`; the four
`puzzleSha` of each slot are equal (the candidate changed no puzzle). The reference arm was the entry commit and the
B arm the working tree (equal to HEAD in every engine file) with the candidate.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty)
- [x] Tests added and green (`selftest e ok`); the full gate green (no production change, so no quick set is owed)
- [x] Documents updated (`harness.md` is English-only; no guide changes)
- [x] File format checks pass (`format ok`)
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T13a-B01 | `admission.txt` (`NOT BUILT wall=1.049 cpu=1.007`) and `admission.md`, which request the ruling |
| T13a-T01 | `candidates/n4-journal.cjs`: three pairs; the `WeakMap` keyed by `ctx`; `matches`; `reusableGraph` (journal replay with the prescribed loop, recording `rec` via `Object.defineProperty`, `Int32Array` copies, an incomplete result deletes the entry); `reusableAdjacency` (replay of `adjacencyChecks`, counting `Object.create(ctx)`); applies at the entry commit (selftest case 1) |
| T13a-T02 | `GUARD-HEAD` output empty (`core`, `generator/js`, suites, fixtures, `player`, manifests, baseline, `load.cjs`, `plain-child.cjs`, the four guides) |
| T13a-T03 | `runs.txt`: only `IG5-T13a-admit-1` and `-2`, the argv of the manifest, in its order |

## Questions

None.

## Deviations and notes

1. `| Tee-Object -Append` captured nothing: `Invoke-Dv3Node` prints its line with `Write-Host` and node inherits
   stdout, so no `runs.txt` was created by the pipe. I wrote `runs.txt` afterwards from the printed lines (same
   text, in order). No run was repeated.
2. `admission.cjs` adds two checks beyond the text of step 4, both in the spirit of "the reference source in A, the
   tree with the candidate's `patchSha` in B": A lines have `patched: false` and the commit of `entry.txt`, B lines
   have `patched: true`, and all slots share one A and one B source. `entry.txt` is therefore required in `--in`.
3. Selftest part `e` has a third case (`plain` pilot arguments) besides the two of the task; `plain.cjs` also
   exports `seedsOf`.
4. Where the task says `372112c8` (base commit of the pack), the arms used the actual HEAD `6d039e5a`
   (`--reference=HEAD`), as the task states.

## Named items and honest gaps

- Killer Hell 2 wall 1.049 for the journal design on five pilot seeds is below both 1.15 and N1's 1.079 on the
  confirmation cohort; slot 4 alone reaches 1.105. The pilot has five slots only (no extension rule applies).
- Nothing beyond the measurement is claimed: the candidate was not profiled (where the replayed checks and the
  reuse hits sit), and no census of reuse hits was taken, because no such run is in the manifest.
- The pack author records "not built" in check-list section 6 on that ruling; T13b is skipped.
