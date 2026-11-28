# T22a: Qualification manifest

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.9, §8.3, §6.2 T-14 (Q-IG5-4 (a); IG-S-D4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T21 |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1 h, machine none (no generation; ends with a stop for the owner's approval) |

## Goal

Price, before anything runs, the one complete requalification of the unchanged protocol on the final source, cell by
cell, so the owner approves a known cost and every command fits the machine's limits.

## Authority and fixed points

- Plan §4.9: one complete current-source run of the unchanged protocol (`qualify.js`, 135 cells, `--jobs=4`, the
  120 s guard, complete cohorts) after the closure of every approved change (T18 and T20 of the plan: T18a, T18b,
  T20a and T20b here; no admitted item or pilot precedes it, Q-IG5-10 (b)), in supported per-cell invocations under
  its own priced manifest, merged with the existing
  merger without changing its protocol; MS18c's
  about 2.8 hours is context, not a bound. §8.3: no command whose admitted bound exceeds the remaining allowance; a
  command that cannot fit is held for a QUESTION. IG-S-D4 (difficulty-v3's qualification unchanged).
- Must not change: `generator/tests/qualify.js`, its options, its seeds or its protocol; any production file.

## Scope

- **Create:** `H/tools/build-qualification-manifest.cjs`, `H/manifests/qualification.json`, `H/evidence/T22a/`.
- **Change:** `H/tools/validate-manifests.cjs` (reads `qualification.json` too, step 2), `H/selftest.cjs` (part
  `l`), `docs/improve-generating/harness.md` (section "Qualification").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/tools/build-qualification-manifest.cjs,generator/tests/artifacts/improve-generating-v5/manifests/qualification.json,generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T22a/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/manual generator/tests/fixtures generator/tests/qualify.js player docs/difficulty-v3 USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md`
  → empty.

## Steps

1. `build-qualification-manifest.cjs` reads `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json` and
   writes `qualification.json`: `{ schema: 'ig5-manifest-2', kind: 'qualification', identity, commandCeilingSeconds:
   540, families: [ ... ], totalBoundSeconds, approval: null }`.
   - `identity` uses exactly the file sets and byte rules of `generator/tests/qualify.js`: `sourceBaseCommit` = `git
     rev-parse HEAD` (full); `engine` = `{ sources, commit, dirty }` with `sources` = the first 16 hex digits of the
     SHA-256 over the bytes, as read, of the files of `SOURCE_FILES` in `generator/tests/node-runner.js` (the
     entries not under `js/ui/` or `js/worker/` that exist, relative to `generator/`; `qualify.js:174-181`,
     `:259-264`), `commit` = `git rev-parse --short HEAD`, `dirty` = `git status --porcelain` not empty
     (`:266-277`); `qualifierHash` = the SHA-256 of the bytes of `generator/tests/qualify.js`, a NUL, the bytes of
     `generator/tests/fixtures/qualification-records.js`, a NUL (`:279-287`); `attemptPolicy` = `{ function:
     'SG.digger.defaultMaxAttempts', explicitMaxAttempts: false, sources: { 'js/engine/digger.js',
     'js/engine/pipeline.js', 'js/variants/registry.js': the SHA-256 hex of each file's bytes } }` (`:289-300`);
     `ratingVersion` = `SG.difficulty.RATING_VERSION` of the tree (loaded with `H/lib/load.cjs`, nothing generated);
     `protocol` = `{ jobs: 4, earlyStop: true, quiet: true }`.
   - One family per cell, in the record's cell order: `{ id: 'Q-<variant>-<level>', task: 'T22b', what: 'qualify
     <variant>/<level>', locked: true, cwd: 'Q:\\git\\sudoku\\generator', conditional: null, invocations: [ { label:
     'IG5-T22b-<variant>-<level>', argv: ['tests/qualify.js', '--variant=<variant>', '--level=<level>', '--jobs=4',
     '--quiet', '--json=tests/artifacts/improve-generating-v5/evidence/T22b/cells/<variant>-<level>.json'],
     allowExit1: false, out: <that file>, exitCodes: [0] } ], outputPattern: 'exit=0', measuredUnitSeconds: <sum of
     the cell's request ms / 4 / 1000, three decimals>, boundSecondsPerInvocation: <min(540, ceil(measuredUnitSeconds
     * 1.5 + 30))>, aggregateBoundSeconds: <the same> }`, then a family `Q-merge` (not locked, file-only, `cwd`
     `Q:\\git\\sudoku\\generator`: `argv`
     `['tests/qualify.js', '--merge=tests/artifacts/improve-generating-v5/evidence/T22b/cells', '--jobs=4',
     '--json=tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json',
     '--markdown=tests/artifacts/improve-generating-v5/evidence/T22b/qualification.md']`, `measuredUnitSeconds:
     null`, `boundSecondsPerInvocation` and `aggregateBoundSeconds` 300), then two file-only families (not locked,
     `cwd` `Q:\\git\\sudoku`, `exitCodes: [0]`, `outputPattern: 'IDENTITY MATCH'`, `measuredUnitSeconds: null`,
     `boundSecondsPerInvocation: 60`, `aggregateBoundSeconds` 60 times the invocations): `Q-identity` (task T22b,
     two invocations, before the first cell and before the merge; aggregate 120) and `Q-verify` (task
     `orchestrator`, one invocation, the orchestrator's verification; aggregate 60), each invocation with
     `argv` `['generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs',
     '--manifest=generator/tests/artifacts/improve-generating-v5/manifests/qualification.json']`. `totalBoundSeconds`
     is the sum. Every cell whose `ceil(measuredUnitSeconds * 1.5 + 30)` exceeds 450 is listed in
     `H/evidence/T22a/over-450.txt`.
   - Ruling of 2026-11-28 (pack-author review): every `out` is the repository path of its file, as in every manifest
     (`docs/improve-generating/harness.md`, the family shape: "`out` as a repository path"), while the `argv` stay
     relative to `cwd`. A cell's `out` is
     `generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/<variant>-<level>.json`; the `out` of `Q-merge`
     is `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json;
     generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.md` (one string, joined by `; `). Fix
     the builder, run it once more (the file is not approved yet), then `validate-manifests.cjs`, `selftest.cjs
     --part=l`, `FMT`, `SCOPE` and `GUARD-HEAD`; the bounds and the total stay as they are. In `harness.md`,
     "Qualification", the table says "(`argv` paths relative to `generator/`; `out` as a repository path)".
2. `validate-manifests.cjs` gains `qualification.json` (when it exists): the manifest rules of T01 step 5, an
   `identity` with the fields of step 1, and: 135 cell families, `Q-merge`, `Q-identity` and `Q-verify` (138
   families); every `argv` whose first element is `tests/qualify.js` uses only options of the header of `qualify.js`
   (`:9-11`: `--variant`, `--level`, `--jobs`, `--json`, `--markdown`, `--quiet`, `--merge`).
3. `H/selftest.cjs --part=l` (file-only): `qualification manifest` (the builder in memory: 138 families; the bound
   rule of step 1 on two built-in cells; `identity.engine.sources` equal to the value computed by the rule of step 1
   on a built-in file list of two files). It prints `selftest l ok`.
4. `H/evidence/T22a/report.md`: the identity, the total bound, the ten largest cells, the content of `over-450.txt`,
   and the request for the owner's approval.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=l` | `qualification manifest` | the builder in memory | 138 families; the bound rule of step 1 on two built-in cells; the source identity rule on two built-in files |

