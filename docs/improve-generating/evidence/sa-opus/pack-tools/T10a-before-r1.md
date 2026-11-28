# T10a: History v2: stored snapshots, codec and migration

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (history v2: identity, persistence, storage safety), §6.2 T-8 (Q-IG5-1 (a), IG-S-Q01; TD-7) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T09b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

Every puzzle the page generates is saved in the history with the puzzle itself, not only its recipe, so it can be
opened, printed and exported exactly as it was even after the search changes (T10b, T11). Old version-1 lists are
read once and kept as recipes. The data layer is pinned here; the panel keeps today's behaviour until T10b.

## Authority and fixed points

- Plan §4.5 "History v2": `{ version: 2, entries }` under `sg.history.v2`, a one-time read of `sg.history.v1` when no
  v2 store exists; legacy entries stay recipes (no version filled in); a stored entry has its own kind and an
  identity of recipe, generator and rating versions, result mode and a digest of givens, solution and structure; an
  owned JSON-safe encoding of the compact wire (v2 without `digLog`, `timings`, `work`) through the shared codec,
  strictly validated; legacy bytes kept on migration or write failure; an existing empty v2 store is intentional;
  memory-only and quota behaviour as today; 100 entries; the byte measurement and its 2 MB stop. "The task pack pins
  the custom-key migration behaviour and the codec APIs": steps 2 to 9 do.
- Pack-author rulings: the migration is written to the v2 key at once (so the read happens once); a custom `key`
  reads no legacy store unless `legacyKey` is given; damaged stored entries are dropped when the list is read.
- Must not change: `keyOf`, `overridesOf`, the recipe of an entry, the controller (`createController`, `:284-414`),
  the texts, `LIMIT`; `generator/js/ui/cache.js`, `export.js`, `app.js`.

## Scope

- **Change:** `generator/js/ui/history.js` (header `:1-15`; constants `:23-27`; `entryOf` `:70-93`; `idOf`,
  `withId`, `storedEntry`, `validEntry` `:95-119`; `createList` `:139-245`; the `SG.history` object `:442-454`; new
  functions of steps 2 to 7); `generator/tests/suites/history.test.js` (the edits of step 10 and a new `describe`);
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `USERGUIDE.md`, `USERGUIDE.vn.md`, `generator/design.md` (step 12).
- **Create:** `H/evidence/T10a/bytes.cjs`, `H/evidence/T10a/bytes.txt`.
- **Do not change:** `generator/js/ui/cache.js`, `export.js`, `app.js`, `generator/js/engine/**`, `core/`,
  `player/`, the fixtures. Guard:
  `GUARD-HEAD generator/js/ui/cache.js generator/js/ui/export.js generator/js/ui/app.js generator/js/engine generator/js/worker core player generator/tests/fixtures`
  → empty.

## Steps

1. Constants: `STORAGE_KEY = 'sg.history.v2'`, `LEGACY_STORAGE_KEY = 'sg.history.v1'`, `VERSION = 2`,
   `LEGACY_VERSION = 1`, `LIMIT = 100`; `RECIPE_FIELDS` = today's `STORED_FIELDS` list (same order);
   `SNAPSHOT_FIELDS = Object.freeze(['generatorVersion', 'mode', 'digest', 'data'])`; `RECIPE = 'recipe'`,
   `STORED = 'stored'`; `MODES = Object.freeze(['canonical', 'timed'])`.
2. `digestOf(holder)` (a result or a decoded wire): the text `['g:' + Array.from(givens).join(','), 's:' +
   Array.from(solution).join(','), 'r:' + Array.from(model.layout.cellRegion).join(','), 'c:' + cages as
   `Array.from(cells).join('.') + '=' + sum` joined by `';'`, 'q:' + inequalities as `a + '<' + b` joined by `';'`]
   .join('|')`, hashed with 32-bit FNV-1a (prime `16777619`, `Math.imul`, `>>> 0`) twice, from the offsets
   `0x811c9dc5` and `0x2f6b1d3a`, each hash as 8 lowercase hex digits: 16 characters.
