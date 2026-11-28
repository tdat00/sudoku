# T09a: `generatorVersion` and result wire v2

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.5 (versions, `generatorVersion`, wire v2), §6.2 T-8 (Q-IG5-1 (a), IG-S-Q01) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T08 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 35 min (E0 and H520 inside the campaign manifest) |

## Goal

Every generated puzzle records which version of the search made it, and the result wire that crosses
`postMessage` becomes version 2 with that version, a `timed` flag and a strict `exact`. This is the first step of the
provenance that lets stored puzzles survive the later search change (version 2, T15 to T18b). Nothing a user sees
changes; old version-1 wires (the saved replay fixtures) are still read.

## Authority and fixed points

- Plan §4.5 "`generatorVersion`" and "Wire v2": a pipeline constant `SG.pipeline.GENERATOR_VERSION` (1 until T18a);
  the normalized configuration carries the effective version; only tests and the harness may request version 2; it
  is never read from a URL or the UI; an unsupported value raises the existing `pipeline.invalidOption`; wire v2 has
  the required `generatorVersion` (integer of at least 1), `timed` (boolean) and `exact` (own boolean), validated
  strictly (the existing `unexpected` error); v1 is read through an explicit legacy branch (`exact` absent = false,
  `timed` false, `generatorVersion` null); other versions are rejected; the wire fixtures G09 to G13 stay v1.
- Pack-author ruling: `toWire` writes v2 for a result whose `generatorVersion` is an integer of at least 1, and
  writes the version-1 wire, byte for byte as today, for a result without one (a result decoded from a v1 wire), so
  legacy data round-trips unchanged until T18a (the assertions `steps.test.js:289` and `player.test.js:221` stay).
- Must not change: puzzles, ratings, events, the request configurations the page and the store build (they never
  carry `generatorVersion`), `serialize` of `generator/tests/fixtures/perf-helper.js`, any fixture.

## Scope

- **Change:** `generator/js/engine/pipeline.js` (constants after `DEFAULT_TRACE` `:29`; the GenerateConfig comment
  `:49-54`; `normalizeConfig` `:60-112`; the PuzzleResult comment `:114-130`; the result object `:253-267`;
  `WIRE_VERSION` `:280`; `toWire` and its comment `:317-342`; `fromWire` and its comment `:344-376`; the export object
  `:378-389`); `generator/tests/suites/pipeline.test.js` (new `describe`; the assertions `:866-869` and `:1208`); `generator/tests/suites/worker.test.js` (the assertions of step 7);
  `generator/tests/suites/cache.test.js` (the four lines `:702-705`, as step 7 says); `DEVELOPERGUIDE.md`,
  `DEVELOPERGUIDE.vn.md`, `generator/design.md` (step 8).
