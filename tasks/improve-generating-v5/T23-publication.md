# T23: Publication of what passes

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.9 (publication, `PERF_TARGETS`), §6.1 B-5, B-6, §6.2 T-5, T-13, §5.1 S-OD7 (Q-IG5-4 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T22b, the pack author's `tasks/improve-generating-v5/T23-publication-table.md` and the owner's acceptance of the offers |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 35 min (quick suites only) |

## Goal

Offer to users exactly the cells that passed the requalification and that the owner accepted, with the generation
targets and the documents in step, while Killer Hard and Expert stay withheld and Hell 1 stays unoffered.

## Authority and fixed points

- Plan §4.9 "publication": only cells that pass, after the owner accepts them: `difficultySupport`,
  `generator/design.md` 9.1, both guides in both languages; S-OD7 and Hell 1's status kept; `PERF_TARGETS` aligned
  (retained targets unchanged; a new cell `min(boardBudget, max(previousSelectedLevelTarget, ceil(3 * q)))` from the
  raw new p95 `q`, previous target 0 when none, in global level order; no cascade, no fit to a GP miss, not a new GP
  measurement); removed offers leave the active population, their historical records unchanged; the measured source
  identity and the publication identity recorded separately, with the support, target and document-only diff; the
  pack author supplies the table; the developer does not select target values.
- Q-IG5-11 (c): the Hell 1 route is a request to the rating feature (plan O-6), recorded only; nothing changes for
  Hell 1 here: every `hell1` cell stays out whatever T22b measures.
- Q-IG5-13 (a) is the owner's acceptance of all six offers (Discord, 2026-11-28 20:18 +07:00, message
  1576225687646376109; the question at `65904934`), recorded by the orchestrator in `docs/improve-generating/plan.md`
  Decisions (5.1) and in the register of `check-list.md` §5: the table of 2026-11-28 applies as written.
- The table `tasks/improve-generating-v5/T23-publication-table.md` (cells added or removed, each new target value with
  its `q`, its previous target and its board budget) is the whole scope of the edits.
- Must not change: puzzle fixtures, regression hashes, historical GQ or GP ledgers, test semantics, the generator's
  code other than `difficultySupport`.

## Scope

