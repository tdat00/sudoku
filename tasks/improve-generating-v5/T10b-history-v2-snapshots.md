# T10b: History v2: stored snapshots, validation and restore

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (history v2: identity, persistence, restore), §6.2 T-8 (Q-IG5-1 (a), IG-S-Q01; TD-7) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T10a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 40 min (BYTES, E0 and H520 inside the campaign manifest) |

## Goal

Every puzzle the page generates is saved in the history with the puzzle itself, not only its recipe, under an
identity that names the generator, the rating model and the result mode, so it can later be opened, printed and
exported exactly as it was even after the search changes (T10c, T11). Damaged or inconsistent saved data is dropped
entry by entry, never trusted. The panel keeps today's behaviour until T10c.

## Authority and fixed points

- Plan §4.5 "History v2": a stored entry has its own kind and an identity of recipe, generator and rating versions,
  result mode and a digest of givens, solution and structure; an owned JSON-safe encoding of the compact wire (v2
  without `digLog`, `timings`, `work`) through the shared codec, strictly validated; the byte measurement and its
  2 MB stop. §6.2 T-8 (persistent round trips, timed against canonical, historical-version snapshot restore).
- Pack-author rulings: the digest is FNV-1a over a canonical JSON text of the givens, the solution and the complete
  plain model of the wire; `snapshotProblem` checks one entry, catches every failure of malformed data and never
  imposes today's rating version or today's list of generator versions; `restore` regenerates, re-rates and counts
  nothing; a recipe carries no `kind` field (absent = recipe); every version-1 entry becomes a recipe.
- Must not change: `keyOf`, `overridesOf`, the recipe fields, the controller (`createController`, `:284-414`), the
  texts, `LIMIT`; `generator/js/ui/cache.js`, `export.js`, `app.js`.

## Scope

- **Change:** `generator/js/ui/history.js` (header; constants; `entryOf` `:66-93`; `idOf`, `withId`, `storedEntry`,
  `validEntry` `:95-119`; the migration conversion of T10a in `createList`; the `SG.history` object; new functions of
  steps 2 to 9); `generator/tests/suites/history.test.js` (the edits of step 11 and a new `describe`);
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md` (step 12).
- **Create:** `H/evidence/T10b/bytes.cjs` (step 13), `H/evidence/T10b/`.
- **Allowlist** (`SCOPE`): `generator/js/ui/history.js,generator/tests/suites/history.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T10b/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/ui/cache.js generator/js/ui/export.js generator/js/ui/app.js generator/js/engine generator/js/worker core player generator/tests/fixtures USERGUIDE.md USERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Constants: `STORED = 'stored'`; `MODES = Object.freeze(['canonical', 'timed'])`; `DIGEST = /^[0-9a-f]{16}$/`.
2. `canonicalText(value)`: `undefined` and `null` give `'null'`; a boolean, a string or a finite number gives
   `JSON.stringify(value)`; another number gives `JSON.stringify(String(value))`; an array or a typed array
   (`ArrayBuffer.isView`) gives `'[' + Array.from(value, canonicalText).join(',') + ']'`; another object gives
   `'{' + keys.sort().map(function (k) { return JSON.stringify(k) + ':' + canonicalText(value[k]); }).join(',') +
   '}'`, `keys` being `Object.keys(value)` without the keys whose value is `undefined`.
3. `digestOf(wire)`: `const text = canonicalText({ givens: wire.givens, solution: wire.solution, model:
   wire.model });` (`wire.model` is the complete plain model of `SG.pipeline.toWire`: units, unit metadata, every
   layout field, cages with `distinct`, inequalities, symbols, fixed cells), hashed with 32-bit FNV-1a over
   `text.charCodeAt(i)` (`h ^= code; h = Math.imul(h, 16777619) >>> 0;`) twice, from the offsets `0x811c9dc5` and
   `0x2f6b1d3a`; the result is the two hashes as 8 lowercase hex digits each (`padStart(8, '0')`): 16 characters.
4. `compactWireOf(result)`: `const wire = SG.pipeline.toWire(result); delete wire.digLog; delete wire.timings;
   delete wire.work; return wire;`.
