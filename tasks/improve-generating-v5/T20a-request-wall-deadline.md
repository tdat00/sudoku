# T20a: Request-wall deadline and the time-limited result

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Deadline", "Clock policy", §4.10, §6.1 B-4, §6.2 T-11, T-13 (Q-IG5-3 (a), IG-S-Q02 as extended) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T19b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 10 min (quick suites only) |

## Goal

A request that reaches the 120 s guard no longer fails when a checked puzzle was already found: the page shows the
best one, says that the time limit was reached and that its seed may not give it again. Without such a puzzle the
request fails as today. The guard counts the request's real elapsed time, in the worker and the main-thread modes,
and both guides say so in English and Vietnamese.

## Authority and fixed points

- Plan §4.7 "Deadline": the request starts at the accepted `generate` call (readiness and startup included); at the
  request-wall 120 s guard the coordinator latches, stops the worker and returns the best received checkpoint by the
  comparator, with `timed: true` and the warning `generation.timed`, plus the checkpoint's own warnings (T19a);
  without a checkpoint the request fails as today (`error.budget.exceeded`); cancellation stays a cancellation, a
  non-time error stays an error, never a timed success; nothing received after the latch replaces the answer; a
  non-preemptible main-thread piece observes the deadline at its next safe boundary (a documented limitation).
  "Clock policy": the request-wall deadline in the single-worker and main-thread modes too (Q-IG5-3 (a)). §4.10 (the
  text, step 6). §6.2 T-11, T-13. AGENTS.md: the behaviour-changing task updates both guides in both languages.
- Pack-author rulings (review 1, findings 18 and 23): `opt.budgetMs` stays the worker's and the main lane's own
  active budget, unchanged (`worker-client.js:434`, `:468`; no grace is added); the client's request timer is the
  primary deadline; injectable `setTimer(fn, ms)` / `clearTimer(id)` options (defaults `root.setTimeout`,
  `root.clearTimeout`) give the fake-clock tests; `generation.timed` is put first in `warnings`; the run is stopped
  without the public `cancel()`.
- Must not change: the search, the replay jobs, the cache, the history (T20b), the protocol budget sent to the worker
  (the assertion `worker.test.js:955` stays), any other text.

## Scope

- **Change:** `generator/js/worker/worker-client.js` (header `:1-33`; `create`'s options `:189-203`; `settle`
  `:221-228`; `onWorkerMessage` `:319-354`; `runInWorker` `:444-464`; `runInMain` `:466-520`; `generate` `:715-737`;
  `dispose`); `generator/js/ui/locale.en.js`, `generator/js/ui/locale.vi.js` (one key); `generator/tests/suites/worker.test.js`
  (the replaced test of step 7 and a new `describe`); `USERGUIDE.md`, `USERGUIDE.vn.md`, `DEVELOPERGUIDE.md`,
  `DEVELOPERGUIDE.vn.md`, `generator/design.md` (§9.1, §9.3, §13.10; step 8).
- **Create:** `H/evidence/T20a/`.
- **Allowlist** (`SCOPE`): `generator/js/worker/worker-client.js,generator/js/ui/locale.en.js,generator/js/ui/locale.vi.js,generator/tests/suites/worker.test.js,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T20a/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/engine generator/js/worker/gen.worker.js generator/js/ui/history.js generator/js/ui/cache.js generator/js/ui/export.js core player generator/tests/fixtures`
  → empty.

## Steps

1. Options: `setTimer` and `clearTimer` (functions; defaults `root.setTimeout` and `root.clearTimeout`).
   `generate(config, onEvent)`: the run record gains `startedAt = opt.now()` (at the accepted call, before
   readiness), `deadline = startedAt + opt.budgetMs`, `latched = false` and `timer = opt.setTimer(function () {
   onDeadline(s); }, opt.budgetMs)`. `settle` clears the run's timer (`opt.clearTimer`) on every settlement; a
   replacement (a new `generate` settles the old run through `cancel()`) and `dispose` therefore clear it too.
