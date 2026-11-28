# T19a: Validated checkpoints: the producer

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Checkpoints", §6.2 T-2, T-4, T-5 (Q-IG5-3 (a); TD-10) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T18b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 45 min (E0 with listeners against the version-2 baseline and H520 inside the campaign manifest) |

## Goal

While a puzzle is being generated, every fully checked candidate (complete rating, unique, its own model) is handed
to an optional listener as a checkpoint, with one declared rule that says which checkpoint is best. Nothing is
shown and nothing changes in any puzzle; T19b carries the checkpoints through the worker and the client, and T20a
returns the best one at the time limit.

## Authority and fixed points

- Plan §4.7 "Checkpoints": a private callback in the digger and the pipeline, only for candidates with a complete
  canonical rating, matching model, givens and solution and a passed uniqueness check: ordinary completed samples,
  keeper improvements (refinement, local search, structure) and terminal local-search results; one comparator:
  lower quality first, ties by `(attempt, sourceRank, ordinal)` with ranks sample 0, keeper 1, terminal search 2;
  sample ordinals are sample indices, keeper ordinals the offer order within the attempt (every offer counts, kept
  or refused), terminal-search ordinals the entered search (1); nothing from arrival time, elapsed time or a new
  draw. TD-10.
- Pack-author rulings (review 1, finding 17): the callback option is `onCheckpoint` (digger options and
  `SG.pipeline.runSteps` options); the comparator is `SG.pipeline.compareCheckpoints(a, b)`; a checkpoint result
  uses the candidate's own `model` (`puzzle.model`, never the model built before the structure); everything mutable
  is copied (givens, solution, rating, dig log, configuration, warnings); timings and work are not made up (absent);
  the warnings follow the digger's final rule for that candidate.
- Must not change: any puzzle, event, random draw or budget check (a run with a listener equals a run without).

## Scope

- **Change:** `generator/js/engine/digger.js` (`generateAttempts`: the keeper wrapper after `createKeeper`
  `:2049`, the per-attempt offer counter, the sample loop `:2119-2141`, the local search `:2142-2155`; the default
  dig tries `:2033-2037`, new `digTriesFor` and the export object; the option
  check); `generator/js/engine/pipeline.js` (`runSteps` `:156-171` and `executeSteps` pass `onCheckpoint`; the
  checkpoint result; new `compareCheckpoints`, exported); `H/record.cjs` (option `--checkpoints`, reserved since
  T02a), `H/lib/instrument.cjs` (`diagnostics.checkpoints`); `H/selftest.cjs` (part `j`);
  `generator/tests/suites/pipeline.test.js`, `generator/tests/suites/digger.test.js` (new cases);
  `generator/design.md` §9.3 (one paragraph).
- **Create:** `H/evidence/T19a/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/digger.js,generator/js/engine/pipeline.js,generator/tests/artifacts/improve-generating-v5/record.cjs,generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/suites/pipeline.test.js,generator/tests/suites/digger.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/evidence/T19a/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js/ui generator/js/worker generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib/compare.cjs`
  → empty.

## Steps

