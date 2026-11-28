# T03a: Harness boundary mode

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.2, §6.2 T-1, T-3 (Q-IG5-1 (a); IG-S-D2, IG-S-D5 as amended; TD-2) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T02c and the owner's approval of `H/manifests/foundation.json` (rows F6 and F7) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine 10 to 27 min (row F6: three invocations, at most 1,620 s) |

## Goal

Prove the guard-prefix contract mechanically: for a finite, frozen list of cases, every check ordinal of the four
bounded finder families is failed on purpose, every local cap is tried at its boundary, and the published record of
the candidate must equal the reference's. The mode must catch the known-bad N4 replay.

## Authority and fixed points

- Plan §4.1 (E0: what is published when the parent stops at any check ordinal), §4.2 (`boundary` mode, finite
  manifest, known-bad detection), §6.2 T-1, T-3, TD-2.
- Pack-author rulings (review 1, finding 5, and its re-check R3): the case list of step 2 is the complete coverage;
  the reference run of each position records, per check, its ordinal, its work position and the probe's site ID
  (T02a step 2); site IDs only select where the phase injections go, by the reference's check ordinal, and are never
  compared (a candidate may reach an equal check from another source site); a cap case is validated by a reference
  run with that case's explicit limit; a required case that its explicit reference run does not reach is a
  preparation failure, never an omitted case; the list is frozen (`boundary-cases.json` and its SHA-256 in
  `H/evidence/T03a/projection.json`) and its projected cost checked against row F6 before any comparison runs.
- Must not change: production files, suites (the source test suites are read, never executed or edited for this),
  fixtures, `H/manifests/foundation.json`, `corpus.json`, `kernels.json`, the seed files, `H/baseline/*`,
  `H/lib/load.cjs`, `H/lib/probes.cjs`, `H/lib/instrument.cjs`, `H/lib/compare.cjs`, `H/record.cjs`.

## Scope

- **Create:** `H/boundary.cjs`, `H/lib/boundary-child.cjs`, `H/lib/positions.cjs` (step 2a),
  `H/manifests/boundary-positions.json`, `H/manifests/boundary-cases.json` and `H/evidence/T03a/projection.json`
  (written by `--prepare`), `H/known-bad/sa-opus-patches-607edac9.cjs`,
  `H/known-bad/n4-count-only.cjs`, `H/evidence/T03a/`.
