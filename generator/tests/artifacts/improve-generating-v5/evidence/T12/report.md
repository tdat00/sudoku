# T12 final report: Player provenance through import, storage and re-share

Developer: Dev-Sonnet. Base commit at entry: `1360c4c4` (HEAD; branch improve-generating). Nothing staged or committed.

## Times

- Start 2026-11-28 07:08:40 (+07:00); end 07:37 (about 28 min, no waiting for rulings).

## Files changed

- `player/js/ui/importer.js`: `readProvenance` (after `readDifficulty`), `info.provenance` in `buildPuzzle`
  (after `difficulty`), `storedDocument` copies it (after the document literal, before `wordoku`), header comment
  (`info` list and the `provenance` description).
- `player/tests/suites/importer.test.js`: `describe('importer: provenance (T12)')`, 6 tests.
- `player/tests/suites/progress.test.js`: 1 test (`a saved game keeps the provenance block of its document`).
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`: the new bullet after the rating one, with the task's exact texts.
- `player/design.md` §5: `provenance {...}?` in "What the player reads" and the new paragraph after "...cannot reset
  saved progress."
- Created `generator/tests/artifacts/improve-generating-v5/evidence/T12/`.

No existing assertion changed. No fixture, regression hash, `core/`, `app.js`, `store.js` or `progress.js` change.
No line over 110 characters existed or was added in the changed files (`FMT` ok), so no re-wrap was needed.

## Gates (all on the final code; the code did not change after the quick runs)

| Gate | Result |
|---|---|
| Dev checks (4.4, not evidence): `--suite=importer,progress,store,app,ui-contract,help,i18n` (player) | 324 total, 0 failed |
| `QUICK-G-T12` (8 shards, `qs-g.txt`) | 2439 + 59 + 159 + 108 + 1808 + 75 + 160 + 70 = 4,878 tests, 0 failed; 98.8 + 36.7 + 35.7 + 26.9 + 188.7 + 2.2 + 39.2 + 50.3 = 478.5 s (bound 910 s) |
| `QUICK-P-T12` (`qs-p.txt`) | 3009 total, 3009 passed, 0 failed; 109.9 s (bound 190 s) |
| `E0-T12` (6 locked shards, `runs.txt`) | all exit=0, 119.865 + 109.083 + 126.261 + 93.625 + 52.237 + 53.285 = 554.356 s (aggregate bound 1,280 s; each below 260 s) |
| `E0-T12-cmp` (`e0.txt`, `difference-e0.json`) | `E0 EQUAL 55 keys`, exit 0 |
| `WINDOW-T12` | not run (conditional on a difference; none) |
| `H520-T12` (26 locked ledgers, `runs.txt`) | all exit=0, 273.353 s in sum (aggregate bound 750 s; each below 200 s; longest killer/hard 110.903 s) |
| `H520-T12-merge` (`h520.txt`) | `merged 26 ledgers: all 520 keys exactly once`; `regression hashes: all 520 puzzles unchanged`; exit 0 |
| `FMT` (`fmt.txt`) | `format ok: 814 files` |
| `SCOPE` with the Allowlist (`scope.txt`) | `scope ok: 45 paths` |
| `GUARD-HEAD` of Frozen (`guard.txt`) | both outputs empty |

`runs.txt` holds the lock lines as the helper printed them (piped through `Tee-Object -Append`), 32 lock lines
(6 E0, 26 H520), no setup failure, no retry, no unlisted run. Lock seconds used (for `allowance.json`, kept by the
orchestrator): `E0-T12` 554.356, `H520-T12` 273.353; file-only and quick families as listed above.
`VERIFY-*` families are the orchestrator's and were not run.

## Checklist

- [x] Every step done (1 to 7); nothing outside the scope changed (`scope.txt`, `guard.txt`)
- [x] Tests added and green (7 new); the full gate green
- [x] Documents updated (each language)
- [x] File format checks pass (`NORM` on the captured evidence files, then `FMT`)
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T12-B01 re-share keeps a time-limited puzzle marked | test `a timed block survives a re-share` (importer) and the progress test (save, reload, encode, decode, open): green in `qs-p.txt` (3009 of 3009) |
| T12-B02 old documents open as before, nothing new shown | test `a document without the block opens as before`; `QS-P` 3009 of 3009 (`qs-p.txt`); no page code changed |
| T12-T01 strict validation, nothing inferred | test `an invalid block is dropped and the puzzle still opens` (generatorVersion 0 and `'1'`, ratingVersion null, exact `'true'`, no timed, `[]`) and `unknown extra fields are discarded` |
| T12-T02 identity unchanged; survives `SG.progress` and the Share link | tests `the block does not change the saved-progress identity` and `a saved game keeps the provenance block of its document` |
| T12-T03 guides in both languages and `player/design.md` §5; `help` green | the diff; `help` is in `qs-p.txt` and in `qs-g.txt` (shard 5), 0 failed |
| T12-T04 every locked command inside the manifest | `runs.txt`: exactly the 6 `E0-T12` and 26 `H520-T12` argv, in order |

Note: the tests were counted in the full Player set: 3009 total (3002 before the 7 new tests).

## Questions and rulings

None.

## Deviations

- Step 3 says "after `seed`": an `if` statement cannot sit inside the object literal, so the block is added right
  after the literal (key order in the stored document: the literal's keys, then `provenance`, then `wordoku`, `model`).
  `puzzle.id` and decoding do not depend on key order.
- The task has no browser check, so none is prepared.
- The captured console output of the E0 and H520 loops (recorder progress lines) is also in `runs.txt`, next to the
  lock lines.

## Named items and honest gaps

- `DEVELOPERGUIDE.md:1788` and `DEVELOPERGUIDE.vn.md:1534` still say "32 suites, 2,981 tests" for the Player quick
  set; the real count was already 3,002 before T12 (3,009 now). Left unchanged: not caused by T12 and the task does
  not list it (a later task or the orchestrator may refresh the number; the `help` suites do not pin it).
- I did not run a mutation check of the new tests against the old code (no stash allowed); they exercise
  `info.provenance` and `document.provenance`, which did not exist before, so they fail without the change by
  construction.
- The Player page itself was not opened (no browser); nothing in `app.js` changed.
