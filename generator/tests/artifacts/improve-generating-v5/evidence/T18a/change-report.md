# T18a change report: version 2 is the generator

Entry commit of the code: `32866322` (T17b); the pack amendment `944d46a9` (rulings on T18a) was in `HEAD` when the
campaign started. Developer: Dev-Sonnet. All times are 2026-11-28, UTC+7.

## 1. Result in one table

| Check | Command (family) | Result |
|---|---|---|
| 520 regression hashes | `H520-T18a`, 26 locked records, then `H520-T18a-merge` | 26 x `exit=0`; merge-check `exit=0`: `regression hashes: all 520 puzzles unchanged` (`h520.txt`) |
| Correctness corpus, version 1 against version 2 | `E1-T18a` (6 shards) and `E1-T18a-cmp` | `E1 EQUAL 55 keys (255 refusal-reason changes)` (`e1-cmp.txt`) |
| S-AV11 | `SAV11-T18a` | `SAV11 MATCH`, 3,400 ms (guard 120 s); digest `ce02aeaf5d2f...39550a2e` equals the archived one; exact, 5 attempts, score 979 (`sav11.json`) |
| Version-2 baseline | `REBASE-T18a` | `REBASED 55 keys`; self-comparison `E0 EQUAL 55 keys` (`rebase.txt`, `rebase-compare.txt`) |
| Wire fixtures G09 to G13 | `ARTIFACT-CHECK-T18a` | 5 x `exit=1`, listed in section 4 |
| Goldens G01 to G14 | `ARTIFACT-CHECK-T18a` | 14 x `exit=0`: every golden matches |
| Quick sets | `QS-G` (first run, superseded), `QS-P`; development checks | see section 6 |

## 2. Regression keys and seeds that changed (step 3)

None. The merge-check of the 26 ledgers is `exit=0`: all 520 records equal `tests/fixtures/regression.js`, so no
regression key and no seed changed. Nothing is to be refreshed in `tests/fixtures/regression.js`.

## 3. E1: what the activation changes in the 55 corpus requests

- Puzzle (`puzzleSha`, `regressionHash`), `rating`, `exact`, `attempts`, `target` and `warnings` are equal in all 55
  keys, and no request needed more checks than in version 1 (0 of 55).
- Only the reason of a refused removal in the dig log changes, `techniques` to `tooHard` (B1, T16): 255 entries in 27
  of the 55 keys (the Generation Steps text of those entries changes; nothing else). Per key: classic9/easy:1 10;
  mega16/easy:1 30; samurai/easy:1 15; samurai/easy:5 12; diagonalX/expert:179454741 7; classic6/hard:1 1;
  classic9/expert:1 5; mega12/normal:1 26; flower/normal:1 15; diagonalX/nightmare:2 8; classic9/hard:1 7;
  classic9/master:1 7; hyper/hard:1 7; killer/hard:1 1; butterfly/normal:1 13; wordoku/normal:1 14;
  classic9/nightmare:1 7; sohei/nightmare:4043893031 18; diagonalX/expert:95566646 4; diagonalX/easy:1 2;
  jigsaw9/master:1 4; classic9/nightmare:3781267577 6; classic9/nightmare:462826589 4; jigsaw9/master:21 5;
  jigsaw9/nightmare:3420997876 5; classic9/normal:1 12; jigsaw9/normal:1 10. The other 28 keys have no change.
- The S7 tail (T17a, T17b) changes nothing in these 55 requests: their puzzles, attempts and ratings are equal, so no
  grid can have taken a retry fork (an inference from the equal results; the E1 records carry no events).
- `difference-e1.json` is the descriptor of an equal comparison (`eligible: false`, reason `equal`); the family
  `WINDOW-T18a` is omitted (condition not met).

## 4. Wire fixtures and goldens (step 7)

Wire fixtures (`tests/replay-fixtures.js --check`), saved as wire version 1 (the saved `replay-wire.js`): all five
differ in the provenance format, and one also in the B1 reason.

| Id | Request | Fields that differ | Cause |
|---|---|---|---|
| G09 | killer expert 3514204290 | 9: `v` (saved 1, fresh 2); `config.generatorVersion` (undefined, 2); `generatorVersion` (undefined, 2); `timed` (undefined, false); `digLog[93]`, `[185]`, `[201]`, `[202]`, `[203]` `.reason` (`techniques`, `tooHard`) | provenance format (wire v2, T09a); B1 reason (T16) |
| G10 | killer nightmare 42 | 4: `v`, `config.generatorVersion`, `generatorVersion`, `timed` | provenance format |
| G11 | greaterThan expert 42 | the same 4 | provenance format |
| G12 | greaterThan hard 3115968914 | the same 4 | provenance format |
| G13 | samurai nightmare 42 | the same 4 | provenance format |

For the four fixtures with the provenance fields only, the checker lists no other field, so the puzzle, rating and
dig log are equal to the fresh result. These checks do not show S7 behaviour (the S7 tail only acts when a grid
reaches its ceiling).

Goldens (`tests/replay-goldens.js --check`): G01 to G14 each `all match`, `exit=0`. No golden changes.

The quick replay suite passed in the first `QS-G` run (`replay: 159 passed`), so no quick-pinned artifact failed
because of an artifact change, and the two-task sequence T18a then T18b can stand (check-list 4.9).

## 5. Artifacts expected unchanged, and not checked

`generator/tests/fixtures/regression.js` (checked: all 520 equal); the 14 goldens (checked); `help-examples.js` (the
Player's hints on saved puzzles: expected unchanged by the task; no command of this task regenerates or checks it);
`player/tests/fixtures/puzzles` and `exports` (not read by any command of this task).

## 6. Quick sets

- `QS-G`, first and only complete run (before the ruling), `qs-g.txt`: 8 shards, 487.1 s; every shard `0 failed` except
  `digger-target` (1 of 75), whose reference oracle predated B1. That run is **superseded** (check-list 4.5): the
  fix of step 5 came after it and no complete `QUICK-G-T18a` run was left.
- Development checks after the fix (not gate evidence): `QT-G digger-target,digger` 152 passed (3.5 s);
  `QT-G help,pipeline,cache,history,export,digger,digger-target` 612 passed, 0 failed; `QT-P help` 28 passed.
- `QS-P` (`qs-p.txt`): 3,014 passed, 0 failed, exit 0 (before the ruling; no Player file changed since).
- The orchestrator's `VERIFY-G-T18a` and `VERIFY-P-T18a` on the final tree are the quick-set evidence.

## 7. Request for the pack author's list

Please write `tasks/improve-generating-v5/T18-artifact-list.md`. Candidates this report supports:

1. The five wire fixtures G09 to G13 (section 4): rewrite them with `replay-fixtures.js --write` (T18b), since the
   provenance format changed in all five and the B1 reasons in G09.
2. No regression hash (section 2), no golden (section 4), and, as expected, not `help-examples.js` (section 5).
3. The version-2 baseline `baseline/e0-v2/` is already written by this task and is not part of the refresh.
