# T10a final report: History v2, the version-2 store and its one-time migration

Developer: Dev-Sonnet. Repository `Q:\git\sudoku`, branch `improve-generating`, entry commit
`e0f917f1a2fd93dc238c3701a6cdddc333332bf9` (`git rev-parse HEAD` before any edit). Nothing staged or committed.

## Times

- Start: 2026-11-27 22:54:04 (+07:00). End: 2026-11-27 23:23 (about 29 min; this report written after the last gate).
- Campaign manifest `H/manifests/campaign.json`, approval `Q-IG5-6 a` (owner); `H/evidence/allowance.json` read before
  the locked families: `E0-T10a` and `H520-T10a` had used 0 of 1,280 and 750 s.

## Files changed

- `generator/js/ui/history.js`: header (first sentence `sg.history.v2`, migration and copy sentences), constants
  (`STORAGE_KEY`, `LEGACY_STORAGE_KEY`, `VERSION` 2, `LEGACY_VERSION` 1), `storedEntry` (owned `variantOptions`
  copy), `createList` (`key`, `legacyKey`, `copyOf`, `entriesOf`, `read` with the one-time migration, `write`,
  `list`), `SG.history.LEGACY_STORAGE_KEY`.
- `generator/tests/suites/history.test.js`: the eight assertions of step 5 and the new `describe` (6 cases).
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `USERGUIDE.md`, `USERGUIDE.vn.md`, `generator/design.md` (step 7).
- Created `generator/tests/artifacts/improve-generating-v5/evidence/T10a/` (this folder).

`FMT` re-wraps (check-list 4.2), spaces and line breaks only, lines over 110 characters that existed in
`generator/js/ui/history.js` (old line numbers at `HEAD`): old line 62 (`const optionText = ...` in `keyOf`) and old line 73
(the `result.seed === undefined ...` condition in `entryOf`).

## Gates

| Gate | Result | Time |
|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` (`qt.txt`) | 7 suites, 460 passed, 0 failed (exit 0) | 35.1 s (limit 15 min) |
| `QUICK-G-T10a` / `QS-G`, 8 shards (`qs-g.txt`) | shards 18, 1, 1, 1, 31, 1, 1, 1 suites; 2439 + 59 + 159 + 108 + 1782 + 75 + 160 + 70 = 4852 tests, 0 failed | 479.9 s: 98.8, 36.7, 35.7, 27.1, 188.9, 2.2, 39.8, 50.6 (limit 20 min; each shard under 350 s) |
| `QUICK-P-T10a` / `QS-P` (`qs-p.txt`) | 32 suites, 3002 passed, 0 failed | 111.5 s (limit 10 min) |
| `E0-T10a`, 6 locked shards (`runs.txt`, `e0/`) | exit 0 each; 9, 9, 9, 9, 9, 10 requests, 0 errors | 120.785, 109.761, 126.506, 94.454, 54.173, 53.658 = 559.337 s (bound 1,280 s; each under 260 s) |
| `E0-T10a-cmp` (`e0.txt`, `difference-e0.json`) | `E0 EQUAL 55 keys`, exit 0 | 0.6 s |
| `WINDOW-T10a` | not run (conditional: no `DIFFER`, `eligible` not applicable) | 0 |
| `H520-T10a`, 26 locked ledgers (`runs.txt`, `h520/`) | 26 lines `exit=0` | 275.105 s (bound 750 s; slowest `killer/hard` 111.28 s, under 200 s) |
| `H520-T10a-merge` (`h520.txt`) | `merged 26 ledgers: all 520 keys exactly once`; `regression hashes: all 520 puzzles unchanged`, exit 0 | 0.6 s |
| `FMT` | `format ok` (run again after `NORM` of the evidence files, see the end of this file) | under 1 min |
| `SCOPE` with the Allowlist | `scope ok: 46 paths` (before this report was written) | under 1 min |
| `GUARD-HEAD` of Frozen | both outputs empty | under 1 min |

The quick-set runs (`QS-G`, `QS-P`) ran on the final code: nothing under `generator/js` or the tests changed after
them, so none is superseded. `QT-G` is a development-check-class command (4.4) run once; the task names it as the
evidence of the migration tests (`qt.txt`). `runs.txt` holds the 32 lock lines exactly as the helper printed them
(captured with `6>&1 | Tee-Object -Append`), nothing reconstructed. No setup failure, no retry, no unlisted run.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty).
- [x] Tests added (6 cases) and green; the full gate green.
- [x] Documents updated (each language).
- [x] File format checks pass.
- [x] Evidence files written.
- [x] Every AC row has its evidence (below).

## Acceptance criteria

| ID | Evidence |
|---|---|
| T10a-B01 | `qt.txt`: `history: 36 passed`, with `the version-1 list is read once, written as version 2 and kept` and `a failed migration write keeps the version-1 data` (legacy text unchanged, no `sg.history.v2` item, `persistent()` false) |
| T10a-T01 | `qt.txt`: the cases `the version-1 list is read once...`, `an empty version-2 list is not filled from version 1`, `a failed migration write keeps the version-1 data`, `a custom key reads a legacy store only when one is named`, `a version-1 write after the migration changes nothing` |
| T10a-T02 | `qt.txt`: `entries in and out are copies, also in memory` (`storage: null` and a fake storage) |
| T10a-T03 | `qt.txt`: `help: 30 passed`; the diff of the four guides and `design.md` |
| T10a-T04 | `runs.txt` (6 + 26 lock lines, all `exit=0`, 559.337 s and 275.105 s inside the manifest), `e0.txt` `E0 EQUAL 55 keys`, `h520.txt` all 520 puzzles unchanged |

## Questions and rulings

None.

## Deviations

1. `generator/design.md` line 1371 (the "Puzzle history" paragraph: "`sg.history.v1`, newest first") now says
   `sg.history.v2`, and in the §14.3 row the sentence "The envelope stays `version: 1` (another envelope version reads
   as an empty list), the entries stored before ..." was rewritten to "The envelope is `version: 2` (...); a list kept
   under `sg.history.v1` is read once ... entries that enter or leave the list are copies. The entries stored before
   ...". Step 7 lists only three `design.md` edits; these two keep the document from contradicting them.
   The change-record row near line 2251 ("later change", `sg.history.v1`) is history and was left as it was.
2. `storedEntry` copies `variantOptions` with `Object.assign({}, ...)` for any non-null `typeof 'object'` value (an
   array too, literally "when it is an object"); only malformed data is affected.

## Named items for later

- `generator/tests/artifacts/difficulty-v3/MS17a/mutations.cjs:60` mutates `sg.history.v1` to `sg.history.v2` as a
  "storage key changes" mutation of the old key; that harness is heavy-tier, not run, not touched. After T10a its
  baseline text no longer matches `history.js`.
- `design.md` change-record row (about line 2251) still names `sg.history.v1` as it was at that change.

## Honest gaps

- The new tests were not run against the old `history.js` to see them fail (no stash allowed); they assert the new
  `LEGACY_STORAGE_KEY` and version-2 behaviour, which the old file does not have.
- `QT-G` was run once as a development-check-class command; it is not a manifest family.
