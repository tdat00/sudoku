# T19b: Validated checkpoints: worker and client

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Checkpoints", §6.2 T-2, T-4, T-5 (Q-IG5-3 (a); TD-10) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T19a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 45 min (E0 against the version-2 baseline and H520 inside the campaign manifest) |

## Goal

The worker posts every improving checkpoint of a run, and the page keeps the best one only after checking that it
belongs to this very request and is a complete, valid puzzle of the current generator; the page's main-thread lane
keeps it by the same checks and the same rule. Nothing is shown yet; T20a returns that checkpoint at the time limit.

## Authority and fixed points

- Plan §4.7 "Checkpoints": the worker publishes an improvement of the whole tuple as owned copies (session,
  request, versions, origin, quality, wire v2); the coordinator validates session, request, versions and origin
  before considering a message and applies the same comparator; the main-thread lane keeps the same checkpoints in
  memory; no visible behaviour change. TD-10.
- Pack-author rulings (review 1, finding 16, and its re-check R6): the request identity is
  `SG.pipeline.requestIdentity(config)`, the canonical JSON (object keys sorted, array order kept) of the
  configuration as the client sent it, so a supplied seed is part of it and no random draw is made; it never throws
  (null for data that has no canonical form). The client keeps, per run, the complete normalized expected
  configuration (the deterministic seed-0 normalization) and whether a seed was supplied. The validator is
  `readCheckpoint(message, run)` of `worker-client.js` (step 3), whose whole body is caught, so it never throws, and
  which decodes the wire once; it is used for worker messages and for the main lane's checkpoints alike; session
  gating stays in the caller; no solution count and no rating is run (the producer already checked both); a bad
  message is ignored and cannot replace a good checkpoint or end the request; nothing reads the kept checkpoint
  before T20a. An invalid configuration keeps the pipeline's usual asynchronous error path: computing the request
  metadata adds no synchronous throw, in the client or in the worker.
- Must not change: any puzzle, event, random draw or budget check; the messages and results of today's protocol (the
  new `'checkpoint'` message is added before `done`; no existing message changes).

## Scope

- **Change:** `generator/js/engine/pipeline.js` (new `requestIdentity`, exported);
  `generator/js/worker/gen.worker.js` (protocol header, `onGenerate` `:242-275`); `generator/js/worker/worker-client.js`
  (`generate` `:715-737` keeps `request`, `seedSupplied`, `expected` and `checkpoint` in the run record,
  `onWorkerMessage` `:319-354`, `runInMain` `:466-520`, new `readCheckpoint` and `consider`);
  `generator/tests/suites/worker.test.js`, `generator/tests/suites/pipeline.test.js` (new
  cases; in `worker.test.js` also the one existing assertion of step 6); `generator/design.md` §9.3 (one sentence).
