# T14c: admission report

Source: 24 profile lines of `generator/tests/artifacts/improve-generating-v5/evidence/T14b` (24 ok of 24 requests of `manifests/profile.json`); identity: commit `tree`, combined `0f7dee2b35523a5598af17df02bbe49be660ef1a4f43c51b5a9b21d340124e57`, patchSha `dfa138ea930f9fb0e5818abe0c5af9f36917393eb71a72c7206bb5c13ce8b03e`.

## What the numbers are

- `f` is the share of the item's own mechanism (T14b step 2, never a whole finder or stage) in the `wallMs` of the p95-rank request of a cell, from one instrumented run.
- `bound = 1 / (1 - f + 0.02)`, three decimals, with the screening assumptions `s = Infinity` and `u = 0.02`; `reaches` when `bound >= 1.15`. **A bound can only nominate a separately priced pilot; it is no measured gain and no admission.** `admitted` needs a pilot's measured gain and overhead and is never proposed here.
- A cell **fails** when its p95-rank request's `wallMs` is above the cell's `budget` (equal passes), **passes** otherwise, and is **unknown** when that request is missing or not `ok`. An item is **unmeasured** on a request when its timer is absent from the line (never 0).
- K2's `f` is a micro-benchmark estimate (`2 x (K2.dfsCopy.cells + K2.clone.cells) x k2UnitMs / 100,000 / cellCount / wallMs`), not a certified upper bound; its verdict class carries "(estimate only)".
- The shares come from one instrumented run per request, with no uninstrumented control run, so `wallMs` includes the hooks' overhead; the timers nest (`N1b.cover` inside `N7.pool` and `N8.rate`, every timer inside the finders), so the shares of different items overlap and their bounds are not additive.

## Proposed verdicts

| Item | Proposed verdict | Failing cells where the bound reaches 1.15 | Failing cells unmeasured | Unknown cells |
| --- | --- | --- | --- | --- |
| N5 | **pilot needed** | 7 of 9: mega16/nightmare, jigsaw9/nightmare, greaterThan/nightmare, killer/hell2, diagonalX/expert, killer/master, killer/nightmare | none | none |
| N5a | **not built: insufficient admission evidence** | 0 of 9 | jigsaw9/nightmare, greaterThan/nightmare, diagonalX/expert, classic9/hell1 | none |
| N7 | **pilot needed** | 5 of 9: mega16/nightmare, sohei/nightmare, jigsaw9/nightmare, killer/nightmare, classic9/hell1 | greaterThan/nightmare | none |
| S5a | **pilot needed** | 4 of 9: jigsaw9/nightmare, greaterThan/nightmare, killer/master, killer/nightmare | sohei/nightmare, diagonalX/expert, classic9/hell1 | none |
| N8 | **pilot needed** | 5 of 9: sohei/nightmare, jigsaw9/nightmare, diagonalX/expert, killer/master, classic9/hell1 | mega16/nightmare, killer/hell2 | none |
| K2 | **not built: cannot reach the gate (estimate only)** | 0 of 9 | none | none |
| N1b | **pilot needed** | 8 of 9: mega16/nightmare, sohei/nightmare, jigsaw9/nightmare, greaterThan/nightmare, killer/hell2, diagonalX/expert, killer/master, killer/nightmare | none | none |
| N4b | **not built: cannot reach the gate** | 0 of 9 | none | none |

## Cells

