# T02b: Harness comparator, pinned check and the frozen baseline

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.2, §6.2 T-1 (Q-IG5-1 (a); IG-S-D2 as amended; TD-8) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T02a and the owner's approval of `H/manifests/foundation.json` (rows F1b, F2, F3, F3v) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine 30 to 90 min (rows F2 and F3, as admitted) |

## Goal

Compare two record sets strictly and completely, so that "nothing changed" can only be claimed when every expected
request was recorded successfully in both arms and every field is equal; then capture the frozen baseline at
`372112c8` that every later equal-result task is compared with, and prove that the instrumentation changes nothing.

## Authority and fixed points

- Plan §4.2 (comparator, request protocol, self-tests, native and no-op parity, no fallback), §4.1 (E0 and E1),
  §6.2 T-1, TD-8 (missing, extra or duplicate keys fail; any difference exits non-zero).
- Must not change: any production file, suite or fixture; the frozen manifests; `H/lib/load.cjs`, `H/lib/probes.cjs`
  and `H/lib/instrument.cjs`; in `H/record.cjs` only the reserved `--window-from` mode changes (step 5).

## Scope

- **Create:** `H/lib/compare.cjs`, `H/compare.cjs`, `H/tools/check-pinned.cjs`, `H/baseline/e0/e0-<k>.json` (k = 1
  to 6, F2), `H/evidence/T02b/`.
