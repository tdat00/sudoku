# Campaign pricing (pack author, SA-Opus)

Produced by `docs/improve-generating/evidence/sa-opus/pack-tools/price-campaign.cjs --preview`. The families are those of `tools/build-campaign.cjs` at `e038030d45a9457e99de823f722feb015dd50666` with the T03b fix (kernel and admission blocks at the p95 `ms` of the cell plus 10 s per slot, profile blocks of at most 150,000 ms). `--write` prices the rebuilt `campaign.json` from `campaign-pricing.json` after checking every family's shape.

Rule of admission (check-list 4.5, plan 8.3): before each locked invocation the family's remaining allowance (aggregate minus the seconds used so far) must be at least the per-invocation bound; otherwise the task stops for a `QUESTION:`. An aggregate is therefore priced as a margin over the projected total plus one per-invocation bound, and never above the invocation count times that bound. A command that runs longer than its bound but ends before the 540 s kill keeps its result; its whole time counts as used, and no allowance is ever raised.

Inputs: E0 shards 725.968 s in all, 166.761 s the largest (T02b F2); H520 388 s per complete recording, 121 s the largest key (the largest of the MS16, MS17b, MS18c closure and MS18d ledgers per key, plus 2 s per process); plain slots four executions at the mean MS18c `ms` of the cell plus 10 s (T02c smoke: 20.246 s for two classic9/nightmare slots); profile 1.5 times the MS18c `ms` (full E0 instrumentation measured 1.43 times the expected `ms` on the corpus) plus 5 s per block; window 110 s per arm (the largest corpus request, 103.0 s in E0); census 285 s (21,978 fork pairs at 10 ms and 13 processes; T02c: 4.5 ms per jigsaw9 fork, 8.1 ms per samurai fork); replays 103.6 s for the 19 (MS08a), each capped by its 120,000 ms budget; the quick sets 555.5 s and 118.3 s measured (generator-quick.json).

| Group | Kind | Families | Invocations | Bound per invocation s | Aggregate s (sum) | Projected s (sum) | Basis |
|---|---|---|---|---|---|---|---|
| `PIN-<t>` | L | 2 | 2 | 60 | 120 |  | one short process (BND 6.581 s measured) |
| `QUICK-G-<t>` | Q | 25 | 200 | 350 | 22750 |  | fixed by T03b step 2 (generator-quick.json projections) |
| `QUICK-P-<t>` | Q | 25 | 25 | 190 | 4750 |  | fixed by T03b step 2 (generator-quick.json projections) |
| `E0-<t>` | L | 17 | 102 | 260, 300 | 22140 | 12341 | E0: 1.4 x the F2 total (725.968 s) |
| `E0-<t>-cmp` | F | 17 | 17 | 60 | 1020 |  | file-only, task limit 1 min |
| `WINDOW-<t>` | L | 19 | 38 | 240 | 9120 | 4180 | one corpus request each (103.0 s the largest) |
| `BND-<t>` | L | 4 | 4 | 60 | 240 |  | one short process (BND 6.581 s measured) |
| `H520-<t>` | L | 21 | 546 | 200, 240 | 16110 | 8143 | H520: 1.4 x the MS16 to MS18d ledgers |
| `H520-<t>-merge` | F | 21 | 21 | 120 | 2520 |  | file-only merge check of 26 ledgers |
| `KGATE-<K>` | L | 5 | 70 | 540 | 13800 | 8177 | plain blocks: the larger of 1.3 x the mean-ms projection and its p99 |
| `KGATE-<K>-ext` | L | 5 | 47 | 540 | 10630 | 5552 | plain blocks: the larger of 1.3 x the mean-ms projection and its p99 |
| `KGATE-<K>-stats` | F | 5 | 10 | 60 | 600 |  | file-only, stats.cjs 0.09 s measured |
| `VERIFY:E0-<t>-cmp` | F | 17 | 17 | 60 | 1020 |  | copy of E0-T04-cmp (retained invocations) |
| `VERIFY:H520-<t>-merge` | F | 21 | 21 | 120 | 2520 |  | copy of H520-T04-merge (retained invocations) |
| `VERIFY:KGATE-<K>-stats` | F | 5 | 10 | 60 | 600 |  | copy of KGATE-N1-stats (retained invocations) |
| `VERIFY-G/P` | Q | 50 | 225 | 350, 190 | 27500 |  | fixed by T03b step 2 (generator-quick.json projections) |
| `BYTES-<t>` | L | 1 | 1 | 60 | 60 |  | one short process (BND 6.581 s measured) |
| `SELFTEST-<t>` | F | 8 | 8 | 120 | 960 |  | file-only, task limit 2 min |
| `ADMIT-<t>` | L | 1 | 2 | 540 | 950 | 176 | plain blocks: the larger of 1.3 x the mean-ms projection and its p99 |
| `ADMIT-<t>-stat` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `VERIFY:SELFTEST-<t>` | F | 8 | 8 | 120 | 960 |  | copy of SELFTEST-T13a (retained invocations) |
| `VERIFY:ADMIT-<t>-stat` | F | 1 | 1 | 60 | 60 |  | copy of ADMIT-T13a-stat (retained invocations) |
| `ADOPTED-<t>` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `VERIFY:ADOPTED-<t>` | F | 1 | 1 | 60 | 60 |  | copy of ADOPTED-T13b (retained invocations) |
| `PROFILE-LIST-<t>` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `PROFILE-<t>` | L | 1 | 5 | 540 | 1570 | 789 | profile: 1.5 x the MS18c ms, then 1.3 x |
| `REPORT-<t>` | F | 1 | 1 | 120 | 120 |  | file-only, task limit 2 min |
| `E1-<t>` | L | 2 | 12 | 540, 300 | 3180 | 1452 | E1 with soundness: task limit 6 x 540 s |
| `E1-<t>-cmp` | F | 2 | 2 | 60 | 120 |  | file-only, task limit 1 min |
| `E1-<t>-soundness` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `VERIFY:E1-<t>-cmp` | F | 2 | 2 | 60 | 120 |  | copy of E1-T16-cmp (retained invocations) |
| `VERIFY:E1-<t>-soundness` | F | 1 | 1 | 60 | 60 |  | copy of E1-T16-soundness (retained invocations) |
| `CENSUS-<t>` | L | 1 | 13 | 120 | 580 | 285 | census estimate from T02c (11.13 s jigsaw9) |
| `SAV11-<t>` | L | 2 | 2 | 540 | 1080 | 20 | one request; a failure may run to the ceiling |
| `REBASE-<t>` | F | 1 | 2 | 90 | 180 |  | file-only, task limit 3 min for both |
| `ARTIFACT-CHECK-<t>` | L | 1 | 19 | 150 | 560 | 104 | 19 replays, 103.6 s measured (MS08a); two at the 120 s budget admitted |
| `VERIFY:REBASE-<t>` | F | 1 | 1 | 90 | 90 |  | copy of REBASE-T18a (retained invocations) |
| `REFRESH-<t>` | L | 1 | 19 | 150 | 560 | 104 | 19 replays, 103.6 s measured (MS08a); two at the 120 s budget admitted |
| `REFRESH-<t>-merge` | F | 1 | 4 | 120 | 480 |  | file-only merges, hash update and check |
| `DIAG-<t>` | L | 1 | 5 | 540 | 2700 | 2500 | three 120 s requests and 140 s of analysis per block |
| `DIAG-<t>-summary` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `BUILD-<t>` | F | 1 | 2 | 60 | 120 |  | file-only, task limit 1 min |
| `VERIFY:BUILD-<t>` | F | 1 | 1 | 60 | 60 |  | copy of BUILD-T22a (retained invocations) |
| `IDENTITY-<t>` | F | 1 | 1 | 60 | 60 |  | file-only, task limit 1 min |
| `VERIFY:IDENTITY-<t>` | F | 1 | 1 | 60 | 60 |  | copy of IDENTITY-T23 (retained invocations) |

