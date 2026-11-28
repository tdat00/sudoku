# T13a: N4: admission measurement

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.3, §4.4 N4 item 1 (Q-IG5-1 (a); TD-2) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T12 and the approved campaign manifest (family `ADMIT-T13a`) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 25 min (inside the campaign manifest) |

## Goal

Before any production change, measure whether reusing the grouped chain graph inside one solve, with the complete
journal that keeps every check and work position, really speeds up Killer Hell 2 by at least 1.15. Only then is it
built (T13b); otherwise it is recorded as "not built" with its numbers, and nobody spends more on it.

## Authority and fixed points

- Plan §4.4 N4 item 1: admission on the source at the entry of T13a (after T12; T08's commit has no N3 code,
  Q-IG5-8 (a)), against a test-side
  candidate containing the complete journal design of item 2, timed on Killer Hell 2 pilot seeds with the journal
  overhead included; both arms with the same provenance changes; no result of the old count-only N4/n4a replay
  counts; below 1.15 the task records "not built". Item 2 (the design, below). §4.3 (ABBA ratio).
- Pack-author rulings: the candidate is a patch module applied by `H/lib/load.cjs`; the pilot seeds are the five
  `pilot:killer/hell2` slots of `H/manifests/diagnostic-seeds.json` (frozen by T01); the admission statistic is the
  geometric mean of their ABBA slot ratios, wall at least 1.15 and CPU at least 1.0.
- Must not change: any production file (`core/`, `generator/js`, `player/`), the approved manifests.

## Scope

- **Create:** `H/candidates/n4-journal.cjs` (the candidate patch), `H/lib/candidate-child.cjs`,
  `H/tools/admission.cjs`, `H/evidence/T13a/` (`entry.txt`, `candidate.sha256`, `admit-<n>.jsonl`,
  `admission.txt`, `admission.md`, `runs.txt`).