5. `recipeOf(result)`: today's body of `entryOf` without the final `withId` (null where `entryOf` returns null
   today). `entryOf(result)`: `const recipe = recipeOf(result); if (recipe === null) return null;` then, when
   `isVersion(result.generatorVersion)`, `isVersion(recipe.ratingVersion)`, `typeof result.timed === 'boolean'`,
   `result.model` and `result.solution` hold: `const wire = compactWireOf(result);` and `recipe` gets `kind: STORED`,
   `generatorVersion: result.generatorVersion`, `mode: result.timed ? 'timed' : 'canonical'`, `digest:
   digestOf(wire)`, `data: SG.cache.encodeData(wire)`. Return `withId(recipe)`. A result without these stays a
   recipe, with no `kind` field.
6. `idOf(e)`: a recipe keeps today's id; for `e.kind === STORED`: `['stored', <today's id of its recipe fields>,
   'g' + e.generatorVersion, 'r' + e.ratingVersion, e.mode, e.digest].join('|')`.
7. `storedEntry(e)`: today's fields (with T10a's copy of `variantOptions`); for `e.kind === STORED` also `kind`,
   `generatorVersion`, `mode` and `digest` as they are and `data: JSON.parse(JSON.stringify(e.data))` (an owned copy
   of the JSON-safe snapshot, so no caller and no memory copy shares it). A recipe writes no `kind`. The migration
   of T10a converts each version-1 entry with `copyOf(Object.assign({}, e, { kind: undefined }))`, so every one is
   a recipe.
8. `snapshotProblem(e)`, the whole body in `try { ... } catch (err) { return 'data'; }`; it returns the first
   failing name, or null: `const wire = SG.cache.decodeData(e.data);` not an object: `'data'`; `wire.v !==
   SG.pipeline.WIRE_VERSION`: `'v'`; `wire.generatorVersion !== e.generatorVersion`: `'generatorVersion'`;
   `wire.timed !== (e.mode === 'timed')`: `'timed'`; `typeof wire.exact !== 'boolean'`: `'exact'`; `wire.model`
   not an object, or its `cellCount` not an integer of at least 1, or its `variantId` not a string, or its `layout`
   not an object: `'model'`; `wire.givens` or `wire.solution` not a typed array of `cellCount` values: `'givens'`
   or `'solution'`; `wire.rating` not an object or `wire.rating.ratingVersion !== e.ratingVersion`: `'rating'`;
   `const shown = recipeOf({ config: wire.config, seed: wire.seed, rating: wire.rating, givens: wire.givens });`
   null: `'config'`; `wire.model.variantId !== shown.variantId`: `'model.variantId'`; for each name of
   `STORED_FIELDS`, in order, `canonicalText(shown[name]) !== canonicalText(e[name])`: `'recipe.' + name`;
   `digestOf(wire) !== e.digest`: `'digest'`. It builds no model and runs no solver.
9. `validEntry(e)`, the whole body in `try { ... } catch (err) { return false; }`: today's test; `e.kind` must be
   undefined or `STORED`; a stored entry also needs `isVersion(e.generatorVersion)`, `isVersion(e.ratingVersion)`,
   `MODES.indexOf(e.mode) !== -1`, `DIGEST.test(e.digest)` and `snapshotProblem(e) === null`. A bad entry is
   dropped alone; the other entries of the list are read.
10. `restore(entry)`: null when `entry` is not an object with `kind === STORED`; otherwise, with `damaged()` =
    `new SG.errors.GenerationError('unexpected', { message: 'damaged saved puzzle' })`: throw `damaged()` unless
    `snapshotProblem(entry) === null`; `const result = SG.pipeline.fromWire(SG.cache.decodeData(entry.data));`
    throw `damaged()` unless `SG.model.validate(result.model, { solve: false }).ok`, unless
    `SG.model.isSolution(result.model, result.solution)` and unless every non-zero given equals the solution; return
    `result` (owned: the decoded arrays are new; its `digLog`, `timings` and `work` stay undefined). It never
    generates, re-rates or counts solutions. `SG.history` gains `restore`; the header comment says what steps 2 to
    10 do (two kinds, identity, compact snapshot, owned copies, damaged data dropped entry by entry, restore).
11. Existing assertions of `history.test.js` this task updates, and no other (old text, then new text): `:81`
    `expect(e.id).toBe(H.keyOf(r.config, r.seed));` to `expect(e.id).toBe(['stored', H.keyOf(r.config, r.seed),
    'g' + r.generatorVersion, 'r' + r.rating.ratingVersion, 'canonical', e.digest].join('|'));`; `:162-164` the key
    list to `['clues', 'data', 'digOrder', 'digest', 'generatorVersion', 'kind', 'level', 'maxAttempts', 'mode',
    'ratingVersion', 'requested', 'score', 'seed', 'symbolMode', 'symmetry', 'variantId', 'variantOptions']`; `:167`
    `expect(back.id).toBe(H.keyOf(r.config, r.seed));` to `expect(back.id).toBe(e.id);`; `:174` `var r =
    realResult('classic9', 'easy', 3);` to `var r = Object.assign({}, realResult('classic9', 'easy', 3),
    { generatorVersion: null });`. New `describe('history: stored puzzles (T10b)', ...)` with the Tests table, using
    the file's `realResult`, `fakeStorage`, `resultWith` and `seeds`; a helper `storedText(entries)` =
    `JSON.stringify({ version: 2, entries: entries.map(function (e) { var c = JSON.parse(JSON.stringify(e)); delete
    c.id; return c; }) })` writes test data under `H.STORAGE_KEY`; `r = realResult('classic9', 'easy', 3)`, `e =
    H.entryOf(r)`.
12. Documents:
    - `DEVELOPERGUIDE.md`, "Puzzle history", after the paragraph of T10a: "An entry is either a **recipe** (the
      fields above, without `kind`; every entry of the version-1 store becomes one) or a **stored puzzle** (`kind:
      'stored'`, made from every result that records its generator version): the recipe fields plus
      `generatorVersion`, `mode` (`canonical`, or `timed` for a result returned at the time limit), `digest` (of the
      givens, the solution and the complete model) and `data`, the result wire version 2 without its dig log,
      timings and work, encoded with `SG.cache.encodeData`. The id of a stored puzzle joins its recipe key, its
      generator and rating versions, its mode and its digest, so the same seed made by another generator, or
      returned at the time limit, is another entry. `SG.history.restore(entry)` rebuilds the result of a stored
      entry without generating, rating or counting anything (null for a recipe). A stored entry whose data does not
      decode to exactly what its fields say is dropped when the list is read; the other entries stay."
    - `DEVELOPERGUIDE.vn.md`, "Lịch sử các đề", after the paragraph of T10a: "Một mục hoặc là một **công thức** (các
      trường ở trên, không có `kind`; mọi mục của kho phiên bản 1 đều trở thành công thức) hoặc là một **đề đã lưu**
      (`kind: 'stored'`, tạo từ mọi kết quả có ghi phiên bản trình sinh đề): các trường của công thức cùng với
      `generatorVersion`, `mode` (`canonical`, hoặc `timed` cho kết quả trả về khi hết thời gian), `digest` (của các
      ô cho sẵn, lời giải và toàn bộ mô hình) và `data`, tức wire kết quả phiên bản 2 bỏ đi nhật ký đào, thời gian
      và số liệu công việc, được mã hóa bằng `SG.cache.encodeData`. Mã của một đề đã lưu ghép khóa công thức, phiên
      bản trình sinh đề và phiên bản tính điểm, chế độ và digest của nó, nên cùng một seed do trình sinh đề khác
      tạo, hoặc được trả về khi hết thời gian, là một mục khác. `SG.history.restore(entry)` dựng lại kết quả của
      một mục đã lưu mà không tạo đề, không tính điểm và không đếm gì cả (null với một công thức). Một mục đã lưu có
      dữ liệu giải mã ra không đúng như các trường của nó nói sẽ bị bỏ khi đọc danh sách; các mục khác vẫn còn."
    - `generator/design.md` §14.3, row `sg.history.v2`: add "two kinds: a recipe (no `kind`) and a stored puzzle
      (`kind: 'stored'`, `generatorVersion`, `mode`, `digest`, `data`)".
13. Byte measurement: `H/evidence/T10b/bytes.cjs` (run through the lock as the campaign family `BYTES-T10b`:
    `Invoke-Dv3Node -Task 'IG5-T10b-bytes' -NodeArgs
    @('generator/tests/artifacts/improve-generating-v5/evidence/T10b/bytes.cjs')`) loads the engine with
    `H/lib/load.cjs` (source `tree`), then runs `generator/js/ui/cache.js`, `generator/js/ui/history.js` and
    `generator/tests/fixtures/replay-wire.js` in the same context with `vm.runInThisContext`; it builds results from
    `SG.fixtures.replayWire` G09 to G13 (`SG.replay.fromPlainWire`, then `generatorVersion: 1`, `timed: false` and
    `config.generatorVersion: 1` set on the result) and from `SG.pipeline.run` of classic9/veryEasy and
    mega16/veryEasy seed 1 (`trace: 'off'`); for each it prints `<label> <bytes>` with bytes =
    `Buffer.byteLength(JSON.stringify(entry without id))` of `SG.history.entryOf(result)`, then `max <bytes> x100
    <bytes>`, and writes the same lines with CRLF to `H/evidence/T10b/bytes.txt`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/history.test.js` | `a generated result gives a stored entry with its provenance` | `e` | `kind` `'stored'`, `generatorVersion` 1, `ratingVersion` 3, `mode` `'canonical'`, `digest` matching `/^[0-9a-f]{16}$/`, the id of step 6 |
