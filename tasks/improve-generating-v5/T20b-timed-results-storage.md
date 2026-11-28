# T20b: Time-limited results in history, cache and export

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Deadline", §4.10, §6.1 B-4, §6.2 T-8, T-11, T-13 (Q-IG5-3 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T20a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h, machine about 10 min (quick suites only) |

## Goal

A puzzle returned at the time limit is saved in the history with a clear note, opens as saved, is never cached, and
never claims its seed in a text, a link or a print. The guides gain the wording of the note in both languages.

## Authority and fixed points

- Plan §4.7 "Deadline": a timed result goes to history with `timed: true` and the note `history.item.timed`, is never
  written to the cache and never exported as its seed's canonical result; §4.10 (the text, step 2); §6.1 B-4; §6.2
  T-8 (identical-content timed versus canonical entries; timed Player re-share), T-13.
- What already holds: T10b stores `mode: 'timed'` and keeps timed and canonical copies apart; T09b refuses a timed
  result in the cache; T11 drops the seed claim of a timed puzzle; T12 keeps `timed` through the Player; T20a
  documents the time limit in both guides. This task adds the note, its wording in the guides (review 1, finding
  23: only the note's wording), and the tests that join them.
- Must not change: the engine, the worker client, the texts other than the new one.

## Scope

- **Change:** `generator/js/ui/history.js` (`item`, the locale fragment); `generator/tests/suites/history.test.js`
  (new cases); `generator/tests/suites/worker.test.js`, `generator/tests/suites/result-view.test.js`,
  `generator/tests/suites/export.test.js` (one new case each, step 5); `USERGUIDE.md`, `USERGUIDE.vn.md`,
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (the note's wording and the two cross-references, step 4).
- **Create:** `H/evidence/T20b/`.
- **Allowlist** (`SCOPE`): `generator/js/ui/history.js,generator/tests/suites/history.test.js,generator/tests/suites/worker.test.js,generator/tests/suites/result-view.test.js,generator/tests/suites/export.test.js,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T20b/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/engine generator/js/worker generator/js/ui/cache.js generator/js/ui/export.js core player/js generator/tests/fixtures`
  → empty.

## Steps

1. `item(entry)`: for a stored entry with `mode === 'timed'`, add after the meta line
   `make(doc, 'span', { class: 'history-item__meta history-item__note', 'data-role': 'timed', text:
   t('history.item.timed') })`.
2. Text (exact), in the history fragment: EN `'history.item.timed': 'Returned at the time limit; its seed may not
   give this puzzle again.'`; VI `'history.item.timed': 'Được trả về khi hết thời gian; seed của đề có thể không tạo
   lại đúng đề này.'`.
3. Tests of the Tests table (the panel helper of T10c with `options.stored`; `r = realResult('classic9', 'easy', 3)`).
4. The note's wording in the guides (the paragraphs of T20a): `USERGUIDE.md`, bullet **Time limit**: "it is saved in
   the list as it is" becomes "it is saved in the list with the note "Returned at the time limit; its seed may not
   give this puzzle again.""; `USERGUIDE.vn.md`, bullet **Giới hạn thời gian**: "đề đó được lưu vào danh sách đúng
   như vậy" becomes "đề đó được lưu vào danh sách với ghi chú "Được trả về khi hết thời gian; seed của đề có thể không
   tạo lại đúng đề này.""; `DEVELOPERGUIDE.md`, "Worker and fallback": "A timed result is saved in the history as its
   own entry (`mode: 'timed'`)" becomes "A timed result is saved in the history as its own entry (`mode: 'timed'`,
   shown with the note `history.item.timed`)"; `DEVELOPERGUIDE.vn.md`, "Worker và phương án dự phòng": "được lưu vào
   lịch sử thành một mục riêng (`mode: 'timed'`)" becomes "được lưu vào lịch sử thành một mục riêng (`mode: 'timed'`,
   hiện kèm ghi chú `history.item.timed`)". Also (ruling on T20a's named items, 2026-11-28): in `USERGUIDE.md` the
   two sentences that end "the page stops a generation after 120 seconds." (bullets **Large boards stop sooner** and
   **The hardest levels are the slowest**) end "the page stops a generation after 120 seconds (see **Time limit**
   above)."; in `USERGUIDE.vn.md` the two that end "trang dừng một lần tạo đề sau 120 giây." (bullets **Bàn lớn dừng
   sớm hơn** and **Các mức khó nhất chậm nhất**) end "trang dừng một lần tạo đề sau 120 giây (xem **Giới hạn thời
   gian** ở trên).". Nothing else in those bullets changes.
