# Run manifest amendment: T06 option (a) (classic9 Normal hit rate, S-AV14)

- **Feature, plan:** classic9-normal-hit-rate, docs/classic9-normal-hit-rate/plan.md (amendment of 2026-11-30), T06 option (a) of Q-c9n-pub-1.
- **Amends:** `docs/classic9-normal-hit-rate/manifest/run-manifest.json` (approved; sha256 `0aa650885584fc17f7b0a2a261a2acdb4d7fd6200d5e809b86c3b4f5133bd841`): one new family, nothing of the approved manifest changes.
- **Built by:** `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/build-amendment-t06.cjs` from R5 `docs/classic9-normal-hit-rate/evidence/T04/qualification.json` and R6 `docs/classic9-normal-hit-rate/evidence/T03/runs.txt`.
- **Rule:** locked: ceil(1.5 x referenceSeconds + 30), refused when it is not below 540 (no clamping). **Admission:** family: before a locked invocation the remainder of its family (aggregateBoundSeconds minus the seconds already used) must cover its bound; every actual second is charged. **Calibration:** C = 1.252, the largest ratio, among the MANUAL-T03 selections whose estimate count x R5 mean is at least 5 s (9), of their R6 seconds to that estimate.
- **Totals:** 1 family, 7 invocations; locked bound 365 s (6.1 min); the references add up to 101.3 s. Every invocation stays below the 540 s kill.
- **Approval:** none yet. The owner approves this amendment before any of its invocations runs; the orchestrator records it in `run-manifest.json` as `approval: { status: 'approved', owner, messageId, approvedAt }`; the runner refuses any other value.

| Family | Task | Locked | Invocations | Reference s | Bound s | What |
|---|---|---|---:|---:|---:|---|
| MANUAL-T06 | T06 | yes | 7 | 101.3 | 365 | the manual tests that the publication newly registers for the three gained cells, once: their per-level groups (I1 to I7 and CV6), their CV3 tests of the variants sweep and the renamed Wordoku refusal |

| # | Invocation | Selection (from `generator`) | Tests | Reference s | Bound s |
|---:|---|---|---:|---:|---:|
| 1 | C9N-T06-extra-regions-diagonalX-easy | `--suite=extra-regions` `--filter=> diagonalX easy: 20 puzzles >` | 3 | 6.201 | 40 |
| 2 | C9N-T06-jigsaw-expert | `--suite=jigsaw` `--filter=> expert: 20 puzzles >` | 4 | 73.157 | 140 |
| 3 | C9N-T06-wordoku-normal | `--suite=wordoku` `--filter=> normal: 20 puzzles >` | 6 | 7.900 | 42 |
| 4 | C9N-T06-variants-diagonalX-easy | `--suite=variants` `--filter=> variants: diagonalX > CV3 easy:` | 1 | 0.930 | 32 |
| 5 | C9N-T06-variants-jigsaw9-expert | `--suite=variants` `--filter=> variants: jigsaw9 > CV3 expert:` | 1 | 10.973 | 47 |
| 6 | C9N-T06-variants-wordoku-normal | `--suite=variants` `--filter=> variants: wordoku > CV3 normal:` | 1 | 1.185 | 32 |
| 7 | C9N-T06-wordoku-refusal | `--suite=wordoku` `--exact=wordoku > wordoku: variant definition and model (CV1, CV2) > refuses every level that the final qualification does not offer: hell1 and hell2` | 1 | 1.000 | 32 |

The literal argv, working folder, permitted exit codes (0 and 1: a failing test is an outcome for the result gate, not a runner stop) and the reference of every invocation are in `run-manifest.json`.