| Cell | Budget ms | p95 request | p95 wallMs | p95 / budget | Status | p50 request | p50 wallMs | p50 vs budget (context) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | 30,000 | mega16/nightmare:2386849625 | 49,165 | 1.639 | fails | mega16/nightmare:2403627244 | 12,700 | within |
| sohei/nightmare | 30,000 | sohei/nightmare:3775304032 | 51,102 | 1.703 | fails | sohei/nightmare:4043893031 | 12,189 | within |
| jigsaw9/nightmare | 10,000 | jigsaw9/nightmare:3420997876 | 10,846 | 1.085 | fails | jigsaw9/nightmare:3236444067 | 3,078 | within |
| greaterThan/nightmare | 10,000 | greaterThan/nightmare:2873727455 | 42,131 | 4.213 | fails | greaterThan/nightmare:743661144 | 12,810 | above |
| killer/hell2 | 10,000 | killer/hell2:2039473621 | 18,919 | 1.892 | fails | killer/hell2:1972363145 | 2,994 | within |
| samurai/hell2 | 30,000 | samurai/hell2:231936877 | 26,242 | 0.875 | passes | samurai/hell2:239264227 | 11,545 | within |
| greaterThan/normal | 10,000 | greaterThan/normal:2999932227 | 3,407 | 0.341 | passes | greaterThan/normal:700957139 | 753 | within |
| greaterThan/expert | 10,000 | greaterThan/expert:222669478 | 6,535 | 0.654 | passes | greaterThan/expert:272855240 | 1,819 | within |
| diagonalX/expert | 10,000 | diagonalX/expert:179454741 | 11,948 | 1.195 | fails | diagonalX/expert:95566646 | 1,902 | within |
| killer/master | 10,000 | killer/master:398248222 | 41,002 | 4.100 | fails | killer/master:1241628333 | 15,965 | above |
| killer/nightmare | 10,000 | killer/nightmare:667646504 | 30,868 | 3.087 | fails | killer/nightmare:2596528236 | 5,883 | within |
| classic9/hell1 | 10,000 | classic9/hell1:3844151618 | 16,572 | 1.657 | fails | classic9/hell1:3777041142 | 13,458 | above |

9 cells fail, 3 pass, 0 unknown. Failing: mega16/nightmare (49,165 > 30,000), sohei/nightmare (51,102 > 30,000), jigsaw9/nightmare (10,846 > 10,000), greaterThan/nightmare (42,131 > 10,000), killer/hell2 (18,919 > 10,000), diagonalX/expert (11,948 > 10,000), killer/master (41,002 > 10,000), killer/nightmare (30,868 > 10,000), classic9/hell1 (16,572 > 10,000).

## Requests without a share

None: every request of `profile.json` has an `ok` line.

## N5 (occurrence reuse, BFS scratch, key representation)

Anchor that measured it: tech-chain.js: wrap constructGraph (N5.construction), searchAdjacency (N5.adjacency), scanGrouped (N5.search).

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.1880 | 1.202 | true |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.0791 | 1.063 | false |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.1762 | 1.185 | true |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.2450 | 1.290 | true |
| killer/hell2 | fails | 18,919 | 10,000 | 0.4345 | 1.708 | true |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.1806 | 1.191 | true |
| killer/master | fails | 41,002 | 10,000 | 0.2769 | 1.346 | true |
| killer/nightmare | fails | 30,868 | 10,000 | 0.2307 | 1.267 | true |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.1139 | 1.104 | false |

Proposed verdict: **pilot needed**.

The three parts and their sum on the failing cells (the verdict above rests on the sum; `searchOnly` = `N5.search` - `N5.adjacency`, as the task defines it):

| Cell | construction f / bound | adjacency f / bound | searchOnly f / bound | sum f / bound |
| --- | --- | --- | --- | --- |
| mega16/nightmare | 0.1153 / 1.105 | 0.0152 / 0.995 | 0.0575 / 1.039 | 0.1880 / 1.202 |
| sohei/nightmare | 0.0559 / 1.037 | 0.0061 / 0.986 | 0.0171 / 0.997 | 0.0791 / 1.063 |
| jigsaw9/nightmare | 0.1052 / 1.093 | 0.0155 / 0.996 | 0.0556 / 1.037 | 0.1762 / 1.185 |
| greaterThan/nightmare | 0.1340 / 1.129 | 0.0185 / 0.998 | 0.0925 / 1.078 | 0.2450 / 1.290 |
| killer/hell2 | 0.3949 / 1.600 | 0.0323 / 1.012 | 0.0073 / 0.987 | 0.4345 / 1.708 |
| diagonalX/expert | 0.1058 / 1.094 | 0.0141 / 0.994 | 0.0606 / 1.042 | 0.1806 / 1.191 |
| killer/master | 0.2498 / 1.298 | 0.0203 / 1.000 | 0.0068 / 0.987 | 0.2769 / 1.346 |
| killer/nightmare | 0.2049 / 1.227 | 0.0168 / 0.997 | 0.0090 / 0.989 | 0.2307 / 1.267 |
| classic9/hell1 | 0.0489 / 1.030 | 0.0095 / 0.990 | 0.0555 / 1.037 | 0.1139 / 1.104 |

