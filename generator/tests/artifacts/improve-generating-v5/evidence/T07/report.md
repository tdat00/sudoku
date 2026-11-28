# T07 report (Dev-Sonnet): N6b, Greater-Than adoption and geometry-keyed scratch

Entry commit: `f5f3eebda1ce0dece4b6f609bdb6c061e0750ba6`. Start 2026-11-27T18:01:36+07:00; end
2026-11-27T18:45:00+07:00. No question was needed.

## Files changed

- `generator/js/variants/greater-than.js`: `withSigns` calls `SG.model.withInequalities(model, signs)`; doc comment
  as in step 1.
- `core/js/engine/dfs-solver.js`: header comment (step 3); `getWorkspace` replaced by `createWorkspace(model)` (the
  old body, plus `inUse: false`) and `acquireWorkspace(model)` (key `SG.model.geometryOf(model) || model`, a
  workspace in use is replaced by an unstored new one, `inUse = true`, `model` set per call); `solve`,
  `countSolutions` (argument check before the acquisition), `stillUnique` and `searchFrom` run in
  `try { ... } finally { ws.inUse = false; }`; `search` and its callees are untouched.
- `core/js/engine/tech-basic.js` (`geometryOf`), `core/js/engine/techniques.js` (`infoFor`),
  `core/js/engine/tech-fish.js` (`infoFor`, the two `infos` calls): key `SG.model.geometryOf(model) || model`.
- `core/tests/suites/solver.test.js`: `describe('dfs: one workspace per geometry, leased (N6)', ...)`, 3 cases.
- `core/tests/suites/techniques.test.js`: `describe('techniques: geometry-keyed tables (N6)', ...)`, 2 cases.
- `generator/design.md` §9.4: the one bullet of step 8.
- `generator/tests/artifacts/improve-generating-v5/evidence/T07/`: the evidence below.

## Gates (every locked command is a listed argv of `campaign.json`, in the manifest's order; lock lines in `runs.txt`)

| Gate | Result | Seconds |
|---|---|---|
| `QT-G solver,techniques,tech-basic,tech-fish,model,constraints,logical-solver,digger,pipeline` (development check, `qt.txt`) | 1407 passed, 0 failed | 71.4 |
| `QT-P solver,techniques,tech-basic,tech-fish,model,constraints` (development check, `qt.txt`) | 1092 passed, 0 failed | 30.4 |
| `QUICK-G-T07` (8 shards, `qs-g.txt`) | 2439 + 59 + 159 + 108 + 1767 + 75 + 151 + 70 = 4828 tests, 0 failed | 481.9 (99.2, 37.5, 35.8, 27.4, 189.5, 2.2, 39.9, 50.3) |
| `QUICK-P-T07` (`qs-p.txt`) | 3002 tests, 0 failed | 111.5 |
| `E0-T07` e0-1 to e0-6 | all exit 0; 9, 9, 9, 9, 9, 10 requests (55), 0 errors | 122.839, 110.423, 126.867, 95.823, 53.294, 54.276 (563.522) |
| `E0-T07-cmp` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`; `difference-e0.json`: `eligible: false`, `reason: equal`) | 0.6, file-only |
| `WINDOW-T07` | not run (no difference) | |
| `H520-T07` | 26 ledgers exit 0 | 276.845 |
| `H520-T07-merge` | exit 0: `all 520 puzzles unchanged` (`h520.txt`) | 0.6, file-only |
| `KGATE-N6` (8 blocks, `plain-1..8.jsonl`) | all exit 0 | 748.971 (122.645, 22.38, 105.432, 66.384, 43.585, 234.222, 48.905, 105.418) |
| `KGATE-N6-stats` (`stats.txt`) | `PASS`, exit 0 | 0.1, file-only |
| `FMT` | `format ok: 400 files` | |
| `SCOPE` with the Allowlist | `scope ok: 57 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

