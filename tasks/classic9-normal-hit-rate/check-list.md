# classic9-normal-hit-rate: check-list

## 1. Header

| Item | Value |
|---|---|
| Feature | classic9-normal-hit-rate: classic9 Normal hit rate (S-AV14) |
| Plan | [docs/classic9-normal-hit-rate/plan.md](../../docs/classic9-normal-hit-rate/plan.md), Final at `009920c3`, amended on 2026-11-30 (N4, Q-c9n-pub-1, Q-c9n-pub-2, Q-c9n-pub-3, D11-D14, B6, T11, T12, P5, N13 to N16: task T06); the amendment of ruling T06-SP2 is Final once SA-Astra accepts it; joint report [report.md](../../docs/classic9-normal-hit-rate/report.md) |
| Repository, branch, base | `Q:\git\sudoku` (GitHub `tdat00/sudoku`), branch `fix/classic9-normal-hit-rate`, base `009920c3` (code base `78153fcb`: `git diff --stat 78153fcb 009920c3 -- core generator player` is empty) |
| Owner answers | Q-c9n-1 (a) every level and variant, generator version 3; Q-c9n-2 (a) the common checks, the full 135-cell requalification and the targeted 7-cell GP check (Discord 1576511196423655525); break the tasks, then implement (Discord 1576515706231726252); N4, publish the three gained levels, then push the branch and open a pull request without merging (Discord 1576762537700106342, 2026-11-30: task T06, plan amendment of 2026-11-30); Q-c9n-pub-1 (a), the 17 newly registered manual tests run once in `MANUAL-T06` before T06 is accepted, with the approval of its amendment `MA` (7 invocations, bound 365 s) (Discord 1576794152044208269, 2026-11-30 09:57 +07:00); after `MANUAL-T06` and ruling T06-SP2, Q-c9n-pub-2 (a), Jigsaw 9 Expert is withheld like Killer Hard and Expert, and Q-c9n-pub-3 (a), the CV6 budgets of Diagonal X Easy and Wordoku Normal take their §9.1 targets, without a re-run (Discord 1576826681115676864, 2026-11-30 12:06 +07:00) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5), one task at a time, serially |
| Orchestrator | the main session: relays questions and rulings verbatim, re-runs the gates, fills the execution logs, commits one task per commit |