Reading the rule does not settle (search-as-recorded): N5.search as recorded (the profile hook already leaves N5.adjacency out of it), so that the sum is N5.construction + N5.adjacency + N5.search gives **pilot needed** (the same verdict).

## N5a (cap prediction)

Anchor that measured it: tech-chain.js: N5a.capped, a constructGraph call that threw WORK_CAP or GROUP_CAP.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.0011 | 0.981 | false |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.0083 | 0.988 | false |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | unmeasured | unmeasured | unmeasured |
| greaterThan/nightmare | fails | 42,131 | 10,000 | unmeasured | unmeasured | unmeasured |
| killer/hell2 | fails | 18,919 | 10,000 | 0.0037 | 0.984 | false |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | unmeasured | unmeasured | unmeasured |
| killer/master | fails | 41,002 | 10,000 | 0.0087 | 0.989 | false |
| killer/nightmare | fails | 30,868 | 10,000 | 0.0120 | 0.992 | false |
| classic9/hell1 | fails | 16,572 | 10,000 | unmeasured | unmeasured | unmeasured |

Proposed verdict: **not built: insufficient admission evidence**.

Missing data:
- jigsaw9/nightmare (jigsaw9/nightmare:3420997876): unmeasured (timer N5a.capped absent)
- greaterThan/nightmare (greaterThan/nightmare:2873727455): unmeasured (timer N5a.capped absent)
- diagonalX/expert (diagonalX/expert:179454741): unmeasured (timer N5a.capped absent)
- classic9/hell1 (classic9/hell1:3844151618): unmeasured (timer N5a.capped absent)

Reading the rule does not settle (zero-where-anchor-ran): timer N5a.capped absent but the anchor timer N5.construction ran, counted as share 0, on: jigsaw9/nightmare, greaterThan/nightmare, diagonalX/expert, classic9/hell1 gives **not built: cannot reach the gate** (a different verdict).

## N7 (ordered guided-batch evaluator)

Anchor that measured it: digger.js: N7.pool, the pool evaluations (objective) of digGuidedSteps.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.8133 | 4.837 | true |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.5167 | 1.987 | true |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.6355 | 2.601 | true |
| greaterThan/nightmare | fails | 42,131 | 10,000 | unmeasured | unmeasured | unmeasured |
| killer/hell2 | fails | 18,919 | 10,000 | 0.0024 | 0.983 | false |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.1114 | 1.101 | false |
| killer/master | fails | 41,002 | 10,000 | 0.0728 | 1.056 | false |
| killer/nightmare | fails | 30,868 | 10,000 | 0.3224 | 1.434 | true |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.5844 | 2.296 | true |

Proposed verdict: **pilot needed**.

Missing data:
- greaterThan/nightmare (greaterThan/nightmare:2873727455): unmeasured (timer N7.pool absent)

## S5a (attempt pool)

Anchor that measured it: emit events: the time from the first fullGrid start to the start of the final attempt, exact result only.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.0000 | 0.980 | false |
| sohei/nightmare | fails | 51,102 | 30,000 | unmeasured | unmeasured | unmeasured |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.8316 | 5.307 | true |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.7586 | 3.826 | true |
| killer/hell2 | fails | 18,919 | 10,000 | 0.0000 | 0.980 | false |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | unmeasured | unmeasured | unmeasured |
| killer/master | fails | 41,002 | 10,000 | 0.9881 | 31.301 | true |
| killer/nightmare | fails | 30,868 | 10,000 | 0.5939 | 2.347 | true |
| classic9/hell1 | fails | 16,572 | 10,000 | unmeasured | unmeasured | unmeasured |

Proposed verdict: **pilot needed**.

