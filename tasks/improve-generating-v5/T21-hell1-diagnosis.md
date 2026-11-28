# T21: Hell 1 bounded diagnosis

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.8, §5.1 IG-S-D3, §9 O-2 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T20b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine at most 5 x 540 s (family `DIAG-T21` of the campaign manifest) |

## Goal

Find out, on the version-2 generator and without changing it, why Hell 1 puzzles are not produced: for every
candidate the generator rates on fifteen fresh Hell 1 requests, record where its score falls against the Hell 1
window, how much other work its single deep step leaves room for, whether the floor check (when it could be run in
the priced time) says that it needs the Hell 1 tier, and how each request ends. The owner then decides Hell 1's route
(plan O-2) on these counts; Hell 1 stays unoffered.

## Authority and fixed points

- Plan §4.8: test-side, after T18 (T18a and T18b here); classic9, diagonalX and samurai Hell 1, five fresh
  diagnostic seeds each, frozen and priced;
  for each evaluated candidate: the floor (`difficulty.certifyFloor`, `difficulty.js:416-447`, frozen
  floor techniques), the nishioDeep and nishio steps, the other points against the window of its E (strict
  unrounded score below 3,599.5 on classic9), overshoot to Hell 2, caps, budget exits and timeouts; counts per
  outcome class in `docs/improve-generating/hell1-diagnosis.md`; no production filter. IG-S-D3.
- Pack-author rulings (review 1, finding 19): an evaluated candidate is every canonical rating solve of the run (a
  `SG.logicalSolver.solve` call with `allowedTechniques` null and `assumeUniqueness` not false), captured at that call
  as owned data; the analysis after generation has one aggregate budget per block, fixed here and in the family
  `DIAG-T21`: `--analysis-ms=140000` per block and `--floor-ms=10000` per floor check, so that three 120 s requests,
  the analysis and the output fit the 540 s command ceiling; a candidate that the analysis budget does not reach is
  marked, never dropped; `certifyFloor` assumes that the givens have one solution (it counts none), so every floor
  result records that premise and is no uniqueness certificate.
- Must not change: any production file, test or fixture.

## Scope

- **Create:** `H/hell1-diag.cjs`, `H/lib/hell1-child.cjs`, `H/tools/hell1-summary.cjs`, `H/evidence/T21/`
  (`diag-<n>.jsonl`, `summary.md`, `runs.txt`), `docs/improve-generating/hell1-diagnosis.md`.
