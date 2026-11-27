# T21: Hell 1 bounded diagnosis

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.8, §5.1 IG-S-D3, §9 O-2 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T20b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine at most 5 x 540 s (row `DIAG` of the campaign manifest) |

## Goal

Find out, on the version-2 generator and without changing it, why Hell 1 puzzles are not produced: for every
candidate the generator rates on fifteen fresh Hell 1 requests, record whether it would need the Hell 1 tier, how
many nishio steps it uses, where its score falls against the Hell 1 window, and how each request ends. The owner
then decides Hell 1's route (plan O-2) on these counts; Hell 1 stays unoffered.

## Authority and fixed points

- Plan §4.8: test-side, after T18; classic9, diagonalX and samurai Hell 1, five fresh diagnostic seeds each, frozen
  and priced; for each evaluated candidate: the floor (`difficulty.certifyFloor`, `difficulty.js:412-435`, frozen
  floor techniques, canonical uniqueness), the nishioDeep and nishio steps, the other points against the window of
  its E (strict unrounded score below 3,599.5), overshoot to Hell 2, caps, budget exits and timeouts; counts per
  outcome class in `docs/improve-generating/hell1-diagnosis.md`; no production filter. IG-S-D3.
- Pack-author rulings: an "evaluated candidate" is every canonical rating solve of the run (a
  `SG.logicalSolver.solve` call with `allowedTechniques` null and `assumeUniqueness` not false), with the givens of
  that call; the classes are those of step 3; the 15 requests are the Hell 1 slots of `diagnostic-seeds.json`.
- Must not change: any production file, test or fixture.

## Scope

- **Create:** `H/hell1-diag.cjs`, `H/lib/hell1-child.cjs`, `H/evidence/T21/` (`diag-<n>.jsonl`, `runs.txt`),
  `docs/improve-generating/hell1-diagnosis.md`.
- **Change:** `docs/improve-generating/harness.md` (section "Hell 1 diagnosis").
- **Do not change:** everything else. Guard:
  `GUARD-HEAD core generator/js generator/tests/suites generator/tests/fixtures player USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md`
  → empty.

## Steps

1. `lib/hell1-child.cjs --slots=<from>-<to>` (1-based over the 15 slots in file order: classic9, diagonalX,
   samurai, slots 1 to 5 each): loads the tree with `H/lib/load.cjs`; wraps `SG.logicalSolver.solve` to keep, for each
   canonical call, `{ givens, report }`; wraps every technique's `find` to count observer records with a non-null
   `capHit` per id during canonical calls; runs each request with
   `SG.fixtures.toolRecords.withRequestedLevel(variant, 'hell1', ...)` and `SG.pipeline.run({ variantId, difficulty:
   'hell1', seed, trace: 'off' }, null, SG.budget.create({ ms: 120000 }))`.
2. After each request (inside the same child, outside the 120 s budget), for each kept call:
   `rating = SG.difficulty.classify(report, model)`; `parts = SG.difficulty.breakdown(report.techniqueCounts,
   rating.empties)`; `floor = SG.difficulty.certifyFloor(model, givens, 'hell1', SG.budget.create({ ms: 30000 }))`
   (an error is recorded as `floor: 'error:<code>'`); `nishio` and `nishioDeep` = their counts; `other =
   parts.unrounded - <the shares of the nishio and nishioDeep rows>`; one JSON line per candidate `{ request, index,
   solved, score, unrounded: parts.unrounded, level, required: floor.required, nishio, nishioDeep, other, caps }` and
   one per request `{ request, outcome: 'exact' | 'approximate' | 'error:<code>', ms, candidates }`.
3. Classes per candidate: `unsolved` (no complete proof); `below` (score below the Hell 1 minimum); `in-band, tier
   required` (unrounded below 3,599.5, at least the minimum, `required` true); `in-band, tier not required`;
   `overshoot` (Hell 2 or above); `floor error`. Per request: the outcome. Counts per cell and in total; the
   distribution of `nishio`, `nishioDeep` and `other` per class (min, median, max).
4. Runs (through the lock, row `DIAG`): five blocks of three slots, `Invoke-Dv3Node -Task 'IG5-T21-diag-<n>'
   -NodeArgs @('generator/tests/artifacts/improve-generating-v5/hell1-diag.cjs', '--slots=<from>-<to>',
   '--out=generator/tests/artifacts/improve-generating-v5/evidence/T21/diag-<n>.jsonl')`.
5. `docs/improve-generating/hell1-diagnosis.md` (English): purpose, source identity (commit, version 2), the 15
   requests, the classes of step 3 with their counts per cell and in total, the distributions, the request outcomes,
   and a closing paragraph stating that Hell 1 stays unoffered and that the route is the owner's decision (plan
   O-2), with no recommendation of a production filter.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs` (a new case) | `hell1 classes` | built-in candidate lines (one per class) | each class counted once |

## Documentation

Step 5 and `docs/improve-generating/harness.md`, section "Hell 1 diagnosis". No guide change (nothing in the apps
changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs` | `Q:\git\sudoku` | `selftest ok` | 2 min |
| the five `DIAG` blocks | `Q:\git\sudoku` | `exit=0` each | 540 s each |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop before the first block if row `DIAG` is not approved or exceeds the remaining allowance.
- A request that ends at its budget or with an error is a counted outcome, never retried or replaced.
- Stop at the end with the document for the owner's route decision (plan O-2).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T21-B01 | The owner can choose Hell 1's route on counted outcomes; Hell 1 stays unoffered | the document | `docs/improve-generating/hell1-diagnosis.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T21-T01 | Every canonical rating of the 15 requests is classified as step 3 | the JSON lines; the self-test | `H/evidence/T21/diag-*.jsonl` |
| T21-T02 | No production change | `GUARD-HEAD` | the guard output |
| T21-T03 | Every timed command inside row `DIAG` | `runs.txt` | `H/evidence/T21/runs.txt` |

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
