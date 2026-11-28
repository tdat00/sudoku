# T12: Player: provenance through import, storage and re-share

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (provenance in exports and the Player), §6.2 T-5, T-8, T-13 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T11 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

A puzzle that the Generator exported with its provenance keeps it when the Player imports, saves and shares it
again, so nobody downstream mistakes a time-limited puzzle for its seed's canonical one. Old documents without the
block open exactly as before, and the Player shows nothing new.

## Authority and fixed points

- Plan §4.5 "Provenance in exports and the Player": when present, validate and preserve the recorded values through
  Player import, storage and re-share; never infer missing booleans; old documents without the block stay valid;
  the Player shows nothing new. §6.2 T-8 (old documents and tokens still import; timed Player re-share).
- Pack-author rulings: a block missing or mistyping one of the four required fields (`generatorVersion` and
  `ratingVersion` safe integers of at least 1, `exact` and `timed` booleans) is dropped silently (the puzzle opens,
  no new message); unknown extra fields of a valid block are discarded; the Player's heading, a display of the
  document, is unchanged; the saved-progress identity (`puzzleId`) does not include the block.
- Must not change: `puzzleId`, `validate`, every message, the fixtures (`player/tests/fixtures/puzzles`,
  `exports`), `core/js/ui/exchange.js`, `player/js/ui/progress.js` (a read-only input: `createProgress` `:94`,
  `savePuzzle` `:177`, `loadPuzzle` `:199`).

## Scope

- **Change:** `player/js/ui/importer.js` (new `readProvenance` next to `readDifficulty` `:621`; `buildPuzzle`'s
  `info` `:763-776`; `storedDocument` `:644-663`; the header list of `info` fields `:14-30`);
  `player/tests/suites/importer.test.js` (new `describe`); `player/tests/suites/progress.test.js` (one new test);
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` ("How the player reads a puzzle"); `player/design.md` §5 (step 7).
- **Create:** `H/evidence/T12/`.
- **Allowlist** (`SCOPE`): `player/js/ui/importer.js,player/tests/suites/importer.test.js,player/tests/suites/progress.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,player/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T12/`.
- **Frozen** (`GUARD-HEAD`): `player/js/ui/app.js player/js/ui/store.js player/js/ui/progress.js player/tests/fixtures core generator/js generator/tests/fixtures USERGUIDE.md USERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `function readProvenance(p)`: null unless `isObject(p)`, `Number.isSafeInteger(p.generatorVersion) &&
   p.generatorVersion >= 1`, `Number.isSafeInteger(p.ratingVersion) && p.ratingVersion >= 1`,
   `typeof p.exact === 'boolean'` and `typeof p.timed === 'boolean'`; else
   `{ generatorVersion: p.generatorVersion, ratingVersion: p.ratingVersion, exact: p.exact, timed: p.timed }`.
2. `buildPuzzle`: `info.provenance = readProvenance(data.provenance)` (after `difficulty`), so `puzzle.info` carries
   it.
3. `storedDocument`: after the object literal (before the `wordoku` and `model` tests),
   `if (info.provenance !== null) doc.provenance = Object.assign({}, info.provenance);` (ruling on T12: a statement
   cannot sit inside the literal, and no reader of this document depends on its key order: N-12). The re-share
   (`player/js/ui/app.js:844`, `SG.exchange.encode(current.document)`) and the
   saved games (`saved.savePuzzle(puzzle.id, puzzle.document)`) then keep it without any change there.
