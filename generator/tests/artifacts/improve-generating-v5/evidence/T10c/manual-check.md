# T10c manual check (plan B-2)

Prepared by the developer (no browser available to a developer agent); to be carried out by the orchestrator or the
owner. Fill the "Result:" line under each item (pass, or what was seen). A failed item is a `QUESTION:`.

Run the list four times: in English and in Vietnamese (the language switch of the page, or `?lang=vi`), once from
`file:///Q:/git/sudoku/generator/index.html` and once from a server started at the repository root
(`python -m http.server 8080` in `Q:\git\sudoku`), page `http://localhost:8080/generator/index.html`. Use a fresh
profile (or clear `sg.history.v1`, `sg.history.v2` and `sg.cache.v1` in the browser's storage) before each run.

Items:

1. Generate classic9 Easy, then another puzzle (for example classic9 Normal, or another seed), then select the first
   entry in the history list: the same puzzle appears at once, with no generation progress.
2. Its replay offers only the solution, the structure and the finished puzzle (no step-by-step generation record).
3. Its button title (hover, or the accessible name) is "Open this saved puzzle" in English, "Mở đề đã lưu này" in
   Vietnamese, and the entry shows no "Made by an earlier version" line.
4. An entry of an older list: in a fresh profile put
   `{"version":1,"entries":[{"variantId":"classic9","requested":"easy","level":"easy","seed":"7","clues":30,"score":100,"variantOptions":{}}]}`
   under `sg.history.v1` (the browser's storage editor, then reload the page). The entry shows the note
   English: "Made by an earlier version; selecting this entry generates the puzzle again with the current generator
   and rating model." Vietnamese: "Do phiên bản cũ hơn tạo; chọn mục này sẽ tạo lại đề bằng trình sinh đề và mô hình
   tính điểm hiện tại."; its button title is, in English, "This entry stores the seed and settings, not the puzzle.
   Generating it again uses the current generator and rating model, so the puzzle, difficulty level or score may
   change. A compatible cached result may be reused.", in Vietnamese, "Mục này lưu seed và các tùy chọn, không lưu
   đề. Khi tạo lại, trình sinh đề và mô hình tính điểm hiện tại được dùng, nên đề, mức độ khó hoặc điểm có thể thay
   đổi. Có thể dùng lại kết quả trong bộ nhớ đệm nếu còn phù hợp."; selecting it generates the puzzle again (the
   progress shows) and the new result replaces that entry in place, which then shows no note.

## English, `file:///Q:/git/sudoku/generator/index.html`

Method of all 16 results: headless Edge over the DevTools protocol, a fresh profile for every run, the page's
language switch / `?lang=vi`, the T10c working tree; script `check.js` (log: `browser-check.txt`, screenshots:
`shots/`). Items 1 to 3: classic9 Easy (A) generated, then classic9 Normal (B), then the entry of A selected; "the
first entry" is read as the first puzzle generated, which is the oldest (last) row of the list, since the list is
newest first. The Result lines state what was read from the DOM.

1. Same puzzle at once, no progress.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). Clicked the `[data-role="open"]` button of A in
   `#history-list`: `SG.app.getResult().result.givens` was A's givens in the same task as the click (7.3 ms);
   `generate:start` 0, `generate:progress` 0, `aria-busy` of `#btn-generate` and `#main` never "true",
   `#btn-cancel` never shown (watched with MutationObservers, 2 s). Screenshot `shots/file-en-item1-opened.png`.
2. Replay: solution, structure and finished puzzle only.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). Steps tab: `#replay-status-text` = "The full
   generation record of this puzzle is not available; the replay shows only the solution, the structure and the
   finished puzzle."; no prepare button (`#btn-prepare-replay` hidden); `#scrubber` max 2: "Step 1 – Full solution",
   "Step 2 – Finished puzzle". The freshly generated A had 7 steps. Classic has no structure step, so none is
   listed. For the owner: confirm that showing no separate "structure" step for classic9 is what you want.
   Screenshot `shots/file-en-item2-replay.png` (board at position Start).
