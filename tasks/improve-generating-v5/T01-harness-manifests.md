# T01: Harness manifests, seed derivation and tools

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.2, §4.3, §8.3, §9 O-8 (Q-IG5-1 (a); IG-S-D2, IG-S-D5 as amended; TD-4, TD-9) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | nothing (first task) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine 0 min |

## Goal

Freeze, before any measurement, everything the later gates read: the correctness corpus, the kernel table, the
fresh confirmation and diagnostic seeds, and the priced foundation manifest that the owner approves before the
harness runs its self-checks. Add the file-format checker every task uses. Nothing in either app changes.

## Authority and fixed points

- Plan §4.2 (corpus, request protocol), §4.3 (targets, controls, thresholds, fresh seeds, slots), §8.3 (manifests),
  decisions Q-IG5-1 (a), TD-4, TD-9. Plan §3.1 and the MS18c record are the data source.
- Must not change: any file outside `generator/tests/artifacts/improve-generating-v5/` (`H`) and
  `docs/improve-generating/harness.md`. No puzzle is generated in this task.

## Scope

- **Create:**
  - `H/tools/check-format.cjs` (the `FMT` command of check-list 4.3).
  - `H/tools/check-scope.cjs` (the `SCOPE` command) and `H/tools/normalize.cjs` (the `NORM` command).
  - `H/tools/derive-seeds.cjs`, writing `H/manifests/confirm-seeds.json` and `H/manifests/diagnostic-seeds.json`.
  - `H/tools/build-corpus.cjs`, writing `H/manifests/corpus.json`.
  - `H/manifests/kernels.json` (written by hand, content in step 4).
  - `H/manifests/foundation.json` (written by hand, content in step 6).
  - `H/tools/validate-manifests.cjs`.
  - `docs/improve-generating/harness.md` (started: sections "Purpose", "Layout", "Manifests", "Tools").
  - `H/evidence/T01/` (gate outputs, `report.md`).
- **Change:** nothing else.
- **Allowlist** (`SCOPE`, run once `check-scope.cjs` exists): `generator/tests/artifacts/improve-generating-v5/tools/,generator/tests/artifacts/improve-generating-v5/manifests/,generator/tests/artifacts/improve-generating-v5/evidence/T01/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/manual generator/tests/fixtures player docs/difficulty-v3 docs/difficulty-rating USERGUIDE.md USERGUIDE.vn.md DEVELOPERGUIDE.md DEVELOPERGUIDE.vn.md`
  → both outputs empty.

## Steps

1. **`H/tools/check-format.cjs`** (Node, CommonJS, run from `Q:\git\sudoku`). File list: the union of
   `git diff --name-only 372112c8` and `git ls-files --others --exclude-standard`, existing files only, with the
   extensions `.js .cjs .json .jsonl .md .html .css .txt .ps1`. For each: no UTF-8 BOM; every line break is CRLF (no
   lone LF, no lone CR); no line ends with a space or tab; the file ends with exactly one CRLF; for `.js` files under
   `core/js/` or `generator/js/`, every line is at most 110 characters. Output: `format ok: <n> files` and exit 0, or
   one line per problem `<path>:<line>: <problem>` and exit 1.
1a. **`H/tools/check-scope.cjs --allow=<list>`**: `<list>` is comma-separated repository paths, each an exact file
   or a directory prefix ending with `/`. The changed paths are the union of `git diff --name-only HEAD` and `git
   ls-files --others --exclude-standard`; every changed path must equal an exact entry or start with a prefix entry.
   Output: `scope ok: <n> paths` and exit 0, or one line per other path `outside scope: <path>` and exit 1.
1b. **`H/tools/normalize.cjs <file>...`**: for each named file only (never another one): a UTF-16LE or UTF-16BE BOM
   is decoded to text, a UTF-8 BOM removed, line ends made CRLF, trailing spaces and tabs removed, exactly one final
   CRLF kept; written as UTF-8 without BOM. Output `normalized <n> files`.
