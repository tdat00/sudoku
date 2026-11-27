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
| `H/lib/` | `load.cjs` (loader), `probes.cjs` (the probe table), `instrument.cjs` (instrumentation, request records, record schema) |
| `H/record.cjs`, `H/selftest.cjs` | the recorder and the self-test (part `a`; the later parts come with T02b to T03a) |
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

## Loader

`H/lib/load.cjs` exports `loadEngine({ source, patches, probes })`, `ENGINE_FILES`, `checkFileList()` and
`readSource(source, repoPath)`.

- **Files.** `ENGINE_FILES` are the 40 engine entries of `SOURCE_FILES` in `generator/tests/node-runner.js`
  (from `../core/js/engine/ns.js` to `assets/wordlists/isograms.vi.js`, relative to `generator/`), then the three
  fixtures `tests/fixtures/tool-records.js`, `perf-helper.js` and `regression.js`. `checkFileList()` throws unless the
  first 40 entries of the array in `node-runner.js` equal the first 40 of `ENGINE_FILES`, so a source list that
  moves is noticed. A file is named by its repository path (`core/js/engine/ns.js`, `generator/js/engine/rng.js`).
- **Sources.** `'tree'` reads the working copy; a commit reads `git show <commit>:<path>`; `{ blobs: [{ path, blob }] }`
  reads each file with `git cat-file blob` (used by the window mode of T02b only). A missing file or blob throws:
  there is no fallback to another source. Every text is converted from CRLF to LF and loses a BOM first.
- **Patches.** `patches` is `{ '<repoPath>': [[search, replacement], ...] }`; each `search` must occur exactly once
  (`patch does not match: <repoPath>`), and a listed path that is not loaded throws `patch not applied: <repoPath>`.
  Nothing runs before every file is prepared, so a failing call loads nothing.
- **One engine per process.** The files run with `vm.runInThisContext` in order; the flag is set before the first
  file runs, so a second call throws
  `one engine per process`.
- **Identity.** `loadEngine` returns `{ SG, identity }`, `identity` = `{ source, commit, files: [{ path, sha256,
  blob }], combined, patchSha, probeSha }`. `sha256` is the digest of the normalized text before patches, so one file
  has one value from the tree, from a commit or from its blob; `blob` is the git blob id; `combined` is the digest of
  the lines `path + ' ' + sha256`; `patchSha` and `probeSha` are digests of the patches and of the probe table, or
  null.

## Probes

`H/lib/probes.cjs` exports `PROBES` and `applyProbes(repoPath, text)`. A probe records the actual work position at one
`check()` of a bounded finder, so that a change which moves a check without changing the final work or the number of
checks is still seen. It is applied in memory only, after the patches, and never changes behaviour.

- **Entry** `{ id, file, fn, near, expr, optional }`. `fn` is the declaration text and must occur exactly once in the
  file (`probe anchor not found: <id>`; an absent `optional` entry is skipped). The body runs from that line to the
  line before the next line that starts with `  function ` or `  function* `. `near`, when given, must occur exactly
  once in the body (`probe near not unique: <id>`). The first `.check();` at or after `near` (or after the declaration)
  is the site (`probe site not found: <id>`); with its receiver (`ctx`, `run.ctx`, `r.ctx`), `<receiver>.check();`
  becomes `(SG.__ig5Probe && SG.__ig5Probe(<expr>, '<id>'), <receiver>.check());`.
- **Site ID.** The `id` of an entry is diagnostic metadata for the preparation of the boundary mode (T03a). The
  instrumentation ignores it, because a cache replay legitimately reaches an equal check from another source site;
  no record compares site IDs.
- **The table** is complete for the four bounded families at `372112c8`: 26 sites, in `tech-fish.js` (`fish.entry`,
  `fish.spend`), `tech-subset.js` (`left.entry`, `left.spend`), `tech-als.js` (`als.spend`, `als.enum`, `als.xz.cut`,
  `als.xz.pre`, `als.xz.post`, `als.checkpoint`, `als.sdc.cut`, `als.sdc.post`) and `tech-chain.js` (`chain.gate`,
  `chain.scan.entry`, `chain.scan.root`, `chain.refutes`, `chain.nishio`, `chain.charge`, `chain.tick`,
  `chain.construct.entry`, `chain.construct.geometry`, `chain.adjacency.units`, `chain.adjacency.rows`,
  `chain.grouped.entry`, `chain.grouped.root`, `chain.fallback`). The expression is the work counter in scope at the
  site (`run.work`, `r.work`, `work.used`, `guard.used`, `g.construction`, `g.construction + g.search`, or `'a' +
  ticks` for the adjacency loops).