5. Three cases that take a result as T20a returns it at the time limit (ruling on T20a's named items and gaps,
   2026-11-28; each passed on the T20a tree, `docs/improve-generating/evidence/sa-opus/t20-timed/`). In
   `worker.test.js`, inside `describe('js/worker/gen.worker.js', ...)`, right before the case `cancel through the
   client in worker mode: rejected at once, the worker stops within a slice`; it runs the real worker file and the
   real pipeline, keeps the client's default timers (armed and cleared through `setTimeout` / `clearTimeout`) and
   moves only the client's clock, so the next message after the first checkpoint meets the deadline:

   ```js
       it('the real worker file and pipeline give their best checkpoint at the request deadline (T20b)',
         function () {
           var clock = 0;
           var client = loopClient({ manual: true, chunkMs: 0, batchMs: 0, now: function () { return clock; } });
           var loop = client.loop;
           var settled = null;
           var before = 0;
           client.generate(cfg({ variantId: 'classic9', difficulty: 'master', seed: 15, trace: 'off' }), null)
             .then(function (r) { settled = { ok: true, value: r }; },
               function (e) { settled = { ok: false, value: e }; });
           return until(function () {
             loop.run(1);
             return loop.ofType('checkpoint').length > 0;
           }, 30000).then(function () {
             before = loop.ofType('checkpoint').length;
             clock = 120000;
             return until(function () {
               loop.run(1);
               return settled !== null;
             }, 30000);
           }).then(function () {
             expect(settled.ok).toBe(true);
             var r = settled.value;
             var best = P.fromWire(loop.ofType('checkpoint')[before - 1].result);
             expect(r.timed).toBe(true);
             expect(r.warnings[0]).toBe('generation.timed');
             expect(r.exact).toBe(best.exact);
             expect(Array.from(r.givens)).toEqual(Array.from(best.givens));
             expect(r.rating.score).toBe(best.rating.score);
             expect(loop.toWorker.some(function (m) { return m.type === 'cancel'; })).toBe(true);
             loop.run();
             expect(loop.ofType('cancelled')).toHaveLength(1);
             expect(loop.ofType('done')).toHaveLength(0);
             client.dispose();
           });
         }, SLOW);
   ```

   In `result-view.test.js`, a new `describe` at the end of the file, before its last line `})();`:

   ```js
     describe('result view: a time-limited result (T20b)', function () {
       it('lists the time warning, translated, and needs no timings or work', function () {
         ready();
         var real = realResult('classic9', 'easy', 3);
         var timed = Object.assign(withWarnings(real, ['generation.timed'], null, null, true),
           { timed: true, timings: undefined, work: undefined });
         var texts = ['en', 'vi'].map(function (code) {
           return inLocale(code, function () {
             var vm = R.viewModel(timed);
             expect(vm.warningKeys).toEqual(['generation.timed']);
             expect(vm.warnings[0].kind).toBe('other');
             expect(vm.warnings[0].retry).toBe(false);
             expect(vm.retryAvailable).toBe(false);
             expect(vm.exact).toBe(true);
             expect(vm.warnings[0].text).toBe(SG.i18n.t('generation.timed'));
             return vm.warnings[0].text;
           });
         });
         expect(texts[0]).toBe('The time limit was reached, so this is the best checked puzzle found so far. ' +
           'Its seed may not give this puzzle again.');
         expect(texts[1]).toBe('Đã hết thời gian nên đây là đề tốt nhất đã được kiểm tra tìm được ' +
           'đến lúc này. Seed của đề có thể không tạo lại đúng đề này.');
       });
     });
   ```

   In `export.test.js`, a new `describe` at the end of the file, before its last line `})();`:

   ```js
     describe('export: a time-limited result (T20b)', function () {
       it('without timings or work, keeps its puzzle, claims no seed and has no timing statistics', function () {
         ready();
         var r = realResult('classic4', 'veryEasy', 1);
         var t = Object.assign({}, r, { timed: true, timings: undefined, work: undefined,
           warnings: ['generation.timed'].concat(r.warnings) });
         var doc = E.toJson(t, { generatedAt: '2026-11-28T00:00:00.000Z', locale: 'en' });
         var clues = Array.from(r.givens).filter(function (v) { return v > 0; }).length;
         expect(doc.provenance.timed).toBe(true);
         expect(doc.givens).toEqual(Array.from(r.givens));
         expect(doc.stats).toEqual({ clues: clues, attempts: r.attempts });
         expect(doc.warnings[0]).toBe('generation.timed');
         expect(E.summarize(t).seed).toBe('');
       });
     });
   ```

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `a time-limited entry shows its note in both languages` | `stored: [H.entryOf(Object.assign({}, r, { timed: true, warnings: ['generation.timed'] }))]` | a `data-role="timed"` line with the English text; after `SG.i18n.setLocale('vi')` and `handlers.locale()`, the Vietnamese one; no earlier-version note |
| same | `a timed entry opens as saved, still timed` | click its button | `shown[0].timed` true and its `warnings[0]` `'generation.timed'` |
| same | `the canonical and the timed copy of one puzzle are two rows` | both entries stored | 2 rows; only the timed one has the note |
| same | `a timed result is never cached` | `SG.cache.put(Object.assign({}, r, { timed: true }))` | false; `SG.cache.stats().count` unchanged |
| `generator/tests/suites/worker.test.js` | `the real worker file and pipeline give their best checkpoint at the request deadline (T20b)` | step 5: the loopback worker, classic9 master seed 15, the client's clock moved to 120,000 ms after the first checkpoint | resolves timed with that checkpoint's puzzle, `exact` and score, `warnings[0]` `'generation.timed'`; the worker gets `'cancel'` and answers `'cancelled'`; no `'done'` |
| `generator/tests/suites/result-view.test.js` | `lists the time warning, translated, and needs no timings or work` | step 5: a real result with `timed: true`, `timings` and `work` undefined, warnings `['generation.timed']` | the warning listed (kind `other`, no Retry) with the exact text in both languages |
| `generator/tests/suites/export.test.js` | `without timings or work, keeps its puzzle, claims no seed and has no timing statistics` | step 5 | `provenance.timed` true; the givens kept; `stats` only `clues` and `attempts`; no seed in the summary |