- **Change:** `H/selftest.cjs` (add part `d`), `docs/improve-generating/harness.md` (section "Boundary").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/boundary.cjs,generator/tests/artifacts/improve-generating-v5/lib/boundary-child.cjs,generator/tests/artifacts/improve-generating-v5/lib/positions.cjs,generator/tests/artifacts/improve-generating-v5/manifests/boundary-positions.json,generator/tests/artifacts/improve-generating-v5/manifests/boundary-cases.json,generator/tests/artifacts/improve-generating-v5/known-bad/,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T03a/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests/foundation.json generator/tests/artifacts/improve-generating-v5/manifests/corpus.json generator/tests/artifacts/improve-generating-v5/manifests/kernels.json generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib/load.cjs generator/tests/artifacts/improve-generating-v5/lib/probes.cjs generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs generator/tests/artifacts/improve-generating-v5/lib/compare.cjs generator/tests/artifacts/improve-generating-v5/lib/plain-child.cjs generator/tests/artifacts/improve-generating-v5/lib/census-child.cjs`
  → empty.

## Steps

1. **Known-bad copy**: write `git --no-pager show 607edac9:docs/improve-generating/evidence/sa-opus/lib/patches.js` to
   `H/known-bad/sa-opus-patches-607edac9.cjs` with CRLF and no other change; `H/known-bad/n4-count-only.cjs` requires
   it, takes `patchesOf('n4')` and exports it with the key `'../core/js/engine/tech-chain.js'` renamed to
   `'core/js/engine/tech-chain.js'`.
2. **Cases** (`boundary.cjs --prepare --reference=372112c8`, through the lock) writes three files:
   - `H/manifests/boundary-positions.json`: `{ schema: 'ig5-boundary-positions-1', reference: <full commit>,
     positions }`; a position is exactly `{ positionId, family, kind: 'captured' | 'fixed', request, recipe, model,
     candidates, value, primer, measured, free }`: `request` `{ variant, level, seed, call }` for a captured
     position (else null); `recipe` the fixed position's id (else null); `model` the plain
     `SG.pipeline.toWire(result).model` (typed arrays as plain arrays) for a captured position (else null);
     `candidates` and `value` (singular, as `SolveState.value`) plain integer arrays of `model.cellCount` entries
     for a captured position, null for a fixed one (its recipe builds the state); `primer` `'forcingChain'` for
     `chain.c4-blank.primed`, else null; `measured` the callable of the measured interval (a technique id, or
     `'alsPatterns.enumerate'`); `free` the reference's unfailed run of the measured interval: `{ checks: [{ ordinal,
     position, siteId }], work, capHit, outcome }`, `work` and `capHit` taken from the adapter's source (step 2b).
   - `H/manifests/boundary-cases.json`: `{ schema: 'ig5-boundary-cases-1', reference, positionsSha256, cases }`; a
     case is `{ caseId, positionId, mode, param, required, reference: { outcome, capHit, work } }` with `caseId =
     positionId + '.' + mode + '.' + param text` (for example `als.m16-all3.work.50001`,
     `chain.c4-blank.primed.sticky.k3`) and `reference` the reference's result for that case.
   - `H/evidence/T03a/projection.json`: `{ schema: 'ig5-boundary-projection-1', reference, positionsSha256,
     casesSha256, cases, required, unreachable, projectedSeconds }` (`unreachable`: the ids of the dropped optional
     cases; `projectedSeconds`: the free runs' time multiplied by the number of their cases, two arms, plus 10 %).
   Positions:
   - captured: requests `classic9/nightmare:1`, `diagonalX/nightmare:2`, `jigsaw9/master:21`, `killer/hard:3`,
     `greaterThan/hard:13`, `samurai/easy:5`, generated on the reference with `withRequestedLevel(...).value`; in the
     canonical solve `SG.logicalSolver.solve(result.model, result.givens, { collectSteps: false })` with every `find`
     wrapped, the first two calls per (request, family) whose unfailed run has at least one check (`positionId` =
     `<variant>.<level>.<seed>.<family>.<n>`, `measured` the called technique); families: `fish` (`finnedXWing`,
     `finnedSwordfish`), `leftovers` (`lawOfLeftovers`), `als` (`alsXz`, `sueDeCoq`), `chain` (`forcingChain`,
     `forcingChainLong`);
   - fixed (`model` given as a build recipe; after `loadEngine` the child runs `core/tests/fixtures/classic.js` and
     then `core/tests/fixtures/testkit.js` of the same source with `vm.runInThisContext`, the runner's alphabetical
     fixture order, and copies the construction of the named test helpers; it does not run any suite):
     `als.m16-all3` (measured `alsXz`) — `SG.fixtures.models.boxGrid('als-16', 4, 4)` (as `tech-als.test.js:129`),
     every cell value 0 and candidate mask 3 (as `core/tests/suites/tech-als.test.js:1944-1951`); `als.m16-two`
     (measured `'alsPatterns.enumerate'`) — the same model with the candidates of `twoCandidates(m16, 1)`
     (`tech-als.test.js:201-209`: `SG.testkit.rng.create(1)`, masks of two bits from `rng.int(model.digits)`);
     `als.sdc-base` (measured `sueDeCoq`) — `SG.classicModel.build(9)` with the candidates `{ R1C1: '1234', R1C2:
     '1234', R1C5: '12', R2C3: '34' }` and all others full (`tech-als.test.js:2285`); `als.samurai-blank` (measured
     `sueDeCoq`: its geometry checks on the 369-cell Samurai board, the cadence case of `tech-als.test.js:3291-3379`) —
     `SG.fixtures.models.samurai()` (as `tech-als.test.js:146`) with `SG.model.initState`;
     `chain.c4-blank.fresh` and `chain.c4-blank.primed` (measured `forcingChainLong`) — `SG.classicModel.build(4)`
     with `SG.model.initState`; the primed position first runs `forcingChain` to completion on the same context,
     outside the measured interval (no injection, no record), and the check ordinal is reset to 0 before the
     measured `forcingChainLong` call.
   - modes per position (each case's injection is placed by the reference's check ordinal; every case records its
     outcome): `free` (unfailed); `sticky.k<k>` and `transient.k<k>` for every k from 1 to K (K = the checks of the
     free run); `cancel.<site>` and `error.<site>` with `param` `{ k }`, k being the ordinal of the first check of
     the free run whose `siteId` is that site, for each site the free run reaches among `chain.construct.entry`,
     `chain.adjacency.units`, `chain.grouped.root`, `als.enum`, `als.xz.pre`, `als.checkpoint`, `fish.entry`,
     `left.entry`, and once at k = ceil(K / 2) (`cancel.mid`, `error.mid`); `work.<w>` for the adapter's work limit
     w (step 2b) in {W - 1, W, W + 1, 255, 256, 257} (W = the free run's `work`, from the adapter's source; values
     below 0 skipped) and in {p - 1, p,
     p + 1} for every work position p that the free run records at a check whose `siteId` is `als.checkpoint`,
     `als.xz.pre`, `als.xz.post`, `als.sdc.post`, `chain.construct.geometry`, `chain.grouped.entry` or
     `chain.fallback`; for `als.m16-all3` also w in {49,999, 50,000, 50,001} (required); `records.<r>` for
     `als.m16-two` with r in {4,095, 4,096, 4,097} (required; the enumerator adapter with `limits` `{ records: r
     }`); `groups.<g>` for the chain positions (the chain adapter with `groupLimit: g`) and g in {G - 1, G, G + 1}
     (G = the group count of the free run's graph, `grouped.additional`, when at least 1).
   - Cap reachability: every `work`, `records` and `groups` case is run once in the reference with its own explicit
     limit, and its `reference` field records that run's `outcome`, `capHit` and `work`. A required case (the six
     marked above) must end with `capHit` `'work'` (`work` cases) or `'records'` (`records` cases); otherwise
     `--prepare` stops with exit 1 and `required case not reached: <caseId>`, writing nothing. An optional case
     whose explicit reference run ends without a cap while its limit exceeds W + 1 (it repeats the free run) is
     dropped and listed in `unreachable`.
   - The known-bad case: `chain.c4-blank.primed.sticky.k3`; the primer completes its construction, the measured
     long call's budget fails at its check 3 (sticky): the reference gives construction work 256 and graph
     `incomplete`.
2a. **`H/lib/positions.cjs`** (shared by the preparation, the validator, the child and the pin scripts of T04 and
   T08) exports `validatePositionsFile(json)`, `modelOf(SG, position)` and `stateOf(position)`.
   `validatePositionsFile` checks the schema of step 2 key by key and rejects, with the first bad path, a position
   with a missing or extra key (a misnamed `values` included), a captured position whose `candidates` or `value` is
   not an array of `model.cellCount` integers, or a fixed one whose `candidates` or `value` is not null; only the
   spelling `value` is accepted. `modelOf` returns `SG.model.create(position.model)` for a captured position and
   the recipe's model for a fixed one; `stateOf(position)` returns `{ candidates: Int32Array.from(position.candidates),
   value: Int32Array.from(position.value), unsolvedCount: <the number of zeros of position.value> }` for a captured
   position (a fixed one is built by its recipe).
2b. **Adapters**: every case calls its position's `measured` callable through exactly one adapter, on its own
   context; `work` and `capHit` of the free run and of every case come from the adapter's source. For each captured
   position, preparation also checks that the free adapter call gives the same Finding and observer record as the
   registered finder (`SG.techniques.get(measured).find(model, state, ctx)` on a fresh context); a difference stops
   `--prepare` with exit 1 and `adapter differs from the finder: <positionId>`.

   | `measured` | Free call | Limit cases | `work` and `capHit` from |
   |---|---|---|---|
   | `finnedXWing`, `finnedSwordfish` | `SG.fishSearch[measured](model, state, ctx, {})` | `work.<w>`: `{ workLimit: w }` | the call's observer record |
   | `lawOfLeftovers` | `SG.leftoverPatterns.find(model, state, ctx, {})` | `work.<w>`: `{ workLimit: w }` | the call's observer record |
   | `alsXz` | `SG.alsPatterns.findXz(model, state, ctx, {})` | `work.<w>`: `{ workLimit: w }` | the call's observer record |
   | `sueDeCoq` | `SG.alsPatterns.findSueDeCoq(model, state, ctx, {})` | `work.<w>`: `{ workLimit: w }` | the call's observer record |
   | `'alsPatterns.enumerate'` | `const work = SG.alsPatterns.createWork(); const result = SG.alsPatterns.enumerate(model, state, ctx, work, undefined);` | `work.<w>`: `SG.alsPatterns.createWork(w)`; `records.<r>`: `limits` `{ records: r }` | `work.used` and `result.capHit`; the enumerator publishes no observer record (`tech-als.test.js:435-449`), so one is a case failure (`unexpected observer record`) |
   | `forcingChain` | `SG.chainSearch.groupedForcing(model, state, ctx, { id: 'forcingChain', minLength: 1, maxLength: SG.chainSearch.SHORT_MAX, fallback: true })` (the window and fallback of the registered finder, `tech-chain.js:833-843`) | `work.<w>`: the same plus `workLimit: w`; `groups.<g>`: the same plus `groupLimit: g` | the call's observer record |
   | `forcingChainLong` | the same with `id: 'forcingChainLong', minLength: SG.chainSearch.SHORT_MAX + 1, maxLength: 12, fallback: false` (`tech-chain.js:847-856`) | as `forcingChain` | the call's observer record |
3. **Validation** (`boundary.cjs --validate`, file-only): `boundary-positions.json` passes `validatePositionsFile`,
   and `boundary-cases.json` and `projection.json` have their
   schema; `positionsSha256` and `casesSha256` equal the SHA-256 of the two files; every family has at least one
   captured position; the fixed `positionId`s `als.m16-all3`, `als.m16-two`, `als.sdc-base`, `als.samurai-blank`,
   `chain.c4-blank.fresh` and `chain.c4-blank.primed` are present; the six required cases are present with
   `required: true` and the `capHit` of their kind; `chain.c4-blank.primed.sticky.k3` is present; output `cases ok
   <n>` (exit 0) or the failures (exit 1).
4. **Child** (`lib/boundary-child.cjs --source --cases=<file> [--patch=<module>]`): loads the engine with probes and
   its own `SG.__ig5Probe(position, siteId)` (the site ID is kept only in the preparation records), rebuilds each
   position with `modelOf` and `stateOf` of `H/lib/positions.cjs` (a fixed one by its recipe), runs each case
   through its adapter (step 2b) with `ctx = SG.techniques.createContext(model, {
   budget: injector, onPatternWork: recorder })` (a fresh context per case; for the primed position the primer runs
   first on the same context with the injector disarmed and nothing recorded, then the ordinal counter is reset),
   and records per case: the Finding (`JSON.stringify`) or null, the thrown error code or message, the observer
   records (none for a throwing call), the adapter's `work` and `capHit` (for the enumerator also `records.length`
   and `complete`), and the check transcript `ordinal@position`.
5. **Compare** (`boundary.cjs --families=<fish,leftovers,als,chain|all> --reference=<commit> [--candidate-patch=
   <module>] --out=<file>`): checks the two SHA-256 values of `projection.json`, runs one child per arm, compares
   every case record (outcome, Findings, errors, observer records, transcript; never site IDs), prints `BOUNDARY
   EQUAL <cases> cases` and exit 0, or every differing case (`<caseId>: <first difference>`) and `BOUNDARY DIFFER <d>
   of <cases> cases`, exit 1.
6. **`H/selftest.cjs --part=d`** (file-only): the validator rejects a case file without the `chain` family, one
   without `als.m16-all3.work.50001`, one whose required case `als.m16-two.records.4097` has `capHit` null, and one
   without `chain.c4-blank.primed.sticky.k3`; `validatePositionsFile` rejects a position written with `values`
   instead of `value`, one whose `value` has a wrong length and a fixed one with a `value` array; `handoff`: a
   built-in captured classic4 position (the plain model of `SG.classicModel.build(4)`, and the `candidates` and
   `value` of `SG.model.initState` after `SG.constraints.assign(model, state, 0, 1)`) written by the preparation's
   writer and read back as JSON passes the validator, and `modelOf` and `stateOf` rebuild a model whose canonical
   JSON (the whole enumerable model, as `modelSha` of T02c step 4) equals the original's and a state with equal
   `candidates`, `value` and `unsolvedCount`; prints `selftest d ok`.
7. **Runs** (row F6, through the lock, in this order): `--prepare`; then stop unless `projection.json` fits the
   remaining allowance of F6; the self comparison `--families=all --reference=372112c8`; the known-bad comparison
   `--families=chain --reference=372112c8 --candidate-patch=generator/tests/artifacts/improve-generating-v5/known-bad/n4-count-only.cjs`
   with `-AllowExit1`. Row F7: `selftest.cjs --part=d` and `boundary.cjs --validate` (file-only).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=d` | the four case-file cases and the three position cases of step 6 | built-in case and position files | each rejected |