- **Create:** `H/evidence/T09a/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/pipeline.js,generator/tests/suites/pipeline.test.js,generator/tests/suites/cache.test.js,generator/tests/suites/worker.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T09a/`.
- **Frozen** (`GUARD-HEAD`): `generator/js/ui generator/js/worker generator/js/engine/digger.js core player generator/tests/fixtures USERGUIDE.md USERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. After `const DEFAULT_TRACE = 'summary';` add:
   `const GENERATOR_VERSION = 1;` `const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([1, 2]);`
   `const WIRE_VERSION = 2;` `const LEGACY_WIRE_VERSION = 1;` (and delete the old `const WIRE_VERSION = 1;` at
   `:280`), plus `function isGeneratorVersion(x) { return Number.isInteger(x) && x >= 1; }`.
2. `normalizeConfig`, after the `variantOptions` check:
   `const generatorVersion = config.generatorVersion !== undefined` / `? config.generatorVersion : GENERATOR_VERSION;`
   (two lines) and, when `SUPPORTED_GENERATOR_VERSIONS.indexOf(generatorVersion) === -1`,
   `throw fail('pipeline.invalidOption', { option: 'generatorVersion', value: String(generatorVersion) });`. The
   returned object gains `generatorVersion: generatorVersion` as its last key. Add to the GenerateConfig comment:
   "generatorVersion (the version of the search, default `GENERATOR_VERSION`, one of
   `SUPPORTED_GENERATOR_VERSIONS`; tests and the harness may pass it, the page never does)".
3. The result object of `executeSteps`: after `exact: puzzle.exact === true,` add
   `generatorVersion: cfg.generatorVersion,` and `timed: false,`. PuzzleResult comment: "generatorVersion (the
   version of the search that made it; null for a result read from a version-1 wire: not recorded), timed (true only
   for a result returned at the time limit; always false from the pipeline)".
4. `toWire(result)`: `const legacy = !isGeneratorVersion(result.generatorVersion);`
   `const wire = legacy ? { v: LEGACY_WIRE_VERSION } : { v: WIRE_VERSION, generatorVersion:
   result.generatorVersion, timed: result.timed === true };` then assign, in today's order, `model`, `givens`,
   `solution`, `rating`, `exact` (`result.exact === true`), `seed`, `config`, `timings`, `attempts`, `warnings`,
   `digLog`, `target`, and `work` as today. Comment: "Wire version 2 carries `generatorVersion`, `timed` and an own
   boolean `exact`; a result without a recorded generator version (read from a version-1 wire) is written as that
   version-1 wire, so legacy data round-trips unchanged."
5. `fromWire(wire)`: keep the first test for `null`, non-object and `!wire.model` (`unsupported result format`);
   when `wire.v === WIRE_VERSION`: `isGeneratorVersion(wire.generatorVersion)`, `typeof wire.timed === 'boolean'`
   and `Object.prototype.hasOwnProperty.call(wire, 'exact') && typeof wire.exact === 'boolean'`, each failing with
   `fail('unexpected', { message: 'invalid result wire: <field>' })` (`<field>` = `generatorVersion`, `timed` or
   `exact`); when `wire.v === LEGACY_WIRE_VERSION`: no new check; any other `v`: `unsupported result format`. The
   returned result gains, after `exact`, `generatorVersion` (the wire's for v2, null for v1) and `timed` (the wire's
   for v2, false for v1). Rewrite the comment: v2 strict, v1 legacy (absent `exact` false, `timed` false,
   `generatorVersion` null), other versions rejected.
6. Export `GENERATOR_VERSION`, `SUPPORTED_GENERATOR_VERSIONS` and `WIRE_VERSION` in the `pipeline` object (after
   `FULL_TRACE_MAX_CELLS`).
7. Tests: the Tests table, in `pipeline.test.js` `describe('pipeline: generator version and wire v2 (T09a)', ...)`.
   Existing assertions this task updates, and no other: in `pipeline: configuration > fills in the defaults and fixes
   the seed` (`pipeline.test.js:786-791`) the expected literal gains `generatorVersion: P.GENERATOR_VERSION` as its
   last key; in `keeps what the caller chose, and does not change the object it was given` (`:798-808`)
   `expect(cfg).toEqual(before);` becomes
   `expect(cfg).toEqual(Object.assign({}, before, { generatorVersion: P.GENERATOR_VERSION }));` and
   `expect(given).toEqual(before);` stays (the constant, not 1, so that T18a needs no edit here); in `pipeline: the
   PuzzleResult (design.md 13.9) > has exactly the fields of the contract` (`pipeline.test.js:866-869`) the expected
   list becomes `['attempts', 'config',
   'digLog', 'exact', 'generatorVersion', 'givens', 'model', 'rating', 'seed', 'solution', 'target', 'timed',
   'timings', 'warnings', 'work']` (the two new keys in sorted order, every existing key kept);
   `pipeline.test.js:1208` `expect(wire.v).toBe(1);` becomes
   `expect(wire.v).toBe(2);`; in `cache.test.js:702-705` the comment and the three lines
   `const shared = P.toWire(made); delete shared.exact; expect(P.fromWire(shared).exact).toBe(false);` become:
   comment `// a version-1 wire reads a missing flag as false, never as exact; version 2 refuses it`, then
   `const legacy = Object.assign(P.toWire(made), { v: 1 });` `delete legacy.generatorVersion;`
   `delete legacy.timed;` `delete legacy.exact;` `expect(P.fromWire(legacy).exact).toBe(false);`
   `const strict = P.toWire(made);` `delete strict.exact;`
   `expect(function () { return P.fromWire(strict); }).toThrow(SG.errors.GenerationError);`. In
   `worker.test.js`, test `MS05a-T01: exact crosses the wire as true, false or absent (absent is false, never
   inferred)`: line 624 `expect(wire.v).toBe(1);` becomes `expect(wire.v).toBe(2);`; the comment of line 633 becomes
   `// A version-1 wire written before the flag (a cached entry) decodes as false, even when the level names match.`
   and lines 634-635 (`var old = wireOf(Object.assign({}, made, { exact: true }));` `delete old.exact;`) become
   `var old = Object.assign(wireOf(Object.assign({}, made, { exact: true })), { v: 1 });` `delete old.exact;`
   `delete old.generatorVersion;` `delete old.timed;`; test `MS06c1-T01: the target crosses the wire as a number,
   zero or null; a wire from before it is null`: line 731 `expect(wire.v).toBe(1);` becomes `expect(wire.v).toBe(2);`.
