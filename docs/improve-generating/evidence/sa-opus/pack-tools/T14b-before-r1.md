# T14b: Admission profile and report

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.3 (admission profile), §2.2 (by admission only), §5.3 TD-3 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T14a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine at most 6 x 540 s (row `PROFILE` of the campaign manifest) |

## Goal

Measure where the time still goes on the faster engine, by finder, stage and kernel, on the requests that decide
the offers, and write down for every conditional item whether it could still reach its gate on a cell that fails
its budget. The SAs then admit or refuse each item on numbers instead of guesses; nothing is built here.

## Authority and fixed points

- Plan §4.3 "Admission profile (T14)": on the source after T13, the p50 and p95-rank requests of the nine cells of
  §3.1 plus Killer Master and Nightmare and two Hell 1 requests, attributed by finder, stage and kernel; a
  conditional item is admitted only if `1 / (1 - f + f/s + u)` can reach its threshold on a cell that still fails
  its budget; the report names each item admitted or not built, with its numbers. §2.2 items: N5, N5a, N7, S5a, N8,
  K2, N1b, N4b.
- Pack-author rulings (TD-3): "can reach" is tested with the item's best case `s = Infinity` (the bound
  `1 / (1 - f + u)`), `u = 0.02` and the threshold 1.15; a cell "still fails" when its p95-rank request's ready wall
  in this profile exceeds the cell's `budget` in `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`
  (the unit of its `ms`; the same budgets as plan §3.1); the shares `f` are those of step 4. The developer
  proposes; the SAs rule.
- Must not change: any production file, test, fixture or manifest of T01 to T03.

## Scope

- **Create:** `H/tools/build-profile-list.cjs`, `H/manifests/profile.json`, `H/profile.cjs`,
  `H/lib/profile-child.cjs`, `H/tools/admission-report.cjs`, `H/evidence/T14b/` (`profile-<n>.jsonl`,
  `report.md`, `runs.txt`).
- **Change:** `docs/improve-generating/harness.md` (section "Profile").
- **Do not change:** everything else. Guard:
  `GUARD-HEAD core generator/js generator/tests/suites generator/tests/fixtures player USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md`
  → empty, and `git --no-pager diff --stat HEAD -- generator/tests/artifacts/improve-generating-v5/manifests` shows
  only the new `profile.json`.

## Steps

1. `build-profile-list.cjs` writes `profile.json` (`{ "schema": "ig5-profile-1", "requests": [ { key, variant,
   level, seed, rank, budget } ] }`, `budget` copied from the cell) from `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`, with the
   p50 and p95 rule of T01 (indices `ceil(0.5 n) - 1` and `ceil(0.95 n) - 1` of the cell's requests sorted by `ms`,
   ties by index), for: mega16/nightmare, sohei/nightmare, jigsaw9/nightmare, greaterThan/nightmare, killer/hell2,
   samurai/hell2, greaterThan/normal, greaterThan/expert, diagonalX/expert, killer/master, killer/nightmare (p50 and
   p95 each), and classic9/hell1 (p50 and p95): 24 requests, in that order.
2. `lib/profile-child.cjs --keys=<k1,k2,...>`: loads the tree engine with `H/lib/load.cjs`; wraps every registered
   technique's `find` (as `H/lib/instrument.cjs` does) to sum, per id, `calls`, `ms` (`performance.now()` around the
   call, nested calls included in the outer one) and `cappedMs` (calls whose `onPatternWork` record has a non-null
   `capHit`); wraps `SG.model.create`, `SG.dfs.solve`, `SG.dfs.countSolutions`, `SG.dfs.stillUnique`,
   `SG.dfs.searchFrom`, `SG.constraints.propagate` and `SG.logicalSolver.solve` the same way, the last one also split
   by the pipeline step running at the call (from the `step` events of an emitter passed to `SG.pipeline.run`,
   `trace: 'summary'`). Each request runs with `SG.fixtures.toolRecords.withRequestedLevel` and a plain
   `SG.budget.create({ ms: 120000 })`; prints one JSON line `{ key, wallMs, error, exact, level, timings
   (result.timings), work (result.work), finders, wrapped, solveByStep }`.
3. `profile.cjs --block=<from>-<to> --out=<file.jsonl>`: one child for the requests `from` to `to` (1-based in
   `profile.json`). Runs (through the lock, row `PROFILE`): blocks of consecutive requests whose summed
   `qualification-v3.json` `ms` is at most 300,000, at most six blocks; `Invoke-Dv3Node -Task
   'IG5-T14b-profile-<n>' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/profile.cjs',
   '--block=<from>-<to>', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T14b/profile-<n>.jsonl')`.
4. `admission-report.cjs --in=<dir>` writes `report.md`: per request, the wall, the step timings and the ten largest
   shares; per item, `f` on each cell that still fails (the p95-rank request), with these attribution sets:
   N5 = `forcingChain`, `forcingChainLong`, `alsXz`, `sueDeCoq`; N5a = the `cappedMs` of every technique;
   N7 = `SG.logicalSolver.solve` during the step `dig`; K2 = `SG.dfs.*` and `SG.constraints.propagate`;
   N1b = `finnedXWing`, `finnedSwordfish`; N4b = `sueDeCoq`; S5a and N8: "not timed by this profile" with the
   attempt and local-search counters of `work`; then `bound = 1 / (1 - f + 0.02)` and "can reach" when
   `bound >= 1.15`. Shares are fractions of the request's `wallMs`; nested time is counted once, in the outer
   wrapper of the set.
5. End the report with one line per item: `<item>: proposed admitted on <cells>` or `<item>: proposed not built`,
   and the question to the SAs for their rulings.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs` (a new case) | `profile list` | `build-profile-list.cjs` in memory | 24 requests, every key in `qualification-v3.json`, in the order of step 1 |
| same | `bound` | `f` 0.5, `u` 0.02 | `bound` = 1.923 (three decimals); `f` 0.1 gives 1.087, not "can reach" |

## Documentation

`docs/improve-generating/harness.md`, section "Profile" (the list rule, the wrappers, the blocks, the report). No
guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs` | `Q:\git\sudoku` | `selftest ok` | 2 min |
| the `PROFILE` blocks of step 3 | `Q:\git\sudoku` | `exit=0` each | 540 s each |
| `admission-report.cjs` | `Q:\git\sudoku` | `report.md` written | 1 min |
| `FMT`; the guards of Scope | `Q:\git\sudoku` | ok; as stated | 1 min |

## Stop points and questions

- Stop before the first block if row `PROFILE` is not approved or more than six blocks would be needed.
- A request that ends with an error or at its 120 s budget is reported as such (never dropped or retried).
- **Stop at the end** with `report.md` for the SAs' admission rulings; every admitted item becomes its own costed
  task, outside this pack (plan §8.1 phase 4); a pool item also needs the owner's gates (plan O-1).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14b-B01 | Every conditional item has a measured verdict proposal for the SAs | `report.md` lists the eight items | `H/evidence/T14b/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14b-T01 | The profile covers the 24 requests, attributed by finder, step and kernel | the JSON lines | `profile-*.jsonl` |
| T14b-T02 | The bound and shares follow step 4 | the self-test cases | `H/evidence/T14b/selftest.txt` |
| T14b-T03 | Every timed command inside row `PROFILE` | `runs.txt` | `H/evidence/T14b/runs.txt` |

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
