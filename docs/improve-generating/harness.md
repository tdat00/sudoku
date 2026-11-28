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
| `H/tools/` | file-only tools: `check-format.cjs`, `check-scope.cjs`, `normalize.cjs`, `derive-seeds.cjs`, `build-corpus.cjs`, `build-campaign.cjs`, `validate-manifests.cjs`, `check-pinned.cjs`, `admission.cjs` (T13a), `build-profile-list.cjs` (T14b), `admission-report.cjs` (T14c) |
| `H/manifests/` | `kernels.json`, `confirm-seeds.json`, `diagnostic-seeds.json`, `corpus.json`, `foundation.json`, `boundary-positions.json`, `boundary-cases.json`, `campaign.json` (draft, T03b; later `qualification.json`), `profile.json` (T14b) |
| `H/lib/` | `load.cjs` (loader), `probes.cjs` (the probe table), `instrument.cjs` (instrumentation, request records, record schema), `compare.cjs` (comparison, descriptor and window schemas), `plain-child.cjs` (one timed request in a fresh process), `census-child.cjs` (one census arm), `positions.cjs` (boundary positions: schema, validator, model and state), `boundary-child.cjs` (one boundary shard), `candidate-child.cjs` (applies a candidate patch to a source, T13a), `profile-patches.cjs`, `profile-hooks.cjs`, `profile-child.cjs` (the admission profile, T14b) |
| `H/candidates/` | test-side candidate patches: `n4-journal.cjs` (T13a) |
| `H/record.cjs`, `H/compare.cjs`, `H/plain.cjs`, `H/stats.cjs`, `H/census.cjs`, `H/boundary.cjs`, `H/profile.cjs`, `H/selftest.cjs` | the recorder (with the window mode), the comparator, the timing mode and its statistics, the census, the boundary mode, the profile runner (T14b) and the self-test (parts `a`, `b`, `c`, `d`, `e`, `g` and `h`) |
| `H/known-bad/` | the frozen withdrawn count-only N4 replay: `sa-opus-patches-607edac9.cjs` and `n4-count-only.cjs` (T03a) |
| `H/evidence/<task>/` | the gate outputs and `report.md` of each task |
| `H/baseline/` | the frozen e0 baseline (T02b): `e0/e0-1.json` to `e0-6.json` |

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
| `campaign.json` | every command of T04 to T21, the file-only commands of T22a and T23 and the quick families of T23, by family (written by `build-campaign.cjs` in T03b; see "Campaign") | the owner, before T04 starts |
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
| Campaign builder | `node H/tools/build-campaign.cjs` | writes `manifests/campaign.json` and `evidence/T03b/families.md`; prints the family and invocation counts, exit 0 (exit 2, nothing written, when `campaign.json` is already priced or approved and `--force` is not given) |
| Campaign builder self-test | `node H/tools/build-campaign.cjs --selftest` | builds the families of T04 and T20a in memory; `campaign selftest ok` |
| Qualification manifest builder | `node H/tools/build-qualification-manifest.cjs` | writes `manifests/qualification.json` and `evidence/T22a/over-450.txt`; prints the family count and the total bound, exit 0 (exit 2, nothing written, when the manifest is already approved and `--force` is not given; see "Qualification") |

`check-format.cjs` checks the files changed since `372112c8` and the untracked files with the extensions `.js .cjs
.json .jsonl .md .html .css .txt .ps1`: no byte order mark, CRLF line ends only, no trailing space or tab, exactly one
final CRLF, and at most 110 characters per line in `core/js/` and `generator/js/` scripts.
`check-scope.cjs` compares the files changed since `HEAD` and the untracked files with its allowlist.
`validate-manifests.cjs` re-derives the seeds and the corpus in memory and compares them byte for byte with the
files, checks that every seed is distinct and outside the rejection set, that `kernels.json` equals the kernel table,
and that `foundation.json` follows its specification and the manifest rules (literal arguments, locked invocations
labelled `IG5-...` with `allowExit1` set exactly when exit 1 is permitted, positive integer bounds within the
540-second command ceiling, and a total equal to the sum of the aggregates). For `campaign.json` it also re-derives
the families of the "Campaign" section in memory and compares them with the file (see there). When
`manifests/qualification.json` exists it is checked too (see "Qualification").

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
`SG.pipeline.SUPPORTED_GENERATOR_VERSIONS` contains it. `--soundness` and `--checkpoints` are reserved (`reserved for
T16`, `reserved for T19a`); `--window-from` is the window mode (see "Windows"). The file is written with two-space
indentation, CRLF and no BOM, after validation; exit 0 when written.

**Self-test** (`node H/selftest.cjs --part=a`; no generation, not locked): the file list, the probe table on
`372112c8` and on the tree, a moved check, the patch errors, an observer-only change, the record schema (malformed
requests, the rebased form, the `recorder` block), request records on a stub pipeline, and the agreement of the three
sources. It prints `selftest a ok` only when every case has its verdict.

## Comparator

`H/compare.cjs` (file-only, never locked) and `H/lib/compare.cjs`. Run from `Q:\git\sudoku`:

```
node H/compare.cjs --mode=e0|e1|noop --a=<dir> --b=<dir> --population=<corpus.json>
     [--version-a=<n> --version-b=<n>] [--difference=<file.json>]
```

- **Input.** Every `*.json` of each directory must be a record file (`ig5-record-2`) that `validateRecordFile`
  accepts; a file of another schema, a malformed file or a header whose `population.sha256` differs from the SHA-256
  of the `--population` file (its text with CRLF turned into LF and a BOM removed) fails. Metadata are checked, never
  read from a directory name: `e0` needs `comparisonMode: 'e0'` and `instrument: 'full'` in both arms (a rebased
  file is an `e0` file); `e1` needs `comparisonMode: 'e0'` in A, `'e1'` in B and `instrument: 'full'` in both, with
  `--version-a` and `--version-b`; `noop` needs `instrument: 'native'` in A and `'full'` in B.
- **Keys and population.** The key of a request is `variant/level:seed|` plus the canonical JSON of `options`
  without `generatorVersion`. Each arm must hold exactly the requests of the population (`requests[].key` of
  `corpus.json`, each once): a missing, extra or duplicate key in either arm fails, even when both arms miss it.
  `<n>` in the output is the size of the population.
- **Options.** `e0` and `noop`: equal `options` and equal `effective.generatorVersion` per key. `e1`:
  `effective.generatorVersion` is `--version-a` in A and `--version-b` in B, and the options are otherwise equal.
- **Outcomes.** `e0`: an `error` row in either arm is a difference unless both arms have `error` with equal `code`
  and `message`. `e1`: any `error` row fails (a success needs both requests completed). `noop`: errors must be
  identical.
- **Fields of `result`.** `e0`: every field (deep equality of the canonical JSON). `noop`: `puzzleSha`,
  `regressionHash`, `exact`, `attempts`, `rating`, `work`, `warnings`, `target`, `digLog`, `checks`. `e1`: `puzzleSha`,
  `regressionHash`, `exact`, `attempts`, `rating`, `target`, `warnings`, and `digLog`, whose only allowed difference is
  an entry with `op: 'reject'` that has `reason` `'techniques'` in A and `'tooHard'` in B (counted); the `checks` of B
  are at most those of A. `diagnostics` and `overridden` are never compared.
- **Output and exit code.** `E0 EQUAL <n> keys`, `E1 EQUAL <n> keys (<r> refusal-reason changes)` or
  `NOOP EQUAL <n> keys`, exit 0. Otherwise one `DIFF <key>: <path>: A=<value> B=<value>` line per failing key (the
  first differing path, values cut to 200 characters; `missing in A`, `extra in B` or `duplicate in A (<n> records)`
  for a key problem), after it `first differing chunk: <finder> chunk <i>` when both requests are `ok` and a chunk
  digest differs, then `<MODE> DIFFER <d> of <n> keys`, exit 1. A file problem prints `<MODE> INVALID: <file>:
  <problem>` lines and exits 1; every refusal of an argument exits 1.
- **`--difference=<file>`** (`e0` and `e1`; refused with `noop`) writes the difference descriptor below after
  validating it, with two-space indentation, CRLF, no BOM and no time stamp. It is not written when an input file is
  invalid.