- **Change:** `H/record.cjs` (the `--window-from` mode, step 5), `H/selftest.cjs` (add part `b`; part `a`
  unchanged), `docs/improve-generating/harness.md` (sections "Comparator", "Windows", "Baseline").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/lib/compare.cjs,generator/tests/artifacts/improve-generating-v5/compare.cjs,generator/tests/artifacts/improve-generating-v5/tools/check-pinned.cjs,generator/tests/artifacts/improve-generating-v5/baseline/e0/,generator/tests/artifacts/improve-generating-v5/record.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T02b/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/lib/load.cjs generator/tests/artifacts/improve-generating-v5/lib/probes.cjs generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs`
  → empty.

## Steps

1. **`H/lib/compare.cjs`** and **`H/compare.cjs`**: `--mode=e0|e1|noop`, `--a=<dir>`, `--b=<dir>`,
   `--population=<corpus.json>` (required), for `e1` also `--version-a=<n> --version-b=<n>` (required).
   - Every `*.json` of a directory with `schema: 'ig5-record-2'` is read and validated with `validateRecordFile`; a
     file of another schema, a header whose `population.sha256` differs from the SHA-256 of the `--population` file,
     or a malformed file fails. Metadata are checked, never inferred from a directory name: `e0` needs
     `comparisonMode: 'e0'` and `instrument: 'full'` in both arms (a rebased file, one with `rebasedFrom`, is an
     `e0` file: T02a step 4 defines that form); `e1` needs `comparisonMode: 'e0'` in A,
     `comparisonMode: 'e1'` in B, `instrument: 'full'` in both; `noop` needs `instrument: 'native'` in A and
     `'full'` in B.
   - The comparison key is `variant/level:seed|` + the canonical JSON of `options` without `generatorVersion`.
     Each arm must contain exactly the requests of the population (`requests[].key` of `corpus.json`, each once): a
     missing, extra or duplicate key in either arm fails, even when both arms miss it.
   - Options: `e0` and `noop` need equal `options` and equal `effective.generatorVersion` per key; `e1` needs
     `effective.generatorVersion` = `--version-a` in A and `--version-b` in B and otherwise equal `options`.
   - Outcomes: an `error` row in either arm is a difference in `e0` unless both arms have `error` with equal
     `code` and `message`; in `e1` any `error` row fails (an E1 success needs both requests completed); in `noop`
     errors must be identical.
   - Fields of `result`: `e0` every field (deep equality of canonical JSON); `noop` the native fields `puzzleSha`,
     `regressionHash`, `exact`, `attempts`, `rating`, `work`, `warnings`, `target`, `digLog`, `checks`; `e1`
     `puzzleSha`, `regressionHash`, `exact`, `attempts`, `rating`, `target`, `warnings`, and `digLog` with the only
     allowed difference that an entry with `op: 'reject'` has `reason` `'techniques'` in A and `'tooHard'` in B
     (counted), and `checks` of B at most that of A. `diagnostics` is never compared.
   - Output: `E0 EQUAL <n> keys`, `E1 EQUAL <n> keys (<r> refusal-reason changes)` or `NOOP EQUAL <n> keys`, exit
     0; otherwise, per failing key, the first differing path and both values (cut to 200 characters) and, when the
     transcripts differ, the first finder id and chunk index whose digests differ; then `<MODE> DIFFER <d> of <n>
     keys`, exit 1.
   - `--difference=<file.json>` (accepted with `--mode=e0` and `--mode=e1`, refused with `noop`): the comparator
     always writes this difference descriptor (step 1a), validated with `validateDifferenceFile` before writing
     (two-space indentation, CRLF, UTF-8 without BOM, no time stamp). On `EQUAL`: `eligible: false, reason:
     'equal'`. On `DIFFER`: the first failing key in population order whose records are `ok` in both arms and whose
     `chunks` differ; in it the finder ids in ascending code-point order of the union of both arms' `chunks` keys,
     and the first chunk index whose digest differs or exists in one arm only: `eligible: true` with that request,
     finder and chunk, `first = chunk * 64 + 1`, `count: 64` and per arm the record file's name and SHA-256, its
     `instrument`, `recorder` and `identity`, and the request's `key.options`; without such a key, `eligible: false,
     reason: 'no-chunk-difference'`.
1a. **Schemas in `H/lib/compare.cjs`** (exported, with `windowPlan`):
   - Difference descriptor `ig5-difference-1`, validated by `validateDifferenceFile(json)`: `{ schema, mode: 'e0' |
     'e1', eligible, reason, population: { manifest, sha256 }, request, arms, finder, chunk, first, count }`. With
     `eligible: true`: `reason` null, `request` `{ variant, level, seed }`, `arms` `{ a, b }`, an arm being `{ file,
     sha256, instrument: 'full', recorder, options, identity: { source, commit, files, combined, patchSha, probeSha }
     }` (the record file's identity, with its per-file blob ids),
     `finder` a technique id, `chunk` an integer of at least 0, `first` equal to `chunk * 64 + 1` and `count` 64.
     With `eligible: false`: `reason` `'equal'` or `'no-chunk-difference'`, and `request`, `arms`, `finder`, `chunk`,
     `first`, `count` null. Any other field, type or combination is rejected with the first bad path.
   - Window file `ig5-window-1`, validated by `validateWindowFile(json)`: `{ schema, descriptor: { file, sha256 },
     arm: 'a' | 'b', request, options, finder, first, count, calls: [{ call, checks, result, observers }] }`, `calls`
     holding at most `count` entries with consecutive `call` ordinals from `first`.
   - `windowPlan(descriptor, corpusText, arm)` (pure) returns `{ identity, recorder, request, options, finder, first,
     count }` (`identity` the arm's, with its files and blob ids) and throws unless the descriptor passes
     `validateDifferenceFile`, is eligible, its
     `population.sha256` is the SHA-256 of `corpusText`, and its request with that arm's `options` is a request of
     that corpus.
2. **`H/tools/check-pinned.cjs --in=<dir>`** (file-only): loads `generator/tests/fixtures/regression.js`
   (`SG.fixtures.regression = { version, seeds, hashes }`); for every `ok` record whose key is `<combo>:<seed>` with
   `<combo>` one of the 26 keys of check-list 4.7 and `<seed>` in `seeds`, compares `regressionHash` with
   `hashes[combo][seeds.indexOf(seed)]`. Prints `PINNED MATCH <m> of <m>` and exit 0 (m at least 26), else every
   mismatch and exit 1.
3. **`H/selftest.cjs --part=b`** (file-only): the comparator on built-in record files gives its verdict for: two
   identical arms (equal in all modes); a key missing in both arms (fails); an extra key; a duplicate key; equal
   keys with different `options` (fails `e0`); different `effective.generatorVersion` (fails `e0`; passes `e1` only
   with the declared versions); two arms with equal `error` rows (passes `e0`, fails `e1`); different errors (fails);
   an observer-only change (fails `e0`); a transcript change from a moved check with equal final work and check
   count (fails `e0`, passes `e1`); a refusal reason `techniques` to `tooHard` (fails `e0`, passes `e1`) and the
   reverse (fails `e1`); a header with another population digest (fails); `descriptor written`: a `DIFFER` whose
   second key differs in the third chunk of `nakedPair` writes an eligible descriptor naming that request,
   `nakedPair`, chunk 2 and `first` 129; an `EQUAL` writes `eligible: false, reason: 'equal'`; `--difference` with
   `--mode=noop` is refused; `descriptor schema`: `validateDifferenceFile` rejects an eligible descriptor with
   `finder` null, one whose `first` is not `chunk * 64 + 1` and one whose arm lacks `identity.combined`;
   `windowPlan` throws for an ineligible descriptor and for a population digest that differs from the corpus text;
   `validateWindowFile` rejects a window file without `calls`; `window source`: the source choice of step 5
   (exported as `windowSource(identity, treeSha256s)`) gives the blob list for a built-in arm recorded from the tree
   whose file no longer has its recorded `sha256`, and the tree when all files match. It prints `selftest b ok` only
   when all of them hold.
4. **Runs** (only after the approval; F2 and F3 through the lock, check-list 4.4):
   - F1b: `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=b` (not locked).
   - F2, for k = 1 to 6: `Invoke-Dv3Node -Task 'IG5-T02b-e0-<k>' -NodeArgs
     @('generator/tests/artifacts/improve-generating-v5/record.cjs', '--mode=e0', '--source=372112c8',
     '--shard=<k>/6', '--out=generator/tests/artifacts/improve-generating-v5/baseline/e0/e0-<k>.json')`.
   - F3, for k = 1 to 6: the same with `'--source=tree', '--instrument=native'`, label `IG5-T02b-native-<k>` and
     `'--out=generator/tests/artifacts/improve-generating-v5/evidence/T02b/native/native-<k>.json'`.
   - File-only (F3v): `node generator/tests/artifacts/improve-generating-v5/compare.cjs --mode=noop
     --a=generator/tests/artifacts/improve-generating-v5/evidence/T02b/native
     --b=generator/tests/artifacts/improve-generating-v5/baseline/e0
     --population=generator/tests/artifacts/improve-generating-v5/manifests/corpus.json` and
     `node generator/tests/artifacts/improve-generating-v5/tools/check-pinned.cjs
     --in=generator/tests/artifacts/improve-generating-v5/baseline/e0`, saved with `NORM` as `H/evidence/T02b/noop.txt`
     and `H/evidence/T02b/pinned.txt`.
5. **`H/record.cjs --window-from=<descriptor.json> --arm=a|b --out=<file>`** (implemented with steps 1 to 3, before
   the runs of step 4; never run in this task): reads the descriptor and the file `population.manifest`, calls
   `windowPlan`; loads the arm's sources with probes, from the source that `windowSource(identity, treeSha256s)`
   (exported by `lib/compare.cjs`; `treeSha256s` the normalized SHA-256 of each file in the working tree) chooses:
   an arm recorded from a commit from that commit; an arm
   recorded from the tree from the working tree when every file still has its recorded `sha256` (the task's own
   records), else from its recorded blob ids (`source: { blobs: identity.files }`: an earlier task's records,
   committed since, such as the rebased baseline of T18a); in every case it refuses (exit 1, `window source
   changed`) unless the loaded `identity.combined` equals the recorded one and `patchSha` is null; instruments
   `'full'` with the plan's `recorder`
   (`checkpoints: true` is refused with `reserved for T19a`; `soundness` is not reproduced: it runs after the
   request and never changes it); runs that one request with the plan's `options` and keeps the calls of `finder`
   with call ordinals `first` to `first + count - 1` (fewer when the request makes fewer); writes the window file
   after `validateWindowFile`, with `descriptor.sha256` the SHA-256 of the descriptor's bytes; exit 0. It never runs
   a second request. The family `WINDOW-<task>` of the campaign holds its two literal invocations (check-list 4.6).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=b` | the cases of step 3 | built-in record files and descriptors | each verdict and exit code as stated |
