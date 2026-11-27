# T10c report: History v2: restore without regeneration, notes and guides

Developer: Dev-Sonnet. Base: `HEAD` 756a27f8 (`git rev-parse --short HEAD`, working tree clean at entry), branch
`improve-generating`. Start 2026-11-28 00:26:02 (+07:00), end 2026-11-28 00:57 (the report is written at the end).

## Files changed

- `generator/js/ui/history.js`: `createList().add` (`opts.replaces`), `madeEarlier`, `open`, `item`, `onResult`,
  the header comment, the locale fragment (two texts changed, `history.open.stored.title` added; English and
  Vietnamese).
- `generator/tests/suites/history.test.js`: the four constants, `startPanel` (`options.stored`, app double
  `showResult` / `markTraceUnavailable`, panel fields `shown` and `unavailable()`), new
  `describe('history: a stored puzzle opens as it was saved (T10c)')` with the five cases of the Tests table.
- `USERGUIDE.md`, `USERGUIDE.vn.md`, `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md` (step 7).
- New: `generator/tests/artifacts/improve-generating-v5/evidence/T10c/` (`runs.txt`, `qt.txt`, `qs-g.txt`,
  `qs-p.txt`, `e0/e0-1..6.json`, `e0.txt`, `difference-e0.json`, `h520/*.json`, `h520.txt`, `manual-check.md`,
  `report.md`).

Re-wrapped lines (FMT rule of 4.2): none (no line over 110 characters existed in `history.js` or in the changed test
file before the change; `FMT` passes).

## Gates

| Gate | Result | Duration |
|---|---|---|
| Development checks, `node tests/node-runner.js --suite=history` (and `history,i18n,help,ui-contract`) | 53 passed; 248 passed, 0 failed | 3 s; 9 s |
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` (`qt.txt`) | 7 suites, 477 total, 477 passed, `0 failed`, exit 0 | 35.5 s (limit 15 min) |
| `QUICK-G-T10c` = `QS-G`, 8 shards (`qs-g.txt`) | every shard `0 failed`: 2439, 59, 159, 108, 1799, 75, 160, 70 tests | 98.1, 36.9, 35.3, 27.2, 192.4, 2.2, 39.3, 49.8 s = 481.2 s (bound 350 s each, 910 s aggregate) |
| `QUICK-P-T10c` = `QS-P` (`qs-p.txt`) | 3002 total, 3002 passed, `0 failed` | 110.1 s (bound 190 s) |
| `E0-T10c`, 6 locked runs | all `exit=0`; 9, 9, 9, 9, 9, 10 requests, 0 errors | 120.146, 109.531, 125.603, 93.849, 53.12, 52.979 s = 555.228 s (bound 260 s each, 1280 s) |
| `E0-T10c-cmp` (`e0.txt`) | `E0 EQUAL 55 keys`, exit 0 (file-only) | under 1 s |
| `WINDOW-T10c` | not run (conditional; no `DIFFER`) | 0 |
| `H520-T10c`, 26 locked runs | all `exit=0` | 276.084 s in sum (bound 200 s each, 750 s); largest killer/hard 110.988 s |
| `H520-T10c-merge` (`h520.txt`) | exit 0: "merged 26 ledgers: all 520 keys exactly once ... all 520 puzzles unchanged" | under 1 s |
| `NORM` on the 7 captured files, then `FMT` | `normalized 7 files`; `format ok: 715 files` | under 1 min |
| `SCOPE` with the Allowlist | `scope ok: 47 paths` | under 1 min |
| `GUARD-HEAD` of the Frozen paths | both outputs empty | under 1 min |

Locked seconds used (for `allowance.json`, kept by the orchestrator): `E0-T10c` 555.228 s in 6 runs, `H520-T10c`
276.084 s in 26 runs, `WINDOW-T10c` 0. File-only and quick families (not locked): `QUICK-G-T10c` 481.2 s in 8 runs,
`QUICK-P-T10c` 110.1 s in 1 run, `E0-T10c-cmp` and `H520-T10c-merge` each under 1 s in 1 run. Before each locked run
`allowance.json` was read (`E0-T10c` and `H520-T10c`: admitted 1280 and 750, used 0, as the orchestrator keeps it; my
own running total was kept for the per-invocation bound check). No setup failure, no retry, no unlisted run. Quick-set
runs were made on the final code (nothing changed afterwards), so none is superseded. The lock lines are in `runs.txt`.

## Steps and decisions

1. `add(entry, opts)`: with `opts.replaces` a string found in the list, the new item goes where that entry was; that
   entry and any other entry with the new item's id are removed (the list is rebuilt in one pass, so the new item takes
   the replaced entry's place among the remaining entries). Otherwise unchanged.
2. `madeEarlier`: `false` for `kind === 'stored'`.
3. `open`: a stored entry goes through `restore(entry)` inside `try`; `null` removes the entry and renders, no
   message; otherwise `app.showResult(result)`, then `app.markTraceUnavailable()` when it is a function, then
   `currentId = entry.id`, `render()`. A recipe: unchanged (`app.generate(overridesOf(entry))`).
4. `item`: title `history.open.stored.title` for a stored entry. `onResult`: unchanged for an imported payload; a
   generated one that comes back for an opened recipe (`opening === recipeId`, `opening !== entry.id`) replaces it in
   place with `{ touch: false, replaces: opening }`; otherwise `{ touch: opening !== entry.id }`.
5. The three texts of §4.10 (exact), English and Vietnamese.
6. The four constants, `startPanel` and the new `describe` (nested in the MS17a describe, so that it shares
   `fakeDom` and `startPanel`; a describe nested there is supported by the harness). The five cases are exactly those
   of the Tests table (the input of the "cannot be restored" case swaps cells 0 and 1 of the solution).
7. Documents: the sentences of the task, in both guides and both languages, and `design.md` (the added sentence).
8. `manual-check.md` written (four runs: English and Vietnamese, `file://` and a server at the repository root).

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty)
- [x] Tests added and green; the full gate green (`QT-G`, `QS-G`, `QS-P`, `E0`, `H520`)
- [x] Documents updated (each language)
- [x] File format checks pass (`FMT`: `format ok: 715 files`)
- [x] Evidence files written
- [x] Every AC row has its evidence (below)

