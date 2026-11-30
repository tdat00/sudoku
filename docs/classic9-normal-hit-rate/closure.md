# S-AV14 closure: classic9 Normal hit rate

- **Date:** 2026-11-29.
- **Finding:** S-AV14, the manual heavy test `generator/tests/manual/difficulty.test.js`, describe
  `digger.generate: classic9 puzzles per level (hit rate, invariants I1-I7, time)` > `normal` >
  `hits the requested level in at least 90 % of the puzzles`: 83 of 100 exact on the seeds 7000 to 7099 at
  `78153fcb` (16 shallow, 1 below the band; every miss after its 8 attempts), kept as a recorded finding by
  `2b5bc354`.
- **Status:** closed by generator version 3 (owner decision Q-c9n-1 (a), 2026-11-29); the test is unchanged.

## Cause

The local search of an attempt skipped a swap as soon as its removal alone would cross the clue floor or a unit
minimum, before it showed the swap's group, so a puzzle dug to its floor could only gain clues and a shallow
classic9 Normal sample rarely became exact (plan D1, report §3).

## Change

- `generator/js/engine/digger.js`: a swap whose removal alone crosses a floor keeps its addition and is judged on
  the candidate it gives, against the clue floor and every unit minimum (`swapKeepsFloors`; plan §4.2, D2).
- `generator/js/engine/pipeline.js`: `GENERATOR_VERSION` 3, `SUPPORTED_GENERATOR_VERSIONS` `[3]` (plan D5).
- Commits: `3b2390f4a03efc0ac290d494fbacf0034474fb89 classic9-normal-hit-rate T02a: Swap rule staged under generator version 3, with its focused tests`; `28b4b8dd6caa96036d368624e4d2fda22cadf999 classic9-normal-hit-rate T02b: Generator version 3: activation, pins, documents and artefact refresh`.

## Evidence

| Gate | Result | Evidence |
|---|---|---|
| Focused tests fail on the base code and pass with the rule (plan T2) | `Tests:  5 total, 0 passed, 5 failed, 0 skipped`; `Tests:  5 total, 5 passed, 0 failed, 0 skipped` | `evidence/T02a/red.txt`, `green.txt` |
| Record identity with the prototype (plan D3, T1) | `IDENTITY EQUAL 100 rows (O digger), exact 100 of 100`<br>`IDENTITY EQUAL 400 rows (O digger), exact 399 of 400`<br>`IDENTITY EQUAL 100 rows (E digger), exact 100 of 100`<br>`IDENTITY EQUAL 40 rows (E pipeline), exact 39 of 40`<br>`IDENTITY EQUAL 100 rows (O digger), exact 100 of 100`<br>(three lines in `evidence/T02a/console-IDENT-T02a.txt` and two in `evidence/T02b/console-IDENT-T02b.txt`, covering four distinct populations and a repeated post-activation batch; fresh invariant checks on the batch 7000-7099 only) | `evidence/T02a/identity-*.json`, `evidence/T02b/identity-*.json` |
| Regression records (plan T6) | `regression hashes: 62 of 520 puzzles changed (merged ledgers, nothing generated)`; refreshed, byte-equal to the expected file (`equal: True`, `equal: True`) | `evidence/T02b/console-H520-T02b-*.txt`, `hashes.txt` |
| Replay wires and goldens (plan T7) | before the refresh: `G09: 11 fields differ from replay-wire.js`, `G10: 2 fields differ from replay-wire.js`, `G11: 2 fields differ from replay-wire.js`, `G12: 2 fields differ from replay-wire.js`, `G13: 2 fields differ from replay-wire.js`; `replay-goldens.js is up to date` | `evidence/T02b/console-WIRE-T02b-*.txt`, `console-GOLD-T02b-check.txt` |
| Quick sets (plan T10) | Generator 4953 tests, Player 3014; every record complete and sourceStable, with `results.failed` 0 and `results.skipped` 0 | `evidence/T02b/qs-g/`, `qs-p.json` |
| The S-AV14 assertion and the GD suite (plan B1, T8) | `C9N-T03-GD-normal: pass (8 tests)`; 22 rows | `evidence/T03/gd/`, `validation/`, `outcomes.txt` |
| Manual selections and the variants sweep (plan T9) | `not passed: 0`; no failure, so no ruling | `evidence/T03/outcomes.txt`, `report.md` |
| Targeted GP check (plan B5) | `classic9   easy        2.342 s      253     1027     1434      309   ok`<br>`            normal      2.627 s      126      759      842      246   ok`<br>`            expert      1.323 s     73.1      549      779      128   ok`<br>`3 of 3 cells meet their p95 target (100 %, acceptance: at least 90 %)`<br>`classic6    hard         350 ms     66.0      321      411      109   ok`<br>`1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)`<br>`butterfly   normal          3 s      124     1497     4629      358   ok`<br>`1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)`<br>`flower      normal          8 s      372     2652     4921      693   ok`<br>`1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)`<br>`diagonalX   normal       200 ms     14.4     61.2      142     24.7   ok`<br>`1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)`<br>(no `MISS`, so no ruling) | `evidence/T03/gp.txt` |
| Requalification of the 135 cells (plan B3, B4) | `cells 135; offered 85 -> 88; lost 0; gained 3`; `merged record: 135 cells, totals.invalid 0, problems 0`; no `LOST` line (so no owner decision was needed); `GAINED diagonalX/easy: hidden -> offered (hits 28/40 -> 36/40; p95 1645.5911 -> 728.2621 ms; stopped misses -> )`, `GAINED jigsaw9/expert: hidden -> offered (hits 47/58 -> 36/40; p95 7100.792 -> 9088.2879 ms; stopped misses -> )`, `GAINED wordoku/normal: hidden -> offered (hits 35/46 -> 40/40; p95 1006.078 -> 945.8374 ms; stopped misses -> )` | `evidence/T04/qualification.md`, `merged-check.txt`, `verdicts.txt` |

## Rulings and decisions

- T04, QUESTION 1 (`FMT` refuses the empty `identity.txt` that step 2 expected): ruling T04-R1, neither option, step 2
  amended to write an explicit never-empty record (`diff lines: 0`), by SA-Opus (pack author); pack amendment
  `d96c66fb`.

## Residual items

- N1: Killer's local search resolves the unit minimum from the spec while its dig uses none; kept (plan D6).
- N2: a full §9.1 GP campaign after version 3 (seven cells measured in T03).
- N3: residual classic9 Normal misses (7130; qualification input 13, seed 3579566116) are honest fallbacks.
- N4 and N9: the `GAINED` cells of T04 (diagonalX/easy, jigsaw9/expert, wordoku/normal), for a later owner
  publication decision.
- N5: pure removals at the floor stay skipped. N6: the shallow region of classic9 Normal. N7: the Normal
  median check is machine-dependent.
- N12: the Killer *hell 2* example of `generator/design.md` §7.3 is not pinned by a test and was not re-measured.
