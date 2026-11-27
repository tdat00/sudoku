# T03b: Campaign manifest draft

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §8.3, §4.3 (Q-IG5-1 (a); IG-S-D2, IG-S-D5 as amended) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T03a |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine none (file-only; ends with a stop for the pack author's pricing and the owner's approval) |

## Goal

Enumerate, before any kernel work, every command that tasks T04 to T23 will run on the machine or as a file-only
check, literally and invocation by invocation, with the unit costs measured so far, so that the pack author can
price it and the owner can approve one complete, finite campaign.

## Authority and fixed points

- Plan §8.3 (the campaign is priced after the harness exists and approved before T04; no command whose bound exceeds
  the remaining allowance; a command that cannot fit is held for a `QUESTION:`), check-list 4.5 (the enumeration
  rule), §4.3 (cohorts, extension slots). The requalification has its own manifest (T22a) and is not listed here.
- Must not change: any production file, suite or fixture, the foundation manifest, the harness files of T02a to T03a.

## Scope

- **Create:** `H/tools/build-campaign.cjs`, `H/manifests/campaign.json` (draft, `approval: null`), `H/evidence/T03b/`.
- **Change:** `H/tools/validate-manifests.cjs` (the campaign checks of step 3), `docs/improve-generating/harness.md`
  (section "Campaign").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/tools/build-campaign.cjs,generator/tests/artifacts/improve-generating-v5/manifests/campaign.json,generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T03b/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests/foundation.json generator/tests/artifacts/improve-generating-v5/manifests/corpus.json generator/tests/artifacts/improve-generating-v5/manifests/kernels.json generator/tests/artifacts/improve-generating-v5/manifests/confirm-seeds.json generator/tests/artifacts/improve-generating-v5/manifests/diagnostic-seeds.json generator/tests/artifacts/improve-generating-v5/manifests/boundary-cases.json`
  → empty.

## Steps

1. `build-campaign.cjs` writes `campaign.json`: `{ schema: 'ig5-manifest-2', kind: 'campaign', base: <git rev-parse
   HEAD>, commandCeilingSeconds: 540, families: [...], totalBoundSeconds: null, approval: null }`; a family has the
   shape of T01 step 6 (`id`, `task`, `what`, `locked`, `cwd`, `conditional`, `invocations` with `label`, `argv`,
   `allowExit1`, `out`, `exitCodes`, then `outputPattern`, `measuredUnitSeconds`, `boundSecondsPerInvocation: null`,
   `aggregateBoundSeconds: null`). `argv` is literal: every `<k>`, `<t>`, `<variant>` and block is written out;
   `--reference=HEAD` and `--source=HEAD` stay literal (check-list 4.6). `measuredUnitSeconds` is the largest
   observed seconds of that kind of command in the `runs.txt` of `H/evidence/T02b`, `T02c` and `T03a`, or null. The
   pack author fills the bounds, except those of the quick families, which step 2 fixes.
2. Families, in task order (`L` locked, `F` file-only, `Q` a quick-set family, not locked). `E0
   tasks` = T04, T05, T06, T07, T08, T09a, T09b, T10a, T10b, T10c, T11, T12, T13b, T14a, T15; `H520 tasks` = the E0
   tasks and T16, T17a, T17b, T18a, T19a, T19b; `QUICK tasks` = T04 to T12 (with T10a, T10b, T10c), T13b, T14a, T15,
   T16, T17a, T17b, T18a, T18b, T19a, T19b, T20a, T20b, T23.
   - `E0-<t>` for each E0 task (L, 6: `record.cjs --mode=e0 --source=tree --shard=<k>/6
     --out=generator/tests/artifacts/improve-generating-v5/evidence/<t>/e0/e0-<k>.json`) and `E0-<t>-cmp` (F, 1:
     `compare.cjs --mode=e0` against `baseline/e0` with
     `--difference=generator/tests/artifacts/improve-generating-v5/evidence/<t>/difference-e0.json`, exit 0 or 1);
     `E0-T19a` (L, 6, with `--checkpoints`), `E0-T19b` (L, 6), each with its `-cmp` (F, against `baseline/e0-v2`,
     with the same `--difference` form).
   - `H520-<t>` for each H520 task (L, 26: `tests/perf.js --hash-key=<key> --hash-record=...` from `generator/`, as
     check-list 4.7) and `H520-<t>-merge` (F, 1: `tests/perf.js --hash-merge=<dir> --check-hashes`; exit 0, for
     T18a exit 0 or 1).
   - `WINDOW-<t>` for each E0 task, T19a and T19b (`<m>` = `e0`) and for T16 and T18a (`<m>` = `e1`): L, exactly two
     invocations, labels `IG5-<t>-window-a` and `IG5-<t>-window-b`, `argv`
     `['generator/tests/artifacts/improve-generating-v5/record.cjs',
     '--window-from=generator/tests/artifacts/improve-generating-v5/evidence/<t>/difference-<m>.json', '--arm=a',
     '--out=generator/tests/artifacts/improve-generating-v5/evidence/<t>/window-a.json']` and the same with
     `'--arm=b'` and `window-b.json`, exit 0; `conditional: 'only when the descriptor difference-<m>.json of <t> has
     eligible: true'`. The descriptor's path is fixed here; its content comes from the task's own comparison, so the
     approved manifest is never edited after a result.
   - Quick families, from `.github/scripts/generator-quick.json` as it is at `HEAD` (its SHA-256 written in the
     family's `what` text): for each QUICK task, `QUICK-G-<t>` (Q, `cwd` `Q:\\git\\sudoku\\generator`, one
     invocation per shard in file order, groups then shards, eight at `372112c8`: `argv` `['tests/node-runner.js',
     '--suite=' + shard.suites.join(',')]`, exit 0, `outputPattern` `'0 failed'`, `measuredUnitSeconds` the largest
     shard `measuredSeconds` (228.1), `boundSecondsPerInvocation` the largest shard `projectionSeconds` (350),
     `aggregateBoundSeconds` the sum of the shards' `projectionSeconds` (910)) and `QUICK-P-<t>` (Q, `cwd`
     `Q:\\git\\sudoku\\player`, one invocation `['tests/node-runner.js']`, exit 0, `'0 failed'`,
     `measuredUnitSeconds` 118.3 and both bounds 190: the `player` entry of the same file).
   - Verification families, task `orchestrator`, for each task of this campaign. For each file-only (`F`) family of
     the task in this list, called `<F>` here: first leave out the writer invocations (every invocation of
     `PROFILE-LIST-T14b`, `REPORT-T14c`, `DIAG-T21-summary` and of the file-only part of `REFRESH-T18b`, and the
     first invocation of `REBASE-T18a` and of `BUILD-T22a`); when at least one invocation remains, the family
     `VERIFY-<t>-<F>` (F) holds literal copies of the remaining invocations with `<F>`'s `cwd`, `conditional`,
     `argv`, `exitCodes` and `outputPattern`, `boundSecondsPerInvocation` equal to `<F>`'s and an
     `aggregateBoundSeconds` priced for the retained invocations only (at most their count times that bound); when
     none remains, no family. For example T04 gets `VERIFY-T04-E0-T04-cmp` (`cwd` `Q:\\git\\sudoku`),
     `VERIFY-T04-H520-T04-merge` (`cwd` `Q:\\git\\sudoku\\generator`) and `VERIFY-T04-KGATE-N1-stats`, and T20a,
     which has no file-only family, gets none. For a QUICK task also `VERIFY-G-<t>` and `VERIFY-P-<t>`, literal
     copies of `QUICK-G-<t>` and `QUICK-P-<t>`. A verification family never contains a locked command.
   - `PIN-T04`, `PIN-T08` (L, 1 each: `generator/tests/artifacts/improve-generating-v5/evidence/<t>/pin.cjs
     --source=HEAD --out=generator/tests/artifacts/improve-generating-v5/evidence/<t>/pinned.json`); `BYTES-T10b` (L, 1:
     `generator/tests/artifacts/improve-generating-v5/evidence/T10b/bytes.cjs`).
   - `BND-T04` (`--families=fish`), `BND-T05` (`leftovers`), `BND-T08` (`als`), `BND-T13b` (`chain`) (L, 1 each,
     `boundary.cjs --reference=372112c8 --out=generator/tests/artifacts/improve-generating-v5/evidence/<t>/boundary.json`, exit 0).
   - `KGATE-N1` (T04), `KGATE-N2` (T05), `KGATE-N6` (T07), `KGATE-N3` (T08), `KGATE-N4` (T13b): the initial `PLAIN`
     blocks (targets slots 1 to 10, controls 1 to 5, `--reference=HEAD`) in blocks of at most 10 slots whose
     projection (4 executions per slot at the MS18c p95 `ms` of the cell, plus 10 s per slot for its four process
     starts and the reference's load from git) is at most 450 s, filled greedily in slot order (ruling on T03b, so
     that no block can reach the 540 s ceiling: blocks sized at the p50 would exceed it with a probability up to 85%
     by a bootstrap of the MS18c times, `docs/improve-generating/evidence/sa-opus/campaign-pricing.md`);
     `KGATE-<K>-ext` (conditional: only on `EXTEND`, only for the named cells, slots 11 to 20); `KGATE-<K>-stats` (F,
     1 or 2: `stats.cjs`, exit 0, 1 or 2).
   - `SELFTEST-<t>` (F, 1 each): T13a `--part=e`, T13b `--part=f`, T14b `--part=g`, T14c `--part=h`, T16 `--part=i`,
     T19a `--part=j`, T21 `--part=k`, T22a `--part=l`; `BUILD-T22a` (F, 2: `tools/build-qualification-manifest.cjs`
     and `tools/validate-manifests.cjs`, exit 0).
   - `ADMIT-T13a` (L, the five `pilot:killer/hell2` slots in blocks as `KGATE`, `--pilot --reference=HEAD
     --patch-b=...`), `ADMIT-T13a-stat` (F, `tools/admission.cjs`).
   - `ADOPTED-T13b` (F, `evidence/T13b/adopted.cjs`). The families of T13b are marked `conditional: 'only when the
     T13a ruling is admitted'`.
   - `PROFILE-LIST-T14b` (F, `tools/build-profile-list.cjs`), `PROFILE-T14b` (L, at most 6 blocks of `profile.cjs`);
     `REPORT-T14c` (F, `tools/admission-report.cjs`).
   - `E1-T16` (L, 6: `record.cjs --mode=e1 --source=tree --generator-version=2 --soundness --shard=<k>/6
     --out=generator/tests/artifacts/improve-generating-v5/evidence/T16/e1/e1-<k>.json`, the verification solves
     inside these runs), `E1-T16-cmp` (F, with
     `--difference=generator/tests/artifacts/improve-generating-v5/evidence/T16/difference-e1.json`) and
     `E1-T16-soundness` (F).
   - `CENSUS-T17a` (L, 13: `census.cjs --variant=<v> --a=372112c8 --b=tree --tail-b=luby --out=...`, expected
     21,978 fork pairs and 3,969 model pairs in sum); `SAV11-T17b` (L, 1: `sav11.cjs --generator-version=2
     --out=...`).
   - `E1-T18a` (L, 6: `record.cjs --mode=e1 --source=tree --shard=<k>/6
     --out=generator/tests/artifacts/improve-generating-v5/evidence/T18a/e1/e1-<k>.json`, default options),
     `E1-T18a-cmp` (F, with
     `--difference=generator/tests/artifacts/improve-generating-v5/evidence/T18a/difference-e1.json`), `SAV11-T18a`
     (L, 1), `REBASE-T18a` (F, 2: `tools/rebaseline.cjs`, then the E0 self-comparison of the new baseline,
     `compare.cjs --mode=e0 --a=generator/tests/artifacts/improve-generating-v5/baseline/e0-v2
     --b=generator/tests/artifacts/improve-generating-v5/baseline/e0-v2
     --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json`, exit 0), `ARTIFACT-CHECK-T18a` (L,
     19 from `generator/`, each with `-AllowExit1`, exit 0 or 1: the five `replay-fixtures.js --ids=<id> --check`,
     G09 to G13, and the fourteen `replay-goldens.js --ids=<id> --check`, G01 to G14).
   - `REFRESH-T18b` (conditional: only the artifacts of `tasks/improve-generating-v5/T18-artifact-list.md`): L, the
     five `replay-fixtures.js --ids=<id> --record=...` and the fourteen `replay-goldens.js --ids=<id> --record=...`;
     F, the two `--merge=<dir> --write`, `perf.js --hash-merge=... --update-hashes` and the hash check.
   - `DIAG-T21` (L, 5 blocks of three slots, `hell1-diag.cjs --slots=<from>-<to> --out=...`, with the analysis
     budgets of T21 step 3: 140,000 ms per block, 10,000 ms per floor check), `DIAG-T21-summary` (F,
     `tools/hell1-summary.cjs`).
   - `IDENTITY-T23` (F, 1: `tools/check-identity.cjs --print`, exit 0; the tool is created by T22b and gains
     `--print` in T23).