2. **`H/tools/derive-seeds.cjs`.** Load `core/js/engine/ns.js`, `core/js/engine/errors.js` and
   `generator/js/engine/rng.js` with `vm.runInThisContext` (as `generator/tests/node-runner.js` does). Rejection set R:
   every `requests[].seed` of every cell of `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`, the 20
   regression seeds `1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946`
   (`generator/tests/fixtures/perf-helper.js:150`), and the analysis-only S-AV11 seed `1111`. For each kernel `K` of `kernels.json` (order N1, N2, N3, N6, N4),
   each cell in the order targets, controls, and each slot `i` (targets 1 to 20, controls 1 to 5): for `j` = 0, 1, ...
   take `SG.rng.create(20261127).fork('ig-v5-confirm|' + K + '|' + variant + '|' + level + '|' + i + '|' + j).seed`
   and keep the first value not in R and not already chosen anywhere in either output file; record `{ slot: i,
   seed, j }`. Diagnostic seeds: cells `classic9/hell1`, `diagonalX/hell1`, `samurai/hell1`, slots 1 to 5, tag
   `'ig-v5-diag|hell1|' + variant + '|' + level + '|' + i + '|' + j`, same rejection rule. Admission pilot seeds
   (T13a, after the diagnostic seeds): cell `killer/hell2`, slots 1 to 5, tag
   `'ig-v5-pilot|N4|killer|hell2|' + i + '|' + j`, same rejection rule, written to `diagnostic-seeds.json` as the
   cell key `"pilot:killer/hell2"`.
   `confirm-seeds.json`: `{ "schema": "ig5-seeds-1", "base": 20261127, "rule": "<the formula as text>",
   "kernels": { "N1": { "<variant/level>": [ { "slot", "seed", "j" } ] } } }`; `diagnostic-seeds.json`: the same shape
   with `"cells"` instead of `"kernels"`. Write JSON with two-space indentation and CRLF.
3. **`H/tools/build-corpus.cjs`** writes `corpus.json`: `{ "schema": "ig5-corpus-1", "shards": 6, "count": <n>,
   "requests": [ { "key": "<variant/level>:<seed>", "variant", "level", "seed", "sources": [ ... ],
   "expectedMs": <number>, "shard": <1..6> } ] }`. Requests, deduplicated by `key` (sources merged):
   - `analysis`: `classic9/nightmare:3781267577`, `classic9/nightmare:462826589`, `jigsaw9/nightmare:3236444067`,
     `killer/hell2:2090100668`, `mega16/nightmare:2403627244`, `sohei/nightmare:4010337793`,
     `greaterThan/nightmare:743661144`, `classic9/nightmare:1`, `diagonalX/nightmare:2`, `killer/hard:3`,
     `greaterThan/hard:13`, `jigsaw9/master:21`, `samurai/easy:5`;
   - `pinned`: `greaterThan/normal:1`, `greaterThan/normal:2`;
   - `p50` and `p95`: for each of `mega16/nightmare`, `sohei/nightmare`, `jigsaw9/nightmare`, `greaterThan/nightmare`,
     `killer/hell2`, `samurai/hell2`, `greaterThan/normal`, `greaterThan/expert`, `diagonalX/expert`: sort the cell's
     MS18c `requests` by `ms` ascending (ties by `index`), take index `ceil(0.5 * n) - 1` (p50) and
     `ceil(0.95 * n) - 1` (p95);
   - `hell1`: the p50-rank seed of `classic9/hell1` (same rule);
   - `regression`: seed 1 of each of the 26 keys listed in check-list 4.7.
   `expectedMs`: the MS18c `ms` of that seed when it is in the record, else 2000. Shards: sort by `expectedMs`
   descending (ties by `key`), then assign shard numbers 1, 2, ..., 6, 6, 5, ..., 1, 1, 2, ... (snake order).
