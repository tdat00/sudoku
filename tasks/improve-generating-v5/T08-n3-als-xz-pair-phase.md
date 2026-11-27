# T08: N3: ALS-XZ pair phase

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.3, §4.4 N3 (Q-IG5-1 (a); TD-4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T07 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 50 min (inside the campaign manifest) |

## Goal

The ALS-XZ finder (10 to 25 % of several slow requests) compares record pairs with digit masks and a peer lookup
table instead of building common-digit lists and scanning peer lists. The records it publishes keep their exact
shape; every result, work unit and check stays the same; Greater-Than and mega16 Nightmare get faster.

## Authority and fixed points

- Plan §4.4 N3: records keep exactly `cells`, `digits`, `occurrences`; `m = maskOf(a) & maskOf(b)` read from private
  storage, never a record property; `(m & (m - 1)) === 0` tested after the unchanged pair charge; common digits in
  ascending order; a byte peer matrix per geometry (`SG.model.peerMatrix`, keyed like T07); the same charges in the
  same order; record caps unchanged; the header sentence rewritten. §4.1 (E0), §4.3 (gate N3).
- Pack-author ruling on the storage: the masks are a private `Int32Array` of the call, filled from the records'
  digit lists at the start of the pair phase (`xzSearch`); this is the plan's "parallel array".
- Must not change: `SG.alsPatterns.enumerate` and its records (the existing assertion
  `core/tests/suites/tech-als.test.js:429` stays as it is), `findSueDeCoq`, the caps, `capHit`, the observer record
  `{ id, work, limit, capHit, retained }`, the check sequence.

## Scope

- **Change:** `core/js/engine/model.js` (new `peerMatrix`, exported); `core/js/engine/tech-als.js` (`commonDigits`
  `:400`, `sees` `:425`, `restrictedCommon` `:428`, `xzTargets` `:441`, `xzOfPair` `:475-490`, `xzSearch`
  `:492-502`, the header paragraph "Ownership." `:199-203`);
  `core/tests/suites/tech-als.test.js`, `core/tests/suites/model.test.js` (new cases); `generator/design.md` §9.4
  (one bullet).
- **Create:** `H/evidence/T08/pin.cjs` (step 1), `H/evidence/T08/` (gate outputs).
- **Allowlist** (`SCOPE`): `core/js/engine/model.js,core/js/engine/tech-als.js,core/tests/suites/tech-als.test.js,core/tests/suites/model.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T08/`.
- **Frozen** (`GUARD-HEAD`): `core/tests/fixtures generator/tests/fixtures generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. Before any edit, record the entry commit (`git rev-parse HEAD`) in the final report and write
   `H/evidence/T08/pin.cjs` (Node CommonJS; run through the lock as the campaign family `PIN-T08`:
   `Invoke-Dv3Node -Task 'IG5-T08-pin' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/evidence/T08/pin.cjs',
   '--source=HEAD', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T08/pinned.json')`). It loads the
   engine with `loadEngine({ source })` of `H/lib/load.cjs` (no probes), reads
   `H/manifests/boundary-positions.json`, and takes, in this order, the positions `classic9.nightmare.1.als.1`
   (captured; the only captured `als` position of a classic9 request) and `als.sdc-base` (fixed, a classic9 recipe).
   For each it builds `{ model, state } = build(SG, position)` of `H/lib/positions.cjs`
   (`require('../../lib/positions.cjs')`; a captured state carries `value`, singular, as T03a writes it), asserts
   that the canonical JSON of `model` (the whole enumerable model, typed arrays as arrays, keys sorted) equals that
   of `SG.classicModel.build(9)` (stop otherwise) and runs
   `SG.alsPatterns.findXz(model, state, ctx)` with `ctx = SG.techniques.createContext(model, { onPatternWork:
   function (r) { seen.push(r); } })` and a fresh `seen`; W is the observer record's `work`. It keeps both when W is
   at least 1 for each (stop otherwise; a read-only check at `93899534` gave W 14,704 and 1,052, each with a
   Finding: `docs/improve-generating/evidence/sa-opus/pack-tools/check-t08-pin.cjs`), runs each again with
   `{ workLimit: W - 1 }` (the fourth argument of `findXz`), and writes
   `{ source: <identity of loadEngine>, positions: [ { positionId, candidates, value, free: { finding, record },
   cut: { finding, record } } ] }` (`finding` = `JSON.stringify` of the Finding or `null`; `record` = the observer
   record).
2. `model.js`: `const peerMatrices = new WeakMap();` and `function peerMatrix(model)`: key
   `geometryOf(model) || model`; when absent, build `const n = model.cellCount; const m = new Uint8Array(n * n);`
   with `m[a * n + b] = 1` for every `b` of `model.peers[a]`, store and return it. Export
   `peerMatrix: peerMatrix` in `SG.model` (after the members added by T06). Callers never write to it.
3. `tech-als.js` `xzSearch(model, state, ctx, work, records)`: before the loops
   `const masks = new Int32Array(records.length);` with `masks[i]` the OR of `1 << (d - 1)` over
   `records[i].digits`, `const at = SG.model.peerMatrix(model);`, `const n = model.cellCount;`. The two loops and the
   `chargeUnit(work, ctx)` before each pair stay; the call becomes
   `xzOfPair(model, state, ctx, work, records[i], records[j], masks[i] & masks[j], at, n)`.
4. `xzOfPair(model, state, ctx, work, a, b, m, at, n)`: `if (sharesCell(a.cells, b.cells)) return null;`
   `if ((m & (m - 1)) === 0) return null;` then for `x` over the set bits of `m` from the lowest (digit = bit index
   + 1): `if (!restrictedCommon(at, n, a, b, x)) continue;` and, inside, for `z` over the set bits of `m` from the
   lowest with `z !== x`: `chargeUnit(work, ctx);`
   `const targets = xzTargets(at, n, model, state, ctx, work, a, b, z);` and
   `if (targets.length > 0) return xzFinding(model, a, b, x, z, targets);`. Return null after the loops. No array
   is allocated per pair.
5. `restrictedCommon(model, a, b, x)` becomes `restrictedCommon(at, n, a, b, x)` and
   `xzTargets(model, state, ctx, work, a, b, z)` becomes `xzTargets(at, n, model, state, ctx, work, a, b, z)`: in
   both, `sees(model, p, q)` becomes `at[p * n + q] === 1`; every loop, charge and order stays (the pivot is still
   `model.peers[a.occurrences[z][0]]`). Delete `commonDigits` and `sees`, which have no other caller.
6. Header (`:202-203`): replace "There is no cache at all, so no geometry can go stale either." by "The only shared
   table is the peer matrix of `SG.model.peerMatrix`, one per geometry, which depends on the units alone; the pair
   phase keeps the records' digit masks in a private array of the call, never on the records." In the same
   "Ownership." paragraph replace "nothing is shared between calls or kept after one, and no candidate-dependent list
   is cached," by "nothing that depends on the candidates is shared between calls or kept after one," (ruling on the
   T08 deviation: the old clause contradicted the peer matrix).
