# T04 report: requalification of the 135 cells

Developer: Dev-Sonnet. Start 2026-11-29 21:57 +07:00; end 2026-11-29 23:22 +07:00 (the loop ran about 80 minutes).

## Entry and identity

- Entry commit (`entry.txt`): `33dd934b10e8afcfb90c0197757ef922420a50a4` (T03).
- Source identity (`identity.txt`): `diff lines: 0`, so the qualified source is the one T03 validated (see the
  ruling below for how the file is written).

## Loop

- `QUALIFICATION LOOP COMPLETE`: 135 lines in `loop.txt`, every one `runner=0 gate=0`; 135 shards in `cells/`, 135
  gate records in `validation/`.

## Merge

`qualify: merged 135 cells from 135 shards, 4462 requests, 88 offered, 47 hidden (46 stopped early), jobs 4, Node
v26.13.0, engine 33dd934b sources 6ecac0da89dfd593, rating version 3, shards 4741 s, wall span 4885 s`; exit 0, no
`CORRECTNESS` line. Totals: cells 135, requests 4462, hits 3935, errors 9, approximate 518, invalid 0, offered 88,
hidden 47, stopped early 46.

## Merged-record gate (`merged-check.txt`)

`merged record: 135 cells, totals.invalid 0, problems 0`; error codes: `error budget.exceeded x 9` (all nine in
mega16/hell1, a hidden cell stopped on time).

## Verdicts against T22b (`verdicts.txt`)

`cells 135; offered 85 -> 88; lost 0; gained 3`; 132 `same` lines.

- LOST: none.
- GAINED (hidden in T22b, offered now; candidates for a later owner publication decision, named items N4 and N9;
  nothing is published here):
  - `GAINED diagonalX/easy: hidden -> offered (hits 28/40 -> 36/40; p95 1645.5911 -> 728.2621 ms; stopped misses -> )`
  - `GAINED jigsaw9/expert: hidden -> offered (hits 47/58 -> 36/40; p95 7100.792 -> 9088.2879 ms; stopped misses -> )`
  - `GAINED wordoku/normal: hidden -> offered (hits 35/46 -> 40/40; p95 1006.078 -> 945.8374 ms; stopped misses -> )`
- classic9 Normal: `same classic9/normal: offered -> offered (hits 36/40 -> 39/40; p95 974.0766 -> 1057.5788 ms; stopped  -> )`.

## Questions and rulings

- QUESTION 1: `FMT` refused the empty `identity.txt` (`empty file`), while step 2 expected it empty. Default
  proposed: keep it empty and accept the `FMT` finding.
- RULING T04-R1 (SA-Opus, pack author; amendment committed at `d96c66fb`): neither option. Step 2 was amended to
  write an explicit record that is never empty; the amended block was re-run once and wrote exactly the two lines
  `source identity: git --no-pager diff --stat 28b4b8dd… 33dd934b… -- core generator/js generator/tests/qualify.js
  generator/tests/fixtures/qualification-records.js` and `diff lines: 0`. Nothing else was re-run.

## Deviations

- Step 2 first wrote an empty `identity.txt` (0 bytes: no difference); ruling T04-R1 replaced it with the explicit
  record (`diff lines: 0`).

## Gates after the ruling

`NORM` of `identity.txt` and `report.md`: `normalized 2 files`. `FMT`: `format ok: 282 files`. `SCOPE`:
`scope ok: 282 paths`. `GUARD-HEAD` of Frozen: both outputs empty.

## Seconds used

The 135 cells used 4,755.4 s and the merge 0.3 s: 4,755.7 s in all (`runs.txt`), inside the pool bound of 9,819 s
(`allowance.json`).
