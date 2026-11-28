# T18b: Artifact refresh as listed

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.6 "Activation and artifacts", §6.2 T-12, §8.4 (Q-IG5-2 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T18a and the pack author's list `tasks/improve-generating-v5/T18-artifact-list.md` |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.5 h, machine about 60 min (family `REFRESH-T18b` of the campaign manifest) |

## Goal

Bring the saved test artifacts (regression hashes, saved replay wires, replay goldens) in line with version 2,
exactly as the pack author's list says and through the bounded recorders, so that the test suites check the
generator users now get. Nothing outside the list changes.

## Authority and fixed points

- Plan §4.6: fixtures are rewritten only here, `--hash-merge --update-hashes` for the hashes, pinned replay
  expectations, the wire fixtures (to v2) and `help-examples.js` (through its generator) only if their content
  changes, each listed with its cause; §8.4 (fixtures, hashes, goldens change only in T18 (here T18b) or T23 as
  listed); §6.2 T-12. Q-IG5-2 (a) authorises this refresh.
- The list `tasks/improve-generating-v5/T18-artifact-list.md` names each artifact, its command and its cause; it is
  the whole scope. An artifact it does not name is not touched.
- Must not change: any production file, any test assertion, anything not on the list.

## Scope

- **Change:** only the files of the list, among `generator/tests/fixtures/regression.js`,
  `generator/tests/fixtures/replay-wire.js`, `generator/tests/fixtures/replay-goldens.js`.
- **Create:** `H/evidence/T18b/` (ledgers, `runs.txt`, `report.md`).
- **Allowlist** (`SCOPE`): the fixture files that the list names (a subset of the three above, written out), then
  `generator/tests/artifacts/improve-generating-v5/evidence/T18b/`; with all three named:
  `generator/tests/fixtures/regression.js,generator/tests/fixtures/replay-wire.js,generator/tests/fixtures/replay-goldens.js,generator/tests/artifacts/improve-generating-v5/evidence/T18b/`.
  With the list of 2026-11-28 (only `replay-wire.js`), the Allowlist is
  `generator/tests/fixtures/replay-wire.js,generator/tests/artifacts/improve-generating-v5/evidence/T18b/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js player generator/tests/suites generator/tests/manual generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline`
  → empty (`player/js/ui/help-examples.js` included). With the list of 2026-11-28 also
  `generator/tests/fixtures/regression.js generator/tests/fixtures/replay-goldens.js` → empty.

## Steps

1. Read the list. For each artifact, run exactly its commands of the family `REFRESH-T18b`, from `generator/`,
   through the lock for the recorders (`Invoke-Dv3Node -Task 'IG5-T18b-<artifact>-<id>' -NodeArgs @('tests/replay-fixtures.js',
   '--ids=<id>', '--record=tests/artifacts/improve-generating-v5/evidence/T18b/wire/<id>.json')`, the same with
   `tests/replay-goldens.js` into `evidence/T18b/goldens/`), then the merges directly: `node tests/replay-fixtures.js
   --merge=tests/artifacts/improve-generating-v5/evidence/T18b/wire --write`, `node tests/replay-goldens.js
   --merge=tests/artifacts/improve-generating-v5/evidence/T18b/goldens --write`, and, when the list names the
   hashes, `node tests/perf.js --hash-merge=tests/artifacts/improve-generating-v5/evidence/T18a/h520
   --update-hashes`. The list of 2026-11-28 names only `replay-wire.js` (G09 to G13): run its §3 in order, that is
   `REFRESH-T18b` invocations 1 to 5, the development check before the write, `REFRESH-T18b-merge` invocation 1,
   the same check after it, then step 2. `REFRESH-T18b` invocations 6 to 19 and `REFRESH-T18b-merge` invocations
   2 and 3 are not run.
2. Then `node tests/perf.js --hash-merge=tests/artifacts/improve-generating-v5/evidence/T18a/h520 --check-hashes`
   (exit 0), `QS-G`, `QS-P`.
3. `report.md`: each artifact with its commands, exit codes and seconds, and the diff stat; confirm that
   `help-examples.js` is unchanged. With the list of 2026-11-28 the report also quotes both development checks of
   the list's §3 (the field lines before the write; `replay-wire.js is up to date` after it) and the
   `git --no-pager diff --numstat` line of `generator/tests/fixtures/replay-wire.js` (5 added, 5 deleted).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `QS-G`, `QS-P` | every quick test, including `replay`, `steps`, `player`, `replay-recorders` | the refreshed fixtures | `0 failed` |

## Documentation

None beyond `report.md`: the guides describe the recorders already (DEVELOPERGUIDE "Running the tests").

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the commands of step 1 | generator | exit 0 each | 540 s each |
| the hash check of step 2 | generator | exit 0 | 5 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Do not start without the list. Stop before any command that the list or the family `REFRESH-T18b` of the approved
  campaign manifest does not name: the list never adds a file outside the three fixtures, never lifts a frozen path
  and never admits an unpriced generator command.
- Stop and report if a merge refuses its ledgers (a missing, stale or differently sourced record), if a quick test
  fails after the refresh, or if a file outside the list changes.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T18b-B01 | The suites check the version-2 generator users get | `QS-G`, `QS-P` green | `H/evidence/T18b/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T18b-T01 | Exactly the listed artifacts changed, through the bounded recorders | the guard; the ledgers | `report.md`, `evidence/T18b/` |
| T18b-T02 | 520 of 520 hashes match the fixture after the refresh | the hash check | `report.md` |
| T18b-T03 | Every locked command inside the family `REFRESH-T18b` | `runs.txt` | `H/evidence/T18b/runs.txt` |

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
| Start, end, duration | 2026-11-28 13:22 +07:00 → 13:47 +07:00, 25 min (developer reported 13:22:24–13:34:42) |
| Waiting for rulings | none |
| Agent id, model | `4ffcbc0b-7620-4a85-9fa1-fb50c0434434`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 18 calls; 1,001,350 input, 8,576 output, 935,152 cache-read |
| AI credits | 34.48 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 21 paths` (allowlist of the list of 2026-11-28); `GUARD-HEAD` Frozen plus regression.js and replay-goldens.js empty; replay-wire.js numstat 5/5 (G09-G13 only: v 2, generatorVersion 2, timed false); `VERIFY-G-T18b` 8 shards 0 failed (2444, 59, 159, 108, 1833, 75, 160, 70), 485.5 s; `VERIFY-P-T18b` 3014 passed, 110.2 s; FMT ok |
| Commit | the commit "improve-generating-v5 T18b: Artifact refresh as listed" |
| Issues and named items | None. REFRESH-T18b invocations 6-19 and REFRESH-T18b-merge 2-3 not run, as the list says. Allowance: REFRESH-T18b 59.3 s of 560 |