8. Documents (both guides in both languages, and design):
   - `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream": after "carry a result across
     `postMessage`." insert "Every result carries `generatorVersion`, the version of the search that made it
     (`SG.pipeline.GENERATOR_VERSION`, 1 today; only tests and the harness ask for another value of
     `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`, never the page or the address), and `timed`, false unless the
     result was returned at the time limit."; replace "(the wire version stays 1; a wire without it, such as an
     older cache entry, reads as `false`)" by "(wire version 2 requires it, with `generatorVersion` and `timed`; a
     version-1 wire, such as the saved replay fixtures, is read through an explicit legacy branch in which an absent
     flag reads as `false`, `timed` as `false` and `generatorVersion` as `null`, not recorded)".
   - `DEVELOPERGUIDE.vn.md`, "Pipeline sinh đề và luồng sự kiện": after the sentence ending "chuyển kết quả qua
     `postMessage`." insert "Mọi kết quả đều mang `generatorVersion`, phiên bản của thuật toán tìm kiếm đã tạo ra nó
     (`SG.pipeline.GENERATOR_VERSION`, hiện là 1; chỉ các bài kiểm thử và bộ harness mới yêu cầu một giá trị khác
     trong `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`, không bao giờ là trang hay thanh địa chỉ), và `timed`, là
     false trừ khi kết quả được trả về khi hết thời gian."; replace "(phiên bản wire vẫn là 1; wire không có cờ
     này, chẳng hạn một mục cũ trong cache, được đọc là `false`)" by "(wire phiên bản 2 bắt buộc có cờ này, cùng với
     `generatorVersion` và `timed`; một wire phiên bản 1, chẳng hạn các kết quả đã lưu cho phần phát lại, được đọc
     qua một nhánh cũ riêng, trong đó cờ vắng mặt được đọc là `false`, `timed` là `false` và `generatorVersion` là
     `null`, tức là không được ghi lại)".
   - "Cache and pre-generation": replace "(that function still reads an absent flag as false for the worker wire,
     which stays version 1;" by "(that function reads an absent flag as false only in a version-1 wire;"; in
     "Bộ nhớ đệm và tạo sẵn đề" replace "(hàm đó vẫn đọc cờ vắng mặt là false cho wire của worker, vẫn là phiên bản
     1;" by "(hàm đó chỉ đọc cờ vắng mặt là false trong một wire phiên bản 1;".
   - `generator/design.md` §13.9: `GenerateConfig` gains `generatorVersion = SG.pipeline.GENERATOR_VERSION (1; 2 only
     from tests and the harness)`, `PuzzleResult` gains `generatorVersion, timed` after `exact`, and a line
     `SG.pipeline.GENERATOR_VERSION (1), SUPPORTED_GENERATOR_VERSIONS ([1, 2]), WIRE_VERSION (2; version 1 is read
     by a legacy branch)`; §13.7 line `:1790`: "the history store and the worker wire stay 1" becomes "the history
     store stays 1; the result wire is 2".

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/pipeline.test.js` | `the configuration carries the current generator version by default` | `P.normalizeConfig({ variantId: 'classic4', difficulty: 'veryEasy', seed: 1 })` (classic4 offers only `veryEasy`, `classic.js:56`) | `generatorVersion` 1 (`P.GENERATOR_VERSION`) |
| same | `tests may ask for version 2` | the same with `generatorVersion: 2` | `generatorVersion` 2 |
| same | `an unsupported version is refused` | `generatorVersion` each of `0, 3, '1', 1.5, null` | throws code `pipeline.invalidOption` |
| same | `a result carries its generator version and is not timed` | `P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: 1, trace: 'off' })` | `generatorVersion` 1, `timed` false |
| same | `wire v2 carries the provenance and reads it back` | `P.toWire` of that result, then `P.fromWire` | `v` 2, `generatorVersion` 1, `timed` false, `exact` boolean; back: the same three values |
| same | `wire v2 refuses a missing or mistyped field` | the wire with, one at a time: no `generatorVersion`, `generatorVersion` 0, `'1'`, 1.5; no `timed`, `timed` `'false'`; no `exact`, `exact` 1 | each throws code `unexpected` |
| same | `a version-1 wire is read by the legacy branch` | the wire with `v: 1` and without `generatorVersion`, `timed` and `exact` | `exact` false, `timed` false, `generatorVersion` null |
| same | `a legacy result is written back as its version-1 wire` | `P.toWire(P.fromWire(v1))`, `v1` = the wire with `v: 1`, without `generatorVersion` and `timed`, `exact` true | deep-equal to `v1` |
| same | `another wire version is refused` | `v` each of `0, 3, '2'` | throws code `unexpected` |