Missing data:
- sohei/nightmare (sohei/nightmare:3775304032): unmeasured (the result is not exact)
- diagonalX/expert (diagonalX/expert:179454741): unmeasured (the result is not exact)
- classic9/hell1 (classic9/hell1:3844151618): unmeasured (the result is not exact)

## N8 (local-search abort)

Anchor that measured it: digger.js: N8.keeperInBand, rateCounted with caps.local and the shared keeper in band (distance < 1000) at entry.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | unmeasured | unmeasured | unmeasured |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.3256 | 1.440 | true |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.1918 | 1.207 | true |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.0000 | 0.980 | false |
| killer/hell2 | fails | 18,919 | 10,000 | unmeasured | unmeasured | unmeasured |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.7379 | 3.545 | true |
| killer/master | fails | 41,002 | 10,000 | 0.5778 | 2.261 | true |
| killer/nightmare | fails | 30,868 | 10,000 | 0.0978 | 1.084 | false |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.2497 | 1.298 | true |

Proposed verdict: **pilot needed**.

Missing data:
- mega16/nightmare (mega16/nightmare:2386849625): unmeasured (timer N8.keeperInBand absent)
- killer/hell2 (killer/hell2:2039473621): unmeasured (timer N8.keeperInBand absent)

Reading the rule does not settle (zero-where-anchor-ran): timer N8.keeperInBand absent but the anchor timer N8.rate ran, counted as share 0, on: mega16/nightmare, killer/hell2 gives **pilot needed** (the same verdict).

## K2 (trail and undo)

Anchor that measured it: dfs-solver.js K2.dfsCopy and cloneState K2.clone counters x the micro-benchmark k2UnitMs (an estimate).

The share is a micro-benchmark estimate, labelled so.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.0005 | 0.981 | false |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.0001 | 0.981 | false |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.0003 | 0.981 | false |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.0005 | 0.981 | false |
| killer/hell2 | fails | 18,919 | 10,000 | 0.0005 | 0.981 | false |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.0001 | 0.981 | false |
| killer/master | fails | 41,002 | 10,000 | 0.0018 | 0.982 | false |
| killer/nightmare | fails | 30,868 | 10,000 | 0.0022 | 0.982 | false |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.0027 | 0.983 | false |

Proposed verdict: **not built: cannot reach the gate (estimate only)**.

## N1b (base-subtree pruning)

Anchor that measured it: tech-fish.js: N1b.coverEmpty, finnedOf calls that returned null.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.2858 | 1.362 | true |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.3985 | 1.609 | true |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.2929 | 1.375 | true |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.2076 | 1.231 | true |
| killer/hell2 | fails | 18,919 | 10,000 | 0.3018 | 1.392 | true |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.2133 | 1.240 | true |
| killer/master | fails | 41,002 | 10,000 | 0.2108 | 1.236 | true |
| killer/nightmare | fails | 30,868 | 10,000 | 0.2082 | 1.232 | true |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.1284 | 1.122 | false |

Proposed verdict: **pilot needed**.

## N4b (alsXz to sueDeCoq reuse)

Anchor that measured it: tech-als.js: N4b.reusable, a sueDeCoq enumeration after a complete alsXz one on the same state.

| Cell | Status | p95 wallMs | Budget ms | f | bound | reaches |
| --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | fails | 49,165 | 30,000 | 0.0114 | 0.991 | false |
| sohei/nightmare | fails | 51,102 | 30,000 | 0.0054 | 0.986 | false |
| jigsaw9/nightmare | fails | 10,846 | 10,000 | 0.0063 | 0.987 | false |
| greaterThan/nightmare | fails | 42,131 | 10,000 | 0.0109 | 0.991 | false |
| killer/hell2 | fails | 18,919 | 10,000 | 0.0039 | 0.984 | false |
| samurai/hell2 | passes | 26,242 | 30,000 | - | - | - |
| greaterThan/normal | passes | 3,407 | 10,000 | - | - | - |
| greaterThan/expert | passes | 6,535 | 10,000 | - | - | - |
| diagonalX/expert | fails | 11,948 | 10,000 | 0.0059 | 0.986 | false |
| killer/master | fails | 41,002 | 10,000 | 0.0026 | 0.983 | false |
| killer/nightmare | fails | 30,868 | 10,000 | 0.0028 | 0.983 | false |
| classic9/hell1 | fails | 16,572 | 10,000 | 0.0081 | 0.988 | false |