`O` is `docs/classic9-normal-hit-rate/evidence/sa-opus/` and `E` is `docs/classic9-normal-hit-rate/evidence/sa-astra/`
(the architects' evidence: read-only for every task). `M` is the run manifest
`docs/classic9-normal-hit-rate/manifest/run-manifest.json` that T01 writes. `MA` is its amendment for T06,
`docs/classic9-normal-hit-rate/manifest/amendment-t06/run-manifest.json` (the family `MANUAL-T06`; built by
`O/pack-tools/build-amendment-t06.cjs`, approved by the owner's answer to Q-c9n-pub-1).

## 2. Index

Execution order; every task starts only when the one before it is committed.

- [x] T01 Priced run manifest (depends on: the Final plan at `009920c3` and the pack-input commit of check-list 4.3)
- [x] T02a Swap rule staged under generator version 3, with its focused tests (depends on: T01 and the owner's approval recorded in `M`)
- [x] T02b Generator version 3: activation, pins, documents and artefact refresh (depends on: T02a)
- [x] T03 Heavy validation: the difficulty suite, the manual selections and the targeted GP check (depends on: T02b)
- [x] T04 Requalification of the 135 cells (depends on: T03, and the pack-author ruling on any T03 failure)
- [x] T05 Closure of S-AV14 (depends on: T04 and the owner's decision on every lost verdict of T04)
- [x] T06 Publish two gained levels (depends on: T05 at `1d32d05c`, the owner's decision N4, the owner's answer (a) to Q-c9n-pub-1 with the approval recorded in `MA`, SA-Astra's re-review of the package, and the pack-input commit of the amendment of 2026-11-30; plan P5. Resumed after stop point SP-2: ruling T06-SP2, the owner's answers (a) to Q-c9n-pub-2 and Q-c9n-pub-3, SA-Astra's review of the amendment, its commit and the resume ruling T06-SP2-R)

## 3. Traceability matrix

Every item of the plan (sections 1 to 10 at `009920c3`) and where it is done or routed.

| Plan item | Content | Task or named item |
|---|---|---|
| §1 Goal | Normal exact far more often, S-AV14 closed with evidence | T02a, T02b (the fix), T03 (B1), T05 (closure) |
| §2 In: local-search check, every level and variant | the rule of §4.2 in `digger.js` | T02a (staged), T02b (active) |
| §2 In: generator version 3 and the version pins | `pipeline.js`, the tests that pin version 2 | T02b |
| §2 In: focused quick tests; review of quick pins | the cases of §4.6; the pins the activation moves | T02a; T02b (PA-4) |
| §2 In: artefacts through their recorders | `regression.js`, `replay-wire.js`; formal golden check | T02b |
| §2 In: documents | design.md §6.8, the four guides, closure record, the two CI comments | T02a (test counts, §15.2 row), T02b (§6.8, guides, example), T05 (closure, CI comments) |
| §2 In: validation of Q-c9n-2 (a) under a priced manifest | common checks, 135-cell requalification, 7-cell GP | T01 (manifest); T02a, T02b (common checks); T03; T04 |
| §2 Out (rating, exactness, tiers, bands, weights, floors, target policy, attempts, samples, caps, guards, 90 %, budgets; Killer's unit minimum; pure removals as swaps; `core/js` and the Player; `difficultySupport`; full GP; hidden-level work; options not chosen) | not changed | the guards of every task; N1, N2, N5, N9 |
| §3 Current state | the facts of the report | cited by T05 |
| §4.1 `digger.js:1799-1821` | the floor rule of a swap | T02a step 2 (edit A3), T02b step 2 (edit A2: the gate goes) |
| §4.1 `digger.js:385-410` | the helper `swapKeepsFloors` | T02a step 2 |
| §4.1 `digger.js:1654` | the comment of `searchStrategy` | T02b step 2 (edit A3) |
| §4.1 `pipeline.js:30-31` | version 3, `[3]` | T02b step 2 (edit B1; the comment at 63-64 names no number and stays) |
| §4.1 version pins in four test files | `pipeline`, `cache`, `digger`, `export` (and `history`, found by the pre-check) | T02b step 3 (edits C1, C2, D1, E1, F1, G1, G2) |
| §4.1 focused cases in `pipeline.test.js` | the new describe | T02a step 1 |
| §4.1 `regression.js`, `replay-wire.js` | through the recorders, with the change reports | T02b steps 7 to 10 |
| §4.1 `design.md:807, 819` and §6.8 | the rule; version 3 | T02b step 4 (edits J1 to J8) |
| §4.1 `DEVELOPERGUIDE.md:236-238`, `.vn.md:221-222` | version 3 | T02b step 4 (edits K1, L1; the example K2, L2) |
| §4.1 `USERGUIDE.md:101-107`, `.vn.md:105` | version 3 for users | T02b step 4 (edits M1, N1) |
| §4.1 the two workflow comments | S-AV14 closed | T05 step 6 (after the precondition of step 3) |
| §4.1 `closure.md` (new) | the dated closure record | T05 steps 4 and 5 (after the precondition of step 3) |
| §4.2 algorithm and properties (draws, refusal before memo, uniqueness, rating, keeper and checkpoint; caps and counters; log entries; Greater-Than) | the code and the tests | T02a (code, T01 to T05 of its tests), T02b (gate removed); Greater-Than: PA-5 |
| §4.3 no new option, field or export; `work` shape kept | | T02a and T02b guards (no new export, no new text) |
| §4.4 version 3, history, cache, wires and exports | `[3]`, stored entries restore, cache key `g3`, `fromWire` | T02b (pins and the quick sets) |
| §4.4 regression hashes: the 62 keys | 9 combinations | T02b steps 7 and 8 (the exact expected lines and file, PA-3) |
| §4.4 wires: G09's 9 counters and the version fields | | T02b steps 9 and 10 (the exact expected lines and file, PA-3) |
| §4.4 goldens unchanged | formal check | T02b step 11 |
| §4.4 help examples and Player unchanged | | guards of T02b; QS-P |
| §4.5 qualification: 135 cells, unchanged protocol, one merged record; a lost offer blocks | | T04 (with the correctness gate, PA-15) |
| §4.5 GP: 7 cells, 50 runs, strict `p95 < target` | | T03 (family `GP-T03`) |
| §4.6 cases 1 to 4 and 6 | the focused cases | T02a tests S-AV14-T01 to T05 (case 6 also through the pipeline in T02b) |
| §4.6 case 5 (Greater-Than) | unchanged proposals, draws and result | PA-5: T02b wire and hash checks (G11, G12, 40 Greater-Than records) |
| §5.1 Q-c9n-1 (a), Q-c9n-2 (a) | owner decisions | whole pack; T01 |
| §5.2 D1, D2, D3 | cause, the measured rule, record identity | T02a, T02b |
| §5.2 D4 | unchanged definitions | guards of T02a to T04 |
| §5.2 D5 | version 3, `[3]`, no version-2 branch | T02b |
| §5.2 D6 | Killer's unit minimum unchanged | guard (`killer.js` frozen); N1 |
| §5.2 D7 | artefacts only through recorders with change reports | T02b |
| §5.2 D8 | the gate is the 90 % batch plus identity | T02a, T02b (identity), T03 (B1) |
| §5.2 D9 | no new shown text | T02a and T02b guards (`locale.*` frozen) |
| §5.2 D10 | qualification is not GP | T03 (GP), T04 (qualification) |
| §6 B1 | the S-AV14 assertion passes | T03 (`GD-T03` row GD-normal) |
| §6 B2 | the holdout 8000-8099 | T02a (`IDENT-T02a`) |
| §6 B3 | no offered cell lost | T04 |
| §6 B4 | valid, unique, sound; honest warnings | T02a and T02b (`--check` of the batch 7000-7099; the other populations reproduce checked references, PA-2), T03 (GD and the heavy gate, PA-13), T04 (the correctness gate of every cell, PA-15) |
| §6 B5 | the 7 GP cells | T03 |
| §6 T1 | record identity on the four populations | T02a (three direct), T02b (40 qualification inputs; batch again) |
| §6 T2 | the cases fail on the base code and pass on the new one | T02a steps 1 and 2 (red, then green) |
| §6 T3, T4 | caps, counters, allowance; determinism and routes | T02a, T02b (quick sets) |
| §6 T5 | version 3 pins and compatibility | T02b |
| §6 T6, T7 | hashes, wires, goldens | T02b |
| §6 T8, T9 | GD and the manual selections | T03 (every invocation through the heavy gate, PA-13) |
| §6 T10 | both complete quick sets after the refresh | T02b (and T02a, before any refresh) |
| §7 Risks | the mitigations | the stop points of every task |
| §8 P0 | answers, final plan, task pack, priced manifest approved | the pack-input commit (check-list 4.3), T01 and the owner's approval (check-list 4.5) |
| §8 P1 | implementation, identity and artefacts | T02a, T02b (PA-1) |
| §8 P2 | heavy validation | T03 |
| §8 P3 | requalification | T04 |
| §8 P4 | closure | T05 |
| §8 P5 (amendment 2026-11-30) | publication of two of the three gained cells (Jigsaw 9 Expert withheld, Q-c9n-pub-2 (a)) and the run of the 17 newly registered manual tests (Q-c9n-pub-1 (a)) | T06 (steps 1 to 17; `MANUAL-T06` in steps 10 to 12; the amendment of ruling T06-SP2 in step 7a and the resume R1 to R5); then the push and the pull request by the orchestrator (not a task) |
| §9 N1 to N10 | named items | section 6 below |
| §9 N4 (decided 2026-11-30; amended by Q-c9n-pub-2 (a)) | the gained cells: Diagonal X Easy and Wordoku Normal published, Jigsaw 9 Expert withheld | T06 |
| §9 N13, N14 (amendment 2026-11-30) | the newly registered manual tests of the three cells (N13: the CV6 contrasts and the per-level hit rates, unverified until `MANUAL-T06`); the manual `perf` smoke substitution | section 6 below; T06 ran the 17 tests once in `MANUAL-T06` (steps 10 to 12; Q-c9n-pub-1 (a)): 13 passed, 4 numerical failures (ruling T06-SP2), disposed of by Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a) (step 7a: the Jigsaw edits taken back, two budgets aligned, the contrasts back to seven: S21, S22, S24); N14 kept (Frozen `perf.test.js`) |
| §9 N15, N16 (ruling T06-SP2, 2026-11-30) | the existing manual tests whose input the publication widens (N15); Jigsaw 9 Expert withheld (N16) | section 6 below; N15: the pack author's replay (`O/t06-sp2/`), the tests at the next heavy-tier run; N16: T06 step 7a (S1 to S39) |
| §2 In: publication (amendment 2026-11-30) | support lists, §9.1 targets, quick assertions, the manual suites' published lists and the Wordoku refusal (G2), the published page, documents | T06 steps 2 to 7 (edits A1 to P5 and the table block) and 7a (the amendment edits S1 to S39) |
| §5.1 N4 (amendment 2026-11-30) | owner decision: publish | T06 |
| §5.1 Q-c9n-pub-1 (a), 2026-11-30 | the 17 newly registered manual tests run once in `MANUAL-T06` before T06 acceptance; the amendment `MA` approved (7 invocations, 365 s) | T06 steps 10 to 12, SP-1, SP-2, T06-T06; `MA` (built and approved before the dispatch; check-list 4.3) |
| §5.1 Q-c9n-pub-2 (a), 2026-11-30 | Jigsaw 9 Expert withheld, like Killer Hard and Expert (S-OD7); its two `MANUAL-T06` failures lapse with it | T06 step 7a (every amendment edit except S12 and S13), steps 8, 9 (`--withhold=jigsaw9/expert`), T06-B01, T06-B02, T06-T06 |
| §5.1 Q-c9n-pub-3 (a), 2026-11-30 | the CV6 budgets of Diagonal X Easy (200 → 2185) and Wordoku Normal (250 → 2921) take their §9.1 targets, without a re-run | T06 step 7a (S12, S13 and the 2026-11-30 sentences of S21, S22, S24), T06-T05, T06-T06 |
| §5.2 D11 | the publication rule; two targets (2,185, 2,921), none for the withheld cell | T06 edits D1 to D4, E8 (the test's `ADDED_C9N`), J4 to J8, amended by S3, S4, S8, S16 to S20 |
| §5.2 D12 | retained manual budgets unchanged unless the owner authorizes a change on evidence: authorized for two by Q-c9n-pub-3 (a) | T06 Frozen paths and `hashes-2.txt`; edits J10, K1, L1 amended by S21, S22, S24; S12, S13 |
| §5.2 D13 | no recorder refresh; the validation package of T06 is `MANUAL-T06` of the approved `MA` | T06 steps 10 to 12 (the only locked runs of T06) |
| §5.2 D14 | the manual suites' published lists and the Wordoku refusal (G2); the 17 tests once in `MANUAL-T06`; the `perf` smoke substitution kept | T06 edits F1 (taken back by S2), G1, G2, H1, H2; steps 10 to 12; `perf.test.js` frozen |
| §6 B6 (amendment 2026-11-30, Q-c9n-pub-2 (a)) | the 88 cells of the record minus the withheld Jigsaw 9 Expert: 87 | T06 steps 1 and 9 (`check-support.cjs`, `--withhold=jigsaw9/expert`), the `help` suites; the pull request's screenshots (`O/pr-screenshots.md`) |
| §6 T11 (amendment 2026-11-30) | only the publication changes (12 files; `jigsaw.js` and `jigsaw.test.js` at their entry bytes); quick counts unchanged; identities recorded | T06 steps 8, 13, 14, 15 and `SCOPE`, `GUARD-HEAD` |
| §6 T12 (amendment 2026-11-30, Q-c9n-pub-1 (a)) | the 17 newly registered manual tests once, each with an outcome; correctness failures block acceptance, verified numerical failures disposed of by the owner; nothing changed to obtain a pass | T06 steps 10 to 12, SP-1, SP-2 (ruling T06-SP2; the owner's answers Q-c9n-pub-2 (a), Q-c9n-pub-3 (a)), T06-T06 |
| §10 References | | cited by each task |

## 4. Shared rules

### 4.1 Roles and commits

- The developer does not commit. The orchestrator verifies the gates and commits one task per commit with the message
  `classic9-normal-hit-rate <ID>: <title>` (for example `classic9-normal-hit-rate T02a: Swap rule staged under
  generator version 3, with its focused tests`), with the repository's commit trailers.
- The developer never edits `tasks/` (the task files and this check-list) and never edits the architects' folders
  `O` and `E`, nor `docs/classic9-normal-hit-rate/*.md` other than what a task names.
- A `QUESTION:` goes to the pack author (SA-Opus) through the orchestrator; the developer then waits for the ruling.
  Send a `QUESTION:` when: the task looks wrong or contradicts the code; an ambiguity changes behaviour or a
  contract; a gate fails for a reason the task does not cover; a change is needed outside the scope; a recorded
  decision would change. Never decide such a point yourself.

### 4.2 File conventions

- Every new or changed file: UTF-8 without BOM, CRLF line endings, no trailing whitespace, exactly one final newline.
- JavaScript: 2-space indent, single quotes, semicolons; at most 110 characters per line in `core/js/**` and
  `generator/js/**` (lines the task adds or changes); English comments only where the code is hard to follow; classic
  scripts on `SG` (no `import`, `export` or `require` in `core/js` and `generator/js`).
- No new file in `core/js/**` or `generator/js/**`; no new shown string (plan D9). A task that seems to need one stops
  with a `QUESTION:`.
- When a task changes a path, a command or a number that a guide states, it updates the guide in both languages in
  the same task (`AGENTS.md`).

### 4.3 Test and check commands

**Task entry.** Before T01 is dispatched, the orchestrator commits the accepted pack and every pack-author tool,
expected artefact and pre-check record it names (`O/pack-tools/`, `O/pack-precheck/`, `O/runs.txt`); `009920c3` stays
the production base and that pack-input commit is recorded separately. No developer creates or repairs a missing
pack-author tool: a missing one is a `QUESTION:`. The same holds for T06 (amendment of 2026-11-30): before it is
dispatched, the orchestrator records the owner's approval in `MA` (`O/pack-precheck/t06/option-a/record-approval.ps1`)
and commits the amended pack: the plan, this check-list, T06, `review-2.md`, `response-2.md`, `MA` (its `.json` with the
approval and its `.md`), and every new or changed file under `O` (at this amendment `O/pack-tools/check-support.cjs`,
`O/pack-tools/build-manifest.cjs` (its `rules` export), `O/pack-tools/build-amendment-t06.cjs`, `O/pack-precheck/t06/`
(with `option-a/`), `O/pack-precheck/block-vars.ps1`, `O/pack-precheck/block-vars.txt`, `O/runs.txt` and
`O/pr-screenshots.md`), so that the tree is clean at the entry of T06.

At the fresh entry of a task, run the following once, with `$ID` the task's literal ID. It checks that the tree is
clean **before** any evidence exists, then keeps the entry commit in `entry.txt`; do not repeat the empty-status
check after writing task evidence. An existing `entry.txt` needs explicit resume instructions (a ruling) and is never
overwritten.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location Q:\git\sudoku
$ID = '<the literal ID of the task: T01, T02a, T02b, T03, T04, T05 or T06>'
$dirty = @(git --no-pager status --porcelain --untracked-files=all)
if ($LASTEXITCODE -ne 0 -or $dirty.Count -ne 0) { throw 'QUESTION: task entry is not clean' }
$entry = git rev-parse --verify HEAD
if ($LASTEXITCODE -ne 0) { throw 'QUESTION: cannot read entry commit' }
$ev = "docs\classic9-normal-hit-rate\evidence\$ID"
if (Test-Path "$ev\entry.txt") { throw 'QUESTION: entry evidence already exists; resume needs a ruling' }
New-Item -ItemType Directory -Force $ev | Out-Null
$entry | Set-Content -Encoding utf8NoBOM "$ev\entry.txt"
```

| Name | Command (PowerShell) | Expected | Time limit |
|---|---|---|---|
| `QT-G <suites>` | `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=<suites>` | `0 failed`, exit 0 | 10 min |
| `QT-P <suites>` | `cd Q:\git\sudoku\player; node tests/node-runner.js --suite=<suites>` | `0 failed`, exit 0 | 10 min |
| `QS-G` (complete Generator quick set, by its eight shards) | the code block below | every shard `0 failed`, no throw | 20 min (pre-check: 454 s) |
| `QS-P` (complete Player quick set) | `cd Q:\git\sudoku\player; node tests/node-runner.js` | `0 failed`, exit 0 | 10 min |
| `FMT` | `cd Q:\git\sudoku; node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-format.cjs` | `format ok: <n> files`, exit 0 | 1 min |
| `SCOPE <allowlist>` | `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/check-scope.cjs --allow=<allowlist>` | `scope ok: <n> paths`, exit 0 | 1 min |
| `NORM <files>` | `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs <files>` | `normalized <n> files`, exit 0 | 1 min |
| `GUARD-HEAD <paths>` (not changed by this task) | `cd Q:\git\sudoku; git --no-pager diff --stat HEAD -- <paths>; git status --porcelain -- <paths>` | both outputs empty | 1 min |
| `GUARD-BASE <paths>` (never changed by the pack) | `cd Q:\git\sudoku; git --no-pager diff --stat 009920c3 -- <paths>` | empty output | 1 min |

`QS-G` (the shards of `.github/scripts/generator-quick.json`, every Generator quick test exactly once), with one
results file per shard in the task's evidence folder:

```powershell
$ErrorActionPreference = 'Stop'
cd Q:\git\sudoku\generator
$ev = '../docs/classic9-normal-hit-rate/evidence/<ID>'
$q = Get-Content ..\.github\scripts\generator-quick.json -Raw | ConvertFrom-Json
foreach ($g in $q.groups) { foreach ($s in $g.shards) {
  node tests/node-runner.js "--suite=$($s.suites -join ',')" "--results=$ev/qs-g/$($s.id).json"
  if ($LASTEXITCODE -ne 0) { throw "shard $($s.id) failed" } } }
```

The eight shards are `core-shared`, `steps`, `replay`, `mega`, `own-fast`, `digger-target`, `pipeline` and `player`;
a `--results` file is never overwritten, so a second run of `QS-G` in the same task uses `qs-g-2/` (and so on).
`QS-P`: `cd Q:\git\sudoku\player; node tests/node-runner.js "--results=../docs/classic9-normal-hit-rate/evidence/<ID>/qs-p.json"`
(one call). Quick sets are not timed runs: they do not take the lock and are not in `M`.

- **Every PowerShell block of the pack is self-contained** (review 1, second pass, B8): each tool call of the
  developer starts a fresh process, so a block never relies on a variable, a location or an error setting of an
  earlier call, an asynchronous one included. Each block starts with `$ErrorActionPreference = 'Stop'` (a missing
  input file or folder stops the block; a native command's exit code and its stderr do not, as measured in
  `O/pack-precheck/stop-semantics.txt`) and its `Set-Location`/`cd`, and it assigns every variable it reads
  (`O/pack-precheck/block-vars.txt`). Run a block exactly as written, in one call. An inline command that uses a
  relative path starts with its own `cd` (for example `cd Q:\git\sudoku\generator; node tests/node-runner.js …`).
- The manual suites are `generator/tests/manual/`: `difficulty`, `extra-regions`, `greater-than`, `jigsaw`, `killer`,
  `perf`, `variants`, `wordoku`. A `--suite` selector loads a manual suite even without `--manual`: never name one of
  them outside a family of `M`, and never run `--all`, `--manual`, `soak.js`, `SG_DEEP=1` or the browser scripts.
- Never weaken, skip, delete or rewrite a test to make a run pass. A task lists exactly the existing assertions it
  updates; any other failure is a `QUESTION:`.
- Scope: every task gives a literal **Allowlist** for `SCOPE` (exact files and `/`-terminated folders, always with its
  evidence folder and, when it runs a family of `M`, `docs/classic9-normal-hit-rate/evidence/allowance.json`) and its
  **Frozen** paths for `GUARD-HEAD`. `SCOPE` sees the changes since `HEAD` (the commit at the task's entry) and the
  untracked files.

### 4.4 Timed, heavy and recording runs: the lock and the family runner

Except for the quick-suite commands explicitly listed in 4.3, a command that generates puzzles, rates positions,
performs a timing measurement or records an artefact runs only through an owner-approved family of `M`, or of its
owner-approved amendment `MA` for T06 (the family `MANUAL-T06`, with `-Manifest` set to `MA`; the same runner, ledger
and guarantees). Ordinary
quick suites, including their fixture/generation work, follow 4.3: they are unlocked and outside `M`. Syntax,
inventory, format, scope and other pure file-only checks explicitly named by a task (the pack author's self-tests and
result checkers among them) may also run directly. A named command is gate evidence when the task names it as a gate;
an additional exploratory check is not.

A family runs through the pack's family runner, from `Q:\git\sudoku`, in a PowerShell process of its own (so that the
commands' output is captured):

```powershell
$ErrorActionPreference = 'Stop'
cd Q:\git\sudoku
pwsh -NoProfile -File docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\run-family.ps1 `
  -Manifest docs\classic9-normal-hit-rate\manifest\run-manifest.json -Family <family> `
  -Evidence docs\classic9-normal-hit-rate\evidence\<ID> `
  *>> docs\classic9-normal-hit-rate\evidence\<ID>\console-<family>.txt
"exit=$LASTEXITCODE"
```

- A locked family goes through the machine's lock helper
  (`generator/tests/artifacts/difficulty-v3/MS18c/invoke-dv3node.ps1`, `Invoke-Dv3Node`: it waits for the slot for at
  most 20 minutes, kills the command at 540 s and prints `<label> exit=<code> seconds=<s>`); a file-only family runs
  directly with its bound as a deadline. The runner writes every lock line to `<evidence>\runs.txt`, charges the
  seconds to `docs\classic9-normal-hit-rate\evidence\allowance.json` and refuses an invocation that is not admitted
  (the remainder of its family, or of the qualification pool, does not cover its bound) or that ran already.
- **Runner guarantees** (`O/pack-tools/run-family.ps1`, version 2, self-test `O/pack-precheck/runner-selftest.txt`:
  32 passed). The runner holds an exclusive driver lease for the shared allowance ledger. Before launching any child
  it atomically persists the invocation's family/index/label with `state: 'started'`, its admission and start time.
  It replaces that entry with the terminal result only after obtaining a valid exit and finite nonnegative elapsed
  time. An unresolved `started` entry blocks further dispatch: it is unknown work, never zero or an unused slot.
  Every terminal entry, including failures, blocks an automatic retry. An interruption is reconciled by the
  orchestrator/pack author, and any additional run requires the owner's priced amendment. Every actual second is
  charged before deciding whether to continue. For a non-pooled family, an invocation above its `boundSeconds`, or
  cumulative use above `aggregateBoundSeconds`, is a recorded overrun and stops the family for a ruling, including
  when it was the last invocation. Qualification retains its explicit pooled rule: individual forecasts may be
  exceeded only while the reserved 540-second slot and remaining file-only allowance keep the pool admission valid.
  No missing timing/exit line is a successful completion.
- Exit 0: every invocation ran with a permitted exit code (the `FAMILY` line lists the exits of the commands, so a
  permitted test failure, exit 1, stays visible). Exit 1: a `STOP` line says why (not approved, leased by another
  driver, an unresolved started entry, not admitted, ran already, an exit code not permitted, a missing receipt, the
  540 s kill, a deadline, no timing slot, an overrun): stop and report; never retry, shorten, relabel or re-run a
  command without a priced amendment that the owner approves. Exit 2: a usage error (a wrong family or range): fix the
  command line and run again.
- `-From <n> -To <n>` runs part of a family (1-based); `-DryRun` prints the plan and runs nothing.
- Commands not covered by the preceding exceptions must not be hidden inside a quick/file-only label. No extra
  generation, rating, timing, recording, heavy or deep run is authorized by a development check. New real-work
  invocations require a priced manifest amendment before launch.
- After the run, `NORM` the console file of the family before `FMT`.

### 4.5 The manifest and its approval

`M` (with its readable twin `run-manifest.md`) is written by T01 with the pack author's builder
`O/pack-tools/build-manifest.cjs`. It lists 22 families and 285 invocations, each with its literal argv, working
folder, permitted exit codes, reference seconds and bound (`ceil(1.5 x referenceSeconds + 30)`, refused when >=540;
no clamping; the four explicit 300-second sweep forecasts and the fixed file-only forecasts are also validated as
finite, positive and <540), and the pooled qualification gate (the rule of Q-IG5-12 (a) of improve-generating-v5).
The four 300-second sweeps and the Jigsaw Nightmare reference (54.3 s) are R4 estimates, not measured durations:
they are not lowered after a fast run, and an overrun follows 4.4, not a retry.

The owner approves the manifest after T01. The orchestrator records
`approval: { status: 'approved', owner: 'tdat00', messageId: '<actual manifest-approval message>',
approvedAt: '<ISO timestamp>' }` and commits it. Coverage approval Q-c9n-2 is not manifest approval.
The runner accepts only this explicit approved status with nonempty provenance; null, false, missing or pending
approval is refused before any process starts. The developer never edits this field. A family that the approved `M`
does not list, or a run beyond its allowance, needs a priced amendment approved by the owner. When the totals are
presented to the owner: about 1.85 h of machine time for the manifest families, plus the explicitly separate quick
sets and the orchestration and waits of the tasks.

### 4.6 Evidence

Every task writes its evidence under `docs/classic9-normal-hit-rate/evidence/<ID>/`: `entry.txt` (the entry commit,
the task entry of 4.3), `runs.txt` (the runner's lines), the console files of its families, the outputs of its gates
(redirect a console-only gate with `*> <file>.txt` and then `NORM` it), and `report.md` (the final report, which
cites `entry.txt`). Never alter an unrelated file because `FMT` reports it: a format problem outside the task's own
files is a `QUESTION:`. An evidence file is never empty: a check whose result is "nothing" (an empty diff, no
problem) writes an explicit line instead, for example `diff lines: 0`, because `FMT` refuses an empty file
(`O/pack-tools/check-format.cjs:85-86`; ruling T04-R1).

### 4.7 The pack author's tools (read-only for the developer)

| Tool | Use |
|---|---|
| `O/pack-tools/identity.cjs` | record identity of a classic9 Normal population against a frozen prototype record (plan D3, T1); prints `IDENTITY EQUAL <n> rows (<shape> <route>), exact <e> of <n>` or `IDENTITY DIFFER …`; `--check` (fresh invariant checks of every puzzle) applies to an O reference only and is refused for an E one; run only as an invocation of `M` |
| `O/pack-tools/build-manifest.cjs` | builds `M` (T01); refuses a forecast that is not below 540 s |
| `O/pack-tools/run-family.ps1` | the family runner of 4.4 (version 2: approval, lease, started journal, receipts, overruns) |
| `O/pack-tools/check-heavy-result.cjs` | the result gate of one heavy invocation of T03 (file-only): integrity against T01's inventory (a record or inventory whose JSON root is not an object, or an inventory of no test, is an integrity problem: review 1, second pass, B7), then the classes `timing`, `availability`, `skipped`, `contract`; exit 0 pass, 10 numerical only, 1 blocking, 2 usage |
| `O/pack-tools/check-qualification-cell.cjs` | the correctness gate of one qualification cell of T04 (file-only): the shard (its JSON root an object, B7) and its protocol, `qualificationRecords.checkCell`, every returned puzzle valid and solved, every exact one consistent, only bounded error codes; exit 0, 1 blocking, 2 usage |
| `O/pack-tools/selftest/` | the self-tests of the runner (`runner-selftest.ps1`, fake child and fake helper) and of the two checkers (`heavy-selftest.cjs`, `qual-selftest.cjs`), file and process checks only; their records `O/pack-precheck/runner-selftest.txt` (32 passed), `heavy-selftest-pass2.txt` (30 passed, with `heavy-selftest-pass2/`) and `qual-selftest-pass2.txt` (17 passed, the 135 retained T22b shards included, with `qual-selftest-pass2/`); `O/pack-precheck/b7-red.txt`: the 13 cases added by B7 pass the checkers as they were before it (exit 0) and block the current ones (exit 1); `heavy-selftest.txt` (21) and `qual-selftest.txt` (13) are the records of the first pass |
| `O/pack-tools/check-format.cjs` | `FMT` |
| `O/pack-precheck/regression-v3.js`, `O/pack-precheck/replay-wire-v3.js` | the byte-exact expected results of the two refreshes of T02b (PA-3) |
| `O/pack-precheck/qs-v3-*.json`, `examples-*.json`, `tests-*.json`, `scan*-*.json` | the pre-check records the tasks cite |
| `O/pack-precheck/ov-t02a-run.txt`, `O/pack-precheck/t02b-validate.ps1`, `O/pack-precheck/ov-t02b-run.txt`, `O/pack-precheck/ov-t02b-run/`, `O/pack-precheck/r2-validate.ps1`, `O/pack-precheck/r2-validate.txt` | the runs of the exact edits of T02a and T02b in memory (red and green, both quick sets, identity, the 520 records, the wires; after review 1 the focused tests and the history and cache suites again): the expected values of those tasks |
| `O/pack-precheck/heavy-real/` | three real heavy records of the base source checked by `check-heavy-result.cjs` against the inventories of the pre-check (all pass; `checks.txt`, and `checks-pass2.txt` with the checker of the second pass): the gate accepts real records |
| `O/pack-precheck/t03-loop-sim.ps1`, `t03-loop-sim.txt`, `t03-loop-sim/`, `t04-loop-sim.ps1`, `t04-loop-sim.txt`, `t04-loop-sim/` | the loops of T03 step 2 and T04 step 3 (first pass), run with fake commands and the fake lock helper (no puzzle): each stops at the first blocking result and starts nothing after it (`LOOP SIMULATION PASS`) |
| `O/pack-precheck/t03-loop-sim-pass2.ps1`, `.txt`, `t03-loop-sim-pass2/`, `t04-loop-sim-pass2.ps1`, `.txt`, `t04-loop-sim-pass2/` | the blocks of T03 steps 2, 4 and 5 and of T04 steps 3, 6 and 7, read from the task files and each run in a fresh process started from `Q:\git`, with fake commands, a prepared GP console file and copies of the T22b record (no puzzle): a complete and a stopping loop each, the GP lines, the persisted `not passed` line, the merged-record gate and the verdicts (`LOOP SIMULATION PASS`) |
| `O/pack-precheck/block-vars.ps1`, `block-vars.txt`; `O/pack-precheck/stop-semantics.ps1`, `stop-semantics.txt`; `O/pack-precheck/cwd-demo.ps1`, `cwd-demo.txt`, `cwd-demo/` | every PowerShell block of the pack starts with the error setting and its location and assigns every variable it reads (4.3; `-Scan <files>` since review 2 scans other Markdown files, such as the prepared blocks of option (a)); what `$ErrorActionPreference = 'Stop'` changes on this machine (a missing file stops a block, a native exit code or stderr does not); T01 step 4 started from `Q:\git`: as it was, exit 0 with two errors and no result line; as it is now, the check of the trial manifest; with its manifest missing, exit 1 |
| `O/pack-tools/check-support.cjs` | (T06) the offers of the tree against a merged qualification record, file-only (it loads the engine sources, generates nothing): `SUPPORT EQUAL <v> variants, <n> cells (<record>)`, exit 0, or one `DIFFERS <id>: …` line per variant and `SUPPORT DIFFERS …`, exit 1; usage exit 2. Ruling T06-SP2 adds `--withhold=<variant>/<level>,…`: the named cells, each offered by the record, are taken out of its `support` first, and the equal line ends with `; withheld: <cells>)`; without the option nothing changes |
| `O/pack-precheck/t06/` | (T06) the pre-check of the publication: `draft-1.md`, `run-1.txt` (support lists and targets alone: six quick failures), `draft-2.md`, `draft-2-qual.md`, `run-2.txt` (the 54 edits before review 2 in memory: both quick sets green; it predates G2), `qs-run.ps1`, `qs-summary.cjs`, `table-block.ps1` (the block of T06 step 7), `expected-qual.ps1` and `qualification-expected.md` (the expected published page), `expected-hashes.ps1` and `expected-hashes.txt` (the 14 expected SHA-256 of T06 step 8, from the task's own 55 edits since review 2), `validate-task.ps1` and `validate-task.txt` (T06 itself, end to end); after review 2: `g2-check.ps1`, `g2-check.txt`, `g2-check/` (`manual-corpus` with the 55 edits, through the lock: 53 of 53), `manual-static.cjs` and `manual-static.txt` (file-only: the assertions of the manual suites that read the offers and generate nothing; 45 of 45 on the tree and with the 55 edits, the Wordoku refusal red without G2), `inventory-base.json`, `inventory-t06.json`, `inventory-diff.txt` (file-only `--list-tests --manual`: 1,051 tests, 1,067 with the edits; 17 added, 1 removed); for ruling T06-SP2, `sp2/`: `export-head.cjs` (the checkout bytes of a commit), `validate-sp2.ps1` and `validate-sp2.txt` (the amended task end to end: from the entry bytes through A1 to P5, step 7 and S1 to S39, 14 of 14 hashes and both Jigsaw files at their entry bytes; R1 and S1 to S39 on the developer's tree at SP-2, 14 of 14; steps 1, 9 and 14 in fresh processes; `manual-static.cjs` 45 of 45; the manual inventory 1,062 tests, 12 added and 1 removed), `out/expected-hashes.txt` and `out/qualification-expected.md` (the bytes of step 8 and the published page), `qs-run-sp2.ps1`, `run-3.txt` and `run-3/` (both complete quick sets with the final bytes in memory, through the lock) |
| `O/pack-precheck/t06/option-a/` | (T06, option (a) of Q-c9n-pub-1; the answer was (a), applied on 2026-11-30) `manifest/run-manifest.json` and `.md` (the draft of `MA`, byte-equal to the built amendment: family `MANUAL-T06`, 7 locked invocations, bound 365 s, references 101.3 s; `approval: null`), `build.txt`, `calibration.cjs` and `calibration.txt` (C = 1.252, the largest ratio from the 29 MANUAL-T03 selections and the T04 means, rounded to three decimals in the builder; each bound covers C times the bootstrap p99.9), `preflight.ps1`, `preflight.txt` (with the edits: 3, 4, 6, 1, 1, 1, 1 tests), `preflight-base.txt` (without them: none), `lists/` (the 7 inventories), `dry-run.txt` (the runner's dry run, its refusal without approval, the gate before any run), `gate-sim.cjs` and `gate-sim.txt` (the gate on synthetic records of the seven inventories: pass 0, CV6 `timing` 10, the Jigsaw hit rate `contract` 1 without an integrity problem, a CV3 level without a hit `availability` 10, an incomplete record integrity 1), `fake-gate.cjs`, `t06-loop-sim.ps1`, `t06-loop-sim.txt` and `t06-loop-sim/` (T06 steps 10 to 12 read from the task and run in fresh processes from `Q:\git`: step 10 real and file-only on the 55 edits in memory; steps 11 and 12 with the real runner, the real gate (or `fake-gate.cjs` for the exit and record faults), the fake child and the fake lock helper; ten scenarios: pass, timing, a genuine I1 failure, a skip and mixed failures are collected over all seven (SP-2), an incomplete record, a mismatched receipt, an unreadable record and the gate exits 3 and 2 stop the loop with nothing started after them (SP-1); `LOOP SIMULATION PASS`), `record-approval.ps1` and `approval-check.txt` (the orchestrator's recording of the approval in `MA`, checked with the runner's rule on a copy), `outcome-assessment.cjs` and `.txt` (a conditional empirical-resampling assessment from the T04 record, not a probability for the fixed manual seeds: the fractions of surrogate resamples failing the CV6 statistic, about 0.89, 1.00 and 0.99, and the binomial share holding the Jigsaw per-level rate, about 0.68), `block-vars.txt` (its three blocks), `main-unchanged.txt` (the approved manifest's families and totals rebuilt unchanged), `T06-option-a.md` (the changes for answers (a), (b) and (c); (a) applied) |
| `MA` (`docs/classic9-normal-hit-rate/manifest/amendment-t06/run-manifest.json` and `.md`) | (T06) the owner-approved amendment of `M`: the family `MANUAL-T06`, built on 2026-11-30 by `O/pack-tools/build-amendment-t06.cjs` (`AMENDMENT 1 family, 7 invocations, locked bound 365 s, reference 101.3 s (C 1.252), json sha256 ef33933b…` before the approval is recorded); read by the runner (`-Manifest`) and the gate (`--manifest`) of T06 steps 10 to 12 |
| `O/pack-tools/build-amendment-t06.cjs` | (T06, option (a)) builds the amendment of `M` for `MANUAL-T06` with the rules of `build-manifest.cjs` (now exported as `rules`; the approved manifest's families and totals unchanged: `O/pack-precheck/t06/option-a/main-unchanged.txt`); file-only; refuses to overwrite |
| `O/pr-screenshots.md` | (after T06, for the orchestrator, not for a developer) the screenshots of the pull request: how to serve the pages before and after, the URLs (without a puzzle by default; the seeded ones through the machine's lock, as one Node capture script per `Invoke-Dv3Node` call), the expected states in English and Vietnamese, and the sources of each claim; after ruling T06-SP2 the published cells are Diagonal X Easy and Wordoku Normal, and Jigsaw keeps its seven levels (its section says which shots change) |

## 5. Decisions register

Copied from `docs/classic9-normal-hit-rate/plan.md` §5 at `009920c3` (sources there), and N4, Q-c9n-pub-1 to Q-c9n-pub-3 and D11 to
D14 from its amendment of 2026-11-30.

| ID | Decision | Decided by | Date | Source commit | In this pack |
|---|---|---|---|---|---|
| Q-c9n-1 | (a): the measured final-state floor check for local-search swaps in every level and variant, as generator version 3 | owner (Discord) | 2026-11-29 | question `bdbcd553`; answer Discord 1576511196423655525 | T02a, T02b |
| Q-c9n-2 | (a): the common checks, the full requalification of the 135 cells (one merged record on version 3) and the targeted 50-run GP check of seven cells | owner (Discord) | 2026-11-29 | question `bdbcd553`; answer Discord 1576511196423655525 | T01, T02a, T02b, T03, T04 |
| D1 | The cause of S-AV14 is the order of the floor check in the local search's swap combined with digs that end at the floor; the fix changes only that check | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02a |
| D2 | The measured rule: pure removals as today; a floor-crossing swap draw keeps its addition and is checked on the net clue count and every unit; not a touched-units variant | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02a (code, test S-AV14-T04) |
| D3 | The implementation reproduces the prototype's records exactly on the frozen populations; the reference is `O/probe.cjs` `swapReplacement` | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02a, T02b (identity); PA-3 |
| D4 | Unchanged: rating version 3, exactness, target policy, bands, weights, tiers, clue floors and unit minimums, attempts, samples, caps, guards, the 90 % threshold, retained budgets | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | guards |
| D5 | Generator version 3, `SUPPORTED_GENERATOR_VERSIONS = [3]`, no version-2 generation branch; recorded versions of stored data never rewritten | SA-Opus, SA-Astra | 2026-11-29 | `21821238` (`docs/improve-generating/plan.md` §4.6, Q-IG5-2 (a)); activated by Q-c9n-1 (a) | T02b |
| D6 | Killer's local-search unit-minimum resolution is not changed (N1) | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | guard |
| D7 | Artefacts change only through their recorders, after a check and a per-key change report; unexpected keys or fields stop the task for a ruling | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02b |
| D8 | The gate is the existing 90 % batch plus the record identity; the measured 99.7 % is characterisation | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02a, T02b, T03 |
| D9 | No new shown text; the guides change only for version 3 and the documented rule | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T02b |
| D10 | Qualification is not a GP measurement; GP is a separate priced item | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` | T03, T04 |
| N4 | Publish the three gained cells (diagonalX easy, jigsaw9 expert, wordoku normal); then push the branch and open a pull request, not merged, with screenshots (for jigsaw9 expert changed by Q-c9n-pub-2 (a) below) | owner (Discord) | 2026-11-30 | the item N4 of `closure.md` and T04's `verdicts.txt` (`490d00cb`, `1d32d05c`); answer Discord 1576762537700106342 | T06; the push and the pull request by the orchestrator |
| Q-c9n-pub-1 | (a): the 17 newly registered manual tests of the three cells run once in `MANUAL-T06` before T06 is accepted; every failure returns for its required disposition (correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; a verified numerical failure gets the owner's disposition); the amendment `MA` (7 invocations, bound 365 s) approved with the answer | owner (Discord) | 2026-11-30 | question `review-2.md` §3, relayed with the priced package in Discord 1576791177578029100; answer Discord 1576794152044208269 ("Q-c9n-pub-1 a") | T06 steps 10 to 12; `MA` |
| Q-c9n-pub-2 | (a): Jigsaw 9 Expert is not published in this release and stays hidden like Killer Hard and Expert (S-OD7); its two `MANUAL-T06` failures lapse with the level | owner (Discord) | 2026-11-30 | question `a5f9c446` (`tasks/classic9-normal-hit-rate/ruling-T06-1.md` §3, ruling T06-SP2), posted by the orchestrator; answer Discord 1576826681115676864, 2026-11-30 12:06 +07:00 ("Q-c9n-pub-2 a q-c9n-pub-3 a") | T06 step 7a, steps 8 and 9 |
| Q-c9n-pub-3 | (a): the retained CV6 budgets of Diagonal X Easy (`extra-regions`, 200 → 2185 ms) and Wordoku Normal (250 → 2921 ms) take their §9.1 targets, as on 2026-11-29; no re-run (the recorded statistics, 559.0 and 600.8 ms, are below the aligned limits) | owner (Discord) | 2026-11-30 | question `a5f9c446` (`ruling-T06-1.md` §3, ruling T06-SP2); answer Discord 1576826681115676864, 2026-11-30 12:06 +07:00 | T06 step 7a (S12, S13, S21, S22, S24) |
| D11 | The publication follows improve-generating-v5 T23: support lists equal the T04 record's `support`, minus jigsaw9 expert withheld by Q-c9n-pub-2 (a); new §9.1 targets `min(budget, max(the target of the level before, 0 when none, ceil(3 q)))`: 2,185 and 2,921 ms, none for the withheld cell; the other 85 kept | SA-Opus (SA-Astra reviews T06) | 2026-11-30 | plan amendment of 2026-11-30; ruling T06-SP2 | T06 |
| D12 | Retained manual budgets stay unchanged unless the owner later authorizes a change on evidence; N13 is an unverified CV6 risk, not a measured failure; validating it before T06 acceptance or deferring it is the owner's Q-c9n-pub-1 decision (the 2026-11-29 decision is a precedent, not an advance waiver). The owner authorized two changes on the evidence of `MANUAL-T06` (Q-c9n-pub-3 (a)): the `extra-regions` Easy row 200 → 2185 and Wordoku Normal 250 → 2921 | SA-Opus (text of SA-Astra's review 2) | 2026-11-30 | plan amendment of 2026-11-30; `review-2.md` §3 | T06 |
| D13 | No recorder refresh for the support-only production diff; the validation package of T06 is the family `MANUAL-T06` of the approved amendment `MA` (Q-c9n-pub-1 (a)) | SA-Opus (text of SA-Astra's review 2) | 2026-11-30 | plan amendment of 2026-11-30; `review-2.md` §3; answer Q-c9n-pub-1 (a) | T06 |
| D14 | The manual suites' published lists and the directly coupled Wordoku refusal assertion and title (G2) follow the offers; the 17 newly registered manual tests run once in `MANUAL-T06` before T06 acceptance, a correctness failure blocking acceptance and a verified numerical failure going to the owner's disposition, budgets changed only on the owner's authorization; the manual `perf` smoke substitution stays (N14); Jigsaw's published list stays (Q-c9n-pub-2 (a)) | SA-Opus (SA-Astra reviews T06) | 2026-11-30 | plan amendment of 2026-11-30; `review-2.md` §2, §3; answer Q-c9n-pub-1 (a); ruling T06-SP2 | T06 |

Pack-author decisions (SA-Opus, 2026-11-29, this pack; technical details inside the plan):

| ID | Decision | Reason and evidence |
|---|---|---|
| PA-1 | Plan P1 is two green commits: T02a adds the rule staged behind `ctx.generatorVersion === 3` (the pipeline still refuses 3, the default is version 2 and unchanged), T02b removes the gate and makes version 3 current with its pins, documents and refresh | P1 is more than 3 h of developer time; activating without the refresh breaks the smoke hash of classic9/normal (`smoke.test.js:68-76`, `O/pack-precheck/qs-v3-own-fast.json`), so the activation and the refresh stay in one commit |
| PA-2 | Record identity uses `O/pack-tools/identity.cjs` against `O/netswap-check-7000-7099.json`, `O/pop-netswap-7100-7499.json`, `E/net-swap-8000-8099.json` and `E/net-swap-qualification40.json`. Only the batch 7000-7099 gets fresh invariant checks (`--check`, in T02a and again in T02b); the 7100-7499, 8000-8099 and qualification results reproduce their already checked reference puzzles and ratings under the unchanged solver and model sources: reference-check reuse, not a second fresh invariant sweep (review 1, B6c) | validated with the planned engine in memory: all four `IDENTITY EQUAL` (`O/pack-precheck/ident-*-v3.json`); the base engine gives `IDENTITY DIFFER 35 of 40` on the qualification inputs; `--check` on an E reference is refused as a usage error (no E row carries checks) |
| PA-3 | The refreshed `regression.js` and `replay-wire.js` must equal `O/pack-precheck/regression-v3.js` and `O/pack-precheck/replay-wire-v3.js` byte for byte; the 14 goldens must match unchanged | made by the real recorders with the planned engine in memory (`O/runs.txt`, `S-AV14-opus-pack-h520-*`, `-wire-*`, `-golden-*`): 62 of 520 records change in 9 combinations; G09 changes 11 fields, G10 to G13 2 each; all 14 goldens match |
| PA-4 | The quick pins that version 3 moves are exactly: 10 version pins (pipeline 5, cache 1, digger 1, export 1, history 2), the smoke hash of classic9/normal (through the refresh), the MS06c2 target test (seed 3 to seed 4) and the guides' example (player test, DEVELOPERGUIDE EN and VI, design.md §7.3) | the whole Generator quick set run with the planned engine in memory: these failures and no other (`O/pack-precheck/qs-v3-*.json`); seed 4 keeps its sample path under both versions (`O/pack-precheck/examples-*.json`) |
| PA-5 | Plan §4.6 case 5 (Greater-Than unchanged) is verified by the code and by T02b's artefacts. The code: for a model with inequalities `additions` is false (`digger.js:1765`), so the new escape condition `additions && kind >= 0.45` is false, `netCheck` never becomes true, `swapKeepsFloors` is never called and no new random draw is reached. The artefacts: wires G11 and G12 differ only in their two version fields and the 40 Greater-Than records of the 520 are unchanged. This holds for models with inequalities, not for every model named Greater-Than | the staged gate cannot exercise that path through the pipeline in T02a; the artefacts compare the real pipeline under version 3 (`O/pack-precheck/ov-t02b-run.txt`) |
| PA-6 | T03 runs the whole manual `difficulty` suite (146 tests in the 22 rows of MS18e), not only the classic9 batches and the confusion matrix | the rows `GD-rest-*` test the digger's guarantees, caps and safety net, which the change touches; about 80 s more |
| PA-7 | The manual selections of plan T9: every offered level of `killer` (I5), `jigsaw`, `wordoku` and `extra-regions` (the per-level describes: I5, CV6 and the level's other tests), Killer's CV6 once, and the `variants` descriptions of classic6, samurai, sohei, butterfly and flower | the variants whose puzzles change plus the suites the plan names; `greater-than` stays out (PA-5) |
| PA-8 | The manifest's bound rule (`ceil(1.5 x reference + 30)`, refused when not below 540, never clamped), references R1 to R4 and the pooled qualification gate as in `O/pack-tools/build-manifest.cjs` | references from measured records (the R4 estimates labelled as such); the pool rule is the one the owner approved for improve-generating-v5 (Q-IG5-12 (a)); rebuilt after review 1 with identical families and totals (the largest forecast is 436 s, mega16/hell1; `O/pack-precheck/manifest-trial/`) |
| PA-9 | The guides' quick-test counts follow the tests: 4,948 becomes 4,953 in T02a (five new tests) | `DEVELOPERGUIDE.md:1295, 1307, 1364`, `DEVELOPERGUIDE.vn.md:1053, 1064, 1120`, `generator/design.md:2064, 2265` state the count |
| PA-10 | The guides' Easy example (Classic 9 x 9 easy, seed 3) is updated like for like with its measured version-3 replay: 8 compact steps (0, 17, 28, 44, 46, 47, 104, 104), 28 detail steps, 34 clues | `O/pack-precheck/examples-v3.json` (texts in English and Vietnamese) |
| PA-11 | `FMT` checks the files a task changed since its entry commit, and the 110-character limit on the engine lines it adds or changes | `O/pack-tools/check-format.cjs` |
| PA-12 | T02b adds no test: it extends S-AV14-T05 with the pipeline (plan §4.6 case 6), the cache test of a stored version-1 entry to versions 1 and 2, and the history test of an earlier saved puzzle to the two real earlier tuples, generator 1 with rating 2 and generator 2 with rating 3 (plan T5, review 1 B6b); the quick count stays 4,953 | measured with the edits of T02a and T02b in memory: 704 of 704 in the eight suites they touch, the complete quick sets green (`O/pack-precheck/ov-t02b-run/`); after B6b the history and cache suites 188 of 188 (`O/pack-precheck/r2-validate.txt`) |
| PA-13 | T03 validates every heavy invocation before the next one with `O/pack-tools/check-heavy-result.cjs` (integrity against T01's inventory, then the class of each failure by its name **and** its error: `timing` only for the numerical assertion or the known numerical error of a `CV6…` or `… (median time)` test, `availability` only for the numerical hit-rate or confusion assertion or the exact no-hit error of a `CV3` level, `skipped`, `contract` for every other error whatever the test name); integrity, `contract`, `skipped` and the S-AV14 assertion stop the task at once; numerical failures are collected, stay failed and are ruled on; a record or inventory whose JSON root is not an object, or an inventory of no test, is an integrity problem (plan T9, B5; review 1, B3 and B7); the post-processing blocks of steps 4 and 5 are self-contained (B8) | the names of the 317 selected tests (`evidence/T01/lists/`, `O/pack-precheck/lists/t03/`); `O/pack-precheck/heavy-selftest-pass2.txt` (30 cases: the base record 83 of 100 and 326 ms, a TypeError in a CV6 test, `complete` false with no failure, a missing record, a duplicate and an omitted ordinal, a skip, `sourceStable` false, a record and an inventory of `null`, `false`, `0` and `""`, an inventory of no test, …), `O/pack-precheck/b7-red.txt` and `O/pack-precheck/heavy-real/` (three real records pass, `checks-pass2.txt`); `O/pack-precheck/t03-loop-sim-pass2.txt` (the three blocks of T03 in fresh processes) |
| PA-14 | The shared execution rules: the pack-input commit before T01, the task entry of check-list 4.3 (a clean tree checked before any evidence, `entry.txt`), quick suites and named file-only checks outside `M`, every other real run inside it, and the runner guarantees of 4.4 (review 1, B1, B2) | `O/pack-precheck/runner-selftest.txt`: 32 observations (approval null, false, pending or without provenance refused before any process; a second driver of a leased ledger refused; an interrupted start blocking every further dispatch; a missing or doubled receipt unknown and charged; no timing slot not-started; the last invocation above its bound an overrun; a deadline; pool admission) |
| PA-15 | T04 validates every qualification cell before the next one with `O/pack-tools/check-qualification-cell.cjs` and the merged record once more: an invalid, unsolved or inconsistent returned puzzle, or an error code other than `budget.exceeded` and `fullGrid.workLimit`, blocks the task even under an unchanged or hidden verdict; the protocol (seeds, jobs, budgets, early stop, verdicts) is unchanged; a shard whose JSON root is not an object is an integrity problem (plan B3, B4; review 1, B4 and B7) | `O/pack-precheck/qual-selftest-pass2.txt` (17 cases): an invalid puzzle under an unchanged offered verdict (36 of 40) and a shard of `null`, `false`, `0` or `""` are caught, and the 135 retained T22b shards pass; `O/pack-precheck/b7-red.txt`; `O/pack-precheck/t04-loop-sim-pass2.txt` (the three blocks of T04 in fresh processes: the loop, the merged-record gate and the verdicts on the T22b record) |
| PA-16 | (amendment 2026-11-30) T06 is verified by bytes and by the registry: the 14 changed files must equal, after `NORM`, the bytes that the pre-check produced from T06's own edits and table block (`O/pack-precheck/t06/expected-hashes.txt`, listed in T06 step 8), and `O/pack-tools/check-support.cjs` compares every variant's `difficultySupport` with the T04 record's `support` (3 differences before, `EQUAL 15 variants, 88 cells` after). The edits are those of the quick failures that the support lists alone cause (exactly six), the Wordoku refusal coupled to its published list (G2, review 2) and the documents: 55 edits in 14 files. The assertions of the manual suites that read the offers and generate nothing hold with them (file-only). After ruling T06-SP2 (the owner's answers Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a)), step 8 lists the bytes of the 55 edits, the table and the 39 amendment edits S1 to S39 (`O/pack-precheck/t06/sp2/out/expected-hashes.txt`): 12 changed files, and `jigsaw.js` and `jigsaw.test.js` at their entry bytes; `check-support.cjs --withhold=jigsaw9/expert` gives `EQUAL 15 variants, 87 cells`. The resume path (R1, then S1 to S39 on the developer's tree at SP-2) and the path from the entry bytes give the same 14 of 14 | `O/pack-precheck/t06/run-1.txt` (the support lists and targets alone: six quick failures), `run-2.txt` (the 54 edits before review 2 in memory: 4,953 and 3,014 passed; it did not execute the Wordoku refusal, a manual test), `g2-check.txt` (the 55 edits: `manual-corpus` 53 of 53), `manual-static.txt` (45 of 45; without G2 the refusal fails), `inventory-diff.txt`, `validate-task.txt` (the task file end to end: 55 edits apply once, the table block, 14 of 14 hashes, steps 1, 9 and 14 in fresh processes); after ruling T06-SP2 `sp2/validate-sp2.txt` and `sp2/run-3.txt` |
| PA-17 | (Q-c9n-pub-1 (a), 2026-11-30) `MANUAL-T06` selects the 17 tests that the publication registers, not only the three CV6 tests. The per-level tests reuse the same 20 generated puzzles, so adding them adds no generation request (69 in all: 20 + 20 + 20 + 3 + 3 + 3 + 0; 60 for CV6 alone). They do add uniqueness solves, re-ratings and, for Jigsaw, collected-step soundness checks, which the calibrated references estimate. Its loop (T06 step 11, review 2 second pass A1) validates each invocation before the next. Only the known gate exits 0, 1 and 10, with a readable validation record whose `exit` matches and no integrity problem, let the diagnostic collection go on within the seven approved invocations. A runner stop, any other gate exit (2, 3, …), an unreadable or mismatched record or an integrity problem stops it at SP-1; no invocation is retried, and a continuation of unused invocations needs a ruling. `MANUAL LOOP COMPLETE` means collection, not a pass: exit 1 keeps its blocking meaning for acceptance, and every failed or skipped case is SP-2. Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; an ambiguous I5 failure first needs the pack author's classification ruling; a verified numerical failure may get the owner's disposition; a correctness violation is never only an N13 named item. The quick sets run after the rulings. The bounds use the rule of `M` with C = 1.252, the ratio rounded to three decimals (`calibration.txt` keeps full precision: its Jigsaw reference 73.168 s against the manifest's 73.157 s, the same integer bounds) | `O/pack-precheck/t06/inventory-diff.txt` (the 17 tests), `option-a/preflight.txt`, `option-a/calibration.txt`, `option-a/gate-sim.txt`, `option-a/t06-loop-sim.txt` (the controller with the real runner and gate and a fake gate for the exit and record faults: ten scenarios, `LOOP SIMULATION PASS`), `option-a/dry-run.txt`; `MA` byte-equal to the draft. Outcome on 2026-11-30: 13 passed and 4 numerical failures (ruling T06-SP2), disposed of by Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a); the family never runs again |

## 6. Named items

| ID | Description | Numbers | Routed to |
|---|---|---|---|
| N1 | Killer's local search resolves the unit minimum from the spec (1 or 2) while its dig uses 0 (`killer.js:1003-1018`, `digger.js:1515`); kept (D6) | G09: 8 of 8 search entries below the minimum | a later Killer task (plan N1) |
| N2 | A full §9.1 GP campaign after version 3 | 7 cells measured in T03 | a later feature (plan N2) |
| N3 | Residual Normal misses (7130; qualification index 13, seed 3579566116) are honest fallbacks | 2 of 640 | plan N3; T05 records them |
| N4 | Hidden levels that may now qualify (wordoku/normal is a candidate) | T04 gained three: diagonalX/easy, jigsaw9/expert, wordoku/normal | decided by the owner on 2026-11-30: diagonalX/easy and wordoku/normal published by T06; jigsaw9/expert withheld (Q-c9n-pub-2 (a), N16) (plan N4, 5.1) |
| N5 | Pure removals at the floor stay skipped | 77 of 154 searches end at the proposal cap on the batch | a later efficiency topic (plan N5) |
| N6 | The shallow region of classic9 Normal (naked-pair puzzles score at least 180 when E >= 24) | | a later rating review (plan N6) |
| N7 | The manual Normal median check is machine-dependent | 326 ms on the base source against 300; 125.9 ms on the batch with the rule (`O/netswap-check-7000-7099.json`) | T03 records it raw (plan N7) |
| N8 | Independence disclosure of round 1 | | recorded in the report (plan N8) |
| N9 | Hidden large-board levels: covered by the 135-cell requalification | | T04 (plan N9) |
| N10 | Classic9-Normal-only opt-in and package (d) | | closed (plan N10) |
| N11 | The staged gate `netSwaps` of T02a exists only between the T02a and T02b commits | | T02b removes it (PA-1) |
| N12 | The Killer *hell 2* example of `generator/design.md` §7.3 ("seed 11 has 9 compact steps …") is not pinned by a test and is not re-measured by this pack | | a later documentation review |
| N13 | The manual tests that the publication newly registers for the three cells have not run yet: 13 per-level tests (among them the three CV6 checks with their retained budgets, below the new §9.1 targets and the record's p95, and the per-level hit rates of Jigsaw and Wordoku, at least 18 of 20), 3 `CV3` tests of the `variants` sweep and the renamed Wordoku refusal (`O/pack-precheck/t06/inventory-diff.txt`): an unverified risk, not a measured failure | Jigsaw Expert 900 ms (limit 1,800 at factor 2; target 10,000, p95 9,088; 36 of 40 exact); Wordoku Normal 250 ms (500; 2,921; 946; 40 of 40); the extra-regions Easy row 200 ms (400; 2,185; 728; 36 of 40) | Q-c9n-pub-1 (a): T06 runs them once in `MANUAL-T06` (steps 10 to 12); a correctness failure blocks acceptance, a verified numerical failure goes to the owner's disposition (SP-2); budgets change only on the owner's authorization (plan N13, D12, D14). Ran on 2026-11-30: 13 of 17 passed, no correctness failure; four numerical failures (Jigsaw Expert I5 16 of 20 and CV6 10,636 ms, Diagonal X Easy CV6 559 ms, Wordoku Normal CV6 601 ms), classified by ruling T06-SP2 (`ruling-T06-1.md`); disposed of on 2026-11-30: Q-c9n-pub-2 (a), Jigsaw Expert withheld, its two failures lapse with the level; Q-c9n-pub-3 (a), the two other CV6 budgets aligned to their targets (559.0 < 4,370 and 600.8 < 5,842 ms), not run again (T06 step 7a) |
| N14 | The manual `perf` suite keeps its smoke substitution `wordoku/normal` → `wordoku/easy` although `wordoku/normal` is offered now | pinned by the quick `manual-corpus` test | a later review of the smoke cells (plan N14, D14) |
| N15 | Existing manual tests whose input the publication widens, not among the 17 of N13 (their names are unchanged): `variants` CV0, CV4, CV5, CV6 (sanity) and CV7 of diagonalX, jigsaw9 and wordoku; `extra-regions` "diagonalX: most puzzles reach the level that was asked for"; the `difficulty` tests of the published offers, the support order and the derived floors | the pack author's replay of their assertions on the published cells (`O/t06-sp2/`): 9 of 9 without generation, 4 of 4 through the lock (36.6 s): 9 of 9 sweep requests exact, I1 to I7 and CV5 hold, slowest 5,502 ms; the `extra-regions` share 126 of 128 (108 of 108 without Easy) | not run by `MANUAL-T06` (outside Q-c9n-pub-1 (a)); the next heavy-tier run (plan N15, ruling T06-SP2). With Jigsaw 9 Expert withheld (Q-c9n-pub-2 (a)), its part lapses: jigsaw9's loops keep their levels |
| N16 | Jigsaw 9 Expert, which the requalification offers (36 of 40, p95 9,088 ms), is withheld by owner decision Q-c9n-pub-2 (a) after `MANUAL-T06` (16 of 20 exact, slowest 10,636 ms), like Killer Hard and Expert (S-OD7) | T04 36 of 40; `MANUAL-T06` 16 of 20; pooled 52 of 60 | hidden until a later calibration; a new owner decision can publish it (plan N16) |
| | | | |

## 7. Summary

| ID | Start | End | Duration | AI credits | Commit |
|---|---|---|---|---|---|
| T01 | 2026-11-29 19:37 +07:00 | 19:42 +07:00 | about 10 min | 34.49 | see git log --grep "T01: Priced run manifest" |
| T02a | 2026-11-29 20:27 +07:00 | 21:01 +07:00 | dev 21 min, accepted after orchestrator re-runs | 70.38 | see `git log --grep "T02a:"` |
| T02b | 2026-11-29 21:01 +07:00 | 21:39 +07:00 | dev 25 min, about 38 min to acceptance | 90.69 | see `git log --grep "T02b:"` |
| T03 | 2026-11-29 21:39 +07:00 | 21:57 +07:00 | dev 16 min, about 18 min to acceptance | 49.39 | see `git log --grep "T03:"` |
| T04 | 2026-11-29 21:57 +07:00 | 23:30 +07:00 | about 93 min (loop 80 min; ruling wait 7 min) | 81.07 dev + 390.65 SA ruling | see `git log --grep "T04:"` |
| T05 | 2026-11-29 23:31 +07:00 | 23:34 +07:00 | about 3 min | 43.09 | see `git log --grep "T05:"` |
| T06 | 2026-11-30 10:37 +07:00 | 13:38 +07:00 | dev 18 min; about 2 h 30 min waiting for rulings and owner answers | 210.34 dev + SA rulings/reviews | see `git log --grep "T06:"` |