- **Change:** `H/selftest.cjs` (part `k`), `docs/improve-generating/harness.md` (section "Hell 1 diagnosis").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/hell1-diag.cjs,generator/tests/artifacts/improve-generating-v5/lib/hell1-child.cjs,generator/tests/artifacts/improve-generating-v5/tools/hell1-summary.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T21/,docs/improve-generating/hell1-diagnosis.md,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures player USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/lib/load.cjs`
  → empty.

## Steps

1. `H/hell1-diag.cjs --slots=<from>-<to> --out=<file.jsonl> [--analysis-ms=<n>] [--floor-ms=<n>]` (defaults 140000
   and 10000; the slots are 1-based over the 15 Hell 1 slots of `H/manifests/diagnostic-seeds.json` in file order:
   classic9, diagonalX, samurai, slots 1 to 5 each) runs `H/lib/hell1-child.cjs` with the same arguments and writes
   its lines (CRLF) to `--out`; exit 0 when the file is complete (it ends with the `block` line), 1 otherwise.
2. `H/lib/hell1-child.cjs`: loads the tree with `H/lib/load.cjs`. Generation, per request in slot order: wraps
   `SG.logicalSolver.solve` so that, at the entry of each canonical call, it takes one owned copy `givens:
   Int32Array.from(givens)` and a fresh cap collector `caps = []` (the observer records with a non-null `capHit` of
   that call, through an `onPatternWork` added to the call's options and passed on to the caller's own observer);
   a call that returns keeps `{ model, givens, report, caps, failed: null }`, and a call that throws keeps `{ model,
   givens, report: null, caps, failed: <code or message> }` and rethrows; runs
   `SG.fixtures.toolRecords.withRequestedLevel(variant, 'hell1', function () {
   return SG.pipeline.run({ variantId, difficulty: 'hell1', seed, trace: 'off' }, null, SG.budget.create({ ms:
   120000 })); })` and takes `.value`; the request outcome is `exact`, `approximate`, `timeout` (a
   `budget.exceeded` with `reason` `'time'`) or `error:<code>`. `withRequestedLevel` restores the variant's support
   list when it returns, so Hell 1 is hidden again during the analysis: nothing below reads the support list, and
   nothing changes it.
3. Analysis, after the three requests, with one clock for the block, by the exported function `analyse(captures,
   options)` of `hell1-child.cjs` (it returns the lines and never throws for one candidate; the child runs its main
   part only when `require.main === module`, so the self-test can require `analyse`): the band edges come
   from `spec = SG.difficulty.spec('hell1', null)` (the score bands are global in rating v3, and a model of a
   variant whose Hell 1 is hidden would make `spec('hell1', model)` throw `difficulty.unsupportedLevel`); the
   candidate's own model is used for `classify` and `certifyFloor`. The candidates in recorded order (request, then
   call order). A candidate with `failed` not null is handled first, without reading any report: its line has
   `failed`, its `caps`, `band: 'call-failed'`, `floorOutcome: 'not-run:call-failed'` and null `E`, `V`, `P`, `W`,
   `unrounded`, `score`, `level`, `nishio`, `nishioDeep`, `otherWeight`, `xMax` and `fits`. For the others: `rating
   = SG.difficulty.classify(report, model)`; `parts = SG.difficulty.breakdown(report.techniqueCounts,
   rating.empties)`; E = `parts.empties`, V = `parts.empty`, P = `parts.peak`, W = `parts.work`, `unrounded =
   parts.unrounded`, `score = parts.score`; `nishio`, `nishioDeep` = their counts; `otherWeight = W - 2600 *
   nishioDeep`; for `nishioDeep === 1`, `xMax = 2600 * (2 ** ((spec.max - 0.5 - V - 2600) / 650) - 2)` and `fits =
   otherWeight < xMax` (strict; classic9: `spec.max - 0.5` is 3,599.5); `band` = `unsolved` (not solved), `below`
   (`score < spec.min`), `inside` (`score >= spec.min` and `unrounded < spec.max - 0.5`) or `overshoot`. The floor is
   checked only for `inside` candidates, while the block's analysis time is below `--analysis-ms`:
   `SG.difficulty.certifyFloor(model, givens, 'hell1', SG.budget.create({ ms: <the smaller of --floor-ms and the
   analysis time left> }))` gives `floorOutcome` `required` or `not-required`; a thrown check gives
   `error:<code>`; an inside candidate not reached gives `not-run:analysis-budget`; a candidate outside the band
   (`unsolved`, `below`, `overshoot`) gets `not-run:out-of-band` (its floor was not examined on purpose, which is no
   verdict that the tier is not required). Every floor line has `uniquenessPremise: 'assumed'`.
4. Lines: per candidate `{ kind: 'candidate', request, call, failed, E, V, P, W, unrounded, score, level:
   rating.level, nishio, nishioDeep, otherWeight, xMax, fits, band, floorOutcome, uniquenessPremise, caps }` (`xMax`
   and `fits` null unless one deep step; the nulls of a failed call as step 3); per request `{ kind: 'request',
   request, outcome, ms, candidates }`; at the end `{ kind: 'block', analysisMs, floorChecks, notRun }`.
5. `H/tools/hell1-summary.cjs --in=<dir> --out=<file.md>` (file-only): per cell and in total, the counts of the
   classes `unsolved`, `below`, `inside: tier required`, `inside: tier not required`, `inside: floor error`,
   `inside: floor not run`, `overshoot`, `call failed`, each with its denominator (candidates of the cell, failed
   calls included); the request outcomes; for `nishioDeep === 1` the counts of `fits` true and false; the min,
   median and max of `nishio`, `nishioDeep` and `otherWeight` per class over the non-null values only, each with
   its own count `n`.
6. `H/selftest.cjs --part=k` (file-only; it loads the tree with `H/lib/load.cjs` and calls `analyse` with built-in
   captures, running no solve): `classes` (built-in lines, one per class including `call failed`, each counted
   once, the distributions with their counts `n` and without the nulls); `x bound` (V = 40 on classic9: `xMax`
   between 2,033 and 2,034, `otherWeight` 2,033 fits and 2,034 does not); `budget` (a capture on
   `SG.classicModel.build(9)` whose report is `{ solved: true, status: 'solved', techniqueCounts: { nishioDeep: 1 },
   score: s }`, `s` = `SG.techniques.get('nishioDeep').baseCost * SG.logicalSolver.SCORING.firstUseMultiplier + 40
   * SG.logicalSolver.SCORING.emptyCellBonus` (E = 40, score 3,290: inside), with an analysis budget of 0: its
   `floorOutcome` is `not-run:analysis-budget`); `failed call` (a capture `{ model, givens, report: null, caps: [],
   failed: 'budget.exceeded' }`: one line with `band: 'call-failed'` and `floorOutcome: 'not-run:call-failed'`, and
   the block line still written); `hidden level` (the `budget` capture: classic9's Hell 1 is hidden in its
   `difficultySupport`, yet `analyse` completes, and `SG.variants.get('classic9').difficultySupport` is equal before
   and after). It prints `selftest k ok`.
7. Runs (family `DIAG-T21`, through the lock): five blocks of three slots, `Invoke-Dv3Node -Task 'IG5-T21-diag-<n>'
   -NodeArgs @('generator/tests/artifacts/improve-generating-v5/hell1-diag.cjs', '--slots=<from>-<to>',
   '--out=generator/tests/artifacts/improve-generating-v5/evidence/T21/diag-<n>.jsonl')`; then the summary (file-only)
   into `H/evidence/T21/summary.md`.
8. `docs/improve-generating/hell1-diagnosis.md` (English): purpose, source identity (commit, generator version 2),
   the 15 requests, the budgets of step 3, the tables of `summary.md` with their denominators, the request outcomes,
   the statement that an incomplete floor cohort is bounded evidence and not a diagnosis of every candidate, and a
   closing paragraph that Hell 1 stays unoffered and that the route is the owner's decision (plan O-2), with no
   recommendation of a production filter.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=k` | `classes` | built-in lines, one per class with `call failed` | each class counted once; distributions over non-null values with their `n` |
