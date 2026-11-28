# T22b: requalification run and merge (report)

Start 2026-11-28 17:46:47 +07:00 (task start); first cell 17:48:47; last cell ended about 19:12 (the 135 cells took
4,768.071 s of lock time, 1 h 20 min on the machine); merge and gates done 19:15 +07:00.
Base: HEAD `709fe3f9` (`improve-generating-v5: record Q-IG5-11 (c) and Q-IG5-12 (a)`), manifest approved in `c60f806e`
(Q-IG5-12 (a)).

## Identity

| Check | Result |
|---|---|
| `identity.txt` (before the first cell, 17:48) | `IDENTITY MATCH sources=4400c6feff29f8f7 commit=c60f806e`, exit 0, 0.541 s |
| `identity-merge.txt` (before the merge) | `IDENTITY MATCH sources=4400c6feff29f8f7 commit=709fe3f9`, exit 0, 0.566 s |
| Merged record `engine.sources` | `4400c6feff29f8f7` = the manifest's `identity.engine.sources` |
| Merged record `engine.commits` | `709fe3f9` (108 shards), `c60f806e` (27 shards); `engine.commit` null, `dirty` true (the evidence files) |
| `qualifierHash`, `attemptPolicy`, `ratingVersion` | equal to the manifest: `c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77`; `SG.digger.defaultMaxAttempts`, no explicit `maxAttempts`, the three policy digests; 3 |

The commit changed during the run (the pack author committed the owner answers `709fe3f9`, documents only; the engine
hash stayed equal). Commits after `identity.sourceBaseCommit` (`9630c03c`), by `git --no-pager log --oneline
9630c03c3a67a7e100d4bd433b76f0efb5cc885b..HEAD`:

```
709fe3f9 improve-generating-v5: record Q-IG5-11 (c) and Q-IG5-12 (a)
c60f806e improve-generating-v5: owner approval of qualification.json (Q-IG5-12 a); allowance.json qualification section
958c34e2 improve-generating-v5 T22a: Qualification manifest
```

## Run

135 locked invocations through `Invoke-Dv3Node`, in manifest order, each with the gate applied first (the remainder
11,558 s minus every second used had to cover 540 + 60 + 300 + 60 = 960 s; the smallest remainder seen was 6,789 s at
the end, so the gate never refused). All 135 exited 0; none reached the 540 s kill; none was re-run; no setup
failure. Each cell's lock line is in `runs.txt`, with the 3 file-only lines (`identity`, `identity-merge`, `merge`).
The file-only invocations ran with their bound as a deadline (`Start-Process`, `Stopwatch`, `WaitForExit`): 0.541 s of
60, 0.566 s of 60 and 0.337 s of 300.

### Cells past their own bound (answer Q-IG5-12 (a): the result is kept, the whole time charged)

| Cell | Seconds | Bound s |
|---|---:|---:|
| mega16 / expert | 378.072 | 210 |
| flower / nightmare | 326.41 | 285 |

Both ended before 540 s. Both ran further than in MS18c, where their bounds were priced (mega16 expert n = 57 now
against 40, flower nightmare n = 65 against 50), and both stopped on misses.

### Allowance (`manifests.qualification` of `evidence/allowance.json`)