| F2 + `check-pinned.cjs` | pinned pairs reproduce | `H/baseline/e0` | `PINNED MATCH`, at least 26 pairs |
| F3 + `compare.cjs --mode=noop` | native against probes and wrappers | native tree records, baseline | `NOOP EQUAL <count> keys`, `count` = `corpus.count` |

## Documentation

`docs/improve-generating/harness.md`: "Comparator" (keys, population, outcomes, fields, output, `--difference`),
"Windows" (the descriptor and window schemas, `windowPlan`, `--window-from`) and "Baseline" (the runs of step 4).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=b` | `Q:\git\sudoku` | `selftest b ok` | 2 min |
| F2: the six commands of step 4 | `Q:\git\sudoku` | `exit=0` each | 540 s each, within row F2 |
| F3: the six commands of step 4 | `Q:\git\sudoku` | `exit=0` each | 540 s each, within row F3 |
| the `noop` comparison of step 4 | `Q:\git\sudoku` | `NOOP EQUAL <count> keys` | 2 min |
| the pinned check of step 4 | `Q:\git\sudoku` | `PINNED MATCH` | 1 min |
| `FMT`; `SCOPE`; the frozen guard | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

No quick set: no app file changes.

## Stop points and questions

- Stop before F1b to F3 if the orchestrator has not recorded the owner's approval of `foundation.json`, and before
  each command whose admitted bound exceeds the remaining allowance of its row.
- Stop and report if an F2 or F3 command reaches 540 s, if `NOOP` or `PINNED` fails (never adjust the harness to hide
  a difference: report it with the first divergence), or if a request errors in one arm only.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02b-B01 | Later tasks can prove "no puzzle, rating, check or dig log changed" against a baseline frozen at `372112c8` | the six baseline files, `PINNED MATCH` | `H/baseline/e0/`, `H/evidence/T02b/pinned.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02b-T01 | The comparator checks the whole expected population, options, outcomes and every field, and exits 1 on any difference | `selftest --part=b` | `H/evidence/T02b/selftest.txt` |