**Self-test** (`node H/selftest.cjs --part=b`; file-only, not locked): the comparator on built-in record files (equal
arms in every mode; a key missing in both arms, an extra and a duplicate key; different options and versions; equal and
different errors; an observer-only change; a moved check; refusal reasons both ways; another population digest and
wrong metadata), the descriptor and window schemas, `windowPlan`, `windowSource`, the capture of a window on a stub
engine, and the pinned check on built-in records. It prints `selftest b ok` only when every case has its verdict.

**Pinned check.** `node H/tools/check-pinned.cjs --in=<dir>` loads `generator/tests/fixtures/regression.js` and, for
every record of the directory whose key is `<combo>:<seed>` with `<combo>` one of the 26 combinations of the
check-list (4.7) and `<seed>` one of the 20 fixture seeds, compares `regressionHash` with the fixture hash of that
pair; an `error` row on such a pair is a mismatch. It prints `PINNED MATCH <m> of <m>` (m at least 26), exit 0;
otherwise every `PINNED MISMATCH` line, `PINNED FAIL <p> problems (...)`, exit 1.

## Windows

When a comparison differs, the first differing finder chunk can be re-run on its own, so that the first divergence is
reported without re-running the corpus.

**Difference descriptor `ig5-difference-1`** (closed; `validateDifferenceFile` rejects the first bad path):
`{ schema, mode: 'e0' | 'e1', eligible, reason, population: { manifest, sha256 }, request, arms, finder, chunk, first,
count }`.

- `eligible: true`: `reason` null; `request` `{ variant, level, seed }`; `arms` `{ a, b }`, an arm being `{ file,
  sha256, instrument: 'full', recorder, options, identity, chunkDigest }` (the record file's name, the SHA-256 of its
  bytes, its `recorder`, the request's `key.options`, the file's `identity` with its per-file blob ids, and that
  arm's recorded digest of the named finder chunk, null when only the other arm has it; every file digest is taken of
  the raw bytes, only manifest texts are LF-normalized); `finder` a
  technique id; `chunk` an integer of at least 0 (64 consecutive calls of the finder per chunk); `first` equal to `chunk
  * 64 + 1`; `count` 64. The request is the first failing key in population order whose records are `ok` in both arms
  and whose chunks differ; the finder is the first, in ascending code-point order of the union of both arms' `chunks`
  keys, with a chunk whose digest differs or exists in one arm only, and the chunk is the first such index.
- `eligible: false`: `reason` `'equal'` (the comparison was equal) or `'no-chunk-difference'` (it differed but no key has
  a chunk difference between two `ok` records); `request`, `arms`, `finder`, `chunk`, `first` and `count` are null.

**Window file `ig5-window-1`** (`validateWindowFile`): `{ schema, descriptor: { file, sha256 }, arm: 'a' | 'b',
request, options, finder, first, count, reproduced, calls: [{ call, checks, result, observers }] }`.
`descriptor.sha256` is the SHA-256 of the descriptor's bytes; `reproduced` is true when the re-run request's
`result.chunks[finder][chunk]` equals the arm's `chunkDigest` in the descriptor, false when it differs (or the request
failed or made no such chunk), null when the descriptor has no `chunkDigest` for the arm; `calls` holds at most `count`
entries with consecutive `call` ordinals from `first`.
Per call, `checks` (the `<ordinal>@<position>` entries), `result` (the Finding or null; `{ "threw": true }` when the
call threw) and `observers` are the data that the call digest of `instrument.cjs` is taken of.