## Documentation

Step 4 (both guides in both languages: the note's wording and the two cross-references to **Time limit**).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,worker,result-view,i18n,help,ui-contract` | generator | `0 failed` | 20 min |
| `QT-P importer,help` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop and report if any quick assertion fails that this task did not add.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20b-B01 | A time-limited puzzle is saved with its note, opens as saved, is never cached and never claims its seed | the tests (with T11's and T20a's) | `H/evidence/T20b/qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20b-T01 | Timed and canonical copies distinct; the note only on timed entries | the tests | `qt.txt` |
| T20b-T02 | Text in both languages; the guides name the note; `i18n` and `help` green | `QT-G i18n,help` | `qt.txt` |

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
| Start, end, duration | 2026-11-28 16:06 +07:00 → 16:32 +07:00, 26 min (developer reported 16:05:36–16:19:26) |
| Waiting for rulings | none |
| Agent id, model | `5c902882-54d0-4792-b5fc-bc6143d73c7e`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 27 calls; 1,918,136 input, 15,671 output, 1,829,332 cache-read |
| AI credits | 56.16 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 13 paths`; `VERIFY-G-T20b` 8 shards 0 failed, 0 skipped (2444, 59, 159, 108, 1864, 75, 169, 70), 490.8 s; `VERIFY-P-T20b` 3014 passed, 110.5 s; FMT ok (no locked families in this task) |
| Commit | the commit "improve-generating-v5 T20b: Time-limited results in history, cache and export" |
| Issues and named items | None. Accepted unnamed changes: history.test.js helper noteOf(row, role) defaulting to earlier; the four history cases in a nested describe; the cache case guarded by SG.test.skip when SG.cache is absent (an existing pattern of the suites; it ran, 0 skipped); guide lines re-wrapped where edited; design.md not edited (not named) |