Proposed verdict: **not built: cannot reach the gate**.

## Context (never a share of an item)

Step shares of `wallMs` on the p95-rank request of each failing cell:

| Cell | configure | buildModel | fullGrid | extraStructure | dig | rate | tune |
| --- | --- | --- | --- | --- | --- | --- | --- |
| mega16/nightmare | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 99.7 % | 0.3 % | 0.0 % |
| sohei/nightmare | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 99.3 % | 0.7 % | 0.0 % |
| jigsaw9/nightmare | 0.0 % | 0.2 % | 0.0 % | 0.0 % | 97.5 % | 2.3 % | 0.0 % |
| greaterThan/nightmare | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 100.0 % | 0.0 % | 0.0 % |
| killer/hell2 | 0.0 % | 0.0 % | 0.0 % | 99.0 % | 1.0 % | 0.0 % | 0.0 % |
| diagonalX/expert | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 99.5 % | 0.4 % | 0.0 % |
| killer/master | 0.0 % | 0.0 % | 0.0 % | 20.1 % | 79.4 % | 0.5 % | 0.0 % |
| killer/nightmare | 0.0 % | 0.0 % | 0.0 % | 6.7 % | 92.7 % | 0.5 % | 0.0 % |
| classic9/hell1 | 0.0 % | 0.0 % | 0.0 % | 0.0 % | 98.5 % | 1.4 % | 0.0 % |

The ten largest finders by `ms` (the finder times nest and are not a partition of `wallMs`):

- mega16/nightmare: finnedSwordfish 26.3 %, alsXz 15.1 %, forcingChain 13.6 %, forcingChainLong 8.8 %, finnedXWing 8.7 %, wxyzWing 5.3 %, nishio 4.2 %, sueDeCoq 3.7 %, simpleColouring 1.9 %, xyChain 1.5 %
- sohei/nightmare: finnedSwordfish 42.6 %, finnedXWing 10.2 %, forcingChain 9.3 %, alsXz 7.2 %, wxyzWing 6.7 %, simpleColouring 2.3 %, forcingChainLong 2.0 %, emptyRectangle 2.0 %, xyChain 1.9 %, sueDeCoq 1.5 %
- jigsaw9/nightmare: finnedSwordfish 25.3 %, forcingChain 14.6 %, alsXz 14.0 %, finnedXWing 12.0 %, forcingChainLong 4.6 %, wxyzWing 4.0 %, lawOfLeftovers 3.3 %, simpleColouring 2.3 %, emptyRectangle 1.7 %, sueDeCoq 1.6 %
- greaterThan/nightmare: alsXz 20.6 %, finnedSwordfish 17.4 %, forcingChain 16.0 %, forcingChainLong 10.5 %, finnedXWing 8.1 %, wxyzWing 3.5 %, sueDeCoq 3.1 %, simpleColouring 1.3 %, emptyRectangle 1.2 %, xyChain 1.1 %
- killer/hell2: finnedSwordfish 27.2 %, forcingChain 26.6 %, forcingChainLong 22.4 %, finnedXWing 8.4 %, ruleOf45 2.9 %, nishio 2.7 %, sueDeCoq 1.9 %, alsXz 0.8 %, nishioDeep 0.4 %, cageCombo 0.4 %
- diagonalX/expert: finnedSwordfish 18.9 %, forcingChain 13.6 %, alsXz 12.1 %, finnedXWing 9.2 %, forcingChainLong 6.0 %, simpleColouring 2.8 %, wxyzWing 2.5 %, xWing 1.7 %, sueDeCoq 1.7 %, skyscraper 1.7 %
- killer/master: finnedSwordfish 19.0 %, forcingChain 17.6 %, forcingChainLong 13.4 %, finnedXWing 6.2 %, nishio 5.4 %, ruleOf45 4.3 %, nishioDeep 2.7 %, cageCombo 2.0 %, alsXz 1.4 %, pointing 1.4 %
- killer/nightmare: finnedSwordfish 19.0 %, forcingChain 15.1 %, forcingChainLong 10.9 %, finnedXWing 5.9 %, nishio 4.6 %, nishioDeep 3.3 %, cageCombo 1.8 %, ruleOf45 1.7 %, alsXz 1.6 %, pointing 1.4 %
- classic9/hell1: alsXz 20.5 %, nishioDeep 16.6 %, finnedSwordfish 10.9 %, forcingChain 7.7 %, finnedXWing 6.3 %, forcingChainLong 4.7 %, wxyzWing 4.3 %, sueDeCoq 2.2 %, simpleColouring 1.5 %, emptyRectangle 1.4 %

