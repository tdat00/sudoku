# T09b: Cache schema 4 and the shared data codec

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (cache schema 4), §6.2 T-8 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T09a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.5 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

The puzzle cache keys every entry by the generator version and the rating version as well as every option, so a
puzzle made by another search or rating is never served as the answer to today's request, and a time-limited result
(T20a, T20b) can never be stored as a seed's canonical answer. Its JSON codec for typed arrays becomes public, so
that the history (T10b) stores snapshots with the same, tested encoding.

## Authority and fixed points

- Plan §4.5 "Cache schema 4": the stable key explicitly includes the effective `generatorVersion` and the current
  `SG.difficulty.RATING_VERSION` together with every effective option; schema-3 entries are not served; a timed
  result is never inserted under a canonical request key. "Persistence" of history v2: reuse the cache's data codec,
  not its admission policy.
- Pack-author rulings: the key is today's key with `'g' + norm.generatorVersion` and
  `'r' + SG.difficulty.RATING_VERSION` appended; the codec is exported as `SG.cache.encodeData` and
  `SG.cache.decodeData` (today's `encode` and `decode`, unchanged); `classificationProblem` (used by `serialize` on
  write and by `deserialize` on read, before `fromWire`) refuses a result or decoded wire without an own integer
  `generatorVersion` of at least 1, without an own `timed` that is exactly `false`, or whose configuration does not
  normalize or normalizes to another `generatorVersion` than the recorded producer version. This is the cache's
  admission policy; it is not applied to history snapshots.
- Must not change: `STORAGE_KEY` (`sg.cache.v1`), the LRU, the pool rules, `COSTS`, the replay check
  (`sameResult`), the texts, the codec's encoding.

## Scope

- **Change:** `generator/js/ui/cache.js` (header comment `:22-41`; `SCHEMA_VERSION` and its comment `:52-53`;
  `buildKey` `:126-129`; `classificationProblem` `:284-288`; the `SG.cache` object `:1570-1594`);
  `generator/tests/suites/cache.test.js` (new `describe`; the two assertions of step 5); `DEVELOPERGUIDE.md`,
  `DEVELOPERGUIDE.vn.md` ("Cache and pre-generation"), `generator/design.md` (§13.7 `:1790`, §14.3).