4. **`H/manifests/kernels.json`** (exactly plan §4.3):
   `{ "schema": "ig5-kernels-1", "controlMin": 0.95, "cpuTargetMin": 1.0, "cpuControlMin": 0.95,
   "extensionMargin": 0.05, "initialTargetSlots": 10, "reserveTargetSlots": 20, "controlSlots": 5, "kernels": {`
   `"N1": { "task": "T04", "targets": [["sohei/nightmare", 1.15], ["killer/hell2", 1.15], ["mega16/nightmare", 1.15]], "controls": ["classic9/nightmare", "jigsaw9/nightmare", "greaterThan/hard"], "identity": ["samurai/easy"] },`
   `"N2": { "task": "T05", "targets": [["jigsaw9/nightmare", 1.15]], "controls": ["jigsaw9/normal", "jigsaw9/expert"], "identity": ["classic9/nightmare"] },`
   `"N3": { "task": "T08", "targets": [["greaterThan/nightmare", 1.10], ["mega16/nightmare", 1.10]], "controls": ["classic9/nightmare", "jigsaw9/nightmare", "killer/hell2", "diagonalX/expert"], "identity": [] },`
   `"N6": { "task": "T07", "targets": [["greaterThan/normal", 1.15], ["greaterThan/expert", 1.15]], "controls": ["greaterThan/hard", "greaterThan/nightmare"], "identity": ["killer/hard"] },`
   `"N4": { "task": "T13b", "targets": [["killer/hell2", 1.15]], "controls": ["greaterThan/nightmare", "mega16/nightmare", "classic9/nightmare"], "identity": [] } } }`.
5. **`H/tools/validate-manifests.cjs`**: exit 0 with `manifests ok` only when: every `corpus.json` request has a
   variant and level that exist in the MS18c record or in the 26 regression keys; every request with source `p50`,
   `p95`, `hell1` or `analysis` other than seeds 1 to 21 occurs in the MS18c record with that seed; `count` equals the
   number of requests and every shard 1 to 6 is non-empty; re-deriving `confirm-seeds.json` and
   `diagnostic-seeds.json` in memory gives byte-identical JSON; all seeds are distinct and none is in R (the value
   1111 is checked by name, as well as through R); `kernels.json` equals step 4; `foundation.json` follows step 6
   (the manifest rules below). Manifest rules (also used by T03b for `campaign.json`): every family has the fields
   of step 6 and at least one invocation; every `argv` element is literal (no `<`, `>` or `...`); a locked
   invocation has a `label` starting `IG5-`; `exitCodes` is a non-empty subset of `[0, 1, 2]`, and a locked
   invocation has `allowExit1: true` exactly when its `exitCodes` contains 1; while `approval` is not null, every
   bound is a positive integer, `boundSecondsPerInvocation` is at most `commandCeilingSeconds`,
   `aggregateBoundSeconds` is at most the number of invocations times `boundSecondsPerInvocation`, and
   `totalBoundSeconds` is the sum of the aggregates; for `foundation.json` these bound rules hold already with
   `approval: null`. With `--selftest` it checks six built-in damaged copies (a duplicate seed, a seed from R, a
   confirmation seed 1111, a missing shard, a wrong threshold, an `argv` with a placeholder) and prints
   `selftest ok` only when each one is rejected.
