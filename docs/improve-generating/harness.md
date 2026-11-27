# Harness of the improve-generating feature

This document describes the test-side harness that measures and checks the generator changes of
[plan.md](plan.md) (version 5). It is a feature document, not a guide: it is started by task T01 and extended by the
later harness tasks (T02a to T03b). The harness is not a quick suite and is not run by CI.

## Purpose

The harness freezes, before any measurement, what the later gates read, and then compares the generator source
against that frozen record:

- the correctness corpus and its shards (plan 4.2);
- the kernel table, the fresh confirmation seeds and the diagnostic seeds (plan 4.3);
- the priced manifests that the owner approves before any timed run (plan 8.3);
- the small tools every task uses (file format, scope, normalization).

It generates no puzzle in T01. Reference source: commit `372112c8` (the final plan; production code identical to
`main` at `1cfc810c`).

## Layout

The harness root is `generator/tests/artifacts/improve-generating-v5/` (`H` below).

| Path | Content |
|---|---|
| `H/tools/` | file-only tools: `check-format.cjs`, `check-scope.cjs`, `normalize.cjs`, `derive-seeds.cjs`, `build-corpus.cjs`, `validate-manifests.cjs` |
| `H/manifests/` | `kernels.json`, `confirm-seeds.json`, `diagnostic-seeds.json`, `corpus.json`, `foundation.json` (later `campaign.json`, `qualification.json`) |
| `H/evidence/<task>/` | the gate outputs and `report.md` of each task |
| `H/baseline/` | the frozen e0 baseline (T02b) |

All harness files are Node CommonJS (`.cjs`), run from the repository root `Q:\git\sudoku`, and written as UTF-8
without BOM, with CRLF line ends.

## Manifests

| File | Content | Written by |
|---|---|---|
| `kernels.json` | the kernel table of plan 4.3: targets with thresholds, controls, identity-only cells and slot counts | by hand (T01) |
| `confirm-seeds.json` | fresh confirmation seeds: 20 slots per target, 5 per control, per kernel and cell | `derive-seeds.cjs` |
| `diagnostic-seeds.json` | diagnostic seeds: 5 slots for each of `classic9/hell1`, `diagonalX/hell1` and `samurai/hell1`, and the admission pilot `pilot:killer/hell2` | `derive-seeds.cjs` |
| `corpus.json` | the correctness corpus: analysis, pinned, p50, p95, hell1 and regression requests, each with its expected cost and one of six shards | `build-corpus.cjs` |

Seeds come from `SG.rng.create(20261127).fork(<tag>).seed` with a collision counter `j`; a candidate is rejected when
it is a request seed of the MS18c qualification record, one of the 20 regression seeds, the analysis-only seed 1111 or
already chosen. The tags are recorded in the `rule` field of each seed file.

The priced manifests are listed in the check-list of the task pack (section 4.5):

| Manifest | Covers | Approval |
|---|---|---|
| `foundation.json` | the self-tests, baseline, parity, smoke, census and boundary commands of T02a to T03a, and their file-only verification (families F1a to F7 and FV; 10,020 s in all) | the owner, before T02a runs its first self-check |
| `campaign.json` | every command of T04 to T21 (written by T03b) | the owner, before T04 starts |
| `qualification.json` | the requalification of T22b (written by T22a) | the owner, before T22b starts |

Only an approved manifest admits a timed or heavy run. A manifest family lists its literal executable and arguments,
output pattern, invocation count, per-command ceiling, aggregate allowance and permitted exit codes; a run that is
not listed, or that would exceed the approved allowance, is not made. `approval` is `null` until the orchestrator
records the owner's approval (`{ "by": "owner", "date", "source" }`); a developer never records it and never edits
an approved manifest.

## Tools

All commands run from `Q:\git\sudoku`; `H` stands for `generator/tests/artifacts/improve-generating-v5`.

| Tool | Command | Expected output |
|---|---|---|
| Format check (`FMT`) | `node H/tools/check-format.cjs` | `format ok: <n> files`, exit 0; otherwise one `<path>:<line>: <problem>` line per problem, exit 1 |
| Scope check (`SCOPE`) | `node H/tools/check-scope.cjs --allow=<comma-separated files and directory prefixes ending with />` | `scope ok: <n> paths`, exit 0; otherwise `outside scope: <path>` lines, exit 1 |
| Normalizer (`NORM`) | `node H/tools/normalize.cjs <file>...` | `normalized <n> files`; touches only the named files |
| Seed derivation | `node H/tools/derive-seeds.cjs` | writes `confirm-seeds.json` and `diagnostic-seeds.json`; prints the number of seeds, exit 0 |
| Corpus builder | `node H/tools/build-corpus.cjs` | writes `corpus.json`; prints the request count and the shard sizes, exit 0 |
| Manifest validator | `node H/tools/validate-manifests.cjs` | `manifests ok`, exit 0; otherwise one `<code>: <text>` line per problem, exit 1 |
| Validator self-test | `node H/tools/validate-manifests.cjs --selftest` | one `rejected: <case>` line per built-in damaged copy, then `selftest ok` |

`check-format.cjs` checks the files changed since `372112c8` and the untracked files with the extensions `.js .cjs
.json .jsonl .md .html .css .txt .ps1`: no byte order mark, CRLF line ends only, no trailing space or tab, exactly one
final CRLF, and at most 110 characters per line in `core/js/` and `generator/js/` scripts.
`check-scope.cjs` compares the files changed since `HEAD` and the untracked files with its allowlist.
`validate-manifests.cjs` re-derives the seeds and the corpus in memory and compares them byte for byte with the
files, checks that every seed is distinct and outside the rejection set, that `kernels.json` equals the kernel table,
and that `foundation.json` follows its specification and the manifest rules (literal arguments, locked invocations
labelled `IG5-...` with `allowExit1` set exactly when exit 1 is permitted, positive integer bounds within the
540-second command ceiling, and a total equal to the sum of the aggregates).
