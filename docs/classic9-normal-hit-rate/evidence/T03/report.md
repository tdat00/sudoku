# T03 report: heavy validation

Entry commit (`entry.txt`): `28b4b8dd6caa96036d368624e4d2fda22cadf999` (T02b, generator version 3 active;
`pipeline.js:30` is `const GENERATOR_VERSION = 3;`). Manifest approval: approved (`tdat00`, message
`1576590139071930469`).

Developer: Dev-Sonnet. Start 2026-11-29 21:39 +07:00, end 2026-11-29 21:55 +07:00.

## Result

The heavy loop completed (`HEAVY LOOP COMPLETE`): 56 invocations, every `runner=0` and `gate=0`; 317 tests in
the three test families, all passed; no failure of any class (`not passed: 0`); the S-AV14 assertion
(`normal > hits the requested level in at least 90 % of the puzzles`, test unchanged) passed in
`gd/GD-normal.json` (status `pass`, ordinal 82; the record keeps the status, not the hit count). The 7 GP cells
are all `ok` (no `MISS`). Nothing was re-run, shortened or relabelled.

## Per-family totals (`runs.txt`, `console-<family>.txt`)

| Family | Invocations | Tests | Runner exits | Child exits | Seconds used | Bound (`M`) |
|---|---|---|---|---|---|---|
| `GD-T03` | 22 | 146 | 0 x 22 | 0 x 22 | 327.64 | 1,351 |
| `MANUAL-T03` | 29 | 104 | 0 x 29 | 0 x 29 | 213.79 | 1,318 |
| `VARIANTS-T03` | 5 | 67 | 0 x 5 | 0 x 5 | 193.13 | 1,232 |
| `GP-T03` | 5 | 7 cells | 0 | 0 x 5 | 94.09 | 267 |

Tests: 146 + 104 + 67 = 317 selected tests.

## `loop.txt` (56 lines)

