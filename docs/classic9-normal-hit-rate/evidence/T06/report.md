# T06 report: publish two gained levels

Developer: Dev-Sonnet. Start 2026-11-30T10:37:58+07:00. SP-2 stop 10:42:51. Resume 13:13:24 after ruling T06-SP2-R.
End 2026-11-30T13:26+07:00.

Entry commit (`entry.txt`): `ae34db835b8262cbea2a08731e7011dcc56767a3`. The resume started at `c7156d9f`.

## Steps 1 to 12 (before ruling T06-SP2, on the bytes of the 55 edits)

- `support-before.txt`: `exit=1`, `SUPPORT DIFFERS 3 of 15 variants: diagonalX +easy; jigsaw9 +expert; wordoku +normal`.
- Edits A1 to P5 applied, each found exactly once. Table of step 7: `table rows replaced: 135; lines: 352`.
- `hashes.txt`: 14 of 14 `EQUAL` (`files equal to the expected bytes: 14 of 14`).
- `support-after.txt`: `SUPPORT EQUAL 15 variants, 88 cells (docs/classic9-normal-hit-rate/evidence/T04/qualification.json)`.
- `focused.txt`: `Tests:  269 total, 269 passed, 0 failed, 0 skipped` (23 s).
- `lists.txt` (3, 4, 6, 1, 1, 1, 1):

```text
C9N-T06-extra-regions-diagonalX-easy 3
C9N-T06-jigsaw-expert 4
C9N-T06-wordoku-normal 6
C9N-T06-variants-diagonalX-easy 1
C9N-T06-variants-jigsaw9-expert 1
C9N-T06-variants-wordoku-normal 1
C9N-T06-wordoku-refusal 1
```

- `loop.txt`: `MANUAL LOOP COMPLETE`, seven lines, each `runner=0`:

```text
MANUAL-T06 1 C9N-T06-extra-regions-diagonalX-easy runner=0 gate=10 HEAVY C9N-T06-extra-regions-diagonalX-easy: numerical failures only (timing 1)
MANUAL-T06 2 C9N-T06-jigsaw-expert runner=0 gate=1 HEAVY C9N-T06-jigsaw-expert: BLOCKING (contract 1, timing 1)
MANUAL-T06 3 C9N-T06-wordoku-normal runner=0 gate=10 HEAVY C9N-T06-wordoku-normal: numerical failures only (timing 1)
MANUAL-T06 4 C9N-T06-variants-diagonalX-easy runner=0 gate=0 HEAVY C9N-T06-variants-diagonalX-easy: pass (1 tests)
MANUAL-T06 5 C9N-T06-variants-jigsaw9-expert runner=0 gate=0 HEAVY C9N-T06-variants-jigsaw9-expert: pass (1 tests)
MANUAL-T06 6 C9N-T06-variants-wordoku-normal runner=0 gate=0 HEAVY C9N-T06-variants-wordoku-normal: pass (1 tests)
MANUAL-T06 7 C9N-T06-wordoku-refusal runner=0 gate=0 HEAVY C9N-T06-wordoku-refusal: pass (1 tests)
```

- `runs.txt` (the family used 95.7 s of the 365 s of `MA`):

```text
C9N-T06-extra-regions-diagonalX-easy exit=1 seconds=5.005
C9N-T06-jigsaw-expert exit=1 seconds=73.908
C9N-T06-wordoku-normal exit=1 seconds=5.549
C9N-T06-variants-diagonalX-easy exit=0 seconds=1.187
C9N-T06-variants-jigsaw9-expert exit=0 seconds=8.289
C9N-T06-variants-wordoku-normal exit=0 seconds=1.419
C9N-T06-wordoku-refusal exit=0 seconds=0.385
```

- `outcomes.txt`, raw (`not passed: 4`; kept as the gate wrote it):

```text
C9N-T06-extra-regions-diagonalX-easy: numerical (3 tests)
  timing extra-regions > extraRegions: puzzles at every level (CV3, CV4, CV6) > diagonalX easy: 20 puzzles > CV6: p95 of the generation time is within the design.md 9.1 budget of 200 ms :: expected 559.0473000000002 to be < 400
C9N-T06-jigsaw-expert: blocking (4 tests)
  contract BLOCKING jigsaw > jigsaw9: puzzles at every level (CV3, CV4: invariants I1-I7) > expert: 20 puzzles > I5: every puzzle has a complete proof, and one that reached the level has its score in the band; I6: at least minClues givens :: expected 0.8 to be >= 0.9
  timing jigsaw > jigsaw9: puzzles at every level (CV3, CV4: invariants I1-I7) > expert: 20 puzzles > CV6: p95 of the generation time is within the design.md 9.1 budget of 900 ms :: expected 10636.0743 to be < 1800
C9N-T06-wordoku-normal: numerical (6 tests)
  timing wordoku > wordoku: puzzles at every level (CV3, CV4: invariants I1-I7) > normal: 20 puzzles > CV6: p95 of the generation time is within the design.md 9.1 budget of 250 ms :: expected 600.8294999999998 to be < 500
C9N-T06-variants-diagonalX-easy: pass (1 tests)
C9N-T06-variants-jigsaw9-expert: pass (1 tests)
C9N-T06-variants-wordoku-normal: pass (1 tests)
C9N-T06-wordoku-refusal: pass (1 tests)
not passed: 4
```

