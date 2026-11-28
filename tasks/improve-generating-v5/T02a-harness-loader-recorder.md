# T02a: Harness loader, probes, instrumentation and recorder

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.2, §6.2 T-1 (Q-IG5-1 (a); IG-S-D2 as amended; TD-8) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T01 and the owner's approval of `H/manifests/foundation.json` (row F1a) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine none (row F1a: a self-test, not locked, no generation) |

## Goal

Build the part of the differential harness that loads the engine of any source, adds test-side probes that record
the actual work position at every bounded-finder check, and writes one complete, schema-validated record per
request. With it, a later task can prove that a change keeps not only every puzzle but every check, at the same
work position, of every finder. Nothing in either app changes.

## Authority and fixed points

- Plan §4.2 (current-source loader, recorder, request protocol, work positions at checks, no fallback), §4.1 (the E0
  and E1 fields), §6.2 T-1, decisions IG-S-D2 as amended by Q-IG5-1 (a), TD-8.
- Pack-author rulings (the source-anchor table of review 1, finding 2): the probe table of step 2 is complete for
  the four bounded families at `372112c8`; it is applied in memory only, after the patches; a probe never changes
  behaviour (T02b's native/no-op parity proves it). A later task that adds, moves or removes a `check()` inside a
  probed function, or adds a bounded function with a check, adds an entry in the same task (T13b does so).
- Must not change: any production file, suite or fixture; the frozen manifests of T01.

## Scope

- **Create** (`H` = `generator/tests/artifacts/improve-generating-v5/`): `H/lib/load.cjs`, `H/lib/probes.cjs`,
  `H/lib/instrument.cjs`, `H/record.cjs`, `H/selftest.cjs` (part `a`), `H/evidence/T02a/`.
- **Change:** `docs/improve-generating/harness.md` (sections "Loader", "Probes", "Recorder").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/lib/load.cjs,generator/tests/artifacts/improve-generating-v5/lib/probes.cjs,generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs,generator/tests/artifacts/improve-generating-v5/record.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T02a/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests` → empty.

## Steps

1. **`H/lib/load.cjs`** exports `loadEngine({ source, patches, probes })`, `ENGINE_FILES`, `checkFileList()` and
   `readSource(source, repoPath)` (the reading and normalization of one file, used by `loadEngine`).
   - `ENGINE_FILES`: the 40 entries of `SOURCE_FILES` in `generator/tests/node-runner.js:39-78`, from
     `'../core/js/engine/ns.js'` to `'assets/wordlists/isograms.vi.js'` (relative to `generator/`), then the fixtures
     `'tests/fixtures/tool-records.js'`, `'tests/fixtures/perf-helper.js'`, `'tests/fixtures/regression.js'`.
     `checkFileList()` reads the array between `const SOURCE_FILES = [` and the next `];` of
     `generator/tests/node-runner.js` and throws unless its first 40 entries equal the first 40 of `ENGINE_FILES`.
   - `source` is `'tree'` (read from disk), a commit (`child_process.execFileSync('git', ['show', commit + ':' +
     repoPath])`, `repoPath` relative to the repository root with `/`) or `{ blobs: [{ path, blob }] }` (each file
     read with `git cat-file blob <blob>`; used by T02b's `--window-from` only). The text is converted CRLF to LF
     and a BOM removed; then `patches` (optional `{ '<repoPath>': [[search, replacement], ...] }`; each search must
     occur exactly once, else throw `patch does not match: <repoPath>`; a listed path that is not loaded throws
     `patch not applied: <repoPath>`), then, when `probes === true`, `applyProbes` of step 2; then
     `vm.runInThisContext(code, { filename: repoPath })`. A missing file or blob throws (no fallback).
   - Returns `{ SG: globalThis.SG, identity: { source, commit, files: [{ path, sha256, blob }], combined, patchSha,
     probeSha } }`: `commit` from `git rev-parse <source>`, `'tree'` or `'blobs'`; `sha256` of the normalized text
     (after the CRLF and BOM step, before patches), so that a file has the same value from the tree, a commit or
     its blob; `blob` the file's git blob id (`git ls-tree <commit> -- <paths>` for a commit, `git hash-object --
     <paths>` for the tree, one call each; the given id for blobs); `combined` = SHA-256 of the lines `path + ' ' +
     sha256` joined by `'\n'`; `patchSha` = SHA-256 of `JSON.stringify(patches)` or null; `probeSha` = SHA-256 of
     `JSON.stringify(PROBES)` or null. A second call in the same process throws `one engine per process`.
2. **`H/lib/probes.cjs`** exports `PROBES` and `applyProbes(repoPath, text)`. An entry is `{ id, file, fn, near,
   expr, optional }`. For each entry of the file: `fn` (the declaration text) must occur exactly once (an absent
   `optional` entry is skipped; otherwise throw `probe anchor not found: <id>`); the body runs from that line to the
   line before the next line that starts with `  function ` or `  function* `; `near`, when given, must occur exactly
   once in the body (else throw `probe near not unique: <id>`); the first `.check();` at or after `near` (or after
   the declaration) is the site (none: throw `probe site not found: <id>`); its receiver is the identifier chain
   before `.check();` (`ctx`, `run.ctx` or `r.ctx`), and `<receiver>.check();` becomes
   `(SG.__ig5Probe && SG.__ig5Probe(<expr>, '<id>'), <receiver>.check());`, `<id>` being the entry's `id` (the site
   ID: diagnostic metadata for T03a's preparation, never a compared field). The table, for `372112c8`:

   | id | file | fn | near | expr |
   |---|---|---|---|---|
   | `fish.entry` | `core/js/engine/tech-fish.js` | `function findBounded(id, scan, model, state, ctx, workLimit) {` | — | `run.work` |
   | `fish.spend` | same | `function spend(run) {` | — | `run.work` |
   | `left.spend` | `core/js/engine/tech-subset.js` | `function spendLeftover(run) {` | — | `run.work` |
   | `left.entry` | same | `function findLeftovers(model, state, ctx, opts) {` | — | `run.work` |
   | `als.spend` | `core/js/engine/tech-als.js` | `function spend(work, ctx) {` | — | `work.used` |
   | `als.enum` | same | `function enumerate(model, state, ctx, work, limits) {` | — | `guard.used` |
   | `als.xz.cut` | same | `function findXz(model, state, ctx, opts) {` | `// The parent budget ended the enumeration` | `work.used` |
   | `als.xz.pre` | same | same | `} else if (enumerated.capHit !== 'work') {` | `work.used` |
   | `als.xz.post` | same | same | `found = xzSearch(` | `work.used` |
   | `als.checkpoint` | same | `function checkpoint(ctx, work) {` | — | `work.used` |
   | `als.sdc.cut` | same | `function findSueDeCoq(model, state, ctx, opts) {` | `// The parent budget ended the enumeration` | `work.used` |
   | `als.sdc.post` | same | same | `found = sdcSearch(` | `work.used` |
   | `chain.gate` | `core/js/engine/tech-chain.js` | `function gate(run, n) {` | — | `run.work` |
   | `chain.scan.entry` | same | `function scanForcing(model, state, ctx, spec, r) {` | — | `r.work` |
   | `chain.scan.root` | same | same | `if (limit < 1) return findingOf(model, r, spec.id);` | `r.work` |
   | `chain.refutes` | same | `function refutes(r, base, cell, digit, depth, level) {` | — | `r.work` |
   | `chain.nishio` | same | `function scanNishio(model, state, ctx, spec, r) {` | — | `r.work` |
   | `chain.charge` | same | `function chargeGraph(run) {` | — | `run.work` |
   | `chain.tick` | same | `function tickGraph(run) {` | — | `run.work` |
   | `chain.construct.entry` | same | `function constructGraph(model, state, ctx, groupLimit, run) {` | — | `run.work` |
   | `chain.construct.geometry` | same | same | `const geometry = graphGeometryOf(model);` | `run.work` |
   | `chain.adjacency.units` | same | `function searchAdjacency(model, state, ctx, graph) {` | — | `'a' + ticks` |
   | `chain.adjacency.rows` | same | same | `const nodeOf = new Int32Array(widest);` | `'a' + ticks` |
   | `chain.grouped.entry` | same | `function scanGrouped(model, state, ctx, spec, graph, g) {` | — | `g.construction` |
   | `chain.grouped.root` | same | same | `const limit = Math.min(spec.max, r.bestLength - 1);` | `r.work` |
   | `chain.fallback` | same | `function groupedForcing(model, state, ctx, spec) {` | — | `g.construction + g.search` |

3. **`H/lib/instrument.cjs`** exports `instrument(SG, mode)` (`'native'` or `'full'`) and `runRequest(SG, request)`.
   - `'full'`: every `def` of `SG.techniques.list()` is unregistered and registered again, in list order, as
     `Object.assign({}, def, { find: wrapped })`; `wrapped` pushes `{ id, call }` (`call` = the call ordinal of that
     id in the request), calls the original, pops in `finally`. Per call it keeps a call digest: SHA-256 of the
     canonical JSON (object keys sorted, array order kept) of `{ checks, result, observers }` (`checks`: the
     `ordinal@position` strings of that call, `result`: the Finding or null, `observers`: the call's observer
     records); every 64 consecutive calls of an id form a chunk, whose digest is SHA-256 of the 64 call digests
     joined by `'\n'`: `chunks[id]` is the list of chunk digests (the last chunk may be shorter).
   - `SG.logicalSolver.solve` is wrapped to pass `Object.assign({}, options, { onPatternWork })`; `onPatternWork(r)`
     hashes the canonical JSON of the whole record `r` into the stream of `r.id`, adds `r.work` to `workSum[r.id]`,
     counts `recordCount[r.id]`, keeps `r` for the call digest of the running call, then calls the caller's own
     `onPatternWork` when there was one.
   - Checks: `SG.__ig5Probe = function (position, siteId) { pending = position; }` (the site ID is ignored here: a
     cache replay legitimately reaches an equal check from another source site, so no record compares site IDs);
     the request budget is `b =
     Object.create(inner)` with `inner = SG.budget.create({})` and `Object.defineProperty(b, 'check', { value:
     function () { tag(); return inner.check(); } })`; `tag()` hashes `top.id + ':' + top.call + ':' + n + '@' +
     (pending === undefined ? '-' : String(pending))` (`top` = the top of the stack or `none:0`, `n` the check
     ordinal inside that call) into the transcript, adds the `ordinal@position` string to the running call, then
     sets `pending = undefined`.
   - `'native'`: no wrapper, no probe (`loadEngine` is called without `probes`).
   - `runRequest(SG, { variant, level, seed, options })`: `config = { variantId: variant, difficulty: level, seed,
     trace: 'off' }` plus `options.generatorVersion` when given; `const done =
     SG.fixtures.toolRecords.withRequestedLevel(variant, level, function () { return SG.pipeline.run(config, null,
     b); });` and the result is `done.value` (`done.overridden` is kept). It returns the request record of step 4.
4. **Record schema `ig5-record-2`** (validated by `validateRecordFile(json)`, exported by `lib/instrument.cjs`, before
   writing and by every reader): file `{ schema: 'ig5-record-2', comparisonMode: 'e0' | 'e1', instrument, recorder:
   { generatorVersion, soundness, checkpoints }, identity, population: { manifest, sha256, shard }, requests }`,
   plus the optional `rebasedFrom` below; `recorder` states the execution options of the run: `generatorVersion`
   the `--generator-version` value or null, `soundness` and `checkpoints` booleans (false until T16 and T19a enable
   their options); a request `{ key: { variant, level, seed, options }, effective: { generatorVersion }, outcome:
   'ok' | 'error', error, overridden, result,
   diagnostics }`: `options` is the canonical requested option object (`{}` or `{ generatorVersion }`);
   `effective.generatorVersion` is `result.config.generatorVersion` when it exists, else 1 (the search before
   T09a is version 1); for `ok`, `error` is null and `result` is `{ puzzleSha, regressionHash, exact, attempts,
   rating, work, warnings, target, digLog, checks, transcript: { sha, perId }, findings, nulls, observers,
   recordCount, workSum, chunks }` (`regressionHash` = `SG.fixtures.perfTools.hash64(SG.fixtures.perfTools.serialize(
   result))`, `puzzleSha` = SHA-256 of the same text, `rating` with keys sorted, `checks` = `inner.nodes`; native:
   no `transcript`, `findings`, `nulls`, `observers`, `recordCount`, `workSum`, `chunks`); for `error`, `error` is
   `{ code, message }` and `result` null; `diagnostics` is `{ wallMs }` plus the fields later tasks add (never
   compared). A file whose fields, types or outcome rules differ is rejected with the first bad path.
   - `rebasedFrom` (reserved for T18a's rebaseline; the recorder never writes it): `{ mode: 'e1', file: <the input
     file name without a directory, such as 'e1-3.json'>, sha256: <64 lowercase hex characters> }`, allowed only
     when `comparisonMode` is `'e0'`, `instrument` is `'full'` and every request has `outcome: 'ok'`, `key.options`
     deep-equal to `{}` and `effective.generatorVersion` 2; each field is checked, and any other form or placement
     is rejected.
5. **`H/record.cjs`**: `--mode=e0|e1`, `--source=tree|<commit>`, `--instrument=full|native` (default `full`),
   `--generator-version=<n>` (optional; refused unless the loaded `SG.pipeline.SUPPORTED_GENERATOR_VERSIONS`
   contains it), `--shard=<k>/<n>` (`n` = `corpus.shards`), `--corpus=<path>` (default `H/manifests/corpus.json`),
   `--out=<file>`. `--window-from`, `--soundness` and `--checkpoints` are reserved (rejected with `reserved for T02b`,
   `reserved for T16` and `reserved for T19a`). It calls `checkFileList()`, loads, instruments, runs
   the shard in corpus order and writes the file (two-space indentation, CRLF, UTF-8 without BOM) after
   `validateRecordFile`. Exit 0 when written.
6. **`H/selftest.cjs --part=a`** (no generation, not locked): `checkFileList()`; every non-optional probe of the
   table applies exactly once to the `372112c8` source and to the tree; on a built-in text with two functions,
   moving a `check()` before a work increment changes the recorded position while the final work and the number of
   checks stay equal; a patch whose search occurs twice throws `patch does not match`; a patch for a file that is
   not loaded throws `patch not applied`; two observer records that differ only in `retained` give different
   streams; `validateRecordFile` rejects a request without `outcome`, an `ok` without `result`, an `error` with a
   `result`; `rebased form`: `validateRecordFile` accepts a built-in file with a valid `rebasedFrom` and rejects it
   with `mode: 'e0'`, with a `sha256` of 63 characters, with upper-case hex, on a file with a request of
   `effective.generatorVersion` 1 and on a file with `key.options` `{ generatorVersion: 2 }`; `recorder`: a file
   without `recorder`, or with `recorder.checkpoints` not a boolean, is rejected; `sources agree`: `readSource` of
   `core/js/engine/ns.js` from `'372112c8'`, from `{ blobs: [{ path, blob }] }` with its blob id from `git ls-tree
   372112c8` and from `'tree'` gives one normalized text and one SHA-256. It prints `selftest a ok` only
   when every case gives its verdict.
7. **Run** (row F1a of the approved foundation manifest, not locked): `node
   generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=a`, saved with `NORM` to
   `H/evidence/T02a/selftest.txt`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=a` | file list | `generator/tests/node-runner.js` | the 40 engine entries equal |
| same | probe table applies | `372112c8` and tree sources | 26 sites, each exactly once |
| same | moved check | built-in text | different positions, equal final work and check count |
| same | patch exactly once / not applied | built-in patches | the two errors |
| same | observer-only change | two records differing in `retained` | different digests |
| same | record schema | three malformed requests | each rejected with its path |
| same | rebased form | a valid `rebasedFrom` and five malformed forms (step 6) | the valid one accepted, each malformed one rejected |
| same | recorder | a file without `recorder`; `recorder.checkpoints` `'no'` | each rejected |
| same | sources agree | `core/js/engine/ns.js` from `372112c8`, from its blob id and from the tree | one normalized text, one SHA-256 |

## Documentation

`docs/improve-generating/harness.md`: "Loader" (sources, patches, identity), "Probes" (the table, its rule and the
site IDs), "Recorder" (schema `ig5-record-2` with `recorder` and `rebasedFrom`, CLI).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=a` | `Q:\git\sudoku` | `selftest a ok`, exit 0 | 2 min |
| `FMT`; `SCOPE` with the allowlist of Scope; the frozen guard | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before F1a if the orchestrator has not recorded the owner's approval of `foundation.json`.
- Stop if a probe anchor is not found or not unique at `372112c8` (report the entry; do not change the anchor rule).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02a-B01 | Later tasks can record every check of every bounded finder at its real work position | the probe self-tests | `H/evidence/T02a/selftest.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02a-T01 | The loader uses the current source list, applies patches exactly once and has no fallback | self-tests | `selftest.txt` |
| T02a-T02 | A moved check with the same final work and count is detected | self-test | `selftest.txt` |
| T02a-T03 | Whole observer records are hashed; records are schema-validated, errors distinct from successes | self-tests | `selftest.txt` |
| T02a-T04 | The execution options (`recorder`) and the rebased form are part of the closed, validated file schema | self-tests | `selftest.txt` |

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
| Start, end, duration | 2026-11-27 11:53 to 12:10 +07:00, 17 min (developer's own: 11:53:24 to 12:03:01, then the ruling fix to about 12:08) |
| Waiting for rulings | about 3 min (12:03 to 12:06) |
| Agent id, model | `a8df6dae-c026-4767-8021-e4ef8d235365`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 63 calls; 8,807,341 input, 89,499 output, 8,607,561 cache-read |
| AI credits | 225.51 |
| Questions and rulings | No `QUESTION:`. SA-Opus ruled on six interpretations: 1, 3, 5, 6 accepted; 2 changed (an error request without a requested version reports `SG.pipeline.GENERATOR_VERSION` when defined, else 1); 4 accepted on condition that the one-engine flag is set before the first file runs (it was; a child-process self-test now proves a failed load blocks a second load). The scratch, non-generating development commands were confirmed as ordinary development; check-list 4.4 (development checks) and 4.6 (LF-only digests) amended in `37e82363` |
| Fix rounds | 1 (the ruling's change 2 and the item-4 self-test; F1a re-run once, recorded in `runs.txt` as caused by the ruling) |
| Gates re-run by the orchestrator | F1a `selftest a ok` (0.92 s before the fix; again after it, exit 0); `format ok: 90 files`; `scope ok: 12 paths` before the pack amendment; guard on `H/manifests`, `core`, `generator/js`, `player`, `tasks` empty; `manifests ok` |
| Commit | the commit "improve-generating-v5 T02a: harness loader, probes, instrumentation and recorder" |
| Issues and named items | None new. Reported gaps carried to T02b: the recorder and the 26 probe sites first run on the real pipeline in F2/F3, and F3v must pass; a defect found there in T02a's files goes to the pack author as a `QUESTION:` |