## Documentation

Step 8 (both developer guides, `generator/design.md`). No user-guide change (nothing visible changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G pipeline,cache,worker,replay,steps,player,history,export,help,ui-contract` | generator | `0 failed` | 15 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T09a` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T09a` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a quick assertion other than those that step 7 lists fails (for example a test that builds a wire
  by hand with `v: 2`, or pins the keys of a normalized configuration), or if `E0` (with `WINDOW T09a` when it names
  a differing chunk) or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T09a-B01 | No puzzle, rating or step changes; old saved replays still load | `E0`, `H520`, quick sets (`steps`, `player`, `replay` read the v1 fixtures) | `H/evidence/T09a/e0.txt`, `qs-g.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T09a-T01 | Strict wire v2, explicit v1 decoding, other versions rejected | the new tests | `H/evidence/T09a/qt.txt` |
| T09a-T02 | The normalized configuration and every result carry the effective generator version; only 1 and 2 are accepted | the new tests | `qt.txt` |
| T09a-T03 | Guides in both languages and design state the versions; `help` green | `QT-G help`, review | the diff |
| T09a-T04 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T09a/runs.txt` |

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
| Start, end, duration | 2026-11-27 21:10 to 22:03 +07:00, 53 min (developer's own: 21:08 to 21:49) |
| Waiting for rulings | about 6 min (21:13 to 21:19) |
| Agent id, model | `9d0b0918-75d2-493f-b7b1-e87e0b3f2be4`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 68 calls; 7,745,151 input, 39,356 output, 7,611,096 cache-read |
| AI credits | 148.97 |
| Questions and rulings | `QUESTION:` 1, two `pipeline: configuration` assertions (`pipeline.test.js:786-791`, `:803`) pinned the normalized keys: SA-Opus ruled option (a) with `P.GENERATOR_VERSION` instead of a literal 1 (step 7 amended in `a5f41b98`); classic4 test inputs use `difficulty: 'veryEasy'` (accepted). Two `design.md` rewordings ("wire version stays 1") accepted; the §18 MS17b row kept as history. Named item: T18a step 5 amended to cover `GENERATOR_VERSION` and `SUPPORTED_GENERATOR_VERSIONS` (`3f110e1f`) |
| Fix rounds | 0 (the second turn completed the task after the ruling) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 47 paths`; `VERIFY-T09a-E0-T09a-cmp` `E0 EQUAL 55 keys`; `VERIFY-T09a-H520-T09a-merge` all 520 unchanged; `VERIFY-G-T09a` 8 shards 0 failed (2439, 59, 159, 108, 1767, 75, 160, 70), 481.7 s; `VERIFY-P-T09a` 3002 passed, 111.1 s; FMT ok |
| Commit | the commit "improve-generating-v5 T09a: generatorVersion and result wire v2" |
| Issues and named items | None open. Allowance: E0-T09a 563.4 s of 1,280; H520-T09a 274.3 of 750 |
