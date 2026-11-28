# T07: N6b: Greater-Than adoption and geometry-keyed scratch

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.3, §4.4 N6, §6.2 T-7 (Q-IG5-1 (a); TD-4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T06 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 50 min (inside the campaign manifest) |

## Goal

Greater-Than's sign trials stop rebuilding a full model each time (57,667 builds on one Normal request, half of its
time): they derive the model from the base and share its geometry, and the engine's geometry-only tables follow the
geometry instead of the model object. Greater-Than Normal and Expert, hidden today for time, get much faster (about
2.9x measured on one request); every puzzle stays identical.

## Authority and fixed points

- Plan §4.4 N6, T07 part: `withSigns` uses the derivation; keyed by geometry: the DFS workspace with a lease (a
  workspace in use is never handed to a nested or concurrent call, which gets its own; its `model` is set per call),
  the tech-basic geometry, the techniques' complete-unit table and the fish info; per model (unchanged): the
  constraints plans and their extension data, the tech-ineq analyses, the combo tables and everything that reads
  signs or cages. Killer does not derive. §4.3 (gate N6), §6.2 T-7.
- Must not change: any result, order, work unit or check; `SG.dfs`'s exported names and signatures; the
  constraint extensions; Killer; every per-model cache not named above.

## Scope

- **Change:** `generator/js/variants/greater-than.js` (`withSigns`, `:106-123`); `core/js/engine/dfs-solver.js`
  (header comment `:1-11`, `getWorkspace` `:26-61`, `solve` `:177-183`, `countSolutions` `:186-196`, `stillUnique`
  (from `:285`), `searchFrom` (from `:359`)); `core/js/engine/tech-basic.js` (its local `geometryOf`, from `:122`);
  `core/js/engine/techniques.js` (`infoFor`, `:194-206`); `core/js/engine/tech-fish.js` (`infoFor`, `:192-297`, the
  two `infos` calls only); `core/tests/suites/solver.test.js`, `core/tests/suites/techniques.test.js` (new cases);
  `generator/design.md` §9.4 (one bullet).
- **Create:** `H/evidence/T07/`.
- **Allowlist** (`SCOPE`): `generator/js/variants/greater-than.js,core/js/engine/dfs-solver.js,core/js/engine/tech-basic.js,core/js/engine/techniques.js,core/js/engine/tech-fish.js,core/tests/suites/solver.test.js,core/tests/suites/techniques.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T07/`.
- **Frozen** (`GUARD-HEAD`, besides the Allowlist; in particular the per-model caches stay as they are):
  `core/js/engine/constraints.js core/js/engine/tech-ineq.js core/js/engine/combo-table.js core/js/engine/tech-chain.js core/js/engine/tech-als.js core/js/engine/tech-wing.js core/js/engine/tech-cage.js core/js/engine/model.js generator/js/variants/killer.js core/tests/fixtures generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `greater-than.js` `withSigns(model, signs)`: keep `SG.ineq.ensureExtension();` and the two `scopes` lines;
   replace the `SG.model.create({ ... })` call (`:108-119`) by `const next = SG.model.withInequalities(model, signs);`.
   Update the doc comment above it to: "A copy of `model` with another set of signs (`{a, b}`: value[a] < value[b]),
   derived with `SG.model.withInequalities`: it shares the board's geometry."
2. The key of the four geometry-only caches is `SG.model.geometryOf(model) || model` (a model without a token keeps
   today's per-model entry).
3. `dfs-solver.js`:
   - replace `getWorkspace(model)` by `acquireWorkspace(model)`: `const key = SG.model.geometryOf(model) || model;`
     `let ws = workspaces.get(key);` when `ws` is undefined, build it with today's body and `inUse: false`, and
     `workspaces.set(key, ws)`; when `ws.inUse` is true, build a new workspace with the same body (not stored); then
     `ws.inUse = true; ws.model = model; return ws;`. The fields `n`, `digits`, `fullMask` and `unitFull` depend on
     the geometry only.
   - in `solve`, `countSolutions`, `stillUnique` and `searchFrom`: `const ws = acquireWorkspace(model);` and the rest
     of the body in `try { ... } finally { ws.inUse = false; }` (the argument check of `countSolutions` stays before
     the acquisition; return values unchanged). `search` and every function it calls stay without `try`.
   - header comment, replace the sentence "The pool is shared by all calls for one model, so the functions are not
     re-entrant for the same model (nothing here calls back into user code)." by "The pool belongs to the model's
     geometry (`SG.model.geometryOf`), so the sign models of one board share it; every public call leases it, and a
     nested or concurrent call on the same geometry gets a workspace of its own."
4. `tech-basic.js` local `geometryOf(model)`: `const key = SG.model.geometryOf(model) || model;` and
   `geometries.get(key)` / `geometries.set(key, geometry)`.
5. `techniques.js` `infoFor(model)`: the same key for `modelInfo.get` / `modelInfo.set`.
6. `tech-fish.js` `infoFor(model, ctx)`: the same key for `infos.get` / `infos.set`; the `info.complete ===
   ctx.completeUnits` test stays.
7. Tests of the Tests table. In `solver.test.js` a new
   `describe('dfs: one workspace per geometry, leased (N6)', ...)` with `beforeEach`:
   `found = SG.constraints.extensionSnapshot(); SG.ineq.ensureExtension();` and `afterEach`:
   `SG.constraints.extensionRestore(found);` (as `core/tests/suites/constraints.test.js:380-388` does). Data:
   `base = SG.classicModel.build(9)`; `entry` = the `F.unique` entry named `worlds-hardest-2012`; `puzzle =
   F.parse(entry.puzzle)`, `sol = F.parse(entry.solution)`; `signOf(p, q)` = `sol[p] < sol[q] ? { a: p, b: q } :
   { a: q, b: p }`; `S1 = [signOf(0, 1), signOf(9, 10)]` (true for the solution), `S2` = `S1` with `a` and `b`
   swapped (false for it); `m1 = SG.model.withInequalities(base, S1)`, `m2 = SG.model.withInequalities(base, S2)`;
   `c1`, `c2` = `SG.model.create` with the base's fields and `S1`, `S2` (the call `withSigns` made before step 1).
8. `generator/design.md` §9.4 ("Leak prevention & memory pressure"): append at the end of its list: "Geometry-only
   tables (the DFS workspace, the basic-technique geometry, the complete-unit table, the fish tables) are keyed by
   `SG.model.geometryOf`, so Greater-Than's sign models share them; a DFS workspace is leased to one call at a time."
9. Gates in the order of the table; the kernel gate is `KGATE T07 N6` (check-list 4.6), run as the approved family
   `KGATE-N6` with `--reference=HEAD`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/solver.test.js` | `sign models of one board count like separately created models` | `countSolutions` of `m1`, `m2`, `m1` again on `puzzle`, limit 2 | 1, 0, 1, equal to the counts of `c1`, `c2`, `c1` |