```
GD-T03 1 C9N-T03-GD-normal runner=0 gate=0 HEAVY C9N-T03-GD-normal: pass (8 tests)
GD-T03 2 C9N-T03-GD-veryEasy runner=0 gate=0 HEAVY C9N-T03-GD-veryEasy: pass (8 tests)
GD-T03 3 C9N-T03-GD-easy runner=0 gate=0 HEAVY C9N-T03-GD-easy: pass (8 tests)
GD-T03 4 C9N-T03-GD-hard runner=0 gate=0 HEAVY C9N-T03-GD-hard: pass (8 tests)
GD-T03 5 C9N-T03-GD-expert runner=0 gate=0 HEAVY C9N-T03-GD-expert: pass (8 tests)
GD-T03 6 C9N-T03-GD-master runner=0 gate=0 HEAVY C9N-T03-GD-master: pass (8 tests)
GD-T03 7 C9N-T03-GD-nightmare runner=0 gate=0 HEAVY C9N-T03-GD-nightmare: pass (8 tests)
GD-T03 8 C9N-T03-GD-confusion runner=0 gate=0 HEAVY C9N-T03-GD-confusion: pass (1 tests)
GD-T03 9 C9N-T03-GD-rest-01 runner=0 gate=0 HEAVY C9N-T03-GD-rest-01: pass (4 tests)
GD-T03 10 C9N-T03-GD-rest-02 runner=0 gate=0 HEAVY C9N-T03-GD-rest-02: pass (8 tests)
GD-T03 11 C9N-T03-GD-rest-03 runner=0 gate=0 HEAVY C9N-T03-GD-rest-03: pass (4 tests)
GD-T03 12 C9N-T03-GD-rest-04 runner=0 gate=0 HEAVY C9N-T03-GD-rest-04: pass (6 tests)
GD-T03 13 C9N-T03-GD-rest-05 runner=0 gate=0 HEAVY C9N-T03-GD-rest-05: pass (9 tests)
GD-T03 14 C9N-T03-GD-rest-06 runner=0 gate=0 HEAVY C9N-T03-GD-rest-06: pass (15 tests)
GD-T03 15 C9N-T03-GD-rest-07 runner=0 gate=0 HEAVY C9N-T03-GD-rest-07: pass (4 tests)
GD-T03 16 C9N-T03-GD-rest-08 runner=0 gate=0 HEAVY C9N-T03-GD-rest-08: pass (7 tests)
GD-T03 17 C9N-T03-GD-rest-09 runner=0 gate=0 HEAVY C9N-T03-GD-rest-09: pass (2 tests)
GD-T03 18 C9N-T03-GD-rest-10 runner=0 gate=0 HEAVY C9N-T03-GD-rest-10: pass (7 tests)
GD-T03 19 C9N-T03-GD-rest-11 runner=0 gate=0 HEAVY C9N-T03-GD-rest-11: pass (10 tests)
GD-T03 20 C9N-T03-GD-rest-12 runner=0 gate=0 HEAVY C9N-T03-GD-rest-12: pass (5 tests)
GD-T03 21 C9N-T03-GD-rest-13 runner=0 gate=0 HEAVY C9N-T03-GD-rest-13: pass (5 tests)
GD-T03 22 C9N-T03-GD-rest-14 runner=0 gate=0 HEAVY C9N-T03-GD-rest-14: pass (3 tests)
MANUAL-T03 1 C9N-T03-killer-veryEasy runner=0 gate=0 HEAVY C9N-T03-killer-veryEasy: pass (1 tests)
MANUAL-T03 2 C9N-T03-killer-easy runner=0 gate=0 HEAVY C9N-T03-killer-easy: pass (1 tests)
MANUAL-T03 3 C9N-T03-killer-normal runner=0 gate=0 HEAVY C9N-T03-killer-normal: pass (1 tests)
MANUAL-T03 4 C9N-T03-killer-cv6 runner=0 gate=0 HEAVY C9N-T03-killer-cv6: pass (1 tests)
MANUAL-T03 5 C9N-T03-jigsaw-veryEasy runner=0 gate=0 HEAVY C9N-T03-jigsaw-veryEasy: pass (4 tests)
MANUAL-T03 6 C9N-T03-jigsaw-easy runner=0 gate=0 HEAVY C9N-T03-jigsaw-easy: pass (4 tests)
MANUAL-T03 7 C9N-T03-jigsaw-normal runner=0 gate=0 HEAVY C9N-T03-jigsaw-normal: pass (4 tests)
MANUAL-T03 8 C9N-T03-jigsaw-hard runner=0 gate=0 HEAVY C9N-T03-jigsaw-hard: pass (4 tests)
MANUAL-T03 9 C9N-T03-jigsaw-master runner=0 gate=0 HEAVY C9N-T03-jigsaw-master: pass (4 tests)
MANUAL-T03 10 C9N-T03-jigsaw-nightmare runner=0 gate=0 HEAVY C9N-T03-jigsaw-nightmare: pass (4 tests)
MANUAL-T03 11 C9N-T03-jigsaw-hell2 runner=0 gate=0 HEAVY C9N-T03-jigsaw-hell2: pass (4 tests)
MANUAL-T03 12 C9N-T03-wordoku-veryEasy runner=0 gate=0 HEAVY C9N-T03-wordoku-veryEasy: pass (6 tests)
MANUAL-T03 13 C9N-T03-wordoku-easy runner=0 gate=0 HEAVY C9N-T03-wordoku-easy: pass (6 tests)
MANUAL-T03 14 C9N-T03-wordoku-hard runner=0 gate=0 HEAVY C9N-T03-wordoku-hard: pass (6 tests)
MANUAL-T03 15 C9N-T03-wordoku-expert runner=0 gate=0 HEAVY C9N-T03-wordoku-expert: pass (6 tests)
MANUAL-T03 16 C9N-T03-wordoku-master runner=0 gate=0 HEAVY C9N-T03-wordoku-master: pass (6 tests)
MANUAL-T03 17 C9N-T03-wordoku-nightmare runner=0 gate=0 HEAVY C9N-T03-wordoku-nightmare: pass (6 tests)
MANUAL-T03 18 C9N-T03-extra-regions-diagonalX-veryEasy runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-veryEasy: pass (3 tests)
MANUAL-T03 19 C9N-T03-extra-regions-diagonalX-normal runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-normal: pass (3 tests)
MANUAL-T03 20 C9N-T03-extra-regions-diagonalX-hard runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-hard: pass (3 tests)
MANUAL-T03 21 C9N-T03-extra-regions-diagonalX-master runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-master: pass (3 tests)
MANUAL-T03 22 C9N-T03-extra-regions-diagonalX-nightmare runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-nightmare: pass (3 tests)
MANUAL-T03 23 C9N-T03-extra-regions-diagonalX-hell2 runner=0 gate=0 HEAVY C9N-T03-extra-regions-diagonalX-hell2: pass (3 tests)
MANUAL-T03 24 C9N-T03-extra-regions-hyper-veryEasy runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-veryEasy: pass (3 tests)
MANUAL-T03 25 C9N-T03-extra-regions-hyper-normal runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-normal: pass (3 tests)
MANUAL-T03 26 C9N-T03-extra-regions-hyper-hard runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-hard: pass (3 tests)
MANUAL-T03 27 C9N-T03-extra-regions-hyper-master runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-master: pass (3 tests)
MANUAL-T03 28 C9N-T03-extra-regions-hyper-nightmare runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-nightmare: pass (3 tests)
MANUAL-T03 29 C9N-T03-extra-regions-hyper-hell2 runner=0 gate=0 HEAVY C9N-T03-extra-regions-hyper-hell2: pass (3 tests)
VARIANTS-T03 1 C9N-T03-variants-classic6 runner=0 gate=0 HEAVY C9N-T03-variants-classic6: pass (10 tests)
VARIANTS-T03 2 C9N-T03-variants-samurai runner=0 gate=0 HEAVY C9N-T03-variants-samurai: pass (14 tests)
VARIANTS-T03 3 C9N-T03-variants-sohei runner=0 gate=0 HEAVY C9N-T03-variants-sohei: pass (15 tests)
VARIANTS-T03 4 C9N-T03-variants-butterfly runner=0 gate=0 HEAVY C9N-T03-variants-butterfly: pass (15 tests)
VARIANTS-T03 5 C9N-T03-variants-flower runner=0 gate=0 HEAVY C9N-T03-variants-flower: pass (13 tests)
```