## Documentation

`docs/improve-generating/harness.md`, section "Qualification" (the manifest rule, the identity of step 1). No guide
change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/tools/build-qualification-manifest.cjs` | `Q:\git\sudoku` | `qualification.json` written | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs` | `Q:\git\sudoku` | `manifests ok` | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=l` (`SELFTEST-T22a`, file-only) | `Q:\git\sudoku` | `selftest l ok` | 2 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- When `over-450.txt` is not empty, send a `QUESTION:` (those cells cannot be admitted under the 540 s ceiling by one
  invocation and `qualify.js` has no seed range); do not split a cell on your own.
- **Stop at the end** for the owner's approval of `qualification.json` (check-list 4.5); nothing runs here. Before the
  manifest is frozen, the orchestrator records in this task's execution log that every separately approved
  implementation item is closed or explicitly deferred (an admission ruling of T14c alone is not an implemented
  change).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T22a-B01 | The owner approves a priced, complete requalification before it runs | `report.md` with the total bound | `H/evidence/T22a/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T22a-T01 | 135 cells, the unchanged protocol, per-cell invocations within 540 s, one merge, the two identity checks and the orchestrator's verification; the identity by the qualifier's own rules | the self-test; step 2 | `H/manifests/qualification.json` |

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
| Start, end, duration | 2026-11-28 17:05 +07:00 → 17:43 +07:00, 38 min (developer reported 17:04:32–17:09:32, fix round 17:24–17:26, report sync 17:40) |
| Waiting for rulings | about 30 min (SA-Opus pack-author review and SA-Astra checks, 17:10–17:40) |
| Agent id, model | `097f2300-876c-4a65-a3dd-fab21c0ca3fb`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 41 calls; 4,625,135 input, 46,032 output, 4,200,264 cache-read |
| AI credits | 194.25 |
| Questions and rulings | No QUESTION. Pack-author review (9630c03c): every out must be a repository path (fix the builder, rebuild once); other deviations, identity, bound rule and totals accepted. Owner questions Q-IG5-11 (Hell 1 route) and Q-IG5-12 (approve qualification.json) written by SA-Opus, checked by SA-Astra (f0094bf6) |
| Fix rounds | 1 (repository-relative out paths; report identity synced to the rebuilt manifest) |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 9 paths`; `VERIFY-T22a-BUILD-T22a` `manifests ok`; `VERIFY-T22a-SELFTEST-T22a` `selftest l ok`; identity sourceBaseCommit 9630c03c, sources 4400c6feff29f8f7, qualifierHash c0ef0d25…fd77, ratingVersion 3; 0 out paths relative to generator/; FMT ok. Orchestrator slip: one extra builder run (passed --help, which the builder ignores) before the fix; deterministic, identity unchanged |
| Commit | the commit "improve-generating-v5 T22a: Qualification manifest" |
| Issues and named items | Manifest awaits the owner approval (Q-IG5-12, approval null). Separately approved items before the freeze: N1 merged by exception (Q-IG5-7), N3 not merged (Q-IG5-8), N4 not built (T13a), no pilots (Q-IG5-10 b), none admitted by T14c; all closed or deferred. Risk named in Q-IG5-12: 54 cells stopped early in MS18c; T22b budget gate (f0094bf6). check-identity.cjs is T22b's |
