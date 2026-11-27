# T05: N2: Law of Leftovers geometry plan

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.3, §4.4 N2 (Q-IG5-1 (a); TD-4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T04 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 45 min (inside the campaign manifest) |

## Goal

The Law of Leftovers finder of Jigsaw (42.5 % of a Jigsaw Nightmare request) stops rebuilding the same unit walk at
every call. The walk depends only on the board's geometry, so it is computed once per board and replayed with the
same work charges, while the state-dependent part runs unchanged. Puzzles, ratings and steps stay identical.

## Authority and fixed points

- Plan §4.4 N2 (ordered plan per geometry and complete-unit table, charges replayed one by one through
  `spendLeftover`, interleaved with the unchanged `leftoverConclusion`, outputs owned), §4.1 (E0), §4.3 (gate N2).
- Must not change: Findings, order, work units, the `LEFTOVER_LIMITS` cap and its unit, `capHit`, the observer record
  of `findLeftovers` (`core/js/engine/tech-subset.js:503-534`), the check positions (`spendLeftover`,
  `:310-318`), the scope (`LEFTOVER_VARIANT`), `leftoverConclusion` (`:375-428`), `enumerateLeftoverSide`.

## Scope

- **Change:** `core/js/engine/tech-subset.js` (Law of Leftovers part only: new plan builder, planned scan, the call
  site in `findLeftovers`, `SG.leftoverPatterns` gains `findReference`; the comment block at `:253-295`);
  `core/tests/suites/tech-subset.test.js` (new `describe`); `generator/design.md` §9.4 (one bullet).
- **Create:** `H/evidence/T05/`.
- **Read-only inputs:** `core/tests/fixtures/jigsaw-techniques.js` (`SG.fixtures.jigsawTechniques`: `byId`,
  `supplements`, `modelOf`, `stateOf`, lines 105-268).
- **Allowlist** (`SCOPE`): `core/js/engine/tech-subset.js,core/tests/suites/tech-subset.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T05/`.
- **Frozen** (`GUARD-HEAD`): `core/tests/fixtures generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Add `const leftoverPlans = new WeakMap();` and `function leftoverPlanOf(model, complete)`: the entry of `model` is
   `{ complete, plan }`, where `complete` is a private `Uint8Array.from(...)` copy (never frozen, never returned); it
   is reused when the copy has the length of `complete` and equals it element by element; otherwise a new plan is
   built with `buildLeftoverPlan(model, complete)` and stored with a fresh copy.
2. `function buildLeftoverPlan(model, complete)` simulates `scanLeftovers`, `chooseLeftoverUnits`,
   `chooseLeftoverRegions` and `leftoverChoice` (`:430-498`) without a state: the same loops, pools (rows, columns,
   regions of complete units), marks and order, counting one charge wherever these four functions call
   `spendLeftover` (never the charges inside `leftoverConclusion`). Where `leftoverChoice` would call
   `leftoverConclusion` (after its `cellsA.length > LEFTOVER_LIMITS.cells` test), it appends the event
   `Object.freeze({ charges, lineUnits: Object.freeze(frame.lineUnits.slice()), regionUnits:
   Object.freeze(frame.regionUnits.slice()), cellsA: Object.freeze(cellsA.sort(numeric)), cellsB:
   Object.freeze(cellsB.sort(numeric)) })` (`charges` = charges since the previous event; `cellsA` and `cellsB` are
   plain arrays built exactly as `leftoverChoice` builds them) and continues as if the conclusion returned null. The
   plan is `Object.freeze({ events: Object.freeze(events), trailing })` (`trailing` = charges after the last
   event). No typed array is frozen (JavaScript cannot freeze a non-empty typed array).
3. `function scanLeftoversPlanned(model, state, ctx, run, plan)`: `weights` as `scanLeftovers` builds them;
   `const frame = { model: model, state: state, run: run, weights: weights, lineUnits: [], regionUnits: [] };` for
   each event, in order: call `spendLeftover(run)` `event.charges` times; set `frame.lineUnits =
   event.lineUnits.slice()` and `frame.regionUnits = event.regionUnits.slice()`; then
   `const r = leftoverConclusion(frame, event.cellsA.slice(), event.cellsB.slice());` and when `r !== null` return
   `r === LEFTOVER_DECLINED ? null : r`. After the events call `spendLeftover(run)` `plan.trailing` times and return
   null. This is the only call form of `leftoverConclusion` in the planned scan; `leftoverConclusion` itself and the
   arrays it returns are unchanged.
4. In `findLeftovers` replace `found = scanLeftovers(model, state, ctx, run);` by
   `found = scanLeftoversPlanned(model, state, ctx, run, leftoverPlanOf(model, ctx.completeUnits));`. Keep
   `scanLeftovers` and expose it for tests only: `SG.leftoverPatterns.findReference(model, state, ctx, opts)`, the
   body of `findLeftovers` with `scanLeftovers` (same option check, run, observer). `SG.leftoverPatterns` becomes
   `{ find: findLeftovers, findReference: findReferenceLeftovers, LIMITS: LEFTOVER_LIMITS }`.
5. Comment block (`:253-295`): add, in English: the unit walk of a board is planned once per model and complete-unit
   table and replayed with the same charges in the same order; the state-dependent conclusions run unchanged.
6. Tests: add the cases of the Tests table in a new
   `describe('law of leftovers: the planned walk equals the reference (N2)', ...)`, with
   `var JT = SG.fixtures.jigsawTechniques;` and every position rebuilt by `JT.modelOf(fixture)` and
   `JT.stateOf(fixture)` (no captured position, no `SG.pipeline`, no file under `H`). The captured Jigsaw positions are
   covered by `BND T05 leftovers` and `E0 T05`.
7. `generator/design.md` §9.4 ("Leak prevention & memory pressure"): append one bullet at the end of its list: "Law
   of Leftovers keeps one plan of its unit walk per model and complete-unit table (a WeakMap, released with the
   model)".
8. Gates in the order of the table; the kernel gate is `KGATE T05 N2` (check-list 4.6), run as the approved family
   `KGATE-N2` with `--reference=HEAD`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/tech-subset.test.js` | `planned and reference agree on every Jigsaw fixture` | every entry of `JT.byId.lawOfLeftovers.positive`, `JT.byId.lawOfLeftovers.negative` and `JT.supplements.lawOfLeftovers`; `SG.leftoverPatterns.find` and `findReference`, each with `SG.techniques.createContext(model, { budget: { check: function () { n++; } }, onPatternWork: ... })` | the same `JSON.stringify(result)`, the same observer record, the same check count `n` |
| same | `the same at every work limit around the end` | `positive[0]`, `workLimit` in 0, 1, W - 1, W, W + 1 (W = the reference's observer work) | identical results, observer records (`capHit` included) and check counts per limit |
| same | `a changed complete-unit table gets its own plan` | `positive[0]`: `find` on the normal context; then on `Object.assign({}, ctx, { completeUnits: copy })` where `copy` is a `Uint8Array` copy of `ctx.completeUnits` with the entry of the first `region` unit set to 0; then the normal context again | each `find` equals `findReference` on the same context |
| same | `a Finding never shares plan data` | `positive[0]`; assert its Finding is non-null, keep `JSON.stringify` of it, then `result.cells.push(99)`, `result.eliminations.length = 0`, `result.i18nArgs.lines.push('X')`, and call `find` again | the second result's JSON equals the kept JSON |
| same | `out of scope costs nothing` | `SG.classicModel.build(9)`, `SG.model.initState(model)` | `find` returns null, observer `work` 0 |

## Documentation

The comment of step 5 and the bullet of step 7. No guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G tech-subset,techniques,logical-solver,solver` | generator | `0 failed` | 10 min |
| `QT-P tech-subset` | player | `0 failed` | 5 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T05`; `BND T05 leftovers` | `Q:\git\sudoku` | `E0 EQUAL`; `BOUNDARY EQUAL` | 6 x 540 s; 540 s |
| `H520 T05` | generator | merge-check exit 0 | 26 x 540 s |
| `KGATE T05 N2` | `Q:\git\sudoku` | `PASS` | 540 s per block |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a test of the Tests table or `E0`, `BND`, `H520` differs (with `WINDOW T05` when `E0` names a
  differing chunk), or `STATS` is `FAIL` or `INCOMPLETE`.
- Stop if `scanLeftovers` at the entry commit differs from the structure described in step 2 (another loop order or
  another charge site).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T05-B01 | No puzzle, rating, hint or step changes | `E0`, `H520`, quick sets | `H/evidence/T05/e0.txt`, `h520/` |
| T05-B02 | Jigsaw Nightmare gets faster by the frozen rule | `STATS T05 N2` `PASS` | `H/evidence/T05/stats.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T05-T01 | Charges, cap point and checks identical at every ordinal and cap boundary | `BND T05 leftovers`; the tests | `H/evidence/T05/boundary.json` |
| T05-T02 | One plan per model and complete-unit table, weakly held; plan arrays plain and frozen, the complete-unit copy private | code review; the `completeUnits` and ownership tests | the diff |
| T05-T03 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T05/runs.txt` |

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
| Start, end, duration | 2026-11-27 16:21 to 17:20 +07:00, 59 min (developer's own: 16:19:34 to 17:04:32) |
| Waiting for rulings | about 10 min (16:35 to 16:45) |
| Agent id, model | `44a7ef60-723c-453a-9a8f-8a0f223a0810`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 69 calls; 7,594,376 input, 43,134 output, 7,305,711 cache-read |
| AI credits | 188.35 |
| Questions and rulings | `QUESTION:` 1, the first `E0-T05` shard aborted during setup (probe anchor `function findLeftovers(model, state, ctx, opts) {` not found after a helper refactor; 0.098 s, nothing written): SA-Opus ruled it a setup failure, re-run once allowed (new check-list 4.4 rule, `e2f3cfb0`). `QUESTION:` 2, `QUICK-G/P-T05` captured on the earlier layout: superseded; the orchestrator's `VERIFY-G/P-T05` on the final code are the evidence (new 4.5 rule). Duplicated reference body accepted as designed |
| Fix rounds | 0 (the second turn continued the gates after the ruling) |
| Gates re-run by the orchestrator | `VERIFY-T05-E0-T05-cmp` `E0 EQUAL 55 keys` (difference file unchanged); `VERIFY-T05-H520-T05-merge` all 520 unchanged; `VERIFY-T05-KGATE-N2-stats` `PASS` (jigsaw9/nightmare target 1.586 wall; controls 1.241, 2.106); `VERIFY-G-T05` 8 shards 0 failed, 504.1 s; `VERIFY-P-T05` 2991 passed, 112.2 s; FMT ok. Orchestrator slip: the conditional second invocation of `VERIFY-T05-KGATE-N2-stats` (only after `KGATE-N2-ext`, which did not run) was run once by mistake; file-only, 0.08 s, its output `verify-stats-ext.txt` deleted; counted in the allowance |
| Commit | the commit "improve-generating-v5 T05: N2 Law of Leftovers geometry plan" |
| Issues and named items | None new. Allowance: E0-T05 594.1 s of 1,280 (7 runs incl. the setup failure); KGATE-N2 464.0 of 1,350; H520-T05 312.2 of 750 |