6. **`H/manifests/foundation.json`** (prices fixed by the pack author; bounds are admitted maxima; `H` written out in
   full in every path): `{ "schema": "ig5-manifest-2", "kind": "foundation", "base": "372112c8",
   "commandCeilingSeconds": 540, "families": [ ... ], "totalBoundSeconds": 10020, "approval": null }`. A family is
   `{ "id", "task", "what", "locked", "cwd": "Q:\\git\\sudoku", "conditional": null, "invocations": [ { "label",
   "argv", "allowExit1", "out", "exitCodes" } ], "outputPattern", "measuredUnitSeconds": null,
   "boundSecondsPerInvocation", "aggregateBoundSeconds" }`; `label` and `allowExit1` only for locked invocations;
   `argv` is the argument list after `node` (for a locked one, the `-NodeArgs` of `Invoke-Dv3Node`). The families,
   in this order (`P` = `generator/tests/artifacts/improve-generating-v5/`, written out in full in the file):

   | id | task | locked | invocations (`argv`) | out | exit | output pattern | per inv. s | aggregate s |
   |---|---|---|---|---|---|---|---|---|
   | F1a | T02a | no | `P/selftest.cjs --part=a` | `P/evidence/T02a/selftest.txt` | 0 | `selftest a ok` | 120 | 120 |
   | F1b | T02b | no | `P/selftest.cjs --part=b` | `P/evidence/T02b/selftest.txt` | 0 | `selftest b ok` | 120 | 120 |
   | F1c | T02c | no | `P/selftest.cjs --part=c` | `P/evidence/T02c/selftest.txt` | 0 | `selftest c ok` | 120 | 120 |
   | F2 | T02b | yes | for k = 1 to 6, label `IG5-T02b-e0-<k>`: `P/record.cjs --mode=e0 --source=372112c8 --shard=<k>/6 --out=P/baseline/e0/e0-<k>.json` | that file | 0 | `exit=0` | 540 | 2700 |
   | F3 | T02b | yes | for k = 1 to 6, label `IG5-T02b-native-<k>`: `P/record.cjs --mode=e0 --source=tree --instrument=native --shard=<k>/6 --out=P/evidence/T02b/native/native-<k>.json` | that file | 0 | `exit=0` | 540 | 2700 |
   | F3v | T02b | no | `P/compare.cjs --mode=noop --a=P/evidence/T02b/native --b=P/baseline/e0 --population=P/manifests/corpus.json`; `P/tools/check-pinned.cjs --in=P/baseline/e0` | `P/evidence/T02b/noop.txt`, `pinned.txt` | 0 | `NOOP EQUAL`; `PINNED MATCH` | 120 | 240 |
   | F4 | T02c | yes | label `IG5-T02c-smoke`: `P/plain.cjs --kernel=SMOKE --block=classic9/nightmare:1-2 --reference=372112c8 --out=P/evidence/T02c/smoke.jsonl` | that file | 0 | `exit=0` | 300 | 300 |
   | F4v | T02c | no | `P/stats.cjs --kernel=SMOKE --in=P/evidence/T02c` | `P/evidence/T02c/stats-smoke.txt` | 0 | `SMOKE OK` | 60 | 60 |
   | F5 | T02c | yes | for v = `jigsaw9`, `samurai`, label `IG5-T02c-census-<v>`: `P/census.cjs --variant=<v> --a=372112c8 --b=tree --out=P/evidence/T02c/census-<v>.json` | that file | 0 | `CENSUS EQUAL` | 540 | 1080 |
   | F6 | T03a | yes | label `IG5-T03a-prepare`: `P/boundary.cjs --prepare --reference=372112c8`; label `IG5-T03a-bnd-self`: `P/boundary.cjs --families=all --reference=372112c8 --out=P/evidence/T03a/boundary-self.json`; label `IG5-T03a-bnd-bad`, `allowExit1` true: `P/boundary.cjs --families=chain --reference=372112c8 --candidate-patch=P/known-bad/n4-count-only.cjs --out=P/evidence/T03a/boundary-known-bad.json` | the manifests and files named | 0; 0; 1 | `exit=0`; `BOUNDARY EQUAL`; `BOUNDARY DIFFER` | 540 | 1620 |
   | F7 | T03a | no | `P/boundary.cjs --validate`; `P/selftest.cjs --part=d` | `P/evidence/T03a/validate.txt`, `selftest.txt` | 0 | `cases ok`; `selftest d ok` | 60 | 120 |
   | FV | orchestrator | no | the file-only verification: `P/selftest.cjs --part=a`, `--part=b`, `--part=c`, `--part=d`, the two F3v commands, the F4v command, `P/boundary.cjs --validate` (eight invocations) | `P/evidence/<task of the command>/verify-<command name>.txt`, written out per invocation | 0 | as in its row | 120 | 840 |

   The total is 10,020 s. The `<k>` and `<v>` of the table are written out, one invocation each (F2 and F3 six,
   F5 two). The owner's approval is recorded by the orchestrator (`approval: { "by": "owner", "date", "source" }`),
   never by the developer. FV never admits a locked command; a locked re-run needs a priced amendment.
