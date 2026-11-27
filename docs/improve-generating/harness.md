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
| `H/tools/` | file-only tools: `check-format.cjs`, `check-scope.cjs`, `normalize.cjs`, `derive-seeds.cjs`, `build-corpus.cjs`, `validate-manifests.cjs`, `check-pinned.cjs` |
| `H/manifests/` | `kernels.json`, `confirm-seeds.json`, `diagnostic-seeds.json`, `corpus.json`, `foundation.json` (later `campaign.json`, `qualification.json`) |
| `H/lib/` | `load.cjs` (loader), `probes.cjs` (the probe table), `instrument.cjs` (instrumentation, request records, record schema), `compare.cjs` (comparison, descriptor and window schemas), `plain-child.cjs` (one timed request in a fresh process), `census-child.cjs` (one census arm) |
| `H/record.cjs`, `H/compare.cjs`, `H/plain.cjs`, `H/stats.cjs`, `H/census.cjs`, `H/selftest.cjs` | the recorder (with the window mode), the comparator, the timing mode and its statistics, the census and the self-test (parts `a`, `b` and `c`; the later part comes with T03a) |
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
| `node H/plain.cjs --kernel=<N1\|N2\|N3\|N6\|N4\|SMOKE> --block=<variant/level>:<from>-<to> --reference=<commit> --out=<file.jsonl> [--generator-version-b=<n>]` | locked: runs the slots `from` to `to` (1-based slots of that cell in `confirm-seeds.json`; at most 10 per block) |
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