- **Change:** `H/plain.cjs` (options of step 3; `H/lib/plain-child.cjs` already has `--patch` since T02c and does
  not change); `H/selftest.cjs` (part `e`); `docs/improve-generating/harness.md` (section "Admission").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs,generator/tests/artifacts/improve-generating-v5/lib/candidate-child.cjs,generator/tests/artifacts/improve-generating-v5/tools/admission.cjs,generator/tests/artifacts/improve-generating-v5/plain.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T13a/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib/load.cjs generator/tests/artifacts/improve-generating-v5/lib/plain-child.cjs USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md`
  → empty.

## Steps

1. Record `git rev-parse HEAD` in `H/evidence/T13a/entry.txt` (the reference of both arms; one line, the full
   40-hex commit).
2. `H/candidates/n4-journal.cjs` exports `{ 'core/js/engine/tech-chain.js': [[search, replacement], ...] }` with
   exactly three pairs (each search occurs once in the file at the entry commit):
   - before the comment of `groupedAttempt` (`// The bounded grouped attempt:`), insert the code of step 2a;
   - in `groupedAttempt`, `const built = buildGraph(model, state, ctx, { groupLimit: spec.groupLimit, workLimit:
     spec.workLimit });` becomes `const built = reusableGraph(model, state, ctx, spec);`;
   - in `scanGrouped`, `const adjacency = searchAdjacency(model, state, ctx, graph);` becomes
     `const adjacency = reusableAdjacency(model, state, ctx, graph);`.

   2a. The inserted code (plan §4.4 N4 item 2):
   - `const reuse = new WeakMap();` (key: the solver's `ctx`; at most one entry per solve; released with the `ctx`).
     An entry is `{ model, complete, groupLimit, workLimit, candidates, values, built, work, journal, graph,
     adjacency, adjacencyChecks }`.
   - `matches(entry, model, state, ctx, spec)`: `entry.model === model`, `entry.complete === ctx.completeUnits`,
     equal `groupLimit` and `workLimit`, and `state.candidates` and `state.value` equal element by element to the
     entry's copies.
   - `reusableGraph(model, state, ctx, spec)`: with a matching entry, replay with exactly this loop (T13b's probe
     entry names its first line): `for (let j = 0; j < entry.journal.length; j++) {` / `try {` / `ctx.check();` /
     `} catch (err) {` / `if (err && err.code === 'budget.exceeded') return { nodes: [], weak: [], strong: [],
     complete: false, work: entry.journal[j], capHit: null };` / `throw err;` / `}` / `}`; after the last check
     return `entry.graph` (the complete result object stored below, the same
     object, so that `reusableAdjacency` recognises it). Without one: build exactly as
     `buildGraph` does (`graphLimits({ groupLimit: spec.groupLimit, workLimit: spec.workLimit })`, the same `run`,
     the same `try`/`catch` and result shapes) but with `run.ctx = rec`, where `rec = Object.create(ctx)` with an
     own `check` defined with `Object.defineProperty(rec, 'check', { value: function () { journal.push(run.work); ctx.check(); } })` (an assignment would throw: `ctx` is frozen), and pass `rec` as the `ctx` of
     `constructGraph`; when the result is complete, `reuse.set(ctx, entry)` with copies (`Int32Array.from`) of the
     candidates and values, `built`, `work: run.work`, the `journal` as an `Int32Array`, `graph` = the returned
     result object, `adjacency: null`; an incomplete result deletes the entry of `ctx` and is returned as is.
   - `reusableAdjacency(model, state, ctx, graph)`: when `reuse.get(ctx)` is an entry whose `graph === graph` and
     whose `adjacency` is not null, replay with exactly `for (let k = 0; k < entry.adjacencyChecks; k++) {` /
     `ctx.check();` / `}` (an error propagates as in the original search) and return `entry.adjacency`; otherwise
     run `searchAdjacency(model, state, counting, graph)` with `counting = Object.create(ctx)` whose own `check`
     (`Object.defineProperty`, as above) increments a counter and calls `ctx.check()`, and, when `graph` is the
     entry's graph and the adjacency completed, store the result and the count in the entry.
3. `H/plain.cjs`: optional `--patch-b=<module>` (passed as `--patch=<module>` to the B children only; the A
   children run the reference unpatched) and `--pilot` (the block's slots are read from `diagnostic-seeds.json`,
   cell key `'pilot:' + <variant/level>`, instead of `confirm-seeds.json`); lines gain `patched: true|false`.
   `H/stats.cjs` is not used for the pilot.
4. `H/tools/admission.cjs --in=<dir>` (file-only): reads every `admit-*.jsonl`; a slot is valid by the rule of
   `stats.cjs` (T02c step 3: four unique positions A, B, B, A, the pilot seed of `diagnostic-seeds.json`, one
   request and options, the reference source in A, the tree with the candidate's `patchSha` in B, `outcome: 'ok'`,
   positive finite measurements, four equal `puzzleSha`); prints one line per slot (`slot`, wall and CPU ratios),
   then `ADMITTED wall=<x.xxx> cpu=<x.xxx>` when all five slots are valid, wall at least 1.15 and CPU at least 1.0,
   `NOT BUILT wall=... cpu=...` when all are valid otherwise, or `INCOMPLETE <slots>`; exit 0 for `ADMITTED` and
   `NOT BUILT`, 1 for `INCOMPLETE`.
5. After writing the candidate, write its SHA-256 (64 hex, one line) to `H/evidence/T13a/candidate.sha256`.
   `H/lib/candidate-child.cjs --source=<commit> --patch=<module>` loads `loadEngine({ source, patches:
   require(path.resolve(module)) })` and prints its `identity` as one JSON line (exit 0), or the error (exit 1).
   `H/selftest.cjs --part=e` (no generation, not locked): (1) `candidate applies at the entry commit`: the SHA-256 of
   `./candidates/n4-journal.cjs` (relative to `H`) equals `H/evidence/T13a/candidate.sha256`; it spawns
   `process.execPath` with `lib/candidate-child.cjs --source=<the commit of H/evidence/T13a/entry.txt>
   --patch=generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs` (never `--source=tree`, so the
   test stays valid after T13b adopts the change); the child exits 0 and its identity has that `commit` and a
   `patchSha` equal to the SHA-256 of `JSON.stringify(require('./candidates/n4-journal.cjs'))`; (2) `admission
   rule`: built-in lines: five slots at 1.20 give `ADMITTED`, at 1.10 `NOT BUILT`, a missing execution
   `INCOMPLETE`, a duplicate position `INCOMPLETE`. It prints `selftest e ok` only when both hold.
6. Runs (through the lock, the invocations of the family `ADMIT-T13a` of the approved campaign manifest, from
   `Q:\git\sudoku`): for each block `b` of the family, `Invoke-Dv3Node -Task 'IG5-T13a-admit-<b>' -NodeArgs
   @('generator/tests/artifacts/improve-generating-v5/plain.cjs', '--kernel=N4', '--pilot',
   '--block=killer/hell2:<from>-<to>', '--reference=HEAD',
   '--patch-b=generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs',
   '--out=generator/tests/artifacts/improve-generating-v5/evidence/T13a/admit-<b>.jsonl')` (`HEAD` is the entry
   commit: nothing is committed during the task); then the family `ADMIT-T13a-stat` (file-only):
   `node generator/tests/artifacts/improve-generating-v5/tools/admission.cjs --in=generator/tests/artifacts/improve-generating-v5/evidence/T13a`
   saved with `NORM` as `admission.txt`.
7. Write `H/evidence/T13a/admission.md`: the entry commit, the candidate's SHA-256, every slot's four `readyMs`
   and `cpuMs`, the verdict line, and the request for the pack author's ruling ("admitted" or "not built").

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=e` | candidate applies at the entry commit | the candidate, its pinned SHA-256, a child at the commit of `entry.txt` | the child exits 0; `commit` and `patchSha` as step 5 |
| same | admission rule | built-in lines | `ADMITTED`, `NOT BUILT`, `INCOMPLETE` as step 5 |
| `admit-*.jsonl` | every pilot slot | killer/hell2 pilot slots 1 to 5 | four executions each, equal `puzzleSha` (the candidate must not change a puzzle), `outcome: 'ok'` |

## Documentation

`docs/improve-generating/harness.md`, section "Admission": the options of step 3, the rule of step 4, the commands
of step 6. No guide or design change (nothing in production changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=e` (family `SELFTEST-T13a`, file-only) | `Q:\git\sudoku` | `selftest e ok` | 2 min |
| the `ADMIT-T13a` blocks of step 6 | `Q:\git\sudoku` | `exit=0` each | 540 s each |
| `admission.cjs` (`ADMIT-T13a-stat`) | `Q:\git\sudoku` | `ADMITTED` or `NOT BUILT` | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before the first `ADMIT-T13a` block if the campaign manifest is not approved or the block exceeds the
  remaining allowance.
- Stop and report if a slot has two `puzzleSha` values (the candidate changed a puzzle): that is a defect of the
  candidate, not an admission result.
- **Stop at the end** with `admission.md` for the pack author's ruling; T13b starts only on "admitted". On "not
  built" the orchestrator records it (check-list section 6) and T13b is skipped.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T13a-B01 | The N4 decision rests on a measured, complete admission on the current source | `admission.txt`, the ruling | `H/evidence/T13a/admission.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T13a-T01 | The candidate contains the complete journal design (construction and adjacency) | review of `n4-journal.cjs` against step 2a | the file |
| T13a-T02 | No production file changes | `GUARD-HEAD` | the guard output |
| T13a-T03 | Every locked command inside the family `ADMIT-T13a` | `runs.txt` | `H/evidence/T13a/runs.txt` |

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
| Start, end, duration | 2026-11-28 07:54 to 08:08 +07:00, 14 min (developer's own: 07:53:35 to 08:03:07) |
| Waiting for rulings | about 4 min (pack author's admission ruling) |
| Agent id, model | `0a2f7822-954b-46cd-8ce6-43a9afd4f8fe`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 58 calls; 7,099,003 input, 53,211 output, 6,930,563 cache-read |
| AI credits | 164.62 |
| Questions and rulings | No `QUESTION:`. Admission ruling by SA-Opus: N4 NOT BUILT (`ADMIT-T13a-stat` `NOT BUILT wall=1.049 cpu=1.007` over the five `pilot:killer/hell2` slots; rule wall >= 1.15 and CPU >= 1.0; all 20 executions ok, puzzles equal in every slot); T13b skipped, plan and N-13 updated in `55fc169d`. Deviations accepted: `runs.txt` rebuilt in order from the printed lines (the helper prints with `Write-Host`; capture rule added to check-list 4.4), two stricter checks in `admission.cjs`, a third self-test case |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 15 paths`; `VERIFY-T13a-SELFTEST-T13a` `selftest e ok`; `VERIFY-T13a-ADMIT-T13a-stat` reproduces `NOT BUILT wall=1.049 cpu=1.007`; no app file changed, so no quick set; FMT ok |
| Commit | the commit "improve-generating-v5 T13a: N4 admission measurement (not built)" |
| Issues and named items | N-13 (N4 not built; T13b skipped; T14a starts from this commit). Allowance: ADMIT-T13a 141.8 s of 950 |