| Kind | Aggregate s | of which conditional s |
|---|---|---|
| L | 83400 | 24890 |
| F | 12090 | 2400 |
| Q | 55000 | 2200 |

Families 306, invocations 1474, locked 887; `totalBoundSeconds` 150490.

Kernel and admission families (mean-ms projection with 10 s per slot, bootstrap p99 of the total):

| Family | Invocations | Projected s | p99 s | Aggregate s |
|---|---|---|---|---|
| `KGATE-N1` | 26 | 2742 | 3733 | 4280 |
| `KGATE-N1-ext` | 23 | 2408 | 3415 | 3960 |
| `KGATE-N2` | 4 | 601 | 804 | 1350 |
| `KGATE-N2-ext` | 2 | 396 | 576 | 1080 |
| `KGATE-N6` | 8 | 1022 | 1352 | 1900 |
| `KGATE-N6-ext` | 4 | 524 | 720 | 1260 |
| `KGATE-N3` | 20 | 2453 | 3234 | 3780 |
| `KGATE-N3-ext` | 15 | 1873 | 2614 | 3160 |
| `ADMIT-T13a` | 2 | 176 | 400 | 950 |
| `KGATE-N4` | 12 | 1359 | 1949 | 2490 |
| `KGATE-N4-ext` | 3 | 351 | 626 | 1170 |

Kill risk of the plain blocks (bootstrap of the MS18c times of the cell, 20,000 draws per block, four executions per slot plus 10 s per slot; the largest risk of the family):

| Family | Blocks at p50 (draft) | Worst block, risk | Blocks at p95 (fix) | Worst block, risk |
|---|---|---|---|---|
| `KGATE-N1` | 8 | sohei/nightmare:1-6, 61.88% | 26 | sohei/nightmare:1-1, 0.00% |
| `KGATE-N1-ext` | 5 | sohei/nightmare:11-16, 61.88% | 23 | sohei/nightmare:11-11, 0.00% |
| `KGATE-N2` | 3 | jigsaw9/nightmare:1-10, 3.03% | 4 | jigsaw9/nightmare:1-5, 0.00% |
| `KGATE-N2-ext` | 1 | jigsaw9/nightmare:11-20, 3.03% | 2 | jigsaw9/nightmare:11-15, 0.00% |
| `KGATE-N6` | 4 | greaterThan/nightmare:1-5, 18.20% | 8 | greaterThan/normal:1-8, 0.00% |
| `KGATE-N6-ext` | 2 | greaterThan/expert:11-20, 0.06% | 4 | greaterThan/normal:11-18, 0.00% |
| `KGATE-N3` | 8 | greaterThan/nightmare:1-8, 84.80% | 20 | greaterThan/nightmare:1-2, 0.00% |
| `KGATE-N3-ext` | 4 | greaterThan/nightmare:11-18, 84.80% | 15 | greaterThan/nightmare:11-12, 0.00% |
| `ADMIT-T13a` | 1 | killer/hell2:1-5, 0.01% | 2 | killer/hell2:1-4, 0.00% |
| `KGATE-N4` | 4 | mega16/nightmare:1-5, 40.00% | 12 | killer/hell2:1-4, 0.00% |
| `KGATE-N4-ext` | 1 | killer/hell2:11-20, 4.50% | 3 | killer/hell2:11-14, 0.00% |
