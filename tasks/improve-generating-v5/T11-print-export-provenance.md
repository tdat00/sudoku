# T11: History-backed print and export; export provenance

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (print and export; provenance in exports, timed-seed rule), §6.1 B-2, §6.2 T-8, T-13 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T10c |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

Printing, exporting or sending to the Player the puzzles of the history uses the saved puzzles themselves, without
generating them again; only old recipe entries are generated. Every exported document of a new puzzle states which
generator and rating made it and whether it was exact or returned at the time limit, and a time-limited puzzle never
claims, in a text, a bundle or a print, that its seed gives it back.

## Authority and fixed points

- Plan §4.5 "Print and export" (stored entries restored without regeneration; recipes regenerate as today) and
  "Provenance in exports and the Player" (`provenance: { generatorVersion, ratingVersion, exact, timed }`; omitted
  when the source never recorded a generator version; never inferred; the timed-seed rule for every representation
  that cannot carry provenance). "Restore": omitted timings stay unavailable, not zero.
- Pack-author rulings: the block is written only when `generatorVersion` and `rating.ratingVersion` are integers of
  at least 1; the JSON document keeps the seed of a timed result (its block says `timed: true`), while `summarize`
  gives an empty seed for a timed result, so the text export, the bundle and the print omit it; a result without
  timings has no `stats.elapsedMs` and no `stats.timings`.
- Must not change: `FORMAT` (`sudoku-generator/v1`), every other field of `toJson`, the text format of
  `buildExportText` for a canonical result, the regeneration path of a recipe.

## Scope