- **Create:** `H/evidence/T19b/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/pipeline.js,generator/js/worker/gen.worker.js,generator/js/worker/worker-client.js,generator/tests/suites/worker.test.js,generator/tests/suites/pipeline.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T19b/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js/ui generator/js/engine/digger.js generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `pipeline.js`: `function requestIdentity(config)`: `canonical(config)` inside `try`, returning null when it
   throws (it never throws itself); `canonical(v)`: `undefined` or `null` give `'null'`; a boolean, a string or a
   finite number gives `JSON.stringify(v)`; another number gives `JSON.stringify(String(v))`; an array or a typed
   array (`ArrayBuffer.isView`) gives `'[' + items + ']'`; another object gives `'{' + sorted keys (those whose
   value is not `undefined`) as `JSON.stringify(k) + ':' + canonical(v)` + '}'`; a function, a symbol, a bigint, or
   an object already on the path being written (a cycle) throws. Export it in `SG.pipeline`.
2. Worker (`gen.worker.js`, `onGenerate`): `const request = SG.pipeline.requestIdentity(msg.config);` (null for a
   configuration without a canonical form; the run itself then fails or succeeds as today) and the
   `runSteps` options gain `onCheckpoint: function (cp) { if (best !== null && SG.pipeline.compareCheckpoints(cp,
   best) >= 0) return; best = { quality: cp.quality, origin: cp.origin }; post({ type: 'checkpoint', session: run.id,
   request: request, generatorVersion: cp.result.generatorVersion, wireVersion: SG.pipeline.WIRE_VERSION, origin:
   cp.origin, quality: cp.quality, result: SG.pipeline.toWire(cp.result) }); }` (`let best = null;` per run). The
   protocol header lists `{ type: 'checkpoint', session, request, generatorVersion, wireVersion, origin, quality,
   result }` ("a strictly better checkpoint of the run; the result as `SG.pipeline.toWire` data").
3. Client (`worker-client.js`): `generate(config, onEvent)` adds to the run record, each in its own `try` so that
   nothing here throws: `request: SG.pipeline.requestIdentity(config)`; `seedSupplied: config !== null && typeof
   config === 'object' && config.seed !== undefined && config.seed !== null`; `expected:
   SG.pipeline.normalizeConfig(Object.assign({}, config, { seed: seedSupplied ? config.seed : 0 }))` (seed 0 only for
   this read: no random draw), or null when it throws (the run then fails through the pipeline's usual
   asynchronous path, as today, and every checkpoint of it is refused); `checkpoint: null`.
   `function readCheckpoint(m, s)` returns `{ problem, checkpoint }`: its whole body is in `try { ... } catch (err)
   { return { problem: 'exception', checkpoint: null }; }`; at the first failing check, in this order, it returns
   `{ problem: <name>, checkpoint: null }`:
   - `s.request === null`, `s.expected === null` or `m.request !== s.request`: `'request'`;
   - `m.generatorVersion !== s.expected.generatorVersion`: `'generatorVersion'`;
   - `m.wireVersion !== SG.pipeline.WIRE_VERSION`, `m.result` not an object, or `m.result.v !==
     SG.pipeline.WIRE_VERSION`: `'wireVersion'`;
   - `m.origin` not an object, `attempt` not a safe integer from 1 to `s.expected.maxAttempts`, `sourceRank` not 0,
     1 or 2, `ordinal` not a safe integer of at least 1, or `sourceRank` 2 with `ordinal` other than 1: `'origin'`;
   - `m.quality` not a finite number of at least 0: `'quality'`;
   - `m.result` without an own boolean `exact`, or without an own `timed` that is `false`: `'flags'`;
   - `Object.prototype.toString.call(m.result.givens)` or that of `m.result.solution` other than `'[object
     Int32Array]'`: `'arrays'`;
   - `const result = SG.pipeline.fromWire(m.result);` (the only decode; a throw ends in the catch);
   - `result.generatorVersion` or `result.config.generatorVersion` other than `m.generatorVersion`: `'innerVersion'`;
   - `result.rating` not an object with `solved === true`, `ratingVersion === SG.difficulty.RATING_VERSION`, a string
     `level` and a finite `score`: `'rating'`;
   - the key sets of `result.config` and `s.expected` differ, a key other than `seed` and `trace` has
     `SG.pipeline.requestIdentity(result.config[k]) !== SG.pipeline.requestIdentity(s.expected[k])`, or `trace`
     differs other than by the documented full-trace downgrade (`s.expected.trace === 'full'` and
     `result.config.trace === 'summary'`): `'config'`;
   - `result.seed !== result.config.seed`, or with `s.seedSupplied` `result.seed !== s.expected.seed` (the normalized
     seed: `-1` is 4,294,967,295), or without it `result.seed` not an integer from 0 to 4,294,967,295: `'seed'`;
   - `result.model.variantId !== s.expected.variantId`: `'model'`;
   - `result.givens.length` or `result.solution.length` other than `result.model.cellCount`: `'lengths'`;
   - `sourceRank` 0 with `ordinal` above `SG.digger.digTriesFor(result.model, s.expected.symmetry)` (12, or 30 when a
     symmetry group has more than two cells; T19a): `'origin'`;
   - not `SG.model.isSolution(result.model, result.solution)`: `'solution'`; a non-zero given that differs from the
     solution: `'givens'`.
   Otherwise it returns `{ problem: null, checkpoint: { quality: m.quality, origin: { attempt, sourceRank, ordinal }
   (an own copy), result } }`. `function consider(s, m)`: `const read = readCheckpoint(m, s);` when `read.problem
   === null` and (`s.checkpoint === null` or `SG.pipeline.compareCheckpoints(read.checkpoint, s.checkpoint) < 0`),
   `s.checkpoint = read.checkpoint`; otherwise nothing happens (no error, no event).
   `onWorkerMessage`: `if (m.type === 'checkpoint') { if (mine) consider(current, m); return; }` before the other
   types (the session gate stays here). `runInMain`: the `runSteps` options gain `onCheckpoint: function (cp) {
   consider(s, { type: 'checkpoint', session: s.id, request: s.request, generatorVersion:
   cp.result.generatorVersion, wireVersion: SG.pipeline.WIRE_VERSION, origin: cp.origin, quality: cp.quality,
   result: SG.pipeline.toWire(cp.result) }); }`, so the main lane uses the same validator and comparator.
