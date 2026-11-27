# T06: N6a: geometry identity and sign-model derivation

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.4 N6 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T05 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 30 min (E0 and H520 inside the campaign manifest) |

## Goal

Give every board model an identity for its geometry (units, incidence, peers) and a way to derive a model with other
inequality signs that shares that geometry instead of rebuilding it. Greater-Than then stops creating tens of
thousands of full models per request (T07). This task adds the API only; no caller uses it yet, so nothing changes.

## Authority and fixed points

- Plan §4.4 N6, T06 part (opaque frozen token in a module WeakMap, `SG.model.geometryOf`, the derivation equal field
  by field to `SG.model.create`, only `create` mints a token), §4.1 (E0).
- Must not change: `SG.model.create`'s returned object (same keys, same order, same values, still frozen), every
  other function of `core/js/engine/model.js`, every caller.

## Scope

- **Change:** `core/js/engine/model.js` (`create` at `:177-238` registers a token; new `geometryOf`,
  `withInequalities`; export object `SG.model = {` at `:535`); `core/tests/suites/model.test.js` (new `describe`);
  `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md`, section "Adding a variant" (one paragraph each).
- **Create:** `H/evidence/T06/`.
- **Allowlist** (`SCOPE`): `core/js/engine/model.js,core/tests/suites/model.test.js,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T06/`.
- **Frozen** (`GUARD-HEAD`): `core/tests/fixtures generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. In `model.js` add `const geometryTokens = new WeakMap();`. In `create`, keep the returned object exactly as now but
   assign it first: `const model = Object.freeze({ ...same keys in the same order... });`, then
   `geometryTokens.set(model, Object.freeze({}));` and `return model;`.
2. `function geometryOf(model) { return geometryTokens.get(model); }` (undefined for an object not made by `create`
   or `withInequalities`).
3. `function withInequalities(base, inequalities)`: when `geometryTokens.get(base)` is undefined throw
   `invalidSpec('withInequalities needs a model made by SG.model.create')`. Map the signs exactly as `create` does
   (`(inequalities || []).map(function (q) { return Object.freeze({ a: q.a, b: q.b }); })`, then
   `Object.freeze` the list; no other check, as in `create`). Build
   `const next = Object.freeze({ variantId: base.variantId, cellCount: base.cellCount, digits: base.digits,
   units: base.units, cellUnits: base.cellUnits, peers: base.peers, unitMeta: base.unitMeta, cages: base.cages,
   inequalities: list, layout: base.layout, symbols: base.symbols, fixedCells: base.fixedCells });` (the key order
   of `create`), then `geometryTokens.set(next, geometryTokens.get(base))` and `return next;`. No other field is
   copied or computed.
4. Export both in `SG.model = { ..., geometryOf: geometryOf, withInequalities: withInequalities }` (after the
   existing members, keeping their order).
5. Tests of the Tests table in `core/tests/suites/model.test.js`, in a new
   `describe('model: geometry identity and sign derivation (N6)', ...)`. The base is `SG.classicModel.build(9)`
   (both runners load it). `createLike(base, signs)` is a helper of the test that calls `SG.model.create` with
   `variantId`, `digits`, `cellCount`, `units`, `unitMeta`, `layout`, `cages`, `symbols`, `fixedCells` of the base
   and `inequalities: signs` (the call `withSigns` makes at `greater-than.js:108-119`). "Equal" means
   `expect(Object.keys(d)).toEqual(Object.keys(c))` and `expect(d).toEqual(c)` (the harness compares typed arrays
   element by element).
6. Guides, at the end of the section "Adding a variant" of `DEVELOPERGUIDE.md`: "A variant that needs the same
   board with other inequality signs derives it with `SG.model.withInequalities(base, inequalities)`: the result
   equals `SG.model.create` of the same specification with those signs, shares the base's arrays and its geometry
   (`SG.model.geometryOf`), and the engine's geometry tables are reused for it." At the end of "Thêm một biến thể"
   of `DEVELOPERGUIDE.vn.md`: "Một biến thể cần cùng bàn cờ với các dấu bất đẳng thức khác sẽ dẫn xuất nó bằng
   `SG.model.withInequalities(base, inequalities)`: kết quả bằng đúng `SG.model.create` của cùng đặc tả với các dấu
   đó, dùng chung các mảng và hình học của mô hình gốc (`SG.model.geometryOf`), và các bảng hình học của bộ máy được
   dùng lại cho nó."

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/model.test.js` | `withInequalities equals create with the same signs` | base; signs `[{ a: 0, b: 1 }, { a: 9, b: 10 }]` | equal to `createLike(base, signs)` |
| same | `with no signs` | base; `[]` | equal to `createLike(base, [])` |
| same | `shares the geometry arrays` | the derivation of the first case | `units`, `cellUnits`, `peers`, `unitMeta`, `layout`, `cages`, `symbols`, `fixedCells` are the base's objects (`toBe`) |
| same | `one token per created model` | base, its derivation `d`, a derivation of `d`, and `createLike(base, [])` | `SG.model.geometryOf` gives one token for the first three and another one for the fourth; both are frozen objects |
| same | `frozen` | the derivation of the first case | `Object.isFrozen` is true for the model, its `inequalities` and each sign |
| same | `refuses a model it did not make` | `withInequalities({ units: [] }, [])` | throws `model.invalidSpec` |

## Documentation

The paragraph of step 6 in both developer guides. No user-guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G model,constraints,solver,logical-solver,techniques,help` | generator | `0 failed` | 10 min |
| `QT-P model,help` | player | `0 failed` | 5 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T06` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T06` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if `E0` (with `WINDOW T06` when it names a differing chunk) or `H520` differs, or if a quick test
  fails that this task did not add.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T06-B01 | Nothing a user sees changes | `E0`, `H520`, quick sets | `H/evidence/T06/e0.txt`, `h520/` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T06-T01 | A derived model equals `create` field by field and shares the base's geometry | the tests | `H/evidence/T06/qt.txt` |
| T06-T02 | Only `create` mints tokens; a derivation copies its base's | the token test | `qt.txt` |
| T06-T03 | Guides in both languages describe the API | `QT-G help`, `QT-P help` | the diff |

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
| Start, end, duration | 2026-11-27 17:21 to 18:02 +07:00, 41 min (developer's own: 17:19:31 to 17:47:47) |
| Waiting for rulings | none |
| Agent id, model | `d049d61d-a99b-488a-9cff-27d439d287f9`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 36 calls; 2,954,520 input, 19,769 output, 2,841,916 cache-read |
| AI credits | 76.34 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `VERIFY-T06-E0-T06-cmp` `E0 EQUAL 55 keys` (difference file unchanged); `VERIFY-T06-H520-T06-merge` all 520 unchanged; `VERIFY-G-T06` 8 shards 0 failed (2434, 59, 159, 108, 1767, 75, 151, 70), 500.6 s; `VERIFY-P-T06` 2997 passed, 111.0 s; FMT ok |
| Commit | the commit "improve-generating-v5 T06: N6a geometry identity and sign-model derivation" |
| Issues and named items | None. Allowance: E0-T06 595.6 s of 1,280; H520-T06 312.7 of 750 |
