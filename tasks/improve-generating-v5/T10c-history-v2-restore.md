# T10c: History v2: restore without regeneration, notes and guides

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (history v2: restore, notes), §4.10, §6.1 B-2, §6.2 T-8, T-13 (Q-IG5-1 (a), IG-S-Q01) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T10b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

Selecting a saved puzzle in the history opens exactly that puzzle at once, without generating anything, with the
replay of its solution, structure and finished puzzle. Only an old recipe entry is generated again, and its note now
says that the current generator and rating model are used. Users see one new title and two clearer texts, in English
and Vietnamese.

## Authority and fixed points

- Plan §4.5 "Restore": through `app.showResult` as a stored or imported snapshot, never by `generate` or the
  cache-hit recovery, never `fromCache: true`; with no dig log, the existing unavailable-record replay; omitted
  timings and work stay unavailable. "History v2": the earlier-version note shows for a recipe whose rating version
  is absent or smaller (T18a extends it to every recipe). §4.10 texts (exact, below). §6.1 B-2.
- Pack-author rulings: after `showResult` the panel calls `app.markTraceUnavailable()`; a stored entry that cannot be
  restored is removed from the list without a message; a recipe that is opened and comes back as a stored entry is
  replaced in place (`replaces`), as a recipe is today.
- Must not change: the texts other than the three of step 5; `app.js`, `cache.js`, `export.js`; the recipe path.

## Scope

- **Change:** `generator/js/ui/history.js` (`createList`'s `add`; `createController`'s `madeEarlier`, `open`,
  `item`, `onResult`, `:284-414`; the locale fragment `:456-491`); `generator/tests/suites/history.test.js` (the
  constants `:413-421`, the helper `startPanel` `:476-514`, a new `describe`); `USERGUIDE.md`, `USERGUIDE.vn.md`,
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md` (step 7).
- **Create:** `H/evidence/T10c/` (including `manual-check.md`, step 8).
- **Allowlist** (`SCOPE`): `generator/js/ui/history.js,generator/tests/suites/history.test.js,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T10c/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/ui/app.js generator/js/ui/cache.js generator/js/ui/export.js generator/js/engine generator/js/worker core player generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `createList().add(entry, opts)`: new option `opts.replaces` (an id). When it is a string found in the list, the
   new item takes that index; the replaced entry and any other entry with the new item's id are removed. Without it,
   today's behaviour.
2. `madeEarlier(entry)`: `return false` for a stored entry (`entry.kind === 'stored'`); else today's rule.
3. `open(entry)`: for a stored entry: `let result = null; try { result = restore(entry); } catch (err) {
   result = null; }`; when null: `entries = list.remove(entry.id); render(); return;`; else
   `if (app.showResult(result)) { if (typeof app.markTraceUnavailable === 'function') app.markTraceUnavailable();
   currentId = entry.id; render(); }`. A recipe: today's code (`app.generate(overridesOf(entry))`).
4. `item(entry)`: the button title is `t('history.open.stored.title')` for a stored entry; a recipe keeps
   `t(earlier ? 'history.item.earlier.title' : 'history.open.title')`. `onResult(payload)`: unchanged for an imported
   payload; for a generated one,
   `const opened = opening === null ? null : entries.find(function (e) { return e.id === opening; }) || null;`
   and, when `opened !== null && opened.id !== entry.id && sameRecipe(opened, entry)`,
   `entries = list.add(entry, { touch: false, replaces: opened.id })`; otherwise today's
   `list.add(entry, { touch: opening !== entry.id })`. New private `sameRecipe(recipe, entry)`: `const asked = {};`,
   for each `name` of `['symmetry', 'digOrder', 'maxAttempts']`
   `asked[name] = recipe[name] !== undefined && recipe[name] !== null ? recipe[name] : entry[name];`, then
   `return recipeId(Object.assign({}, recipe, asked)) === recipeId(entry);` (a field the opened recipe never recorded
   was filled by `app.generate` from the current settings, so it matches any value; ruling on the browser check,
   item 4: a recipe without those fields was added again instead of being replaced).