3. Button title "Open this saved puzzle", no earlier-version line.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). The `title` attribute of the entry's open button
   = "Open this saved puzzle" (accessibility tree: description "Open this saved puzzle", name = its text "Classic
   Sudoku 9×9 Easy: score 100, seed ..."); no `[data-role="earlier"]` line, and the list text has no "earlier
   version". Screenshot `shots/file-en-item3-list.png`.
4. Older list entry: note and title as above, generated again when selected, replaced in place.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28, re-run after fix round 1). Note
   (`[data-role="earlier"]`) and button title identical to the texts above (exact string comparison); selecting the
   entry generated again (`generate:start` 1, busy shown, 597 progress events); the list stayed at 1 entry, the row
   at position 1 was replaced in place (id now `stored|classic9|easy|7|rotational180|random|8||g1|r3|canonical|...`,
   "Easy: score 103, seed 7", title "Open this saved puzzle", no note). Also with two older entries: still 2 rows,
   the selected row (position 2) replaced, the other row untouched. A result of another request does not replace the
   opened recipe: with seed 99 generated while the older row was still being opened, and again after it finished,
   the list had 2 rows, the seed-7 row kept and a seed-99 row added. Screenshots `shots/fix1-file-en-item4-before.png`,
   `shots/fix1-file-en-item4-after.png`, `shots/fix1-file-en-item4b-after.png`, `shots/fix1-file-en-other-during.png`,
   `shots/fix1-file-en-other-after.png`.
   First run (before fix round 1): FAIL (headless Edge, orchestrator helper, 2026-11-28): not replaced in place. After the reload the entry
   `classic9|easy|7||||` showed the note and the title exactly as written above. Selecting it generated again
   (`generate:start` 1, busy shown, 597 progress events) and the new entry has no note and the title "Open this saved
   puzzle" (score 100 -> 103), but the old entry stayed: the list went from 1 to 2 entries (new
   `stored|classic9|easy|7|rotational180|random|8||g1|r3|canonical|43fd36ab4de8d704` on top, old one with its note
   below). Same with two older entries (2 -> 3). Likely cause (history.js `onResult`): the older entry has no
   symmetry, digOrder or maxAttempts, so its recipe key is `classic9|easy|7||||`, while the new result carries the
   page's `rotational180|random|8`; the keys differ, so `replaces` is not used. QUESTION for the pack author.
   Screenshots `shots/file-en-item4-before.png`, `shots/file-en-item4-after.png`, `shots/file-en-item4b-after.png`.

## Vietnamese, `file:///Q:/git/sudoku/generator/index.html`

1. Same puzzle at once, no progress.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). Same method as the English run: A's givens shown in
   the same task as the click (7.2 ms); `generate:start` 0, progress events 0, `aria-busy` never "true", cancel
   never shown. Screenshot `shots/file-vi-item1-opened.png`.
2. Replay: solution, structure and finished puzzle only.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). `#replay-status-text` = "Không có bản ghi đầy đủ
   quá trình tạo đề này; phần phát lại chỉ hiện lời giải, cấu trúc và đề hoàn chỉnh."; `#scrubber` max 2: "Bước 1 –
   Lời giải đầy đủ", "Bước 2 – Đề hoàn chỉnh"; no prepare button. Classic has no structure step. For the owner:
   confirm that no separate "structure" step for classic9 is acceptable. Screenshot
   `shots/file-vi-item2-replay.png`.
3. Button title "Mở đề đã lưu này", no earlier-version line.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). `title` = "Mở đề đã lưu này" (accessibility
   description the same; name "Sudoku Cổ điển 9×9 Dễ: điểm 100, seed ..."); no `[data-role="earlier"]` line, no
   "phiên bản cũ" in the list. Screenshot `shots/file-vi-item3-list.png`.
4. Older list entry: note and title as above, generated again when selected, replaced in place.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28, re-run after fix round 1). Note and button title
   identical to the Vietnamese texts above (exact string comparison); selecting the entry generated again
   (`generate:start` 1, busy shown, 597 progress events); the list stayed at 1 entry, the row replaced in place (new
   title "Mở đề đã lưu này", no note, score 103); with two older entries 2 rows, the selected row (position 2) replaced,
   the other untouched. Screenshots `shots/fix1-file-vi-item4-before.png`, `shots/fix1-file-vi-item4-after.png`,
   `shots/fix1-file-vi-item4b-after.png`.
   First run (before fix round 1): FAIL (headless Edge, orchestrator helper, 2026-11-28): not replaced in place. Note and title matched the
   Vietnamese texts above exactly; selecting generated again (`generate:start` 1, busy shown, 597 progress events),
   the new entry has no note and the title "Mở đề đã lưu này", but the list went from 1 to 2 entries (2 -> 3 with two
   older entries): the older entry and its note stayed. Same cause as the English run. QUESTION for the pack
   author. Screenshots `shots/file-vi-item4-before.png`, `shots/file-vi-item4-after.png`.