- **Rule for later tasks.** A task that adds, moves or removes a `check()` inside a probed function, or adds a bounded
  function with a check, adds or changes an entry in the same task (T13b does so). The native and no-op parity of T02b
  proves that a probe never changes behaviour.

## Recorder

`H/lib/instrument.cjs` and `H/record.cjs`.

**Instrumentation.** `instrument(SG, 'native')` wraps nothing. `instrument(SG, 'full')` registers every technique
again, in list order, with a wrapper that keeps a stack of calls (`{ id, call }`) and a call digest, wraps
`SG.logicalSolver.solve` so that every `onPatternWork` record is hashed whole (the caller's own observer still runs),
and installs `SG.__ig5Probe`. The request budget is a copy of a plain budget whose `check` first adds
`<finder id>:<call>:<check ordinal>@<position>` (`-` without a probe) to the transcript. Per call: the digest of
`{ checks, result, observers }` in canonical JSON; every 64 consecutive calls of a finder form a chunk digest
(`chunks`). `runRequest(SG, { variant, level, seed, options })` runs the request with the existing
`withRequestedLevel` discipline (a hidden level is offered for that one call only and restored in `finally`) and
returns its record; an error of the pipeline is a record with `outcome: 'error'`, never a throw.

**Record file, schema `ig5-record-2`** (closed; `validateRecordFile` rejects the first bad path, before writing and in
every reader):

| Field | Content |
|---|---|
| `schema`, `comparisonMode`, `instrument` | `'ig5-record-2'`; `'e0'` or `'e1'`; `'full'` or `'native'` |
| `recorder` | the execution options: `generatorVersion` (the `--generator-version` value or null), `soundness`, `checkpoints` (booleans, false until T16 and T19a enable them) |
| `identity` | the identity of the loader |
| `population` | `{ manifest, sha256, shard }`: the corpus path, the digest of its normalized text and `'<k>/<n>'` |
| `requests[]` | `{ key: { variant, level, seed, options }, effective: { generatorVersion }, outcome, error, overridden, result, diagnostics }` |
| `rebasedFrom` (optional) | reserved for the rebaseline of T18a, never written by the recorder: `{ mode: 'e1', file, sha256 }`, allowed only when `comparisonMode` is `'e0'`, `instrument` is `'full'` and every request is `ok` with `key.options` `{}` and `effective.generatorVersion` 2 |

`key.options` is `{}` or `{ generatorVersion }`; `effective.generatorVersion` is `result.config.generatorVersion` when
the result has one, else 1 (the search before T09a is version 1; for an `error` request, the requested value, else
`SG.pipeline.GENERATOR_VERSION` when the loaded engine defines it, else 1). For
`ok`, `error` is null and `result` is `{ puzzleSha, regressionHash, exact, attempts, rating, work, warnings, target,
digLog, checks, transcript: { sha, perId }, findings, nulls, observers, recordCount, workSum, chunks }`
(`regressionHash` and `puzzleSha` are the 64-bit hash and the SHA-256 of the `perf-helper` serialization; `checks` is
the budget's check count; a native file has none of the last seven fields). For `error`, `error` is `{ code, message }`
and `result` is null. `diagnostics` holds `wallMs` and later fields; it is never compared.

**Command** (run from `Q:\git\sudoku`; always through the lock helper, see the check-list section 4.4):

```
node H/record.cjs --mode=e0|e1 --source=tree|<commit> --shard=<k>/<n> --out=<file>
     [--instrument=full|native] [--generator-version=<n>] [--corpus=<path>]
```

`--shard` takes `n` equal to the `shards` of the corpus and runs the requests of shard `k` in corpus order;
`--corpus` defaults to `H/manifests/corpus.json`; `--generator-version` is refused unless the loaded
`SG.pipeline.SUPPORTED_GENERATOR_VERSIONS` contains it. `--window-from`, `--soundness` and `--checkpoints` are
reserved (`reserved for T02b`, `reserved for T16`, `reserved for T19a`). The file is written with two-space
indentation, CRLF and no BOM, after validation; exit 0 when written.

**Self-test** (`node H/selftest.cjs --part=a`; no generation, not locked): the file list, the probe table on
`372112c8` and on the tree, a moved check, the patch errors, an observer-only change, the record schema (malformed
requests, the rebased form, the `recorder` block), request records on a stub pipeline, and the agreement of the three
sources. It prints `selftest a ok` only when every case has its verdict.