`MANUAL-T06`: 17 tests, 13 passed, 4 failed (numerical: 1 availability, Jigsaw 9 Expert I5 16 of 20; 3 timing, CV6 of
Diagonal X Easy 559.0 ms, Jigsaw 9 Expert 10,636.1 ms and Wordoku Normal 600.8 ms); ruling T06-SP2; dispositions:
Q-c9n-pub-2 (a), Jigsaw 9 Expert withheld, its two failures lapse with the level; Q-c9n-pub-3 (a), the CV6 budgets of
Diagonal X Easy and Wordoku Normal aligned to 2185 and 2921 ms (559.0 < 4,370 ms and 600.8 < 5,842 ms), not run again.

Per test (invocations 1 to 3 list only the failures in `outcomes.txt`; the passing names are in `manual/<label>.json`):

| Invocation | Test | Status | Class and message |
|---|---|---|---|
| 1 diagonalX easy (3 tests) | I1-I3; I5/I6 | pass | |
| 1 | CV6 p95 budget of 200 ms | fail | timing, `AssertionError`: `expected 559.0473000000002 to be < 400` |
| 2 jigsaw expert (4 tests) | I1-I3; I7 | pass | |
| 2 | I5/I6 hit rate | fail | gate class `contract` (blocking by PA-13 name rule), `AssertionError`: `expected 0.8 to be >= 0.9`; ruled an availability failure (T06-SP2) |
| 2 | CV6 p95 budget of 900 ms | fail | timing, `AssertionError`: `expected 10636.0743 to be < 1800` |
| 3 wordoku normal (6 tests) | I1-I3; the word; the solve; I5/I6; the symmetry | pass | |
| 3 | CV6 p95 budget of 250 ms | fail | timing, `AssertionError`: `expected 600.8294999999998 to be < 500` |
| 4, 5, 6 variants CV3 (diagonalX easy, jigsaw9 expert, wordoku normal) | 1 test each | pass | |
| 7 wordoku refusal | `refuses every level that the final qualification does not offer: hell1 and hell2` | pass | |

## Questions and rulings

1. **My SP-2 QUESTION** (2026-11-30 10:42): the four failures above with their classes; asked (1) the classification
   of the Jigsaw Expert I5 failure, (2) the disposition of the three CV6 timing failures, (3) whether to continue
   with step 13 before the owner's disposition. My defaults were (a) blocking for Jigsaw I5, record the timings as N13
   items, and wait.
2. **Ruling T06-SP2** (SA-Opus, `ruling-T06-1.md`): failure 2 is a verified numerical availability failure, not a
   correctness failure (the harness throws at the first failed `expect`, so every per-puzzle check held for all 20
   puzzles; I1 to I3, I7 and CV3 passed); failures 1, 3 and 4 are timing; my default (a) was not adopted; all four go
   to the owner (Q-c9n-pub-2 and Q-c9n-pub-3); the evidence stays as it is; wait.
3. **The owner's answers** (Discord message 1576826681115676864, 2026-11-30 12:06 +07:00): Q-c9n-pub-2 (a), Jigsaw 9
   Expert is not published, it stays hidden like Killer Hard and Expert; Q-c9n-pub-3 (a), the CV6 budgets of Diagonal X
   Easy and Wordoku Normal take their §9.1 targets, 2185 and 2921 ms, with no re-run.
4. **Ruling T06-SP2-R** (SA-Opus, `ruling-T06-2.md`; the pack amended at `c7156d9f`): resume with R1, the amendment
   edits S1 to S39, step 8, step 9 and steps 13 to 17; never run steps 1 to 7 or 10 to 12 again.

## Resume after ruling T06-SP2

- R1 `start-2.txt`: 14 lines `EQUAL`, `records of steps 8 to 12 present: 7 of 7`,
  `start state: 14 of 14 files equal the bytes of the 55 edits`.
- Step 7a: the amendment edits S1 to S39 applied in order, each found its text exactly once. S1 and S2 returned
  `jigsaw.js` and `jigsaw.test.js` to their entry bytes (`git diff HEAD` on both is empty).
- Step 8: `normalized 14 files`; `hashes-2.txt`: 14 lines `EQUAL`, `files equal to the expected bytes: 14 of 14`.
- Step 9 `support-after-2.txt`: `exit=0`,
  `SUPPORT EQUAL 15 variants, 87 cells (docs/classic9-normal-hit-rate/evidence/T04/qualification.json; withheld: jigsaw9/expert)`.