| same | `handoff` | a captured classic4 position written by the preparation's writer | it validates; `modelOf` and `stateOf` rebuild the same model and state |
| F7 `--validate` | the frozen list | `boundary-cases.json` | `cases ok <n>` |
| F6 self comparison | all families, tree against `372112c8` | the frozen list | `BOUNDARY EQUAL` |
| F6 known-bad | chain with `n4-count-only.cjs` | the frozen list | `BOUNDARY DIFFER`, exit 1, `chain.c4-blank.primed.sticky.k3` listed |

## Documentation

`docs/improve-generating/harness.md`, "Boundary": the positions and their schema (`H/lib/positions.cjs`), the
adapters, the modes and their parameters, the validation, the
projection rule, the commands and their outputs.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| F6: `Invoke-Dv3Node -Task 'IG5-T03a-prepare' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/boundary.cjs', '--prepare', '--reference=372112c8')` | `Q:\git\sudoku` | `exit=0`; the two manifest files and `projection.json` written (exit 1 with `required case not reached` or `adapter differs from the finder` stops the task) | 540 s |
| F7: `node generator/tests/artifacts/improve-generating-v5/boundary.cjs --validate`; `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=d` | `Q:\git\sudoku` | `cases ok <n>`; `selftest d ok` | 2 min |
| F6: `Invoke-Dv3Node -Task 'IG5-T03a-bnd-self' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/boundary.cjs', '--families=all', '--reference=372112c8', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T03a/boundary-self.json')` | `Q:\git\sudoku` | `BOUNDARY EQUAL`, `exit=0` | 540 s |
| F6: `Invoke-Dv3Node -Task 'IG5-T03a-bnd-bad' -AllowExit1 -NodeArgs @('generator/tests/artifacts/improve-generating-v5/boundary.cjs', '--families=chain', '--reference=372112c8', '--candidate-patch=generator/tests/artifacts/improve-generating-v5/known-bad/n4-count-only.cjs', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T03a/boundary-known-bad.json')` | `Q:\git\sudoku` | `BOUNDARY DIFFER`, `exit=1` | 540 s |
| `FMT`; `SCOPE`; the frozen guard | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before F6 if the foundation manifest is not approved; stop after `--prepare` when `projection.json` exceeds
  the remaining allowance of F6 (report the case count and the projection; never drop cases to fit), and when
  `--prepare` reports `required case not reached` or `adapter differs from the finder` (report the case or position
  and the reference result).