4. `generator/design.md` §9.3, after the paragraph of T19a: "The worker posts each improving checkpoint
   (`'checkpoint'`, wire v2, with the run's session and request identity); the client keeps one only after
   checking its request, versions, origin, wire and puzzle, by the same rule in the main-thread lane."
5. Tests of the Tests table, in `worker.test.js`: `describe('SG.workerClient: checkpoints (T19b)', ...)` with the
   suite's `makeClient` and fake workers (`:775-841`: `w.say(message)` delivers a message), and
   `describe('js/worker/gen.worker.js: checkpoints (T19b)', ...)` inside the loopback block (`createLoopback`,
   `:2310-2380`). A valid message is `valid(session, config, quality, origin, wire)` = `{ type: 'checkpoint', session,
   request: P.requestIdentity(config), generatorVersion: P.GENERATOR_VERSION, wireVersion: P.WIRE_VERSION, origin,
   quality, result: structuredClone(wire || classic4Wire()) }` (a fresh copy every time: `classic4Wire()` keeps one
   shared wire, so a case that damages `result` never damages the next one) with `config` = `{ variantId:
   'classic4', difficulty: 'veryEasy', seed: 5, trace: 'off' }` (the wire of `classic4Wire()`, `:824-831`); a damaged
   message is built from `valid(...)` and changed before it is said. Ruling of 2026-11-28: classic9 hard seed 7 gives
   exactly one checkpoint, so the two tests that run real generations (`the worker posts only improvements`, `the
   main-thread lane keeps checkpoints by the same rule`) also run `{ variantId: 'classic9', difficulty: 'master',
   seed: 15, trace: 'off' }` (four improving checkpoints; 1.7 s for both tests): that run must post more than one
   checkpoint, and the main lane must call the comparator at least once over the two runs. The added case `a seed
   that was not supplied is only checked to be a uint32` (step 3's `seed` check without `s.seedSupplied`) stays.
6. Existing assertions this task updates, and no others: `worker.test.js`, `runs a generation in slices and speaks
   the protocol: batches of events, then done` (`:2664`). The protocol now has a new message of a run, `'checkpoint'`,
   posted before `done` (step 2), so the assertion that only `'events'` precede `done` becomes: only `'events'` and
   `'checkpoint'` precede it, and every checkpoint carries the run's session, as every batch already does. Replace
   the line `expect(types.slice(0, -1).every(function (t) { return t === 'events'; })).toBe(true);` with:

   ```js
         expect(types.slice(0, -1).every(function (t) {
           return t === 'events' || t === 'checkpoint';
         })).toBe(true);
         w.ofType('checkpoint').forEach(function (m) { expect(m.session).toBe(7); });
   ```

   The test keeps its name and every other assertion. Any other failing existing assertion is a `QUESTION:`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/worker.test.js` | `the worker posts only improvements` | `createLoopback()`, `{ type: 'generate', session: 2, config: { variantId: 'classic9', difficulty: 'hard', seed: 7, trace: 'off' } }`, all tasks run; the same with classic9 master seed 15 (step 5) | every `'checkpoint'` message is strictly better than the one before by `P.compareCheckpoints`; each has `request` = `P.requestIdentity(config)`, a v2 wire, `generatorVersion` = `P.GENERATOR_VERSION`; the master run posts more than one |
| same | `the client keeps the best valid checkpoint` | a running `generate(config)`; `valid(s, config, 5, (1, 0, 1))`, then `valid(s, config, 3, (1, 0, 2))`, then a worse sentinel `valid(s, config, 9, (1, 0, 3))`, with `P.compareCheckpoints` spied (put back in `finally`) | the spied call for the sentinel has as incumbent the checkpoint of quality 3 |
| same | `arrival order does not matter` | the two valid checkpoints in both orders, then the sentinel | the same incumbent (quality 3) each time |
| same | `a bad checkpoint is ignored and keeps the good one` | after `valid(s, config, 3, (1, 0, 2))`, one at a time: another session; the same session with another `request` (`config` with `seed: 6`); `generatorVersion` 1; a wire whose inner `generatorVersion` is 1; `result.timed` true; `result.exact` deleted; `result.model` deleted; `result.givens` cut to 15 values; `origin.sourceRank` 3; `origin.attempt` 0; `quality` NaN; then the sentinel | each bad message changes nothing and does not settle the request; the sentinel's incumbent is still quality 3 |
| same | `a matching request string does not admit another configuration or damaged data` | after `valid(s, config, 3, (1, 0, 2))`, one at a time, each with the unchanged `request`: `result.config.difficulty` `'easy'`; `result.config.maxAttempts` 3; `result.config` deleted; `result.givens` deleted; `result.givens` replaced by `Array.from(result.givens)`; `origin` `(1, 0, 13)` (above the 12 sample tries of classic4 under `rotational180`); then the sentinel | each is ignored without an exception reaching the client; the sentinel's incumbent is still quality 3 |
| same | `numeric seeds are compared after normalization` | `generate` of `config` with `seed: -1`, then `valid(s, that config, 4, (1, 0, 1), w)` with `w = P.toWire(P.run({ variantId: 'classic4', difficulty: 'veryEasy', seed: -1, trace: 'off' }, null))` (its seed is 4,294,967,295); the same with `seed: 4294967303` (normalized 7); each followed by a worse sentinel | the sentinel's incumbent is the quality-4 checkpoint in both cases |
| same | `an invalid configuration keeps its usual error path` | `bad = { variantId: 'nope', difficulty: 'easy', seed: 1 }`: `generate(bad)` on `makeClient({ forceMode: 'main' })`; `generate(bad)` on a client whose fake worker answered the handshake; `createLoopback()` with `{ type: 'generate', session: 3, config: bad }`, all tasks run | the main lane's promise rejects with `variant.unknown`; the worker client posts one `'generate'` message and nothing throws; the loopback worker replies one `{ type: 'error', session: 3 }` message whose `error.code` is `variant.unknown` |
| same | `the main-thread lane keeps checkpoints by the same rule` | `makeClient({ forceMode: 'main' })`, a classic9/hard seed 7 generation and a classic9/master seed 15 one (step 5), with `P.compareCheckpoints` spied | the lane calls the comparator only with checkpoints that `readCheckpoint` accepted (each argument has `quality`, `origin` and a decoded `result`), at least once over the two runs; each generation resolves as without checkpoints |
| same | `a seed that was not supplied is only checked to be a uint32` (added by the developer, kept by the ruling of step 5) | a `generate` without `seed`; two valid checkpoints, then one whose `result.seed` and `result.config.seed` are 1.5 | the comparator is called once (for the second); the third is refused |
| same | `runs a generation in slices and speaks the protocol: batches of events, then done` (existing; step 6) | unchanged | only `'events'` and `'checkpoint'` messages before `done`; every checkpoint of session 7; every other assertion as before |
| `generator/tests/suites/pipeline.test.js` | `the request identity is canonical and draws nothing` | `{ seed: 5, variantId: 'classic4' }` and `{ variantId: 'classic4', seed: 5 }`; `{ variantId: 'classic4' }` | the first two equal; the third differs; `SG.rng.create` is not called (spy) |
| same | `the request identity never throws` | `x = { variantId: 'classic4' }; x.self = x;`; `{ variantId: 'classic4', f: function () {} }` | `null` for both, no exception |

## Documentation

Step 4; the protocol header of `gen.worker.js`. No guide change (nothing visible changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G worker,pipeline,cache,result-view,ui-contract` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T19b` (against `baseline/e0-v2`) | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T19b` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a generation with checkpoints differs from one without, if a bad message changes the kept
  checkpoint or the outcome, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19b-B01 | Nothing visible changes; a foreign or damaged message can never become the request's puzzle | the tests, `E0`, `H520`, quick sets | `H/evidence/T19b/qt.txt`, `e0.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19b-T01 | Request, complete effective configuration, normalized seed, versions, origin bounds, flags, array classes, wire and puzzle validated before use by a validator that never throws and decodes once; the same validator and comparator in both lanes; an invalid configuration keeps its usual asynchronous error | the tests | `qt.txt` |
| T19b-T02 | The worker posts only strict improvements, as owned wire data | the loopback test | `qt.txt` |
| T19b-T03 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T19b/runs.txt` |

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
| Start, end, duration | 2026-11-28 14:33 +07:00 → 15:27 +07:00, 54 min (developer reported 14:33:30–15:15) |
| Waiting for rulings | about 10 min (Q1, Q2 sent to SA-Opus 14:43, ruling relayed about 14:53; developer reports 14:42–14:48) |
| Agent id, model | `f5993f24-8527-4eba-be7e-16a8564cd62b`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 66 calls; 8,531,751 input, 54,840 output, 8,176,078 cache-read |
| AI credits | 225.51 |
| Questions and rulings | Q1 (worker.test.js:2664 asserted only events before done): (a) plus a session check — everything before done is events or checkpoint, every checkpoint carries session 7; ruled a protocol consequence of plan 4.7, not a weakened test; exact text in new step 6. Q2 (classic9 hard seed 7 gives one checkpoint): default accepted — also classic9 master seed 15 (more than one checkpoint; the main lane calls the comparator at least once); the extra uint32-seed case stays. Pack amendment 65e25cd5 |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 46 paths`; `VERIFY-T19b-E0-T19b-cmp` `E0 EQUAL 55 keys`; `VERIFY-T19b-H520-T19b-merge` all 520 unchanged; `VERIFY-G-T19b` 8 shards 0 failed (2444, 59, 159, 108, 1845, 75, 169, 70), 490.5 s; `VERIFY-P-T19b` 3014 passed, 110.1 s; FMT ok; no debug logging or scratch file left |
| Commit | the commit "improve-generating-v5 T19b: Validated checkpoints: worker and client" |
| Issues and named items | None new. T20a reads s.checkpoint (nothing reads it yet); guide counts stay for T23 (N-12). Gaps: no browser run (vm loopback and fake workers only); master seed 15 tests rely on that seed giving more than one checkpoint. Allowance: E0-T19b 492.5 s of 1,470; H520-T19b 296.0 of 870 |