- Step 9 `focused-2.txt`: `exit=0`, `Tests:  269 total, 269 passed, 0 failed, 0 skipped` (manual-corpus 53, help 30,
  variants-registry 12, perf-tooling 31, controls 52, store 91; 23 s).

## Quick sets (once, after the amendment)

- `QS-G` (`qs-g/`, 446 s, every shard `0 failed`): `core-shared` 2,444, `steps` 59, `replay` 159, `mega` 108,
  `own-fast` 1,864, `digger-target` 75, `pipeline` 174, `player` 70: 4,953 passed, 0 failed, 0 skipped.
- `QS-P` (`qs-p.json`, 110 s): 3,014 passed, 0 failed, 0 skipped.

## Identity (`identity.txt`)

- `engine.sources: measured 6ecac0da89dfd593, publication 24ace0984a0a2c59`.
- `qualifierHash equal: True`; `attemptPolicy equal: True`; `ratingVersion: 3`.

## Diff record (`diff.txt`)

`13 files changed, 397 insertions(+), 210 deletions(-)`: the 12 files and the ledger `allowance.json` (written by the
runner). `jigsaw.js` and `jigsaw.test.js` are not listed. The status shows those 13 (` M`) and the untracked
`docs/classic9-normal-hit-rate/evidence/T06/`, nothing else.

## Gate results

| Gate | Result |
|---|---|
| `FMT` | `format ok: 61 files` |
| `SCOPE` (amended Allowlist) | `scope ok: 61 paths` |
| `GUARD-HEAD` (amended Frozen) | both outputs empty |
| `hashes-2.txt` | 14 of 14 equal |
| `check-support.cjs --withhold=jigsaw9/expert` | `SUPPORT EQUAL 15 variants, 87 cells` |
| focused suites | 269 of 269 |
| `QS-G`, `QS-P` | 4,953 and 3,014 passed |

## Acceptance criteria

| ID | Evidence |
|---|---|
| T06-B01 (offers match the record, minus the withheld cell) | `support-before.txt` (3 differences), `support-after-2.txt` (`EQUAL … 87 cells … withheld: jigsaw9/expert`); `support-after.txt` is the record of the 55 edits (88 cells) |
| T06-B02 (guides in both languages, the page is the T04 record) | `focused-2.txt` (`help` 30 of 30), `qs-g/`, `hashes-2.txt` (the page and the four guides equal the expected bytes) |
| T06-T01 (`PERF_TARGETS`: 2,185 and 2,921, the other 85 kept) | `manual-corpus` 53 of 53 in `focused-2.txt`, `hashes-2.txt` (`perf-helper.js`) |
| T06-T02 (only the allowlisted files and the ledger change) | `SCOPE`, `GUARD-HEAD`, `diff.txt` |
| T06-T03 (quick sets green, same counts) | `qs-g/` (4,953), `qs-p.json` (3,014) |
| T06-T04 (identities recorded separately) | `identity.txt`: `6ecac0da89dfd593` → `24ace0984a0a2c59`, qualifier, policy, version equal |
| T06-T05 (manual published lists and the Wordoku refusal follow the offers; budgets unchanged except S12, S13) | `manual-corpus` in `focused-2.txt`, `hashes-2.txt`; no manual suite ran outside `MANUAL-T06` |
| T06-T06 (the 17 tests have an outcome; dispositions) | `lists.txt`, `loop.txt`, `validation/`, `outcomes.txt`, `runs.txt`, the table above, rulings T06-SP2 and T06-SP2-R |

## Deviations

After SP-2 the pack was amended (ruling T06-SP2-R): edits B1, D2, E1 and F1 were taken back and the other results
amended by S1 to S39; the records of the first run stay.

## Named items

- N13 (disposed of): the manual CV6 contrasts of the published cells are aligned (S12, S13) by Q-c9n-pub-3 (a), and
  Jigsaw Expert is withheld by Q-c9n-pub-2 (a).
- N14: `perf.test.js` keeps its smoke substitution `wordoku/normal` → `wordoku/easy`; not changed.
- N15: Jigsaw 9 Expert is withheld by owner decision Q-c9n-pub-2 (36 of 40 at the threshold in T04; 16 of 20 exact and
  p95 10,636.1 ms in the manual run). It stays hidden until a later calibration.
- N16: the two aligned manual CV6 checks (Diagonal X Easy 2185 ms, Wordoku Normal 2921 ms) were not run again;
  their evidence is the recorded p95 of 559.0 and 600.8 ms, below the aligned limits of 4,370 and 5,842 ms.

## Honest gaps

- The aligned CV6 checks and the new `normal`/`easy` budget values have never run in a manual suite; only their
  static reads (`manual-corpus`) and the recorded numbers support them.
- The gate classes the Jigsaw I5 failure as `contract BLOCKING`; its availability classification is the pack
  author's ruling, not the gate's.
- Per-test pass names of invocations 1 to 3 are in `manual/<label>.json`, not in `outcomes.txt`.