- Stop if the known-bad patch does not apply at `372112c8`, if the self comparison is not EQUAL, or if the known-bad
  run is EQUAL (report the cases; never tune the injector to pass).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03a-B01 | Every bounded finder change is later checked at every check ordinal and cap boundary of a frozen list | `cases ok`, `BOUNDARY EQUAL` | `H/evidence/T03a/boundary-self.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03a-T01 | The required cap, record, phase and group boundaries and the reuse cases are in the frozen list; every required cap case is reached by its explicit-limit reference run | `--validate`; self-test | `H/manifests/boundary-cases.json` |
| T03a-T02 | The mode reports the known-bad N4 replay as a failure | known-bad run, exit 1 | `H/evidence/T03a/boundary-known-bad.json` |
| T03a-T03 | Every locked command inside row F6 | `runs.txt` | `H/evidence/T03a/runs.txt` |
| T03a-T04 | Phase injections are placed by the reference's check ordinals; no comparison reads a site ID | review of `boundary-child.cjs` and `boundary.cjs`; `BOUNDARY EQUAL` | the diff, `H/evidence/T03a/boundary-self.json` |
| T03a-T05 | One position schema (`value`, validated) read by one shared conversion in the child and the pin scripts; every measured callable runs through its stated adapter, the free adapter call equal to the registered finder, the enumerator's work from its work object | self-test `handoff`; `--prepare` | `H/evidence/T03a/selftest.txt`, `H/manifests/boundary-positions.json` |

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
| Start, end, duration | 2026-11-27 13:05 to 13:35 +07:00, 30 min (developer's own: 13:04:05 to 13:27:40) |
| Waiting for rulings | about 5 min (13:29 to 13:33) |
| Agent id, model | `3e2965d1-d8d0-4fc1-980b-2da608541129`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 107 calls; 23,718,228 input, 182,034 output, 23,368,700 cache-read |
| AI credits | 503.09 |
| Questions and rulings | No `QUESTION:`. SA-Opus accepted all seven readings (null reference fields for injected cases; compacted records, full comparison; sharding and side-by-side arms, untimed; exit 2 for command-level failure, now check-list 4.4; Samurai fixture 369 cells, T03a wording fixed; `modelOf` without propagation; 1-based `request.call`). No Killer or Greater-Than boundary position is required for T04 to T08 (cages and signs are not units; E0 covers 16 Killer/Greater-Than requests); named items N-3 to N-5 added. Amendments in the commit before this one |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | F7 `boundary.cjs --validate` gives `cases ok 4043`; `selftest d ok`; `format ok: 146 files`; `manifests ok`; guards on `core`, `generator/js`, suites, fixtures, `player`, `tasks`, baseline, `foundation.json`, `corpus.json` and the T02 harness files empty. Locked F6: prepare 18.989 s (20 positions, 4,043 cases, 6 required reached), self `BOUNDARY EQUAL 4043 cases` 6.581 s, known-bad `BOUNDARY DIFFER 285 of 2860 cases` 6.411 s (exit 1 expected); 31.981 s of 1,620 s |
| Commit | the commit "improve-generating-v5 T03a: harness boundary mode" |
| Issues and named items | N-3 (Killer/Greater-Than boundary positions only if a kernel adds a cage- or sign-specific path), N-4 (`modelOf` must enable propagation if such a position is added), N-5 (boundary timings, input to T03b pricing) |
