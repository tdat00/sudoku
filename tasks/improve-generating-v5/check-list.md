# improve-generating-v5: check-list

## 1. Header

| Item | Value |
|---|---|
| Feature | improve-generating-v5 (Sudoku: a faster generator for the upper levels, plan version 5) |
| Plan | `docs/improve-generating/plan.md` (Final, 2026-11-27, base `a9a013da`; committed at `372112c8`); joint report `docs/improve-generating/report.md` |
| Repository, branch | `Q:\git\sudoku` (`tdat00/sudoku`), branch `improve-generating` |
| Base commit of the pack | `372112c8` (production code identical to `main` at `1cfc810c`) |
| Pack author | SA-Opus (claude-opus-5.5) |
| Reviewer | SA-Astra (gpt-6-astra) |
| Executor | Dev-Sonnet (claude-sonnet-5.5), one task at a time, in the order of section 2 |
| Harness root (`H` below) | `generator/tests/artifacts/improve-generating-v5/` (test-side; not a quick suite; not run by CI) |
| Review rounds | `review-1.md` (SA-Astra), `review-1-response.md` (SA-Opus) |

A developer reads only its task file, this check-list, `AGENTS.md` and the files the task names; plan §§5.2 and 5.3
(copied in section 5) are mandatory read-only inputs of every task. In every command (guards included), `H/` is
written out as `generator/tests/artifacts/improve-generating-v5/`.

## 2. Index

Execution order (one repository, strictly serial). A task starts only when the previous one is committed and its
named dependency or approval is in place.