- **Change:** the `difficultySupport` lists of the variants the table names (`generator/js/variants/*.js`);
  `generator/tests/fixtures/perf-helper.js` (`PERF_TARGETS` `:62-78` and its comment `:50-61`: exactly the rows the
  table adds and removes);
  the current-population assertions the table names (by test file and test name); the published-level lists of the
  two manual suites the table names (§4: edit only, never run; the owner's answer to Q-IG5-13 is the request that
  AGENTS.md requires for a heavy suite); `generator/design.md` (the places of the table's §5.2);
  `USERGUIDE.md`, `USERGUIDE.vn.md` (the levels of each variant and the two bullets of the table's §5.1),
  `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (where they list offered levels or targets, and §5.3 of the table);
  `docs/difficulty-rating/qualification.md` (the published qualification page, §5.4 of the table).
- **Create:** `H/evidence/T23/` (`identity.md`, `diff.txt`, `report.md`).
- **Change (harness):** `H/tools/check-identity.cjs` gains `--print` (prints the tree's identity by the rules of
  T22a step 1 as one JSON line, no comparison, exit 0).
- **Allowlist** (`SCOPE`), with the table of 2026-11-28 (answer (a) of Q-IG5-13):
  `generator/js/variants/greater-than.js,generator/js/variants/jigsaw.js,generator/js/variants/mega.js,generator/js/variants/multigrid.js,generator/tests/fixtures/perf-helper.js,generator/tests/suites/mega.test.js,generator/tests/suites/multigrid.test.js,generator/tests/suites/controls.test.js,generator/tests/suites/store.test.js,generator/tests/suites/manual-corpus.test.js,generator/tests/manual/greater-than.test.js,generator/tests/manual/jigsaw.test.js,generator/design.md,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,docs/difficulty-rating/qualification.md,generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T23/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js/engine generator/js/ui generator/js/worker generator/tests/fixtures/regression.js generator/tests/fixtures/replay-wire.js generator/tests/fixtures/replay-goldens.js docs/difficulty-v3 player/js generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/evidence/T22b`
  → empty.

## Steps

1. Apply the table: add or remove each level in the variant's `difficultySupport`, in the level order of
   `SG.difficulty.LEVELS`; Killer `hard` and `expert` and every `hell1` stay out (stop if the table says otherwise).
2. `PERF_TARGETS`: exactly the additions and removals of the table: each added cell's row with its value from the
   table (never computed here), each removed cell's row deleted, no other row touched; the comment gains one
   sentence naming improve-generating-v5, the record
   `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json` and the rule.
3. The current-population assertions the table names: apply the edits of the table's §3 exactly (the lists, and in
   `manual-corpus.test.js` also the `ADDED` map, the counts and the name of the performance-table test and the hidden
   level of the unguarded-build test), and the two `PUBLISHED` lists of its §4; nothing else.
4. Documents: `generator/design.md` (the table's §5.2); `USERGUIDE.md` and
   `USERGUIDE.vn.md` (each variant's levels, which the `help` suites check against the registry, and the two bullets
   of the table's §5.1); `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md` where they name offered levels or targets
   (the table's §5.3); `docs/difficulty-rating/qualification.md` (the table's §5.4). Also the test counts the
   developer guides and `generator/design.md` state, stale since T04 (named item N-12): the Generator quick set's
   suites and tests (`DEVELOPERGUIDE.md` "55 suites, 4,807 tests" at `:1277`, `:1289`, `:1346`; `DEVELOPERGUIDE.vn.md`
   "55 suite, 4.807 bài" at `:1035`, `:1046`, `:1102`; `generator/design.md` §15.1 "55 suites, 4,807 tests" and §18,
   the row "Tests (§15)", "55 quick ones (the default run, 4,807 tests"; where a sentence also says 63 suites, that is
   the quick suites plus the 8 heavy ones) and the Player's (`DEVELOPERGUIDE.md` "(32, 2,981 tests)" at `:1788`;
   `DEVELOPERGUIDE.vn.md` "(32 bộ, 2.981 bài)" at `:1534`) become the totals of this task's own runs: for the
   Generator the number of quick suites and the sum of the tests of the eight `QS-G` shards, for the Player those of
   `QS-P`; English with a comma, Vietnamese with a dot as the thousands separator, as today. The heavy suites' test
   counts of `generator/design.md` are removed, not updated (the table's §5.2). Line numbers are those of T12's
   tree; they move, so find each sentence by its text.
5. `identity.md`: the measured identity, read from the approved `H/manifests/qualification.json` (`identity`:
   `sourceBaseCommit`, `engine.sources`, `qualifierHash`, `attemptPolicy`, `ratingVersion`) and from the merged record
   `H/evidence/T22b/qualification.json` (`engine.sources`, `engine.commits`); and the publication's actual source
   fingerprint, `node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --print` on the edited
   tree (its `engine.sources` differs from the measured one if the publication changed a support list, since the
   support lists are engine files; it is equal otherwise). `diff.txt`:
   `git --no-pager diff --stat <identity.sourceBaseCommit>` and `git --no-pager diff --name-only
   <identity.sourceBaseCommit>`, every path of which is a support list, `perf-helper.js`, a test the table names, a
   document, or under `generator/tests/artifacts/improve-generating-v5/`, `docs/improve-generating/` or
   `tasks/improve-generating-v5/` (any other path: stop). The publication commit does not exist yet: the
   orchestrator records it in this task's execution log after committing.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| the population assertions named in the table | as named | the new offers | green |
| `generator/tests/suites/help.test.js` (existing) | `mentions every registered variant id, with its digits, cell count and levels right` | the guides | green |

## Documentation

Step 4 (both guides in both languages, design); `identity.md`.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G mega,multigrid,controls,store,manual-corpus,help,variants-registry,perf-tooling,qualification-records,difficulty-floor,ui-contract` | generator | `0 failed` | 20 min |
| `QT-P help` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --print` (family `IDENTITY-T23`, file-only) | `Q:\git\sudoku` | one JSON line, exit 0 | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Do not start without the table and the owner's acceptance recorded by the orchestrator.
- Stop and report if the table would offer Killer Hard or Expert or a Hell 1 cell, if a value is missing from it, or
  if a quick assertion outside the table's list fails.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T23-B01 | Users are offered exactly the accepted cells; S-OD7 and Hell 1 kept | the diff against the table | `H/evidence/T23/report.md` |
| T23-B02 | The guides in both languages list the levels users can pick | `help` suites | `qs-g.txt`, `qs-p.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T23-T01 | `PERF_TARGETS` equals the table; retained targets unchanged | the diff | `diff.txt` |
| T23-T02 | Measured and publication identities recorded separately; only support, targets, assertions and documents changed | `identity.md` | the file |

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
| Start, end, duration | 2026-11-28 20:24 +07:00 → 20:55 +07:00, 31 min (developer reported 20:23:03–20:42:07; fix round about 20:47) |
| Waiting for rulings | about 4 min (SA-Opus ruling on the design.md contrast count) |
| Agent id, model | `f5a529d4-b84e-489f-8ebe-36ceec21d48b`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 71 calls; 8,445,530 input, 63,525 output, 8,259,236 cache-read |
| AI credits | 192.68 |
| Questions and rulings | No QUESTION. Named item (design.md 15.1 "Eleven contrasts" next to the three new ones) ruled by SA-Opus: fix now with exact text, table 5.2 amended in f8aa31e1. Other deviations accepted |
| Fix rounds | 1 (design.md contrast count, document only; FMT and SCOPE) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 24 paths` (26 after the fix round and my VERIFY outputs); `GUARD-HEAD` Frozen empty; `VERIFY-T23-IDENTITY-T23` one JSON line, publication engine.sources e31bac4a361a6dfe (measured 4400c6feff29f8f7; differ by the four support lists), qualifierHash c0ef0d25…fd77, ratingVersion 3; `VERIFY-G-T23` 8 shards 0 failed (2444, 59, 159, 108, 1864, 75, 169, 70), 494.6 s; `VERIFY-P-T23` 3014 passed, 112 s; FMT ok |
| Commit | the commit "improve-generating-v5 T23: Publication of what passes" |
| Issues and named items | Six cells published (greaterThan normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare): registry offers 85; none removed; Killer hard/expert and every hell1 out. Manual-suite PUBLISHED lists edited, never run (N-18). classic6 hard and diagonalX normal targets kept below the record p95 (N-17). Guide and design.md test counts set (N-12) |
