# T11 manual check (plan B-2)

Prepared by the developer (no browser available to a developer agent); to be carried out by the orchestrator or the
owner. Fill the "Result:" line under each item (pass, or what was seen). A failed item is a `QUESTION:`.

Run the list four times: in English and in Vietnamese (the language switch of the page, or `?lang=vi`), once from
`file:///Q:/git/sudoku/generator/index.html` and once from a server started at the repository root
(`python -m http.server 8080` in `Q:\git\sudoku`, as in the check of T10c step 8), page
`http://localhost:8080/generator/index.html`. Use a fresh profile (or clear `sg.history.v1`, `sg.history.v2` and
`sg.cache.v1` in the browser's storage) before each run.

Setup of every run: generate two classic9 Easy puzzles (two different seeds), so that the saved list holds both; the
second one stays on screen.

Items:

1. Open the Print dialog (the **Print** button, `In đề` in Vietnamese) with both puzzles ticked and press its print
   button. No generation progress appears: the status line (`[data-role="status"]`, text "Preparing puzzle {done}
   of {total}…" in English, "Đang chuẩn bị đề {done}/{total}…" in Vietnamese) never shows, and the print preview of
   the browser opens at once with both puzzles.
2. Open the Export dialog (**Export**, `Xuất văn bản` in Vietnamese) with both ticked: the text shows both puzzles,
   each with its header line `#1,Classic Sudoku 9x9,Easy,<seed>` and `#2,…,<seed>`, the seed being the number of
   that puzzle (a generated puzzle that was not returned at a time limit keeps its seed). In Vietnamese the header
   carries the Vietnamese names of the variant and the level.
3. Press **Play** (`Chơi`): the player opens in a new tab with both puzzles, the one that was on screen active
   (`&active=<n>` in the address; the board shows that puzzle) and the other listed. The dialog of the Play button
   shows no "Preparing puzzle …" progress for these two puzzles (they come from the history, not generated again),
   and its intro reads, in English, "The player gets every puzzle of the list, as it was saved; only an entry saved
   by an older version is generated again first, which can take a moment.", in Vietnamese, "Trình chơi nhận mọi đề
   trong danh sách, đúng như khi lưu; chỉ mục do phiên bản cũ hơn lưu mới được tạo lại trước, việc này có thể mất
   một lúc."

Carried out on 2026-11-28 by a verification helper with headless Edge over the DevTools protocol, against the T11
working tree, fresh profile per run; the script and its full output are `browser-check.txt` (same folder), the
screenshots are in `shots/` (`<origin>-<lang>-...png`). Setup of every run: classic9 Easy seeds 101 then 202 through
`SG.app.generate`, history list newest first (seed 202 on screen, ticked with "Select all" in both dialogs). Notes
that apply to every run: (a) `window.print` was replaced by a stub before the click (a native print dialog would block
the automation), so the browser's own print preview was **not** seen: "the print preview opens" is for the owner;
the stub counted the call and read `#print-root` at that moment; the print-media screenshot is the same content
rendered with print media emulation. (b) The Play dialog does open (it lists "Open the player" and the status
"Everything is ready. Puzzles to send: 2. ..."), but it never showed a "Preparing puzzle" text and it was ready at
once; its intro was read from the open dialog and equals the text of item 3 exactly. (c) The player tab was followed
through the target list; the address of the opened URL was recorded by a pass-through `window.open` wrapper (the
player removes the fragment at once), and the click on Play and on "Open the player" was a real mouse click.
(d) Only a person looking at the page can judge the layout of the printed sheets and of the dialogs: for the owner.

## English, `file:///Q:/git/sudoku/generator/index.html`

1. No progress, both puzzles printed.
   Result: pass (print preview itself: for the owner, see the notes). Print dialog (`#btn-export`): "2 of 2
   selected"; after the print button (`[data-role="print"]`) `window.print` was called once, 39 ms later; at that
   moment `#print-root` held 2 puzzle articles ("Puzzle 1 · Classic Sudoku 9×9 · Easy / Seed 202 · 34 clues",
   "Puzzle 2 · ... / Seed 101 · 34 clues") and 2 solution articles; no `[data-role="status"]` ever had text, no
   "Preparing puzzle" anywhere in the page, `generate:start` 0, `generate:progress` 0.
   Evidence: `shots/file-en-item1-print-dialog.png`, `shots/file-en-item1-print-media.png`.
2. Both puzzles with their seeds in the text.
   Result: pass. Export dialog (`#btn-export-code`, textarea `[data-role="text"]`): headers
   `#1,Classic Sudoku 9x9,Easy,202` and `#2,Classic Sudoku 9x9,Easy,101`, each followed by its 9 rows (`.9..4.3..`
   and `2...436..` first), a blank line between. Evidence: `shots/file-en-item2-export.png`.
3. Player opens with both, the one on screen active, no progress.
   Result: pass. Play (`#btn-play-online`) opened the dialog "Play in Sudoku Player" with the intro exactly "The
   player gets every puzzle of the list, as it was saved; only an entry saved by an older version is generated
   again first, which can take a moment." and the status "Everything is ready. Puzzles to send: 2. The one on screen
   opens first."; progress texts 0, `generate:start` 0. "Open the player" opened `../player/index.html#puzzle=...&active=1`
   in a new tab (bundle order: oldest first, so 1 is the second puzzle, the one on screen); the player shows
   "Classic Sudoku 9×9 - Easy (Seed: 202)", its givens equal those of the puzzle on screen, and its list holds 2
   entries (one marked current). Player page errors: none. Evidence: `shots/file-en-item3-play-dialog.png`,
   `shots/file-en-item3-generator.png`, `shots/file-en-item3-player.png`.

## English, `http://localhost:8080/generator/index.html`

1. No progress, both puzzles printed.
   Result: pass (print preview itself: for the owner). Same as the file:// run: "2 of 2 selected"; `window.print`
   (stub) called once, 28 ms after the click; `#print-root` with 2 puzzle articles (Seed 202, Seed 101) and 2
   solution articles; no status text, no "Preparing puzzle", `generate:start` 0, `generate:progress` 0.
   Evidence: `shots/http-en-item1-print-dialog.png`, `shots/http-en-item1-print-media.png`.
2. Both puzzles with their seeds in the text.
   Result: pass. Headers `#1,Classic Sudoku 9x9,Easy,202` and `#2,Classic Sudoku 9x9,Easy,101`, each with its grid.
   Evidence: `shots/http-en-item2-export.png`.
3. Player opens with both, the one on screen active, no progress.
   Result: pass. Play dialog intro exactly as in item 3, status "Everything is ready. Puzzles to send: 2. ...", no
   progress text, `generate:start` 0; "Open the player" opened `../player/index.html#puzzle=...&active=1`; the new
   tab `http://localhost:8080/player/index.html` shows "Classic Sudoku 9×9 - Easy (Seed: 202)" with the givens of
   the puzzle on screen and 2 list entries; no page errors. Evidence: `shots/http-en-item3-play-dialog.png`,
   `shots/http-en-item3-generator.png`, `shots/http-en-item3-player.png`.

## Vietnamese, `file:///Q:/git/sudoku/generator/index.html`

1. No progress ("Đang chuẩn bị đề …" never shows), both puzzles printed.
   Result: pass (print preview itself: for the owner). Page language `vi`; Print dialog (`In đề`) with both ticked;
   `window.print` (stub) called once, 33 ms after the click; `#print-root` with 2 puzzle articles ("Đề 1 · Sudoku
   Cổ điển 9×9 · mức Dễ / Seed: 202 · 34 số cho sẵn", "Đề 2 · ... / Seed: 101 · ...") and 2 solution articles; no
   status text, "Đang chuẩn bị đề" never in the page, `generate:start` 0, `generate:progress` 0.
   Evidence: `shots/file-vi-item1-print-dialog.png`, `shots/file-vi-item1-print-media.png`.
2. Both puzzles with their seeds in the text.
   Result: pass. Headers `#1,Sudoku Cổ điển 9x9,Dễ,202` and `#2,Sudoku Cổ điển 9x9,Dễ,101` (Vietnamese variant and
   level names, no English names), each with its grid. Evidence: `shots/file-vi-item2-export.png`.
3. Player opens with both, the one on screen active, no progress.
   Result: pass. Play dialog intro exactly "Trình chơi nhận mọi đề trong danh sách, đúng như khi lưu; chỉ mục do
   phiên bản cũ hơn lưu mới được tạo lại trước, việc này có thể mất một lúc." and status "Đã sẵn sàng. Số đề sẽ gửi:
   2. Đề đang xem sẽ được mở trước."; no progress text, `generate:start` 0; the "Mở trình chơi" button opened
   `../player/index.html#puzzle=...&active=1`; the new tab shows the puzzle on screen (seed 202, same givens) with 2
   list entries; no page errors. The player itself came up in English (it keeps its own language setting; the
   generator's language is not passed). Evidence: `shots/file-vi-item3-play-dialog.png`,
   `shots/file-vi-item3-generator.png`, `shots/file-vi-item3-player.png`.

## Vietnamese, `http://localhost:8080/generator/index.html`

1. No progress ("Đang chuẩn bị đề …" never shows), both puzzles printed.
   Result: pass (print preview itself: for the owner). Same as the Vietnamese file:// run: `window.print` (stub)
   called once, 28 ms after the click; 2 puzzle articles ("Đề 1 ... Seed: 202", "Đề 2 ... Seed: 101") and 2
   solution articles; no status text, no "Đang chuẩn bị đề", `generate:start` 0, `generate:progress` 0.
   Evidence: `shots/http-vi-item1-print-dialog.png`, `shots/http-vi-item1-print-media.png`.
2. Both puzzles with their seeds in the text.
   Result: pass. Headers `#1,Sudoku Cổ điển 9x9,Dễ,202` and `#2,Sudoku Cổ điển 9x9,Dễ,101`.
   Evidence: `shots/http-vi-item2-export.png`.
3. Player opens with both, the one on screen active, no progress.
   Result: pass. Intro and status exactly as in the Vietnamese file:// run, no progress text, `generate:start` 0;
   `&active=1`; the new tab `http://localhost:8080/player/index.html` shows the puzzle on screen (seed 202, same
   givens) with 2 list entries; no page errors (player in English, as above). Evidence:
   `shots/http-vi-item3-play-dialog.png`, `shots/http-vi-item3-generator.png`, `shots/http-vi-item3-player.png`.