2. `onDeadline(s)`: nothing when `s.state !== 'running'` or `s.latched`; else `s.latched = true` and stop the work
   without the public `cancel()`: in main mode `s.abort()` (closes the iterator with `steps.return()` and clears the
   pending events) is called explicitly, also before a successful settlement; for a job already sent to the worker,
   `worker.postMessage({ type: 'cancel', session: s.id })` and `armKill()`; a job not yet sent is never dispatched
   (`runInWorker` and `startWaiting` send only a run that is `current` and `running`). Then, with `s.checkpoint`
   (T19b): `settle(s, true, Object.assign({}, s.checkpoint.result, { timed: true, warnings:
   ['generation.timed'].concat(s.checkpoint.result.warnings) }))` (`exact` is the checkpoint's, unchanged);
   without one: `settle(s, false, new SG.errors.GenerationError('budget.exceeded', { reason: 'time' }))`.
3. Messages of the current run (`onWorkerMessage`), in this order: (a) when `s.latched` or `s.state !== 'running'`,
   nothing but the bookkeeping of today (a terminal `'done'`, `'error'` or `'cancelled'` of the busy session still
   calls `workerFree()`, which clears the kill timer and starts a waiting run); (b) an `'error'` whose code is not
   `budget.exceeded` or whose `i18nArgs.reason` is not `'time'` rejects with it, as today, even with a checkpoint;
   (c) when `opt.now() >= s.deadline` (a timer that has not fired yet), `onDeadline(s)` and the message is ignored
   (a time `budget.exceeded` error is then the deadline, never a failure on its own while a checkpoint exists);
   (d) otherwise as today (`'done'` resolves, `'checkpoint'` is considered, `'events'` delivered). A time
   `budget.exceeded` error that arrives before `s.deadline` rejects with it.
4. Main lane (`runInMain`): before each slice and after each `steps.next()` loop, `if (opt.now() >= s.deadline)
   onDeadline(s)` and return; an error thrown by a slice follows rule 3 (b) and (c) (a non-time error rejects; a
   time `budget.exceeded` after the deadline is the deadline). A cancellation by the user (`cancel()` before the
   latch) rejects with `budget.cancelled` as today.
5. Header comment: `budgetMs` is "the request's wall time from the accepted call (the client's deadline,
   improve-generating-v5; the worker and the main lane keep it as their own active budget)"; document the latch,
   the timed result, the message order of step 3 and the main-mode limitation.
6. Text (exact; split with `' +` as the neighbouring keys are, lines at most 110 characters): `locale.en.js`, next to
   `difficulty.approximate`: `'generation.timed': 'The time limit was reached, so this is the best checked puzzle
   found so far. Its seed may not give this puzzle again.'`; `locale.vi.js`, the same place: `'generation.timed':
   'Đã hết thời gian nên đây là đề tốt nhất đã được kiểm tra tìm được đến lúc này. Seed của đề có thể không tạo lại
   đúng đề này.'`.
7. Tests. The one existing assertion this task replaces: in `worker.test.js` the test `the time limit counts active
   time only: a long wait between slices is not charged` (`:1364-1381`) becomes `the request-wall deadline counts a
   wait between slices`: `mainClient({ budgetMs: 5000, now, yieldFn, setTimer, clearTimer })` with a fake clock that
   `yieldFn` moves by 6000 ms, and `SG.pipeline.runSteps` replaced (put back in `finally`) by a generator that yields
   three times without a checkpoint and records whether its `return()` ran; the promise rejects with
   `budget.exceeded`, `i18nArgs.reason` `'time'`, and `return()` ran. The `SG.budget.createClock` tests stay. New
   `describe('worker client: the request-wall deadline (T20a)', ...)` with the Tests table; every case marked
   "both modes" runs once with the suite's fake worker (`makeClient`, `w.say`) and once with `forceMode: 'main'` and
   a replaced `SG.pipeline.runSteps` that calls its `onCheckpoint` option with T19b-valid checkpoints; the fake clock
   is `now`, the timers `setTimer`/`clearTimer`; the 119,000 ms handshake case sets `readyTimeoutMs: 200000` so that
   it tests the deadline, not the readiness fallback.
