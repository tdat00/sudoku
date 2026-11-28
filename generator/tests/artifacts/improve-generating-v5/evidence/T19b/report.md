# T19b final report (Dev-Sonnet)

Start 2026-11-28 14:33:30 (+07:00), end 2026-11-28 15:15. HEAD at entry `b9bc32d8`; the pack amendment of the
rulings is `65e25cd5`. Waiting for the ruling: 14:42 to 14:48.

## Files changed

- `generator/js/engine/pipeline.js`: `requestIdentity` and its helper `canonical`, exported.
- `generator/js/worker/gen.worker.js`: protocol header, `onGenerate` (`request`, `best`, `onCheckpoint`).
- `generator/js/worker/worker-client.js`: `readCheckpoint`, `consider` (and helpers), run record, `onWorkerMessage`,
  `runInMain`.
- `generator/design.md` section 9.3: the one sentence of step 4.
- `generator/tests/suites/pipeline.test.js` (2 cases), `generator/tests/suites/worker.test.js` (9 cases and the
  step 6 replacement at `:2664`).
- New: `generator/tests/artifacts/improve-generating-v5/evidence/T19b/` (`qt.txt`, `qs-g.txt`, `qs-p.txt`,
  `runs.txt`, `e0.txt`, `e0/`, `difference-e0.json`, `h520/`, `h520.txt`, this report).

## Gates

| Gate | Result |
|---|---|
| `QT-G worker,pipeline,cache,result-view,ui-contract` (after step 6) | 541 total, 541 passed, 0 failed, exit 0, 115.7 s (`qt.txt`) |
| `QUICK-G-T19b` (the 8 shards, final code, one run) | 2444 + 59 + 159 + 108 + 1845 + 75 + 169 + 70 = 4929 tests, 0 failed, 487 s (`qs-g.txt`) |
| `QUICK-P-T19b` (final code, one run) | 3014 tests, 0 failed, exit 0, 111 s (`qs-p.txt`) |
| `E0 T19b` against `baseline/e0-v2` | six locked shards exit 0 (110.609, 73.441, 118.153, 95.033, 47.65, 47.641 s, 492.527 s in all, family bound 1470); `E0 EQUAL 55 keys`, exit 0 (`e0.txt`) |
| `H520 T19b` | 26 locked commands exit 0 (296.002 s, family bound 870); merge-check exit 0: all 520 keys once, `regression hashes: all 520 puzzles unchanged` (`h520.txt`) |
| `FMT` | `format ok: 1283 files`, exit 0 |
| `SCOPE` with the Allowlist | `scope ok: 45 paths`, exit 0 |
| `GUARD-HEAD` of the Frozen paths | both outputs empty |

`runs.txt` has 32 lock lines (6 + 26), no setup failure, no `WINDOW` run (E0 was equal). Locked seconds used:
788.529. Evidence files were normalized with `NORM` before the last `FMT`.

## Questions and rulings

1. Existing assertion `worker.test.js:2664` failed because of the new `'checkpoint'` message: ruled (a) plus a
   session check; applied as step 6 gives it.
2. classic9 hard seed 7 gives one checkpoint, so two tests were vacuous: ruled, the master seed 15 run is added and
   the extra case `a seed that was not supplied is only checked to be a uint32` stays.

## Checklist

- [x] Every step done (1 to 6); nothing outside the scope changed (`SCOPE`, `GUARD-HEAD`)
- [x] Tests added and green; the full gate green (QT-G, QUICK-G, QUICK-P)
- [x] Documents updated: `design.md` 9.3 only, as the task says (no guide change; the guides are not touched)
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T19b-B01 | `qt.txt`, `qs-g.txt`, `qs-p.txt` green; `e0.txt` `E0 EQUAL 55 keys`; `h520.txt` all 520 unchanged. The cases `a bad checkpoint is ignored and keeps the good one` and `a matching request string does not admit another configuration or damaged data` show that a foreign or damaged message never replaces the kept checkpoint, nor settles the request |
| T19b-T01 | `readCheckpoint` (whole body in `try`, one `fromWire`), used by `consider` for worker messages and by `runInMain`; the tests `the client keeps the best valid checkpoint`, `arrival order does not matter`, both bad-message cases, `numeric seeds are compared after normalization`, `a seed that was not supplied ...`, `the main-thread lane keeps checkpoints by the same rule` and `an invalid configuration keeps its usual error path` (`variant.unknown` in the main lane, one `'generate'` message on the worker client, one `'error'` message of session 3 on the loopback) |
| T19b-T02 | `the worker posts only improvements` (each checkpoint strictly better by `compareCheckpoints`; master seed 15 posts more than one) |
| T19b-T03 | `runs.txt`: only the families `E0-T19b` and `H520-T19b`, within their bounds |

## Changes the task does not name

I believe the task names: the five code files, the step 4 sentence, the tests of its table, the step 6 line, the
step 5 rulings (master seed 15, the seed-not-supplied case). Not named, even if small:

1. Helpers in `worker-client.js`: `safely`, `isObject`, `rejected`, `hasOwn`, `isInt32Array`, `UINT32_MAX` and
   `sameConfig` (the key-set and per-key comparison of the `'config'` check, factored out of `readCheckpoint`).
2. `canonical(value, path)` in `pipeline.js` takes the path as an argument (the cycle check).
3. The worker's `onCheckpoint` is a named function inside `onGenerate`; `runSteps` options are written over lines.
4. `design.md` sentence is its own paragraph, after a blank line.
5. Test additions inside the named cases: extra damaged messages (wireVersion 1, origin null, result deleted,
   structure ordinal 2, a seed of another request, a damaged solution, a given that differs, a rating without a
   level, plus the table's); `an invalid configuration ...` also cancels the worker client's run to settle it.
6. Test helpers `at`, `valid`, `begin`, `spied`, `sentinelOf`, `finish`, `ignoresEach`.
7. A scratch file under `evidence/` (a dump of the manifest families) was written and removed during reading;
   temporary debug logging in `worker-client.js` and a temporary environment-driven config in a test were added and
   removed (grep finds no `DBG`).
8. `difference-e0.json`, written by `compare.cjs` as the manifest's descriptor.

## Deviations

- The worker's `onCheckpoint` calls `toWire` without its own catch, as the task writes it; a throw there would take
  the usual run-error path. The validated data of the producer cannot make it throw.
- `readCheckpoint` returns `'exception'` for a missing `result.config` (the task's decode and inner-version steps
  throw there, so the catch names it).

## Named items for later

- T20a reads `s.checkpoint` (nothing reads it now).
- The existing quick tests of both apps pass; no change to the guides' test counts (N-12 stays for T23).

## Honest gaps

- No browser run (forbidden); the worker is checked in a vm loopback and with fake workers only.
- The main-lane test and the worker test depend on classic9 master seed 15 producing several checkpoints (four now);
  a later generator change could make the `> 1` assertion fail, which would be a signal to re-pick the seed.
- Timing of the E0 shards (47 to 118 s) is context only; the verdict is `E0 EQUAL`.