- **Change:** `generator/js/ui/export.js` (`summarize` `:97-112`; `toJson` from `:143`; `startFetch`'s `one` from
  `:779`); `generator/tests/suites/export.test.js` (new `describe`); `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` ("The
  exchange format"), `USERGUIDE.md`, `USERGUIDE.vn.md`, `generator/design.md` §14.1 (step 5).
- **Create:** `H/evidence/T11/` (including `manual-check.md`).
- **Allowlist** (`SCOPE`): `generator/js/ui/export.js,generator/tests/suites/export.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,USERGUIDE.md,USERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T11/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/ui/history.js generator/js/ui/app.js generator/js/ui/cache.js core player generator/js/engine generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `summarize(result)`: `seed: result.timed === true ? '' : seedText(result.seed)`.
2. `toJson(result, ctx)`: after `seed`, when `Number.isInteger(result.generatorVersion) && result.generatorVersion
   >= 1` and `Number.isInteger(rating.ratingVersion) && rating.ratingVersion >= 1`, add
   `provenance: { generatorVersion: result.generatorVersion, ratingVersion: rating.ratingVersion, exact:
   result.exact === true, timed: result.timed === true }`; otherwise no `provenance` key. `stats`: when
   `result.timings` is a non-null object, as today; otherwise `stats` is `{ clues, attempts }` only (no `elapsedMs`,
   no `timings`). Key order (ruling on T11's question): with the block, `provenance` is the key right after `seed`;
   without it, the keys keep today's order. So the existing assertion `export: JSON (design.md 14.1) > has every field
   of the schema, with the types of the schema` (`export.test.js:171-173`, a fresh result, which records its version)
   becomes `expect(Object.keys(d).slice(0, 16)).toEqual(['format', 'generatedAt', 'variantId', 'variantOptions',
   'difficulty', 'seed', 'provenance', 'symmetry', 'symbolMode', 'digits', 'cellCount', 'layout', 'givens',
   'solution', 'cages', 'inequalities']);`; it is the only existing assertion this task updates. In the export
   fragment of `export.js` (`:1350` and `:1398`), `export.playOnline.intro` becomes EN "The player gets
   every puzzle of the list, as it was saved; only an entry saved by an older version is generated again first,
   which can take a moment." and VI "Trình chơi nhận mọi đề trong danh sách, đúng như khi lưu; chỉ mục do phiên bản
   cũ hơn lưu mới được tạo lại trước, việc này có thể mất một lúc." (plan §4.10; ruling on T11: the old text says
   every puzzle not at hand is generated again).
3. `startFetch`'s `one(choice, k)`: after the `choice.result` and `resultCache` tests, when
   `choice.entry.kind === 'stored'`: `const restored = SG.history.restore(choice.entry);` and, when it is not null,
   `return Promise.resolve(restored);` (no `progress` call, nothing generated, nothing put in `resultCache`). A
   `restore` that throws rejects the job with that error (the dialog's existing failure path). A recipe: today's
   code.
4. Tests of the Tests table in `export.test.js`, `describe('export: saved puzzles and provenance (T11)', ...)`, with
   the file's `realResult`, `E` and the `fakeApp` pattern of the test at `:633`; `r = realResult('classic4',
   'veryEasy', 1)`; every comparison of two `toJson` documents passes `ctx = { generatedAt:
   '2026-11-27T00:00:00.000Z', locale: 'en' }` to both calls. The print of a puzzle reads its seed through
   `E.summarize` (`printItem`, `export.js:502-531`), so the print cases assert on `E.summarize`.
5. Documents:
   - `DEVELOPERGUIDE.md`, "The exchange format": after the bullet of the **document**, add: "- A document of a
     result that records its generator version carries the additive block **`provenance`**: `{ generatorVersion,
     ratingVersion, exact, timed }`, as the result states them (never inferred). A document of a result that never
     recorded a generator version has no block. A time-limited result (`timed: true`) keeps its seed in the
     document, whose block says that it is timed, but the bundle, the text export and the print leave the seed out,
     because they cannot say so. A puzzle restored from the history has no timings: its `stats` has no `elapsedMs`
     and no `timings`." `DEVELOPERGUIDE.vn.md`, "Định dạng trao đổi", the same place: "- Tài liệu của một kết quả có
     ghi phiên bản trình sinh đề mang khối bổ sung **`provenance`**: `{ generatorVersion, ratingVersion, exact,
     timed }`, đúng như kết quả ghi (không bao giờ suy ra). Tài liệu của một kết quả chưa từng ghi phiên bản trình
     sinh đề thì không có khối này. Một kết quả trả về khi hết thời gian (`timed: true`) vẫn giữ seed trong tài
     liệu, vì khối của nó nói rằng nó được trả về khi hết thời gian, nhưng gói đề, văn bản xuất và bản in bỏ seed đi
     vì chúng không nói được điều đó. Một đề lấy lại từ lịch sử không có số liệu thời gian: `stats` của nó không có
     `elapsedMs` và `timings`."
   - `USERGUIDE.md`: append to the bullet **Print / PDF**: "A puzzle of the saved list is printed or exported as it
     was saved; only an entry saved by an older version is generated again first."; in "How the puzzles get there",
     "Puzzles that are not at hand are generated again from their seed first" becomes "Puzzles that are not at hand
     are taken from the history as they were saved, and only an entry saved by an older version is generated again
     from its seed first". `USERGUIDE.vn.md`: append to **In / PDF**: "Một đề trong danh sách đã lưu được in hay
     xuất đúng như khi lưu; chỉ mục do phiên bản cũ hơn lưu mới được tạo lại trước."; "Đề nào chưa có sẵn sẽ được
     tạo lại từ seed trước" becomes "Đề nào chưa có sẵn sẽ được lấy từ lịch sử đúng như khi lưu, và chỉ mục do phiên
     bản cũ hơn lưu mới được tạo lại từ seed trước".
   - `generator/design.md` §14.1, after the paragraph "Everything from `symbols` down is **additive**": "`provenance`
     (improve-generating-v5): `{ generatorVersion, ratingVersion, exact, timed }`, written only for a result that
     records its generator version; for a result without timings (a saved puzzle restored from the history)
     `stats.elapsedMs` and `stats.timings` are absent."
6. Manual check (plan B-2), prepared by the developer and carried out by the orchestrator or the owner: append to
   `H/evidence/T11/manual-check.md`, for English and Vietnamese, from `file://` and from the server of T10c step 8:
   (1) generate two classic9 Easy puzzles, open the Print dialog with both ticked: no generation progress appears;
   (2) Export shows both with their seeds; (3) Play opens the Player with both, the one on screen active; each item
   with an empty "Result:" line.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/export.test.js` | `a document of a generated puzzle states its provenance` | `E.toJson(r, ctx)` | `provenance` deep-equals `{ generatorVersion: 1, ratingVersion: 3, exact: r.exact === true, timed: false }` |
| same | `a result without a recorded generator version has no block` | `E.toJson(Object.assign({}, r, { generatorVersion: null }), ctx)` | `'provenance' in doc` false; `Object.keys(doc).slice(0, 15)` is the list of `export.test.js:171-173` before this task (`... 'difficulty', 'seed', 'symmetry', ...`); with `provenance` deleted from `E.toJson(r, ctx)`, the two documents are deep-equal |
| same | `a time-limited puzzle keeps its puzzle but drops the seed claim` | `t = Object.assign({}, r, { timed: true })` | `E.toJson(t, ctx).provenance.timed` true and its `seed` 1; `E.summarize(t).seed` `''`; the header line of `E.buildExportText([{ result: t }])` ends with `','` (empty seed) |
| same | `a timed saved puzzle prints and exports its own puzzle without a seed` | `back = SG.history.restore(SG.history.entryOf(t))` | `E.toJson(back, ctx).givens` equals `E.toJson(t, ctx).givens`; `E.toJson(back, ctx).provenance.timed` true; `E.summarize(back).seed` `''`; the `buildExportText` header ends with `','` |
| same | `a canonical saved puzzle keeps its seed` | `back = SG.history.restore(SG.history.entryOf(r))` | `E.summarize(back).seed` `'1'`; `E.toJson(back, ctx).seed` 1; `provenance.timed` false |
| same | `a restored saved puzzle has no made-up timings` | `E.toJson(SG.history.restore(SG.history.entryOf(r)), ctx)` | `stats` has `clues` and `attempts` and no `elapsedMs` or `timings` |
| same | `the Play bundle takes saved puzzles from the history without generating` | `SG.history.list` replaced by the stored entries of `realResult('classic4', 'veryEasy', 2)` and `realResult('classic6', 'veryEasy', 3)`; `SG.workerClient.create` and `SG.pipeline.run` replaced by functions that throw; `E.playOnline()` | resolves with `count` 2; the decoded text equals `E.buildExportText` of the two original results |

## Documentation

Step 5 (both guides in both languages, `generator/design.md`) and step 6's record.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G export,format,history,result-view,ui-contract,help,i18n` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T11` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T11` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if an existing quick assertion fails (for example a pinned key list of a document), or if `E0`
  or `H520` differs.
- Stop after the gates and hand the checklist of step 6 to the orchestrator; the task is accepted when its results
  are recorded (a failed item is a `QUESTION:`).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T11-B01 | Saved puzzles print, export and play as stored, without regeneration | the tests; the manual check | `H/evidence/T11/qt.txt`, `manual-check.md` |
| T11-B02 | A time-limited puzzle never claims its seed in a text, a bundle or a print | the timed test | `qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T11-T01 | Additive `provenance` exactly as the result states it, omitted without a generator version | the tests | `qt.txt` |
| T11-T02 | No fabricated timings for a restored puzzle | the test | `qt.txt` |
| T11-T03 | Both guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T11-T04 | Every locked command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T11/runs.txt` |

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
| Start, end, duration | 2026-11-28 06:21 to 07:08 +07:00, 47 min (developer's own: 06:20:23 to 06:55) |
| Waiting for rulings | about 5 min (06:25 to 06:30) |
| Agent id, model | `0828f1b3-7836-47a8-89f7-75dd3ce8c4fa`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 71 calls; 8,459,200 input, 43,548 output, 8,287,662 cache-read (developer). Browser-check helper `431dc86a-c3c7-4c19-89d8-6ab64e8285a7`: 37 calls; 3,006,618 input, 37,419 output, 2,922,696 cache-read, 87.62 AI credits |
| AI credits | 169.30 |
| Questions and rulings | `QUESTION:` 1, position of `provenance` in the document: SA-Opus ruled (a), right after `seed` when present, else today's order; `export.test.js:171-173` becomes the 16-key list; the no-block test pins the old 15 keys; `export.playOnline.intro` updated in EN and VN (plan §4.10), `a6f8c0b6`. 12 pre-existing over-length lines in `export.js` re-wrapped (4.2). Browser observations ruled: Player language from the Play link is existing behaviour (N-11); native print preview and the Play dialog acceptable, no owner needed |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 48 paths`; `VERIFY-T11-E0-T11-cmp` `E0 EQUAL 55 keys`; `VERIFY-T11-H520-T11-merge` all 520 unchanged; `VERIFY-G-T11` 8 shards 0 failed (2439, 59, 159, 108, 1808, 75, 160, 70), 485.9 s; `VERIFY-P-T11` 3002 passed, 110.3 s; browser check 12 of 12 pass (headless Edge, EN and VN, `file://` and server; `manual-check.md`, `browser-check.txt`, `shots/`), no page errors; FMT ok |
| Commit | the commit "improve-generating-v5 T11: History-backed print and export; export provenance" |
| Issues and named items | N-11 (the Player opens in its own language from the Play link). The developer wrote the six E0 lock lines of `runs.txt` by hand from the printed output (first capture empty). Allowance: E0-T11 555.3 s of 1,280; H520-T11 272.9 of 750 |