| Item | Seconds |
|---|---:|
| 135 cell invocations (sum of the lock lines) | 4,768.071 |
| `Q-identity` (2 runs) | 1.107 |
| `Q-merge` | 0.337 |
| **Used** | **4,769.515** of 11,558 |
| Remainder | 6,788.485 (`Q-verify`, 60 s, is the orchestrator's and unused) |

Largest cells: mega16/expert 378.072 (bound 210), mega16/hell1 360.619 (436), flower/nightmare 326.41 (285),
greaterThan/hell1 273.822 (405), samurai/hell1 250.727 (436).

## Merge

`node tests/qualify.js --merge=tests/artifacts/improve-generating-v5/evidence/T22b/cells --jobs=4
--json=…/qualification.json --markdown=…/qualification.md` from `generator/`, exit 0, 0.337 s, output (`merge.txt`):
`qualify: merged 135 cells from 135 shards, 4425 requests, 85 offered, 50 hidden (49 stopped early), jobs 4, Node
v26.13.0, engine 709fe3f9 + c60f806e sources 4400c6feff29f8f7, rating version 3, shards 4754 s, wall span 4781 s`.
Merged once, as measured. Nothing was re-merged.

## Per cell: lock seconds, bound, hits, p95, budget, verdict

| Variant | Level | Seconds | Bound s | Hits / n | p95 | Budget | Verdict |
|---|---|---:|---:|---|---|---|---|
| classic4 | veryEasy | 0.646 | 31 | 40/40 | 10 ms | 2 s | offered |
| classic4 | easy | 1.24 | 31 | 0/14 | 236 ms | 2 s | hidden (stopped: misses) |
| classic4 | normal | 1.298 | 31 | 0/14 | 256 ms | 2 s | hidden (stopped: misses) |
| classic4 | hard | 1.337 | 31 | 0/14 | 285 ms | 2 s | hidden (stopped: misses) |
| classic4 | expert | 1.5 | 31 | 0/14 | 340 ms | 2 s | hidden (stopped: misses) |
| classic4 | master | 1.468 | 32 | 0/14 | 307 ms | 2 s | hidden (stopped: misses) |
| classic4 | nightmare | 1.666 | 32 | 0/14 | 336 ms | 2 s | hidden (stopped: misses) |
| classic4 | hell1 | 1.506 | 32 | 0/14 | 368 ms | 2 s | hidden (stopped: misses) |
| classic4 | hell2 | 1.485 | 32 | 0/14 | 398 ms | 2 s | hidden (stopped: misses) |
| classic6 | veryEasy | 0.637 | 31 | 40/40 | 14 ms | 2 s | offered |
| classic6 | easy | 1.82 | 32 | 0/14 | 374 ms | 2 s | hidden (stopped: misses) |
| classic6 | normal | 2.096 | 32 | 0/14 | 439 ms | 2 s | hidden (stopped: misses) |
| classic6 | hard | 1.861 | 32 | 39/40 | 366 ms | 2 s | offered |
| classic6 | expert | 2.844 | 33 | 12/24 | 559 ms | 2 s | hidden (stopped: misses) |
| classic6 | master | 3.375 | 34 | 5/19 | 952 ms | 2 s | hidden (stopped: misses) |
| classic6 | nightmare | 3.659 | 35 | 0/14 | 1.21 s | 2 s | hidden (stopped: misses) |
| classic6 | hell1 | 4.052 | 35 | 0/14 | 1.15 s | 2 s | hidden (stopped: misses) |
| classic6 | hell2 | 3.881 | 35 | 0/14 | 1.16 s | 2 s | hidden (stopped: misses) |
| classic9 | veryEasy | 0.633 | 31 | 40/40 | 15 ms | 10 s | offered |
| classic9 | easy | 4.449 | 36 | 40/40 | 850 ms | 10 s | offered |
| classic9 | normal | 5.775 | 36 | 36/40 | 974 ms | 10 s | offered |
| classic9 | hard | 1.438 | 31 | 40/40 | 267 ms | 10 s | offered |
| classic9 | expert | 1.99 | 32 | 40/40 | 506 ms | 10 s | offered |
| classic9 | master | 1.812 | 33 | 40/40 | 295 ms | 10 s | offered |
| classic9 | nightmare | 8.5 | 47 | 40/40 | 1.92 s | 10 s | offered |
| classic9 | hell1 | 33.402 | 75 | 0/10 | 13.4 s | 10 s | hidden (stopped: time) |
| classic9 | hell2 | 45.275 | 91 | 3/17 | 11.3 s | 10 s | hidden (stopped: misses) |
| mega12 | veryEasy | 0.724 | 31 | 40/40 | 26 ms | 30 s | offered |
| mega12 | easy | 0.843 | 31 | 40/40 | 55 ms | 30 s | offered |
| mega12 | normal | 1.031 | 31 | 40/40 | 104 ms | 30 s | offered |
| mega12 | hard | 1.362 | 32 | 40/40 | 193 ms | 30 s | offered |
| mega12 | expert | 10.428 | 40 | 40/40 | 2.39 s | 30 s | offered |
| mega12 | master | 2.738 | 35 | 40/40 | 426 ms | 30 s | offered |
| mega12 | nightmare | 15.791 | 73 | 40/40 | 2.92 s | 30 s | offered |
| mega12 | hell1 | 180.552 | 348 | 0/9 | 74.7 s | 30 s | hidden (stopped: time) |
| mega12 | hell2 | 49.18 | 102 | 40/40 | 8.72 s | 30 s | offered |
| mega16 | veryEasy | 0.719 | 31 | 40/40 | 32 ms | 30 s | offered |
| mega16 | easy | 0.854 | 31 | 40/40 | 52 ms | 30 s | offered |
| mega16 | normal | 1.091 | 31 | 40/40 | 85 ms | 30 s | offered |
| mega16 | hard | 2.201 | 38 | 40/40 | 357 ms | 30 s | offered |
| mega16 | expert | 378.072 | 210 | 46/57 | 35.5 s | 30 s | hidden (stopped: misses) |
| mega16 | master | 7.384 | 62 | 40/40 | 1.44 s | 30 s | offered |
| mega16 | nightmare | 60.15 | 243 | 40/40 | 16.5 s | 30 s | offered |
| mega16 | hell1 | 360.619 | 436 | 0/9 | 120.0 s | 30 s | hidden (stopped: time) |
| mega16 | hell2 | 33.731 | 92 | 40/40 | 21.6 s | 30 s | offered |
| diagonalX | veryEasy | 0.694 | 31 | 40/40 | 17 ms | 10 s | offered |
| diagonalX | easy | 9.669 | 42 | 28/40 | 1.65 s | 10 s | hidden (stopped: misses) |
| diagonalX | normal | 1.27 | 31 | 40/40 | 231 ms | 10 s | offered |
| diagonalX | hard | 0.922 | 31 | 40/40 | 63 ms | 10 s | offered |
| diagonalX | expert | 43.229 | 94 | 37/40 | 11.5 s | 10 s | hidden |
| diagonalX | master | 2.074 | 34 | 40/40 | 370 ms | 10 s | offered |
| diagonalX | nightmare | 14.203 | 62 | 40/40 | 3.17 s | 10 s | offered |
| diagonalX | hell1 | 187.429 | 335 | 0/9 | 71.2 s | 10 s | hidden (stopped: time) |
| diagonalX | hell2 | 11.373 | 47 | 40/40 | 2.69 s | 10 s | offered |
| hyper | veryEasy | 0.648 | 31 | 40/40 | 18 ms | 10 s | offered |
| hyper | easy | 9.607 | 43 | 29/40 | 1.55 s | 10 s | hidden (stopped: misses) |
| hyper | normal | 3.169 | 34 | 40/40 | 708 ms | 10 s | offered |
| hyper | hard | 0.978 | 31 | 40/40 | 92 ms | 10 s | offered |
| hyper | expert | 55.055 | 69 | 42/53 | 4.88 s | 10 s | hidden (stopped: misses) |
| hyper | master | 2.09 | 34 | 40/40 | 356 ms | 10 s | offered |
| hyper | nightmare | 20.866 | 71 | 40/40 | 4.94 s | 10 s | offered |
| hyper | hell1 | 92.314 | 171 | 0/9 | 38.5 s | 10 s | hidden (stopped: time) |
| hyper | hell2 | 18.987 | 60 | 40/40 | 4.48 s | 10 s | offered |
| jigsaw9 | veryEasy | 0.861 | 31 | 40/40 | 59 ms | 10 s | offered |
| jigsaw9 | easy | 3.072 | 33 | 40/40 | 708 ms | 10 s | offered |
| jigsaw9 | normal | 1.18 | 32 | 40/40 | 175 ms | 10 s | offered |
| jigsaw9 | hard | 1.106 | 32 | 40/40 | 100 ms | 10 s | offered |
| jigsaw9 | expert | 91.115 | 96 | 47/58 | 7.10 s | 10 s | hidden (stopped: misses) |
| jigsaw9 | master | 3.577 | 41 | 40/40 | 519 ms | 10 s | offered |
| jigsaw9 | nightmare | 29.699 | 105 | 40/40 | 7.41 s | 10 s | offered |
| jigsaw9 | hell1 | 88.754 | 237 | 0/9 | 43.1 s | 10 s | hidden (stopped: time) |
| jigsaw9 | hell2 | 23.381 | 80 | 40/40 | 4.01 s | 10 s | offered |
| killer | veryEasy | 0.679 | 31 | 40/40 | 24 ms | 10 s | offered |
| killer | easy | 0.787 | 31 | 40/40 | 39 ms | 10 s | offered |
| killer | normal | 8.293 | 39 | 38/40 | 2.21 s | 10 s | offered |
| killer | hard | 28.518 | 61 | 0/14 | 8.14 s | 10 s | hidden (stopped: misses) |
| killer | expert | 47.656 | 98 | 2/12 | 30.3 s | 10 s | hidden (stopped: time) |
| killer | master | 64.543 | 119 | 11/14 | 37.7 s | 10 s | hidden (stopped: time) |
| killer | nightmare | 72.966 | 130 | 17/21 | 26.6 s | 10 s | hidden (stopped: time) |
| killer | hell1 | 129.99 | 198 | 0/9 | 86.6 s | 10 s | hidden (stopped: time) |
| killer | hell2 | 58.68 | 125 | 40/40 | 17.4 s | 10 s | hidden (stopped: time) |
| greaterThan | veryEasy | 0.762 | 31 | 40/40 | 35 ms | 10 s | offered |
| greaterThan | easy | 0.828 | 31 | 40/40 | 43 ms | 10 s | offered |
| greaterThan | normal | 11.776 | 72 | 40/40 | 3.34 s | 10 s | offered |
| greaterThan | hard | 4.554 | 41 | 40/40 | 1.31 s | 10 s | offered |
| greaterThan | expert | 24.902 | 110 | 38/40 | 5.91 s | 10 s | offered |
| greaterThan | master | 15.773 | 60 | 40/40 | 4.09 s | 10 s | offered |
| greaterThan | nightmare | 70.334 | 124 | 13/13 | 39.2 s | 10 s | hidden (stopped: time) |
| greaterThan | hell1 | 273.822 | 405 | 0/9 | 109.9 s | 10 s | hidden (stopped: time) |
| greaterThan | hell2 | 42.269 | 98 | 40/40 | 8.08 s | 10 s | offered |
| samurai | veryEasy | 0.753 | 31 | 40/40 | 37 ms | 30 s | offered |
| samurai | easy | 5.556 | 36 | 10/22 | 1.24 s | 30 s | hidden (stopped: misses) |
| samurai | normal | 6.153 | 36 | 40/40 | 1.03 s | 30 s | offered |
| samurai | hard | 3.91 | 34 | 40/40 | 765 ms | 30 s | offered |
| samurai | expert | 13.386 | 47 | 40/40 | 3.79 s | 30 s | offered |
| samurai | master | 28.19 | 92 | 40/40 | 2.71 s | 30 s | offered |
| samurai | nightmare | 144.832 | 303 | 22/28 | 56.0 s | 30 s | hidden (stopped: time) |
| samurai | hell1 | 250.727 | 436 | 0/9 | 112.0 s | 30 s | hidden (stopped: time) |
| samurai | hell2 | 101.819 | 304 | 40/40 | 22.0 s | 30 s | offered |
| sohei | veryEasy | 0.667 | 31 | 40/40 | 29 ms | 30 s | offered |
| sohei | easy | 4.332 | 35 | 4/18 | 1.02 s | 30 s | hidden (stopped: misses) |
| sohei | normal | 9.897 | 41 | 39/40 | 2.79 s | 30 s | offered |
| sohei | hard | 3.33 | 34 | 40/40 | 583 ms | 30 s | offered |
| sohei | expert | 11.232 | 47 | 39/40 | 4.49 s | 30 s | offered |
| sohei | master | 8.402 | 54 | 40/40 | 2.31 s | 30 s | offered |
| sohei | nightmare | 125.173 | 298 | 39/40 | 29.5 s | 30 s | offered |
| sohei | hell1 | 189.036 | 421 | 0/9 | 91.7 s | 30 s | hidden (stopped: time) |
| sohei | hell2 | 58.132 | 176 | 40/40 | 15.1 s | 30 s | offered |
| butterfly | veryEasy | 0.67 | 31 | 40/40 | 27 ms | 30 s | offered |
| butterfly | easy | 4.985 | 36 | 1/15 | 1.24 s | 30 s | hidden (stopped: misses) |
| butterfly | normal | 3.277 | 33 | 40/40 | 1.21 s | 30 s | offered |
| butterfly | hard | 2.032 | 32 | 40/40 | 257 ms | 30 s | offered |
| butterfly | expert | 17.925 | 50 | 39/40 | 5.18 s | 30 s | offered |
| butterfly | master | 4.149 | 35 | 40/40 | 691 ms | 30 s | offered |
| butterfly | nightmare | 41.668 | 122 | 40/40 | 11.5 s | 30 s | offered |
| butterfly | hell1 | 201.311 | 313 | 0/9 | 72.0 s | 30 s | hidden (stopped: time) |
| butterfly | hell2 | 50.627 | 98 | 40/40 | 11.0 s | 30 s | offered |
| flower | veryEasy | 0.691 | 31 | 40/40 | 29 ms | 30 s | offered |
| flower | easy | 4.164 | 34 | 0/14 | 1.01 s | 30 s | hidden (stopped: misses) |
| flower | normal | 5.242 | 35 | 40/40 | 1.16 s | 30 s | offered |
| flower | hard | 5.364 | 35 | 40/40 | 795 ms | 30 s | offered |
| flower | expert | 27.899 | 65 | 23/35 | 7.93 s | 30 s | hidden (stopped: misses) |
| flower | master | 7.677 | 38 | 40/40 | 1.72 s | 30 s | offered |
| flower | nightmare | 326.41 | 285 | 54/65 | 23.4 s | 30 s | hidden (stopped: misses) |
| flower | hell1 | 139.177 | 232 | 0/10 | 60.8 s | 30 s | hidden (stopped: time) |
| flower | hell2 | 32.992 | 80 | 40/40 | 8.67 s | 30 s | offered |
| wordoku | veryEasy | 0.668 | 31 | 40/40 | 19 ms | 10 s | offered |
| wordoku | easy | 4.234 | 36 | 40/40 | 1.02 s | 10 s | offered |
| wordoku | normal | 8.487 | 37 | 35/46 | 1.01 s | 10 s | hidden (stopped: misses) |
| wordoku | hard | 1.799 | 32 | 40/40 | 309 ms | 10 s | offered |
| wordoku | expert | 2.447 | 33 | 40/40 | 421 ms | 10 s | offered |
| wordoku | master | 2.085 | 33 | 40/40 | 284 ms | 10 s | offered |
| wordoku | nightmare | 5.621 | 41 | 40/40 | 937 ms | 10 s | offered |
| wordoku | hell1 | 37.744 | 74 | 0/14 | 13.5 s | 10 s | hidden (stopped: misses) |
| wordoku | hell2 | 41.63 | 87 | 1/14 | 13.3 s | 10 s | hidden (stopped: time) |

Verdict changes against MS18c, the nine cells of plan 3.1 and the full grid: `docs/improve-generating/qualification-v5.md`.

## Gates

| Command | Result | Time |
|---|---|---|
| `Q-identity` ×2 (`check-identity.cjs --manifest=…`, deadline 60 s) | `IDENTITY MATCH`, exit 0 both | 0.541 s, 0.566 s |
| 135 cell invocations (`Invoke-Dv3Node`, 540 s kill) | 135 × exit 0, none killed | 4,768.071 s in sum |
| `Q-merge` (deadline 300 s) | exit 0, 135 cells merged | 0.337 s |
| `FMT` | `format ok: 1471 files` | a few seconds |
| `SCOPE` with the Allowlist plus `evidence/allowance.json` | `scope ok: 144 paths` (the Allowlist alone reports `allowance.json` only, the file that step 2 orders charged) | a few seconds |
| `GUARD-HEAD` of Frozen | both outputs empty | a few seconds |

## Deviations and gaps

- `evidence/allowance.json` (its note says the orchestrator keeps it) is edited: step 2 orders every actual second
  charged there. The charge was done by a short `node -e` script that round-trips the file (the same JSON text, CRLF);
  only `manifests.qualification` changed (the `used` and `runs` of 138 families, `used` of the section). Its `updated`
  field is untouched.
- Three empty `stderr` capture files (`identity.err.txt`, `identity-merge.err.txt`, `merge.err.txt`) were removed.
- The cells ran from a driver loop of my own (a PowerShell loop around `Invoke-Dv3Node` that applied the gate, parsed
  the lock line, charged the allowance and stopped on any anomaly); it ran only the manifest's `argv` in order.
- `merge.txt` is the console capture of the merge (not named in the Scope list, in the folder `evidence/T22b/`).
- Q-verify (the orchestrator's) was not run.
- A development check of `check-identity.cjs`: `differences()` on built-in data (equal and two differing fields); no
  mismatch run on the tree.