5. Texts of the history fragment (exact):
   - `history.item.earlier` EN "Made by an earlier version; selecting this entry generates the puzzle again with the
     current generator and rating model." VI "Do phiên bản cũ hơn tạo; chọn mục này sẽ tạo lại đề bằng trình sinh đề
     và mô hình tính điểm hiện tại."
   - `history.item.earlier.title` EN "This entry stores the seed and settings, not the puzzle. Generating it again
     uses the current generator and rating model, so the puzzle, difficulty level or score may change. A compatible
     cached result may be reused." VI "Mục này lưu seed và các tùy chọn, không lưu đề. Khi tạo lại, trình sinh đề và
     mô hình tính điểm hiện tại được dùng, nên đề, mức độ khó hoặc điểm có thể thay đổi. Có thể dùng lại kết quả
     trong bộ nhớ đệm nếu còn phù hợp."
   - new `history.open.stored.title` EN "Open this saved puzzle" VI "Mở đề đã lưu này".
6. Tests: in `history.test.js` the four constants `EN_NOTE`, `EN_TITLE`, `VI_NOTE`, `VI_TITLE` (`:413-421`) become
   the texts of step 5 (no other existing assertion changes); `startPanel(options)` gains `options.stored` (entries
   made by `H.entryOf`, written without `id` as `{ version: 2, entries }` under `H.STORAGE_KEY`; a panel is started
   with `saved` or with `stored`, never both), an app double with
   `showResult` (pushes its argument to `shown`, returns true) and `markTraceUnavailable` (counts, returns true), and
   the panel fields `shown` and `unavailable()`. New `describe('history: a stored puzzle opens as it was saved
   (T10c)', ...)` with the Tests table.
7. Documents:
   - `USERGUIDE.md`, "Rating version compatibility": the two sentences from "The history keeps only the recipe" to
     "with the current rating model." become: "The history now keeps the puzzles themselves: an entry saved since
     this version opens exactly the puzzle it saved, without generating it again; its replay shows the solution, the
     structure and the finished puzzle, but not the original step-by-step generation record. An entry saved by an
     older version keeps only its recipe (seed and settings): if it does not say which rating version made it, or
     was made by an earlier one, it carries the note "Made by an earlier version", because selecting it generates the
     puzzle again with the current generator and rating model." `USERGUIDE.vn.md`, "Tương thích giữa các phiên bản
     tính điểm": the sentence from "Lịch sử chỉ giữ công thức" to "hiện tại." becomes: "Giờ đây lịch sử giữ chính
     các đề: một mục được lưu từ phiên bản này mở đúng đề nó đã lưu mà không tạo lại; phần phát lại của nó cho thấy
     lời giải, cấu trúc và đề hoàn chỉnh, nhưng không có bản ghi từng bước của lần tạo đề ban đầu. Một mục do phiên
     bản cũ hơn lưu chỉ giữ công thức (seed và tùy chọn): nếu nó không ghi phiên bản tính điểm nào đã tạo ra nó, hoặc
     do một phiên bản cũ hơn tạo, nó có ghi chú "Do phiên bản cũ hơn tạo", vì chọn nó sẽ tạo lại đề bằng trình sinh
     đề và mô hình tính điểm hiện tại."
   - `USERGUIDE.md`, bullet "Generated puzzles list": "(the puzzle is generated again ... may give a different
     puzzle)" becomes "(a puzzle saved by this version opens as it was saved, without being generated again; an
     entry saved by an older version is generated again from its seed and settings with the current generator and
     rating model, says "Made by an earlier version" and may give a different puzzle)"; `USERGUIDE.vn.md`, bullet
     "Danh sách các đề đã tạo": "(đề được tạo lại ... có thể cho ra một đề khác)" becomes "(đề do phiên bản này lưu
     được mở đúng như khi lưu, không tạo lại; mục do phiên bản cũ hơn lưu được tạo lại từ seed và tùy chọn của nó
     bằng trình sinh đề và mô hình tính điểm hiện tại, ghi "Do phiên bản cũ hơn tạo" và có thể cho ra một đề khác)".
   - `USERGUIDE.md`: "A puzzle that is opened again from the history list, rebuilt from a cached copy or exported
     again is generated" becomes "A puzzle that is generated again from an older history entry (to open, print or
     export it) or rebuilt from a cached copy is generated"; `USERGUIDE.vn.md`: "Một đề được mở lại từ danh sách
     lịch sử, dựng lại từ bản sao trong cache hoặc xuất lại sẽ được tạo" becomes "Một đề được tạo lại từ một mục
     lịch sử cũ (để mở, in hay xuất) hoặc dựng lại từ bản sao trong cache sẽ được tạo".
   - `DEVELOPERGUIDE.md`, "Puzzle history": the sentence beginning "picking an entry writes its configuration" up to
     "are not re-rated." becomes "picking a stored puzzle shows it through `SG.app.showResult` as an imported puzzle
     (never generated, never served from or written to the cache) with the replay of `SG.app.markTraceUnavailable()`
     (solution, structure and finished puzzle); picking a recipe writes its configuration to the form and generates
     it again with the current generator and rating model (the cache serves a compatible result at once), and the
     new result replaces the recipe in place. A recipe stores no puzzle, so it may give another puzzle, and its
     stored level and score are not re-rated."; the quoted note becomes the text of step 5 and, after "as the title
     of its button", add "; a stored puzzle shows no such line and its button says "Open this saved puzzle"".
     `DEVELOPERGUIDE.vn.md`, "Lịch sử các đề": the same two changes in Vietnamese: "chọn một đề đã lưu sẽ hiện nó
     qua `SG.app.showResult` như một đề được nhập (không bao giờ tạo lại, không bao giờ lấy từ hay ghi vào bộ nhớ
     đệm) với phần phát lại của `SG.app.markTraceUnavailable()` (lời giải, cấu trúc và đề hoàn chỉnh); chọn một
     công thức sẽ ghi cấu hình của nó vào biểu mẫu và tạo lại đề bằng trình sinh đề và mô hình tính điểm hiện tại
     (bộ nhớ đệm trả ngay một kết quả phù hợp nếu có), và kết quả mới thay công thức tại chỗ. Một công thức không
     lưu đề, nên có thể cho ra một đề khác, và mức cùng điểm đã lưu của nó không được tính lại."; the quoted note
     becomes the Vietnamese text of step 5, then "; một đề đã lưu không có dòng đó và nút của nó ghi "Mở đề đã lưu
     này"".
   - `generator/design.md`, the "Puzzle history" paragraph (`:1369`): add after its first sentence "Since
     improve-generating-v5 a stored entry keeps its puzzle and opens through `SG.app.showResult` without
     regeneration; only a recipe (an entry of the version-1 store) is generated again."
