# T16: B1 on the version-2 path

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1 (E1), §4.6 "B1", §6.2 T-9 (Q-IG5-2 (a); TD-5) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T15 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 70 min (E1 and H520 inside the campaign manifest) |

## Goal

Under generator version 2, the bounded oracles of the dig stop a solve as soon as its score can no longer stay
below the band's upper edge, instead of finishing a solve that is bound to be refused. Every accepted or refused
removal stays the same; only the reason of some refusals becomes "too hard" instead of "techniques", and the upper
levels spend less time. Version 1, still current, does not change.

## Authority and fixed points

- Plan §4.6 "B1": in Stage A's `techniqueOracle` (finite `maxScore`) and Stage B's `boundedObjective`, P = the
  largest weight applied, W = the sum of the weights applied; before technique t (weight `w_t`) stop when
  `round(V + P' + workFactor * P' * log2(1 + (W + w_t) / P')) >= max`, `P' = max(P, w_t)`, V the empty-cell term of
  the initial givens, `workFactor` from `SG.difficulty.SCORING`, max the exclusive upper edge; the refusal is the
  existing `tooHard`; not applied when max is infinite, nor to Greater-Than's `solveWithin`, canonical ratings, local
  search or refinement; the two invariants asserted by tests; the stop weight computed once per applied step. §4.1
  E1 (the only allowed difference: a dig-log `reject` reason `'techniques'` becoming `'tooHard'`), §6.2 T-9.
- Pack-author rulings: the version reaches the digger as `options.generatorVersion` from the pipeline; B1 runs when
  it is 2; the soundness counter of T-9 is a test-side wrapper (step 8); `SG.digger.b1Guard` is exported for the
  unit tests.
- Must not change: the version-1 path (every existing test and the 520 hashes), the texts, Greater-Than's
  `solveWithin`, `SG.difficulty`.

## Scope

