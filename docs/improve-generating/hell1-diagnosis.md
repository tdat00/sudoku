# Hell 1 bounded diagnosis

Task T21 of improve-generating-v5 (plan 4.8, IG-S-D3). This document records what the version-2 generator does when
it is asked for Hell 1, as counts with their denominators. It changes nothing in the generator and recommends no
change: Hell 1 stays unoffered, and its route is the owner's decision (plan O-2).

## Purpose

For fifteen fresh Hell 1 requests, every canonical rating solve that the generator makes (a candidate) is classified
by where its score falls against the Hell 1 window, how much work its single deep step leaves room for, whether the
floor check says that it needs the Hell 1 tier, and how its request ends. The harness is test-side
(`H/hell1-diag.cjs`, `H/lib/hell1-child.cjs`, `H/tools/hell1-summary.cjs`, with `H` =
`generator/tests/artifacts/improve-generating-v5/`; see "Hell 1 diagnosis" in [harness.md](harness.md)); no
production file, test or fixture was changed.

## Source identity

| Item | Value |
|---|---|
| Commit at the task's entry | `9f7ac2d984ba5e6d42bacce2e6f2f8688884f5c3` (branch `improve-generating`; production files identical to it in the working tree: `git diff HEAD -- core generator/js` is empty) |
| Generator version | 2 (`SG.pipeline.GENERATOR_VERSION`, recorded in the `block` line of every file) |
| Source digest (`combined` of `H/lib/load.cjs`) | `dc8f27e33e49cad6afacf89eb48274e2a47ef8077d1c81631c0933fb38b557c6`, equal in the five blocks |
| Rating | difficulty v3: Hell 1 band `[2400, 3600)`, so a candidate is inside when its unrounded score is below 3,599.5 |

## The 15 requests

The slots are those of `H/manifests/diagnostic-seeds.json` (the `hell1` cells, in file order; slots 1 to 5 of each).
Each request is `SG.pipeline.run({ variantId, difficulty: 'hell1', seed, trace: 'off' })` with a budget of 120,000 ms,
made while the variant's support list offered Hell 1 for that call only (`withRequestedLevel`); version 2 was the
default, no option was passed, and no request was repeated or replaced.

| Slot | Variant | Seed | Outcome | ms | Candidates |
|---|---|---|---|---|---|
| 1 | classic9 | 3243394102 | approximate | 11,722 | 865 |
| 2 | classic9 | 4175813584 | approximate | 12,372 | 1,430 |
| 3 | classic9 | 3813294007 | approximate | 8,439 | 1,000 |
| 4 | classic9 | 2136009580 | approximate | 8,217 | 1,031 |
| 5 | classic9 | 1195923284 | approximate | 10,258 | 1,065 |
| 6 | diagonalX | 3908659138 | approximate | 69,174 | 2,023 |
| 7 | diagonalX | 2647429783 | approximate | 68,023 | 2,142 |
| 8 | diagonalX | 3800727905 | approximate | 64,472 | 1,951 |
| 9 | diagonalX | 3621787363 | approximate | 67,832 | 2,058 |
| 10 | diagonalX | 2907294267 | approximate | 74,003 | 2,231 |
| 11 | samurai | 417056116 | approximate | 103,837 | 536 |
| 12 | samurai | 3583867740 | approximate | 95,098 | 564 |
| 13 | samurai | 3276044145 | approximate | 102,873 | 549 |
| 14 | samurai | 2587856693 | approximate | 103,686 | 570 |
| 15 | samurai | 2373846036 | approximate | 99,867 | 539 |

An outcome is `exact` (the returned puzzle has `exact: true`), `approximate` (a puzzle was returned with `exact:
false`: the closest puzzle, warning `difficulty.approximate`), `timeout` (`budget.exceeded` with reason `time`) or
`error:<code>`. The candidates of a request are its canonical rating solves (`SG.logicalSolver.solve` with
`allowedTechniques` null and `assumeUniqueness` not false), captured at the call with an owned copy of the givens.