Context shares of the N4b predecessor and of N4 reuse on the failing cells (N4 is not built, so `N4.reuse` is absent):

| Cell | N4b.reusable | N4b.afterIncomplete | N4.reuse |
| --- | --- | --- | --- |
| mega16/nightmare | 1.1 % | - | - |
| sohei/nightmare | 0.5 % | - | - |
| jigsaw9/nightmare | 0.6 % | - | - |
| greaterThan/nightmare | 1.1 % | - | - |
| killer/hell2 | 0.4 % | - | - |
| diagonalX/expert | 0.6 % | - | - |
| killer/master | 0.3 % | - | - |
| killer/nightmare | 0.3 % | - | - |
| classic9/hell1 | 0.8 % | - | - |

## Open points the rule does not settle

- N5, search-as-recorded: pilot needed (no change).
- N5a: 4 unmeasured or unknown cell(s) (listed in its section); the rule reads an absent timer or an inexact result as unmeasured, not as 0.
- N5a, zero-where-anchor-ran: not built: cannot reach the gate (changes the proposed verdict).
- N7: 1 unmeasured or unknown cell(s) (listed in its section); the rule reads an absent timer or an inexact result as unmeasured, not as 0.
- S5a: 3 unmeasured or unknown cell(s) (listed in its section); the rule reads an absent timer or an inexact result as unmeasured, not as 0.
- N8: 2 unmeasured or unknown cell(s) (listed in its section); the rule reads an absent timer or an inexact result as unmeasured, not as 0.
- N8, zero-where-anchor-ran: pilot needed (no change).

## Request to the SAs