## `outcomes.txt`

Every line of `outcomes.txt` is `<label>: pass (<n> tests)` for the 56 labels of `loop.txt`, in the same order, and
its last line is:

```
not passed: 0
```

## `gp.txt`

```
classic9    easy        2.342 s      253     1027     1434      309   ok
            normal      2.627 s      126      759      842      246   ok
            expert      1.323 s     73.1      549      779      128   ok
3 of 3 cells meet their p95 target (100 %, acceptance: at least 90 %)
classic6    hard         350 ms     66.0      321      411      109   ok
1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)
butterfly   normal          3 s      124     1497     4629      358   ok
1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)
flower      normal          8 s      372     2652     4921      693   ok
1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)
diagonalX   normal       200 ms     14.4     61.2      142     24.7   ok
1 of 1 cells meet their p95 target (100 %, acceptance: at least 90 %)
```

Seven cell lines, all `ok`; no `MISS`.

## Seconds per family (`runs.txt`)

`GD-T03` 327.64 s, `MANUAL-T03` 213.79 s, `VARIANTS-T03` 193.13 s, `GP-T03` 94.09 s: 828.65 s in all, within
the four bounds (1,351 + 1,318 + 1,232 + 267 s). Every invocation is in `runs.txt` and in
`docs/classic9-normal-hit-rate/evidence/allowance.json`.

## Rulings received

None needed: no failure, no `STOP`, no question.