- **Create:** `H/evidence/T09b/`.
- **Allowlist** (`SCOPE`): `generator/js/ui/cache.js,generator/tests/suites/cache.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T09b/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/engine generator/js/ui/history.js generator/js/ui/export.js generator/js/worker core player generator/tests/fixtures USERGUIDE.md USERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `SCHEMA_VERSION = 4`; its comment: "Schema version of the stored list; changing it purges every older cache (4:
   the generator and rating versions in the key, improve-generating-v5; 3: rating v3, MS17b)." Header: replace
   "(schema 3: rating v3; a schema-2 list is dropped, not migrated)" by "(schema 4: the generator and rating versions
   are part of the key; an older list is dropped, not migrated)", and after "an unrated result is refused too." add
   "A time-limited result (`timed: true`) and a result without a recorded generator version are refused as well."
2. `buildKey(norm, seedText)`: append `'g' + norm.generatorVersion` and `'r' + SG.difficulty.RATING_VERSION` to the
   joined list, after `stableStringify(norm.variantOptions)`.
3. `classificationProblem(holder, rating, cellCount)`: after the `exact` test add, in this order:
   `if (!hasOwn(holder, 'generatorVersion') || !Number.isInteger(holder.generatorVersion) ||`
   `holder.generatorVersion < 1) return 'generatorVersion';` (two lines),
   `if (!hasOwn(holder, 'timed') || holder.timed !== false) return 'timed';`, and
   `const info = keyInfo(holder.config);` `if (info === null || info.norm.generatorVersion !==`
   `holder.generatorVersion) return 'config.generatorVersion';` (`keyInfo` normalizes with
   `SG.pipeline.normalizeConfig`; a configuration that does not normalize gives null). Its comment: "Why the
   exactness flag, the provenance (the producer's generator version, which the configuration must state too, and
   `timed`, which must be an own false) or the rating of `holder` (a result or a decoded wire) cannot enter or leave
   the cache". The write path (`serialize`, used by `put`) and the read path (`deserialize`, used by every read
   through `entryResult`, which removes a refused entry) already call it; no other change there.
4. `SG.cache` gains `encodeData: encode` and `decodeData: decode` (after `deserialize`); the API list of the header
   gains "encodeData(value) / decodeData(value) (the JSON-safe codec of `serialize`, shared with the history)".
5. Existing assertions this task updates, and no other: `cache.test.js:659` `expect(C.VERSION).toBe(3);` becomes
   `toBe(4)`, and `cache.test.js:670` `expect(stored(storage).version).toBe(3);` becomes `toBe(4)`. Two test inputs
   change too, because the cache now refuses a configuration that does not normalize and samurai `easy` is hidden
   (samurai offers `veryEasy`, `normal`, `hard`, `expert` and `master`, `multigrid.js:321`): in `cache:
   serialisation`, the `CASES` entry `{ variantId: 'samurai', difficulty: 'easy', seed: 5, trace: 'full' }` (`:426`)
   and the `config` of `re-applies the trace verbosity of the request (the downgrade rule included)` (`:492`) use
   `difficulty: 'veryEasy'`; every assertion stays (samurai's 369 cells still exceed `FULL_TRACE_MAX_CELLS`, 300, so
   the downgrade rule is still exercised). No product path is affected: `putResult` and `entryResult` already require
   a configuration that normalizes (`cache.js:833-834` and `:845-846` at `d8202ca9`).
6. Tests of the Tests table in `cache.test.js`: a nested `describe('schema 4 and the provenance in the key (T09b)',
   ...)` placed at the end of `describe('cache: version 3 and the complete classification (MS17b)', ...)`
   (`:624`), so that it uses that block's `beforeEach`, `EASY`, `runOnce` and `wireOf`, and the file's helpers
   `memoryStorage`, `putEntry`, `stored`, `keysOf` and `key`.
7. Documents:
   - `DEVELOPERGUIDE.md`, "Cache and pre-generation": replace "so `SG.difficulty.RATING_VERSION` and the cache
     schema are 3: a schema-2 list is purged (not migrated, not stamped as current)," by "so
     `SG.difficulty.RATING_VERSION` is 3; the cache schema is 4 (improve-generating-v5): its key holds the generator
     version and the rating version besides every effective option, an older list is purged (not migrated, not
     stamped as current), a time-limited result is never stored,". `DEVELOPERGUIDE.vn.md`, "Bộ nhớ đệm và tạo sẵn
     đề": replace "nên `SG.difficulty.RATING_VERSION` và phiên bản lược đồ của bộ nhớ đệm đều là 3: danh sách lược
     đồ 2 bị bỏ (không chuyển đổi, không đóng dấu thành bản hiện tại)," by "nên `SG.difficulty.RATING_VERSION` là
     3; lược đồ của bộ nhớ đệm là 4 (improve-generating-v5): khóa của nó chứa phiên bản trình sinh đề và phiên bản
     tính điểm bên cạnh mọi tùy chọn có hiệu lực, danh sách của lược đồ cũ hơn bị bỏ (không chuyển đổi, không đóng
     dấu thành bản hiện tại), một kết quả trả về khi hết thời gian không bao giờ được lưu,". When the line breaks of
     the existing sentence differ, keep the paragraph's wrapping at most 120 columns.
   - `generator/design.md` §13.7 (`:1790`): "the cache schema is 3 too" becomes "the cache schema is 4"; §14.3, row
     `sg.cache.v1`: "`{ version: 3, entries:" becomes "`{ version: 4, entries:" and "(version 3 = rating v3, MS17b:"
     becomes "(version 4 = the generator and rating versions in the key, improve-generating-v5; version 3 = rating
     v3, MS17b:". §15.2, the `cache.test.js` row: before the row's closing `|`, append "; since improve-generating-v5
     (T09b) the schema 4: the generator and rating versions in the key, an older list purged, a time-limited or
     unversioned result refused on write and on read, and the shared data codec". §18's MS17b row ("Rating and cache
     version 3") stays as the dated record it is.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/cache.test.js` | `the key holds the generator and the rating version` | `C.configKey({ variantId: 'classic4', difficulty: 'veryEasy', seed: 5 })` and the same with `generatorVersion: 2` | the first ends with `'\|g1\|r3'`, the second with `'\|g2\|r3'`; they differ |
| same | `a schema-3 list is purged, not served` | a store created with `version: 3` holding `runOnce(EASY)`, then a default store on the same storage | `list()` is `[]`; after `putEntry`, `stored(storage).version` is 4 |
| same | `a time-limited result never enters` | `Object.assign({}, runOnce(EASY), { timed: true })` | `C.serialize` throws `GenerationError`; `C.put` false; `stats().count` unchanged |
| same | `timed must be an own false` | `const r = Object.assign({}, runOnce(EASY))` (a fresh copy per case: `runOnce` keeps one shared result) with `timed` deleted; with `timed` each of `'false'`, `0`, `null` | `C.serialize` throws `GenerationError` and `C.put` false for each |
| same | `a result without a generator version never enters` | a fresh `Object.assign({}, runOnce(EASY))` per case with `generatorVersion` deleted, and with `null`, `0`, `'1'` | `C.put` false for each |
| same | `the producer must match its configuration` | `made = runOnce(EASY)`, `other = made.generatorVersion === 1 ? 2 : 1`; `Object.assign({}, made, { generatorVersion: other })` (only the producer changed); `Object.assign({}, made, { config: Object.assign({}, made.config, { generatorVersion: other }) })` (only the configuration changed) | `C.serialize` throws `GenerationError` and `C.put` false for both |
| same | `a stored wire that says timed is not served` | `wireOf(runOnce(EASY))` with `timed: true` | `C.deserialize` throws `GenerationError` |
| same | `a stored wire whose producer was changed is not served` | `w = wireOf(runOnce(EASY))` (a fresh copy per case), `other = w.generatorVersion === 1 ? 2 : 1`; `w` with `generatorVersion: other` and its `config` unchanged; a second fresh `w` with `config.generatorVersion: other` and `generatorVersion` unchanged | `C.deserialize` throws `GenerationError` for both (a read through `entryResult` then removes the entry) |
| same | `the shared codec round-trips typed arrays and non-finite numbers` | `{ a: Int32Array.from([1, -2]), b: [Uint8Array.from([3])], c: Infinity }` | `C.decodeData(JSON.parse(JSON.stringify(C.encodeData(x))))` deep-equals `x`, with the same typed-array classes |

## Documentation

Step 7. No user-guide change (nothing visible changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G cache,pipeline,history,export,worker,help,ui-contract` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T09b` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T09b` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than the two of step 5 fails, or if `E0` (with `WINDOW T09b` when it
  names a differing chunk) or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T09b-B01 | A request is never answered with a puzzle of another generator or rating version, nor with a time-limited one | the new tests | `H/evidence/T09b/qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T09b-T01 | Schema 4 key with the generator and rating versions; schema 3 purged | the new tests; the two updated assertions | `qt.txt` |
| T09b-T02 | The codec is shared unchanged (`encodeData`, `decodeData`) | the codec test | `qt.txt` |
| T09b-T03 | Guides in both languages and design updated; `help` green | `QT-G help` | the diff |
| T09b-T04 | Every command inside the approved manifest; puzzles unchanged | `E0`, `H520`, `runs.txt` | `H/evidence/T09b/runs.txt` |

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
| Start, end, duration | 2026-11-27 22:04 to 22:54 +07:00, 50 min (developer's own: 22:02:39 to 22:40:15) |
| Waiting for rulings | about 5 min (22:07 to 22:12) |
| Agent id, model | `0ce79ace-f312-4ddf-875c-235b960af7a9`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 65 calls; 6,921,012 input, 34,551 output, 6,647,097 cache-read |
| AI credits | 169.49 |
| Questions and rulings | `QUESTION:` 1, two `cache: serialisation` cases serialized a hidden level (samurai easy) and hit the new refusal: SA-Opus ruled the inputs change to `veryEasy` (hidden levels never reach the cache in the product); `QUESTION:` 2, two pre-existing over-length lines in `cache.js` re-wrapped whitespace-only (new check-list 4.2 rule). `design.md` §15.2 `cache.test.js` row appended. Amendments in `8080616f` |
| Fix rounds | 0 (the second turn completed the task after the ruling) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 45 paths`; `VERIFY-T09b-E0-T09b-cmp` `E0 EQUAL 55 keys`; `VERIFY-T09b-H520-T09b-merge` all 520 unchanged; `VERIFY-G-T09b` 8 shards 0 failed (2439, 59, 159, 108, 1776, 75, 160, 70), 479.2 s; `VERIFY-P-T09b` 3002 passed, 111.1 s; FMT ok |
| Commit | the commit "improve-generating-v5 T09b: cache schema 4 and the shared data codec" |
| Issues and named items | None. The developer wrote `runs.txt` by hand from the printed lock lines (its first capture was empty). Allowance: E0-T09b 556.8 s of 1,280; H520-T09b 276.2 of 750 |