A bound nominates a pilot; it is no measured gain. The rule above gives the proposed verdicts only. SAs: rule each item `not built`, `pilot needed` or `admitted` (with the pilot's evidence).

---

# T14c: developer's final report

Developer: Dev-Sonnet. Start 2026-11-28 09:05:45 +07:00, end 2026-11-28 09:13 +07:00. `git rev-parse HEAD` at entry:
`25f84c35` (branch improve-generating; the task's "372112c8" is the pack's base). Nothing staged, committed, stashed
or pushed. Everything above the rule line is the output of `admission-report.cjs`, unchanged; this part was added
afterwards by hand and is the only manual edit of `report.md`.

## Files changed

Created: `H/tools/admission-report.cjs`, `H/evidence/T14c/` (`report.md`, `report.json`, `selftest.txt`,
`scope.txt`, `runs.txt`). Changed: `H/selftest.cjs` (part `h`), `docs/improve-generating/harness.md` (layout rows,
section "Admission report"). No production file, test, fixture, manifest, T14b evidence, guide or `tasks/` file
changed.

## Gates

| Gate | Command | Result | Seconds |
|---|---|---|---|
| `SELFTEST-T14c` | `node H/selftest.cjs --part=h` (`*> selftest.txt`) | `selftest h ok` (6 cases), exit 0 | 0.15 |
| `REPORT-T14c` | `node H/tools/admission-report.cjs --in=H/evidence/T14b --out=H/evidence/T14c` | `report.md and report.json written`, exit 0 (no `PROFILE INVALID`) | 0.11 |
| `FMT` | `node H/tools/check-format.cjs` | `format ok: 900 files` | < 1 |
| `SCOPE` (the Allowlist) | `node H/tools/check-scope.cjs --allow=...` | `scope ok: 8 paths` (`scope.txt`) | 0.5 |
| `GUARD-HEAD` (Frozen) | `git diff --stat HEAD -- ...; git status --porcelain -- ...` | both empty | < 1 |

No locked command; `allowance.json` was not needed and not touched. Development checks (never evidence):
`node --check` of the tool, one console run of part `h` before the evidence run, and two earlier runs of the report
tool into the same folder while fixing its layout (a trailing blank line, a context table, notes); the evidence
files are from the last runs on the final code.

## Validation of the profile

24 lines in `profile-1..5.jsonl`: one identity (commit `tree`, combined `0f7dee2b...`, patchSha `dfa138ea...`
equal to the SHA-256 of `JSON.stringify(PATCHES)`), no key twice, none outside `profile.json`, all `ok`.

## The admission table (what the rule gives; nothing is decided here)

Nine of the twelve cells fail (samurai Hell 2, greaterThan Normal and greaterThan Expert pass; no cell unknown).
Failing cells: mega16 Nightmare, sohei Nightmare, jigsaw9 Nightmare, greaterThan Nightmare, killer Hell 2,
diagonalX Expert, killer Master, killer Nightmare, classic9 Hell 1.

| Item | Cells reaching 1.15 (of 9 failing) | Unmeasured failing cells | Proposed verdict |
|---|---|---|---|
| N5 (sum of the three parts) | 7: mega16 N 1.202, jigsaw9 N 1.185, greaterThan N 1.290, killer Hell 2 1.708, diagonalX E 1.191, killer Master 1.346, killer N 1.267 (sohei 1.063, classic9 Hell 1 1.104 below) | none | pilot needed |
| N5a | 0 (bounds 0.981 to 0.992) | jigsaw9 N, greaterThan N, diagonalX E, classic9 Hell 1 | not built: insufficient admission evidence |
| N7 | 5: mega16 N 4.837, sohei N 1.987, jigsaw9 N 2.601, killer N 1.434, classic9 Hell 1 2.296 | greaterThan N | pilot needed |
| S5a | 4: jigsaw9 N 5.307, greaterThan N 3.826, killer Master 31.301, killer N 2.347 | sohei N, diagonalX E, classic9 Hell 1 (results not exact) | pilot needed |
| N8 | 5: sohei N 1.440, jigsaw9 N 1.207, diagonalX E 3.545, killer Master 2.261, classic9 Hell 1 1.298 | mega16 N, killer Hell 2 | pilot needed |
| K2 (estimate) | 0 (bounds 0.981 to 0.983) | none | not built: cannot reach the gate (estimate only) |
| N1b | 8 of 9 (all but classic9 Hell 1, 1.122); 1.231 to 1.609 | none | pilot needed |
| N4b | 0 (bounds 0.983 to 0.991) | none | not built: cannot reach the gate |

A bound nominates a pilot; it is no measured gain (s = Infinity, u = 0.02).

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty).
- [x] Tests added (part `h`, 6 cases) and green; no app change, so no quick set is owed.
- [x] Documents updated: `harness.md` is English only (no Vietnamese twin); no guide change, as the task says.
- [x] File format checks pass (`FMT` 900 files).
- [x] Evidence files written.
- [x] Every AC row has its evidence.

## Acceptance criteria

- **T14c-B01**: this report lists the eight items, each with a proposed verdict, its cells, `f`, `bound`, `reaches`,
  the anchor and the missing data (`report.md`, `report.json`).
- **T14c-T01**: `selftest.txt`: `bound` (1.923; 1.087, reaches false), `verdict classes` (pilot needed; cannot reach
  the gate and its K2 form; no cell still fails; no verdict is `admitted`), `missing p95 row`, `unmeasured timer`
  (f null, never 0), `invalid profile` (two identities, a duplicate key, a foreign key, a foreign patchSha, bad
  JSON: `PROFILE INVALID`, exit 1) and `failing cell` (equal to the budget passes, above fails). The profile is
  validated before any report is built.
- **T14c-T02**: `runs.txt` (no locked command) and `scope.txt` (`scope ok`, `GUARD-HEAD` empty).

## Open points for the SAs (the rule does not settle them)