7. Tests of the Tests table: in `tech-als.test.js` a new
   `describe('als-xz: the mask pair phase keeps every result (N3)', ...)` that embeds only plain data from
   `pinned.json` (the two `candidates` and `value` arrays, the Finding texts and observer records); the model is
   `SG.classicModel.build(9)` and the state is rebuilt as in step 1 (no `SG.pipeline`, no Generator variant, no
   file under `H` at run time; only the finder seam is called, so no constraint extension is registered); in
   `model.test.js` a new `describe('model: peer matrix (N3)', ...)`.
8. `generator/design.md` §9.4 ("Leak prevention & memory pressure"): append at the end of its list:
   "`SG.model.peerMatrix` keeps one n x n byte matrix per geometry (a WeakMap; 136 KB for samurai); ALS-XZ reads it."
9. Gates in the order of the table; the kernel gate is `KGATE T08 N3` (check-list 4.6), run as the approved family
   `KGATE-N3` with `--reference=HEAD`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/tech-als.test.js` | `position 1 keeps its Finding and observer record` | position 1, `findXz` with the observer of step 1 | equal to `pinned.json` |
| same | `position 1 keeps them at the work limit W - 1` | position 1, `{ workLimit: W - 1 }` | equal to `pinned.json` (its `capHit` included) |
| same | `position 2 keeps its Finding and observer record` | position 2 | equal to `pinned.json` |
| same | `position 2 keeps them at the work limit W - 1` | position 2, `{ workLimit: W - 1 }` | equal to `pinned.json` |
| `core/tests/suites/model.test.js` | `peerMatrix marks exactly the peers` | `SG.classicModel.build(9)` | for every `a`, `b`: `m[a * 81 + b] === 1` exactly when `peers[a]` holds `b`; the diagonal is 0 |
| same | `peerMatrix is one per geometry` | the base, a second call, `SG.model.withInequalities(base, [])` | the same object each time (`toBe`); for `SG.classicModel.build(9)` built again, another object |

## Documentation

The header of step 6 and the bullet of step 8. No guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `PIN-T08` (step 1, before any edit) | `Q:\git\sudoku` | `exit=0`; `pinned.json` with two positions | 540 s |
| `QT-G tech-als,model,techniques,logical-solver,solver` | generator | `0 failed` | 15 min |
| `QT-P tech-als,model` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T08`; `BND T08 als` | `Q:\git\sudoku` | `E0 EQUAL`; `BOUNDARY EQUAL` | 6 x 540 s; 540 s |
| `H520 T08` | generator | merge-check exit 0 | 26 x 540 s |
| `KGATE T08 N3` | `Q:\git\sudoku` | `PASS` | 540 s per block |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before `PIN-T08` and before any locked command outside the approved campaign manifest or its remaining
  allowance; stop if the pin script finds fewer than two qualifying positions or a non-classic model.
