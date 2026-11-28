# T14b: Admission profile: instrumentation and runs

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.3 (admission profile), §2.2 (by admission only), §5.3 TD-3 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T14a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine at most 6 x 540 s (family `PROFILE-T14b` of the campaign manifest) |

## Goal

Measure, on the faster engine and the requests on which the offers depend, the time of the exact mechanisms that each
conditional item would change, not only whole finders, so that T14c can screen every item on numbers. Nothing is
built and nothing in either app changes.

## Authority and fixed points

- Plan §4.3 "Admission profile (T14)": on the source after T13 (here: at the entry of T14b), the p50 and p95-rank
  requests of the nine cells of §3.1 plus Killer Master and Nightmare and two Hell 1 requests, attributed by finder,
  stage and kernel. §2.2 items:
  N5 (occurrence reuse, BFS scratch, key representation), N5a (cap prediction), N7 (ordered guided-batch
  evaluator), S5a (attempt pool), N8 (local-search abort), K2 (trail and undo), N1b (base-subtree pruning), N4b
  (alsXz to sueDeCoq reuse).
- Pack-author rulings (review 1, finding 12, and its re-check R7): the broad finder and stage shares are context
  only; each item is measured at the anchors of the table of step 2, in memory, with the loader's `patches`; a share
  that no anchor measures is reported as not measured, never as zero. Each real graph construction is counted once,
  wherever it is called from (`buildGraph`, or the miss path of `reusableGraph` when T13b adopted N4); a replayed
  hit constructs nothing. N4b's eligibility needs a complete, uncapped predecessor; N8's needs the shared keeper's
  in-band state at the rating call's entry (the item's stated predicate, `docs/improve-generating/plan-audit-neon.md`
  line 151); the profile collects these predicates, not proxies.
- Must not change: any production file, test, fixture or manifest of T01 to T03b.

## Scope

- **Create:** `H/tools/build-profile-list.cjs`, `H/manifests/profile.json`, `H/lib/profile-patches.cjs`,
  `H/lib/profile-hooks.cjs`, `H/lib/profile-child.cjs`, `H/profile.cjs`, `H/evidence/T14b/` (`profile-<n>.jsonl`,
  `runs.txt`, `report.md`).
