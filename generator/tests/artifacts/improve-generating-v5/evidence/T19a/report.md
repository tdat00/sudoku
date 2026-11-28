# T19a: final report (Dev-Sonnet)

Start 2026-11-28T13:48:05+07:00, end 2026-11-28T14:21+07:00. HEAD at entry 8d5780fa.

## Files changed

`generator/js/engine/digger.js`, `generator/js/engine/pipeline.js`, `generator/design.md` (§9.3, one paragraph),
`generator/tests/suites/pipeline.test.js`, `generator/tests/suites/digger.test.js`,
`generator/tests/artifacts/improve-generating-v5/record.cjs`, `lib/instrument.cjs`, `selftest.cjs`,
and the evidence under `evidence/T19a/`.

## Gates

| Gate | Result |
|---|---|
| `SELFTEST-T19a` (`--part=j`) | `selftest j ok`, 0.1 s |
| `QT-G pipeline,digger,worker,cache,result-view` | 542 passed, 0 failed, 115 s (`qt.txt`) |
| `QS-G` (8 shards) | every shard 0 failed (2444, 59, 159, 108, 1836, 75, 167, 70 tests), 487.1 s (`qs-g.txt`) |
| `QS-P` | 3014 passed, 0 failed, 110.7 s (`qs-p.txt`) |
| `E0 T19a` (6 shards, `--checkpoints`) | `E0 EQUAL 55 keys`, lock seconds 494.4 (`e0.txt`, `runs.txt`); 1559 checkpoints in 55 requests |
| `H520 T19a` | 26 lines `exit=0`, 291.7 lock seconds; merge-check exit 0, all 520 keys unchanged (`h520.txt`) |
| `FMT` / `SCOPE` / `GUARD-HEAD` | `format ok: 1234 files` / `scope ok: 48 paths` / empty |
