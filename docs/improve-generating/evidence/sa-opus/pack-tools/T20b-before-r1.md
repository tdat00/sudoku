# T20b: Time-limited results in history, cache and export; guides

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Deadline", §4.10, §6.1 B-4, §6.2 T-8, T-11, T-13 (Q-IG5-3 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T20a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 10 min (quick suites only) |

## Goal

A puzzle returned at the time limit is saved in the history with a clear note, opens as saved, is never cached, and
never claims its seed in a text, a link or a print. Both guides explain the time limit to users and developers, in
English and Vietnamese.

## Authority and fixed points

- Plan §4.7 "Deadline": a timed result goes to history with `timed: true` and the note `history.item.timed`, is never
  written to the cache and never exported as its seed's canonical result; §4.10 (the text, step 2); §6.1 B-4; §6.2
  T-8 (identical-content timed versus canonical entries; timed Player re-share), T-13.
- What already holds: T10b stores `mode: 'timed'` and keeps timed and canonical copies apart; T09b refuses a timed
  result in the cache; T11 drops the seed claim of a timed puzzle; T12 keeps `timed` through the Player. This task
  adds the note and the documents, and the tests that join them.
- Must not change: the engine, the worker client, the texts other than the new one.

## Scope

- **Change:** `generator/js/ui/history.js` (`item`, the locale fragment); `generator/tests/suites/history.test.js`
  (new cases); `USERGUIDE.md`, `USERGUIDE.vn.md` ("Generator features"), `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`
  ("Worker and fallback" / "Worker và phương án dự phòng"), `generator/design.md` §9.1.
- **Create:** `H/evidence/T20b/`.
- **Do not change:** `generator/js/engine/**`, `generator/js/worker/**`, `cache.js`, `export.js`, `core/`,
  `player/js`. Guard:
  `GUARD-HEAD generator/js/engine generator/js/worker generator/js/ui/cache.js generator/js/ui/export.js core player/js`
  → empty.

## Steps

1. `item(entry)`: for a stored entry with `mode === 'timed'`, add after the meta line
   `make(doc, 'span', { class: 'history-item__meta history-item__note', 'data-role': 'timed', text:
   t('history.item.timed') })`.
2. Text (exact), in the history fragment: EN `'history.item.timed': 'Returned at the time limit; its seed may not
   give this puzzle again.'`; VI `'history.item.timed': 'Được trả về khi hết thời gian; seed của đề có thể không tạo
   lại đúng đề này.'`.
3. Tests of the Tests table (the panel helper of T10c with `options.stored`).
4. Documents:
   - `USERGUIDE.md`, "Generator features", after the bullet "Generated puzzles list": "- **Time limit** — a puzzle
     request has 120 seconds, counted from the moment you press Generate (waiting included, also when the page runs
     without a worker). When the limit is reached and a fully checked puzzle was already found, the best one is
     shown with the warning "The time limit was reached, so this is the best checked puzzle found so far. Its seed
     may not give this puzzle again."; it is saved in the list with the note "Returned at the time limit; its seed
     may not give this puzzle again.", never cached, and its seed is left out of the text export, the Play link and
     the print. Without such a puzzle the request fails as before." `USERGUIDE.vn.md`, after "Danh sách các đề đã
     tạo": "- **Giới hạn thời gian** — mỗi lần tạo đề có 120 giây, tính từ lúc bạn bấm Tạo đề (kể cả thời gian chờ,
     cả khi trang chạy không có worker). Khi hết thời gian mà đã tìm được một đề được kiểm tra đầy đủ, đề tốt nhất
     sẽ hiện ra kèm cảnh báo "Đã hết thời gian nên đây là đề tốt nhất đã được kiểm tra tìm được đến lúc này. Seed của
     đề có thể không tạo lại đúng đề này."; đề đó được lưu vào danh sách với ghi chú "Được trả về khi hết thời gian;
     seed của đề có thể không tạo lại đúng đề này.", không bao giờ được lưu vào bộ nhớ đệm, và seed của nó bị bỏ khỏi
     văn bản xuất, liên kết Chơi và bản in. Nếu chưa có đề nào như vậy thì lần tạo đề thất bại như trước."
   - `DEVELOPERGUIDE.md`, "Worker and fallback", at its end: "The guard of a request (`budgetMs`, 120,000 ms) is its
     wall time from the accepted `generate` call, readiness and waiting included, in both modes (improve-generating-v5;
     it used to be active time). At the guard the client latches: with a validated checkpoint it returns that result
     with `timed: true` and the warning `generation.timed`, otherwise the request fails with `budget.exceeded`;
     nothing that arrives later replaces the answer. In main-thread mode a piece that cannot be cut (one full grid,
     one rating) observes the guard only at its next slice boundary. A timed result is saved in the history (its own
     entry, `mode: 'timed'`), never cached, and exported without a seed claim." `DEVELOPERGUIDE.vn.md`, "Worker và
     phương án dự phòng", at its end: "Giới hạn của một lần tạo đề (`budgetMs`, 120.000 ms) là thời gian thực tính từ
     lúc lời gọi `generate` được nhận, kể cả thời gian chuẩn bị và chờ, ở cả hai chế độ (improve-generating-v5;
     trước đây là thời gian chạy thực sự). Khi chạm giới hạn, client chốt kết quả: nếu có một điểm kiểm tra đã được
     xác thực, nó trả về kết quả đó với `timed: true` và cảnh báo `generation.timed`, nếu không lần tạo đề thất bại
     với `budget.exceeded`; không gì đến sau đó thay được câu trả lời. Ở chế độ luồng chính, một phần việc không cắt
     được (một lưới đầy đủ, một lần chấm điểm) chỉ nhận ra giới hạn ở ranh giới lát kế tiếp. Một kết quả trả về khi
     hết thời gian được lưu vào lịch sử (mục riêng, `mode: 'timed'`), không bao giờ vào bộ nhớ đệm, và được xuất mà
     không kèm seed."
   - `generator/design.md` §9.1: after the budget table, "Since improve-generating-v5 a budget is the request's wall
     time; at the guard the best validated checkpoint is returned as a time-limited result (§9.3)."

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `a time-limited entry shows its note in both languages` | `stored: [H.entryOf(Object.assign({}, r, { timed: true, warnings: ['generation.timed'] }))]` | a `data-role="timed"` line with the English text; after the locale change, the Vietnamese one; no earlier-version note |
| same | `a timed entry opens as saved, still timed` | click its button | `shown[0].timed` true and its `warnings[0]` `'generation.timed'` |
| same | `the canonical and the timed copy of one puzzle are two rows` | both entries stored | 2 rows; only the timed one has the note |

## Documentation

Step 4 (both guides in both languages, design).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,worker,i18n,help,ui-contract` | generator | `0 failed` | 20 min |
| `QT-P importer,help` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop and report if any quick assertion fails that this task did not add.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20b-B01 | A time-limited puzzle is saved with its note, opens as saved and never claims its seed | the tests (with T11's and T20a's) | `H/evidence/T20b/qt.txt` |
| T20b-B02 | Users and developers can read how the time limit works, in both languages | the guides; `help` green | the diff |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20b-T01 | Timed and canonical copies distinct; the note only on timed entries | the tests | `qt.txt` |
| T20b-T02 | Text in both languages; `i18n` and `help` green | `QT-G i18n,help` | `qt.txt` |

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
| Start, end, duration | |
| Waiting for rulings | |
| Agent id, model | |
| Calls; input, output and cache-read tokens | |
| AI credits | |
| Questions and rulings | |
| Fix rounds | |
| Gates re-run by the orchestrator | |
| Commit | |
| Issues and named items | |