3. `validate-manifests.cjs` gains `campaign.json`: the manifest rules of T01 step 5 (bounds may be null while
   `approval` is null), every family of step 2 present (by `id`), every locked `argv` naming a script that exists or
   that its task creates (as step 2 names it), every conditional family with a non-empty `conditional` text, every
   `QUICK-G` family with one invocation per shard of `generator-quick.json` in file order and the bounds of step 2,
   every `WINDOW` family with exactly the two invocations of step 2, and the verification families: every
   `VERIFY-<t>-<F>` names an existing file-only family `<F>` of task `<t>`, holds exactly `<F>`'s non-writer
   invocations as literal copies with `<F>`'s `cwd`, `conditional`, `exitCodes` and `boundSecondsPerInvocation`, and
   is never empty; every eligible `<F>` has its `VERIFY-<t>-<F>`; `VERIFY-G-<t>` and `VERIFY-P-<t>` copy the quick
   families exactly; no verification family holds a locked invocation.
4. Run (file-only): `node generator/tests/artifacts/improve-generating-v5/tools/build-campaign.cjs --selftest`
   (it builds the families of T04 and T20a in memory and prints `campaign selftest ok` only when T04 gets
   `VERIFY-T04-E0-T04-cmp` with `cwd` `Q:\\git\\sudoku`, `VERIFY-T04-H520-T04-merge` with `cwd`
   `Q:\\git\\sudoku\\generator` and `VERIFY-T04-KGATE-N1-stats`, each with its source family's `argv`, and T20a gets
   no `VERIFY-T20a-*` family but `VERIFY-G-T20a` and `VERIFY-P-T20a`), then `node
   generator/tests/artifacts/improve-generating-v5/tools/build-campaign.cjs` and `node
   generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs`; write `H/evidence/T03b/report.md`
   with the families, their invocation counts and the measured unit costs, for the pack author's pricing.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `build-campaign.cjs --selftest` | `two working folders`; `quick-only task` | the families of T04 and T20a, built in memory | T04's three verification families with their own `cwd`; no file-only verification family for T20a, only `VERIFY-G-T20a` and `VERIFY-P-T20a` |
