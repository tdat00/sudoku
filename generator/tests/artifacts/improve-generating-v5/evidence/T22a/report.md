# T22a: the priced requalification, for the owner's approval

Manifest: `generator/tests/artifacts/improve-generating-v5/manifests/qualification.json` (`approval: null`). Nothing in
it has run; this task generated nothing.

## What is asked

The owner's approval of `qualification.json`: one complete requalification of the unchanged protocol of
`generator/tests/qualify.js` (135 cells, `--jobs=4`, the 120 s guard, complete cohorts) on the final source, one
invocation per cell, one merge, two identity checks and the orchestrator's verification, with the bounds below. T22b
runs it only after the approval. The recorded owner answer Q-IG5-10 (b) holds: no pilot or admitted item comes
before it.

## Identity (by the rules of `qualify.js`, at the build of the manifest)

| Field | Value |
|---|---|
| `sourceBaseCommit` | `9630c03c3a67a7e100d4bd433b76f0efb5cc885b` |
| `engine.sources` | `4400c6feff29f8f7` (46 files of `SOURCE_FILES`, UI and worker files left out) |
| `engine.commit`, `engine.dirty` | `9630c03c`, `true` (the uncommitted T22a files; no engine source is changed) |
| `qualifierHash` | `c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77` (starts with the `c0ef0d25f285` of the MS18c record: `qualify.js` and its helper are unchanged) |
| `attemptPolicy` | `SG.digger.defaultMaxAttempts`, `explicitMaxAttempts: false`; `js/engine/digger.js` `fb72b3fe...13ee`, `js/engine/pipeline.js` `a996cb95...c355`, `js/variants/registry.js` `967402f0...241c` |
| `ratingVersion` | 3 |
| `protocol` | `{ jobs: 4, earlyStop: true, quiet: true }` |

The digests were also recomputed with PowerShell (`Get-FileHash`, a byte concatenation with NULs, the 46-file list
read from `node-runner.js`): they agree with the builder.

## Total bound

**11,558 s = 3.21 h** (3 h 12 min 38 s), at most 540 s per invocation (the ceiling), 138 families:

| Family | Invocations | Bound each | Aggregate |
|---|---|---|---|
| 135 cell families `Q-<variant>-<level>` (locked) | 135 | 31 s to 436 s | 11,078 s |
| `Q-merge` (file-only) | 1 | 300 s | 300 s |
| `Q-identity` (file-only; before the first cell and before the merge) | 2 | 60 s | 120 s |
| `Q-verify` (file-only; the orchestrator) | 1 | 60 s | 60 s |
| **Total** | 139 | | **11,558 s** |

The cell bound is `min(540, ceil(measuredUnitSeconds * 1.5 + 30))`, `measuredUnitSeconds` being the sum of the request
times of the cell in the MS18c record / 4 / 1000. The sum of the measured times is 4,636.7 s; the MS18c run took about
2.8 hours (wall span 10,252 s, context, not a bound).

The cell families by level (15 cells each):

| Level | Measured s | Bound s |
|---|---|---|
| veryEasy | 1.6 | 465 |
| easy | 41.0 | 518 |
| normal | 63.0 | 551 |
| hard | 47.1 | 527 |
| expert | 398.6 | 1,055 |
| master | 185.9 | 736 |
| nightmare | 1,007.6 | 1,971 |
| hell1 | 2,193.1 | 3,748 |
| hell2 | 698.8 | 1,507 |
| **Total** | 4,636.7 | **11,078** |

By variant (9 cells each): classic4 283, classic6 299, classic9 412, mega12 723, mega16 1,174, diagonalX 707, hyper 544,
jigsaw9 687, killer 832, greaterThan 972, samurai 1,319, sohei 1,137, butterfly 750, flower 835, wordoku 404 (s).

## The ten largest cells

| Cell | Requests in MS18c | Measured s | Bound s |
|---|---|---|---|
| samurai/hell1 | 9 | 270.043 | 436 |
| mega16/hell1 | 9 | 270.014 | 436 |
| sohei/hell1 | 9 | 260.638 | 421 |
| greaterThan/hell1 | 9 | 249.524 | 405 |
| mega12/hell1 | 9 | 211.378 | 348 |
| diagonalX/hell1 | 9 | 203.193 | 335 |
| butterfly/hell1 | 9 | 188.131 | 313 |
| samurai/hell2 | 40 | 182.244 | 304 |
| samurai/nightmare | 17 | 181.854 | 303 |
| sohei/nightmare | 30 | 178.150 | 298 |

## Cells over 450 s (`over-450.txt`)

The list is empty: `none: no cell has a bound above 450 s (the largest is 436 s: mega16/hell1, samurai/hell1)`.
No cell needs a split, and every cell fits one invocation under the 540 s ceiling.

## Risk the owner should know

54 of the 135 cells stopped early in MS18c (misses or time), after 9 to 53 requests; the bounds are priced from those
requests. If the changes of the feature let such a cell run further (up to 40 or 100 requests), it can run longer than
its bound. A run past its bound but before the 540 s kill keeps its result and counts in full; a kill at 540 s is a
stop with a question, and the allowance is never raised without a new amendment (check-list 4.4, 4.5).

## Request

Please approve `qualification.json` (total 11,558 s, 3.21 h), so that the orchestrator records the approval and T22b
can run, or say what to change.
