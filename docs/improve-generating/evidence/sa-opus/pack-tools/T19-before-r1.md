# T19: Validated checkpoints

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Checkpoints", §6.2 T-2, T-4, T-5 (Q-IG5-3 (a); TD-10) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T18b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 35 min (E0 against the version-2 baseline and H520 inside the campaign manifest) |

## Goal

While a puzzle is being generated, every fully checked candidate (complete rating, unique, matching model) is offered
as a checkpoint, and the worker and the page's main-thread lane keep the best one by one declared rule. Nothing is
shown yet: T20a returns that checkpoint when the time limit is reached instead of failing.

## Authority and fixed points

- Plan §4.7 "Checkpoints": a private callback in the digger and the pipeline, only for candidates with a complete
  canonical rating, matching model, givens and solution and a passed uniqueness check: ordinary completed samples,
  keeper improvements (refinement, local search, structure) and terminal local-search results; one comparator in
  worker and coordinator: lower quality first, ties by `(attempt, sourceRank, ordinal)` with ranks sample 0, keeper 1,
  terminal search 2; sample ordinals are sample indices, keeper ordinals the offer order within the attempt,
  terminal-search ordinals the entered search (1); nothing from arrival time, elapsed time or a new draw; the worker
  publishes an improvement of the whole tuple as owned copies (session, versions, origin, quality, wire v2); the
  coordinator validates before considering a message and applies the same comparator; the main-thread lane keeps the
  same checkpoints in memory; no visible behaviour change.
- Pack-author rulings: the callback option is `onCheckpoint` (digger and `SG.pipeline.runSteps` options); the
  comparator is `SG.pipeline.compareCheckpoints(a, b)`; the message type is `'checkpoint'`; the request identity is
  the run's `session`.
- Must not change: any puzzle, event, random draw or budget check (a run with a listener equals a run without).

## Scope

- **Change:** `generator/js/engine/digger.js` (`generateAttempts`: after each sample `:2132`, the keeper's `offer`
  `:1254-1277` through `keeperView`/the shared keeper, after the local search `:2152-2160`); `generator/js/engine/
  pipeline.js` (`runSteps`/`executeSteps` pass `onCheckpoint` to the digger and build the checkpoint result; new
  `compareCheckpoints`, exported); `generator/js/worker/gen.worker.js` (protocol header, `onGenerate` `:242-275`);
  `generator/js/worker/worker-client.js` (`onWorkerMessage` `:319-354`, the main-thread lane, the run record);
  `generator/tests/suites/pipeline.test.js`, `worker.test.js`, `digger.test.js` (new cases); `generator/design.md`
  §9.3 (one paragraph).
- **Create:** `H/evidence/T19/`.
- **Do not change:** `core/`, the UI (`generator/js/ui/**`), the texts, the fixtures. Guard:
  `GUARD-HEAD core generator/js/ui generator/tests/fixtures player`
  → empty.

## Steps

1. Digger: `options.onCheckpoint` (a function or absent). A per-attempt counter `offers` (reset at each attempt)
   counts every `keeper.offer` call of the attempt. Fire `onCheckpoint({ quality, attempt, sourceRank, ordinal,
   puzzle })` (puzzle = the LevelPuzzle) only when `puzzle.rating.solved === true`, and:
   - after each dig sample `t` (sourceRank 0, ordinal `t`), with `quality = qualityOf(puzzle.rating, spec, level,
     puzzle.model)`;
   - when `offer` keeps a candidate (it returned true; its uniqueness was counted), with `keptPuzzle(keeper.best,
     level)`, sourceRank 1, ordinal = `offers` at that call, `quality = keeper.distance`;
   - after the local search (sourceRank 2, ordinal 1, quality of `searched`).
   The callback receives owned copies (`Int32Array.from` of givens and solution); an exception in it propagates.
2. Pipeline: `runSteps(config, emit, budget, options)` takes `options.onCheckpoint`; `executeSteps` passes the digger
   a wrapper that builds the checkpoint result `{ model, givens, solution, rating, exact: puzzle.exact === true,
   generatorVersion: cfg.generatorVersion, timed: false, seed: cfg.seed, config: cfg, timings: undefined, attempts:
   attempt, warnings, digLog: puzzle.log, work: undefined, target: nullableTarget(puzzle.target) }`, `warnings` as the
   digger's final rule (`difficulty.approximate` when not exact, then `difficulty.shallow` when the rating is in band
   but the tier is not required, `SG.digger` exporting the digger's `isComplete` as `ratingInBand` for this), and
   calls `options.onCheckpoint({ quality, origin: { attempt, sourceRank, ordinal }, result })`.