| same | `a nested call on the same board gets its own workspace` | `countSolutions(m1, puzzle, 2, budget)` with `budget = { check: function () { if (inner === null) inner = SG.dfs.countSolutions(m2, new Int32Array(81), 2); } }`, `inner = null` | outer 1, `inner` 2 |
| same | `solve uses the signs of the model it is given` | `SG.dfs.solve(m1, puzzle)`, then `SG.dfs.solve(m2, puzzle)` | the first equals `sol`, the second is null |
| `core/tests/suites/techniques.test.js` | `sign models of one board share the complete-unit table` | `SG.techniques.createContext(m, {}).completeUnits` for `m1` and `m2` (built as in step 7, without the extension) | the same object (`toBe`) |
| same | `separately created models do not share it` | the same for `c1` and `c2` | different objects (`not.toBe`) |

## Documentation

The comments of steps 1 and 3 and the bullet of step 8. No guide change (no interface a guide states changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G solver,techniques,tech-basic,tech-fish,model,constraints,logical-solver,digger,pipeline` | generator | `0 failed` | 15 min |
| `QT-P solver,techniques,tech-basic,tech-fish,model,constraints` | player | `0 failed` | 5 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T07` | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T07` | generator | merge-check exit 0 | 26 x 540 s |
| `KGATE T07 N6` | `Q:\git\sudoku` | `PASS` | 540 s per block |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if `E0` (with `WINDOW T07` when it names a differing chunk) or `H520` differs, or `STATS` is
  `FAIL` or `INCOMPLETE`.
- Stop if one of the four caches turns out to read signs, cages or `model.variantId` (it must then stay per model),
  or if another function than the four public ones calls `getWorkspace`.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T07-B01 | No puzzle, rating, hint or step changes | `E0`, `H520`, quick sets | `H/evidence/T07/e0.txt`, `h520/` |
| T07-B02 | Greater-Than Normal and Expert get faster by the frozen rule | `KGATE T07 N6` `PASS` | `H/evidence/T07/stats.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T07-T01 | Sign models share geometry-only tables; sign- and cage-dependent data stays per model | the tests; review of the diff | `H/evidence/T07/qt.txt`, the diff |
| T07-T02 | A DFS workspace is never used by two calls at once and is set to the caller's model | the nested and `solve` tests | `qt.txt` |
| T07-T03 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T07/runs.txt` |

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
| Start, end, duration | 2026-11-27 18:03 to 18:58 +07:00, 55 min (developer's own: 18:01:36 to about 18:45) |
| Waiting for rulings | none |
| Agent id, model | `5f997a95-a290-4119-96b7-80fc682d3cb1`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 59 calls; 6,115,033 input, 31,866 output, 5,958,920 cache-read |
| AI credits | 130.48 |
| Questions and rulings | none (deviation: the workspace body is one `createWorkspace(model)` helper used for the stored and the nested workspace) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` with the Allowlist `scope ok: 60 paths`; `VERIFY-T07-E0-T07-cmp` `E0 EQUAL 55 keys` (difference file unchanged); `VERIFY-T07-H520-T07-merge` all 520 unchanged; `VERIFY-T07-KGATE-N6-stats` `PASS` (greaterThan/normal 2.221, greaterThan/expert 1.862 wall; controls hard 1.560, nightmare 1.041); second stats invocation not run (no extension); `VERIFY-G-T07` 8 shards 0 failed, 481.5 s; `VERIFY-P-T07` 3002 passed, 110.2 s; FMT ok |
| Commit | the commit "improve-generating-v5 T07: N6b Greater-Than adoption and geometry-keyed scratch" |
| Issues and named items | None. Allowance: KGATE-N6 749.0 s of 1,900; E0-T07 563.5 of 1,280; H520-T07 276.8 of 750 |