**`windowPlan(descriptor, corpusText, arm)`** (pure) returns `{ identity, recorder, request, options, finder, first,
count }` for the arm and throws unless the descriptor passes `validateDifferenceFile`, is eligible, has a
`population.sha256` equal to the digest of `corpusText`, and its request is a request of that corpus.
**`windowSource(identity, treeSha256s)`** chooses the source: the recorded commit for an arm recorded from a commit;
for an arm recorded from the tree, `'tree'` when every file of the working tree still has its recorded `sha256`
(`treeSha256s` maps a repository path to the normalized SHA-256 of the file), else `{ blobs }` from the recorded blob
ids (an earlier task's records, committed since).

**Window mode.** `node H/record.cjs --window-from=<descriptor.json> --arm=a|b --out=<file>` reads the descriptor and the
corpus named by `population.manifest`, plans the window, loads the arm's sources with probes from the chosen source,
and refuses (exit 1, `window source changed`) unless the loaded `identity.combined` equals the recorded one and the
recorded `patchSha` is null; `recorder.checkpoints: true` is refused (`reserved for T19a`), `soundness` is not
reproduced. It instruments `'full'`, installs the capture (`attachWindowCapture`), runs that one request with the
recorded options and writes the calls of `finder` with ordinals `first` to `first + count - 1` (fewer when the request
makes fewer), with `reproduced` (exit 0 whether it is true, false or null; a false value says that the source no
longer gives the recorded chunk). It never runs a second request. A task runs it only through its family `WINDOW-<task>`, after a `DIFFER`
with an eligible descriptor.

## Baseline

The frozen e0 baseline is the correctness corpus recorded at `372112c8`, full instrumentation, in six shards
(`H/baseline/e0/e0-1.json` to `e0-6.json`; family F2 of `foundation.json`, six locked invocations of
`record.cjs --mode=e0 --source=372112c8 --shard=<k>/6`). Every equal-result task compares its own records with it
(`compare.cjs --mode=e0`, or `--mode=e1` for version 2). Two file-only checks accept it:

- `node H/tools/check-pinned.cjs --in=H/baseline/e0` prints `PINNED MATCH <m> of <m>`: the pairs of the corpus that
  belong to the 520 regression hashes reproduce `generator/tests/fixtures/regression.js`;
- the parity run (family F3): the same six shards recorded from the working tree with `--instrument=native` (no
  probe, no wrapper), written to `H/evidence/T02b/native/`, then
  `node H/compare.cjs --mode=noop --a=H/evidence/T02b/native --b=H/baseline/e0 --population=H/manifests/corpus.json`
  prints `NOOP EQUAL <count> keys`: the probes and wrappers change no puzzle, rating, work, warning, target, dig log
  or check count.

The baseline is never regenerated by a later task; from T19a on, the rebased `baseline/e0-v2` of T18a replaces it
for `E0` comparisons.

## Timing

The plain mode measures a kernel against the commit it replaces, with no probe and no wrapper (plan 4.2, 4.3; IG-S-D4:
outer jobs 1, every command through the lock helper).

**Commands** (from `Q:\git\sudoku`; `H` as above):

| Command | Purpose |
|---|---|
| `node H/plain.cjs --kernel=<N1\|N2\|N3\|N6\|N4\|SMOKE> --block=<variant/level>:<from>-<to> --reference=<commit> --out=<file.jsonl> [--generator-version-b=<n>] [--patch-b=<module>] [--pilot]` | locked: runs the slots `from` to `to` (1-based slots of that cell in `confirm-seeds.json`, or with `--pilot` in `diagnostic-seeds.json`, see "Admission"; at most 10 per block) |
| `node H/stats.cjs --kernel=<K> --in=<dir>` | file-only: reads every `*.jsonl` of `<dir>` for that kernel and prints the statistics and the verdict |
| `node H/lib/plain-child.cjs --source=tree\|<commit> --request=<variant/level>:<seed> [--generator-version=<n>] [--patch=<module>]` | one request in a fresh process; started by `plain.cjs` only |

`SMOKE` has two built-in slots of `classic9/nightmare`: slot 1 seed 1, slot 2 seed 3781267577.

**One slot** is four fresh processes in sequence, at the positions 1, 2, 3, 4 with the arms A, B, B, A (A =
`--source=<reference>`, B = `--source=tree`). The child loads the engine with `loadEngine` (no probe, no
instrumentation), runs the request as `runRequest` does (`withRequestedLevel`, then `SG.pipeline.run` with
`SG.budget.create({ ms: 120000 })`) and prints one JSON line; `plain.cjs` appends to the output, at once and with CRLF, one
line per execution:

`{ kernel, cell, slot, seed, position, arm, request, options, source, commit, patchSha, outcome, readyMs, coldMs,
cpuMs, puzzleSha, exact, error }`

`request` is `{ variant, level, seed }`; `source` is the combined digest of the loaded files (`identity.combined`),
`commit` the resolved commit or `tree`, `readyMs` the duration of `SG.pipeline.run` (`performance.now()`), `coldMs` the
time from process start to the result, `cpuMs` user plus system CPU around the run (`process.cpuUsage()`),
`puzzleSha` the SHA-256 of the serialized puzzle. `outcome` is `ok` or `error` (an engine error, `budget.exceeded`
included, in `error`); a child that ends by the 125,000 ms watchdog (`spawnSync` timeout, SIGKILL) or exits abnormally
gives `timeout` or `abnormal` with null measurements. Nothing is retried or replaced. When the lock stops the block at
540 s the lines already written stay. `plain.cjs` refuses an `--out` that exists, and exits 0 only when every slot has
its four lines.

**Valid slot** (`stats.cjs`): exactly the four positions 1 to 4, with the arms A, B, B, A; the frozen seed of
`confirm-seeds.json` for that kernel, cell and slot (the line's `seed` and `request.seed`); the same `request` in the
four lines and the same `options`, source and `patchSha` in the two lines of an arm (the B arm may carry
`--generator-version-b`, so its `options` need not equal those of A); the A lines from one commit that is not the tree
and the B lines from the working tree; `outcome: ok`, positive finite `readyMs` and `cpuMs`; four equal `puzzleSha`.
A reference source or tree source that differs from the one of the other slots of the input (the most frequent one)
also makes the slot invalid. A duplicate position, a wrong seed, a foreign source or a malformed line therefore makes
the slot invalid; a line that is not JSON makes the whole result `INCOMPLETE input`. Lines of another kernel are
ignored.

**Statistic.** Slot ratio `sqrt((A1 * A2) / (B1 * B2))`, on `readyMs` (wall) and on `cpuMs`; cell statistic: the
geometric mean of its slot ratios. Required slots: targets 1 to 10 (1 to 20 as soon as any of 11 to 20 is present),
controls 1 to 5. An invalid or missing required slot makes the cell `INCOMPLETE`; no ratio is printed for it.

**Verdicts** (thresholds only from `H/manifests/kernels.json`):

- target: `EXTEND` when only the slots 1 to 10 exist and `abs(wall - threshold) <= extensionMargin`; otherwise `PASS`
  when `wall >= threshold` and `cpu >= cpuTargetMin`, else `FAIL`. With twenty slots there is no further extension;
- control: `PASS` when `wall >= controlMin` and `cpu >= cpuControlMin`, else `FAIL`.

**Output.** One line per cell, `<cell> <role> slots=<n> wall=<x.xxx> cpu=<x.xxx> <verdict>` (`slots` counts the valid
required slots; an invalid slot is listed below its cell), the cold-wall and CPU totals per arm over the valid slots
(reported, not judged), then `PASS`, `EXTEND <cells>`, `INCOMPLETE <cells>` or `FAIL <cells>` (`FAIL` before
`INCOMPLETE` before `EXTEND`). Exit 0 for `PASS`, 2 for `EXTEND`, 1 otherwise. `SMOKE` checks only execution, identity,
puzzle parity and completeness: it prints the statistics without a verdict and `SMOKE OK` (exit 0) when both slots
are valid, else `SMOKE INCOMPLETE classic9/nightmare` (exit 1).

## Admission

The admission of N4 (T13a; plan 4.4 N4 item 1) times a test-side candidate against the source at the entry of T13a on
the five pilot seeds of Killer Hell 2, before any production change. It uses the plain mode (above) with two options,
a candidate patch and one file-only tool.

**Options of `plain.cjs`** (T13a):

| Option | Meaning |
|---|---|
| `--patch-b=<module>` | a CommonJS patch module, passed as `--patch=<module>` to the B children only; the A children run the reference unpatched. The path is relative to `Q:\git\sudoku` and must exist |
| `--pilot` | the slots of the block are read from `diagnostic-seeds.json`, cell key `'pilot:' + <variant/level>` (`pilot:killer/hell2`: five slots), instead of `confirm-seeds.json`; refused with `SMOKE` and when repeated. `stats.cjs` is not used for such a block |

Every line gains `patched: true|false` (true for a B line run with `--patch-b`).

**The candidate**, `H/candidates/n4-journal.cjs`, exports the patch `{ 'core/js/engine/tech-chain.js': [[search,
replacement], ...] }` of three pairs: the code of plan 4.4 N4 item 2 (a `WeakMap` keyed by the solver's `ctx` with one
entry per solve: the complete grouped graph, its adjacency and the journals of their checks) inserted before the
comment of `groupedAttempt`, and the two call sites (`buildGraph` in `groupedAttempt`, `searchAdjacency` in
`scanGrouped`) replaced by the reusing functions. A reuse replays the journal of the construction's checks and of the
adjacency's checks, so the parent budget is asked as often, and ends a call at the same work, as without the reuse.
`H/lib/candidate-child.cjs --source=<commit> --patch=<module>` loads that source with the patch and prints the
identity as one JSON line (exit 0), or the error (exit 1); `H/evidence/T13a/candidate.sha256` pins the file's
SHA-256, and `selftest.cjs --part=e` checks the pin, that the patch applies at the commit of
`H/evidence/T13a/entry.txt` (never at the tree) with its `patchSha`, the rule below and the options above.

**Rule** (`H/tools/admission.cjs --in=<dir>`, file-only): reads every `admit-*.jsonl` of `<dir>` and `<dir>/entry.txt`
(the entry commit). A slot, 1 to 5 of `pilot:killer/hell2`, is valid by the rule of `stats.cjs` ("Valid slot", above,
with the pilot seed of `diagnostic-seeds.json`) and also: its A lines are unpatched (`patched: false`, `patchSha`
null) and run the entry commit, its B lines have `patched: true` and the `patchSha` of the candidate file, and the
five slots share one A source and one B source. Slot ratios are those of `stats.cjs` (`readyMs` for the wall, `cpuMs`
for the CPU); the statistics are their geometric means. Output: one line per slot (`slot <n> wall=<x.xxx>
cpu=<x.xxx>`, or the reason it is not valid), then

- `ADMITTED wall=<x.xxx> cpu=<x.xxx>`: all five slots valid, wall at least the Killer Hell 2 target of N4 in
  `kernels.json` (1.15) and CPU at least `cpuTargetMin` (1.0); exit 0;
- `NOT BUILT wall=<x.xxx> cpu=<x.xxx>`: all five valid, otherwise; exit 0;
- `INCOMPLETE <slots>`: a slot missing or not valid, `input` added for a malformed line; exit 1.

**Commands** (from `Q:\git\sudoku`; `H` as above): for each block of the family `ADMIT-T13a` (`killer/hell2:1-4`,
then `5-5`), through the lock helper,

`node H/plain.cjs --kernel=N4 --pilot --block=killer/hell2:<from>-<to> --reference=HEAD
--patch-b=H/candidates/n4-journal.cjs --out=H/evidence/T13a/admit-<b>.jsonl`

(`HEAD` is the entry commit: nothing is committed during the task), then `node H/tools/admission.cjs
--in=H/evidence/T13a` saved as `admission.txt` (`ADMIT-T13a-stat`). The pack author rules on `admission.md`
(the entry commit, the candidate's SHA-256, the four `readyMs` and `cpuMs` of every slot, the verdict): "admitted"
starts T13b, "not built" records the result and skips T13b.

## Census

The census proves that a change leaves every complete board model and every full-grid fork of the MS18c request seeds
as it was (plan 4.2 `census`, TD-9).

`node H/census.cjs (--variant=<id> | --all) --a=<tree|commit> --b=<tree|commit> [--tail-b=luby] --out=<file.json>`
(locked). `--all` is the 13 MS18c variants except `classic4` and `classic6`. One child per arm per variant
(`H/lib/census-child.cjs`; the two arms of a variant run side by side, the variants one after the other).

**Child lines.** For every seed of every cell of the variant in
`docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`: `rng = SG.rng.create(seed)`, `model =
def.build({}, rng.fork('model'))`, one line `{ seed, modelSha }`, then for `a` = 1 to
`SG.digger.defaultMaxAttempts(cellCount)` the fork `SG.fullGrid.generate(model, rng.fork('grid#' + a), budget,
{ stepEvents: false, stats })` with a fresh `SG.budget.create({})`, as `{ seed, fork: a, solutionSha, stats, checks:
budget.nodes, error }`. `modelSha` is the SHA-256 of the canonical JSON of the whole enumerable model (keys sorted,
every array's order kept, typed arrays as arrays: `variantId`, `cellCount`, `digits`, `units`, `cellUnits`, `peers`,
`unitMeta` with `partial`, `cages`, `inequalities`, the whole `layout` with `cellRegion`, `symbols`, `fixedCells`, and
any other key). `--tail=luby` is refused until T17a adds the option to `SG.fullGrid.generate`.

**Population and comparison.** The expected population is every seed of the variant and every fork 1 to the default
attempts (8 up to 81 cells, 4 up to 144, else 2, from the cell count of the qualification record). A missing, extra
or duplicate `{ seed }` or `{ seed, fork }` line in either arm fails. Compared per line: `modelSha`, `solutionSha`,
`stats`, `checks`, `error`.

**Output.** The file holds, per variant, `{ variant, sources: { a, b }, forks, models, equal, firstDifferences,
maxRestarts, maxBacktracks, tailForks }` (one object for `--variant`, an array for `--all`); `tailForks` counts the
forks whose `stats.attempts` exceeds 50 in either arm. On success the command prints `CENSUS EQUAL <forks> forks,
<models> models (<variants>)` and exits 0; otherwise it prints the differences and exits 1.

**Self-test.** `node H/selftest.cjs --part=c` (file-only, built-in lines) prints `selftest c ok` when every rule above
holds: slot ratio, geometric mean, extension, an incomplete slot of each kind, a control below 0.95, the smoke
rule, and census lines that differ only in one part of the model or lack a fork.

## Boundary

The boundary mode proves the guard-prefix contract of plan 4.1 (E0: what is published when the parent stops at any
check ordinal) for the four bounded finder families: `fish` (`finnedXWing`, `finnedSwordfish`), `leftovers`
(`lawOfLeftovers`), `als` (`alsXz`, `sueDeCoq`, the enumerator) and `chain` (`forcingChain`, `forcingChainLong`). For a
finite, frozen list of cases every check ordinal of a call is failed on purpose, every local cap is tried at its
boundary, and the published record of the candidate must equal the reference's (T-1, T-3, TD-2). It also reports the
frozen copy of the withdrawn count-only N4 replay as a failure.

**Positions** (`H/manifests/boundary-positions.json`, schema `ig5-boundary-positions-1`, validated by
`validatePositionsFile` of `H/lib/positions.cjs`): `{ schema, reference, positions }`; a position is exactly
`{ positionId, family, kind, request, recipe, model, candidates, value, primer, measured, free }`.

- A **captured** position (`kind: 'captured'`) comes from the canonical solve of a request, `SG.logicalSolver.solve(
  result.model, result.givens, { collectSteps: false })` with every `find` wrapped: the first two calls per (request,
  family) whose unfailed run, on a fresh context and a copy of the state, makes at least one check.
  `positionId` is `<variant>.<level>.<seed>.<family>.<n>`; `request` is `{ variant, level, seed, call }` (`call` is the
  1-based number of the find call in that solve); `model` is the plain `SG.pipeline.toWire(result).model`; `candidates`
  and `value` are plain integer arrays of `model.cellCount` entries (the spelling is `value`, singular, as
  `SolveState.value`; a misnamed key is rejected with its path); `measured` is the technique that was called. The
  requests are `classic9/nightmare:1`, `diagonalX/nightmare:2`, `jigsaw9/master:21`, `killer/hard:3`,
  `greaterThan/hard:13` and `samurai/easy:5`, generated on the reference with `withRequestedLevel`.
- A **fixed** position (`kind: 'fixed'`) names a `recipe` and has `request`, `model`, `candidates` and `value` null:
  `als.m16-all3` (`alsXz`; a 16 x 16 box grid, every candidate mask 3), `als.m16-two` (`alsPatterns.enumerate`; the same
  grid, two candidates per cell from `SG.testkit.rng.create(1)`), `als.sdc-base` (`sueDeCoq`; classic 9 x 9 with
  `R1C1` and `R1C2` = 1234, `R1C5` = 12, `R2C3` = 34), `als.samurai-blank` (`sueDeCoq`; the 369-cell blank Samurai
  board of the fixtures), `chain.c4-blank.fresh` and `chain.c4-blank.primed` (`forcingChainLong`; a blank classic 4 x 4,
  the primed one first runs `forcingChain` to completion on the same context, outside the measured interval).
  `loadFixtures(source)` runs `core/tests/fixtures/classic.js` and `testkit.js` of the source after the engine.
- `free` is the reference's unfailed run of the measured interval: `{ checks: [{ ordinal, position, siteId }], work,
  capHit, outcome }`, ordinals counted from 1. The site ID is the id of the probe at that check (`H/lib/probes.cjs`); it
  only selects where an injection goes and no comparison reads it, because a candidate may reach an equal check from
  another source site.
- `modelOf(SG, position)` is `SG.model.create(position.model)` for a captured position and the recipe's model for a
  fixed one; `stateOf(position)` is the plain state of a captured position; `build(SG, position)` is a fresh
  `{ model, state }` of either kind. Every consumer (the child, the validator, the pin scripts of T04 and T08) uses these.
  The model is created as the schema says, with no `SG.comboTable.enablePropagation` or `SG.ineq.ensureExtension`
  call (`SG.pipeline.fromWire` makes them): a Killer or Greater-Than position runs without those extensions, in both
  arms alike.

**Adapters.** Every case calls its position's measured callable through exactly one adapter, on its own fresh model,
state and context (`SG.techniques.createContext(model, { budget: injector, onPatternWork: recorder })`):

| Measured | Call | Limit cases | `work` and `capHit` from |
|---|---|---|---|
| `finnedXWing`, `finnedSwordfish` | `SG.fishSearch[id](model, state, ctx, {})` | `work`: `{ workLimit }` | the observer record |
| `lawOfLeftovers` | `SG.leftoverPatterns.find(model, state, ctx, {})` | `work`: `{ workLimit }` | the observer record |
| `alsXz`, `sueDeCoq` | `SG.alsPatterns.findXz` / `findSueDeCoq(model, state, ctx, {})` | `work`: `{ workLimit }` | the observer record |
| `alsPatterns.enumerate` | `enumerate(model, state, ctx, SG.alsPatterns.createWork(), undefined)` | `work`: `createWork(w)`; `records`: `limits` `{ records: r }` | `work.used` and `result.capHit` (an observer record is a case failure) |
| `forcingChain` | `SG.chainSearch.groupedForcing(model, state, ctx, { id, minLength: 1, maxLength: SHORT_MAX, fallback: true })` | `work`: `workLimit`; `groups`: `groupLimit` | the observer record |
| `forcingChainLong` | the same with `minLength: SHORT_MAX + 1`, `maxLength: 12`, `fallback: false` | as `forcingChain` | the observer record |

For a captured position the preparation also runs the registered finder (`SG.techniques.get(measured).find`) on a fresh
context; a Finding or observer record that differs from the free adapter call stops it (`adapter differs from the
finder: <positionId>`).

**The parent budget** (`createInjector` of `H/lib/boundary-child.cjs`) wraps `SG.budget.create({})` and counts every
`check()` of the measured interval, the unprobed ones of `constraints.propagate` included: `sticky.k<k>` throws
`budget.exceeded` at check `k` and at every later one; `transient.k<k>` only at check `k`; `cancel` throws
`budget.cancelled` from check `k` on; `error` throws an unexpected error at check `k`. A thrown error propagates
out of the finder, which leaves no record. The transcript of a case is the list `ordinal@position` (`-` without a probe).

**Cases** (`H/manifests/boundary-cases.json`, schema `ig5-boundary-cases-1`): `{ schema, reference, positionsSha256,
cases }`, a case `{ caseId, positionId, mode, param, required, reference: { outcome, capHit, work } }` with `caseId =
positionId + '.' + mode + '.' + param text` (`k3`, `50001`; `free` has no param text). Per position:

| Mode | `param` | Which |
|---|---|---|
| `free` | `{}` | the unfailed run |
| `sticky`, `transient` | `{ k }` | every k from 1 to K, K the checks of the free run |
| `cancel.<site>`, `error.<site>` | `{ k }` | k the first check of the free run at that site, for the sites `chain.construct.entry`, `chain.adjacency.units`, `chain.grouped.root`, `als.enum`, `als.xz.pre`, `als.checkpoint`, `fish.entry`, `left.entry` that it reaches; and `cancel.mid`, `error.mid` at k = ceil(K / 2) |
| `work` | `{ w }` | W - 1, W, W + 1 (W the free run's work), 255, 256, 257, and p - 1, p, p + 1 for every work position p recorded at `als.checkpoint`, `als.xz.pre`, `als.xz.post`, `als.sdc.post`, `chain.construct.geometry`, `chain.grouped.entry` or `chain.fallback`; for `als.m16-all3` also 49,999, 50,000, 50,001; negative values are skipped |
| `records` | `{ r }` | `als.m16-two` only: 4,095, 4,096, 4,097 |
| `groups` | `{ g }` | a chain position whose free graph has G >= 1 additional nodes: G - 1, G, G + 1 |

The six required cases are `als.m16-all3.work.{49999,50000,50001}` (cap `work`) and
`als.m16-two.records.{4095,4096,4097}` (cap `records`). Every `work`, `records` and `groups` case is run once on the
reference with its own explicit limit and its `reference` field records that run's outcome, cap and work; a required
case that does not end with its cap stops the preparation (`required case not reached: <caseId>`, nothing written); an
optional case that ends without a cap while its limit exceeds W + 1 repeats the free run and is dropped and listed in
`unreachable`. The `reference` of a `free` case is the free run's; the injected cases (`sticky`, `transient`, `cancel`,
`error`) are not run by the preparation, so their `reference` is `{ outcome: null, capHit: null, work: null }`: their
reference result is the reference arm of the comparison. `outcome` is `finding`, `none`, `complete`, `incomplete` or
`error:<code>`.

**Projection** (`H/evidence/T03a/projection.json`, schema `ig5-boundary-projection-1`): `{ reference, positionsSha256,
casesSha256, cases, required, unreachable, projectedSeconds }`. The two digests are the SHA-256 of the raw bytes of the
two files; `projectedSeconds` is the sum over positions of the free run's seconds times the position's number of
cases, doubled for the two arms, plus 10 %. It is checked against the remaining allowance of the manifest family
before any comparison runs; a case is never dropped to fit it.

**The frozen list at `372112c8`** (prepared once, `IG5-T03a-prepare`): 20 positions (14 captured, 6 fixed) and 4,043
cases (1,865 `sticky`, 1,865 `transient`, 53 `cancel`, 53 `error`, 166 `work`, 18 `groups`, 3 `records`, 20 `free`),
12 optional cases dropped as `unreachable` (the limits 255, 256 and 257 on four fish positions whose whole call is
shorter), projected 24.666 s; `positionsSha256` `464d2125...b343d`, `casesSha256` `85987157...d0c78`. The captured
positions come from three of the six requests: `classic9/nightmare:1` (2 fish, 1 ALS, 2 chain), `diagonalX/nightmare:2`
(2 fish, 2 ALS, 2 chain) and `jigsaw9/master:21` (2 fish, 1 leftovers). The solves of `killer/hard:3`,
`greaterThan/hard:13` and `samurai/easy:5` gave no call of the four families whose unfailed run makes a check, so those
requests add no position: Killer and Greater-Than boards are not in the list, and the Samurai board is covered by
`als.samurai-blank` only.

**Commands** (from `Q:\git\sudoku`; `H` as above):

| Command | Purpose |
|---|---|
| `node H/boundary.cjs --prepare --reference=<commit>` | locked: captures the positions, runs the free runs and the cap cases on the reference, writes the three files |
| `node H/boundary.cjs --validate` | file-only: checks the three files and prints `cases ok <n>` (exit 0) or the problems (exit 1) |
| `node H/boundary.cjs --families=<fish,leftovers,als,chain\|all> --reference=<commit> [--candidate-patch=<module>] --out=<file.json> [--shards=<n>]` | locked: the comparison |
| `node H/lib/boundary-child.cjs --source=<s> (--capture=<variant/level>:<seed> \| --free \| --positions=<file> --cases=<file> \| --stdin) [--only=<ids>] [--families=<list>] [--patch=<module>]` | one shard; started by `boundary.cjs` only |

`--validate` checks: the positions file (`validatePositionsFile`); the schemas of the cases file and the projection;
that `positionsSha256` and `casesSha256` equal the SHA-256 of the two files; that every family has a captured
position and cases; that the six fixed positions, the six required cases (with `required: true` and the cap of their
kind) and `chain.c4-blank.primed.sticky.k3` are present; that every case id follows its position, mode and param; and
that the `sticky` and `transient` cases of a position are exactly k = 1 to K.

**Comparison.** It refuses a list whose digests or reference do not match the files and `--reference`, and an `--out`
that exists. The reference arm (`--reference`) and the candidate arm (the working tree, with `--candidate-patch` applied
in memory when given) run side by side; each arm is split by position into `--shards` (default 6) child processes of
near equal weight (the cases of a position times its checks); the cases are independent, so the split changes no result.
Per case a record holds `{ outcome, finding (digest and head), error, observers, work, capHit, records, complete,
transcript (count, digest, 32-entry chunk digests, first and last 8 entries), failure }`. Compared: all of them; never
a site ID. `failure` is a case failure of its own (`unexpected observer record`, `expected one observer record`, a
primer that threw). On success the command prints `BOUNDARY EQUAL <cases> cases` and exits 0; otherwise one line
`<caseId>: <first difference>` per differing case (the first 60, the known-bad case first; all of them are in the
`--out` file) and `BOUNDARY DIFFER <d> of <cases> cases`, exit 1. The `--out` file (`ig5-boundary-result-1`) holds the
identities of both arms, the digest of each arm's records and every difference. A failure of the command itself (a
child that fails, a list that does not match) exits 2.

**Known-bad.** `H/known-bad/sa-opus-patches-607edac9.cjs` is a byte-for-byte copy (with CRLF) of the patch file of
SA-Opus at `607edac9`; `n4-count-only.cjs` exports its patch `n4` under the repository path
`core/js/engine/tech-chain.js`. With `--candidate-patch` pointing to it, `--families=chain` must end `BOUNDARY DIFFER`
and list `chain.c4-blank.primed.sticky.k3`: the reference stops the long call's construction at work 256 with an
incomplete graph, the count-only replay does not.

**Self-test.** `node H/selftest.cjs --part=d` (file-only, built-in data and stubs, no finder is run on a position)
prints `selftest d ok` when: the validator accepts a built-in set and rejects one without the chain family, one without
`als.m16-all3.work.50001`, one whose `als.m16-two.records.4097` has no cap and one without the known-bad case;
`validatePositionsFile` rejects `values` for `value`, a `value` of the wrong length and a fixed position with a state;
a captured classic 4 x 4 position written by the writer and read back is rebuilt by `modelOf` and `stateOf` to the
original model (canonical JSON) and state; the six recipes build their models and states; the injector fails at the
ordinal given in each mode; and the case runner, with stubbed finders, keeps the primer outside the measured interval
and publishes no record for a propagated error.

## Profile

The admission profile (plan 4.3, T14b) measures, on the faster tree engine, the time of the exact mechanisms that
each conditional item of plan 2.2 would change, so that T14c can screen the items on numbers. Nothing is built and
no production file changes: the measuring code is added in memory, through the loader's `patches`, in one child
process.

**The list.** `node H/tools/build-profile-list.cjs` (file-only) writes `manifests/profile.json`
(`ig5-profile-1`): 24 requests `{ key, variant, level, seed, rank, budget, ms }`, `key` being
`<variant>/<level>:<seed>` as in the corpus, `budget` and `ms` copied from the cell and the request of
`docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`. For each of the twelve cells (mega16 Nightmare,
sohei Nightmare, jigsaw9 Nightmare, greaterThan Nightmare, killer Hell 2, samurai Hell 2, greaterThan Normal,
greaterThan Expert, diagonalX Expert, killer Master, killer Nightmare, classic9 Hell 1) the p50 then the p95
request, by the rule of T01 (the cell's requests sorted by `ms`, ties by `index`; indices `ceil(0.5 n) - 1` and
`ceil(0.95 n) - 1`).

**The patches.** `lib/profile-patches.cjs` exports `PATCHES` (the `patches` object of `loadEngine`), built from one
table. A *wrap* entry turns `function NAME(PARAMS) {` into that line, then `return SG.__ig5Time('<timer>', NAMERaw,
arguments);`, `}` and `function NAMERaw(PARAMS) {`: the original body stays under the new name. An *inline* entry
replaces its exact text once. Every required search occurs exactly once in its file; the optional entry (N4's
`reusableGraph`) is included only when its anchor occurs exactly once in the tree file read when `PATCHES` is built,
and otherwise left out and reported `false` in the `optional` object of each line.

| Item | File | Anchor | Kind | Timer; sub-timers (when their condition holds) |
|---|---|---|---|---|
| N5, N5a | `core/js/engine/tech-chain.js` | `function constructGraph(...)` | wrap | `N5.construction` (every real construction, from `buildGraph` or from the miss path of `reusableGraph`; a replayed hit calls nothing); `N5a.capped` when the call threw `WORK_CAP` or `GROUP_CAP` (`capHit` `'work'` or `'nodes'`) |
| N5 | same | `function searchAdjacency(...)` | wrap | `N5.adjacency` (the occurrence scan and the link tables) |
| N5 | same | `function scanGrouped(...)` | wrap | `N5.search` (the breadth-first search and its scratch, `N5.adjacency` inside it subtracted) |
| N4 (context) | same | `function reusableGraph(...)` | wrap, optional | `N4.reuse` (hits and misses together) |
| N7 | `generator/js/engine/digger.js` | `const objectiveResult = objective(...)` | inline | `N7.pool` (the pool evaluations of `digGuidedSteps`) |
| N8 | same | `const keeper = createKeeper(...)` | inline | none: `SG.__ig5Keeper = keeper` makes the request's shared keeper visible |
| N8 | same | `function rateCounted(...)` | wrap | `N8.rate`; `N8.keeperInBand` at entry when `caps && caps.local` and `SG.__ig5Keeper !== undefined && SG.__ig5Keeper.distance < 1000` |
| N1b | `core/js/engine/tech-fish.js` | `function finnedOf(...)` | wrap | `N1b.cover`; `N1b.coverEmpty` when the result is null |
| N4b | `core/js/engine/tech-als.js` | `function enumerate(...)` | wrap | `N4b.enumerate`; at entry of a `sueDeCoq` call whose last `alsXz` call on the same `ctx` had equal `limits`, the same complete units and equal `state.candidates` and `state.value` (copies taken at that call's entry): `N4b.reusable` when that call returned `complete === true`, else `N4b.afterIncomplete` (never counted as reusable) |
| K2 | `core/js/engine/dfs-solver.js` | `next.candidates.set(cand);` | inline | counter `K2.dfsCopy` (copies and copied cells per search branch) |

N4 is not built (T13a), so the `reusableGraph` anchor is absent from the tree and `optional['N4.reuse']` is `false`.
The N4b and N8 conditions are the items' stated predicates (a complete, uncapped predecessor; the shared keeper in
band at the rating call's entry), not proxies.

**The hooks.** `lib/profile-hooks.cjs` exports `install(SG, stack)` (`stack`: the running finder ids, kept by the
child), which defines `SG.__ig5Time`, `SG.__ig5Count`, `SG.__ig5Keeper` (undefined) and `SG.__ig5Profile` (`timers`
and `counters`) before the engine loads, and returns `{ profile, reset }`. `SG.__ig5Time(name, fn, args)` evaluates
the entry conditions for `name`, calls `fn.apply(null, args)`, evaluates the exit conditions with the outcome, adds
the elapsed `performance.now()` milliseconds to `name` and to each sub-timer whose condition held, unless a call of
the same `name` is already running (a nested call adds nothing), then returns the value or rethrows the error.
`SG.__ig5Count(name, n)` adds 1 to `<name>.count` and `n` to `<name>.cells`. `timers` is `{ name: { ms, calls } }`
and holds only the timers that ran: a timer that never ran is absent, never 0.

**The child.** `node H/lib/profile-child.cjs --keys=<k1,k2,...>` installs the hooks, loads the tree engine with
`PATCHES`, wraps at run time every registered technique's `find` (the stack of running finder ids and, per id,
`calls` and `ms`; context only) and `SG.model.cloneState` (counter `K2.clone`), and runs the requests one after the
other with `SG.fixtures.toolRecords.withRequestedLevel`, `SG.budget.create({ ms: 120000 })`, trace `off` and an
`emit` sink that keeps the `t` of each `fullGrid` start event with its attempt, and the `t` of `done`. Before each
request the timers, counters and `SG.__ig5Keeper` are reset. One JSON line per request: `{ key, identity: { commit,
combined, patchSha }, optional: { 'N4.reuse' }, wallMs, outcome: 'ok' | 'error', error, exact, attempts, level,
cellCount, timings, timers, counters, finders, attemptStarts, doneT, k2UnitMs }`. `k2UnitMs` is the time of 100,000
`Int32Array.prototype.set` copies of `cellCount` cells, measured once per model size, before the request.

**The blocks.** `node H/profile.cjs --block=<from>-<to> --out=<file.jsonl>` runs one child for the requests `from` to
`to` (1-based in `profile.json`) and writes the child's lines, CRLF, as they come (the file is created by the first
line); it exits 0 when the child ended normally with one line per request (an erroring request is a line), 2
otherwise. The manifest family `PROFILE-T14b` runs five blocks, through the lock (`IG5-T14b-profile-<n>`): requests
1-3, 4-7, 8-15, 16-23 and 24, each of at most 150,000 ms of MS18c time, so that an instrumented block stays far below
the 540-second ceiling. `node H/selftest.cjs --part=g` (file-only, no generation) checks the list, the block
arguments, the anchors and the loading with the patches, nesting, the construction paths, the capped ALS predecessor
and the pre-existing shallow keeper.

## Admission report

`node H/tools/admission-report.cjs --in=<dir> --out=<dir>` (T14c, file-only: it generates nothing and never takes
the lock) turns the profile of T14b into one table per conditional item, so that the SAs rule on numbers. It reads
every `profile-*.jsonl` of `--in` and `manifests/profile.json`, writes `report.md` and `report.json` to `--out` and
prints `report.md and report.json written`.

**Validation.** Before any report the lines must carry one `identity` (`commit`, `combined`, `patchSha`) shared by
all of them, with `patchSha` equal to the SHA-256 of `JSON.stringify(PATCHES)` of `lib/profile-patches.cjs`, no
request key twice and none outside `profile.json`. A failure prints `PROFILE INVALID <reason>`, writes nothing and
exits 1; an unreadable input or bad arguments exit 2. A request of `profile.json` without a line, or whose
`outcome` is not `ok`, is listed with its error and gives no share.

**The shares** (fractions of the request's `wallMs`, from one instrumented run): `N5.construction`, `N5.adjacency`,
`N5.searchOnly` (`N5.search` - `N5.adjacency`, as T14c defines it) and their sum; `N5a.capped`; `N7.pool`;
`N8.keeperInBand`; `N1b.coverEmpty`; `N4b.reusable` (`N4b.afterIncomplete` and `N4.reuse` as context); `K2`, the
micro-benchmark estimate `2 x (K2.dfsCopy.cells + K2.clone.cells) x k2UnitMs / 100,000 / cellCount / wallMs`; `S5a`,
the time from the first `attemptStarts.t` to the start of attempt `attempts`, for an exact result only. A share
whose timer or counter is absent is unmeasured (`null`), never 0. The ten largest finders by `ms` and the stage
shares of `timings` are context and never the share of an item.

**The rule.** A cell of `profile.json` fails when the `wallMs` of its p95-rank request is above its `budget` (equal
passes), passes otherwise, and is unknown when that request is missing or not `ok`. For each failing cell,
`f` is the item's share on that request, `bound = 1 / (1 - f + 0.02)` to three decimals and `reaches` when the
bound is at least 1.15. The assumptions are `s = Infinity` and `u = 0.02`: the bound only nominates a separately
priced pilot and is never an achieved gain. The proposed verdict is one of `pilot needed` (the bound reaches on at
least one failing cell where the item is measured); `not built: insufficient admission evidence` (no reaching cell,
and some cell is unknown or the item is unmeasured on some failing cell); `not built: cannot reach the gate` (all
cells known, at least one failing, the item measured on every failing cell and the bound below 1.15 on each; K2 reads
`not built: cannot reach the gate (estimate only)`); `not built: no cell still fails`. `admitted` needs a pilot's
measured gain and overhead and is never proposed. Where the rule does not settle a reading (an absent timer whose
anchor timer ran; `N5.search` as recorded), `report.md` shows the verdict of that reading next to the rule's, never
in its place. `node H/selftest.cjs --part=h` (file-only) checks the bound, the verdict classes, a missing p95 row, an
unmeasured timer, an invalid profile and the failing-cell test.

## Campaign

`manifests/campaign.json` (`ig5-manifest-2`, kind `campaign`) enumerates every command that T04 to T23 run on the
machine or as a file-only check, literally and invocation by invocation, so that the pack author can price it and the
owner can approve one complete, finite campaign before any kernel work. It is written by
`node H/tools/build-campaign.cjs` (T03b) as a draft: `approval` is `null`, `totalBoundSeconds` is `null` and so are the
bounds of every family except the quick ones. The pack author fills the bounds and freezes the file; the orchestrator
records the owner's approval. Only the approved manifest admits a run: a command that is not listed, or whose bound
exceeds the remaining allowance (`H/evidence/allowance.json`), is not run, and the developer never edits the manifest.
The builder does not overwrite a priced or approved file without `--force`; the requalification has its own manifest
(`qualification.json`, T22a) and is not listed here.

A family has the shape of the foundation manifest: `id`, `task`, `what`, `locked`, `cwd`, `conditional`,
`invocations` (`label` and `allowExit1` for a locked invocation only; `argv` after `node`, written out in full;
`out` as a repository path; `exitCodes`), `outputPattern`, `measuredUnitSeconds` (the largest observed seconds of that
kind of command in the `runs.txt` of T02b, T02c and T03a, or `null`), `boundSecondsPerInvocation` and
`aggregateBoundSeconds`. The output patterns of the invocations of a family are joined by `; ` in invocation order
(one text when all are equal). `cwd` is `Q:\git\sudoku`, `Q:\git\sudoku\generator` or `Q:\git\sudoku\player`.
`--reference=HEAD` and `--source=HEAD` stay literal (`HEAD` is the commit at the task's entry); a boundary reference
is the literal `372112c8`.

The families, in task order (`L` locked, `F` file-only, `Q` a quick set):

| Family | Kind | Invocations |
|---|---|---|
| `E0-<t>`, `E0-<t>-cmp` for T04 to T12, T13b, T14a, T15 (`E0-T19a` with `--checkpoints`, `E0-T19b`, both against `baseline/e0-v2`) | L, F | six shard records on the tree arm; the comparison with `--difference=H/evidence/<t>/difference-e0.json`, exit 0 or 1 |
| `E1-T16`, `E1-T18a`, with `-cmp` (and `E1-T16-soundness`) | L, F | six shard records (T16 with `--generator-version=2 --soundness`); the E1 comparison, exit 0 or 1; the soundness check |
| `H520-<t>`, `H520-<t>-merge` for the E0 tasks and T16, T17a, T17b, T18a, T19a, T19b | L, F | the 26 ledgers (from `generator/`, check-only); the merge check (exit 0; T18a exit 0 or 1) |
| `WINDOW-<t>` for the E0 tasks, T19a, T19b (`difference-e0.json`) and T16, T18a (`difference-e1.json`) | L | exactly two invocations, arms `a` and `b`, only when the descriptor has `eligible: true` |
| `QUICK-G-<t>`, `QUICK-P-<t>` for T04 to T12, T13b, T14a, T15, T16, T17a, T17b, T18a, T18b, T19a, T19b, T20a, T20b, T23 | Q | one invocation per shard of `.github/scripts/generator-quick.json` at `HEAD` in file order (eight at the base; the SHA-256 of the file is in the `what` text), exit 0, `0 failed`, bounds 350 s per shard and 910 s in all; the Player set, bound 190 s |
| `PIN-T04`, `PIN-T08`, `BYTES-T10b` | L | one each |
| `BND-T04` (fish), `BND-T05` (leftovers), `BND-T08` (als), `BND-T13b` (chain) | L | one comparison against `372112c8`, exit 0 |
| `KGATE-<K>`, `KGATE-<K>-ext`, `KGATE-<K>-stats` for N1 (T04), N2 (T05), N6 (T07), N3 (T08), N4 (T13b) | L, L, F | initial blocks (targets slots 1 to 10, controls 1 to 5); extension blocks (target cells, slots 11 to 20, only on `EXTEND`); the statistics (a second invocation only after the extension) |
| `SELFTEST-<t>` for T13a (`e`), T13b (`f`), T14b (`g`), T14c (`h`), T16 (`i`), T19a (`j`), T21 (`k`), T22a (`l`); `BUILD-T22a` | F | one each; two |
| `ADMIT-T13a`, `ADMIT-T13a-stat`, `ADOPTED-T13b` | L, F, F | the pilot block (`--pilot --patch-b=...`); the admission statistic; the adoption check |
| `PROFILE-LIST-T14b`, `PROFILE-T14b`, `REPORT-T14c` | F, L, F | the list; the profile blocks; the report |
| `CENSUS-T17a`, `SAV11-T17b` | L | 13 variants, the tail on the B arm; one S-AV11 request |
| `SAV11-T18a`, `REBASE-T18a`, `ARTIFACT-CHECK-T18a` | L, F, L | one; the rebaseline then the self-comparison; 19 checks (exit 0 or 1) |
| `REFRESH-T18b`, `REFRESH-T18b-merge` | L, F | the 19 recorders and the merges, only the artifacts of the pack author's list |
| `DIAG-T21`, `DIAG-T21-summary` | L, F | five blocks of three slots with 140,000 ms of analysis per block and 10,000 ms per floor check; the summary |
| `IDENTITY-T23` | F | `check-identity.cjs --print` |
| `VERIFY-<t>-<F>`, `VERIFY-G-<t>`, `VERIFY-P-<t>` | F, Q | the orchestrator's verification (task `orchestrator`) |

The families of T13b are conditional on the T13a ruling "admitted". The blocks of a kernel gate are blocks of one cell
of at most 10 slots whose projection (4 executions per slot at the MS18c p95 ms of the cell, plus 10 s per slot for
its four process starts and the reference's load from git) is at most 450 s, filled greedily in slot order; the
extension blocks continue the numbering
of `plain-<n>.jsonl`. The profile blocks are the consecutive requests of the 24 of T14b whose summed MS18c `ms` is at
most 150,000 (at most six blocks, filled greedily).

**Verification families.** For each file-only family `<F>` of a task `<t>`, the family `VERIFY-<t>-<F>` (task
`orchestrator`) holds literal copies of its invocations with `<F>`'s `cwd`, `conditional`, `argv`, `exitCodes`,
`outputPattern` and per-invocation bound (only their `out` gets the prefix `verify-`, so that the developer's evidence
is not overwritten), after leaving out the writer invocations: every invocation of `PROFILE-LIST-T14b`,
`REPORT-T14c`, `DIAG-T21-summary` and `REFRESH-T18b-merge`, and the first of `REBASE-T18a` and `BUILD-T22a`. A family
with no invocation left has no verification family (T20a has only `VERIFY-G-T20a` and `VERIFY-P-T20a`, copies of the
quick families). A verification family never holds a locked invocation.

`validate-manifests.cjs` checks `campaign.json` with the manifest rules (bounds may be `null` while `approval` is
`null`; a bound that is set must be a positive integer within the ceiling and the aggregate at most the count times
the per-invocation bound), re-derives the families of this section in memory and requires every family by `id`, in
task order, with the same invocations, conditions and output patterns; the bounds of the quick families and their
copies; the `QUICK-G` family with one invocation per shard of `generator-quick.json`; every `WINDOW` family with its
two invocations; every conditional family with a non-empty condition; every script named by an `argv` to exist or to
be created by its task; and the verification rules above (an existing non-locked source, the non-writer invocations,
the source's `cwd`, condition and per-invocation bound, never empty, none for a family without a retained invocation).
Its `--selftest` rejects a placeholder in an `argv`, a missing family, a conditional family without its condition, a
`QUICK-G` family with seven shards, a `WINDOW` family with a third invocation, a verification family holding a locked
invocation, an empty verification family, a verification family whose `cwd` differs from its source's and an `argv`
naming no script.

## Hell 1 diagnosis

`node H/hell1-diag.cjs --slots=<from>-<to> --out=<file.jsonl> [--analysis-ms=<n>] [--floor-ms=<n>]` (T21; locked: it
runs requests, so it goes through the lock helper and the approved family `DIAG-T21`) runs one block of the bounded
Hell 1 diagnosis on the working tree and writes its lines to `--out` (CRLF). The slots are 1-based over the 15 Hell 1
slots of `manifests/diagnostic-seeds.json` in file order (classic9, diagonalX, samurai, slots 1 to 5 each); the
defaults are 140,000 ms of analysis per block and 10,000 ms per floor check. It exits 0 when the file is complete (it
ends with the `block` line), 1 otherwise, 2 for an invalid argument. The parent loads no engine: it runs
`lib/hell1-child.cjs` with the same arguments and writes each line as the child prints it.

**Generation.** Per request in slot order the child wraps `SG.logicalSolver.solve`: a canonical call
(`allowedTechniques` null, `assumeUniqueness` not false) is kept as `{ model, givens (an owned copy taken at entry),
report, caps, failed }`, where `caps` holds the observer records with a non-null `capHit` of that call (an
`onPatternWork` is added to the call's options and passed on to the caller's own) and a call that throws keeps
`report: null` and `failed: <code>` and rethrows. The request is `SG.pipeline.run` with `trace: 'off'` and a budget of
120,000 ms inside `withRequestedLevel(variant, 'hell1', ...)`, which restores the support list when it returns; its
outcome is `exact`, `approximate`, `timeout` (`budget.exceeded` with reason `time`) or `error:<code>`.

**Analysis.** After the requests, `analyse(captures, options)` of `lib/hell1-child.cjs` (exported; the child runs its
main part only when it is the entry point) classifies each candidate with one clock for the block and never throws for
one candidate. The band edges come from `SG.difficulty.spec('hell1', null)`; `classify` and `certifyFloor` use the
candidate's own model. A failed call is handled first (`band: 'call-failed'`, `floorOutcome: 'not-run:call-failed'`,
the measurements null). The others get `E`, `V`, `P`, `W`, `unrounded` and `score` from `SG.difficulty.breakdown`,
`nishio` and `nishioDeep`, `otherWeight = W - 2600 * nishioDeep` and, for `nishioDeep` 1, `xMax = 2600 * (2 **
((spec.max - 0.5 - V - 2600) / 650) - 2)` and `fits = otherWeight < xMax`; `band` is `unsolved`, `below` (`score <
spec.min`), `inside` (`unrounded < spec.max - 0.5`) or `overshoot`. The floor (`certifyFloor(model, givens, 'hell1',
budget)`, the budget the smaller of `--floor-ms` and the analysis time left) is checked only for `inside` candidates
while the block's analysis time is below `--analysis-ms`: `floorOutcome` is `required`, `not-required` or
`error:<code>`; an `inside` candidate not reached has `not-run:analysis-budget` and one outside the band
`not-run:out-of-band` (not examined on purpose, no verdict). `certifyFloor` assumes that the givens have one solution:
every line has `uniquenessPremise: 'assumed'`, and no floor result is a uniqueness certificate. A candidate whose
analysis throws gets `band: 'analysis-error'` and `not-run:analysis-error`.

**Lines** (JSON, one per line, in this order). `{ kind: 'request', request (the slot), outcome, ms, candidates,
variant, seed }` for each request, as soon as it ends; then `{ kind: 'candidate', request, call, failed, E, V, P, W,
unrounded, score, level, nishio, nishioDeep, otherWeight, xMax, fits, band, floorOutcome, uniquenessPremise, caps }`
for each candidate in recorded order (request, then call order; `xMax` and `fits` are null unless there is one deep
step; a failed call has the other measurements null); then `{ kind: 'block', analysisMs, floorChecks, notRun, source
(the loader's `combined` digest), generatorVersion }` (`floorChecks` the floor checks started, `notRun` the `inside`
candidates the analysis budget did not reach).

**Summary.** `node H/tools/hell1-summary.cjs --in=<dir> --out=<file.md>` (file-only) reads every `diag-<n>.jsonl` of
`--in` (each must end with its `block` line, its request lines must match the diagnostic seeds and its candidate counts
must match) and writes, per cell and in total, the counts of the classes `unsolved`, `below`, `inside: tier required`,
`inside: tier not required`, `inside: floor error`, `inside: floor not run`, `overshoot`, `call failed` (and `analysis
error`) with their denominators, the request outcomes, the counts of `fits` true and false among the candidates with
one deep step, the candidates with a cap record, and the minimum, median and maximum of `nishio`, `nishioDeep` and
`otherWeight` per class over the non-null values only, each with its own count `n`.
`node H/selftest.cjs --part=k` (file-only: it loads the tree and runs no solve) checks the classes and distributions,
the X bound (V = 40 on classic9: `xMax` between 2,033 and 2,034), the analysis budget, a failed call and the hidden
level. The diagnosis itself is in [hell1-diagnosis.md](hell1-diagnosis.md).

## Qualification

`node H/tools/build-qualification-manifest.cjs` (T22a; file-only, generates nothing) reads the MS18c record
(`docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`) and writes `manifests/qualification.json`, the priced
manifest of the one complete requalification of T22b: the unchanged protocol of `generator/tests/qualify.js` (135
cells, `--jobs=4`, the 120 s guard, complete cohorts) on the final source, one invocation per cell, merged once with
the existing merger. It also writes `evidence/T22a/over-450.txt`, the cells whose bound exceeds 450 s (a line starting
`none` when there is none). It exits 2 without writing when the manifest already records an approval and `--force` is
not given.

**Manifest.** `{ schema: 'ig5-manifest-2', kind: 'qualification', identity, commandCeilingSeconds: 540, families,
totalBoundSeconds, approval: null }`; the families follow the record's cell order:

| Family | Invocations | Bound |
|---|---|---|
| `Q-<variant>-<level>` (135; locked, from `generator/`, label `IG5-T22b-<variant>-<level>`) | `tests/qualify.js --variant=<variant> --level=<level> --jobs=4 --quiet --json=H/evidence/T22b/cells/<variant>-<level>.json` (paths relative to `generator/`), exit 0; `out` is the repository path of the file | `min(540, ceil(measuredUnitSeconds * 1.5 + 30))` s, `measuredUnitSeconds` = the sum of the request times of the cell in the record / 4 / 1000, rounded to three decimals |
| `Q-merge` (file-only, from `generator/`) | `tests/qualify.js --merge=H/evidence/T22b/cells --jobs=4 --json=... --markdown=...`, output `qualify: merged 135 cells` | 300 s |
| `Q-identity` (file-only, from the repository root) | two runs of `H/tools/check-identity.cjs --manifest=H/manifests/qualification.json` (T22b creates it), before the first cell and before the merge, output `IDENTITY MATCH` | 60 s each, 120 s |
| `Q-verify` (file-only, orchestrator) | one run of the same command | 60 s |

`totalBoundSeconds` is the sum of the aggregates (11,558 s: 11,078 s of cells, 300, 120 and 60). A cell whose
unrounded bound exceeds 450 s cannot be admitted under the 540 s ceiling by one invocation, because `qualify.js` has no
seed range: it is listed in `over-450.txt` and held for a question (none is, in this record).

**Identity**, by the rules of `qualify.js` (its `sourceFiles`, `sourcesHash`, `engineInfo`, `qualifierHash` and
`attemptPolicy`), recorded when the manifest is built: `sourceBaseCommit` (`git rev-parse HEAD`); `engine` = `{
sources, commit, dirty }`, `sources` being the first 16 hex digits of the SHA-256 over the bytes, as read, of the files
of `SOURCE_FILES` in `generator/tests/node-runner.js` that are not under `js/ui/` or `js/worker/` and exist, in file
order, `commit` `git rev-parse --short HEAD` and `dirty` whether `git status --porcelain` is not empty;
`qualifierHash` (the SHA-256 of the bytes of `qualify.js`, a NUL, the bytes of
`generator/tests/fixtures/qualification-records.js`, a NUL); `attemptPolicy` (`SG.digger.defaultMaxAttempts`,
`explicitMaxAttempts: false`, the SHA-256 of the bytes of `js/engine/digger.js`, `js/engine/pipeline.js` and
`js/variants/registry.js`); `ratingVersion` (`SG.difficulty.RATING_VERSION` of the tree, which the builder loads
through `lib/load.cjs` without generating); `protocol` (`{ jobs: 4, earlyStop: true, quiet: true }`). T22b compares the
first four with the tree before the first cell and before the merge.

**Validation and self-test.** `validate-manifests.cjs` checks `qualification.json` when it exists: the manifest rules,
the shape of the identity, the 138 families re-derived from the record (so the bound rule is checked on every cell),
the total, and that every `tests/qualify.js` invocation uses only `--variant`, `--level`, `--jobs`, `--json`,
`--markdown`, `--quiet` and `--merge`; its `--selftest` rejects a missing cell family, a changed bound, an option
outside that list and a missing identity field. `node H/selftest.cjs --part=l` (file-only, loads no engine) builds the
manifest in memory (138 families, the order, the total), applies the bound rule to two built-in cells (rounding to
three decimals, the ceiling, the cap of 540 s, the list over 450 s) and checks `engine.sources` on a list of two
files and the file filter.