| `validate-manifests.cjs` | campaign draft | `campaign.json` | `manifests ok`; every family of step 2 present |
| same (`--selftest`) | a placeholder left in an `argv`; a missing family; a conditional family without its condition; a `QUICK-G` family with seven shards; a `WINDOW` family with a third invocation; a verification family holding a locked invocation; an empty `VERIFY-<t>-<F>`; a `VERIFY-<t>-<F>` whose `cwd` differs from `<F>`'s | built-in damaged copies | each rejected |

## Documentation

`docs/improve-generating/harness.md`, "Campaign": the family list of step 2 and the rule that only the approved
manifest admits a run.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| the three commands of step 4 | `Q:\git\sudoku` | `campaign selftest ok`; `campaign.json` written; `manifests ok` | 2 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs --selftest` | `Q:\git\sudoku` | `selftest ok` | 1 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- **Stop at the end**: the pack author prices `campaign.json` (bounds per invocation and per family, the total) and
  freezes it; the owner approves it; T04 does not start before.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03b-B01 | The owner can approve one complete, enumerated campaign before any kernel work | `report.md`; `campaign.json` | `H/manifests/campaign.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T03b-T01 | Every family of step 2 with literal commands, counts and exit codes; conditions stated | `validate-manifests.cjs` and `--selftest` | `H/evidence/T03b/validate.txt` |
