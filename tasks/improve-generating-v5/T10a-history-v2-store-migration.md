# T10a: History v2: the version-2 store and its one-time migration

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (history v2: persistence, storage safety), §6.2 T-8 (Q-IG5-1 (a), IG-S-Q01; TD-7) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T09b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

The history moves to a version-2 store that can later hold the puzzles themselves (T10b). A list kept by an older
version is read once, written as version 2 and left as it was, so no saved entry is lost, even when the write fails.
Entries handed out or taken in are copies, so no caller can change the saved list by accident. Nothing visible
changes: every entry is still a recipe.

## Authority and fixed points

- Plan §4.5 "History v2" (persistence and storage safety): `{ version: 2, entries }` under `sg.history.v2`; a
  one-time read of `sg.history.v1` when no version-2 store exists; legacy bytes kept on migration or write failure;
  an existing empty version-2 store is intentional; memory-only and quota behaviour as today; 100 entries. "The task
  pack pins the custom-key migration behaviour": step 3 does.
- Pack-author rulings: the migration is written to the version-2 key at once (so the read happens once); a custom
  `key` reads no legacy store unless `legacyKey` is given; nothing ever writes or removes the legacy key; every
  entry that enters or leaves the list (`add`, `list`, `remove`, `clear`, the memory copy) is a copy made by
  `withId(storedEntry(e))`, with `variantOptions` copied.
- Must not change: `keyOf`, `overridesOf`, `entryOf`, the recipe fields, the controller (`createController`,
  `:284-414`), the texts, `LIMIT`; `generator/js/ui/cache.js`, `export.js`, `app.js`.

## Scope

- **Change:** `generator/js/ui/history.js` (header `:1-15`; constants `:23-27`; `storedEntry` `:102-113`;
  `createList` `:139-245`; the `SG.history` object `:442-454`); `generator/tests/suites/history.test.js` (the edits
  of step 5 and a new `describe`); `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `USERGUIDE.md`, `USERGUIDE.vn.md`,
  `generator/design.md` (step 7).
- **Create:** `H/evidence/T10a/`.
- **Allowlist** (`SCOPE`): `generator/js/ui/history.js,generator/tests/suites/history.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,USERGUIDE.md,USERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T10a/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/ui/cache.js generator/js/ui/export.js generator/js/ui/app.js generator/js/engine generator/js/worker core player generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Constants: `STORAGE_KEY = 'sg.history.v2'`, `LEGACY_STORAGE_KEY = 'sg.history.v1'`, `VERSION = 2`,
   `LEGACY_VERSION = 1`; `LIMIT` and `STORED_FIELDS` unchanged.
2. `storedEntry(e)`: unchanged, except that `variantOptions` is written as `Object.assign({}, e.variantOptions)`
   when it is an object (an owned copy; any other value as today).
3. `createList(options)`:
   - `key` = `options.key` when a string, else `STORAGE_KEY`; `legacyKey` = `LEGACY_STORAGE_KEY` when `options.key`
     is not a string, else `options.legacyKey` when a string, else null.
   - `const copyOf = function (e) { return withId(storedEntry(e)); };`
   - `read()`: the memory branches (no storage, `failed`, and the `catch`) return `memory.map(copyOf)` instead of
     `memory.slice()`. When the `key` item is a string, parse it as today with `VERSION`. When it is absent
     (`getItem` gives a non-string) and `legacyKey` is not null, parse the `legacyKey` item: a `{ version:
     LEGACY_VERSION, entries: [...] }` envelope gives its valid entries, each `copyOf(e)`, deduplicated by id as
     today; they are written at once with `write(converted)` and returned; anything else gives `[]` and writes
     nothing.
   - `write(entries)`: `memory = entries.map(copyOf);` then writes `{ version: VERSION, entries: entries.map(
     storedEntry) }` to `key` only, as today. Nothing ever writes or removes `legacyKey`.
   - `list()`: `memory = entries.map(copyOf);` instead of `entries.slice()`. `add` already copies its input
     (`withId(storedEntry(entry))`). Everything else of `createList` stays.