3. `snapshotOf(result)`: `const wire = SG.pipeline.toWire(result); delete wire.digLog; delete wire.timings;
   delete wire.work; return SG.cache.encodeData(wire);`.
4. `entryOf(result)`: today's body builds the recipe fields; then, when `isVersion(result.generatorVersion)`,
   `isVersion(rating.ratingVersion)`, `typeof result.timed === 'boolean'`, `result.model` and `result.solution` hold,
   the entry gets `kind: STORED`, `generatorVersion`, `mode` (`'timed'` when `result.timed`, else `'canonical'`),
   `digest: digestOf(result)`, `data: snapshotOf(result)`; otherwise `kind: RECIPE`.
5. `idOf(e)`: a recipe keeps today's id; a stored entry gets
   `['stored', <today's id of its recipe fields>, 'g' + e.generatorVersion, 'r' + e.ratingVersion, e.mode,
   e.digest].join('|')`. `storedEntry(e)` writes `kind` (`STORED` for a stored entry, else `RECIPE`), the
   `RECIPE_FIELDS` by today's rules, and, for a stored entry, the `SNAPSHOT_FIELDS` as they are.
6. `validEntry(e)`: today's test; `e.kind` must be undefined, `RECIPE` or `STORED`; a stored entry also needs
   `isVersion(e.generatorVersion)`, `isVersion(e.ratingVersion)`, `MODES.indexOf(e.mode) !== -1`, a digest matching
   `/^[0-9a-f]{16}$/` and `snapshotProblem(e) === null`. `snapshotProblem(e)` decodes `e.data` with
   `SG.cache.decodeData` (an exception gives `'data'`) and returns the first failing name of: `v` (must be
   `SG.pipeline.WIRE_VERSION`), `generatorVersion` (equal to the entry's), `timed` (`=== (e.mode === 'timed')`),
   `exact` (boolean), `model` (an object with an integer `cellCount`), `givens` and `solution` (typed arrays of
   `cellCount` values), `rating` (its `ratingVersion` equal to the entry's), `digest` (`digestOf(wire) ===
   e.digest`); null when none fails. It builds no model.
7. `restore(entry)`: null when `entry` is not a stored entry; else `SG.pipeline.fromWire(SG.cache.decodeData(
   entry.data))`, then throw `new SG.errors.GenerationError('unexpected', { message: 'damaged saved puzzle' })` unless
   `SG.model.isSolution(result.model, result.solution)` and every non-zero given equals the solution; return the
   result (its `digLog`, `timings` and `work` stay undefined).
8. `createList(options)`: `key` = `options.key` when a string, else `STORAGE_KEY`; `legacyKey` =
   `LEGACY_STORAGE_KEY` when `options.key` is not a string, else `options.legacyKey` when a string, else null.
   `read()`: when the `key` item is a string, parse it as today with `VERSION`; when it is absent and `legacyKey` is
   not null, parse the `legacyKey` item: a `{ version: LEGACY_VERSION, entries: [...] }` envelope gives its valid
   entries, each converted with `withId(storedEntry(Object.assign({}, e, { kind: RECIPE })))` (deduplicated by id
   as today), which are written at once with `write(converted)` and returned; anything else gives `[]` and writes
   nothing. `write()` writes `{ version: VERSION, entries }` to `key` only; nothing ever writes or removes
   `legacyKey`. Everything else of `createList` stays.
9. `SG.history` gains `LEGACY_STORAGE_KEY` and `restore`; `VERSION` is 2. Header comment: rewrite to say what steps
   1 to 8 do (two kinds, identity, compact snapshot, one-time migration, damaged data dropped).
10. Existing assertions of `history.test.js` this task updates, and no other (old text, then new text):
    `:81` `expect(e.id).toBe(H.keyOf(r.config, r.seed));` to `expect(e.id).toBe(['stored', H.keyOf(r.config,
    r.seed), 'g' + r.generatorVersion, 'r' + r.rating.ratingVersion, 'canonical', e.digest].join('|'));`;
    `:162-164` the key list to `['clues', 'data', 'digOrder', 'digest', 'generatorVersion', 'kind', 'level',
    'maxAttempts', 'mode', 'ratingVersion', 'requested', 'score', 'seed', 'symbolMode', 'symmetry', 'variantId',
    'variantOptions']`; `:167` `expect(back.id).toBe(H.keyOf(r.config, r.seed));` to `expect(back.id).toBe(e.id);`;
    `:174` `var r = realResult('classic9', 'easy', 3);` to `var r = Object.assign({}, realResult('classic9', 'easy',
    3), { generatorVersion: null });`; `:178`, `:229`, `:313`, `:333` and `:481`: `H.STORAGE_KEY` to
    `H.LEGACY_STORAGE_KEY` in the `storage.map.set(...)` / `initial[...]` that writes a version-1 envelope or a test
    text; `:264` the comment "the envelope stays version 1" to "the envelope is version 2 since T10a";
    `:298` `[1, 1, 'sg.history.v1']` to `[2, 2, 'sg.history.v2']`; `:396` `[0, 2, 99]` to `[0, 1, 99]`.
11. New `describe('history: stored puzzles and the version-2 store (T10a)', ...)` with the Tests table, using the
    file's `realResult`, `fakeStorage`, `legacy`, `seeds` and `resultWith`.
12. Documents:
    - `DEVELOPERGUIDE.md`, "Puzzle history": `(sg.history.v1,` becomes `(sg.history.v2,`; "and the envelope stays
      `{ version: 1, entries }` under the same key" becomes "and the envelope is `{ version: 2, entries }`"; append
      the paragraph: "Since improve-generating-v5 the store is version 2 (`SG.history.STORAGE_KEY`,
      `sg.history.v2`). An entry is either a **recipe** (`kind: 'recipe'`: the fields above; every entry of the
      version-1 store, `sg.history.v1`, becomes one, read once when no version-2 store exists and never written
      back) or a **stored puzzle** (`kind: 'stored'`, made from every result that records its generator version):
      the recipe fields plus `generatorVersion`, `ratingVersion`, `mode` (`canonical`, or `timed` for a result
      returned at the time limit), `digest` (of the givens, the solution and the structure) and `data`, the result
      wire version 2 without its dig log, timings and work, encoded with `SG.cache.encodeData`. The id of a stored
      puzzle joins its recipe key, its two versions, its mode and its digest, so the same seed made by another
      generator, or returned at the time limit, is another entry. `SG.history.restore(entry)` rebuilds the result of
      a stored entry without generating anything (null for a recipe). A stored entry whose data does not decode to
      exactly what its fields say is dropped when the list is read. An empty version-2 list stays empty (the
      version-1 list is not read again), and a failed write leaves the version-1 data as it was." In "The UI
      modules" table, row `SG.history`: `sg.history.v1` becomes `sg.history.v2`. In "Cache and pre-generation":
      "(its store stays version 1)" becomes "(its store is version 2 since improve-generating-v5)".
    - `DEVELOPERGUIDE.vn.md`, "Lịch sử các đề": the same three edits (`sg.history.v1` to `sg.history.v2`; the
      envelope sentence to "và lớp bọc là `{ version: 2, entries }`") and the paragraph: "Từ improve-generating-v5,
      kho lưu là phiên bản 2 (`SG.history.STORAGE_KEY`, `sg.history.v2`). Một mục hoặc là một **công thức**
      (`kind: 'recipe'`: các trường ở trên; mọi mục của kho phiên bản 1, `sg.history.v1`, đều trở thành công thức,
      được đọc một lần khi chưa có kho phiên bản 2 và không bao giờ được ghi ngược lại) hoặc là một **đề đã lưu**
      (`kind: 'stored'`, tạo từ mọi kết quả có ghi phiên bản trình sinh đề): các trường của công thức cùng với
      `generatorVersion`, `ratingVersion`, `mode` (`canonical`, hoặc `timed` cho kết quả trả về khi hết thời gian),
      `digest` (của các ô cho sẵn, lời giải và cấu trúc) và `data`, tức wire kết quả phiên bản 2 bỏ đi nhật ký
      đào, thời gian và số liệu công việc, được mã hóa bằng `SG.cache.encodeData`. Mã của một đề đã lưu ghép khóa
      công thức, hai phiên bản, chế độ và digest của nó, nên cùng một seed do trình sinh đề khác tạo, hoặc được trả
      về khi hết thời gian, là một mục khác. `SG.history.restore(entry)` dựng lại kết quả của một mục đã lưu mà
      không tạo đề nào (null với một công thức). Một mục đã lưu có dữ liệu giải mã ra không đúng như các trường của
      nó nói sẽ bị bỏ khi đọc danh sách. Một danh sách phiên bản 2 rỗng vẫn rỗng (danh sách phiên bản 1 không được
      đọc lại), và một lần ghi thất bại để nguyên dữ liệu phiên bản 1."; the table row of "Các module giao diện" and,
      in "Bộ nhớ đệm và tạo sẵn đề", the words saying that the history store stays version 1 become "kho lịch sử là
      phiên bản 2 kể từ improve-generating-v5".
    - `USERGUIDE.md`: "`sg.history.v1` (the list of generated puzzles on the left, up to 100)" becomes
      "`sg.history.v2` (the list of generated puzzles on the left, up to 100, each with its puzzle; a list an older
      version kept under `sg.history.v1` is read once and left as it was)"; `USERGUIDE.vn.md`: "`sg.history.v1`
      (danh sách các đề đã tạo ở bên trái, tối đa 100)" becomes "`sg.history.v2` (danh sách các đề đã tạo ở bên
      trái, tối đa 100, mỗi mục kèm đề của nó; danh sách do phiên bản cũ hơn giữ trong `sg.history.v1` được đọc
      một lần và để nguyên)".
    - `generator/design.md`: §13.7 (`:1790`) "the history store stays 1" becomes "the history store is 2"; §12.1
      tree comment of `history.js` (`:1648`) `sg.history.v1` to `sg.history.v2`; §14.3 row `sg.history.v1` becomes
      `sg.history.v2` with `{ version: 2, entries: [...] }` and the two kinds of step 4.
13. Byte measurement: `H/evidence/T10a/bytes.cjs` loads the engine with `H/lib/load.cjs` (source `tree`), then runs
    `generator/js/ui/cache.js`, `generator/js/ui/history.js` and `generator/tests/fixtures/replay-wire.js` in the
    same context; it builds results from `SG.fixtures.replayWire` G09 to G13 (`SG.replay.fromPlainWire`, then
    `generatorVersion: 1`, `timed: false` set on the result) and from `SG.pipeline.run` of classic9/veryEasy and
    mega16/veryEasy seed 1 (`trace: 'off'`); for each it prints `<label> <bytes>` with bytes =
    `Buffer.byteLength(JSON.stringify(storedEntry))` of `SG.history.entryOf(result)` without `id`, then
    `max <bytes> x100 <bytes>`. It is not timed and does not use the lock (it generates two tiny puzzles, as a quick
    suite does). Save its output as `H/evidence/T10a/bytes.txt`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `a generated result gives a stored entry with its provenance` | `H.entryOf(realResult('classic9', 'easy', 3))` | `kind` `'stored'`, `generatorVersion` 1, `ratingVersion` 3, `mode` `'canonical'`, a 16-hex `digest`, the id of step 5 |
| same | `a stored entry restores the puzzle without generating` | `H.restore(e)` while `SG.pipeline.run` is replaced by a function that throws | givens, solution, rating, `exact`, `seed` equal to the result's; `generatorVersion` 1, `timed` false; `digLog`, `timings`, `work` undefined; `SG.pipeline.toWire(back).model` deep-equals `SG.pipeline.toWire(r).model` |
| same | `it survives a persistent storage` | `list.add(e)` on `fakeStorage()`, a second `createList` on the same storage | `H.restore(list()[0])` gives the same givens and solution; the stored text holds `"$t":"Int32Array"` and no raw typed array |
| same | `a timed and a canonical copy of one puzzle are two entries` | `e` and `H.entryOf(Object.assign({}, r, { timed: true }))` added to one list | 2 entries, modes `'timed'` and `'canonical'`, different ids |
| same | `a result without provenance stays a recipe` | `H.entryOf(resultWith(3))`; `H.entryOf(Object.assign({}, r, { generatorVersion: null }))` | `kind` `'recipe'`, id `H.keyOf(config, seed)`; `H.restore` of it is null |
| same | `damaged stored data is dropped when read` | `e` stored once each with: `data.givens.d[0]` changed, `data.v` 1, `generatorVersion` 2, `mode` `'x'`, `data` `'junk'` | each list reads `[]` |
| same | `the version-1 list is read once, written as version 2 and kept` | `H.LEGACY_STORAGE_KEY` holding `{ version: 1, entries: [legacy('5'), legacy('4')] }` | `seeds(list())` `['5', '4']`, kinds `'recipe'`; `H.STORAGE_KEY` holds version 2 with 2 entries; the legacy text unchanged |
| same | `an empty version-2 list is not filled from version 1` | the legacy envelope above and `{ version: 2, entries: [] }` under `H.STORAGE_KEY` | `list()` `[]` |
| same | `a failed migration write keeps the version-1 data` | the legacy envelope; `storage.failing = true` before the first `list()` | `seeds(list())` `['5', '4']`, `persistent()` false, the legacy text unchanged, no `H.STORAGE_KEY` item |
| same | `a custom key reads a legacy store only when one is named` | legacy data under `'sg.history.v1'` and under `'k1'`; `createList({ storage, key: 'k2' })`, then `createList({ storage, key: 'k3', legacyKey: 'k1' })` | `[]`; then the `'k1'` entries |
| same | `a version-1 write after the migration changes nothing` | after the migration, a new version-1 envelope under `H.LEGACY_STORAGE_KEY` | `seeds(list())` unchanged |

## Documentation

Step 12, both guides in both languages and `generator/design.md`.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` | generator | `0 failed` | 15 min |
| `node generator/tests/artifacts/improve-generating-v5/evidence/T10a/bytes.cjs` | `Q:\git\sudoku` | 7 lines and `max`; `x100` at most 2,097,152 | 2 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T10a` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T10a` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop with a `QUESTION:` when `x100` of the byte measurement exceeds 2,097,152 (plan §4.5: 100 entries could exceed
  2 MB), with the seven numbers; do not shrink the snapshot on your own.
- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than those of step 10 fails, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10a-B01 | A generated puzzle is saved with its puzzle and provenance; old lists stay readable as recipes | the new tests | `H/evidence/T10a/qt.txt` |
| T10a-B02 | 100 saved puzzles fit in 2 MB | `bytes.cjs` | `H/evidence/T10a/bytes.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10a-T01 | Identity with versions, mode and digest; timed and canonical copies distinct | the tests | `qt.txt` |
| T10a-T02 | Owned JSON codec with typed arrays; strict validation; damaged data dropped | the tests | `qt.txt` |
| T10a-T03 | One-time migration; legacy bytes kept on failure; empty v2 respected; custom-key rule | the tests | `qt.txt` |
| T10a-T04 | Guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T10a-T05 | Every locked command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T10a/runs.txt` |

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
