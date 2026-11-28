# T10b final report: History v2, stored snapshots, validation and restore

Developer: Dev-Sonnet. Repository `Q:\git\sudoku`, branch `improve-generating`, entry commit `d0861628`
(`git rev-parse HEAD` before any edit; HEAD is now `1dddf5fb`, the ruling's documents commit). Nothing staged or
committed. Manifest `H/manifests/campaign.json` (approval `Q-IG5-6 a`); `H/evidence/allowance.json` read before the
locked families: `E0-T10b` 0 of 1,280 s, `H520-T10b` 0 of 750 s, `WINDOW-T10b` 0 of 480 s.

## Times

Start 2026-11-27 23:36. Stopped at the byte stop point 23:43 (QUESTION 1). Ruling received 23:47; resumed, end
2026-11-28 00:13.

## Files changed

- `generator/js/ui/history.js`: header; constants `STORED`, `MODES`, `DIGEST`; `canonicalText`, `fnv1a`, `digestOf`,
  `compactWireOf`, `recipeOf`; `entryOf` (stored when the result records generator version, rating version, mode,
  model and solution, else a recipe without `kind`); `recipeId`, `idOf`, `withId`; `storedEntry` (owned copy of the
  snapshot); `snapshotProblem`; `validEntry` (wrapped in try/catch); `restore`; `entriesOf` (version-1 entries are
  converted with `copyOf(Object.assign({}, e, { kind: undefined }))`); `SG.history.restore`.
- `generator/tests/suites/history.test.js`: the four assertions of step 11 and the new `describe` (12 cases; history
  suite 36 -> 48).
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (the paragraph after the T10a one), `generator/design.md` (§14.3 row
  `sg.history.v2`).
- Created `generator/tests/artifacts/improve-generating-v5/evidence/T10b/`: `bytes.cjs`, `bytes.txt`,
  `bytes-console.txt`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `runs.txt`, `e0/`, `e0.txt`, `difference-e0.json`,
  `e0-lock-lines.txt`, `h520/`, `h520.txt`, `h520-lock-lines.txt`, this report.

`FMT` re-wraps (4.2): none (the old `history.js` had no line over 110 characters).

## Gates

| Gate | Result | Time |
|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` (`qt.txt`) | 7 suites, 472 passed, 0 failed | 35.1 s (limit 15 min) |
| `BYTES-T10b` (`runs.txt`, `bytes.txt`) | `exit=0`; 7 lines and `max 21222 x100 2122200`: accepted by the ruling | 0.277 s (plus a setup failure, 0.075 s) |
| `QUICK-G-T10b` / `QS-G`, 8 shards (`qs-g.txt`) | 2439 + 59 + 159 + 108 + 1794 + 75 + 160 + 70 = 4864 tests, 0 failed | 479.8 s: 99.2, 36.6, 35.4, 27.6, 189.2, 2.2, 39.5, 50.1 (each under 350 s) |
| `QUICK-P-T10b` / `QS-P` (`qs-p.txt`) | 3002 passed, 0 failed | 111 s (limit 10 min) |
| `E0-T10b`, 6 locked shards (`runs.txt`, `e0/`) | exit 0 each; 9, 9, 9, 9, 9, 10 requests, 0 errors | 121.075, 108.653, 127.958, 95.444, 54.12, 53.057 = 560.307 s (bound 1,280 s; each under 260 s) |
| `E0-T10b-cmp` (`e0.txt`, `difference-e0.json`) | `E0 EQUAL 55 keys`, exit 0 | under 1 s |
| `WINDOW-T10b` | not run (conditional: no `DIFFER`) | 0 |
| `H520-T10b`, 26 locked ledgers (`runs.txt`, `h520/`) | 26 lines `exit=0` | 275.65 s (bound 750 s; slowest `killer/hard` 112.243 s, under 200 s) |
| `H520-T10b-merge` (`h520.txt`) | `merged 26 ledgers: all 520 keys exactly once`; `regression hashes: all 520 puzzles unchanged`, exit 0 | under 1 s |
| `FMT` | `format ok: 671 files` | under 1 min |
| `SCOPE` with the Allowlist | `scope ok: 50 paths` | under 1 min |
| `GUARD-HEAD` of Frozen | both outputs empty | under 1 min |

Locked seconds used by T10b: `BYTES-T10b` 0.352 (two lines), `E0-T10b` 560.307, `H520-T10b` 275.65 (the orchestrator
updates `allowance.json`). The quick sets ran on the final code: nothing under `generator/js` or the tests changed
after them (only evidence files), so none is superseded. `runs.txt` holds the 34 lock lines (and the setup-failure
message) as the helper printed them; `e0-lock-lines.txt` and `h520-lock-lines.txt` are the full console captures.
`QT-G` is a development-check-class command (4.4), run twice, the second time with its output kept as `qt.txt`.

Setup failure (4.4, accepted by the ruling): `IG5-T10b-bytes` first exited 1 after 0.075 s because `bytes.cjs`
resolved the repository root one folder level short (`Cannot find module ...\generator\generator\...\load.cjs`), before
any request and with no output file; fixed (six `..`), the same `argv` run once more: `exit=0 seconds=0.277`.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty).
- [x] Tests added (12 cases) and green; the full gate green.
- [x] Documents updated (each language).
- [x] File format checks pass.
- [x] Evidence files written.
- [x] Every AC row has its evidence (below).

## Acceptance criteria

| ID | Evidence |
|---|---|
| T10b-B01 | `qt.txt`: `history: 48 passed`, with `a generated result gives a stored entry with its provenance`, `damaged stored data is dropped when read`, `a malformed entry is dropped alone`, `fields that disagree with the snapshot drop the entry`, `a change of the structure alone is caught by the digest` |
| T10b-B02 | `bytes.txt`: G09 8459, G10 8991, G11 5267, G12 5151, G13 21222 (samurai), classic9/veryEasy 4880, mega16/veryEasy 10997, `max 21222 x100 2122200`: 1.2 % over 2,097,152, accepted by the pack author's ruling (2026-11-27; plan §4.5 as amended, N-10) |
| T10b-T01 | `qt.txt`: the id case (`stored|<key>|g1|r3|canonical|<digest>`) and `a timed and a canonical copy of one puzzle are two entries` |
| T10b-T02 | `qt.txt`: the digest case (structure change alone), the field-disagreement case, `the saved puzzle belongs to the list` (`storage: null` and a fake storage) |
| T10b-T03 | `qt.txt`: `a stored entry restores the puzzle without generating` (run, dig and rate replaced by throwers), `it survives a persistent storage`, `restore refuses malformed data`, `a saved puzzle of an earlier generator and rating version restores as it was` (generator 1, rating version 2) |
| T10b-T04 | `qt.txt`: `help: 30 passed`; the diff of both developer guides and `design.md` |
| T10b-T05 | `runs.txt` (6 + 26 + 2 lock lines, all inside the manifest, 560.307 s and 275.65 s), `e0.txt` `E0 EQUAL 55 keys`, `h520.txt` all 520 puzzles unchanged |

## Questions and rulings

1. Byte stop: `x100` 2,122,200 over 2,097,152. Ruling (SA-Opus, 2026-11-27): accepted, continue; the plan, T10b and
   check-list N-10 were amended and committed (`1dddf5fb`). Also: the migration gap (a version-1 entry carrying a
   `kind` is skipped) is acceptable; the setup-failure re-run is accepted under 4.4.

## Deviations

None. (The test helper `storedText` is used through a small `listOf(entries)` wrapper in the new `describe`; the
cases are those of the Tests table.)

## Named items for later

- Performance note: every read of the list validates each stored entry (decode, canonical text, FNV-1a of the
  model) and copies its snapshot; with 100 entries (the T10b worst case about 2.1 MB) each `list()`, `add` and
  `remove` repeats that work. Not measured here (no timing run is listed); T10c may want to measure it.

## Honest gaps

- The new tests were not run against the old `history.js` to see them fail (no stash allowed).
- The tests prove each damaged case is dropped, not which `snapshotProblem` name fired for it (the name is internal).
- `bytes.txt` measures the seven fixtures/results of the task only; real lists can differ.
