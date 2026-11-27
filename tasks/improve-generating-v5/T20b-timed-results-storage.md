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
  (new cases); `USERGUIDE.md`, `USERGUIDE.vn.md`, `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (the note's wording,
  step 4).
- **Create:** `H/evidence/T20b/`.
- **Allowlist** (`SCOPE`): `generator/js/ui/history.js,generator/tests/suites/history.test.js,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T20b/`.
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
   hiện kèm ghi chú `history.item.timed`)".

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `a time-limited entry shows its note in both languages` | `stored: [H.entryOf(Object.assign({}, r, { timed: true, warnings: ['generation.timed'] }))]` | a `data-role="timed"` line with the English text; after `SG.i18n.setLocale('vi')` and `handlers.locale()`, the Vietnamese one; no earlier-version note |
| same | `a timed entry opens as saved, still timed` | click its button | `shown[0].timed` true and its `warnings[0]` `'generation.timed'` |
| same | `the canonical and the timed copy of one puzzle are two rows` | both entries stored | 2 rows; only the timed one has the note |
| same | `a timed result is never cached` | `SG.cache.put(Object.assign({}, r, { timed: true }))` | false; `SG.cache.stats().count` unchanged |

## Documentation

Step 4 (both guides in both languages).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,worker,i18n,help,ui-contract` | generator | `0 failed` | 20 min |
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
