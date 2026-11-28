# Requalification of the final source (improve-generating-v5, task T22b)

One complete run of the unchanged protocol of `generator/tests/qualify.js` (135 cells, `--jobs=4`, the 120 s guard,
complete cohorts, seed base 20260601), one invocation per cell, merged once with the existing merger. It is a
measurement. It publishes nothing: no offer, no document and no `PERF_TARGETS` entry changes here. The owner decides
the offers on this record, and T23 applies them (plan 4.9, B-5).

Record: `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json` (the table:
`qualification.md` in the same folder; the commands and times: `runs.txt` and `report.md`). Baseline for "before":
the MS18c record, `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`.

## Identity

| Field | Value |
|---|---|
| `engine.sources` | `4400c6feff29f8f7` (the 46 engine files of the qualifier; the same in all 135 shards; equal to the approved manifest) |
| Shard commits | 108 shards at `709fe3f9`, 27 at `c60f806e`; the commits made after the manifest's `sourceBaseCommit` changed the manifest and documents, not the engine (the hash is equal) |
| `qualifierHash` | `c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77` (the MS18c qualifier: `qualify.js` and its helper unchanged) |
| `attemptPolicy` | `SG.digger.defaultMaxAttempts`, no explicit `maxAttempts`; `digger.js`, `pipeline.js` and `registry.js` as in the approved manifest |
| `ratingVersion` | 3 |
| Machine | AMD EPYC 7763, 16 logical processors, 64 GB, Windows 10.0.26300, Node v26.13.0, `jobs` 4 |
| Run | 135 invocations from 2026-11-28 10:48 to 12:08 UTC (sum of the shards 4,754 s; wall span 4,781 s) |

## Totals

| | MS18c | Now |
|---|---:|---:|
| Requests | 4,313 | 4,425 |
| Offered cells | 79 | 85 |
| Hidden cells | 56 | 50 (49 stopped early) |
| Request errors | 27 | 9 |

No cell went from offered to hidden; six went from hidden to offered. Hell 1 stays hidden in all 15 variants (0 hits
in every cell); its status is unchanged.

## The nine cells of plan 3.1

Budget in seconds. "Before" is the MS18c record; "now" is this record. The projection of plan 3.4 is not a promise
and is shown only to compare.

| Cell | Before: hits / n, p95 s | Now: hits / n, p95 s | Budget s | Now against budget | Verdict before, now |
|---|---|---|---:|---|---|
| mega16 Nightmare | 25 / 25, 60.8 | 40 / 40, 16.5 | 30 | inside (hits 100 %) | hidden, **offered** |
| sohei Nightmare | 29 / 30, 78.8 | 39 / 40, 29.5 | 30 | inside by 0.5 s (hits 98 %) | hidden, **offered** |
| jigsaw9 Nightmare | 27 / 27, 18.1 | 40 / 40, 7.41 | 10 | inside (hits 100 %) | hidden, **offered** |
| Greater-Than Nightmare | 13 / 13, 46.1 | 13 / 13, 39.2 | 10 | over (about 4 times; stopped early on time, 13 requests) | hidden, hidden |
| Killer Hell 2 | 40 / 40, 21.2 | 40 / 40, 17.4 | 10 | over | hidden, hidden |
| samurai Hell 2 | 40 / 40, 43.6 | 40 / 40, 22.0 | 30 | inside (hits 100 %) | hidden, **offered** |
| Greater-Than Normal | 40 / 40, 10.2 | 40 / 40, 3.34 | 10 | inside (hits 100 %) | hidden, **offered** |
| Greater-Than Expert | 38 / 40, 14.3 | 38 / 40, 5.91 | 10 | inside (hits 95 %) | hidden, **offered** |
| diagonalX Expert | 37 / 40, 11.8 | 37 / 40, 11.5 | 10 | over by 1.5 s (hits 93 %) | hidden, hidden |

Six of the nine pass their budgets in this run; three do not (Greater-Than Nightmare, Killer Hell 2, diagonalX Expert).
Against the projection of plan 3.4: mega16 Nightmare, jigsaw9 Nightmare, samurai Hell 2, Greater-Than Normal and
Greater-Than Expert (projected inside) and sohei Nightmare (projected at the edge) are inside here; diagonalX Expert
(projected 8.6 s, measured 11.5 s) is not; Killer Hell 2 and Greater-Than Nightmare were projected over and are over.

## Cells that changed verdict

| Cell | Before | Now |
|---|---|---|
| mega16 Nightmare | hidden (time) | offered |
| sohei Nightmare | hidden (time) | offered |
| jigsaw9 Nightmare | hidden (time) | offered |
| samurai Hell 2 | hidden (time) | offered |
| Greater-Than Normal | hidden | offered |
| Greater-Than Expert | hidden (time) | offered |

The other 129 cells keep their verdict. Two of the six new offers are thin: sohei Nightmare (p95 29.5 s of 30 s) and
Greater-Than Expert (38 of 40, 95 %).

## Verdicts of all 135 cells

`O` offered, `h` hidden; `O*` changed from hidden to offered in this run. Columns: Very easy, Easy, Normal, Hard,
Expert, Master, Nightmare, Hell 1, Hell 2.

| Variant | VE | E | N | H | X | M | NM | H1 | H2 |
|---|---|---|---|---|---|---|---|---|---|
| classic4 | O | h | h | h | h | h | h | h | h |
| classic6 | O | h | h | O | h | h | h | h | h |
| classic9 | O | O | O | O | O | O | O | h | h |
| mega12 | O | O | O | O | O | O | O | h | O |
| mega16 | O | O | O | O | h | O | O* | h | O |
| diagonalX | O | h | O | O | h | O | O | h | O |
| hyper | O | h | O | O | h | O | O | h | O |
| jigsaw9 | O | O | O | O | h | O | O* | h | O |
| killer | O | O | O | h | h | h | h | h | h |
| greaterThan | O | O | O* | O | O* | O | h | h | O |
| samurai | O | h | O | O | O | O | h | h | O* |
| sohei | O | h | O | O | O | O | O* | h | O |
| butterfly | O | h | O | O | O | O | O | h | O |
| flower | O | h | O | O | h | O | h | h | O |
| wordoku | O | O | h | O | O | O | O | h | h |

Offered by level, before and now: Very easy 15 and 15, Easy 7 and 7, Normal 11 and 12, Hard 13 and 13, Expert 6 and 7,
Master 12 and 12, Nightmare 6 and 9, Hell 1 0 and 0, Hell 2 9 and 10.

The per-cell hits, p50, p95, maximum and budget of every cell are in `qualification.md` (the record's table).

## Not claimed here

- This is not a publication: `difficultySupport`, `generator/design.md` 9.1, the guides and `PERF_TARGETS` are
  unchanged. T23 changes them only for cells the owner accepts.
- A p95 near its budget (sohei Nightmare 29.5 s of 30 s) is a measurement of 40 requests on one machine and one run.
- Hell 1 and the Hell 1 route (a request to the rating feature, Q-IG5-11 (c)) are untouched.