- **Change:** `generator/js/engine/pipeline.js` (the options of `SG.digger.generateSteps`, `:230-241`);
  `generator/js/engine/digger.js` (`techniqueOracle` `:294-317`; `digSteps` `:452-476`; `removalObjective`
  `:689-747`; `digGuidedSteps` `:781-786`; `digStageSteps`'s two calls `:921-955`; new `b1Guard`; the export object);
  `generator/tests/suites/digger.test.js`, `generator/tests/suites/technique-weights.test.js` (new cases);
  `H/lib/instrument.cjs` (the `soundness` option and the `diagnostics.soundness` schema), `H/record.cjs` (option
  `--soundness`, reserved since T02a), new `H/tools/soundness.cjs`, `H/selftest.cjs` (part `i`);
  `generator/design.md` §6.8 (one paragraph), `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (step 9).
- **Create:** `H/evidence/T16/`.
- **Allowlist** (`SCOPE`): `generator/js/engine/pipeline.js,generator/js/engine/digger.js,generator/tests/suites/digger.test.js,generator/tests/suites/technique-weights.test.js,generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs,generator/tests/artifacts/improve-generating-v5/record.cjs,generator/tests/artifacts/improve-generating-v5/tools/soundness.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/design.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T16/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js/variants generator/js/engine/difficulty.js generator/js/engine/full-grid.js generator/js/ui generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/lib/compare.cjs generator/tests/artifacts/improve-generating-v5/compare.cjs generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline`
  → empty. The comparator needs no change: the soundness data is diagnostics, which `compare.cjs` never compares
  (T02b step 1).

## Steps

1. `pipeline.js`: the options object of `SG.digger.generateSteps(...)` gains `generatorVersion:
   cfg.generatorVersion`.
2. `b1Guard(givens, max, allowed)` in `digger.js`: `E` = the number of zeros of `givens`; `V =
   SG.difficulty.SCORING.emptyCellMax * E / (E + SG.difficulty.SCORING.emptyCellHalf)`; `ws` = the distinct values of
   `SG.difficulty.weightOf(id)` over `allowed`, ascending; `P = 0`, `W = 0`;
   `predicted(w)`: `const p = Math.max(P, w); return Math.round(V + p + SG.difficulty.SCORING.workFactor * p *
   Math.log2(1 + (W + w) / p));`; `update()`: `stopWeight` = the first `w` of `ws` with `predicted(w) >= max`, else
   `Infinity`; call `update()` once at creation. Returns `{ onStep: function (id) { const w =
   SG.difficulty.weightOf(id); P = Math.max(P, w); W += w; update(); }, stopBefore: function (id) { return
   SG.difficulty.weightOf(id) >= stopWeight; } }` and sets `stopBefore.max = max` (read by the test-side soundness
   wrapper only).
3. `techniqueOracle(allowed, maxScore, b1)`: when `b1 === true` and `bounded`, before each solve
   `const guard = b1Guard(givens, maxScore, allowed); options.onStep = guard.onStep; options.stopBefore =
   guard.stopBefore;`; after the solve, `if (report.status === 'aborted') { oracle.reason = 'tooHard'; return false;
   }` before the existing `!report.solved` test. Without `b1`, `options` keeps no hook (`onStep` and `stopBefore`
   stay undefined).
4. `digSteps`: `const b1 = options.b1 === true;` and `techniqueOracle(allowed, maxScore, b1)`. `digStageSteps`: the
   `digSteps` options gain `b1: options.generatorVersion === 2`; the `digGuidedSteps` context gains `b1:
   options.generatorVersion === 2`. `digGuidedSteps`: `removalObjective(model, spec, proposal, ctx.b1 === true)`.
   `digLevelSteps` builds the options it hands to `digStageSteps` from a fixed list: that list gains
   `generatorVersion: options.generatorVersion` (ruling on T16: without it version 2 never reaches the dig; the
   Killer path forwards the same options, so it gets B1 under version 2 too, as plan §4.6 intends).
5. `removalObjective(model, spec, proposal, b1)`: in `boundedObjective`, when `b1 === true` and `spec.max !==
   Infinity`, the same hooks on `options` before the solve (`allowed` = `spec.allowedTechniques`, `max` =
   `spec.max`); after it, `if (report.status === 'aborted') return REFUSED_TOO_HARD;` before `!report.solved`. The
   proposal objective (`nightmareObjective`) gets no hook.
6. `SG.digger` exports `b1Guard`.
7. Tests of the Tests table.
8. Soundness counter (test-side). `H/lib/instrument.cjs` gains the option `soundness`: around the instrumented
   `SG.logicalSolver.solve`, when `options.stopBefore` has a numeric `max` and the production report's status is
   `'aborted'`, it runs one verification solve: the instrument's recorder is paused (no transcript, observer or
   check record; resumed in `finally`), and the original, unwrapped `SG.logicalSolver.solve` is called with the same
   `model`, `Int32Array.from(givens)` and a copy of the options without `onStep`, `stopBefore`, `onPatternWork` and
   `budget`, with its own `SG.budget.create({ ms: 30000 })` (never the request's budget, so the production check
   count and dig log do not change). Per request it counts in `diagnostics.soundness = { stops, inBand,
   unfinished, verifyMs }`: `stops` the B1 stops, `inBand` the verification solves that solved with
   `SG.difficulty.classify(report, model).score < max`, `unfinished` those that threw (a budget error included),
   `verifyMs` their total time. `record.cjs --soundness` (no longer reserved) enables it and writes the file's
   `recorder.soundness` as true; `validateRecordFile` accepts the object only under `diagnostics`.
   `H/tools/soundness.cjs --in=<dir> --population=<corpus.json>`
   (file-only) prints `B1 SOUNDNESS PASS keys=<k> stops=<n> inBand=0 unfinished=0` and exits 0 only when every key
   of the population has an `ok` record with `diagnostics.soundness`, `n >= 1`, `inBand` is 0 and `unfinished` is 0;
   otherwise `B1 SOUNDNESS FAIL keys=<k> of <c> stops=<n> inBand=<m> unfinished=<u>`, exit 1. Incomplete evidence
   (a missing key, an error row, an unfinished solve, a shard stopped by the lock) is never a pass.
   `H/selftest.cjs --part=i` (file-only, built-in records): a pass; zero stops (fail); one unfinished (fail); a
   missing key (fail); an `inBand` of 1 (fail); it prints `selftest i ok`.
9. Documents: `generator/design.md` §6.8, after the description of the bounded oracles: "Under generator version 2
   (B1) the bounded oracles stop a solve before technique t when even the cheapest completion through t would reach
   the band's upper edge: `round(V + P' + 0.25 P' log2(1 + (W + w_t) / P')) >= max` with `P' = max(P, w_t)`; the
   refusal is `tooHard`. It is sound because the ladder is in non-decreasing weight order and a step never lowers
   the score." `DEVELOPERGUIDE.md`, "The generation pipeline and its event stream", after the sentence on
   `generatorVersion`: "Version 2 (current from improve-generating-v5 T18a) refuses a bounded removal as too hard as
   soon as its score is bound to reach the band's upper edge (B1)." `DEVELOPERGUIDE.vn.md`, the same place:
   "Phiên bản 2 (là bản hiện tại từ improve-generating-v5 T18a) từ chối một lần bỏ ô có giới hạn là quá khó ngay khi
   điểm của nó chắc chắn chạm cận trên của dải (B1)."

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/technique-weights.test.js` | `the ladder is in non-decreasing weight order` | `SG.techniques.list()` | `weightOf` never decreases along the list |
| same | `a step never lowers the score` | counts `{}`, `{ nakedSingle: 3 }`, `{ xWing: 1, nakedPair: 2 }`, empties 40; each registered id added once | `SG.difficulty.breakdown(counts + id, 40).score >= breakdown(counts, 40).score` |
| `generator/tests/suites/digger.test.js` | `b1Guard stops exactly at the rounding edge` | `givens` with 40 zeros (V = 40), `allowed` `['nakedSingle', 'xWing']`, `max` = `Math.round(40 + 1.25 * 320)` (= 440) | `stopBefore('xWing')` true, `stopBefore('nakedSingle')` false; with `max` 441 both false |
| same | `the order of the allowed ids does not matter` | the same with `allowed` `['xWing', 'nakedSingle']` | the same four decisions |
| same | `after a lower step, the next weights stop at their rounded edge` | `givens` with 40 zeros, `allowed` `['nakedSingle', 'nakedPair', 'xWing']` (weights 1, 120, 320), `onStep('nakedSingle')` once; the test computes `predicted(120)` and `predicted(320)` with the formula of step 2 and asserts they are 190 and 440 | `max` 190: `nakedSingle` false, `nakedPair` true, `xWing` true; `max` 191: `nakedPair` false, `xWing` true; `max` 441: all three false |
| same | `the stop weight follows the applied steps` | the same as the first case, `max` 1000; `onStep('xWing')` called k times | `stopBefore('xWing')` false until `predicted(320) >= 1000`, then true (k computed in the test from the formula) |
| same | `no hook without a finite upper edge` | `SG.digger.dig(SG.classicModel.build(4), Int32Array.from([1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1]), SG.rng.create(1), { allowedTechniques: ['nakedSingle'], maxScore: Infinity, b1: true })` with `SG.logicalSolver.solve` spied (put back in `finally`) | no call has a `stopBefore` or `onStep` option; with `maxScore: 1000, b1: true` some call has both; with `maxScore: 1000` and no `b1`, none |
| same | `version 1 never passes the hooks` | `SG.pipeline.run` of classic9/hard seed 5, `trace: 'off'`, `generatorVersion: 1`, with the same spy | no call has `stopBefore` |
| same | `version 2 refuses as too hard where version 1 said techniques, nothing else` | `SG.pipeline.run` of classic9/nightmare seed 1, `trace: 'off'`, versions 1 and 2 | same givens and rating; dig logs equal except `reject` entries whose reason changed from `'techniques'` to `'tooHard'` |

## Documentation

Step 9 (design and both developer guides).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=i` (`SELFTEST-T16`, file-only) | `Q:\git\sudoku` | `selftest i ok` | 2 min |
| `QT-G digger,difficulty-floor,technique-weights,logical-solver,pipeline,help` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E1 T16` (family `E1-T16`: `--generator-version=2 --soundness` on the tree arm), then `E1-T16-cmp` | `Q:\git\sudoku` | `E1 EQUAL <n> keys (<r> refusal-reason changes)` | 6 x 540 s |
| `E1-T16-soundness`: `node generator/tests/artifacts/improve-generating-v5/tools/soundness.cjs --in=generator/tests/artifacts/improve-generating-v5/evidence/T16/e1 --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json` | `Q:\git\sudoku` | `B1 SOUNDNESS PASS`, exit 0 | 1 min |
| `H520 T16` | generator | merge-check exit 0 (version 1 unchanged) | 26 x 540 s |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance; the E1 shards
  include the verification solves: when a shard would not fit its admitted bound, stop for a priced verification
  amendment instead of reporting a soundness result.
- Stop and report if `E1` differs beyond refusal reasons, if `B1 SOUNDNESS` is not `PASS`, if `H520` differs, or if
  a quick test of version 1 changes.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T16-B01 | Version 2 keeps every puzzle and rating of the corpus; only refusal reasons change | `E1 T16` | `H/evidence/T16/e1.txt` |
| T16-B02 | Version 1 (current) unchanged | `H520`, quick sets | `h520/`, `qs-g.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T16-T01 | No B1 stop hides an in-band completion, on the complete population, with at least one stop and no unfinished verification | `soundness.cjs` `PASS` | `H/evidence/T16/soundness.txt` |
| T16-T02 | The bound, its rounding edge, the invariants and the version gating are tested | the tests | `H/evidence/T16/qt.txt` |
| T16-T03 | Every locked command inside the approved manifest | `runs.txt` | `H/evidence/T16/runs.txt` |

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
| Start, end, duration | 2026-11-28 10:24 to 11:13 +07:00, 49 min (developer's own: 10:15 to 10:52) |
| Waiting for rulings | about 4 min (pack author on deviations) |
| Agent id, model | `d1e138fb-46f7-4db3-9bad-300b5df7b7f6`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 108 calls; 19,743,516 input, 86,399 output, 19,462,516 cache-read |
| AI credits | 351.26 |
| Questions and rulings | none. SA-Opus accepted the deviations: the `digLevelSteps` option list now carries `generatorVersion` (needed for B1 to reach the dig; version 1 unchanged; T16 step 4 records it); Killer gets B1 under version 2 as plan §4.6 scopes B1 by oracle; `model4` in the no-hook test; stricter soundness checks; one comment re-wrapped (4.2). `b1Guard` in `design.md` §13.13 moves to T18a step 6 (`edc5e9e6`) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 53 paths`; `VERIFY-T16-SELFTEST-T16` `selftest i ok`; `VERIFY-T16-E1-T16-cmp` `E1 EQUAL 55 keys (255 refusal-reason changes)`; `VERIFY-T16-E1-T16-soundness` `B1 SOUNDNESS PASS keys=55 stops=4903 inBand=0 unfinished=0`; `VERIFY-T16-H520-T16-merge` all 520 unchanged; `VERIFY-G-T16` 8 shards 0 failed (2444, 59, 159, 108, 1817, 75, 160, 70), 479.5 s; `VERIFY-P-T16` 3014 passed, 110.0 s; FMT ok |
| Commit | the commit "improve-generating-v5 T16: B1 on the version-2 path" |
| Issues and named items | None open. Allowance: E1-T16 581.2 s of 1,710; H520-T16 272.5 of 750 |