1. Digger, `generateAttempts`: `const onCheckpoint = options.onCheckpoint;` undefined or a function, else
   `fail('digger.invalidOption', { option: 'onCheckpoint', value: String(onCheckpoint) })`. Right after `const keeper
   = createKeeper(spec, level, budget);` (`:2049`), before the attempt loop: `let offers = 0;` and `let
   checkpointAttempt = 0;`; at the start of each iteration of `for (let attempt = 1; ...)`, before `const caps =
   newCaps(options);`: `checkpointAttempt = attempt; offers = 0;` (the loop's `attempt` is not visible outside the
   loop, so the helpers below read `checkpointAttempt`). Right after these declarations: `const keeperOffer =
   keeper.offer; keeper.offer = function (candidate) { offers++; const ordinal = offers; const kept =
   keeperOffer(candidate); if (kept) checkpoint(1, ordinal, keptPuzzle(keeper.best, level)); return kept; };` (the
   views of `keeperView` and the structure search call `keeper.offer` with the keeper as receiver, so every offer
   passes here). `function checkpoint(sourceRank, ordinal, puzzle)`: nothing when `onCheckpoint` is undefined or
   `puzzle.rating.solved !== true`; else `warnings` = `['difficulty.approximate']` when `!puzzle.exact`, plus
   `'difficulty.shallow'` when also `isComplete(puzzle.rating, level)`, plus `'digger.unsoundTechnique'` when
   `unsound || keeper.unsound` (the final rule, `:2203-2209`, with what is known when the checkpoint is made); and
   `onCheckpoint({ quality: qualityOf(puzzle.rating, spec, level, puzzle.model), attempt: checkpointAttempt,
   sourceRank: sourceRank, ordinal: ordinal, puzzle: { model: puzzle.model, givens: Int32Array.from(puzzle.givens),
   solution: Int32Array.from(puzzle.solution), rating: JSON.parse(JSON.stringify(puzzle.rating)), exact:
   puzzle.exact === true, log: puzzle.log ? JSON.parse(JSON.stringify(puzzle.log)) : undefined, target:
   nullableTarget(puzzle.target), warnings: warnings } })`. Calls: in the sample loop, `checkpoint(0, t, puzzle)`
   right after `unsound = unsound || puzzle.unsound;` (so the sample's own unsound flag counts); in the keeper
   wrapper; after the local search, `checkpoint(2, 1, searched)` right after `searched = puzzle;`. An exception of
   the callback propagates. The model is shared under the immutable-model contract; nothing else is shared.
   `function digTriesFor(model, symmetry)`: `SG.symmetry.groups(model, symmetry).some(function (g) { return g.length
   > 2; }) ? DEFAULT_DIG_TRIES_COARSE : DEFAULT_DIG_TRIES` (`:636-638`); `generateAttempts` uses it for its default
   (`:2033-2037` become `if (digTries === undefined) digTries = digTriesFor(model, symmetry);`, the same value), and
   `SG.digger` exports `digTriesFor` (T19b bounds a sample ordinal with it).
2. Pipeline: the extended signature is `executeSteps(config, em, owned, budget, stage, startedAt, clock, coop,
   onCheckpoint)`. `runSteps(config, emit, budget, options)`, inside its `try` (so that an invalid value takes the
   usual path, the `error` event and then the throw): `const onCheckpoint = options.onCheckpoint; if (onCheckpoint
   !== undefined && typeof onCheckpoint !== 'function') throw fail('pipeline.invalidOption', { option:
   'onCheckpoint', value: String(onCheckpoint) });`, then passes `onCheckpoint` as the final argument of
   `executeSteps`. `executeSteps` passes the digger `onCheckpoint: wrapper` when `onCheckpoint` is a function (no
   key otherwise), where `wrapper(cp)` calls `onCheckpoint({ quality: cp.quality, origin: { attempt: cp.attempt,
   sourceRank: cp.sourceRank, ordinal: cp.ordinal }, result: { model: cp.puzzle.model, givens: cp.puzzle.givens,
   solution: cp.puzzle.solution, rating: cp.puzzle.rating, exact: cp.puzzle.exact, generatorVersion:
   cfg.generatorVersion, timed: false, seed: cfg.seed, config: JSON.parse(JSON.stringify(cfg)), timings: undefined,
   attempts: cp.attempt, warnings: warnings.concat(cp.puzzle.warnings), digLog: cp.puzzle.log, work: undefined,
   target: cp.puzzle.target } })` (`warnings` = the pipeline's own list at that moment, such as `trace.downgraded`;
   the normalized configuration is JSON-plain, `pipeline.js:95-110`, so the JSON copy owns every nested option).
3. `compareCheckpoints(a, b)` (objects with `quality` and `origin`): `a.quality - b.quality` when they differ, then
   `a.origin.attempt - b.origin.attempt`, then `sourceRank`, then `ordinal`; negative means a is better, 0 equal.
   Export it in `SG.pipeline`.
4. `H/record.cjs --checkpoints` (no longer reserved): each request runs as `SG.budget.drive(SG.pipeline.runSteps(
   config, null, b, { cooperative: false, onCheckpoint: collect }))` (what `SG.pipeline.run` does, `:138-140`, plus
   the listener) and its normal record is written as without the option; `collect` counts the checkpoints and keeps
   the best by `compareCheckpoints`; `diagnostics.checkpoints = { count, best: { quality, origin } | null }` (never
   compared), and the file's `recorder.checkpoints` is true. `record.cjs --window-from` (T02b step 5) no longer
   refuses an arm whose `recorder.checkpoints` is true: it runs that request with the same `collect` listener.
   `H/selftest.cjs --part=j` (file-only): a record with `diagnostics.checkpoints` validates; one with the
   field outside `diagnostics` is rejected; it prints `selftest j ok`.
5. `generator/design.md` §9.3: "Validated checkpoints (improve-generating-v5): while a run goes on, every candidate
   with a complete rating, its own model and a passed uniqueness check is offered to an optional listener
   (`onCheckpoint` of `SG.pipeline.runSteps`) as owned data; the best is chosen by
   `SG.pipeline.compareCheckpoints` (quality, then attempt, source rank and ordinal)."
6. Tests of the Tests table: `pipeline.test.js`, `describe('pipeline: validated checkpoints (T19a)', ...)`;
   `digger.test.js`, `describe('digger: checkpoints (T19a)', ...)`. `drive(c, opts)` =
   `SG.budget.drive(SG.pipeline.runSteps(c, opts.emit || null, opts.budget || null, Object.assign({ cooperative:
   false }, opts.options)))`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/pipeline.test.js` | `a listener changes nothing` | classic9/hard seed 7, `trace: 'off'`, with and without `onCheckpoint`, each with its own `SG.budget.create({})` and an emitter `SG.events.createEmitter('full', sink)` | equal givens, solution, rating, digLog, work, warnings and attempts; equal event key sequences; equal `budget.nodes` |
| same | `every checkpoint is complete and valid` | the same run's checkpoints | each: `rating.solved` true, `SG.model.isSolution(result.model, result.solution)`, every non-zero given equals the solution, origin integers, `sourceRank` in {0, 1, 2}, `timed` false, `timings` and `work` undefined; the rank-0 ordinals are 1, 2, ... |
| same | `a structure keeper's checkpoint carries its own model` | killer/easy seed 3 and greaterThan/hard seed 13 (`trace: 'off'`) | every Killer checkpoint's `result.model.cages.length > 0`, every Greater-Than one's `result.model.inequalities.length > 0`; `SG.pipeline.fromWire(SG.pipeline.toWire(result))` succeeds for each |
| same | `a delivered checkpoint is owned` | a run whose listener mutates the first checkpoint (`result.givens[0] = 0`, `result.rating.score = -1`, `result.digLog.push({})`, `result.warnings.push('x')`) and the same run without mutation | the later checkpoints and the final results of both runs are equal |
| same | `a nested variant option of a checkpoint is owned` | classic9/hard seed 7, `trace: 'off'`, `variantOptions: { nested: { value: 1 } }` (the classic boards ignore their options); the listener records `cp.result.config.variantOptions.nested.value`, then sets it to 2 | every recorded value is 1 (at least one checkpoint); the final result's `config.variantOptions.nested.value` is 1 |
| same | `an invalid listener takes the usual error path` | `sink = []`, `em = SG.events.createEmitter('off', function (e) { sink.push(e); })`, `drive({ variantId: 'classic4', difficulty: 'veryEasy', seed: 3, trace: 'off' }, { emit: em, options: { onCheckpoint: 1 } })` | throws `pipeline.invalidOption`; `sink` holds exactly one event whose `type` is `'error'` |
| same | `the comparator` | `{ quality: 2, origin: (1, 0, 5) }` against `{ quality: 1, origin: (2, 2, 1) }`; equal quality `(1, 1, 3)` against `(1, 0, 4)`; equal tuples | the second is better; the sample `(1, 0, 4)` is better than the keeper `(1, 1, 3)`; 0 |
| `generator/tests/suites/digger.test.js` | `a refused offer still counts in the keeper ordinal` | `SG.digger.generate(SG.classicModel.build(4), 'veryEasy', SG.rng.create(1), { maxAttempts: 1, postGenerate: hook, onCheckpoint: collect })`; `hook(h)` offers to `h.keeper` first `{ model: h.model, givens: new Int32Array(16), solution: h.solution, rating: r, logOf: function () { return []; } }` (refused: not unique), then the same with `givens: Int32Array.from(h.solution)` (kept), `r = SG.difficulty.rate(h.model, Int32Array.from(h.solution))` | no rank-1 checkpoint with ordinal 1; one rank-1 checkpoint with ordinal 2 |
| same | `a listener that is not a function is refused` | `onCheckpoint: 1` | throws `digger.invalidOption` |
| same | `digTriesFor is the default rule` | `SG.digger.digTriesFor(SG.classicModel.build(9), 'rotational180')` and the same with `'rotational90'` | 12 and 30 |

## Documentation

Step 5. No guide change (nothing visible changes; T20a and T20b document the time-limited result).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=j` (`SELFTEST-T19a`, file-only) | `Q:\git\sudoku` | `selftest j ok` | 2 min |
| `QT-G pipeline,digger,worker,cache,result-view` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T19a` (family `E0-T19a`: `record.cjs --mode=e0 --source=tree --checkpoints`, compared against `baseline/e0-v2`) | `Q:\git\sudoku` | `E0 EQUAL` | 6 x 540 s |
| `H520 T19a` | generator | merge-check exit 0 | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a run with a listener differs from one without, or if `E0` (with `WINDOW T19a` when it names a
  differing chunk) or `H520` differs.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19a-B01 | Nothing visible changes; every puzzle as before, listener on or off | `E0` with listeners, `H520`, quick sets | `H/evidence/T19a/e0.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T19a-T01 | Only complete, unique candidates with their own model are checkpoints, with the declared tuple and every offer counted | the tests | `H/evidence/T19a/qt.txt` |
| T19a-T02 | Checkpoints are owned; the comparator is the declared order | the tests | `qt.txt` |
| T19a-T03 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T19a/runs.txt` |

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
| Start, end, duration | 2026-11-28 13:48 +07:00 → 14:32 +07:00, 44 min (developer reported 13:48:05–14:20:04) |
| Waiting for rulings | none |
| Agent id, model | `a37f0a87-a046-4b30-8ff1-fc3aaa92f1ac`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 72 calls; 8,887,952 input, 42,763 output, 8,711,390 cache-read |
| AI credits | 174.01 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 49 paths`; `VERIFY-T19a-SELFTEST-T19a` `selftest j ok`; `VERIFY-T19a-E0-T19a-cmp` `E0 EQUAL 55 keys`; `VERIFY-T19a-H520-T19a-merge` all 520 unchanged; `VERIFY-G-T19a` 8 shards 0 failed (2444, 59, 159, 108, 1836, 75, 167, 70), 486 s; `VERIFY-P-T19a` 3014 passed, 109.9 s; FMT ok |
| Commit | the commit "improve-generating-v5 T19a: Validated checkpoints: the producer" |
| Issues and named items | None new. 1,559 checkpoints over 55 E0 requests with listeners, E0 EQUAL. Developer notes: diagnostics.checkpoints is never compared (compare.cjs untouched); H520 runs without listeners, so the listener evidence is E0; the rank-0 ordinal check held on classic9/hard seed 7 only. Allowance: E0-T19a 494.4 s of 1,470; H520-T19a 291.7 of 870 |
