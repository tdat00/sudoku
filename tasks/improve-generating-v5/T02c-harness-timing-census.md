# T02c: Harness timing and census modes

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.2, §4.3, §6.2 T-10 (Q-IG5-1 (a); IG-S-D4; TD-4, TD-9) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T02b and the owner's approval of `H/manifests/foundation.json` (rows F1c, F4, F4v, F5) |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine 15 to 30 min (rows F1c, F4, F4v and F5, as admitted) |

## Goal

Add the two measuring modes the later gates need: paired fresh-process timing of a kernel against the commit it
replaces, with the frozen statistic and decision rules and a hard per-request guard, and a two-arm census that
compares every full-grid fork and every complete board model of the MS18c seeds. The kernel tasks then get a pass,
fail or extend verdict mechanically, and the version-2 task can prove that ordinary grids and models do not change.

## Authority and fixed points

- Plan §4.2 (`plain` and `census` modes), §4.3 (statistic, ABBA slot ratio, extension rule, missing results, pass
  rule), §6.2 T-10, IG-S-D4 (paired verdicts at outer jobs 1), TD-4, TD-9. Thresholds come only from
  `H/manifests/kernels.json`.
- Must not change: production files, suites, fixtures, `H/manifests/*`, `H/baseline/*`, `H/lib/load.cjs`,
  `H/lib/instrument.cjs`, `H/record.cjs`, `H/lib/compare.cjs`.

## Scope

- **Create:** `H/plain.cjs`, `H/lib/plain-child.cjs`, `H/stats.cjs`, `H/census.cjs`, `H/lib/census-child.cjs`,
  `H/evidence/T02c/`.
