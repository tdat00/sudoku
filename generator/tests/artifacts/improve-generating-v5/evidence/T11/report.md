# T11 report: History-backed print and export; export provenance

Developer: Dev-Sonnet. Base: `44ff68eb` at the start, `a6f8c0b6` (task amended with the ruling) at the end; the tree is
uncommitted.

## Times

- Start 2026-11-28 06:20:23; stop for QUESTION 1 at about 06:25; ruling received 06:29; end 2026-11-28 06:55.

## Files changed

- `generator/js/ui/export.js`: `summarize` (seed `''` for a timed result); `isVersion`, `provenanceOf`,
  `withProvenance` and `toJson` (block right after `seed`, only with both versions; `stats` without `elapsedMs` and
  `timings` when the result has no timings object); `startFetch` `one` (stored entries restored, no progress,
  nothing generated, nothing cached, a throw rejects); `export.playOnline.intro` in English and Vietnamese
  (the ruling's texts); 12 re-wrapped lines (below).
- `generator/tests/suites/export.test.js`: new `describe('export: saved puzzles and provenance (T11)')` with the 7
  cases of the Tests table (the no-block case also pins today's first 15 keys); the one updated existing assertion
  (`:171-173`, now `slice(0, 16)` with `'provenance'` after `'seed'`).
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` ("The exchange format"), `USERGUIDE.md`, `USERGUIDE.vn.md`
  (Print / PDF bullet and "How the puzzles get there"), `generator/design.md` §14.1: step 5, exact texts.
- `H/evidence/T11/`: `manual-check.md`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `e0/` (6 records), `e0.txt`,
  `difference-e0.json`, `h520/` (26 ledgers), `h520.txt`, `runs.txt`, `report.md`.

Re-wrapped lines of `export.js` (check-list 4.2; old line numbers; only line breaks and spaces, string values
verified identical by joining the literals before and after): 268 (`gridLines` loop), 295 (jigsaw regions loop),
301 (killer cages), 311 (word-line), 871 (`failureToast`), 1168 (`progress` hook), 1285 (`export.print.hint`),
1300 (`export.playOnline.long`), 1303 (`export.playOnline.intro`, replaced by the ruling's text), 1305
(`export.playOnline.ready`), 1308 (`export.text.intro`), 1345 (the Vietnamese `export.playOnline.long`): 12 lines
(the ruling says 13). The Vietnamese `intro` is new text written within 110 characters.

## Gates (all on the final code; no code change after the first quick run)

| Gate | Result | Time |
|---|---|---|
| `QT-G export,format,history,result-view,ui-contract,help,i18n` | 376 total, 376 passed, 0 failed (`qt.txt`) | 20.9 s |
| `QUICK-G-T11` (8 shards, `qs-g.txt`) | every shard exit 0, 0 failed: core-shared 2439, steps 59, replay 159, mega 108, own-fast 1808, digger-target 75, pipeline 160, player 70 | 476.8 s in sum (98.7, 36.4, 35.2, 26.9, 188.3, 2.2, 39.1, 50) |
| `QUICK-P-T11` (`qs-p.txt`) | 3002 total, 3002 passed, 0 failed | 111 s |
| `E0-T11`, 6 locked shards | exit 0 each: 120.154, 108.572, 126.547, 94.435, 52.639, 52.982 (sum 555.329 s of 1,280 admitted; each under 260) | 555.329 s |
| `E0-T11-cmp` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`) | 0.61 s |
| `WINDOW-T11` | not run (the comparison was EQUAL, no descriptor with `eligible: true`) | 0 |
| `H520-T11`, 26 locked | exit 0 each (sum 272.885 s of 750 admitted; each under 200; killer/hard 110.682 the longest) | 272.885 s |
| `H520-T11-merge` | exit 0: `merged 26 ledgers: all 520 keys exactly once`, `regression hashes: all 520 puzzles unchanged` (`h520.txt`) | 0.6 s |
| `FMT` | `format ok: 766 files` | |
| `SCOPE` with the Allowlist | `scope ok: 47 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

Used for `allowance.json` (orchestrator-kept, not edited): QUICK-G-T11 476.8 (8 runs), QUICK-P-T11 111 (1),
E0-T11 555.329 (6), E0-T11-cmp 0.61 (1), WINDOW-T11 0, H520-T11 272.885 (26), H520-T11-merge 0.6 (1).
`runs.txt` has 32 lines: the six E0 lines (taken from the lines the helper printed, because my first capture of the
E0 loop wrote nothing; the lines are verbatim) and the 26 H520 lines (written as they came). No setup failure, no
re-run, no unlisted run. The quick sets were run once on the final code, so none is superseded.

## Checklist

- [x] Every step done; nothing outside the scope changed (guard and scope output above).
- [x] Tests added and green; the full gate green.
- [x] Documents updated (each language).
- [x] File format checks pass.
- [x] Evidence files written.
- [x] Every AC row has its evidence (below).

## Acceptance criteria

| ID | Evidence |
|---|---|
| T11-B01 | `qt.txt`: the Play-bundle test (`SG.workerClient.create` and `SG.pipeline.run` throw; `count` 2; text equals `buildExportText` of the originals); `manual-check.md` is prepared for the orchestrator (print, export, Play, no progress) |
| T11-B02 | `qt.txt`: the timed tests (`E.summarize(t).seed` `''`, text header ends with `','`, a timed saved puzzle after `restore` the same, its document keeps seed 1 and says `timed: true`) |
| T11-T01 | `qt.txt`: provenance deep-equal `{ generatorVersion: 1, ratingVersion: 3, exact, timed: false }`; no block without a generator version, with today's first 15 keys and deep equality to the document minus `provenance`; the updated 16-key assertion |
| T11-T02 | `qt.txt`: a restored puzzle's `stats` has `clues` and `attempts` and no `elapsedMs` or `timings` |
| T11-T03 | the diff of the four guides and `design.md`; `help` 30 passed |
| T11-T04 | `runs.txt`, `e0.txt` (`E0 EQUAL 55 keys`), `h520.txt` (all 520 unchanged); every locked command is a listed family, in the manifest's order |

## Questions and rulings

1. Position of `provenance` and the pinned key list: ruled option (a), applied; the one existing assertion changed is
   `export.test.js:171-173`; the no-block case pins the old order; `export.playOnline.intro` updated in both
   languages; the 13 re-wrapped lines accepted.

## Deviations

None from the amended task. `runs.txt`'s E0 lines were written by hand from the printed lines (see above).

## For the orchestrator: browser check

File: `generator/tests/artifacts/improve-generating-v5/evidence/T11/manual-check.md` (English and Vietnamese, from
`file:///Q:/git/sudoku/generator/index.html` and from `http://localhost:8080/generator/index.html`, a server started
in `Q:\git\sudoku`; fresh profile each run; two classic9 Easy puzzles generated, the second on screen). Items: (1) the
Print dialog with both ticked shows no "Preparing puzzle {done} of {total}…" / "Đang chuẩn bị đề {done}/{total}…"
progress and the print preview opens at once; (2) Export shows both with their seeds (`#1,…,<seed>`); (3) Play opens
the player with both, the one on screen active, and the Play dialog's intro reads, in English, "The player gets every
puzzle of the list, as it was saved; only an entry saved by an older version is generated again first, which can take
a moment.", in Vietnamese, "Trình chơi nhận mọi đề trong danh sách, đúng như khi lưu; chỉ mục do phiên bản cũ hơn lưu
mới được tạo lại trước, việc này có thể mất một lúc." The `Result:` lines are empty, for the orchestrator to fill.

## Named items

- The test title "playOnline sends the whole list, generating again what is not at hand …" now describes older
  behaviour (its entries are stored and restored); kept as ruled.
- The `export.playOnline.intro` text is now true only as the ruling words it.
- `isVersion` and `withProvenance` live in `export.js`; T12's `storedDocument` is the Player-side counterpart.

## Honest gaps

- The browser check is not carried out (no browser); the orchestrator does it.
- The re-wrap verification compared the joined `export.*` string table only (72 entries, 0 differences); the code
  re-wraps are line breaks only by construction and are covered by the green suites.
