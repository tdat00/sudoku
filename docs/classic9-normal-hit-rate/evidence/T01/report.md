# T01 report: priced run manifest

- Entry commit (`entry.txt`): `c29b3004e99d6200355806b6f6f7249e778b3acf` (production base `009920c3`;
  `git diff --stat 009920c3 HEAD -- core generator player` empty).
- Start 2026-11-29T19:37:55+07:00, end 2026-11-29T19:40+07:00.

## Build (`build.txt`, exit 0)

`MANIFEST 22 families, 285 invocations, locked bound 17324 s, file-only bound 1020 s, total 18344 s`

## Manifest table (`manifest/run-manifest.md`)

| Family | Task | Locked | Invocations | Reference s | Bound s | What |
|---|---|---|---:|---:|---:|---|
| H520-T02a | T02a | yes | 26 | 270.5 | 1200 | the 520 regression records, one ledger per combination (check-only) |
| H520-T02a-merge | T02a | no (file-only) | 1 | - | 60 | merge-check of the 26 ledgers against regression.js (no generation) |
| IDENT-T02a | T02a | yes | 3 | 146.1 | 311 | record identity of the direct populations, generatorVersion 3 (D3) |
| IDENT-T02b | T02b | yes | 2 | 35.3 | 114 | record identity after the activation: the 40 qualification inputs (pipeline) and the batch (default options) |
| H520-T02b | T02b | yes | 26 | 270.5 | 1200 | the 520 regression records on the version-3 tree |
| H520-T02b-check | T02b | no (file-only) | 1 | - | 60 | merge-check before the refresh (expected: 62 of 520 changed, exit 1) |
| H520-T02b-update | T02b | no (file-only) | 1 | - | 60 | the refresh of tests/fixtures/regression.js from the merged ledgers |
| H520-T02b-recheck | T02b | no (file-only) | 1 | - | 60 | merge-check after the refresh (expected: all 520 unchanged) |
| WIRE-T02b | T02b | yes | 5 | 59.8 | 242 | the five replay-wire records, one ledger each |
| WIRE-T02b-check | T02b | no (file-only) | 1 | - | 60 | merge-check before the write (expected: the listed fields, exit 1) |
| WIRE-T02b-write | T02b | no (file-only) | 1 | - | 60 | the refresh of tests/fixtures/replay-wire.js from the merged ledgers |
| WIRE-T02b-recheck | T02b | no (file-only) | 1 | - | 60 | merge-check after the write (expected: up to date) |
| GOLD-T02b | T02b | yes | 14 | 97.1 | 570 | the 14 replay goldens, one ledger each |
| GOLD-T02b-check | T02b | no (file-only) | 1 | - | 60 | merge-check of the goldens (expected: all 14 match) |
| GD-T03 | T03 | yes | 22 | 455.1 | 1351 | the manual difficulty suite in the 22 rows of MS18e |
| MANUAL-T03 | T03 | yes | 29 | 288.1 | 1318 | the per-level selections of the manual killer, jigsaw, wordoku and extra-regions suites (every offered level; I5 and CV6 of the level, killer CV6 once) |
| VARIANTS-T03 | T03 | yes | 5 | 186.5 | 1232 | the manual variants sweep (CV0 to CV7) of classic6 and the four multi-grid variants, one description each |
| GP-T03 | T03 | yes | 5 | 76.1 | 267 | the targeted GP check: 50 runs per cell against PERF_TARGETS (plan 4.5) |
| Q-T04 | T04 | yes | 135 | 3598.1 | 9519 | the 135 cells of the unchanged qualification protocol, one invocation each (pool qualification) |
| Q-T04-merge | T04 | no (file-only) | 1 | - | 300 | the merge of the 135 cells into one record (no generation) (pool qualification) |
| VERIFY-T02a | orchestrator | no (file-only) | 1 | - | 60 | hash merge-check of T02a |
| VERIFY-T02b | orchestrator | no (file-only) | 3 | - | 180 | hash, wire and golden merge-checks of T02b |

## Results

- Dry run (`dry-run.txt`): no throw; the 22 counts are 26, 1, 3, 2, 26, 1, 1, 1, 5, 1, 1, 1, 14, 1, 22, 29, 5, 5,
  135, 1, 1, 3 (as expected); no `runs.txt`, no ledger.
- Argv check (`argv.txt`): `argv check: 0 problems`.
- Selector check (`lists.txt`, `lists/`): 56 lines, every count as expected (GD 8 x 7, 1, rest 4 8 4 6 9 15 4 7 2 7
  10 5 5 3; killer 1 x 4; jigsaw 4 x 7; wordoku 6 x 6; extra-regions 3 x 12; variants 10 14 15 15 13).
- Self-tests (`selftest-*.txt`, `selftest/`): exits 0; `RUNNER SELFTEST 32 passed, 0 failed`,
  `HEAVY SELFTEST 30 passed, 0 failed`, `QUALIFICATION SELFTEST 17 passed, 0 failed`.
- `NORM` 7 files; `FMT` ok; `SCOPE` ok; `GUARD-HEAD` both outputs empty.

## Request

The owner approves `docs/classic9-normal-hit-rate/manifest/run-manifest.json` (22 families, 285 invocations, total
bound 18,344 s; expected about 1.85 h of machine time for the manifest families, plus the explicitly separate quick
sets and the orchestration and waits of the tasks) before T02a runs any family; the orchestrator records it as
`approval: { status: 'approved', owner: 'tdat00', messageId, approvedAt }`.