3. `compareCheckpoints(a, b)` (objects with `quality` and `origin`): `a.quality - b.quality`, then `attempt`,
   `sourceRank`, `ordinal` ascending; a negative value means a is better. Export it in `SG.pipeline`.
4. Worker (`gen.worker.js`): `onGenerate` passes `onCheckpoint` that keeps the run's best by `compareCheckpoints` and,
   for a strictly better one, posts `{ type: 'checkpoint', session, generatorVersion: <cfg's>, wireVersion:
   SG.pipeline.WIRE_VERSION, origin, quality, result: SG.pipeline.toWire(result) }` (the protocol header documents
   it).
5. Client (`worker-client.js`): a `'checkpoint'` message is considered only when its `session` is the current run's,
   `generatorVersion` equals `SG.pipeline.GENERATOR_VERSION`, `wireVersion` and `result.v` equal
   `SG.pipeline.WIRE_VERSION`, `origin.attempt` and `origin.ordinal` are integers of at least 1, `origin.sourceRank`
   is 0, 1 or 2 and `quality` is a finite number of at least 0; it replaces the run's `checkpoint` when it is better by
   `compareCheckpoints` (whatever the arrival order). The main-thread lane passes `onCheckpoint` to its `runSteps` and
   keeps the same record (without a wire). Nothing reads `checkpoint` yet.
6. `generator/design.md` §9.3: "Validated checkpoints (improve-generating-v5): while a run goes on, every candidate
   with a complete rating, a matching model and a passed uniqueness check is a checkpoint; the worker posts each
   improvement (`'checkpoint'`, wire v2) and the client keeps the best by `SG.pipeline.compareCheckpoints` (quality,
   then attempt, source rank and ordinal)."
7. Tests of the Tests table.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/pipeline.test.js` | `a listener changes nothing` | `P.run` of classic9/hard seed 7 (`trace: 'off'`) with and without `onCheckpoint` (through `runSteps` driven by `SG.budget.drive`) | equal givens, solution, rating, digLog, work |
| same | `every checkpoint is complete and valid` | the same run's checkpoints | each: `rating.solved` true, `SG.model.isSolution`, givens a subset of the solution, origin integers, rank in {0, 1, 2}; samples ordinals are 1, 2, ... |
| same | `the comparator` | `{ quality: 2, origin: (1, 0, 5) }` vs `{ quality: 1, origin: (2, 2, 1) }`; equal quality `(1, 1, 3)` vs `(1, 0, 4)`; equal tuples | the second better; the sample `(1, 0, 4)` better than the keeper `(1, 1, 3)`; 0 for equal |
| `generator/tests/suites/worker.test.js` | `the worker posts only improvements` | a generation in the suite's fake worker scope | the `'checkpoint'` messages are strictly better each by the comparator, each with a v2 wire |
| same | `the client ignores stale, malformed and foreign checkpoints` | messages with another session, `generatorVersion` 1, `wireVersion` 1, `origin.sourceRank` 3, `quality` NaN | none is kept |
| same | `arrival order does not matter` | the same two valid checkpoints delivered in both orders | the same one is kept |
| `generator/tests/suites/digger.test.js` | `a keeper candidate is a checkpoint only when kept` | a run with the keeper's `offer` returning false for its first candidate | no checkpoint of rank 1 for that offer; the ordinal of the next kept one counts both offers |

## Documentation

Step 6; the protocol header of `gen.worker.js`. No guide change (nothing visible changes; T20b documents the
time-limited result).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G pipeline,worker,digger,cache,result-view` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T19` (against `baseline/e0-v2`) | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T19` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a run with a listener differs from one without, or if `E0` or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19-B01 | Nothing visible changes; every puzzle as before | `E0`, `H520`, quick sets | `H/evidence/T19/e0.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19-T01 | Only complete, unique, matching candidates are checkpoints, with the declared tuple | the tests | `H/evidence/T19/qt.txt` |
| T19-T02 | One comparator in worker, client and main lane; validation before use; order-independent | the tests | `qt.txt` |
| T19-T03 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T19/runs.txt` |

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
| Start, end, duration | |
| Waiting for rulings | |
| Agent id, model | |
| Calls; input, output and cache-read tokens | |
| AI credits | |
| Questions and rulings | |
| Fix rounds | |
| Gates re-run by the orchestrator | |
| Commit | |
| Issues and named items | |