## Budgets and definitions

- Requests: 120,000 ms each (three per block, one process per block, five blocks of three slots).
- Analysis, after the three requests of a block, with one clock for the block: `--analysis-ms=140000`; every floor
  check has `--floor-ms=10000` or the analysis time left, whichever is smaller. A candidate that the analysis budget
  does not reach is marked `not-run:analysis-budget`, never dropped. The analysis times of the blocks are in the last
  table; no block used its budget up.
- Window: `spec = SG.difficulty.spec('hell1', null)` (the score bands are global); classes `unsolved`, `below`
  (`score < 2400`), `inside` (`score >= 2400` and unrounded score below 3,599.5) and `overshoot` (the rest, Hell 2).
- Single deep step (`nishioDeep` = 1): `otherWeight = W - 2600`, `xMax = 2600 * (2 ** ((3599.5 - V - 2600) / 650) -
  2)` with `V` the empty-cell term of the candidate, and `fits` is `otherWeight < xMax` (strict).
- Floor: `SG.difficulty.certifyFloor(model, givens, 'hell1', budget)` for `inside` candidates only: `required` or
  `not-required`. It assumes that the givens have one solution (it counts none), so every floor result carries
  `uniquenessPremise: 'assumed'` and is no uniqueness certificate. A candidate outside the band has
  `not-run:out-of-band`: its floor was not examined on purpose, which is no verdict that the tier is not required.
- A call that threw is a candidate with `band: 'call-failed'` and `not-run:call-failed`.

## Counts

All numbers are `n / N` with the denominator `N` of their column. The files are
`H/evidence/T21/diag-1.jsonl` to `diag-5.jsonl` (one line per request, candidate and block) and the tables are the
output of `H/tools/hell1-summary.cjs` (`H/evidence/T21/summary.md`).

18,554 candidates came from the 15 requests (5,391 of classic9, 10,405 of diagonalX, 2,758 of samurai).

### Request outcomes

| Outcome | classic9 | diagonalX | samurai | Total |
|---|---|---|---|---|
| Requests (N) | 5 | 5 | 5 | 15 |
| exact | 0 / 5 | 0 / 5 | 0 / 5 | 0 / 15 |
| approximate | 5 / 5 | 5 / 5 | 5 / 5 | 15 / 15 |
| timeout | 0 / 5 | 0 / 5 | 0 / 5 | 0 / 15 |

No request ended with an error.

### Candidate classes

| Class | classic9 | diagonalX | samurai | Total |
|---|---|---|---|---|
| Candidates (N) | 5391 | 10405 | 2758 | 18554 |
| unsolved | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |
| below | 5045 / 5391 | 6721 / 10405 | 1275 / 2758 | 13041 / 18554 |
| inside: tier required | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |
| inside: tier not required | 344 / 5391 | 3016 / 10405 | 1387 / 2758 | 4747 / 18554 |
| inside: floor error | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |
| inside: floor not run | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |
| overshoot | 2 / 5391 | 668 / 10405 | 96 / 2758 | 766 / 18554 |
| call failed | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |
| analysis error | 0 / 5391 | 0 / 10405 | 0 / 2758 | 0 / 18554 |

`analysis error` is a candidate whose analysis threw (none did); it has no other meaning.

### Single deep step

| Measure | classic9 | diagonalX | samurai | Total |
|---|---|---|---|---|
| `nishioDeep` = 1 | 0 / 5391 | 9 / 10405 | 0 / 2758 | 9 / 18554 |
| `fits` true (`otherWeight` < `xMax`) | 0 / 0 | 0 / 9 | 0 / 0 | 0 / 9 |
| `fits` false | 0 / 0 | 9 / 9 | 0 / 0 | 9 / 9 |

### Cap records

| Measure | classic9 | diagonalX | samurai | Total |
|---|---|---|---|---|
| Candidates with at least one cap record | 28 / 5391 | 227 / 10405 | 1819 / 2758 | 2074 / 18554 |

### Distributions per class (all cells)