## English, `http://localhost:8080/generator/index.html`

(Served by the `serve` helper of `player/tests/browser/lib.js` from the repository root; same method and script.)

1. Same puzzle at once, no progress.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). A's givens shown in the same task as the click
   (6.8 ms); `generate:start` 0, progress events 0, `aria-busy` never "true", cancel never shown. Screenshot
   `shots/http-en-item1-opened.png`.
2. Replay: solution, structure and finished puzzle only.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). Same status text as above; `#scrubber` max 2:
   "Step 1 – Full solution", "Step 2 – Finished puzzle"; no prepare button; classic has no structure step. For the
   owner: confirm that is acceptable. Screenshot `shots/http-en-item2-replay.png`.
3. Button title "Open this saved puzzle", no earlier-version line.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). `title` = "Open this saved puzzle"; no
   `[data-role="earlier"]` line. Screenshot `shots/http-en-item3-list.png`.
4. Older list entry: note and title as above, generated again when selected, replaced in place.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28, re-run after fix round 1). Note and button title
   identical to the English texts above (exact string comparison); selecting the entry generated again
   (`generate:start` 1, busy shown, 597 progress events); the list stayed at 1 entry, the row replaced in place (new
   title "Open this saved puzzle", no note, score 103); with two older entries 2 rows, the selected row (position 2)
   replaced, the other untouched. Screenshots `shots/fix1-http-en-item4-before.png`,
   `shots/fix1-http-en-item4-after.png`.
   First run (before fix round 1): FAIL (headless Edge, orchestrator helper, 2026-11-28): not replaced in place; the same as from `file://`.
   Note and title exact; generated again (`generate:start` 1, busy shown, 597 progress events); new entry without
   note, title "Open this saved puzzle"; but the list went 1 -> 2 (2 -> 3) and the older entry with its note stayed.
   QUESTION for the pack author. Screenshots `shots/http-en-item4-before.png`, `shots/http-en-item4-after.png`.

## Vietnamese, `http://localhost:8080/generator/index.html`

1. Same puzzle at once, no progress.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). A's givens shown in the same task as the click
   (6.1 ms); `generate:start` 0, progress events 0, `aria-busy` never "true", cancel never shown. Screenshot
   `shots/http-vi-item1-opened.png`.
2. Replay: solution, structure and finished puzzle only.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). Same Vietnamese status text as above; `#scrubber`
   max 2: "Bước 1 – Lời giải đầy đủ", "Bước 2 – Đề hoàn chỉnh"; no prepare button; classic has no structure step. For
   the owner: confirm that is acceptable. Screenshot `shots/http-vi-item2-replay.png`.
3. Button title "Mở đề đã lưu này", no earlier-version line.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28). `title` = "Mở đề đã lưu này"; no
   `[data-role="earlier"]` line. Screenshot `shots/http-vi-item3-list.png`.
4. Older list entry: note and title as above, generated again when selected, replaced in place.
   Result: pass (headless Edge, orchestrator helper, 2026-11-28, re-run after fix round 1). Note and button title
   identical to the Vietnamese texts above (exact string comparison); selecting the entry generated again
   (`generate:start` 1, busy shown, 597 progress events); the list stayed at 1 entry, the row replaced in place (new
   title "Mở đề đã lưu này", no note, score 103); with two older entries 2 rows, the selected row (position 2)
   replaced, the other untouched. Screenshots `shots/fix1-http-vi-item4-before.png`,
   `shots/fix1-http-vi-item4-after.png`.
   First run (before fix round 1): FAIL (headless Edge, orchestrator helper, 2026-11-28): not replaced in place; the same as from `file://`.
   Note and title exact; generated again (`generate:start` 1, busy shown, 597 progress events); new entry without
   note, title "Mở đề đã lưu này"; but the list went 1 -> 2 (2 -> 3) and the older entry with its note stayed.
   QUESTION for the pack author. Screenshots `shots/http-vi-item4-before.png`, `shots/http-vi-item4-after.png`.