8. Documents (both guides in both languages, design):
   - `USERGUIDE.md`, "Generator features", after the bullet "Generated puzzles list": "- **Time limit** — a puzzle
     request has 120 seconds, counted from the moment you press Generate (waiting included, also when the page runs
     without a worker). When the limit is reached and a fully checked puzzle was already found, the best one is
     shown with the warning "The time limit was reached, so this is the best checked puzzle found so far. Its seed
     may not give this puzzle again."; it is saved in the list as it is, never cached, and its seed is left out of
     the text export, the Play link and the print. Without such a puzzle the request fails as before." And in "Known
     limitations": "- **The time limit without a worker** (a page opened from a file): a long piece of work, such as
     one complete grid or one rating, cannot be cut, so the limit takes effect after 120 seconds, at the next safe
     boundary, when that piece ends." `USERGUIDE.vn.md`, after "Danh sách các đề đã tạo":
     "- **Giới hạn thời gian** — mỗi lần tạo đề có
     120 giây, tính từ lúc bạn bấm Tạo đề (kể cả thời gian chờ, cả khi trang chạy không có worker). Khi hết thời gian
     mà đã tìm được một đề được kiểm tra đầy đủ, đề tốt nhất sẽ hiện ra kèm cảnh báo "Đã hết thời gian nên đây là đề
     tốt nhất đã được kiểm tra tìm được đến lúc này. Seed của đề có thể không tạo lại đúng đề này."; đề đó được lưu
     vào danh sách đúng như vậy, không bao giờ được lưu vào bộ nhớ đệm, và seed của nó bị bỏ khỏi văn bản xuất, liên
     kết Chơi và bản in. Nếu chưa có đề nào như vậy thì lần tạo đề thất bại như trước." And in "Hạn chế đã biết": "-
     **Giới hạn thời gian khi không có worker** (trang mở từ tệp): một phần việc dài, như một lưới đầy đủ hay một lần
     chấm điểm, không cắt được, nên giới hạn có hiệu lực sau 120 giây, ở ranh giới an toàn kế tiếp, khi phần việc
     đó xong."
   - `DEVELOPERGUIDE.md`, "Worker and fallback", at its end: "The guard of a request (`budgetMs`, 120,000 ms) is its
     wall time from the accepted `generate` call, readiness and waiting included, in both modes (improve-generating-v5;
     it used to be active time; the worker and the main lane keep `budgetMs` as their own active budget). At the
     guard the client latches: with a validated checkpoint it returns that result with `timed: true` and the warning
     `generation.timed` first, otherwise the request fails with `budget.exceeded`; a cancellation or another error
     keeps its outcome, and nothing that arrives later replaces the answer. In main-thread mode a piece that cannot
     be cut (one full grid, one rating) observes the guard only at its next slice boundary. A timed result is saved
     in the history as its own entry (`mode: 'timed'`), never cached, and exported without a seed claim."
     `DEVELOPERGUIDE.vn.md`, "Worker và phương án dự phòng", at its end: "Giới hạn của một lần tạo đề (`budgetMs`,
     120.000 ms) là thời gian thực tính từ lúc lời gọi `generate` được nhận, kể cả thời gian chuẩn bị và chờ, ở cả
     hai chế độ (improve-generating-v5; trước đây là thời gian chạy thực sự; worker và luồng chính vẫn dùng
     `budgetMs` làm giới hạn thời gian chạy của riêng chúng). Khi chạm giới hạn, client chốt kết quả: nếu có một điểm
     kiểm tra đã được xác thực, nó trả về kết quả đó với `timed: true` và cảnh báo `generation.timed` đứng đầu, nếu
     không lần tạo đề thất bại với `budget.exceeded`; việc hủy hay một lỗi khác vẫn giữ kết quả của nó, và không gì
     đến sau đó thay được câu trả lời. Ở chế độ luồng chính, một phần việc không cắt được (một lưới đầy đủ, một lần
     chấm điểm) chỉ nhận ra giới hạn ở ranh giới lát kế tiếp. Một kết quả trả về khi hết thời gian được lưu vào lịch
     sử thành một mục riêng (`mode: 'timed'`), không bao giờ vào bộ nhớ đệm, và được xuất mà không kèm seed."
   - `generator/design.md` §9.1, after the budget table: "The application's separate 120-second generation guard
     counts request wall time (§9.3). This does not change the qualification protocol or the p95 performance-target
     definitions above." §9.3 and §13.10: the latch, the timed result, the message order of step 3 and the main-mode
     limitation, in the words of step 5.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/worker.test.js` | `a checkpoint before the deadline is returned timed (both modes)` | one valid checkpoint with `exact: true`, then the fake clock and the timer at 120,000 ms; again with `exact: false` | resolves; `timed` true; `exact` as the checkpoint's (true, then false); `warnings[0]` `'generation.timed'`; worker mode: the worker gets `'cancel'`; main mode: the stepper's `return()` ran |
| same | `no checkpoint gives the failure (both modes)` | no checkpoint, the deadline | rejects `budget.exceeded`, `reason` `'time'` |
| same | `the best by the comparator, not by arrival (both modes)` | `(1, 1, 3)` keeper and `(1, 0, 4)` sample of equal quality, delivered in this order and then reversed | the sample is returned both times |
| same | `nothing after the latch replaces the answer` | worker mode: after the timed answer, a better checkpoint and a `'done'` | the first answer stays; no cache entry (`SG.cache.stats().count` unchanged when the client runs under `SG.cache.init` on a fake app) |
| same | `cancellation and other errors stay what they are (both modes)` | with a checkpoint kept: `cancel()` before the deadline; an `'error'` `digger.noRatedPuzzle` (main mode: thrown by the stepper); a `budget.exceeded` with `reason: 'nodes'` | rejects `budget.cancelled`; rejects `digger.noRatedPuzzle`; rejects `budget.exceeded` (`reason` `'nodes'`), never timed |
| same | `a time error before the deadline is an error` | worker mode: an `'error'` `budget.exceeded`, `reason: 'time'`, at 60,000 ms with a checkpoint kept | rejects with it |
| same | `a cancel message and the deadline` | worker mode: `cancel()` at 119,999 ms, then the deadline timer | rejects `budget.cancelled` once; the timer is cleared |
| same | `the deadline counts waiting and startup time` | `readyTimeoutMs: 200000`; the handshake answered at 119,000 ms, a checkpoint at 119,500, the deadline at 120,000 | resolves timed at 120,000 |
| same | `a deadline while waiting for readiness prevents the dispatch` | `readyTimeoutMs: 200000`; no pong before 120,000 ms; then the pong | rejects `budget.exceeded`; no `'generate'` message is ever posted |
| same | `the worker is freed by its acknowledgement` | after a timed answer, the worker answers `'cancelled'` (and, in a second case, never answers before `killAfterMs`) | a new `generate` right after is dispatched (after the acknowledgement; in the second case after the kill and a new worker) and resolves |
| same | `the request-wall deadline counts a wait between slices` | step 7 | step 7 |

## Documentation

Step 8 (both guides in both languages, design) and the text of step 6. T20b adds only the history note's wording.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G worker,pipeline,cache,result-view,i18n,help,ui-contract` | generator | `0 failed` | 20 min |
| `QT-P help` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop and report if an existing worker test other than the one of step 7 depends on the active clock in a way this
  task changes (name it; do not rewrite it without a ruling), or if the cache stores a timed result.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20a-B01 | At the 120 s guard a checked puzzle is returned with the warning, otherwise the request fails as today | the tests | `H/evidence/T20a/qt.txt` |