- Stop and report if a test of the Tests table or `E0` (with `WINDOW T08` when it names a differing chunk), `BND`,
  `H520` differs, or `STATS` is `FAIL` or
  `INCOMPLETE`; stop if Sue de Coq or any other code calls `xzOfPair`, `xzSearch`, `restrictedCommon`, `xzTargets`,
  `sees` or `commonDigits`.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T08-B01 | No puzzle, rating, hint or step changes (shown on the candidate; nothing of it is merged) | `E0`, `H520`, quick sets | `H/evidence/T08/e0.txt`, `h520/` |
| T08-B02 | The N3 targets get faster by the frozen rule; not met: Greater-Than Nightmare `PASS`, mega16 Nightmare `FAIL` after its extension, so N3 is not merged (Q-IG5-8 (a), `fab92987`) and T08 closes with its evidence and `candidate.patch` only | `KGATE T08 N3` (`STATS`: `FAIL`, exit 1) | `H/evidence/T08/stats.txt`; the gate paragraph of `H/evidence/T08/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T08-T01 | The same charges, caps and checks at every ordinal and record limit | `BND T08 als` | `H/evidence/T08/boundary.json` |
| T08-T02 | The public record shape is unchanged | the existing assertion `tech-als.test.js:429` green | `H/evidence/T08/qt.txt` |
| T08-T03 | One peer matrix per geometry, never written by a caller | the `model.test.js` cases; review of the diff | `qt.txt`, the diff |
| T08-T04 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T08/runs.txt` |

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
| Start, end, duration | 2026-11-27 18:59 to 21:08 +07:00, 2 h 9 min (developer's own: 18:57:25 to 20:28:05, then the restore to about 21:05) |
| Waiting for rulings | 33 min (20:29 to 21:03: pack author's ruling and the owner's answer to Q-IG5-8) |
| Agent id, model | `503f817d-2a21-471d-a32a-1ff5c7327668`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 102 calls; 13,054,854 input, 51,073 output, 12,694,736 cache-read |
| AI credits | 268.04 |
| Questions and rulings | `QUESTION:` 1, `KGATE N3` FAIL on mega16/nightmare (1.066 after 10 slots, EXTEND; 1.084 wall / 1.075 CPU after 20, against 1.10); greaterThan/nightmare 1.174 PASS; controls PASS. SA-Opus: not mergeable under plan 4.3 (Q-IG5-7 was one-time), raised owner question Q-IG5-8; the owner answered "Q-IG5-8 a" (21:03): N3 not merged. The five changed files were restored to HEAD and the change is kept as `evidence/T08/candidate.patch` (13,357 bytes, `git apply --check -R` passes). Deviation "Ownership." wording: moot. Plan and pack amended in `27607317` |
| Fix rounds | 0 (the second turn saved the patch and restored the files) |
| Gates re-run by the orchestrator | `VERIFY-T08-E0-T08-cmp` `E0 EQUAL 55 keys` (candidate records); `VERIFY-T08-KGATE-N3-stats` both invocations reproduce FAIL mega16/nightmare (exit 1; the extension ran); `VERIFY-T08-H520-T08-merge` refuses as expected after the restore ("sourceHash ... is not the current ... recorded from other sources", 26 ledgers): the ledgers were recorded on the candidate sources, which are no longer in the tree; the developer's `h520.txt` keeps the candidate result (all 520 unchanged). Code tree identical to `d81f6588` (`git diff --stat HEAD -- core generator/js generator/design.md player` empty), so no quick-set verification is needed; FMT ok |
| Commit | the commit "improve-generating-v5 T08: N3 kernel gate FAIL on mega16 Nightmare, not merged (Q-IG5-8 a)" |
| Issues and named items | N-8 (N3 candidate kept as a patch; "Ownership." wording for any future proposal). Allowance: KGATE-N3 1,925.9 s + KGATE-N3-ext 735.7 s; E0-T08 530.7; H520-T08 266.0 |