- **Change:** `H/selftest.cjs` (part `g`), `docs/improve-generating/harness.md` (section "Profile").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/tools/build-profile-list.cjs,generator/tests/artifacts/improve-generating-v5/manifests/profile.json,generator/tests/artifacts/improve-generating-v5/lib/profile-patches.cjs,generator/tests/artifacts/improve-generating-v5/lib/profile-hooks.cjs,generator/tests/artifacts/improve-generating-v5/lib/profile-child.cjs,generator/tests/artifacts/improve-generating-v5/profile.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T14b/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures player USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/lib/load.cjs generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs generator/tests/artifacts/improve-generating-v5/baseline`
  → empty.

## Steps

1. `H/tools/build-profile-list.cjs` (file-only) writes `profile.json`: `{ "schema": "ig5-profile-1", "requests": [ {
   key, variant, level, seed, rank, budget, ms } ] }` (`budget` and `ms` copied from the cell and the request of
   `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`), with the p50 and p95 rule of T01 (indices
   `ceil(0.5 n) - 1` and `ceil(0.95 n) - 1` of the cell's requests sorted by `ms`, ties by `index`), for:
   mega16/nightmare, sohei/nightmare, jigsaw9/nightmare, greaterThan/nightmare, killer/hell2, samurai/hell2,
   greaterThan/normal, greaterThan/expert, diagonalX/expert, killer/master, killer/nightmare (p50 then p95 each),
   and classic9/hell1 (p50 then p95): 24 requests, in that order.
2. `H/lib/profile-patches.cjs` exports `PATCHES` (the `patches` object of `loadEngine`) built from this table. A
   **wrap** entry turns the declaration `  function NAME(PARAMS) {` into `  function NAME(PARAMS) {` / `    return
   SG.__ig5Time('<timer>', NAMERaw, arguments);` / `  }` / `  function NAMERaw(PARAMS) {` (the original body stays
   under the new name); an **inline** entry replaces its exact text once. Every search of a required entry must occur
   exactly once; the **optional** entry is included only when its anchor occurs exactly once in the tree file (read
   when `PATCHES` is built) and is otherwise left out and reported as `false` in the line's `optional` object.

   | Item | File | Anchor (exact text) | Kind | Timer; sub-timers (when their condition holds) |
   |---|---|---|---|---|
   | N5, N5a | `core/js/engine/tech-chain.js` | `function constructGraph(model, state, ctx, groupLimit, run) {` | wrap | `N5.construction` (every real construction: `buildGraph` and the miss path of `reusableGraph` both call it; a replayed hit calls nothing); `N5a.capped` at exit when the call threw `WORK_CAP` or `GROUP_CAP` (an object whose `capHit` is `'work'` or `'nodes'`, `tech-chain.js:280`, `:993`) |
   | N5 | same | `function searchAdjacency(model, state, ctx, graph) {` | wrap | `N5.adjacency` (the occurrence scan and the link tables) |
   | N5 | same | `function scanGrouped(model, state, ctx, spec, graph, g) {` | wrap | `N5.search` (the breadth-first search and its scratch; `N5.adjacency` inside it is subtracted) |
   | N4 (context) | same | `function reusableGraph(model, state, ctx, spec) {` | wrap, optional (present only when T13b adopted N4) | `N4.reuse` (hits and misses together; context only) |
   | N7 | `generator/js/engine/digger.js` | `const objectiveResult = objective(givens, solution, group, ctx.budget, stats);` | inline: `const objectiveResult = SG.__ig5Time('N7.pool', objective, [givens, solution, group, ctx.budget, stats]);` | `N7.pool` (the pool evaluations of `digGuidedSteps`, `:839`) |
   | N8 | same | `const keeper = createKeeper(spec, level, budget);` | inline: `const keeper = createKeeper(spec, level, budget); SG.__ig5Keeper = keeper;` | none (makes the request's shared keeper visible, `:2049`) |
   | N8 | same | `function rateCounted(model, givens, budget, caps) {` | wrap | `N8.rate`; `N8.keeperInBand` at entry when `caps && caps.local` (a local-search rating, `:1075-1081`) and `SG.__ig5Keeper !== undefined && SG.__ig5Keeper.distance < 1000` (an exact or shallow candidate is already kept: `qualityOf`, `:1846-1853`) |
   | N1b | `core/js/engine/tech-fish.js` | `function finnedOf(model, state, info, f) {` | wrap | `N1b.cover`; `N1b.coverEmpty` at exit when the result is null |
   | N4b | `core/js/engine/tech-als.js` | `function enumerate(model, state, ctx, work, limits) {` | wrap | `N4b.enumerate`; at entry, when the running finder is `sueDeCoq` and the last `enumerate` of `alsXz` on the same `ctx` had equal `limits` values, the same `ctx.completeUnits` and equal `state.candidates` and `state.value` (copies taken at that call's entry): `N4b.reusable` when that call returned `complete === true` (no cap, no parent-budget exit), else `N4b.afterIncomplete` (kept apart, never counted as reusable) |
   | K2 | `core/js/engine/dfs-solver.js` | `next.candidates.set(cand);` | inline: `(SG.__ig5Count('K2.dfsCopy', cand.length), next.candidates.set(cand));` | counter `K2.dfsCopy` (copies and copied cells per search branch) |

   `H/lib/profile-hooks.cjs` exports `install(SG, stack)` (`stack`: the running finder ids, kept by the child), which
   defines `SG.__ig5Time`, `SG.__ig5Count`, `SG.__ig5Keeper` (undefined) and `SG.__ig5Profile` (the timers and
   counters) before the engine loads. `SG.__ig5Time(name, fn, args)` evaluates the entry conditions of the table for
   `name` with `args`, calls `fn.apply(null, args)`, evaluates the exit conditions with the outcome (`{ threw, value,
   error }`), adds the elapsed `performance.now()` milliseconds to `name` and to each sub-timer whose condition held
   unless a call of the same `name` is already running (nested calls are counted once), then returns the value or
   rethrows the error. `SG.__ig5Count(name, n)` adds 1 to `<name>.count` and `n` to `<name>.cells`.
3. `H/lib/profile-child.cjs --keys=<k1,k2,...>`: calls `install` of `H/lib/profile-hooks.cjs`, loads the tree engine
   with `loadEngine({ source: 'tree', patches: PATCHES })`; wraps, at run time, every registered technique's `find` (as
   `H/lib/instrument.cjs` does) to keep the stack of running finder ids and to sum per id `calls` and `ms`
   (context); wraps `SG.model.cloneState` to count calls and copied cells (`K2.clone`); measures once per model
   size the time of 100,000 `Int32Array.prototype.set` copies of `cellCount` cells (`K2.unitMs`, the micro-benchmark
   of the estimate). Before each request it resets the timers and counters and sets `SG.__ig5Keeper = undefined`.
   Each request runs with `SG.fixtures.toolRecords.withRequestedLevel(variant, level, ...)`,
   `SG.budget.create({ ms: 120000 })` and an `emit` sink function that keeps, for each event with `stepId ===
   'fullGrid'` and `phase === 'start'`, `{ attempt: e.i18nArgs.attempt, t: e.t }`, and the `t` of the `done` event.
   It prints one JSON line per request: `{ key, identity: { commit, combined, patchSha }, optional: { 'N4.reuse':
   <boolean> }, wallMs, outcome: 'ok' | 'error', error, exact, attempts, level, cellCount, timings, timers,
   counters, finders, attemptStarts, doneT, k2UnitMs }` (`identity` from `loadEngine`; a timer that never ran is
   absent from `timers`, never written as 0).
4. `H/profile.cjs --block=<from>-<to> --out=<file.jsonl>` runs one child for the requests `from` to `to` (1-based in
   `profile.json`) and writes the child's lines, CRLF, as they come. Blocks (family `PROFILE-T14b`, through the
   lock): consecutive requests whose summed `ms` is at most 150,000, at most six blocks (five at `e038030d`: requests
   1-3, 4-7, 8-15, 16-23 and 24; ruling on T03b, so that an instrumented block stays far below the 540 s ceiling);
   `Invoke-Dv3Node -Task
   'IG5-T14b-profile-<n>' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/profile.cjs',
   '--block=<from>-<to>', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T14b/profile-<n>.jsonl')`.
   `report.md`: the blocks, the lock lines and, per request, `outcome` and `wallMs`.
5. `H/selftest.cjs --part=g` (file-only, no generation; the hooks of `profile-hooks.cjs` called directly with
   built-in functions and arguments): `profile list` (24 requests, every key in `qualification-v3.json`, in the
   order of step 1); `patches apply` (every required entry of the table applies exactly once to the tree and
   `loadEngine` loads with them; on a built-in `tech-chain.js` text that contains the `reusableGraph` anchor the
   optional entry is included, on one without it the entry is left out and `optional['N4.reuse']` is false);
   `nesting` (a built-in recursive function wrapped with `SG.__ig5Time` adds the outer call's time only once);
   `N4-built path` (a construction that throws `{ capHit: 'work' }` feeds `N5.construction` and `N5a.capped`, one
   that returns feeds only `N5.construction`, and a replayed hit that calls no construction adds nothing);
   `capped ALS predecessor` (with the stack `['alsXz']` an `enumerate` returning `{ complete: false, capHit:
   'records' }`, then with `['sueDeCoq']` a matching `enumerate`: `N4b.afterIncomplete` is fed and `N4b.reusable`
   stays absent; with a complete predecessor the same call feeds `N4b.reusable`); `pre-existing shallow keeper`
   (`SG.__ig5Keeper = { distance: 0.5 }` and `caps = { local: {} }` at entry feed `N8.keeperInBand`; `distance`
   1000, or `caps.local` null, do not). It prints `selftest g ok`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=g` | `profile list` | `build-profile-list.cjs` in memory | 24 requests, the order of step 1 |
| same | `patches apply` | the table of step 2, the tree; two built-in `tech-chain.js` texts | each required search found once; the engine loads; the optional entry present or absent with its text |
| same | `nesting` | a built-in recursive function | the timer equals the outer call's time |
| same | `N4-built path` | a throwing, a returning and a skipped construction | `N5a.capped` only for the throwing one; nothing for the skipped one |
| same | `capped ALS predecessor` | `alsXz` then `sueDeCoq` enumerations, incomplete then complete predecessor | `N4b.afterIncomplete`, then `N4b.reusable` |
| same | `pre-existing shallow keeper` | keeper distance 0.5 and 1000; `caps.local` set and null | `N8.keeperInBand` only for 0.5 with `caps.local` set |

## Documentation

`docs/improve-generating/harness.md`, section "Profile": the list rule, the table of step 2, the hooks, the child's
line, the blocks. No guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/tools/build-profile-list.cjs` | `Q:\git\sudoku` | `profile.json` written, 24 requests | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=g` (`SELFTEST-T14b`, file-only) | `Q:\git\sudoku` | `selftest g ok` | 2 min |
| the `PROFILE-T14b` blocks of step 4 | `Q:\git\sudoku` | `exit=0` each | 540 s each |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before the first block if `PROFILE-T14b` is not approved or more than six blocks would be needed.
- Stop if an anchor of step 2 is not found exactly once (report it; never move the anchor yourself).
- A request that ends with an error or at its 120 s budget is reported as such (never dropped or retried).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14b-B01 | Each conditional item gets the time of its own mechanism on the 24 deciding requests | the JSON lines | `H/evidence/T14b/profile-*.jsonl` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14b-T01 | The anchors apply exactly once; nesting counted once | `selftest --part=g` | `H/evidence/T14b/selftest.txt` |
| T14b-T02 | Every locked command inside `PROFILE-T14b` | `runs.txt` | `H/evidence/T14b/runs.txt` |
| T14b-T03 | Each real construction counted once on both build paths; N4b and N8 counted by their stated predicates (complete predecessor; keeper in band at entry); an absent timer is never written as 0 | `selftest --part=g` | `H/evidence/T14b/selftest.txt` |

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
| Start, end, duration | 2026-11-28 08:48 to 09:06 +07:00, 18 min (developer's own: 08:47:13 to 09:03:31) |
| Waiting for rulings | none |
| Agent id, model | `ac2283c7-e703-4659-aa37-7b94c430023f`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 73 calls; 10,780,417 input, 73,120 output, 10,564,451 cache-read |
| AI credits | 232.75 |
| Questions and rulings | none. Format deviations recorded in the report for T14c (request key `<variant>/<level>:<seed>`, timers `{ ms, calls }`, flat counters, output created with the first line, exit 2 on a command-level failure); the pack author reviews them in T14c |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 16 paths`; `VERIFY-T14b-SELFTEST-T14b` `selftest g ok`; locked PROFILE-T14b 5 blocks all exit 0, 24 requests ok (20 exact); no production file changed, so no quick set; FMT ok |
| Commit | the commit "improve-generating-v5 T14b: Admission profile: instrumentation and runs" |
| Issues and named items | Gaps for T14c: no uninstrumented control run (timer overhead unmeasured), one run per request. N4 timers absent (N-13). Allowance: PROFILE-T14b 406.0 s of 1,570 |