| same | `a stored entry restores the puzzle without generating` | `H.restore(e)` while `SG.pipeline.run`, `SG.digger.generate` and `SG.difficulty.rate` are replaced by functions that throw (put back in `finally`) | givens, solution, rating, `exact`, `seed` equal to `r`'s; `generatorVersion` 1, `timed` false; `digLog`, `timings`, `work` undefined; `SG.pipeline.toWire(back).model` deep-equals `SG.pipeline.toWire(r).model` |
| same | `it survives a persistent storage` | `list.add(e)` on `fakeStorage()`, a second `createList` on the same storage | `H.restore(list()[0])` gives `r`'s givens and solution; the stored text holds `"$t":"Int32Array"` |
| same | `a timed and a canonical copy of one puzzle are two entries` | `e` and `H.entryOf(Object.assign({}, r, { timed: true }))` added to one list | 2 entries, modes `'timed'` and `'canonical'`, different ids |
| same | `a result without provenance stays a recipe` | `H.entryOf(resultWith(3))`; `H.entryOf(Object.assign({}, r, { generatorVersion: null }))` | `'kind' in entry` false, id `H.keyOf(config, seed)`; `H.restore` of it is null |
| same | `damaged stored data is dropped when read` | `storedText([x])` under `H.STORAGE_KEY`, `x` = a fresh deep copy `JSON.parse(JSON.stringify(e))` for each change, with, one at a time: `data.givens.d[0]` set to 9 minus itself, `data.v` 1, `generatorVersion` set to `e.generatorVersion + 1` (the wire's producer unchanged), `mode` `'x'`, `data` `'junk'`, `digest` `'zz'` | each list reads `[]` |
| same | `a malformed entry is dropped alone` | `storedText([e, bad])`, `bad` = `H.entryOf(realResult('classic9', 'easy', 4))` with `data.model.layout` set to `null` | `seeds(list())` `['3']` |
| same | `fields that disagree with the snapshot drop the entry` | `storedText([x])`, `x` = a fresh deep copy of `e` for each change, with, one at a time: `seed` `'99'`; `score` plus 1; `data.config.maxAttempts` 3; `data.rating.score` plus 100; `data.seed` 99 | each list reads `[]` |
| same | `a change of the structure alone is caught by the digest` | `storedText([x])`, `x` = a fresh deep copy of `e` with the values at index 0 and 80 of `data.model.layout.cellRegion.d` swapped | the list reads `[]` |
| same | `restore refuses malformed data` | `H.restore(Object.assign({}, e, { data: 'junk' }))`; `H.restore(Object.assign({}, e, { digest: '0000000000000000' }))` | each throws `SG.errors.GenerationError` with code `unexpected` |
| same | `the saved puzzle belongs to the list` | for each of `createList({ storage: null })` and `createList({ storage: fakeStorage() })`, its own fresh entry `f = H.entryOf(r)`: `list.add(f)`, then `f.data.givens.d[0] = 9`, then `list.list()[0].data.givens.d[0] = 9` | `Array.from(H.restore(list.list()[0]).givens)` equals `Array.from(r.givens)` for both |
| same | `a saved puzzle of an earlier generator and rating version restores as it was` | `old` = `realResult('classic4', 'veryEasy', 3)` copied with `generatorVersion: 1`, `config` copied with `generatorVersion: 1`, `rating` copied with `ratingVersion: 2`; `list.add(H.entryOf(old))` on `fakeStorage()`; a second list on the same storage; `H.restore(list()[0])` while `SG.pipeline.run`, `SG.digger.generate` and `SG.difficulty.rate` throw | `generatorVersion` 1, `rating` deep-equals `old.rating` (`ratingVersion` 2), `exact` equals `old.exact`, givens and solution equal, `SG.pipeline.toWire(back).model` deep-equals `SG.pipeline.toWire(old).model`. The literals 1 and 2 stay as they are through T18a |

## Documentation

Step 12 (both developer guides, `generator/design.md`). No user-guide change (nothing visible changes yet).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G history,export,cache,result-view,ui-contract,help,i18n` | generator | `0 failed` | 15 min |
| `BYTES-T10b` (step 13) | `Q:\git\sudoku` | `exit=0`; 7 lines and `max`; `x100` at most 2,097,152, or the measured 2,122,200 accepted by the pack author's ruling (samurai, 21,222 bytes per entry) | 540 s |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T10b` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T10b` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop with a `QUESTION:` when `x100` of the byte measurement exceeds 2,097,152 (plan §4.5: 100 entries could exceed
  2 MB), with the seven numbers; do not shrink the snapshot on your own. Ruling (2026-11-27): the measured 2,122,200
  (`H/evidence/T10b/bytes.txt`) is accepted; continue with the gates in manifest order.
- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than those of step 11 fails, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10b-B01 | A generated puzzle is saved with its puzzle and provenance; a damaged entry never comes back | the new tests | `H/evidence/T10b/qt.txt` |
| T10b-B02 | 100 saved puzzles fit in 2 MB, or in the measured worst case accepted by ruling (100 samurai entries, 2,122,200 bytes, 1.2 % over) | `bytes.cjs` | `H/evidence/T10b/bytes.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T10b-T01 | Identity with versions, mode and digest; timed and canonical copies distinct | the tests | `qt.txt` |
| T10b-T02 | Digest over the complete model; per-entry validation of every stored claim; owned copies | the tests | `qt.txt` |
| T10b-T03 | Restore without generation, rating or counting; a historical-version snapshot keeps its versions | the tests | `qt.txt` |
| T10b-T04 | Guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T10b-T05 | Every locked command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T10b/runs.txt` |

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
| Start, end, duration | 2026-11-27 23:37 to 2026-11-28 00:26 +07:00, 49 min (developer's own: 23:36 to 00:13) |
| Waiting for rulings | about 5 min (23:44 to 23:49) |
| Agent id, model | `1b031865-9f2b-49e0-89fc-f628022ef8b7`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 77 calls; 10,522,926 input, 54,680 output, 10,323,533 cache-read |
| AI credits | 207.76 |
| Questions and rulings | `QUESTION:` 1, `BYTES-T10b` x100 = 2,122,200 over the 2,097,152 stop threshold (max entry 21,222, samurai): SA-Opus accepted it (plan §4.5 amended, N-10; no user-visible change, 100 entries kept) in `1dddf5fb`. Migration of a v1 entry carrying `kind`: dropped, accepted. One setup failure of `IG5-T10b-bytes` (path off by one folder) re-run once under 4.4 |
| Fix rounds | 0 (the second turn completed the gates after the ruling) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 50 paths`; `VERIFY-T10b-E0-T10b-cmp` `E0 EQUAL 55 keys`; `VERIFY-T10b-H520-T10b-merge` all 520 unchanged; `VERIFY-G-T10b` 8 shards 0 failed (2439, 59, 159, 108, 1794, 75, 160, 70), 480.0 s; `VERIFY-P-T10b` 3002 passed, 110.9 s; FMT ok |
| Commit | the commit "improve-generating-v5 T10b: History v2: stored snapshots, validation and restore" |
| Issues and named items | N-10 (byte measurement accepted). Developer note: every list read re-validates each stored entry; not measured (no listed timing run). Allowance: E0-T10b 560.3 s of 1,280; H520-T10b 275.7 of 750; BYTES-T10b 0.352 of 60 (2 runs) |