1. **Absent timer where the anchor ran.** The rule reads an absent timer as unmeasured, but a timer is absent
   exactly when its condition never held. For N5a, `N5a.capped` is absent on four failing cells where
   `N5.construction` ran (jigsaw9 N, greaterThan N, diagonalX E, classic9 Hell 1): read as share 0, N5a would be
   `not built: cannot reach the gate`; by the rule it is `insufficient admission evidence`. N8 has the same case on
   mega16 N and killer Hell 2 (verdict unchanged, `pilot needed`). N7 on greaterThan Nightmare (no pool ran) has no
   anchor timer; its verdict is unchanged. The report shows both readings; the rule's is the proposed verdict.
2. **N5 `searchOnly`.** The task defines it as `N5.search - N5.adjacency`, but the profile's `N5.search` already
   excludes `N5.adjacency` (T14b hook, `SUBTRACTED`; `searchAdjacency` is called only inside `scanGrouped`), so the
   literal formula subtracts adjacency twice. The report uses the task's formula; the as-recorded reading (sum
   0.0851 to 0.4667 instead of 0.0791 to 0.4345 on the failing cells) gives the same verdict and the same reaching
   cells. Which formula is the item's mechanism is for the SAs.
3. **N5 as a sum or by part.** The verdict rests on the sum. By part (bounds on the failing cells): construction
   reaches on killer Hell 2 (1.600), killer Master (1.298), killer Nightmare (1.227), greaterThan N (1.129 no);
   adjacency never exceeds 1.012; searchOnly never exceeds 1.078. The plan's N5 sub-items (occurrence reuse, BFS
   scratch, key representation) are not separated by this profile.
4. **Overlap.** `N1b.cover` is nested in `N7.pool` and `N8.rate`, and every timer is nested in a finder, so the
   shares of different items overlap and the bounds are not additive; a pilot of one item changes the others'
   shares.
5. **Instrumented wall and the failing set.** Cell status uses the instrumented p95 `wallMs`. jigsaw9 Nightmare
   (10,846 against 10,000: 1.085) and diagonalX Expert (11,948: 1.195) fail narrowly; without a control run the
   hooks' overhead could change them.

## Interpretations and deviations

1. `searchOnly` follows the task literally (open point 2); the as-recorded reading is shown beside it.
2. The task's `report.md` is the tool's output; the task also asks for the final report in `report.md`, so it is
   appended below the rule line by hand (the tool's part is unchanged). Re-running the tool would overwrite it.
3. Extra items in the report beyond the task text (all context or labelled readings, none replaces a rule value):
   `p95 / budget` column, the readings of open points 1 and 2, the "Open points" list, the notes on overlap and on
   the missing control run, and the context table of `N4b.afterIncomplete` and `N4.reuse`.
4. A verdict for an item is computed on its sum or its single share only; the parts of N5 get numbers, not
   verdicts.
5. Exit codes: 1 for `PROFILE INVALID`, 2 for an argument or input failure (harness convention of 4.4).
6. `runs.txt` holds one line stating that no locked command ran.
7. `selftest.cjs` was edited with the `edit` tool and normalized with `NORM` (3 files, CRLF).

## Named items for later

- N-13 is honoured (`N4.reuse` absent, shown as context only).
- Rule items 1 to 3 above, if the SAs want them settled, belong to a pilot's pricing, not to this task.
- A pilot of N1b, N7, N8 or S5a would need an uninstrumented control (the T14b gap) before its share is trusted.

## Honest gaps

- One instrumented run per request and no uninstrumented control: the shares of the short, frequent mechanisms
  (`N1b.cover`, 3.2 million calls of about 1.1 microseconds in request 1) may be largely timer overhead, so the N1b
  and N8 shares are upper bounds.
- K2's `f` is the micro-benchmark estimate (copy time only, not trail or undo logic), no certified bound.
- The p95-rank request of each cell is a single seed: a cell's failing status is one request's, not a cohort's.
- S5a assumes the earlier attempts would run in parallel at no cost (`s = Infinity`), and counts only exact
  results; three failing cells (sohei N, diagonalX E, classic9 Hell 1) have none.
- This is a file-only screening: nothing was built and no admission is decided. **Stopped here for the SAs'
  admission rulings; T15 is not started.**