- **Change:** `H/selftest.cjs` (add part `c`; parts `a` and `b` unchanged), `docs/improve-generating/harness.md`
  (sections "Timing" and "Census").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/plain.cjs,generator/tests/artifacts/improve-generating-v5/lib/plain-child.cjs,generator/tests/artifacts/improve-generating-v5/stats.cjs,generator/tests/artifacts/improve-generating-v5/census.cjs,generator/tests/artifacts/improve-generating-v5/lib/census-child.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T02c/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib/load.cjs generator/tests/artifacts/improve-generating-v5/lib/instrument.cjs generator/tests/artifacts/improve-generating-v5/record.cjs generator/tests/artifacts/improve-generating-v5/lib/compare.cjs`
  → empty.

## Steps

1. **`H/lib/plain-child.cjs`**: `--source=tree|<commit>`, `--request=<variant/level>:<seed>`, optional
   `--generator-version=<n>`, optional `--patch=<module>` (its exports passed as `patches` to `loadEngine`; T13a adds
   no other option). Loads the engine with `loadEngine` (no probes, no instrumentation), runs the request as
   `runRequest` does (`withRequestedLevel`, `.value`) with `SG.budget.create({ ms: 120000 })`, and prints one JSON
   line `{ request, options, source: identity.combined, commit: identity.commit, patchSha: identity.patchSha,
   outcome, readyMs, coldMs, cpuMs, puzzleSha, exact, error }`: `outcome` `'ok'` or `'error'` (`error` = `{ code,
   message }`, a `budget.exceeded` included), `readyMs` the `SG.pipeline.run` duration (`performance.now()`),
   `coldMs` the time since process start at the end, `cpuMs` the `process.cpuUsage()` user + system difference
   around the run in ms.
2. **`H/plain.cjs`**: `--kernel=<N1|N2|N3|N6|N4|SMOKE>`, `--block=<variant/level>:<from>-<to>` (1-based slots of that
   cell in `H/manifests/confirm-seeds.json`; `SMOKE`: slot 1 = `classic9/nightmare:1`, slot 2 =
   `classic9/nightmare:3781267577`), `--reference=<commit>`, `--out=<file.jsonl>`, optional
   `--generator-version-b=<n>`. At most 10 slots per block (`maxBlockSlots`). For each slot, sequentially, four
   children (`child_process.spawnSync(process.execPath, [...], { timeout: 125000, killSignal: 'SIGKILL' })`) at the
   positions 1, 2, 3, 4 with the arms A, B, B, A (A = `--source=<reference>`, B = `--source=tree`). Each execution is
   appended to the output at once as `{ kernel, cell, slot, seed, position, arm, request, options, source, commit,
   patchSha, outcome, readyMs, coldMs, cpuMs, puzzleSha, exact, error }`; a child that ends by the 125,000 ms watchdog
   or exits abnormally gives `outcome: 'timeout'` or `'abnormal'` with null measurements. Nothing is retried or
   replaced; when the lock's 540 s stops the block, the lines already written stay. Exit 0 when every slot of the
   block has its four lines, 1 otherwise.
3. **`H/stats.cjs`** (file-only): `--kernel=<K>`, `--in=<dir>` (every `*.jsonl` there with that kernel). A slot is
   valid when it has exactly the four positions 1 to 4 with arms A, B, B, A, the seed of `confirm-seeds.json` for
   that kernel, cell and slot, the same `request` and `options` in its four lines, A lines from the reference source
   and B lines from one tree source (and the same `patchSha` where given), `outcome: 'ok'`, positive finite
   `readyMs` and `cpuMs`, and four equal `puzzleSha`; a duplicate position, a wrong seed, a foreign source or a
   malformed line makes the slot invalid, and an invalid required slot makes the cell `INCOMPLETE`. Ratio of a slot:
   `sqrt((A1 * A2) / (B1 * B2))` on `readyMs` (wall) and on `cpuMs` (CPU); cell statistic: the geometric mean of
   its slot ratios. Required slots: targets 1 to 10 (1 to 20 when any of 11 to 20 is present), controls 1 to 5.
   Target verdict: `EXTEND` when only slots 1 to 10 exist and `abs(wall - threshold) <= extensionMargin`, else
   `PASS` when `wall >= threshold` and `cpu >= cpuTargetMin`, else `FAIL`; control: `PASS` when `wall >= controlMin`
   and `cpu >= cpuControlMin`, else `FAIL`; constants from `kernels.json`. Output: one line per cell
   `<cell> <role> slots=<n> wall=<x.xxx> cpu=<x.xxx> <verdict>`, the cold-wall and CPU totals per arm (reported, not
   judged), then `PASS`, `EXTEND <cells>`, `INCOMPLETE <cells>` or `FAIL <cells>` (any FAIL gives `FAIL`); exit 0 for
   `PASS`, 2 for `EXTEND`, 1 otherwise. `SMOKE` checks only execution, identity, puzzle parity and completeness: it
   prints the statistics without any verdict on them and `SMOKE OK` (exit 0) when both slots are valid.
4. **`H/lib/census-child.cjs`**: `--source`, `--variant=<id>`, optional `--tail=luby` (passed as `{ tail: 'luby' }`
   to `SG.fullGrid.generate` from T17a on; before T17a the option is refused). For every seed of every cell of that
   variant in `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`: `rng = SG.rng.create(seed)`;
   `model = def.build({}, rng.fork('model'))` (as `pipeline.js:204`; `const def = SG.variants.get(variant);` bound
   once per variant, before the seeds); one line `{ seed,
   modelSha }`, `modelSha` = SHA-256 of the canonical JSON of the whole enumerable model (object keys sorted, every
   array's order kept, typed arrays as arrays: `variantId`, `cellCount`, `digits`, `units`, `cellUnits`, `peers`,
   `unitMeta` with `partial`, `cages`, `inequalities`, the whole `layout` with `cellRegion`, `symbols`,
   `fixedCells`); then for `a` = 1 to `SG.digger.defaultMaxAttempts(SG.variants.cellCountOf(def))`:
   `SG.fullGrid.generate(model, rng.fork('grid#' + a), budget, { stepEvents: false, stats })` with a fresh
   `SG.budget.create({})` and `stats = {}`, one line `{ seed, fork: a, solutionSha, stats, checks: budget.nodes,
   error }`.
5. **`H/census.cjs`**: `--variant=<id>` or `--all` (the MS18c variants except `classic4` and `classic6`), `--a`,
   `--b` (each `tree` or a commit), optional `--tail-b=luby`, `--out=<file.json>`. One child per arm per variant.
   The expected population is every MS18c seed of the variant and every fork 1 to `defaultMaxAttempts`: a missing,
   extra or duplicate `{ seed }` or `{ seed, fork }` line in either arm fails. Compared per line: `modelSha`,
   `solutionSha`, `stats`, `checks`, `error`. Writes `{ variant, sources: { a, b }, forks, models, equal,
   firstDifferences, maxRestarts, maxBacktracks, tailForks }` per variant (`tailForks` = forks whose `stats.attempts`
   exceeds 50 in either arm), prints `CENSUS EQUAL <forks> forks, <models> models (<variants>)` and exit 0, else the
   differences and exit 1.
6. **`H/selftest.cjs --part=c`** (file-only, built-in lines): slot ratio (A = 100, 100; B = 50, 50 gives 2.000);
   geometric mean (1.21 and 1.00 give 1.100); extension (target 1.15, ten slots, GM 1.12: `EXTEND`); a `timeout`
   execution (`INCOMPLETE`); a duplicate position; a wrong seed; a foreign source; a slot with two `puzzleSha` values
   (each `INCOMPLETE`); a control at 0.94 (`FAIL`); a valid same-source `SMOKE` whose CPU ratio is 0.97 (`SMOKE OK`);
   and census lines that differ only in `layout.cellRegion`, only in `unitMeta[0].partial`, only in a symbol, only in
   one peer, only by an extra model key, and a missing fork (each fails). It prints `selftest c ok` only when all
   hold.
7. **Runs** (inside `foundation.json`): F1c `node generator/tests/artifacts/improve-generating-v5/selftest.cjs
   --part=c` (not locked); F4 (locked) `Invoke-Dv3Node -Task 'IG5-T02c-smoke' -NodeArgs
   @('generator/tests/artifacts/improve-generating-v5/plain.cjs', '--kernel=SMOKE', '--block=classic9/nightmare:1-2',
   '--reference=372112c8', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T02c/smoke.jsonl')`, then
   F4v (file-only) `node generator/tests/artifacts/improve-generating-v5/stats.cjs --kernel=SMOKE
   --in=generator/tests/artifacts/improve-generating-v5/evidence/T02c`, saved with `NORM` as
   `H/evidence/T02c/stats-smoke.txt`; F5 (locked) for `jigsaw9` and `samurai`:
   `Invoke-Dv3Node -Task 'IG5-T02c-census-<variant>' -NodeArgs
   @('generator/tests/artifacts/improve-generating-v5/census.cjs', '--variant=<variant>', '--a=372112c8',
   '--b=tree', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T02c/census-<variant>.json')`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=c` | the cases of step 6 | built-in lines | each verdict as stated |
| F4 | smoke | two classic9 slots | 8 lines, positions 1 to 4 per slot, equal `puzzleSha`, `SMOKE OK` |
| F5 | census self-check | jigsaw9, samurai, `372112c8` against the tree | `CENSUS EQUAL`, `tailForks` 0 |

## Documentation

`docs/improve-generating/harness.md`: "Timing" (the commands, the line format, the guards, the slot and verdict
rules) and "Census" (the model digest, the population, the output, `tailForks`).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=c` | `Q:\git\sudoku` | `selftest c ok` | 2 min |
| F4 and its F4v `stats.cjs` of step 7 | `Q:\git\sudoku` | `exit=0`; `SMOKE OK` | within rows F4 and F4v |
| F5, the two commands of step 7 | `Q:\git\sudoku` | `CENSUS EQUAL`, `exit=0` | 540 s each, within row F5 |
| `FMT`; `SCOPE`; the frozen guard | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before F1c, F4 or F5 if the foundation manifest is not approved or the projected run exceeds the remaining
  allowance of its row; stop and report if a census reports a difference between `372112c8` and the unchanged tree
  (a harness or determinism defect, never a reason to change the comparison).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02c-B01 | A kernel's speed claim is decided by the frozen rule on complete, valid slots only | `stats.cjs` on the self-test and smoke inputs | `H/evidence/T02c/stats-smoke.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T02c-T01 | ABBA positions, guards, invalid slots, extension, incomplete and fail rules as plan §4.3 | `selftest --part=c` | `H/evidence/T02c/selftest.txt` |
| T02c-T02 | The census compares the whole model and the complete fork population of each seed | `selftest --part=c`; F5 | `H/evidence/T02c/census-*.json` |
| T02c-T03 | Every locked command inside rows F4 and F5 | `runs.txt` | `H/evidence/T02c/runs.txt` |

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
| Start, end, duration | 2026-11-27 12:50 to 13:04 +07:00, 14 min (developer's own: 12:49:26 to 12:59:30) |
| Waiting for rulings | about 4 min (13:00 to 13:03) |
| Agent id, model | `1d14b499-9654-4a24-9822-32c5ebf8d715`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 57 calls; 7,276,797 input, 75,528 output, 7,128,666 cache-read |
| AI credits | 183.84 |
| Questions and rulings | No `QUESTION:`. SA-Opus accepted all six readings (options compared per arm; a non-JSON line makes the input INCOMPLETE; `--tail=luby` refused until T17a; forks per seed from the record's cell count; census arms in parallel, the census being untimed; foreign source by per-slot check plus majority vote). Cold totals are context only; no T16 ruling needed. Check-list 4.6 amended in the commit before this one |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `selftest c ok`; F4v `stats --kernel=SMOKE` gives `SMOKE OK`; `format ok: 129 files`; `manifests ok`; guards on `core`, `generator/js`, suites, fixtures, `player`, `tasks`, manifests, baseline and T02a/T02b harness files empty. Locked: F4 20.246 s of its bound, F5 15.803 s (jigsaw9 2,480 forks / 310 models, samurai 576 forks / 288 models, `CENSUS EQUAL`, `tailForks` 0) |
| Commit | the commit "improve-generating-v5 T02c: harness timing and census modes" |
| Issues and named items | None new (cold-wall note recorded in check-list 4.6) |