| T20a-B02 | The guard is the request's wall time in every mode; both guides explain it in both languages | the startup, readiness and main-mode tests; `help` | `qt.txt`, the diff |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20a-T01 | One latch; no late replacement; cancellation, node and other errors unchanged; the time-error rule | the tests | `qt.txt` |
| T20a-T02 | The iterator is closed, the worker is cancelled and freed, the timers are cleared; no dispatch after a deadline | the tests | `qt.txt` |
| T20a-T03 | Text in both languages; `i18n` green; a timed result is never cached | `QT-G i18n`; the cache case | `qt.txt` |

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
| Start, end, duration | 2026-11-28 15:28 +07:00 → 16:05 +07:00, 37 min (developer reported 15:28:37–15:50) |
| Waiting for rulings | about 12 min (SA-Opus review of deviations and named items before acceptance, 15:53–16:03) |
| Agent id, model | `361019fa-b0d0-48f3-a05f-2071bf195297`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 74 calls; 9,999,497 input, 65,313 output, 9,801,378 cache-read |
| AI credits | 212.85 |
| Questions and rulings | No QUESTION. Orchestrator asked SA-Opus to rule on the reported deviations and named items: all deviations accepted (timer wrappers; events dropped at the deadline; step 3(c) latch is the intended contract); the guides 120-second sentences, the timed-result consumers and a real worker/pipeline timed case routed to T20b (amendment 160e877c) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 13 paths`; `VERIFY-G-T20a` 8 shards 0 failed (2444, 59, 159, 108, 1857, 75, 169, 70), 491.1 s; `VERIFY-P-T20a` 3014 passed, 110.7 s; FMT ok (no locked families in this task) |
| Commit | the commit "improve-generating-v5 T20a: Request-wall deadline and the time-limited result" |
| Issues and named items | Routed to T20b (160e877c): history entry mode timed; "(see Time limit above)" in both user guides; three cases (result view warning EN/VN without Retry, timed export without timings or seed, real worker and pipeline timed at the deadline). Accepted gap: a real 120 s timer never fires in a test |