4. `SG.history` gains `LEGACY_STORAGE_KEY`; `VERSION` is 2. Header comment: the first sentence names
   `sg.history.v2`; add: "A list an older version kept under `sg.history.v1` is read once, when no version-2 list
   exists, written as version 2 and never written back or removed; an empty version-2 list stays empty. Entries
   that enter or leave the list are copies."
5. Existing assertions of `history.test.js` this task updates, and no other (old text, then new text): `:178`,
   `:229`, `:313`, `:333` and `:481`: `H.STORAGE_KEY` to `H.LEGACY_STORAGE_KEY` in the `storage.map.set(...)` /
   `initial[...]` that writes a version-1 envelope or a test text; `:264` the comment "the envelope stays version
   1" to "the envelope is version 2 since T10a"; `:298` `[1, 1, 'sg.history.v1']` to `[2, 2, 'sg.history.v2']`;
   `:396` `[0, 2, 99]` to `[0, 1, 99]`.
6. New `describe('history: the version-2 store and the migration (T10a)', ...)` with the Tests table, using the
   file's `fakeStorage`, `entry`, `legacy` and `seeds`.
7. Documents:
   - `DEVELOPERGUIDE.md`, "Puzzle history": `(sg.history.v1,` becomes `(sg.history.v2,`; "and the envelope stays
     `{ version: 1, entries }` under the same key" becomes "and the envelope is `{ version: 2, entries }`"; append:
     "Since improve-generating-v5 the store is version 2 (`SG.history.STORAGE_KEY`, `sg.history.v2`). The
     version-1 list (`SG.history.LEGACY_STORAGE_KEY`, `sg.history.v1`) is read once, when no version-2 list exists,
     written as version 2 and never written back or removed, so a failed write leaves it as it was; an empty
     version-2 list stays empty. Entries that enter or leave the list are copies." In "The UI modules" table, row
     `SG.history`: `sg.history.v1` becomes `sg.history.v2`. In "Cache and pre-generation": "(its store stays version
     1)" becomes "(its store is version 2 since improve-generating-v5)".
   - `DEVELOPERGUIDE.vn.md`, "Lịch sử các đề": `sg.history.v1` to `sg.history.v2`; the envelope sentence to "và lớp
     bọc là `{ version: 2, entries }`"; append: "Từ improve-generating-v5, kho lưu là phiên bản 2
     (`SG.history.STORAGE_KEY`, `sg.history.v2`). Danh sách phiên bản 1 (`SG.history.LEGACY_STORAGE_KEY`,
     `sg.history.v1`) được đọc một lần khi chưa có danh sách phiên bản 2, được ghi thành phiên bản 2 và không bao giờ
     bị ghi ngược lại hay bị xóa, nên một lần ghi thất bại để nguyên nó; một danh sách phiên bản 2 rỗng vẫn rỗng.
     Các mục đi vào hay đi ra khỏi danh sách đều là bản sao."; the table row of "Các module giao diện" and, in "Bộ
     nhớ đệm và tạo sẵn đề", the words saying that the history store stays version 1 become "kho lịch sử là phiên
     bản 2 kể từ improve-generating-v5".
   - `USERGUIDE.md`: "`sg.history.v1` (the list of generated puzzles on the left, up to 100)" becomes
     "`sg.history.v2` (the list of generated puzzles on the left, up to 100; a list an older version kept under
     `sg.history.v1` is read once and left as it was)"; `USERGUIDE.vn.md`: "`sg.history.v1` (danh sách các đề đã
     tạo ở bên trái, tối đa 100)" becomes "`sg.history.v2` (danh sách các đề đã tạo ở bên trái, tối đa 100; danh
     sách do phiên bản cũ hơn giữ trong `sg.history.v1` được đọc một lần và để nguyên)".
   - `generator/design.md`: §13.7 (`:1790`) "the history store stays 1" becomes "the history store is 2"; §12.1
     tree comment of `history.js` (`:1648`) `sg.history.v1` to `sg.history.v2`; §14.3 row `sg.history.v1` becomes
     `sg.history.v2` with `{ version: 2, entries: [...] }` and the sentence "read once from `sg.history.v1` when
     absent".

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `the version-1 list is read once, written as version 2 and kept` | `H.LEGACY_STORAGE_KEY` holding `{ version: 1, entries: [legacy('5'), legacy('4')] }` | `seeds(list())` `['5', '4']`; `H.STORAGE_KEY` holds version 2 with 2 entries; the legacy text unchanged |
| same | `an empty version-2 list is not filled from version 1` | the legacy envelope above and `{ version: 2, entries: [] }` under `H.STORAGE_KEY` | `list()` `[]` |
| same | `a failed migration write keeps the version-1 data` | the legacy envelope; `storage.failing = true` before the first `list()` | `seeds(list())` `['5', '4']`, `persistent()` false, the legacy text unchanged, no `H.STORAGE_KEY` item |
| same | `a custom key reads a legacy store only when one is named` | legacy data under `'sg.history.v1'` and under `'k1'`; `createList({ storage, key: 'k2' })`, then `createList({ storage, key: 'k3', legacyKey: 'k1' })` | `[]`; then the `'k1'` entries |
| same | `a version-1 write after the migration changes nothing` | after the migration, a new version-1 envelope with `legacy('9')` under `H.LEGACY_STORAGE_KEY` | `seeds(list())` `['5', '4']` |
| same | `entries in and out are copies, also in memory` | `createList({ storage: null })` and `createList({ storage: fakeStorage() })`: `e = entry('a')` added, then `e.variantOptions.x = 1`, then `list()[0].variantOptions.y = 2` | `list()[0].variantOptions` deep-equals `{}` for both lists |