| T03b-T02 | One verification family per eligible file-only family, each with its source's working folder, condition and per-invocation bound; none empty; quick-only tasks get only the quick copies | `build-campaign.cjs --selftest`; the validator | `H/evidence/T03b/validate.txt` |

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
| Start, end, duration | 2026-11-27 13:36 to 14:25 +07:00, 49 min (developer's own: 13:34:27 to 13:48:15, then the ruling fix to about 14:20) |
| Waiting for rulings | about 15 min (13:49 to 14:04, the pack author's pricing found the block-size defect) |
| Agent id, model | `f6b16a68-d184-4890-b805-2c67718df5c2`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 85 calls; 16,603,319 input, 124,280 output, 16,057,005 cache-read |
| AI credits | 421.42 |
| Questions and rulings | No `QUESTION:`. SA-Opus accepted readings 1, 2, 3, 5 to 10, both deviations and the named items; changed reading 4 and the kernel block rule (blocks sized at the cell's MS18c p95 plus 10 s per slot, `PROFILE_BLOCK_MS` 150000), because p50 blocks risked the 540 s kill (bootstrap 85 % greaterThan/nightmare 1-8). T03b step 2, T14b step 4 and check-list 4.5 amended in the commit before this one |
| Fix rounds | 1 (builder rule; rebuilt to 306 families, 1,474 invocations, 887 locked) |
| Gates re-run by the orchestrator | `price-campaign.cjs --write` (pack author's script) gives `totalBoundSeconds 150490`; `manifests ok`; validator `selftest ok`; `campaign selftest ok`; `format ok: 163 files`; approval null |
| Commit | the commit "improve-generating-v5 T03b: campaign manifest draft, priced" |
| Issues and named items | The owner's approval of `campaign.json` (Q-IG5-6) is needed before T04 |