- [x] T01 Harness manifests, seed derivation and tools (depends on: nothing): [`T01-harness-manifests.md`](T01-harness-manifests.md)
- [x] T02a Harness loader, probes, instrumentation and recorder (depends on: T01; the owner's approval of `H/manifests/foundation.json`): [`T02a-harness-loader-recorder.md`](T02a-harness-loader-recorder.md)
- [x] T02b Harness comparator, pinned check and the frozen baseline (depends on: T02a): [`T02b-harness-comparator-baseline.md`](T02b-harness-comparator-baseline.md)
- [x] T02c Harness timing and census modes (depends on: T02b): [`T02c-harness-timing-census.md`](T02c-harness-timing-census.md)
- [x] T03a Harness boundary mode (depends on: T02c): [`T03a-harness-boundary.md`](T03a-harness-boundary.md)
- [x] T03b Campaign manifest draft (depends on: T03a; ends with a stop for the pack author's pricing and the owner's approval): [`T03b-campaign-manifest.md`](T03b-campaign-manifest.md)
- [x] T04 N1: finned-fish pruning (depends on: T03b; the owner's approval of `H/manifests/campaign.json`): [`T04-n1-finned-fish.md`](T04-n1-finned-fish.md)
- [x] T05 N2: Law of Leftovers geometry plan (depends on: T04): [`T05-n2-leftovers-plan.md`](T05-n2-leftovers-plan.md)
- [x] T06 N6a: geometry identity and sign-model derivation (depends on: T05): [`T06-n6a-geometry-identity.md`](T06-n6a-geometry-identity.md)
- [x] T07 N6b: Greater-Than adoption and geometry-keyed scratch (depends on: T06): [`T07-n6b-greater-than-geometry.md`](T07-n6b-greater-than-geometry.md)
- [x] T08 N3: ALS-XZ pair phase (depends on: T07): [`T08-n3-als-xz-pair-phase.md`](T08-n3-als-xz-pair-phase.md)
- [x] T09a `generatorVersion` and result wire v2 (depends on: T08): [`T09a-generator-version-wire-v2.md`](T09a-generator-version-wire-v2.md)
- [x] T09b Cache schema 4 and the shared data codec (depends on: T09a): [`T09b-cache-schema-4.md`](T09b-cache-schema-4.md)
- [x] T10a History v2: the version-2 store and its one-time migration (depends on: T09b): [`T10a-history-v2-store-migration.md`](T10a-history-v2-store-migration.md)
- [x] T10b History v2: stored snapshots, validation and restore (depends on: T10a): [`T10b-history-v2-snapshots.md`](T10b-history-v2-snapshots.md)
- [x] T10c History v2: restore without regeneration, notes and guides (depends on: T10b): [`T10c-history-v2-restore.md`](T10c-history-v2-restore.md)
- [x] T11 History-backed print and export; export provenance (depends on: T10c): [`T11-print-export-provenance.md`](T11-print-export-provenance.md)
- [x] T12 Player: provenance through import, storage and re-share (depends on: T11): [`T12-player-provenance.md`](T12-player-provenance.md)
- [x] T13a N4: admission measurement (depends on: T12; ends with a stop for the pack author's admission ruling): [`T13a-n4-admission.md`](T13a-n4-admission.md)
- [x] T13b N4: journal replay (SKIPPED: N4 not built, T13a) (depends on: T13a and the ruling "admitted"; recorded and skipped when "not built"): [`T13b-n4-journal-replay.md`](T13b-n4-journal-replay.md)
- [x] T14a Phase-1 closure (depends on: T13b, or T13a when N4 is not built): [`T14a-phase1-closure.md`](T14a-phase1-closure.md)
- [x] T14b Admission profile: instrumentation and runs (depends on: T14a): [`T14b-admission-profile.md`](T14b-admission-profile.md)
- [x] T14c Admission report (depends on: T14b; ends with a stop for the SAs' admission rulings): [`T14c-admission-report.md`](T14c-admission-report.md)
- [x] T15 Solver hooks `onStep`, `stopBefore`, status `'aborted'` (depends on: T14c): [`T15-solver-hooks.md`](T15-solver-hooks.md)
- [x] T16 B1 on the version-2 path (depends on: T15): [`T16-b1-bounded-gate.md`](T16-b1-bounded-gate.md)
- [x] T17a S7-tail: the bounded full-grid tail (depends on: T16): [`T17a-s7-tail-full-grid.md`](T17a-s7-tail-full-grid.md)
- [x] T17b S7-tail: grid retries and skipped attempts on the version-2 path (depends on: T17a): [`T17b-s7-tail-digger.md`](T17b-s7-tail-digger.md)
- [x] T18a Version-2 activation and the change report (depends on: T17b; ends with a stop for the pack author's artifact list): [`T18a-version2-activation.md`](T18a-version2-activation.md)
- [x] T18b Artifact refresh as listed (depends on: T18a and the pack author's list `tasks/improve-generating-v5/T18-artifact-list.md`): [`T18b-artifact-refresh.md`](T18b-artifact-refresh.md)
- [x] T19a Validated checkpoints: the producer (depends on: T18b): [`T19a-checkpoints-producer.md`](T19a-checkpoints-producer.md)
- [x] T19b Validated checkpoints: worker and client (depends on: T19a): [`T19b-checkpoints-worker-client.md`](T19b-checkpoints-worker-client.md)
- [x] T20a Request-wall deadline and the time-limited result (depends on: T19b): [`T20a-request-wall-deadline.md`](T20a-request-wall-deadline.md)
- [x] T20b Time-limited results in history, cache and export (depends on: T20a): [`T20b-timed-results-storage.md`](T20b-timed-results-storage.md)
- [x] T21 Hell 1 bounded diagnosis (depends on: T20b): [`T21-hell1-diagnosis.md`](T21-hell1-diagnosis.md)
- [x] T22a Qualification manifest (depends on: T21; ends with a stop for the owner's approval): [`T22a-qualification-manifest.md`](T22a-qualification-manifest.md)
- [x] T22b Requalification run and merge (depends on: T22a and the owner's approval of `H/manifests/qualification.json`): [`T22b-requalification.md`](T22b-requalification.md)
- [x] T23 Publication of what passes (depends on: T22b, the pack author's `tasks/improve-generating-v5/T23-publication-table.md` and the owner's acceptance of the offers): [`T23-publication.md`](T23-publication.md)

## 3. Traceability matrix

| Plan item | Tasks, or named item for later |
|---|---|
| §1 Goal 1: time-hidden cells pass the unchanged protocol and are offered after acceptance | T22a, T22b, T23 |
| §1 Goal 2: bounded full-grid tail; anytime result at the guard | T17a, T17b, T18a, T18b; T19a, T19b, T20a, T20b |
| §1 Goal 3: stored puzzles survive a search change | T09a, T09b, T10a, T10b, T10c, T11, T12 (all before T15) |
| §1 Goal 4: bounded Hell 1 diagnosis | T21 |
| §2.1 Harness | T01, T02a, T02b, T02c, T03a, T03b |
| §2.1 N1, N2, N6, N3 | T04; T05; T06, T07; T08 |
| §2.1 N4 (conditional) | T13a, T13b |
| §2.1 Provenance | T09a, T09b, T10a, T10b, T10c, T11, T12 |
| §2.1 Admission profile | T14b, T14c |
| §2.1 Version 2 (B1, S7-tail) | T15, T16, T17a, T17b, T18a, T18b |
| §2.1 Anytime result (S6 with B3) | T19a, T19b, T20a, T20b |
| §2.1 Hell 1 diagnosis; requalification and publication | T21; T22a, T22b, T23 |
| §2.2 By admission only (N5, N5a, N7, S5a, N8, K2, N1b, N4b) | T14b (measurement), T14c (report); plan O-3 |
| §2.2 Parked and dropped (S5b, S8, S9, S10, K1; S1, S2, cheap S3, K3, K5) and rejected items | plan O-3, O-7; no task |
| §2.2 Not this feature (rating, OD-S4, other unbounded pieces) | plan O-4, O-6; no task |
| §3 Current state | the facts each task cites; no task |
| §4.1 Contract classes E0, E1, V2 | T02a (records), T02b (`e0`, `e1`, `noop`), T03a (`boundary`); gates of T04 to T20b |
| §4.2 Harness, request protocol, IG-S-D2/D5 mapping | T01, T02a, T02b, T02c, T03a |
| §4.3 Kernel gate, fresh seeds, cohorts, admission profile | T01 (seeds, kernel table), T02c (`plain`, `stats`), T03b (campaign), T04 to T08, T13a, T13b, T14b, T14c |
| §4.4 N1 / N2 / N3 / N6 / N4 | T04 / T05 / T08 (not merged, Q-IG5-8 (a)) / T06, T07 / T13a, T13b |
| §4.5 Versions, wire v2, cache 4, history v2, print/export, Player | T09a, T09b, T10a, T10b, T10c, T11, T12 |
| §4.6 Staging, solver hooks, B1, S7-tail, activation | T15, T16, T17a, T17b, T18a, T18b |
| §4.7 Checkpoints, deadline, clock policy | T19a, T19b, T20a, T20b |
| §4.8 Hell 1 diagnosis | T21 |
| §4.9 Requalification, publication, `PERF_TARGETS` | T22a, T22b, T23 |
| §4.10 Shown texts | T10c (`history.item.earlier`, `history.item.earlier.title`, `history.open.stored.title`), T17a (`fullGrid.limit`, `error.fullGrid.workLimit`), T17b (`fullGrid.retry`, `fullGrid.skipped`, added to plan §4.10 during break-tasks, review 1 finding 14), T20a (`generation.timed`), T20b (`history.item.timed`) |
| §4.11 Compatibility, both apps, memory, documents | every task's Documentation and gates; the harness paragraph of the developer guides: T14a; the request-wall guide paragraphs: T20a |
| §5.1 IG-S-Q01 | T09a to T12 land before T15 |
| §5.1 IG-S-Q02 (extended by Q-IG5-3 (a)) | T20a |
| §5.1 IG-S-D1 | plan O-1 (no pool in this pack) |
| §5.1 IG-S-D2, IG-S-D5 (amended by Q-IG5-1 (a)) | T01 (foundation manifest), T02a to T03a, T03b (campaign manifest), every gate |
| §5.1 IG-S-D3 | T21 |
| §5.1 IG-S-D4 | T02c (`plain` at outer jobs 1), T22b (unchanged protocol) |
| §5.1 IG-S-D6 | none (moot after the freeze) |
| §5.1 Q-IG5-0 | this pack's location and branch |
| §5.1 Q-IG5-1 / Q-IG5-2 / Q-IG5-3 / Q-IG5-4 | whole pack / T15 to T18b / T19a to T20b / T22a, T22b, T23 |
| §5.1 Q-IG5-7 (the N1 exception to the gate of §4.3) | T04 (T04-B02) |
| §5.1 Q-IG5-8 (N3 not merged under the gate of §4.3) | T08 (T08-B02; evidence and `candidate.patch` only) |
| §5.1 Q-IG5-10 (no pilots of the T14 nominations in this feature) | T14c (`T14c-admission-rulings.md`); T22a, T22b; N-14 |
| §5.1 Q-IG5-11 (the Hell 1 route: a request to the rating feature) / Q-IG5-12 (the qualification manifest, pooled gate) | T21 (`hell1-diagnosis.md`); N-16; T23 (Hell 1 kept out) / T22a, T22b (step 2 and its stop point); 4.5 |
| §5.1 Q-IG5-13 (the six new offers accepted) | T23 (`T23-publication-table.md` as written) |
| §5.1 S-OD7 | T23 keeps Killer Hard and Expert hidden |
| §5.3 TD-1 / TD-2 / TD-3 / TD-4 / TD-5 | T17a, T17b / T03a (known-bad), T13a, T13b / T14b, T14c / T01, T04 to T08, T13b / T16 |
| §5.3 TD-6 / TD-7 / TD-8 / TD-9 / TD-10 | T15 to T18a / T10b, T10c / T02b / T01 / T19a, T19b, T20a |
| §6.1 B-1 / B-2 / B-3 / B-4 / B-5 / B-6 | T04 to T14a / T10c, T11 / T17b, T18a / T20a, T20b / T23 / T22b, T23 |
| §6.2 T-1 / T-2 / T-3 | T02a, T02b, T02c, T03a / every equal-result task / T03a, T04, T05, T08, T13b |
| §6.2 T-4 / T-5 / T-6 / T-7 | every equal-result task and T14a / every task / T04 to T08, T13b / T06, T07, T13b |
| §6.2 T-8 / T-9 / T-10 / T-11 | T09a to T12, T20b / T15, T16 / T17a, T17b / T19a, T19b, T20a |
| §6.2 T-12 / T-13 / T-14 | T18a, T18b / every task with documents / T22b |
| §7 Risks | the stop points and gates of each task |
| §8.3 Priced manifests | T01 (foundation), T03b (campaign, including T21's diagnosis), T22a (qualification); plan O-8 |
| §9 O-1 to O-7 | not in this pack; later owner or rating-feature decisions |
| §9 O-8 | T01, T03b, T22a (each ends with a stop for the owner's approval) |

## 4. Shared rules

### 4.1 Roles and commits

- The developer does not commit. The orchestrator verifies the gates and commits one task per commit with the
  message `improve-generating-v5 <ID>: <title>` (for example `improve-generating-v5 T04: N1: finned-fish pruning`).
- The developer never edits `tasks/` (the task files, this check-list, the pack author's later lists).
- A `QUESTION:` goes to the pack author through the orchestrator; the developer then waits for the ruling.

### 4.2 File conventions

- Every new or changed file: UTF-8 without BOM, CRLF line endings, no trailing whitespace, exactly one final newline.
- JavaScript: 2-space indent, single quotes, semicolons; at most 110 characters per line in `core/js/**` and
  `generator/js/**`; English comments only where the code is hard to follow; classic scripts on `SG` (no `import`,
  `export` or `require` in `core/js` and `generator/js`); harness files under `H` are Node CommonJS (`.cjs`).
  `FMT` checks the length of the lines the feature added or changed (its diff against `372112c8`) and of every line
  of a new file; a line over 110 characters that predates the feature is left as it is (ruling on T17a: the locale
  tables hold long literals that cannot be re-wrapped without changing their pieces), and a line a task edits anyway
  is wrapped like new code, changing only spaces and line breaks where it is not the task's own text.
- Every shown string goes through `SG.i18n.t()` and exists in English and Vietnamese, with the exact texts of the task.
- Colours only in `core/css/tokens*.css`. Links between pages are relative paths to the page.
- A new file in `core/js/**` must be added in the same task to: `generator/index.html`, `generator/tests.html`,
  `generator/tests/node-runner.js`, `generator/js/worker/gen.worker.js` (engine files only), `player/index.html`,
  `player/tests.html`, `player/tests/node-runner.js` and `player/help.html`. No task of this pack plans one; a
  developer who believes one is needed stops with a `QUESTION:`.
- When a task changes a path, a command or a number that a guide states, it updates `USERGUIDE.md` and
  `USERGUIDE.vn.md` or `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md` in both languages in the same task.

### 4.3 Test commands

| Name | Command (PowerShell) | Expected | Time limit |
|---|---|---|---|
| `QT-G <suites>` | `cd Q:\git\sudoku\generator; node tests/node-runner.js --suite=<suites>` | `0 failed`, exit 0 | 10 min |
| `QT-P <suites>` | `cd Q:\git\sudoku\player; node tests/node-runner.js --suite=<suites>` | `0 failed`, exit 0 | 10 min |
| `QS-G` (Generator complete quick set, by its shards) | the code block below | every shard `0 failed`, no throw | 20 min (MS18e: 555.6 s in sum) |
| `QS-P` (Player complete quick set) | `cd Q:\git\sudoku\player; node tests/node-runner.js` | `0 failed`, exit 0 | 10 min (MS18e: 118.3 s) |
| `FMT` | `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/check-format.cjs` (created by T01) | `format ok: <n> files`, exit 0 | 1 min |
| `SCOPE <allowlist>` | `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/check-scope.cjs --allow=<allowlist>` (created by T01) | `scope ok: <n> paths`, exit 0 | 1 min |
| `NORM <files>` | `cd Q:\git\sudoku; node generator/tests/artifacts/improve-generating-v5/tools/normalize.cjs <files>` (created by T01) | `normalized <n> files`, exit 0 | 1 min |
| `GUARD <paths>` (never changed by any task of the pack up to this one) | `cd Q:\git\sudoku; git --no-pager diff --stat 372112c8 -- <paths>` | empty output | 1 min |
| `GUARD-HEAD <paths>` (not changed by this task) | `cd Q:\git\sudoku; git --no-pager diff --stat HEAD -- <paths>; git status --porcelain -- <paths>` | both outputs empty | 1 min |

`QS-G` (the shards of `.github/scripts/generator-quick.json`, every Generator quick test exactly once):

```powershell
cd Q:\git\sudoku\generator
$q = Get-Content ..\.github\scripts\generator-quick.json -Raw | ConvertFrom-Json
foreach ($g in $q.groups) { foreach ($s in $g.shards) {
  node tests/node-runner.js "--suite=$($s.suites -join ',')"
  if ($LASTEXITCODE -ne 0) { throw "shard $($s.id) failed" } } }
```

- Quick suite names live in `generator/tests/suites/`, `core/tests/suites/` (run from either app) and
  `player/tests/suites/`. The **manual** suites are `generator/tests/manual/`: `difficulty`, `extra-regions`,
  `greater-than`, `jigsaw`, `killer`, `perf`, `variants`, `wordoku`. A named `--suite` selector loads a manual suite
  even without `--manual` (`generator/tests/node-runner.js:145-147`): never name one of them, never run `--all` or
  `--manual`, `soak.js`, `qualify.js`, `SG_DEEP=1` or the browser scripts, unless a task explicitly orders it inside
  an owner-approved manifest. Check every selector against these inventories before launch.
- `QS-G` and `QS-P` are not timed runs and do not use the lock.
- Never weaken, skip, delete or rewrite a test to make a run pass. A task states exactly which existing assertions it
  may update (for example a pinned key list that gains a new field); any other failure is a `QUESTION:`.
- Scope: every task gives a literal **Allowlist** for `SCOPE` (exact files and `/`-terminated directory prefixes,
  always including its `H/evidence/<ID>/`) and separately its **Frozen** paths for `GUARD-HEAD`. A prose exception is
  not an exclusion: only the two commands settle it. `SCOPE` sees the changes since `HEAD` (the commit at the task's
  entry) and the untracked files; the orchestrator, after adding its own execution-log edits, re-runs it with the
  task's allowlist plus `tasks/improve-generating-v5/` and `H/evidence/allowance.json`.

### 4.4 Timed runs and the lock

Commands that generate puzzles or run the engine on positions run through the machine's lock helper, from
`Q:\git\sudoku` (or `Q:\git\sudoku\generator` where the command says so): `record.cjs` (all its modes), `boundary.cjs`
(except `--validate`), `plain.cjs`, `census.cjs`, `profile.cjs`, `hell1-diag.cjs`, `sav11.cjs`, the pin scripts of
T04 and T08, the byte script of T10b, `perf.js` (every mode except `--hash-merge`, which reads ledgers and never
generates), `replay-fixtures.js` and `replay-goldens.js`
(`--check` and `--record`). File-only commands (`compare.cjs`, `stats.cjs`, `admission.cjs`, `soundness.cjs`, the
validators, `check-pinned.cjs`, `rebaseline.cjs`, the self-tests, the merges) run directly and never take the lock.
Development checks are not manifest runs: while building a task the developer may run, without the lock and outside
any manifest, commands that generate no puzzle, run no request and no finder or solver on a position, and time
nothing (`node --check`, self-test cases on built-in data, scripts that only read or rewrite text, argument refusals
that exit before any request, the quick suites of 4.3). They write nothing outside the task's Allowlist and are never
cited as gate evidence; every run of a harness script that does real work (a request, a position, a census, a
timing) is only its listed manifest invocation.

```powershell
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
Invoke-Dv3Node -Task 'IG5-<ID>-<label>' -NodeArgs @('<script>', '<arg>', ...)
```

It waits for the slot (at most 20 minutes, then it throws "No timing slot"), holds `%TEMP%\dv3-sudoku.lock`, kills
the command at 540 s and prints `<label> exit=<code> seconds=<s>`; a non-zero exit throws, except exit 1 when the
call has `-AllowExit1`. A locked command whose documented outcome includes exit 1 (a `DIFFER` that the task expects,
an artifact check with listed differences) is run with `-AllowExit1`; no locked command documents exit 2. A harness
command exits 2 for a command-level failure (invalid input, an exception), so `-AllowExit1` never hides one; an
existing script run with `-AllowExit1` whose crash would also exit 1 (the replay checks of T18a) counts as its
documented outcome only when its output shows the documented difference lines. Record every
such line in the task's evidence (`H/evidence/<ID>/runs.txt`). The helper prints that line with `Write-Host` (the
information stream, 6) and the command's own output goes straight to the console, so capture it from
`Q:\git\sudoku` with `Invoke-Dv3Node ... 6>&1 | Tee-Object -Append -FilePath
generator\tests\artifacts\improve-generating-v5\evidence\<ID>\runs.txt`
(PowerShell 7: UTF-8 without BOM, CRLF; the line is written even when the helper then throws; plain
`Tee-Object` without `6>&1` captures nothing). A throw that prints no line (the 540 s kill, no timing slot) is added
to `runs.txt` by hand with its message. A command that reaches 540 s, or a run that would
exceed its approved manifest allowance, is not retried, shortened or relabelled: stop and report. A locked invocation
that exits non-zero during its setup (loading its source, applying patches or probes, reading its inputs), before
its first request, position, fork or slot starts, and writes no output file, is a **setup failure**, not a run: its
lock line and message go to `runs.txt`, its seconds count as used in `allowance.json`, and once its cause is fixed
the same `argv` may run once more, in manifest order, when the family's remainder covers its bound, without an
amendment; the final report names the failure, its cause and the fix. A second setup failure of that invocation, or
any failure after work started (a request or slot begun, an output written, the 540 s kill), stops for a
`QUESTION:`; such a command is never repeated without a priced amendment approved by the owner.

### 4.5 Owner-approved manifests (plan 8.3)

Heavy suites, `perf.js` (also check-only), hash updates, the qualification and every locked command run **only inside
an owner-approved priced manifest**:

| Manifest | Written by | Covers | Approval |
|---|---|---|---|
| `H/manifests/foundation.json` | T01 | families F1a to F7 and FV: the self-tests, baseline, parity, smoke, census and boundary commands of T02a to T03a and their file-only verification | the owner, before T02a runs F1a |
| `H/manifests/campaign.json` | T03b (draft; the pack author prices and freezes it) | every command of T04 to T21, the file-only commands of T22a and T23 and the quick families of T23, by family (T03b step 2), with the orchestrator's verification | the owner, before T04 starts |
| `H/manifests/qualification.json` | T22a | the requalification of T22b (its cells, the merge and its two identity checks) and the orchestrator's verification | the owner, before T22b starts |

Enumeration rule: every command family contains its literal executable and arguments, output pattern, invocation
count, per-command ceiling, aggregate admitted allowance and permitted exit codes. A manifest includes preparation
and pre-edit recordings, self-tests, soundness re-solves, initial and extension slots, check-only merges and the
intended orchestrator verification. A file-only verification is named as such; it does not implicitly authorize
another generation. Conditional families say when they are omitted. No command is run merely because its family
name sounds covered: the developer runs exactly the `argv` of the family that its task names, in the manifest's
order. An approved allowance is never silently expanded.

Orchestrator verification of a task: the families `VERIFY-<ID>-<F>` (one per file-only family `<F>` of the task that
keeps an invocation once its writers are left out, each with `<F>`'s working folder; none when no such family
exists, for example T20a) and, where the task changes app files, `VERIFY-G-<ID>` and `VERIFY-P-<ID>` (the eight
Generator shards and the Player set, as `QS-G` and `QS-P`); T03b step 2 lists them. A verification copy whose
`argv` writes a file of the task (the `--difference` descriptor of a `-cmp` copy) must leave it byte-identical: the
orchestrator records the file's SHA-256 before the copy and compares it after; a change fails the verification. No
locked re-run without a priced amendment approved by the owner. When a task's code changes after its own
`QUICK-G-<ID>`/`QUICK-P-<ID>` run and the family's remainder cannot cover a complete new run, that run is reported as
superseded (never relabelled as final), the developer runs the affected suites as development checks (4.4), and the
orchestrator's `VERIFY-G-<ID>` and `VERIFY-P-<ID>` on the final code are the quick-set evidence; if one of them
fails, or the code changes after them (a fix round), the fixed tree takes one unit of the owner's **quick-set
reserve** (Q-IG5-9 (a): five units, each one complete Generator set of eight shards and one Player set, 1,100 s):
the orchestrator runs the literal `argv` of the task's `VERIFY-G-<ID>` and `VERIFY-P-<ID>` on the fixed tree,
renames the earlier outputs `verify-qs-prefix<n>-*`, and logs the use in `H/evidence/allowance.json`
(`manifests.quickSetReserve`: task, reason, seconds and outputs). The reserve covers quick sets only, never `E0`,
`H520`, `KGATE` or any other locked or file-only family; once it is spent, a further quick set needs a new priced
amendment.

Before a locked run the task **stops and reports** when the manifest is not approved, when the command is not listed
in it, or when its admitted bound exceeds the remaining approved allowance (`H/evidence/allowance.json`, kept by the
orchestrator). A command that runs past its per-invocation bound but ends before the 540 s kill keeps its result and
its whole time counts as used; the allowance is never raised, so the next command of the family is admitted only
when the remainder still covers its bound. The developer never edits an approved manifest. The qualification manifest
(T22b) instead pools its cell allowances within its approved total under the gate of T22b step 2 (Q-IG5-12): before
each cell its full 540 s ceiling plus the remaining file-only bounds are reserved, file-only deadlines are enforced and
every actual second is charged.

### 4.6 Harness commands (contract fixed by T02a, T02b, T02c and T03a)

Run from `Q:\git\sudoku`. The templates below describe the families of the manifests; the literal invocations are
those of the approved manifest. Each record set of a run is written to its own directory (`e0/`, `e1/`, `native/`):
the comparator reads every `*.json` of a directory and fails on a file of another schema. Every digest of a
manifest's text (`population.sha256` in records and descriptors, the corpus text that `windowPlan` checks) is the
SHA-256 of the file's text with CRLF turned into LF and a BOM removed, as the loader normalizes sources;
`population.shard` is the string `<k>/<n>`. A digest of a file that a tool writes and another reads as a whole
(`arms[].sha256`, `descriptor.sha256`, `rebasedFrom.sha256`) is the SHA-256 of its raw bytes as written.

| Name | Command | Expected |
|---|---|---|
| `E0 <ID>` | for k in 1..6: `Invoke-Dv3Node -Task 'IG5-<ID>-e0-<k>' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/record.cjs', '--mode=e0', '--source=tree', "--shard=$k/6", "--out=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/e0/e0-$k.json")`; then `node generator/tests/artifacts/improve-generating-v5/compare.cjs --mode=e0 --a=generator/tests/artifacts/improve-generating-v5/baseline/e0 --b=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/e0 --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json --difference=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/difference-e0.json` | `E0 EQUAL <count> keys`, exit 0 (`E0 DIFFER`, exit 1, with the first difference per key otherwise) |
| `E1 <ID>` | for k in 1..6: the same recorder with `'--mode=e1'` and `"--out=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/e1/e1-$k.json"`, plus `'--generator-version=2'` while version 2 is not the default (T16), without it from T18a on; then `compare.cjs --mode=e1 --a=generator/tests/artifacts/improve-generating-v5/baseline/e0 --b=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/e1 --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json --version-a=1 --version-b=2 --difference=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/difference-e1.json` | `E1 EQUAL <count> keys (<r> refusal-reason changes)`, exit 0 |
| `BND <ID> <families>` | `Invoke-Dv3Node -Task 'IG5-<ID>-bnd' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/boundary.cjs', '--families=<families>', '--reference=372112c8', '--out=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/boundary.json')` | `BOUNDARY EQUAL <cases> cases`, exit 0 (a `DIFFER` throws: stop) |
| `PLAIN <ID> <kernel> <block>` | `Invoke-Dv3Node -Task 'IG5-<ID>-plain-<n>' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/plain.cjs', '--kernel=<kernel>', '--block=<variant/level>:<from>-<to>', '--reference=<commit>', '--out=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/plain-<n>.jsonl')` | one JSON line per execution, exit 0 |
| `STATS <ID> <kernel>` | `node generator/tests/artifacts/improve-generating-v5/stats.cjs --kernel=<kernel> --in=generator/tests/artifacts/improve-generating-v5/evidence/<ID>` (file-only) | `PASS` (exit 0), `EXTEND <cells>` (exit 2), `INCOMPLETE <cells>` or `FAIL <cells>` (exit 1), with every statistic |
| `KGATE <ID> <kernel>` (the kernel gate) | every invocation of the manifest family `KGATE-<kernel>` (targets slots 1 to 10, controls slots 1 to 5), then `STATS <ID> <kernel>`; on `EXTEND <cells>` the invocations of `KGATE-<kernel>-ext` for exactly those cells (slots 11 to 20), then `STATS` again; stop and report on `FAIL` or `INCOMPLETE` | `PASS` |
| `WINDOW <ID>` (diagnostic, family `WINDOW-<ID>`) | after a `DIFFER` only, and only when the task's descriptor `difference-<m>.json` (`<m>` = `e0` or `e1`, written by the comparison above) has `eligible: true`: the two invocations of the family, `Invoke-Dv3Node -Task 'IG5-<ID>-window-a' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/record.cjs', '--window-from=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/difference-<m>.json', '--arm=a', '--out=generator/tests/artifacts/improve-generating-v5/evidence/<ID>/window-a.json')` and the same with `b`; then the `QUESTION:` | the two window files (`ig5-window-1`) |
| `H520 <ID>` | see 4.7 | all 520 records match |

`<commit>` for `PLAIN` is written `HEAD` in the manifests: the developer does not commit, so during a task `HEAD` is
the commit at the task's entry; every identity records the resolved commit, and the final report states it
(`git rev-parse HEAD` before any edit). The tree arm is the working copy. From T19a on (after the activation of
version 2 in T18a), `E0`
compares against `generator/tests/artifacts/improve-generating-v5/baseline/e0-v2`, written by T18a's file-only,
validated `tools/rebaseline.cjs` from T18a's E1 records (it checks the schema, the complete population, `ok`
outcomes, `effective.generatorVersion` 2 and default options in every record, and writes `comparisonMode: 'e0'`
with `rebasedFrom: { mode: 'e1', file, sha256 }`, the form T02a's schema reserves, each output validated with
`validateRecordFile`), then checked by an `E0` self-comparison of the complete new baseline (family
`REBASE-T18a`); it is never made by renaming files.

Reading `PLAIN`, `STATS` and `CENSUS` output (T02c rulings): a slot's four lines share one `request`, and each arm's
two lines share one `options` (arm B's may differ from arm A's only by the block's `--generator-version-b`, which no
task of this pack uses). Verdicts use only `readyMs` and `cpuMs`; the cold-wall totals per arm are context and are
not comparable between arms, because arm A reads its sources with `git show` (3.98 s against 0.53 s for the tree in
the T02c smoke run). The census is untimed: its two arms may run in parallel inside one lock slot, only its counts
and equality are evidence, and its lock seconds serve the allowance alone.

### 4.7 The 520 regression hashes, check-only (`H520 <ID>`)

```powershell
cd Q:\git\sudoku\generator
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
$dir = 'tests/artifacts/improve-generating-v5/evidence/<ID>/h520'
New-Item -ItemType Directory -Force $dir | Out-Null
$keys = 'classic4/veryEasy','classic6/veryEasy','classic6/hard','classic9/veryEasy','classic9/easy','classic9/normal','classic9/hard','classic9/expert','classic9/master','classic9/nightmare','mega12/normal','mega16/easy','diagonalX/easy','diagonalX/nightmare','hyper/hard','jigsaw9/normal','jigsaw9/master','killer/easy','killer/hard','greaterThan/normal','greaterThan/hard','samurai/easy','sohei/veryEasy','butterfly/normal','flower/normal','wordoku/normal'
foreach ($k in $keys) { $f = "$dir/" + ($k -replace '/', '-') + '.json'; Invoke-Dv3Node -Task ("IG5-<ID>-h520-" + ($k -replace '/', '-')) -NodeArgs @('tests/perf.js', "--hash-key=$k", "--hash-record=$f") }
node tests/perf.js "--hash-merge=$dir" --check-hashes
```

Expected: 26 lines `exit=0`, then the merge-check (file-only) exits 0 (all 520 records equal
`tests/fixtures/regression.js`); only T18a documents exit 1 for it. Never `--update-hashes` except in T18b. Only
inside the approved campaign manifest.

### 4.8 Evidence

Every task writes its evidence under `H/evidence/<ID>/`: `runs.txt` (every lock line), the outputs of its gates
(redirect with `*> H/evidence/<ID>/<gate>.txt` where a command prints to the console), and `report.md` (the final
report). Files there follow 4.2: a tool of the harness writes its output with CRLF and without BOM; after a console
capture, run `NORM` on exactly the captured evidence files before `FMT`. Never alter an unrelated file because `FMT`
reports it: a format problem outside the task's own files is a `QUESTION:`.

### 4.9 Activation and refresh as one unit (T18a, T18b)

If an authorized activation difference of T18a makes a quick-pinned artifact fail (for example a replay golden read
by `generator/tests/suites/replay.test.js:658-675`), T18a is not committed failing and no assertion is weakened: the
developer stops with a `QUESTION:`; the pack author then makes the activation and its listed refresh one atomic,
green acceptance and commit unit, with the approval of the artifact list as an intermediate stop. If every quick
gate stays green, the two-task sequence T18a then T18b stands. The artifact list never overrides a forbidden-path
guard and never admits an unpriced generator command.

## 5. Decisions register

Copied from `docs/improve-generating/plan.md` §5 (sources there); plan §§5.2 and 5.3 are mandatory read-only inputs.

| ID | Decision | Decided by | Date | Source commit | In this pack |
|---|---|---|---|---|---|
| IG-S-Q01 | `generatorVersion` and history v2 (stored puzzle and provenance) ship before the search changes; version-1 entries regenerate on the current path with a notice that they may differ | owner | 2026-11-14 | `8f6dfe01` (text at `477cd53`) | T09a to T12 before T15 |
| IG-S-Q02 | With a pool, the 120 s guard is the wall time of the request from its start; extended by Q-IG5-3 (a) to the single-worker and main-thread modes | owner | 2026-11-14, 2026-11-27 | `8f6dfe01`, `a9a013da` | T20a |
| Phase 0 | Official measurements once difficulty-v3 freezes; prototypes test-side | owner | 2026-11-14 | `8f6dfe01` | fulfilled |
| IG-S-D1 (OD-S5) | Selective pooling up to four workers, early-hit path, serial fallback; enablement after frozen CPU, cold and ready results; phone-class check before mobile | owner | 2026-11-15 | `099bef18` | no pool here (plan O-1) |
| IG-S-D2 | Narrowed, separately costed harness repair with actual native and no-op parity and no fallback to the old engine; amended by Q-IG5-1 (a): a new current-source harness, each validation manifest priced and approved | owner | 2026-11-15, 2026-11-27 | `099bef18`, `a9a013da` | T01 to T03b |
| IG-S-D3 (OD-S3) | Bounded diagnosis while Hell 1 stays unoffered; no bank before the final catalogue | owner | 2026-11-15 | `099bef18` | T21 |
| IG-S-D4 | Inner width four and outer `--jobs=1` for paired timing and budget verdicts; serial controls at outer `--jobs=1`; difficulty-v3's qualification unchanged | owner | 2026-11-15 | `099bef18` | T02c, T22b |
| IG-S-D5 | Reduced staged frozen round F0 to F6; amended by Q-IG5-1 (a): realised by plan v5's tasks, timed cohorts only inside approved manifests | owner | 2026-11-15, 2026-11-27 | `099bef18`, `a9a013da` | whole pack |
| IG-S-D6 | No preliminary SM5 before the freeze | owner | 2026-11-15 | `099bef18` | moot |
| Q-IG5-0 | Set-up: this repository, branch `improve-generating`, documents in `docs/improve-generating/`, task pack `tasks/improve-generating-v5/` | owner | 2026-11-27 | `5608985e` | this pack |
| Q-IG5-1 (a) | Serial-first scope and order of plan v5 and the new realization of IG-S-D2/D5; separate owner approval of the priced manifests | owner | 2026-11-27 | `a9a013da` | whole pack; T01, T03b, T22a |
| Q-IG5-2 (a) | Generator version 2 = B1 + S7-tail, activated once after provenance, with the artifact refresh its activation task lists (decides OD-S1) | owner | 2026-11-27 | `a9a013da` | T15 to T18b |
| Q-IG5-3 (a) | Anytime result at the 120 s guard, independent of any pool, request-wall deadline in every mode (decides OD-S2) | owner | 2026-11-27 | `a9a013da` | T19a to T20b |
| Q-IG5-4 (a) | One complete requalification after every approved change, under its priced manifest, then publication after acceptance with the `PERF_TARGETS` alignment | owner | 2026-11-27 | `a9a013da` | T22a to T23 |
| Q-IG5-7 (b) | N1 merged as a one-time exception; its Killer Hell 2 target recorded as failed (wall 1.079); later kernels keep the rule of plan 4.3 | owner | 2026-11-27 | `806ef940` | T04 (T04-B02); N2, N3, N4 and N6 unchanged |
| Q-IG5-8 (a) | N3 not merged (mega16 Nightmare 1.084 < 1.10 on its full 20-slot cohort); the code is kept as `evidence/T08/candidate.patch` | owner | 2026-11-27 | `fab92987` | T08 (T08-B02); later tasks run on a tree without N3 |
| Q-IG5-9 (a) | A reserve of five quick sets for fix rounds (5 x 1,100 s = 5,500 s), each use logged in `allowance.json` with its task and reason | owner | 2026-11-28 | `ae8f7ff2` | 4.5 (the reserve rule); first use T10c |
| Q-IG5-10 (b) | No pilots in this feature for the five items the T14 screen nominates (N5, N1b, N8, N7, S5a); T22 requalifies the planned bundle | owner (Discord) | 2026-11-28 | `61c9f699` | T14c rulings; T22a and T22b (no addition precedes them); N-14 |
| Q-IG5-11 (c) | The Hell 1 route after T21 is a request to the rating feature (its Hell 1 calibration, plan O-6), recorded only: an investigation, not authorization or proof of a rating change; Hell 1 stays unoffered in this feature | owner (Discord) | 2026-11-28 | `f0094bf6` | T21 (`docs/improve-generating/hell1-diagnosis.md`); N-16; T23 keeps every Hell 1 cell out |
| Q-IG5-12 (a) | `qualification.json` approved as priced (11,558 s), with the pooled gate (540 s plus the remaining file-only bounds reserved before each cell, file-only deadlines enforced, every actual second charged); an overrun that ends before 540 s keeps its result | owner (Discord) | 2026-11-28 | `f0094bf6`; approval recorded at `c60f806e` | T22b (step 2 and its stop point); 4.5 |
| Q-IG5-13 (a) | All six new offers accepted (Greater-Than Normal and Expert, Jigsaw 9 Nightmare, mega16 Nightmare, Samurai Hell 2, Sohei Nightmare; 85 of the 135 cells offered): T23 applies `T23-publication-table.md` (2026-11-28) as written, the two heavy-suite `PUBLISHED` lists included (edit only, never run) | owner (Discord, message 1576225687646376109) | 2026-11-28 | `65904934` | T23 |
| S-OD7 (difficulty-v3) | Killer Hard and Expert withheld until a later calibration | owner | recorded there | — | T23 |

Plan-author answers in force (plan §5.2, copied): IG-S-Q03 to IG-S-Q27 as listed in plan v4 section 7 (`7761da17`;
text at `477cd53`), read as follows (SA readings, no change): Q04 (S4 under the version) now covers B1; Q07 (total
ceiling under the version) covers S7-tail; Q13 (timed results) covers S6; Q19 (contract boundary) is made precise by
plan 4.1; Q20 and Q27 (kernel gate, CPU statistic) are applied by plan 4.3; Q22, Q24 and Q26 (protocol, telemetry,
F5b) apply to an admitted pool only; Q23 to T21. Q06 and Q12 stay superseded.

SA technical decisions (plan §5.3, copied; decided by SA-Opus and SA-Astra on 2026-11-27, round-1 documents at
`607edac9`, reasons in `docs/improve-generating/report.md`):

| ID | Decision | In this pack |
|---|---|---|
| TD-1 | S7-tail replaces B2: restarts 0 to 49 unchanged, then threshold x Luby, a total ceiling and an explicit unknown outcome | T17a, T17b |
| TD-2 | N4 only as completed-only reuse with a guard-prefix journal, conditional on its admission measurement | T03a, T13a, T13b |
| TD-3 | N5, N5a, N7, N8, K2, S5a, N1b and N4b only through the admission profile of T14 | T14b, T14c |
| TD-4 | Kernel targets, controls, thresholds, cohorts and the extension rule of plan 4.3 | T01, T02c, T04 to T08, T13b |
| TD-5 | B1 applies to the ordinary bounded oracles (Stage A and Stage B) only | T16 |
| TD-6 | The version-2 bundle is staged on an unreleased path and activated once (T18) | T15 to T18b |
| TD-7 | History v2 stores the compact result without dig log, timings and work; a restored entry replays only its solution, structure and final puzzle | T10b, T10c |
| TD-8 | The comparator fails on missing, extra or duplicate keys and exits non-zero on any difference | T02b |
| TD-9 | Confirmation cohorts use fresh seeds derived as in plan 4.3; MS18c seeds are the fitting and diagnostic population | T01 |
| TD-10 | S6 uses one checkpoint comparator, quality then `(attempt, sourceRank, ordinal)`, in the worker and the coordinator | T19a, T19b, T20a |

## 6. Named items

| ID | Description | Numbers | Routed to |
|---|---|---|---|
| N-1 | Output patterns of a family with several invocations are joined by `; ` in invocation order (T01 ruling); the sentence is to be written into T03b and T22a before they start | T01 interpretations 1 and 2 | SA-Opus (pack author), before T03b |
| N-2 | The owner's approval of `H/manifests/foundation.json` (12 families, at most 10,020 s) is recorded in the file before T02a starts | `totalBoundSeconds` 10020 | owner, then orchestrator |
| N-3 | The boundary list has no Killer or Greater-Than position (their Hard requests made no qualifying call). Accepted for T04, T05, T08 and T13b: the four bounded families read only units, peers and candidates, which those boards share with classic9 (`core/js/engine/model.js:79-127`); whole-request equality on them is E0's (6 Killer and 10 Greater-Than requests of the 55), and the geometry sharing of T07 is covered by E0 and T07's tests | 20 positions, 4,043 cases | pack author; reopen only if a kernel adds a cage- or sign-specific path to those families |
| N-4 | `modelOf` of `H/lib/positions.cjs` builds a model with `SG.model.create` only; before a Killer or Greater-Than position is ever added it must enable cage and sign propagation as `SG.pipeline.fromWire` does (`pipeline.js:354-360`) | none | any task that extends the boundary list |
| N-5 | Pricing input for the `BND` families of the campaign: preparation projection 24.666 s, one comparison about 6.5 s (4,043 cases, sharded), F6 used 31.981 s | 24.666 s; 6.5 s | SA-Opus, pricing of `campaign.json` (T03b) |
| N-6 | N1 kernel gate `FAIL` on Killer Hell 2 (T04 `stats.txt`): merged as a one-time owner exception, Q-IG5-7 (b) (`806ef940`), with Killer Hell 2 recorded as failed; the rule of plan 4.3 stays for every other kernel. Killer Hell 2's target rested on one slow analysis seed (2090100668: finned fish 45.4 % of solver time, N1 1.44); ten fresh slots imply about 11 % (an inference) | wall: sohei 1.801, Killer Hell 2 1.079, mega16 1.266; controls 1.005 to 1.031 | decided (owner); T14b profiles Killer Hell 2 on the source with N1 |
| N-7 | T04's two pinned fish positions are one state (calls 58 and 60, the two finned finders on the same candidates), both `null`; non-null Findings are covered by `BND` (72 fish cases) and `E0`. T08 step 1 pins two distinct classic9 states instead | W 184 and 240 | accepted (T04 ruling) |
| N-8 | N3 kernel gate `FAIL` on mega16 Nightmare (T08 `stats.txt`): not merged (Q-IG5-8 (a), `fab92987`); the code is kept as `H/evidence/T08/candidate.patch` (it lacks the second "Ownership." replacement of T08 step 6, to apply if N3 is ever proposed again, on fresh seeds); `SG.model.peerMatrix` does not exist on the tree | wall: Greater-Than Nightmare 1.174, mega16 Nightmare 1.066 (10 slots), 1.084 (20); controls 1.024 to 1.218 | decided (owner); a later plan only |
| N-9 | The archived MS17a mutant script `generator/tests/artifacts/difficulty-v3/MS17a/mutations.cjs` anchors on history fragments that T10a and T10c replaced (`:59-60`: `const VERSION = 1;`, `'sg.history.v1'`; and the old earlier-version note and button-title lines that T10c changed), so it no longer applies; no task of this pack and no CI tier runs it, and it stays unchanged as the MS17a record (AGENTS.md: heavy tools are not edited on a task's own initiative). Likewise `generator/design.md` §18 keeps its dated rows (`sg.history.v1`, "the worker wire (`v: 1`)"). T18a renames four MS17a/MS17b cases of `history.test.js` whose names stated the old rule (an equal or newer rating version shows no note); `docs/difficulty-v3/evidence/MS17a/inventory-generator.json` and `mutations-1.txt` keep the old names as their record | 2 fragments (T10a), the note and title lines (T10c), 4 test names (T18a) | none in this pack; re-anchor only if the owner orders that tool run again |
| N-10 | History v2 bytes (T10b): a stored samurai entry takes 21,222 bytes, so 100 take 2,122,200, 1.2 % over the plan's 2 MB stop; accepted by the pack author (no change to the snapshot or the 100 entries; plan §4.5 records it). The other six: 4,880 to 10,997 bytes. A version-1 entry with an unexpected `kind` is skipped by the migration (its bytes stay under `sg.history.v1`) | max 21,222; x100 2,122,200 | accepted (T10b ruling) |
| N-11 | The Play link carries no language: `SG.exchange.playerUrl` (`core/js/ui/exchange.js`) adds only the token and the active puzzle, and the Player takes `?lang=`, then its own stored choice (`sg.player.prefs.v1`), then the browser languages (`player/js/ui/i18n.js:57`). A Vietnamese Generator can therefore open an English Player in a fresh profile (T11 browser check). Pre-existing: each app keeps its own language (USERGUIDE, stored settings); not a T11 defect | 4 Vietnamese runs | a later plan only (it would change `exchange.js` and both guides) |
| N-12 | The developer guide's test counts are stale (Generator quick set "55 suites, 4,807 tests"; Player "32, 2,981 tests"; both languages): every task that adds a test moves them, so they are updated once, from T23's own quick runs. `generator/design.md` states the same Generator count (§15.1 and §18, "4,807 tests") and an undated count of the heavy suites ("1,029 tests together"; "1,029 tests, so 5,836 in all"), which depends on the published levels and which a quick-only task cannot measure: T23 synchronizes the quick count and removes the heavy count (`T23-publication-table.md` §5.2). T12's `storedDocument` puts `provenance` after the literal (before `wordoku` and `model`), not right after `seed`: accepted, because the Player's stored document is its own key set, read only as JSON and identified by `puzzleId(model, givens)` (`importer.js:612`); T12 step 3 now says so | Generator 4,878 tests, Player 3,009 at T12 | T23 step 4 (counts); accepted (T12 order) |
| N-13 | N4 not built: T13a's admission (`H/evidence/T13a/admission.md`) gave wall 1.049, CPU 1.007 over the five Killer Hell 2 pilot slots (needs 1.15 and 1.0; every puzzle unchanged). T13b and its campaign families (`SELFTEST-T13b`, `ADOPTED-T13b`, the quick, `E0`, `BND`, `H520` and `KGATE-N4` families of T13b and their verification copies) are skipped; T14a follows T13a; T14b's optional `N4.reuse` timer is absent (reported `false`). Like N1's, Killer Hell 2's N4 target rested on the one slow analysis seed 2090100668 | wall 1.049, CPU 1.007; per slot wall 1.017 to 1.105 | decided by the admission rule (T13a ruling) |
| N-14 | The T14 admission screen (`T14c-admission-rulings.md`) admitted no item; N5a, K2 and N4b cannot reach the gate. Five items are nominated for pilots, and none is run in this feature (Q-IG5-10 (b)): N5 (construction representation and key handling; combined bound 1.807), N1b (1.609; timer-inflated, needs an uninstrumented control), N8 (3.545; a later generator version only), N7 (4.837) and S5a (31.3), the last two pools under O-1 and IG-S-D1's gates. A later screen uses the as-recorded N5 reading and the open-point rulings of that file | bounds as listed; 9 of 12 cells failed in the instrumented screen | a later feature or version (plan O-3): a screen on its current source, then a pilot per item |
| N-15 | Version-1 leftovers after T18a, harmless and outside its scope: `history.js` keeps the plain recipe title `'history.open.title'` ("Generate this puzzle again" / "Tạo lại đề này", `:577-578`, `:699`, `:716`), now unreachable because every recipe gets the earlier-version title (T18a changes no text); `digger.js` no longer reads `options.generatorVersion` (`digLevelSteps` still forwards it, `:1532`, the pipeline passes it, `pipeline.js:268`, and the `digStage` comment, `:965-966`, documents it) | 1 title branch and its 2 texts; 1 option | a later clean-up, not this pack |
| N-16 | The Hell 1 route (Q-IG5-11 (c)): a request to the rating feature's Hell 1 calibration (plan O-6), with `docs/improve-generating/hell1-diagnosis.md` as its input: in T21's bounded sample (15 requests of classic9, diagonalX and samurai on the version-2 source) the band [2,400, 3,600) and the required tier (`nishioDeep`) never coincided (4,747 in-band candidates of 18,554, none needing the tier; every use of the deep step in Hell 2). An investigation only, not authorization or proof of the necessity of a rating change; Hell 1 stays unoffered in this feature, and later changes require separate approval and qualification | 15 requests; 18,554 candidates | the rating feature (out of this feature); nothing to do here |
| N-17 | Two targets that the T23 rule keeps are below the p95 of the T22b record: classic6 `hard` 350 ms (p95 366 ms) and diagonalX `normal` 200 ms (p95 231 ms). Plan 4.9 keeps an existing target (no refit, no cascade), so T23 changes neither; no host-load screen was recorded for the record, which is not strict-quiet timing evidence, and a later GP measurement decides | 366.0 > 350; 230.6 > 200 (ms) | a later GP measurement (out of this feature); nothing to do here |
| N-18 | The heavy tier registers its per-level cases from the offers (`OFFERED`, read from the registry, in the manual suites; the `PUBLISHED` map of `suites/mega.test.js` in its `SG_DEEP=1` branch), so after T23 it includes the added levels; T23 aligns only the two `PUBLISHED` assertions of `tests/manual/greater-than.test.js` and `jigsaw.test.js`. The retained budgets stay (design.md §15.1, three new contrasts: Greater-Than Normal 700 → 10,000 ms and Jigsaw Nightmare 5,000 → 10,000 ms, CV6 p95; mega16 Nightmare 10,000 → 30,000 ms, deep only), so a live failure there is an honest numerical result (for example Greater-Than Normal: p95 3,341 ms in the record against 700 ms × the time factor 2); `tests/perf.js` (the GP script) measures every offered cell, the six added ones included, against their board-budget targets (sohei nightmare: p95 29.5 s in the record against 30 s); the manual `perf` suite measures only its 19 smoke cells, and its substitution `greaterThan/normal` to `greaterThan/easy` stays (a quick `manual-corpus` test pins it). None of it runs in this feature | 3 contrasts; 6 cells | a later heavy-tier run (out of this feature); nothing to do here |
| | | | |

## 7. Summary

| ID | Start | End | Duration | AI credits | Commit |
|---|---|---|---|---|---|
| T01 | 2026-11-27 11:40 | 2026-11-27 11:51 | 11 min | 115.23 | see git log (improve-generating-v5 T01) |
| T02a | 2026-11-27 11:53 | 2026-11-27 12:10 | 17 min | 225.51 | see git log (improve-generating-v5 T02a) |
| T02b | 2026-11-27 12:11 | 2026-11-27 12:49 | 38 min | 276.08 | see git log (improve-generating-v5 T02b) |
| T02c | 2026-11-27 12:50 | 2026-11-27 13:04 | 14 min | 183.84 | see git log (improve-generating-v5 T02c) |
| T03a | 2026-11-27 13:05 | 2026-11-27 13:35 | 30 min | 503.09 | see git log (improve-generating-v5 T03a) |
| T03b | 2026-11-27 13:36 | 2026-11-27 14:25 | 49 min | 421.42 | see git log (improve-generating-v5 T03b) |
| T04 | 2026-11-27 14:27 | 2026-11-27 16:20 | 1 h 53 min | 163.00 | see git log (improve-generating-v5 T04) |
| T05 | 2026-11-27 16:21 | 2026-11-27 17:20 | 59 min | 188.35 | see git log (improve-generating-v5 T05) |
| T06 | 2026-11-27 17:21 | 2026-11-27 18:02 | 41 min | 76.34 | see git log (improve-generating-v5 T06) |
| T07 | 2026-11-27 18:03 | 2026-11-27 18:58 | 55 min | 130.48 | see git log (improve-generating-v5 T07) |
| T08 | 2026-11-27 18:59 | 2026-11-27 21:08 | 2 h 9 min | 268.04 | see git log (improve-generating-v5 T08; not merged) |
| T09a | 2026-11-27 21:10 | 2026-11-27 22:03 | 53 min | 148.97 | see git log (improve-generating-v5 T09a) |
| T09b | 2026-11-27 22:04 | 2026-11-27 22:54 | 50 min | 169.49 | see git log (improve-generating-v5 T09b) |
| T10a | 2026-11-27 22:55 | 2026-11-27 23:36 | 41 min | 130.99 | see git log (improve-generating-v5 T10a) |
| T10b | 2026-11-27 23:37 | 2026-11-28 00:26 | 49 min | 207.76 | see git log (improve-generating-v5 T10b) |
| T10c | 2026-11-28 00:27 | 2026-11-28 06:20 | 5 h 53 min (4 h 50 min waiting) | 208.03 | see git log (improve-generating-v5 T10c) |
| T11 | 2026-11-28 06:21 | 2026-11-28 07:08 | 47 min | 169.30 | see git log (improve-generating-v5 T11) |
| T12 | 2026-11-28 07:09 | 2026-11-28 07:55 | 46 min | 95.00 | see git log (improve-generating-v5 T12) |
| T13a | 2026-11-28 07:54 | 2026-11-28 08:08 | 14 min | 164.62 | see git log (improve-generating-v5 T13a) |
| T13b | skipped | skipped | — | 0 | none (N4 not built, T13a; N-13) |
| T14a | 2026-11-28 08:09 | 2026-11-28 08:47 | 38 min | 72.52 | see git log (improve-generating-v5 T14a) |
| T14b | 2026-11-28 08:48 | 2026-11-28 09:06 | 18 min | 232.75 | see git log (improve-generating-v5 T14b) |
| T14c | 2026-11-28 09:07 | 2026-11-28 09:30 | 23 min | 141.61 | see git log (improve-generating-v5 T14c) |
| T15 | 2026-11-28 09:33 | 2026-11-28 10:22 | 49 min | 88.20 | see git log (improve-generating-v5 T15) |
| T16 | 2026-11-28 10:24 | 2026-11-28 11:13 | 49 min | 351.26 | see git log (improve-generating-v5 T16) |
| T17a | 11:06 | 11:47 | 41 min | 211.90 | see git log (improve-generating-v5 T17a) |
| T17b | 11:49 | 12:21 | 32 min | 108.40 | see git log (improve-generating-v5 T17b) |
| T18a | 12:22 | 13:21 | 59 min | 327.05 | see git log (improve-generating-v5 T18a) |
| T18b | 13:22 | 13:47 | 25 min | 34.48 | see git log (improve-generating-v5 T18b) |
| T19a | 13:48 | 14:32 | 44 min | 174.01 | see git log (improve-generating-v5 T19a) |
| T19b | 14:33 | 15:27 | 54 min | 225.51 | see git log (improve-generating-v5 T19b) |
| T20a | 15:28 | 16:05 | 37 min | 212.85 | see git log (improve-generating-v5 T20a) |
| T20b | 16:06 | 16:32 | 26 min | 56.16 | see git log (improve-generating-v5 T20b) |
| T21 | 16:33 | 17:03 | 30 min | 219.16 | see git log (improve-generating-v5 T21) |
| T22a | 17:05 | 17:43 | 38 min | 194.25 | see git log (improve-generating-v5 T22a) |
| T22b | 17:48 | 19:25 | 1 h 37 min | 163.73 | see git log (improve-generating-v5 T22b) |
| T23 | 20:24 | 20:55 | 31 min | 192.68 | see git log (improve-generating-v5 T23) |