## Acceptance criteria

| ID | Evidence |
|---|---|
| T10c-B01 | Tests `selecting a stored puzzle shows it without generating` (no `generate`, one `showResult`, same givens, one `markTraceUnavailable`, `aria-current`) in `qt.txt` (history 53 passed); the browser part is `manual-check.md` items 1 to 3, for the orchestrator or the owner (not done by me) |
| T10c-B02 | Tests `a recipe is generated again and shows the new note`, `a stored puzzle has no earlier-version note and its own title` (English and Vietnamese), the existing note tests with the new constants, `i18n` (97 passed) in `qt.txt`; browser item 4 for the orchestrator or the owner |
| T10c-T01 | `open` calls only `restore` and `app.showResult` for a stored entry (diff of `history.js`); the test `a stored entry that cannot be restored is removed` shows no `generate` and no `showResult`; `app.showResult` fires 'result' with `imported: true` and `cache.js` never caches or regenerates an imported result (`cache.js:23`, `:1408-1411`), so the stop point on a cache write did not fire |
| T10c-T02 | Both guides in both languages and `design.md` updated; `help` 30 passed in `qt.txt` and in `qs-g.txt`, the Player quick set (`qs-p.txt`) green |
| T10c-T03 | `runs.txt` (6 E0 and 26 H520 lock lines, all `exit=0`); `e0.txt` `E0 EQUAL 55 keys`; `h520.txt` all 520 puzzles unchanged |

## For the orchestrator: browser check

File: `generator/tests/artifacts/improve-generating-v5/evidence/T10c/manual-check.md` (four runs, each with 4 items and
an empty "Result:" line; English and Vietnamese, from `file:///Q:/git/sudoku/generator/index.html` and from
`http://localhost:8080/generator/index.html` after `python -m http.server 8080` in `Q:\git\sudoku`). Expected:

1. generate classic9 Easy, then another puzzle, select the first entry: the same puzzle at once, no progress;
2. its replay offers the solution, the structure and the finished puzzle only;
3. its button title is "Open this saved puzzle" / "Mở đề đã lưu này", and it has no earlier-version line;
4. with `{"version":1,"entries":[{"variantId":"classic9","requested":"easy","level":"easy","seed":"7","clues":30,
   "score":100,"variantOptions":{}}]}` under `sg.history.v1` in a fresh profile, the entry shows English "Made by an
   earlier version; selecting this entry generates the puzzle again with the current generator and rating model." /
   Vietnamese "Do phiên bản cũ hơn tạo; chọn mục này sẽ tạo lại đề bằng trình sinh đề và mô hình tính điểm hiện
   tại.", and selecting it generates the puzzle again (replaced in place, then without the note).

## Questions and rulings

None.

## Deviations

1. `generator/design.md` and the table row of `SG.history` in `DEVELOPERGUIDE.md` / `DEVELOPERGUIDE.vn.md` also said
   what the task's step 7 replaces elsewhere (the quoted old English texts of the note and its title in the "Puzzle
   history" paragraph of `design.md`; "picking one writes its configuration to the form and generates it again" in the
   module table). I updated those quotes and that row to the new texts, within the allowlisted files, so that no
   document contradicts the code; the task's sentences are as written. Revert these three small edits if the pack
   author wants step 7 literally.
2. The new `describe` is nested inside the MS17a describe (it needs its private `startPanel`), not a sibling.

## Named items for later

- `generator/tests/artifacts/difficulty-v3/MS17a/mutations.cjs` (`:16`, `:87-90`, `:103-104`) anchors on the old
  `title: t(earlier ? ...)` line and the old English note; they no longer match. Same status as N-9 (an archived
  heavy tool, not edited).

## Honest gaps

- The browser check (items 1 to 4 of `manual-check.md`) is not done; a developer agent has no browser.
- `allowance.json` is the orchestrator's; I did not edit it. My seconds are above.

## Fix round 1 (2026-11-28, browser check item 4)

Cause: the older entry has no `symmetry`, `digOrder` or `maxAttempts`, so its recipe id differs from the one of the
result, and `replaces` was never used. Done as amended in step 4: `onResult` looks up the opened row
(`opened = entries.find(id === opening)`) and replaces it (`replaces: opened.id`, `touch: false`) when
`opened.id !== entry.id && sameRecipe(opened, entry)`; new private `sameRecipe` in `history.js` fills the three
fields the recipe never recorded from the result, then compares `recipeId`. Two tests added to the T10c describe:
`an opened recipe without its default fields is replaced in place` and `a result of another request does not
replace the opened recipe`. Only `history.js` and `history.test.js` changed.

Development checks (not gate evidence): `--suite=history` 55 passed; `QT-G history,export,cache,result-view,
ui-contract,help,i18n` 479 passed, 0 failed (`qt-fix1.txt`). `FMT`, `SCOPE` and `GUARD-HEAD` re-run (below in the
reply). Not run: the quick-set families `QUICK-G-T10c` and `QUICK-P-T10c` (the code changed after them: those runs
are superseded and a new complete run needs the approved amendment); `E0` and `H520` stay valid (no engine or
puzzle code changed). `manual-check.md` and `shots/` are the orchestrator's and untouched.