`n` is the number of non-null values of the measure in the class; a null measurement is left out, and a class without
a value shows `-`. The median of an even count is the mean of the two middle values.

| Class | Measure | n | min | median | max |
|---|---|---|---|---|---|
| unsolved | nishio | 0 | - | - | - |
| unsolved | nishioDeep | 0 | - | - | - |
| unsolved | otherWeight | 0 | - | - | - |
| below | nishio | 13041 | 0 | 0 | 0 |
| below | nishioDeep | 13041 | 0 | 0 | 0 |
| below | otherWeight | 13041 | 43 | 861.75 | 29613 |
| inside: tier required | nishio | 0 | - | - | - |
| inside: tier required | nishioDeep | 0 | - | - | - |
| inside: tier required | otherWeight | 0 | - | - | - |
| inside: tier not required | nishio | 4747 | 0 | 1 | 14 |
| inside: tier not required | nishioDeep | 4747 | 0 | 0 | 0 |
| inside: tier not required | otherWeight | 4747 | 3882 | 18477.5 | 47264.25 |
| inside: floor error | nishio | 0 | - | - | - |
| inside: floor error | nishioDeep | 0 | - | - | - |
| inside: floor error | otherWeight | 0 | - | - | - |
| inside: floor not run | nishio | 0 | - | - | - |
| inside: floor not run | nishioDeep | 0 | - | - | - |
| inside: floor not run | otherWeight | 0 | - | - | - |
| overshoot | nishio | 766 | 1 | 8 | 41 |
| overshoot | nishioDeep | 766 | 0 | 0 | 4 |
| overshoot | otherWeight | 766 | 31954 | 40659.5 | 103066.75 |
| call failed | nishio | 0 | - | - | - |
| call failed | nishioDeep | 0 | - | - | - |
| call failed | otherWeight | 0 | - | - | - |
| analysis error | nishio | 0 | - | - | - |
| analysis error | nishioDeep | 0 | - | - | - |
| analysis error | otherWeight | 0 | - | - | - |

### Blocks

| File | analysisMs | floorChecks | notRun |
|---|---|---|---|
| diag-1.jsonl | 6361 | 247 | 0 |
| diag-2.jsonl | 22098 | 707 | 0 |
| diag-3.jsonl | 60946 | 1774 | 0 |
| diag-4.jsonl | 86024 | 1140 | 0 |
| diag-5.jsonl | 109815 | 879 | 0 |

The five blocks ran in 39.3, 110.1, 261.6, 359.3 and 416.6 s (`H/evidence/T21/runs.txt`), each below the 540 s ceiling.

## What the counts say

- All 15 requests ended `approximate`: none was `exact`, none timed out, none failed.
- Of the 18,554 candidates, 4,747 were `inside` the window and 766 were `overshoot`; 13,041 were `below` and none was
  `unsolved` or a failed call.
- The floor check ran for every `inside` candidate (4,747 floor checks, 0 not run, 0 errors); every one of them was
  `not-required`, none was `required`. Under the premise that the givens have one solution, the floor techniques
  solved each of those candidates, so none of them needed the Hell 1 tier.
- Nine candidates (all of diagonalX) had a single `nishioDeep` step; for none of them did the other work fit under
  `xMax` (`fits` false 9 / 9).

## Bounded evidence

These counts are the evidence of 15 requests on one source, and of the candidates that the generator rated in them.
A floor cohort that the analysis budget does not complete (candidates marked `not-run:analysis-budget`) is bounded
evidence about the candidates reached, not a diagnosis of every candidate; in this run the cohort was complete (4,747
of 4,747 `inside` candidates were checked), yet it still covers only the rating solves of these 15 requests. The floor
result is not a uniqueness certificate (it assumes uniqueness), and a candidate outside the window was not floor-checked
on purpose.

## Decision

Hell 1 stays unoffered: nothing in this diagnosis adds it to any variant's support list. How Hell 1 is to be handled is
the owner's decision (plan O-2); this document recommends no route and no production filter.