| T02b-T02 | Probes and wrappers change nothing (native against full) | `NOOP EQUAL` | `H/evidence/T02b/noop.txt` |
| T02b-T03 | Every locked command inside rows F2 and F3 | `runs.txt` | `H/evidence/T02b/runs.txt` |
| T02b-T04 | A difference yields a validated descriptor that names the first differing finder chunk in a fixed order; a window is planned only from an eligible descriptor of the same population and source | `selftest --part=b` | `H/evidence/T02b/selftest.txt` |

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
| Start, end, duration | 2026-11-27 12:11 to 12:49 +07:00, 38 min (developer's own: 12:10:29 to 12:41, then the ruling fix to 12:47) |
| Waiting for rulings | about 4 min (12:42 to 12:46) |
| Agent id, model | `f489d2e0-8560-4acb-9c71-db11cc951b2d`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 65 calls; 11,502,758 input, 110,685 output, 11,292,863 cache-read |
| AI credits | 276.08 |
| Questions and rulings | No `QUESTION:`. SA-Opus: raw-byte file digests accepted (check-list 4.6 clarified in the commit before this one); base names, no descriptor on invalid input, PINNED failing on error rows and the two extra self-tests accepted; no `probeSha` equality check, instead each descriptor arm carries `chunkDigest` and the window file records `reproduced` (applied, self-test `window not reproduced`); stray `--part=c` and part-a runs are development checks (4.4); `allowance.json` is kept by the orchestrator |
| Fix rounds | 1 (`chunkDigest` / `reproduced`; F1b re-run once, recorded as caused by the ruling; F2 and F3 not re-run) |
| Gates re-run by the orchestrator | `selftest b ok` (16 cases); `NOOP EQUAL 55 keys`; `PINNED MATCH 32 of 32`; `format ok: 114 files`; `manifests ok`; guards on `core`, `generator/js`, suites, fixtures, `player`, `tasks`, manifests and T02a's lib files empty. Locked: F2 725.968 s of 2700 s (6 runs), F3 458.532 s of 2700 s (6 runs), no 540 s kill |
| Commit | the commit "improve-generating-v5 T02b: harness comparator, pinned check and the frozen baseline" |
| Issues and named items | `H/evidence/allowance.json` created by the orchestrator (running totals per family). Carried: window mode first runs on the real engine in a `WINDOW-<task>` family; `selftest.cjs` parts c and d come with T02c and T03a |