## Documentation

Step 7, both guides in both languages and `generator/design.md`.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T10a` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T10a` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than those of step 5 fails, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10a-B01 | Old history lists stay readable; nothing is lost when the browser storage is full | the migration tests | `H/evidence/T10a/qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10a-T01 | One-time migration; legacy bytes kept on failure; empty v2 respected; custom-key rule | the tests | `qt.txt` |
| T10a-T02 | Entries in and out are copies, in memory-only mode too | the copy test | `qt.txt` |
| T10a-T03 | Guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T10a-T04 | Every locked command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T10a/runs.txt` |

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
| Start, end, duration | 2026-11-27 22:55 to 23:36 +07:00, 41 min (developer's own: 22:54:04 to about 23:23) |
| Waiting for rulings | about 3 min (pack author's acceptance of deviations, 23:24 to 23:27) |
| Agent id, model | `fe350e46-dd1c-48a9-a741-d896ef578a2c`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 59 calls; 6,182,259 input, 33,496 output, 6,033,575 cache-read |
| AI credits | 130.99 |
| Questions and rulings | none. SA-Opus accepted the deviations (`design.md` line 1371 and the §14.3 sentence updated, §18 dated row kept; `storedEntry` copies any non-null `variantOptions`, harmless because `normalizeConfig` refuses arrays) and the two whitespace-only re-wraps in `history.js` (rule 4.2) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 47 paths`; `VERIFY-T10a-E0-T10a-cmp` `E0 EQUAL 55 keys`; `VERIFY-T10a-H520-T10a-merge` all 520 unchanged; `VERIFY-G-T10a` 8 shards 0 failed (2439, 59, 159, 108, 1782, 75, 160, 70), 479.1 s; `VERIFY-P-T10a` 3002 passed, 111.2 s; FMT ok |
| Commit | the commit "improve-generating-v5 T10a: History v2: the version-2 store and its one-time migration" |
| Issues and named items | N-9 (the MS17a mutation script no longer matches the replaced history code; `design.md` §18 keeps its dated rows), `577e6750`. Allowance: E0-T10a 559.3 s of 1,280; H520-T10a 275.1 of 750 |