`STATS` (`stats.txt`): greaterThan/normal target, 10 slots, wall 2.221, cpu 2.424, PASS; greaterThan/expert target,
10 slots, wall 1.862, cpu 1.952, PASS; greaterThan/hard control, 5 slots, wall 1.560, cpu 1.424, PASS;
greaterThan/nightmare control, 5 slots, wall 1.041, cpu 1.067, PASS; arm A cold-wall 509.367 s, cpu 390.081 s;
arm B cold-wall 230.039 s, cpu 258.794 s (reported, not judged); final `PASS`. No extension (`KGATE-N6-ext`) was
needed or run.

Locked seconds used: E0-T07 563.522 (admitted 1280), H520-T07 276.845 (750), KGATE-N6 748.971 (1900). The unlocked
quick runs: 481.9 and 111.5 s (admitted 910, 190). No setup failure, no 540 s kill, no re-run, no retry. The quick
runs were made on the final code (afterwards only evidence files were written or normalized), so none is
superseded. The allowance file was read before the locked runs (all T07 families at 0 used) and not edited.

`lib/probes.cjs` anchors tech-fish, tech-subset, tech-als and tech-chain; `applyProbes` on the new `tech-fish.js`
text applies (same anchors `findBounded` and `spend`, +116 characters) and returns the other four changed files
unchanged (checked, a development check, before the first locked run). No harness source was touched.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE`, `GUARD-HEAD`)
- [x] Tests added and green (5 cases); the full gate green (E0, H520, KGATE, quick sets)
- [x] Documents updated (`generator/design.md` §9.4; no guide change, as the task states)
- [x] File format checks pass (`FMT`; `NORM` run on the captured evidence files)
- [x] Evidence files written: `runs.txt`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `e0/`, `e0.txt`, `difference-e0.json`,
  `h520/`, `h520.txt`, `plain-1..8.jsonl`, `stats.txt`, `report.md`
- [x] Every AC row has its evidence (below)

## Acceptance criteria

| ID | Evidence |
|---|---|
| T07-B01 | `e0.txt`: `E0 EQUAL 55 keys`; `h520.txt`: all 520 puzzles unchanged; `qs-g.txt` and `qs-p.txt` 0 failed |
| T07-B02 | `stats.txt`: `PASS` (targets greaterThan/normal wall 2.221, greaterThan/expert wall 1.862; controls 1.560 and 1.041) |
| T07-T01 | `qt.txt` (solver and techniques suites green): `sign models of one board count like separately created models` (1, 0, 1 equal to the separate models), `sign models of one board share the complete-unit table` (`toBe`), `separately created models do not share it` (`not.toBe`); the diff keys only `dfs-solver` workspaces, `tech-basic` geometry, `techniques` complete-unit table and the `tech-fish` info by `SG.model.geometryOf`; `constraints.js`, `tech-ineq.js`, `combo-table.js`, `model.js` and the other frozen files are untouched (`GUARD-HEAD`); reading the four caches' builders (`createWorkspace`, `buildGeometry`, `infoFor` of `techniques.js` and `tech-fish.js`) shows they read only `cellCount`, `digits`, `units`, `unitMeta`, `cellUnits` and `completeUnits`, never signs, cages or `variantId` |
| T07-T02 | `qt.txt`: `a nested call on the same board gets its own workspace` (outer 1, inner 2) and `solve uses the signs of the model it is given` (`sol`, then `null`); code: `acquireWorkspace` sets `ws.model = model` on every call and releases in `finally` |
| T07-T03 | `runs.txt`: 40 lock lines (6 + 26 + 8), all inside the approved manifest, in its order |

## Questions and rulings

None.

## Deviations

- The workspace body is a helper `createWorkspace(model)` called by `acquireWorkspace` for both the stored and the
  unstored (nested) workspace, instead of the body written twice; the fields are those of the old `getWorkspace`
  plus `inUse: false`.

## Named items for later

None.

## Honest gaps

- `qt.txt` shows counts only (the runner prints one line per suite); the case names are in the test files.
- `perf.js --alloc` (the no-allocation measurement of the search path) was not run (not a listed family); `search`
  and its callees are unchanged and `try/finally` wraps only the four public entry points.
- The speed-up is judged by `stats.txt` only; no other timing was taken.