8. Manual check (plan B-2), prepared by the developer and carried out by the orchestrator or the owner (a developer
   agent has no browser): write `H/evidence/T10c/manual-check.md` with this list and an empty "Result:" line under
   each item, for English and Vietnamese, once from `file:///Q:/git/sudoku/generator/index.html` and once from a
   server started at the repository root (`python -m http.server 8080` in `Q:\git\sudoku`, page
   `http://localhost:8080/generator/index.html`): (1) generate classic9 Easy, then another puzzle, then select the
   first entry: the same puzzle appears at once, with no generation progress; (2) its replay offers only the
   solution, the structure (only on a board that has one, cages or signs: `replay.js:216`, `:806`; none on classic9)
   and the finished puzzle; (3) its button title is "Open this saved puzzle" / "Mở đề đã lưu
   này"; (4) an entry of an older list (put `{"version":1,"entries":[{"variantId":"classic9","requested":"easy",
   "level":"easy","seed":"7","clues":30,"score":100,"variantOptions":{}}]}` under `sg.history.v1` in a fresh
   profile) shows the note of step 5, is generated again when selected, and is replaced in place by the stored
   puzzle (the list keeps one entry, without the note).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `selecting a stored puzzle shows it without generating` | `stored: [H.entryOf(realResult('classic9', 'easy', 3))]`, click its open button | `generated` empty; `shown` 1 result with the same givens; `unavailable()` 1; the row's button `aria-current` `'true'` |
| same | `a stored puzzle has no earlier-version note and its own title` | the same panel; then `SG.i18n.setLocale('vi')` and `handlers.locale()` | `noteOf(row)` null; title `'Open this saved puzzle'`, then `'Mở đề đã lưu này'` |
| same | `a recipe is generated again and shows the new note` | `saved: [legacy('1')]`, current 3, click | the note text `EN_NOTE`; `generated` 1 |
| same | `an opened recipe that comes back stored is replaced in place` | `saved: [legacy('1'), legacy('2')]`; click the second; `handlers.result({ result: r2 })` with `r2 = SG.pipeline.run({ variantId: 'classic9', difficulty: 'hard', seed: 2, symmetry: 'rotational180', digOrder: 'random', maxAttempts: 8, trace: 'off' }, null)` | 2 rows; the second is stored, its seed `'2'` |
| same | `an opened recipe without its default fields is replaced in place` | `saved: [{ variantId: 'classic9', requested: 'easy', level: 'easy', seed: '7', clues: 30, score: 100, variantOptions: {} }]` (no `symmetry`, `digOrder`, `maxAttempts`); click it; `handlers.result({ result: r7 })` with `r7 = SG.pipeline.run({ variantId: 'classic9', difficulty: 'easy', seed: 7, trace: 'off' }, null)` | 1 row: stored, seed `'7'`, `noteOf(row)` null |
| same | `a result of another request does not replace the opened recipe` | the same saved entry; click it; `handlers.result({ result: r8 })`, `r8` as `r7` with `seed: 8` | 2 rows: first the stored seed `'8'`, then the recipe seed `'7'` with its note |
| same | `a stored entry that cannot be restored is removed` | `stored: [H.entryOf(Object.assign({}, r, { solution: wrong }))]` (`wrong` = the solution with cells 0 and 1 swapped); click | no row left; `generated` and `shown` empty |
| `generator/tests/suites/i18n.test.js` (existing checks) | every key in both languages | the fragment | green, unchanged |

## Documentation

Step 7 (both guides in both languages, `generator/design.md`); step 8's record.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T10c` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T10c` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than the four constants of step 6 fails, if `app.showResult` turns out
  to write the cache or start a regeneration for a stored result, or if `E0` or `H520` differs.
- Stop after the gates and hand the checklist of step 8 to the orchestrator; the task is accepted when its results
  are recorded there (a failed item is a `QUESTION:`).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10c-B01 | A saved puzzle opens as stored, without regeneration, with its solution, structure and final puzzle replay | the tests; the manual check | `H/evidence/T10c/qt.txt`, `manual-check.md` |
| T10c-B02 | An older entry regenerates and shows the new note; texts in English and Vietnamese | the tests; `i18n` | `qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10c-T01 | Restore through `showResult`, never `generate`, never the cache | the tests; review of the diff | `qt.txt`, the diff |
| T10c-T02 | Both guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T10c-T03 | Every locked command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T10c/runs.txt` |

## Checklist

The developer confirms every item in the final report:

- [ ] Every step done; nothing outside the scope changed (guard command output)
- [ ] Tests added and green; the full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report

The developer's reply: start and end times; files changed; gate results with numbers; each AC row with its
evidence; questions and rulings; deviations; named items for later.

## Execution log

Filled by the orchestrator, not by the developer.

| Field | Value |
|---|---|
| Start, end, duration | 2026-11-28 00:27 to 06:20 +07:00, 5 h 53 min wall, of which about 4 h 40 min waiting for the owner overnight (developer's own: 00:27 to 00:57, fix round 01:23 to 01:34) |
| Waiting for rulings | about 4 h 50 min (pack author's fix rule 01:17 to 01:22; owner's answer to Q-IG5-9 01:25 to 06:07) |
| Agent id, model | `d5569498-6aad-461b-b460-2df399c0dc5c`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 63 calls; 7,683,518 input, 47,667 output, 7,335,455 cache-read (developer). Browser-check helper `69d20cec-3a94-41ad-b768-01f0bcae90cf`: 42 calls; 3,691,424 input, 44,286 output, 3,508,824 cache-read, 125.02 AI credits |
| AI credits | 208.03 |
| Questions and rulings | No developer `QUESTION:`. Deviations accepted by SA-Opus (old quoted texts in `design.md` and the `SG.history` row of both developer guides updated; N-9 extended). B-2 browser check (headless Edge by an orchestrator helper, accepted by SA-Opus with conditions): first run item 4 FAIL x4 (older entry added on top instead of replaced in place); SA-Opus gave the fix rule (`6535a8cf`), item 2 settled by TD-7. The fix needed a quick-set re-run: owner question Q-IG5-9, answered (a) (reserve of five, `ae8f7ff2`, `327736d2`) |
| Fix rounds | 1 (in-place replacement via `sameRecipe`, two tests) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 48 paths`; `VERIFY-T10c-E0-T10c-cmp` `E0 EQUAL 55 keys`; `VERIFY-T10c-H520-T10c-merge` all 520 unchanged; `VERIFY-G/P-T10c` before the fix 0 failed (kept as `verify-qs-prefix1-*`); quick-set reserve use 1 on the fixed tree: Generator 8 shards 0 failed (2439, 59, 159, 108, 1801, 75, 160, 70), 480.3 s; Player 3002 passed, 109.7 s; B-2 browser check 16 of 16 pass after the fix (`manual-check.md`, `browser-check.txt`, `shots/`), no page errors; FMT ok |
| Commit | the commit "improve-generating-v5 T10c: History v2: restore without regeneration, notes and guides" |
| Issues and named items | N-9 extended. Allowance: E0-T10c 555.2 s of 1,280; H520-T10c 276.1 of 750; quick-set reserve 590 of 5,500 (use 1 of 5) |