4. Header comment of `importer.js`: the `info` list gains "provenance: `{ generatorVersion, ratingVersion, exact,
   timed }` as the document states it, or null".
5. Tests of the Tests table: in `player/tests/suites/importer.test.js`, `describe('importer: provenance (T12)',
   ...)`; every document is `SG.testkit.document('classic9')` with `provenance` set as the case says, opened with
   the suite's `open` helper (`importer.test.js:24-26`, which clones the document); skip like the suite does when
   `SG.testkit.document('classic9')` is null. `SG.exchange.encode` and `SG.exchange.decode`
   (`core/js/ui/exchange.js:175-187`) are async: the test functions that use them are `async` and `await` them. In
   `player/tests/suites/progress.test.js`, inside
   `describe('progress: saving and loading a game', ...)`, the test of the Tests table, with the suite's `make()`
   (`fakeBackend` over `SG.store.createStorage`, `:15-55`).
6. Documents: `DEVELOPERGUIDE.md`, "How the player reads a puzzle", new bullet after the rating one: "- A document
   with a valid `provenance` block (`{ generatorVersion, ratingVersion, exact, timed }`, positive integers and
   booleans) keeps it through import, saved games and the Share link, as the document's claim; an invalid block is
   dropped and the puzzle still opens; the block is not part of the saved-progress identity." `DEVELOPERGUIDE.vn.md`,
   "Cách trình chơi đọc một đề", the same place: "- Một tài liệu có khối `provenance` hợp lệ (`{ generatorVersion,
   ratingVersion, exact, timed }`, các số nguyên dương và giá trị boolean) giữ nguyên khối đó qua lần nhập, các ván
   đã lưu và liên kết Chia sẻ, như một tuyên bố của tài liệu; một khối không hợp lệ bị bỏ đi và đề vẫn mở được;
   khối này không thuộc định danh dùng để lưu tiến độ."
7. `player/design.md` §5 ("The exchange with sudoku-generator", `:207`): in the list "What the player reads:" add
   `provenance {generatorVersion, ratingVersion, exact, timed}?` after `difficulty {...}`, and after the paragraph
   that ends "so they cannot reset saved progress." (`:232`) add: "Since improve-generating-v5 a document may carry
   the additive block `provenance` (`{ generatorVersion, ratingVersion, exact, timed }`). The player keeps a valid
   block, as the document's claim, in `puzzle.info.provenance` and in the compact stored document, so it survives
   `SG.progress` (saved games) and the Share link; a block that misses or mistypes one of the four fields is
   dropped without a message (unknown extra fields are discarded); the block is not part of the saved-progress
   identity; the page shows nothing new."

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `player/tests/suites/importer.test.js` | `a valid provenance block is kept in the puzzle and its document` | the document with `provenance: { generatorVersion: 1, ratingVersion: 3, exact: true, timed: false }` | `ok` true; `puzzle.info.provenance` and `puzzle.document.provenance` deep-equal the block |
| same | `a timed block survives a re-share` | the block with `timed: true`; `SG.exchange.encode(puzzle.document)`, `SG.exchange.decode(token)`, `open` again | the second puzzle's `document.provenance.timed` true; the same `puzzle.id` |
| same | `an invalid block is dropped and the puzzle still opens` | the block with, one at a time: `generatorVersion` 0, `'1'`; `ratingVersion` null; `exact` `'true'`; no `timed`; the block `[]` | `ok` true; `info.provenance` null; `'provenance' in document` false |
| same | `unknown extra fields are discarded` | the valid block plus `extra: 1` | `puzzle.document.provenance` deep-equals the four fields only |
| same | `a document without the block opens as before` | the document unchanged | `ok` true; `info.provenance` null; `'provenance' in puzzle.document` false |
| same | `the block does not change the saved-progress identity` | the document with and without a valid block | the same `puzzle.id` |
| `player/tests/suites/progress.test.js` | `a saved game keeps the provenance block of its document` | `doc` = `SG.testkit.document('classic9')` with `provenance: { generatorVersion: 2, ratingVersion: 3, exact: true, timed: true }`; `outcome = SG.importer.openDocument(doc)`; `m = make()`; `m.progress.savePuzzle(outcome.puzzle.id, outcome.puzzle.document)`; a second `PG.createProgress(SG.store.createStorage(m.backend), ...)` over the same backend; `SG.importer.openDocument(<its loadPuzzle(id).doc>)`; then `SG.exchange.encode` of that puzzle's document, `SG.exchange.decode`, `openDocument` | `savePuzzle` gives `'ok'`; both reopened puzzles have `info.provenance` deep-equal to the block and the same `puzzle.id` as `outcome.puzzle` |

## Documentation

Step 6 (the developer guide in both languages) and step 7 (`player/design.md` §5). No user-guide change (the Player shows nothing new).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-P importer,progress,store,app,ui-contract,help,i18n` | player | `0 failed` | 10 min |
| `QT-G exchange,export,help` | generator | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T12` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T12` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if an existing Player assertion fails (for example a pinned key list of `info` or of a stored
  document), or if a fixture would have to change.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T12-B01 | A shared time-limited puzzle stays marked as such through the Player | the re-share test | `H/evidence/T12/qt.txt` |
| T12-B02 | Old documents and tokens open as before; the Player shows nothing new | the tests; `QS-P` | `qs-p.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T12-T01 | Strict validation; an invalid block dropped; nothing inferred | the tests | `qt.txt` |
| T12-T02 | Saved-progress identity unchanged; the block survives `SG.progress` and the Share link | the identity and persistence tests | `qt.txt` |
| T12-T03 | Developer guide in both languages and `player/design.md` §5; `help` green | `QT-P help`, `QT-G help` | the diff |
| T12-T04 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T12/runs.txt` |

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
| Start, end, duration | 2026-11-28 07:09 to 07:55 +07:00, 46 min (developer's own: 07:08:40 to 07:37) |
| Waiting for rulings | about 5 min (pack author's ruling on two reported deviations, 07:39 to 07:44) |
| Agent id, model | `c3fa3114-6afa-4069-963d-4f4e5d9a880e`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 50 calls; 4,830,931 input, 22,100 output, 4,728,429 cache-read |
| AI credits | 95.00 |
| Questions and rulings | No `QUESTION:` (the developer should have asked about the key order, which contradicted the task). SA-Opus accepted the stored document's `provenance` placement after the literal (the Player identifies puzzles by `puzzleId`, key order has no meaning; T12 step 3 amended) and deferred the stale guide test counts to T23 step 4 (N-12), in `98b40bc1` |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 48 paths`; `VERIFY-T12-E0-T12-cmp` `E0 EQUAL 55 keys`; `VERIFY-T12-H520-T12-merge` all 520 unchanged; `VERIFY-G-T12` 8 shards 0 failed (2439, 59, 159, 108, 1808, 75, 160, 70), 480.4 s; `VERIFY-P-T12` 3009 passed, 110.5 s; FMT ok |
| Commit | the commit "improve-generating-v5 T12: Player: provenance through import, storage and re-share" |
| Issues and named items | N-12 (guide test counts set once by T23). Allowance: E0-T12 554.4 s of 1,280; H520-T12 273.4 of 750 |
