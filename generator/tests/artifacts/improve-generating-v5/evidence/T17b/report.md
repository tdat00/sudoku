# T17b final report: S7-tail, grid retries and skipped attempts on the version-2 path

Start 2026-11-28 11:47; end 2026-11-28 12:09. HEAD at entry `6eee5d3a`. Nothing staged or committed. No question
was asked; no ruling was needed.

## Files changed

`generator/js/engine/digger.js`, `generator/js/engine/events.js`, `generator/js/ui/locale.en.js`,
`generator/js/ui/locale.vi.js`, `generator/tests/suites/digger.test.js`, `DEVELOPERGUIDE.md`,
`DEVELOPERGUIDE.vn.md`; new: `generator/tests/artifacts/improve-generating-v5/sav11.cjs` and
`generator/tests/artifacts/improve-generating-v5/evidence/T17b/`.

## Gates

| Gate | Result | Time |
|---|---|---|
| `QT-G digger,full-grid,pipeline,events,steps,i18n,help,ui-contract` (final code, `qt.txt`) | 611 passed, 0 failed | 79.1 s |
| `QUICK-G-T17b`, 8 shards (`qs-g.txt`) | 2444, 59, 159, 108, 1833, 75, 160, 70 passed; 0 failed; 4,908 in all | 97.9, 36.7, 35.1, 27.1, 189.3, 2.2, 39.6, 49.7 = 477.7 s |
| `QUICK-P-T17b` (`qs-p.txt`) | 3,014 passed, 0 failed | 110 s |
| `SAV11-T17b` (`sav11.json`, `runs.txt`) | `SAV11 MATCH 3405 ms`, exit 0; digest equals the archived `ce02aeaf...0a2e`; exact true, attempts 5, score 979 | 3.635 s locked |
| `H520-T17b`, 26 runs (`h520/`, `runs.txt`) | all exit 0 | 274.4 s in all (killer/hard 110.7 s) |
| `H520-T17b-merge` (`h520.txt`) | exit 0, "all 520 puzzles unchanged" | under 1 s |
| `FMT` | `format ok: 1088 files` | |
| `SCOPE` with the Allowlist | `scope ok: 40 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

The quick sets ran on the final code (no engine or test edit after them). Only the families of T17b ran, in
manifest order.

Setup failure (check-list 4.4): the first `SAV11-T17b` run exited 2 after 0.083 s, before any request and without
an output file: `sav11.cjs` read the archived digest at `record.outcome.puzzleDigest`, but the MS18e record keeps it
at `record.result.outcome.puzzleDigest` (the task text says `result.outcome.puzzleDigest`). I fixed the path and ran
the same argv once more (3.635 s, MATCH). Both lines are in `runs.txt`.

## Checklist

- [x] Every step done; nothing outside the scope changed (SCOPE, GUARD-HEAD).
- [x] Tests added (7) and green; the gates green.
- [x] Documents updated in both languages (step 7); the texts of step 5 in both locales.
- [x] File format checks pass (`FMT`, after `NORM` of the evidence files).
- [x] Evidence files written: `runs.txt`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `sav11.json`, `h520/`, `h520.txt`,
  `report.md`.
- [x] Every AC row has its evidence.

## Acceptance criteria

- T17b-B01: `sav11.json`: 3,405 ms (under 120,000), digest equal to the archived one (`SAV11 MATCH 3405 ms`).
- T17b-B02: tests `the events say retry and skipped, never complete`, `a retry that finds a grid ends as complete`
  (`qt.txt`); `i18n` 97 passed (the four texts exist in English and Vietnamese).
- T17b-T01: tests `a grid that reaches its ceiling is retried twice, then the attempt is skipped` (seeds, tail,
  `attempts` 2), `a request whose every attempt reaches the ceiling fails with workLimit` (six calls),
  `version 1 never passes the tail`, `the Jigsaw layout check keeps its own node budget and no tail` (`qt.txt`).
- T17b-T02: test `the default end event is unchanged`; the quick sets (`qt.txt`, `qs-g.txt`, `qs-p.txt`).
- T17b-T03: `H520` 26 x exit 0, merge-check exit 0 (`h520.txt`); every locked line of `runs.txt` belongs to
  `SAV11-T17b` or `H520-T17b`.

## Questions and rulings

None.

## Deviations (changes the task does not literally name)

1. `digger.js` grid step: the forks are held in a local array `forks` and tried in a `for` loop; `fullGrid.retry` is
   emitted at the top of the loop for every fork after the first (the same events and order as the task's
   "after the error"). `gridOptions` is built once per fork (as the task says).
2. `DEVELOPERGUIDE.md`: the existing long line ending "(B1). `result.exact` is a boolean, the digger's" is now broken
   after "(B1)." so my sentence sits there on 110-column lines; the rest of the original line is unchanged.
   `DEVELOPERGUIDE.vn.md`: the same insertion, at the same place.
3. `digger.test.js`: helpers `S`, `request`, `gridEvents`, `keys` inside the new describe (the task names `S`
   and the stub); the stub also accepts `'all'` for "throw for every seed".
4. `sav11.cjs`: exit 2 for an argument problem or an unreadable archived record (not named by the task); the
   record is created with its folder (`mkdir -p`); `SAV11 ERROR` prints the error code, or the message when it has
   none; the DIFFER check comes before OVERRUN.
5. `qs-g.txt`/`qs-p.txt`/`qt.txt` were written with `Set-Content` from the captured console output (the files are
   program output), then normalized with `NORM`.

## Named items for later

- Who shows `fullGrid.limit` in the pipeline: the task text does not settle it and needs nothing: the step event is
  emitted by `full-grid.js` itself through the digger's `em` at the `summary` level, so it shows in the pipeline
  whether or not `stepEvents` is false (as T17a accepted). Not changed here; the Player and Generator panels
  show it as any `fullGrid` progress event.
- A skipped attempt emits no `retry.difficulty`, as the task says; a UI that counts attempts by that event sees
  fewer.

## Honest gaps

- S-AV11 completed in 3.4 s, far under the guard, in one run; the five-attempt path with `fullGrid.skipped` was not
  seen on a real board (the unit tests use a stub that throws `workLimit`).
- No fork of the tail ceiling was reached on any `H520` request (unchanged hashes show only that completed forks
  are unchanged).