| same | `x bound` | V = 40, one deep step | 2,033 fits, 2,034 does not |
| same | `budget` | the fabricated inside capture (E = 40, score 3,290), analysis budget 0 | `floorOutcome` `not-run:analysis-budget` |
| same | `failed call` | a capture with `report: null`, `failed: 'budget.exceeded'` | `band: 'call-failed'`, `floorOutcome: 'not-run:call-failed'`; the block line written |
| same | `hidden level` | the `budget` capture on classic9 (Hell 1 hidden) | `analyse` completes; classic9's `difficultySupport` unchanged |

## Documentation

Step 8 and `docs/improve-generating/harness.md`, section "Hell 1 diagnosis" (the CLI and line schema of steps 1 to
5). No guide change (nothing in the apps changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=k` (`SELFTEST-T21`, file-only) | `Q:\git\sudoku` | `selftest k ok` | 2 min |
| the five `DIAG-T21` blocks | `Q:\git\sudoku` | `exit=0` each | 540 s each |
| `node generator/tests/artifacts/improve-generating-v5/tools/hell1-summary.cjs --in=generator/tests/artifacts/improve-generating-v5/evidence/T21 --out=generator/tests/artifacts/improve-generating-v5/evidence/T21/summary.md` | `Q:\git\sudoku` | `summary.md` written | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before the first block if `DIAG-T21` is not approved or exceeds the remaining allowance; any further
  analysis needs another priced decision, never an extension of the budgets of step 3.
- A request that ends at its budget or with an error is a counted outcome, never retried or replaced.
- Stop at the end with the document for the owner's route decision (plan O-2).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T21-B01 | The owner's route for Hell 1 rests on counted outcomes with their denominators; Hell 1 stays unoffered | the document | `docs/improve-generating/hell1-diagnosis.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T21-T01 | Every canonical rating of the 15 requests is captured with owned givens and caps and classified, failed calls included (`call-failed`), unexamined floors marked by their reason; the analysis reads no support list and changes none | the lines; `selftest --part=k` | `H/evidence/T21/diag-*.jsonl` |
| T21-T02 | The X bound and the edges follow step 3, from the global Hell 1 band; the summaries exclude null measurements and state their counts | `selftest --part=k` | `H/evidence/T21/selftest.txt` |
| T21-T03 | No production change; every locked command inside `DIAG-T21` | `GUARD-HEAD`, `runs.txt` | `H/evidence/T21/runs.txt` |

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
| Start, end, duration | 2026-11-28 16:33 +07:00 → 17:03 +07:00, 30 min (developer reported 16:32:50–17:01:47) |
| Waiting for rulings | none |
| Agent id, model | `ab922258-ed29-4ec4-8f9f-5be43c6dbf18`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 66 calls; 9,580,736 input, 72,895 output, 9,370,457 cache-read |
| AI credits | 219.16 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 14 paths`; `VERIFY-T21-SELFTEST-T21` `selftest k ok`; `hell1-summary.cjs` re-derived from the five block files: identical to summary.md (but for the final blank line NORM removes); FMT ok |
| Commit | the commit "improve-generating-v5 T21: Hell 1 bounded diagnosis" |
| Issues and named items | Owner gate O-2 (Hell 1 route) opened with docs/improve-generating/hell1-diagnosis.md. Results: 15 of 15 requests approximate; 18,554 candidates (13,041 below, 4,747 inside, 766 overshoot); 4,747 of 4,747 inside-band candidates not-required for the Hell 1 tier (assuming uniqueness); 9 single nishioDeep steps, none fits. Accepted unnamed changes: request/block identity fields, analysis-error class (0), cap-record and timing tables, exit 2 for bad arguments, streamed lines. Gaps: one source, 15 requests; floor results are not uniqueness certificates. Allowance: DIAG-T21 1,186.9 s of 2,700 |