7. **`docs/improve-generating/harness.md`**: four sections as listed in Scope; "Tools" gives the exact command of
   each tool and its expected output; "Manifests" names the three manifests of check-list 4.5 and says that only an
   approved manifest admits a timed run.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/tools/validate-manifests.cjs` | manifests | the written manifests | `manifests ok`, exit 0 |
| `H/tools/validate-manifests.cjs --selftest` | duplicate seed | built-in copy with one seed repeated | rejected |
| same | seed from R | built-in copy with seed 1597 in N2 | rejected |
| same | analysis seed | built-in copy with confirmation seed 1111 in N1 | rejected |
| same | missing shard | built-in copy with no request in shard 4 | rejected |
| same | wrong threshold | built-in copy with N3 target 1.15 | rejected |
| same | placeholder | built-in `foundation.json` copy with `--shard=<k>/6` in an `argv` | rejected |
| `H/tools/check-format.cjs` | format of this task's files | the files of Scope | `format ok`, exit 0 |
| `H/tools/check-scope.cjs` | scope of this task | the Allowlist of Scope | `scope ok`, exit 0 |

## Documentation

`docs/improve-generating/harness.md` (new, English; it is a feature document, not a guide). No guide changes.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/tools/derive-seeds.cjs` | `Q:\git\sudoku` | writes both seed files, exit 0 | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/build-corpus.cjs` | `Q:\git\sudoku` | writes `corpus.json`, prints the count and shard sizes, exit 0 | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs` | `Q:\git\sudoku` | `manifests ok` | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/tools/validate-manifests.cjs --selftest` | `Q:\git\sudoku` | `selftest ok` | 1 min |
| `FMT` | `Q:\git\sudoku` | `format ok: <n> files` | 1 min |
| `SCOPE` with the Allowlist of Scope | `Q:\git\sudoku` | `scope ok: <n> paths` | 1 min |
| `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | empty | 1 min |

No quick set: no app file changes.

## Stop points and questions

- Stop and report when all gates pass: the task ends with `foundation.json` written and **not approved**. T02a must
  not start any self-check before the orchestrator records the owner's approval.
- Stop if `qualification-v3.json` lacks one of the cells named in steps 3 and 4, or if a derivation needs more than
  100 collision steps `j` for one slot.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T01-B01 | The owner receives a priced, fully enumerated foundation manifest (every command, its bound, the total) before any timed run | `foundation.json` exists with `approval: null`, the twelve families of step 6 and `totalBoundSeconds` 10020 | `H/manifests/foundation.json` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T01-T01 | Seeds are deterministic, fresh and disjoint | `validate-manifests.cjs` and `--selftest` | `H/evidence/T01/validate.txt` |
| T01-T02 | The corpus follows step 3 exactly, six non-empty shards | `validate-manifests.cjs` | `H/manifests/corpus.json`, `H/evidence/T01/corpus.txt` |
| T01-T03 | The kernel table equals plan §4.3 | `validate-manifests.cjs` | `H/manifests/kernels.json` |
| T01-T04 | `FMT`, `SCOPE` and `NORM` work; `FMT` passes; nothing outside the scope changed | `FMT`, `SCOPE`, `GUARD-HEAD` | `H/evidence/T01/fmt.txt`, `scope.txt`, `guard.txt` |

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
| Start, end, duration | 2026-11-27 11:40 to 11:51 +07:00, 11 min (developer's own: 11:40:14 to 11:45:57) |
| Waiting for rulings | about 3 min (pack author's confirmation of six step-6 interpretations, 11:47 to 11:50) |
| Agent id, model | `ae1d181e-cd4c-4910-863c-e569b9edff91`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 33 calls; 2,984,244 input, 55,208 output, 2,858,479 cache-read |
| AI credits | 115.23 |
| Questions and rulings | No `QUESTION:`. Six interpretations of step 6 (output patterns joined by `; `, F6 `out`, FV names `verify-<script>.txt`, labels and `allowExit1`, validator extras, format base) were all accepted as written by SA-Opus; the `; ` pattern rule becomes a pack convention for T03b and T22a |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | derive-seeds (270 seeds, j = 0), build-corpus (55 requests, shards 9/9/9/9/9/10), manifests unchanged by re-derivation, `manifests ok`, `selftest ok`, `format ok: 79 files`, `scope ok: 21 paths`, GUARD-HEAD of Frozen and `tasks/` empty |
| Commit | the commit "improve-generating-v5 T01: harness manifests, seed derivation and tools" |
| Issues and named items | N-1 (the `; ` output-pattern rule to be written into T03b and T22a by the pack author); N-2 (the owner's approval to be recorded in `foundation.json` before T02a) |
