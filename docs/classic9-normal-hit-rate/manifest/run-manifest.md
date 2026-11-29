# Run manifest: classic9 Normal hit rate (S-AV14)

- **Feature, plan:** classic9-normal-hit-rate, docs/classic9-normal-hit-rate/plan.md (Final at 009920c3), P0 to P3.
- **Built by:** `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-manifest.cjs` from R1 `docs/classic9-normal-hit-rate/evidence/sa-opus/runs.txt`, R2 `docs/difficulty-v3/evidence/MS18e/lock-log.jsonl` and R3 `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`.
- **Rule:** locked: ceil(1.5 x referenceSeconds + 30), refused when it is not below 540 (no clamping); the four multi-grid sweep descriptions fixed at 300; file-only: the fixed bound of the family; every bound finite, positive and below 540. **Admission:** family: before a locked invocation the remainder of its family (aggregateBoundSeconds minus the seconds already used) must cover its bound; pool qualification: before a cell the remainder of the pool must cover 540 plus the bounds of its file-only invocations still to run; every actual second is charged.
- **Totals:** 22 families, 285 invocations; locked bound 17324 s, file-only bound 1020 s, total 18344 s (5.10 h); the locked reference times add up to 5483 s (1.52 h). Expected machine time: about 6653 s (1.85 h; the locked references, with the 135 qualification cells at the seconds they used in improve-generating-v5 T22b (4,768.1 s, its execution log) instead of their unit sum; the quick sets, the reviews and the waits of the tasks are separate). Every invocation stays below the 540 s kill.
- **Approval:** approved by the owner (tdat00), Discord message 1576590139071930469 ("Q-c9n-M1 a"), 2026-11-29T13:26:20.783Z (20:26 +07:00). The owner approves the totals and the families below before any of them runs; the orchestrator records it in `run-manifest.json` as `approval: { status: 'approved', owner, messageId, approvedAt }`; the runner refuses any other value.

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

The literal argv, working folder, permitted exit codes and bound of every invocation are in `run-manifest.json`.
