# Levels offered per variant (rating v3 qualification)

Every variant offers exactly the difficulty levels that pass the qualification protocol of the joint
report ([report-detailed.md](../difficulty-v3/report-detailed.md), R24; the rating v2 protocol is
section 6 of [report-detailed.md](report-detailed.md)). The lists below are the `difficultySupport` of
the variant definitions (`generator/js/variants/*.js`); `generator/tests/manual/difficulty.test.js` (a
manual suite: `node tests/node-runner.js --suite=difficulty`, run in `generator/`) checks that they are
the same. The rating v2 record, with the machine, the engine and the numbers it was measured with, is
kept unchanged in [qualification-v2.md](../difficulty-v3/qualification-v2.md).

From improve-generating-v5 (2026-11-28) the offers followed the requalification of the final source (record
`generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`, report
[qualification-v5.md](../improve-generating/qualification-v5.md)): six levels were offered again (greaterThan
normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare) and none was removed.

Since classic9-normal-hit-rate (2026-11-30) the offers follow the requalification of generator version 3: the same
135 cells under the unchanged protocol, run on 2026-11-29 from 21:58 to 23:19 (UTC+7) on an AMD EPYC 7763 (16
logical processors, 64 GB, Windows 10.0.26300, Node v26.13.0, four workers; 4,885 s from the first start to the
last end), engine sources `6ecac0da89dfd593` at `33dd934b`: 4,462 requests, 88 levels offered, 47 hidden, no
invalid puzzle (record `docs/classic9-normal-hit-rate/evidence/T04/qualification.json`, closure
[closure.md](../classic9-normal-hit-rate/closure.md)). Two levels are offered again (diagonalX easy, wordoku normal)
and none is removed; the record's third gained level, jigsaw9 expert, is withheld by the owner decision Q-c9n-pub-2
(see "Levels offered"). "Levels offered" and "Table" below are that record, with that one verdict withheld;
"Last run", "Removed levels", "Two close misses" and "Hidden in rating v2 and still hidden" describe the final
rating v3 qualification (MS18c) and stay as its record.

## Protocol

`node tests/qualify.js` (run in `generator/`) runs it (options: `--variant`, `--level`, `--jobs`,
`--json`, `--markdown`, `--probe`, `--no-early-stop`, `--quiet`, `--merge`, `--help`). The protocol is
unchanged from rating v2 except where marked v3.

- For every variant with its default options and symmetry, and every level, 40 puzzles are generated
  with fixed seeds through the real pipeline (`SG.pipeline.run`, with the qualifier's unchanged 120 s
  per-request guard). Request *k* of (variant, level) uses the FNV-1a hash of `variant/level/k` on the base
  seed 20260601, so a re-run makes the same puzzles. The application separately enforces a 120 s request-wall
  deadline; that is not a change to this qualification protocol.
- v3: a request never names `maxAttempts`. It takes the default number of attempts of the size of its
  board (`SG.digger.defaultMaxAttempts`: 8 up to 81 cells, 4 up to 144, 2 above), so a large board that
  meets no exact puzzle in those attempts ends in the fallback, which is a miss.
- A request is a **hit** when it returns a valid puzzle (the givens belong to the solution, the solution
  is valid, the DFS counts exactly one solution) with a complete logical proof whose level is exactly
  the requested one, without the warning `difficulty.approximate`, and the result is `exact` (v3: the
  proof also needs a technique of the tier of the level; an absent flag is a miss). Timeouts, errors,
  approximate and unrated results are misses, and every request counts, also in the time percentile.
- **Offered** with at least 36 hits of 40 and a 95th percentile of the generation time within the
  budget: 2 s for boards of at most 36 cells (classic4, classic6), 10 s for the other boards of at most
  81 cells, 30 s for larger boards. With 30 to 35 hits, 60 more seeds run, and the level is offered with
  at least 90 hits of the 100 and the 95th percentile of all 100 within the budget. Fewer than 30 hits:
  hidden. Lists may have gaps.
- Early stop: a level stops as soon as its verdict cannot change any more (more than 10 misses among the
  first 40, more than 10 misses of 100, or more slow requests than the percentile of 100 requests
  allows); the column `n` shows how many requests ran. Such a level is hidden either way
  (`--no-early-stop` runs every seed).
- A level is offered only from exactly 40 or 100 recorded outcomes. A worker process that stops
  unexpectedly, a message that cannot be sent or a request left without an outcome fails the whole run:
  nothing is written and the exit code is 1 (2 for a usage error).
- Four worker processes, always: the 95th percentile is part of the verdict, so runs with different job
  counts are not comparable, and the merge accepts only `--jobs=4`.
- The qualification enables every level in its workers, whatever `difficultySupport` says, so publishing
  the lists after the measurement does not enter the measurement.

## Last run: the final rating v3 qualification

- Date: 2026-11-19 02:39 to 05:30 (UTC+7), which is 2026-11-18 19:39 to 22:30 UTC. The first start to
  the last end is 10,252 s, and the 135 runs of one cell each add up to 5,759 s. Every cell ran on its
  own with four worker processes, 140 attempts in all: five cells were first held before any request
  started (see below).
- Machine: AMD EPYC 7763 64-Core Processor, 16 logical processors, 64 GB, Windows (10.0.26300), Node
  v26.13.0, 4 jobs.
- **Environment: host-active, not strict-quiet.** The machine was running the agent session that drove
  the qualification, so it could not be made quiescent. The declared policy is `MS18c-GQ-host-active`
  (owner decision S-OD13). The raw strict screen (five one-second CPU intervals, mean at most 0.5 and
  maximum at most 1.0 busy cores) failed in all 140 admissions. Under the named policy a cell is
  admitted unless another process uses at least 0.5 CPU-seconds per elapsed second; five cells were held
  for such a process and started at their second admission at least 60 s later (mega12 hell2, killer
  hell2, butterfly very easy, flower nightmare, wordoku hard). The times below were measured as they
  were: no CPU was subtracted, no time was normalized, and they are not strict-quiet timings. They
  decide the offers.
- Engine (measured): the commit `ed2fe50c`, with a working tree that had changes outside the engine
  files. The hash of the sources is `0ca29eaeebc295b6` (the 46 files of `core/js/engine`,
  `generator/js/engine` and `generator/js/variants` that `tests/qualify.js` loads), the same as at
  `14d8c903`. The qualifier tool hash (`qualify.js` and `fixtures/qualification-records.js`) is
  `c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77`. The attempt policy recorded in
  every record is the board default, with no explicit attempt count.
- Engine (publication): after the `difficultySupport` arrays of eight variant files were edited to the
  lists below, the same 46 files hash to `75b0955e3e356bd1`. That edit changes support lists only, no
  solver, default, weight, limit or protocol, and the qualification does not read them. The measured
  identity `0ca29eaeebc295b6` is never retagged, and the records are not merged again against the
  published sources.
- Raw record: `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json` (SHA-256
  `B8E546FC0BA5BD1F79F408984BF3BF8F82559305EA6BD63CBE6DC53BEFF0DF04`) and the table below
  (`merge/table.md`, SHA-256 `55FA37C244218DC16FB61A21E93B9E250B8B894708E7918843A17922CDEE0965`), from
  the complete 135-cell merge (`node tests/qualify.js --merge --jobs=4`, exit 0, no invalid request).
- 4,313 requests: 3,783 exact hits, 503 approximate results (10 on offered levels, 493 on hidden
  levels), **27 timeouts** and no invalid or ambiguous puzzle. All 4,286 other outcomes are valid and
  solved.
- The 27 timeouts are `budget.exceeded` results at the 120 s guard (the longest took 120,051.7349 ms).
  They are misses and count in the percentiles: mega16/hell1 9, greaterThan/hell1 2, samurai/nightmare
  1, samurai/hell1 9, sohei/hell1 6.
- 79 (variant, level) pairs are offered and 56 hidden; 54 hidden levels stopped early. Three levels
  needed a second round and were hidden: hyper/expert (53 requests), flower/nightmare (50 requests),
  wordoku/normal (46 requests).
- On the 79 offered pairs: 3,150 hits of 3,160 requests (the misses: classic6/hard 39 of 40,
  classic9/normal 36 of 40, killer/normal 38 of 40, sohei/normal 39 of 40, sohei/expert 39 of 40,
  butterfly/expert 39 of 40). Closest to their budget are the 95th percentiles of sohei/hell2 27.16 s of
  30 s, greaterThan/hell2 8.83 s of 10 s, hyper/nightmare 8.50 s of 10 s; the slowest single request of
  an offered level took 66.79 s (samurai/master).

## Levels offered

The `difficultySupport` lists, in global level order: 87 of the 135 pairs (rating v2: 118; the final
rating v3 qualification: 79; improve-generating-v5: 85).

| variant | levels offered | count in v2 | count now |
|---|---|---:|---:|
| classic4 | veryEasy | 1 | 1 |
| classic6 | veryEasy, hard | 2 | 2 |
| classic9 | veryEasy, easy, normal, hard, expert, master, nightmare | 8 | 7 |
| mega12 | veryEasy, easy, normal, hard, expert, master, nightmare, hell2 | 9 | 8 |
| mega16 | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
| diagonalX | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
| hyper | veryEasy, normal, hard, master, nightmare, hell2 | 9 | 6 |
| jigsaw9 | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
| killer | veryEasy, easy, normal | 9 | 3 |
| greaterThan | veryEasy, easy, normal, hard, expert, master, hell2 | 9 | 7 |
| samurai | veryEasy, normal, hard, expert, master, hell2 | 9 | 6 |
| sohei | veryEasy, normal, hard, expert, master, nightmare, hell2 | 9 | 7 |
| butterfly | veryEasy, normal, hard, expert, master, nightmare, hell2 | 9 | 7 |
| flower | veryEasy, normal, hard, master, hell2 | 9 | 5 |
| wordoku | veryEasy, easy, normal, hard, expert, master, nightmare | 8 | 7 |

classic4 and classic6 are unchanged. No level that rating v2 hid is offered now.

### Killer Hard and Expert: withheld by owner decision S-OD7

Killer Hard (0 hits of 14, hidden: misses) and Killer Expert (2 of 12, hidden: time) did not pass the
qualification either, and the table keeps those raw verdicts. The owner decision S-OD7 withholds both
levels, **hidden until later calibration (S-OD7)**, whatever a later raw verdict says. That product
restriction is separate from the qualification, and no weight or rating change in rating v3 follows from
it. Jigsaw 9 Expert is withheld by decision too (below); every other hidden level failed its qualification.

### Jigsaw 9 Expert: withheld by owner decision Q-c9n-pub-2

Jigsaw 9 Expert passed the requalification of generator version 3 at its threshold: 36 hits of 40 and a 95th
percentile of 9.09 s against the budget of 10 s. Before its publication, the manual suite ran it once: 16 of its 20
puzzles reached the level exactly, below the 90 % that the suite asks, and the slowest took 10.6 s
(`docs/classic9-normal-hit-rate/evidence/T06/`). The owner decision Q-c9n-pub-2 (2026-11-30) withholds the level,
**hidden until a later calibration (Q-c9n-pub-2)**. Its row in the table keeps the measured numbers, and its verdict
reads `hidden (withheld: owner decision Q-c9n-pub-2)`.

## Removed levels: offered in rating v2, hidden now (39)

Each row is a level of the rating v2 table that this qualification does not confirm. v2 and now give
hits of requests and the 95th percentile of the generation time (every request counts); the budget is
the time budget of the board.

| cell | v2 hits | v2 p95 | now hits | now p95 | budget | why hidden now |
|---|---:|---:|---:|---:|---:|---|
| classic9/hell1 | 40/40 | 758 ms | 0/9 | 16.0 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| mega12/hell1 | 40/40 | 1.08 s | 0/9 | 105.8 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| mega16/expert | 40/40 | 349 ms | 35/40 | 40.1 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| mega16/nightmare | 40/40 | 944 ms | 25/25 | 60.8 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| mega16/hell1 | 40/40 | 744 ms | 0/9 | 120.0 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| diagonalX/easy | 40/40 | 1 ms | 28/40 | 1.54 s | 10.0 s | too many misses (stopped early) |
| diagonalX/expert | 40/40 | 35 ms | 37/40 | 11.8 s | 10.0 s | p95 above the budget |
| diagonalX/hell1 | 40/40 | 139 ms | 0/9 | 101.0 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| hyper/easy | 40/40 | 1 ms | 29/40 | 1.48 s | 10.0 s | too many misses (stopped early) |
| hyper/expert | 40/40 | 270 ms | 42/53 | 4.98 s | 10.0 s | too many misses (stopped early) |
| hyper/hell1 | 40/40 | 170 ms | 0/9 | 49.4 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| jigsaw9/expert | 40/40 | 310 ms | 30/34 | 13.7 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| jigsaw9/nightmare | 40/40 | 57 ms | 27/27 | 18.1 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| jigsaw9/hell1 | 40/40 | 145 ms | 0/9 | 80.5 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| killer/hard | 40/40 | 518 ms | 0/14 | 6.89 s | 10.0 s | too many misses (stopped early) |
| killer/expert | 40/40 | 8.65 s | 2/12 | 34.4 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| killer/master | 40/40 | 5.04 s | 11/14 | 42.7 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| killer/nightmare | 40/40 | 8.16 s | 18/22 | 32.7 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| killer/hell1 | 40/40 | 1.13 s | 0/9 | 100.5 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| killer/hell2 | 40/40 | 3.02 s | 40/40 | 21.2 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| greaterThan/normal | 40/40 | 73 ms | 40/40 | 10.2 s | 10.0 s | p95 above the budget |
| greaterThan/expert | 38/40 | 9.50 s | 38/40 | 14.3 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| greaterThan/nightmare | 40/40 | 999 ms | 13/13 | 46.1 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| greaterThan/hell1 | 40/40 | 473 ms | 0/9 | 120.0 s | 10.0 s | p95 cannot fit the budget (stopped early) |
| samurai/easy | 40/40 | 17 ms | 10/22 | 1.13 s | 30.0 s | too many misses (stopped early) |
| samurai/nightmare | 40/40 | 891 ms | 14/17 | 120.0 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| samurai/hell1 | 40/40 | 2.84 s | 0/9 | 120.1 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| samurai/hell2 | 40/40 | 6.36 s | 40/40 | 43.6 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| sohei/easy | 40/40 | 10 ms | 4/18 | 899 ms | 30.0 s | too many misses (stopped early) |
| sohei/nightmare | 40/40 | 704 ms | 29/30 | 78.8 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| sohei/hell1 | 40/40 | 1.73 s | 0/9 | 120.0 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| butterfly/easy | 40/40 | 3 ms | 1/15 | 1.12 s | 30.0 s | too many misses (stopped early) |
| butterfly/hell1 | 40/40 | 1.78 s | 0/9 | 89.7 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| flower/easy | 40/40 | 10 ms | 0/14 | 902 ms | 30.0 s | too many misses (stopped early) |
| flower/expert | 40/40 | 398 ms | 23/35 | 7.72 s | 30.0 s | too many misses (stopped early) |
| flower/nightmare | 40/40 | 384 ms | 42/50 | 32.5 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| flower/hell1 | 40/40 | 1.05 s | 0/9 | 74.2 s | 30.0 s | p95 cannot fit the budget (stopped early) |
| wordoku/normal | 39/40 | 112 ms | 35/46 | 904 ms | 10.0 s | too many misses (stopped early) |
| wordoku/hell1 | 40/40 | 715 ms | 0/9 | 15.8 s | 10.0 s | p95 cannot fit the budget (stopped early) |

### Two close misses

- **Greater-Than Normal**: 40 hits of 40, but a 95th percentile of 10,192.4051 ms against its budget of
  10,000 ms (about 1.9 % over). Hidden, with no early stop.
- **diagonalX Expert**: 37 hits of 40, and a 95th percentile of 11,795.9214 ms against 10,000 ms.
  Hidden, with no early stop.

Both fail the unchanged protocol by their time, as measured, and are not repeated for a faster run.

## Hidden in rating v2 and still hidden (17)

- classic4: easy 0/14, normal 0/14, hard 0/14, expert 0/14, master 0/14, nightmare 0/14, hell1 0/14,
  hell2 0/14.
- classic6: easy 0/14, normal 0/14, expert 11/23, master 5/19, nightmare 0/14, hell1 0/14, hell2 0/14.
- classic9: hell2 3/17.
- wordoku: hell2 1/14.

"Hidden" means "not generated reliably under these settings", never "impossible": a puzzle keeps its
real level even where that level is not offered. A bounded fallback, a shallow result or a timeout is a
miss, and no hidden level is kept offered.

## Table

`n` requests, `hits`, the hit `rate`, the 50th and 95th percentiles and the maximum of the generation
time (every request), the time `budget` and the verdict. It is the table of the merge, line for line, except the
verdict of jigsaw9 expert, which the owner decision Q-c9n-pub-2 withholds (see "Levels offered").

| variant | level | n | hits | rate | p50 | p95 | max | budget | verdict |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| classic4 | veryEasy | 40 | 40 | 100 % | 1 ms | 10 ms | 12 ms | 2.00 s | offered |
| classic4 | easy | 14 | 0 | 0 % | 276 ms | 307 ms | 307 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | normal | 14 | 0 | 0 % | 268 ms | 312 ms | 312 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | hard | 14 | 0 | 0 % | 262 ms | 343 ms | 343 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | expert | 14 | 0 | 0 % | 270 ms | 325 ms | 325 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | master | 14 | 0 | 0 % | 282 ms | 389 ms | 389 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | nightmare | 14 | 0 | 0 % | 309 ms | 395 ms | 395 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | hell1 | 14 | 0 | 0 % | 317 ms | 441 ms | 441 ms | 2.00 s | hidden (stopped: misses) |
| classic4 | hell2 | 14 | 0 | 0 % | 312 ms | 427 ms | 427 ms | 2.00 s | hidden (stopped: misses) |
| classic6 | veryEasy | 40 | 40 | 100 % | 2 ms | 14 ms | 16 ms | 2.00 s | offered |
| classic6 | easy | 14 | 0 | 0 % | 515 ms | 560 ms | 560 ms | 2.00 s | hidden (stopped: misses) |
| classic6 | normal | 14 | 0 | 0 % | 486 ms | 554 ms | 554 ms | 2.00 s | hidden (stopped: misses) |
| classic6 | hard | 40 | 40 | 100 % | 86 ms | 349 ms | 614 ms | 2.00 s | offered |
| classic6 | expert | 40 | 28 | 70 % | 308 ms | 596 ms | 704 ms | 2.00 s | hidden (stopped: misses) |
| classic6 | master | 19 | 5 | 26 % | 610 ms | 1.08 s | 1.08 s | 2.00 s | hidden (stopped: misses) |
| classic6 | nightmare | 14 | 0 | 0 % | 712 ms | 1.30 s | 1.30 s | 2.00 s | hidden (stopped: misses) |
| classic6 | hell1 | 14 | 0 | 0 % | 867 ms | 1.19 s | 1.19 s | 2.00 s | hidden (stopped: misses) |
| classic6 | hell2 | 14 | 0 | 0 % | 786 ms | 1.25 s | 1.25 s | 2.00 s | hidden (stopped: misses) |
| classic9 | veryEasy | 40 | 40 | 100 % | 3 ms | 19 ms | 22 ms | 10.0 s | offered |
| classic9 | easy | 40 | 40 | 100 % | 291 ms | 956 ms | 1.13 s | 10.0 s | offered |
| classic9 | normal | 40 | 39 | 98 % | 223 ms | 1.06 s | 1.30 s | 10.0 s | offered |
| classic9 | hard | 40 | 40 | 100 % | 40 ms | 225 ms | 510 ms | 10.0 s | offered |
| classic9 | expert | 40 | 40 | 100 % | 58 ms | 465 ms | 609 ms | 10.0 s | offered |
| classic9 | master | 40 | 40 | 100 % | 95 ms | 308 ms | 376 ms | 10.0 s | offered |
| classic9 | nightmare | 40 | 40 | 100 % | 562 ms | 1.92 s | 2.17 s | 10.0 s | offered |
| classic9 | hell1 | 10 | 0 | 0 % | 10.6 s | 13.6 s | 13.6 s | 10.0 s | hidden (stopped: time) |
| classic9 | hell2 | 17 | 3 | 18 % | 9.51 s | 10.8 s | 10.8 s | 10.0 s | hidden (stopped: misses) |
| mega12 | veryEasy | 40 | 40 | 100 % | 5 ms | 25 ms | 27 ms | 30.0 s | offered |
| mega12 | easy | 40 | 40 | 100 % | 15 ms | 57 ms | 60 ms | 30.0 s | offered |
| mega12 | normal | 40 | 40 | 100 % | 27 ms | 100 ms | 151 ms | 30.0 s | offered |
| mega12 | hard | 40 | 40 | 100 % | 40 ms | 205 ms | 304 ms | 30.0 s | offered |
| mega12 | expert | 40 | 40 | 100 % | 264 ms | 2.35 s | 6.99 s | 30.0 s | offered |
| mega12 | master | 40 | 40 | 100 % | 147 ms | 425 ms | 655 ms | 30.0 s | offered |
| mega12 | nightmare | 40 | 40 | 100 % | 1.29 s | 2.93 s | 4.73 s | 30.0 s | offered |
| mega12 | hell1 | 9 | 0 | 0 % | 68.3 s | 75.5 s | 75.5 s | 30.0 s | hidden (stopped: time) |
| mega12 | hell2 | 40 | 40 | 100 % | 4.54 s | 8.81 s | 10.3 s | 30.0 s | offered |
| mega16 | veryEasy | 40 | 40 | 100 % | 9 ms | 33 ms | 35 ms | 30.0 s | offered |
| mega16 | easy | 40 | 40 | 100 % | 21 ms | 60 ms | 62 ms | 30.0 s | offered |
| mega16 | normal | 40 | 40 | 100 % | 37 ms | 98 ms | 135 ms | 30.0 s | offered |
| mega16 | hard | 40 | 40 | 100 % | 129 ms | 344 ms | 613 ms | 30.0 s | offered |
| mega16 | expert | 57 | 46 | 81 % | 1.90 s | 35.6 s | 39.6 s | 30.0 s | hidden (stopped: misses) |
| mega16 | master | 40 | 40 | 100 % | 587 ms | 1.45 s | 1.68 s | 30.0 s | offered |
| mega16 | nightmare | 40 | 40 | 100 % | 3.39 s | 16.7 s | 17.6 s | 30.0 s | offered |
| mega16 | hell1 | 9 | 0 | 0 % | 120.0 s | 120.0 s | 120.0 s | 30.0 s | hidden (stopped: time) |
| mega16 | hell2 | 40 | 40 | 100 % | 1.19 s | 21.2 s | 28.6 s | 30.0 s | offered |
| diagonalX | veryEasy | 40 | 40 | 100 % | 3 ms | 19 ms | 19 ms | 10.0 s | offered |
| diagonalX | easy | 40 | 36 | 90 % | 180 ms | 728 ms | 932 ms | 10.0 s | offered |
| diagonalX | normal | 40 | 40 | 100 % | 32 ms | 289 ms | 617 ms | 10.0 s | offered |
| diagonalX | hard | 40 | 40 | 100 % | 23 ms | 71 ms | 78 ms | 10.0 s | offered |
| diagonalX | expert | 40 | 38 | 95 % | 2.82 s | 12.0 s | 15.6 s | 10.0 s | hidden |
| diagonalX | master | 40 | 40 | 100 % | 64 ms | 340 ms | 496 ms | 10.0 s | offered |
| diagonalX | nightmare | 40 | 40 | 100 % | 953 ms | 2.96 s | 5.11 s | 10.0 s | offered |
| diagonalX | hell1 | 9 | 0 | 0 % | 66.3 s | 69.9 s | 69.9 s | 10.0 s | hidden (stopped: time) |
| diagonalX | hell2 | 40 | 40 | 100 % | 299 ms | 2.71 s | 3.16 s | 10.0 s | offered |
| hyper | veryEasy | 40 | 40 | 100 % | 3 ms | 18 ms | 19 ms | 10.0 s | offered |
| hyper | easy | 68 | 57 | 84 % | 397 ms | 1.06 s | 1.38 s | 10.0 s | hidden (stopped: misses) |
| hyper | normal | 40 | 40 | 100 % | 135 ms | 605 ms | 1.03 s | 10.0 s | offered |
| hyper | hard | 40 | 40 | 100 % | 32 ms | 110 ms | 147 ms | 10.0 s | offered |
| hyper | expert | 58 | 47 | 81 % | 1.65 s | 7.33 s | 7.41 s | 10.0 s | hidden (stopped: misses) |
| hyper | master | 40 | 40 | 100 % | 109 ms | 366 ms | 1.30 s | 10.0 s | offered |
| hyper | nightmare | 40 | 40 | 100 % | 925 ms | 4.92 s | 6.73 s | 10.0 s | offered |
| hyper | hell1 | 9 | 0 | 0 % | 32.4 s | 38.3 s | 38.3 s | 10.0 s | hidden (stopped: time) |
| hyper | hell2 | 40 | 40 | 100 % | 1.40 s | 4.62 s | 6.24 s | 10.0 s | offered |
| jigsaw9 | veryEasy | 40 | 40 | 100 % | 17 ms | 64 ms | 85 ms | 10.0 s | offered |
| jigsaw9 | easy | 40 | 40 | 100 % | 63 ms | 325 ms | 780 ms | 10.0 s | offered |
| jigsaw9 | normal | 40 | 40 | 100 % | 39 ms | 149 ms | 197 ms | 10.0 s | offered |
| jigsaw9 | hard | 40 | 40 | 100 % | 40 ms | 103 ms | 115 ms | 10.0 s | offered |
| jigsaw9 | expert | 40 | 36 | 90 % | 2.16 s | 9.09 s | 9.79 s | 10.0 s | hidden (withheld: owner decision Q-c9n-pub-2) |
| jigsaw9 | master | 40 | 40 | 100 % | 155 ms | 576 ms | 1.26 s | 10.0 s | offered |
| jigsaw9 | nightmare | 40 | 40 | 100 % | 1.88 s | 7.54 s | 8.78 s | 10.0 s | offered |
| jigsaw9 | hell1 | 9 | 0 | 0 % | 35.5 s | 43.4 s | 43.4 s | 10.0 s | hidden (stopped: time) |
| jigsaw9 | hell2 | 40 | 40 | 100 % | 1.97 s | 3.72 s | 6.54 s | 10.0 s | offered |
| killer | veryEasy | 40 | 40 | 100 % | 4 ms | 23 ms | 26 ms | 10.0 s | offered |
| killer | easy | 40 | 40 | 100 % | 16 ms | 44 ms | 77 ms | 10.0 s | offered |
| killer | normal | 40 | 37 | 93 % | 491 ms | 2.67 s | 2.89 s | 10.0 s | offered |
| killer | hard | 14 | 0 | 0 % | 7.05 s | 8.30 s | 8.30 s | 10.0 s | hidden (stopped: misses) |
| killer | expert | 12 | 2 | 17 % | 14.1 s | 30.1 s | 30.1 s | 10.0 s | hidden (stopped: time) |
| killer | master | 14 | 11 | 79 % | 15.8 s | 38.0 s | 38.0 s | 10.0 s | hidden (stopped: time) |
| killer | nightmare | 21 | 17 | 81 % | 5.82 s | 26.6 s | 57.9 s | 10.0 s | hidden (stopped: time) |
| killer | hell1 | 9 | 0 | 0 % | 38.1 s | 87.6 s | 87.6 s | 10.0 s | hidden (stopped: time) |
| killer | hell2 | 40 | 40 | 100 % | 2.77 s | 17.5 s | 33.2 s | 10.0 s | hidden (stopped: time) |
| greaterThan | veryEasy | 40 | 40 | 100 % | 11 ms | 38 ms | 39 ms | 10.0 s | offered |
| greaterThan | easy | 40 | 40 | 100 % | 17 ms | 50 ms | 57 ms | 10.0 s | offered |
| greaterThan | normal | 40 | 40 | 100 % | 706 ms | 3.36 s | 4.04 s | 10.0 s | offered |
| greaterThan | hard | 40 | 40 | 100 % | 103 ms | 1.30 s | 1.58 s | 10.0 s | offered |
| greaterThan | expert | 40 | 38 | 95 % | 1.65 s | 5.95 s | 8.93 s | 10.0 s | offered |
| greaterThan | master | 40 | 40 | 100 % | 791 ms | 4.11 s | 5.03 s | 10.0 s | offered |
| greaterThan | nightmare | 13 | 13 | 100 % | 11.9 s | 39.4 s | 39.4 s | 10.0 s | hidden (stopped: time) |
| greaterThan | hell1 | 9 | 0 | 0 % | 94.1 s | 109.8 s | 109.8 s | 10.0 s | hidden (stopped: time) |
| greaterThan | hell2 | 40 | 40 | 100 % | 3.44 s | 8.28 s | 16.9 s | 10.0 s | offered |
| samurai | veryEasy | 40 | 40 | 100 % | 11 ms | 41 ms | 49 ms | 30.0 s | offered |
| samurai | easy | 31 | 18 | 58 % | 625 ms | 888 ms | 902 ms | 30.0 s | hidden (stopped: misses) |
| samurai | normal | 40 | 40 | 100 % | 343 ms | 1.00 s | 2.67 s | 30.0 s | offered |
| samurai | hard | 40 | 40 | 100 % | 226 ms | 808 ms | 1.19 s | 30.0 s | offered |
| samurai | expert | 40 | 40 | 100 % | 483 ms | 2.52 s | 5.74 s | 30.0 s | offered |
| samurai | master | 40 | 40 | 100 % | 892 ms | 2.85 s | 21.8 s | 30.0 s | offered |
| samurai | nightmare | 28 | 22 | 79 % | 12.3 s | 56.6 s | 59.1 s | 30.0 s | hidden (stopped: time) |
| samurai | hell1 | 9 | 0 | 0 % | 85.3 s | 112.0 s | 112.0 s | 30.0 s | hidden (stopped: time) |
| samurai | hell2 | 40 | 40 | 100 % | 7.58 s | 22.1 s | 25.1 s | 30.0 s | offered |
| sohei | veryEasy | 40 | 40 | 100 % | 10 ms | 37 ms | 40 ms | 30.0 s | offered |
| sohei | easy | 19 | 5 | 26 % | 529 ms | 693 ms | 693 ms | 30.0 s | hidden (stopped: misses) |
| sohei | normal | 40 | 39 | 98 % | 348 ms | 2.26 s | 6.08 s | 30.0 s | offered |
| sohei | hard | 40 | 40 | 100 % | 184 ms | 581 ms | 846 ms | 30.0 s | offered |
| sohei | expert | 40 | 39 | 98 % | 413 ms | 5.08 s | 7.69 s | 30.0 s | offered |
| sohei | master | 40 | 40 | 100 % | 472 ms | 2.31 s | 3.61 s | 30.0 s | offered |
| sohei | nightmare | 40 | 39 | 98 % | 7.27 s | 29.3 s | 36.6 s | 30.0 s | offered |
| sohei | hell1 | 9 | 0 | 0 % | 64.7 s | 92.6 s | 92.6 s | 30.0 s | hidden (stopped: time) |
| sohei | hell2 | 40 | 40 | 100 % | 4.17 s | 15.3 s | 24.4 s | 30.0 s | offered |
| butterfly | veryEasy | 40 | 40 | 100 % | 5 ms | 26 ms | 34 ms | 30.0 s | offered |
| butterfly | easy | 15 | 1 | 7 % | 462 ms | 574 ms | 574 ms | 30.0 s | hidden (stopped: misses) |
| butterfly | normal | 40 | 40 | 100 % | 165 ms | 950 ms | 1.49 s | 30.0 s | offered |
| butterfly | hard | 40 | 40 | 100 % | 110 ms | 280 ms | 491 ms | 30.0 s | offered |
| butterfly | expert | 40 | 39 | 98 % | 479 ms | 4.85 s | 8.18 s | 30.0 s | offered |
| butterfly | master | 40 | 40 | 100 % | 271 ms | 770 ms | 824 ms | 30.0 s | offered |
| butterfly | nightmare | 40 | 40 | 100 % | 2.87 s | 11.5 s | 14.6 s | 30.0 s | offered |
| butterfly | hell1 | 9 | 0 | 0 % | 69.0 s | 74.9 s | 74.9 s | 30.0 s | hidden (stopped: time) |
| butterfly | hell2 | 40 | 40 | 100 % | 3.42 s | 11.0 s | 14.3 s | 30.0 s | offered |
| flower | veryEasy | 40 | 40 | 100 % | 6 ms | 30 ms | 32 ms | 30.0 s | offered |
| flower | easy | 14 | 0 | 0 % | 594 ms | 725 ms | 725 ms | 30.0 s | hidden (stopped: misses) |
| flower | normal | 40 | 40 | 100 % | 217 ms | 1.33 s | 2.59 s | 30.0 s | offered |
| flower | hard | 40 | 40 | 100 % | 283 ms | 799 ms | 2.60 s | 30.0 s | offered |
| flower | expert | 38 | 25 | 66 % | 3.05 s | 8.69 s | 8.78 s | 30.0 s | hidden (stopped: misses) |
| flower | master | 40 | 40 | 100 % | 519 ms | 1.37 s | 1.45 s | 30.0 s | offered |
| flower | nightmare | 65 | 54 | 83 % | 6.96 s | 22.7 s | 27.8 s | 30.0 s | hidden (stopped: misses) |
| flower | hell1 | 9 | 0 | 0 % | 50.9 s | 61.3 s | 61.3 s | 30.0 s | hidden (stopped: time) |
| flower | hell2 | 40 | 40 | 100 % | 1.26 s | 9.44 s | 13.8 s | 30.0 s | offered |
| wordoku | veryEasy | 40 | 40 | 100 % | 4 ms | 19 ms | 20 ms | 10.0 s | offered |
| wordoku | easy | 40 | 40 | 100 % | 70 ms | 712 ms | 1.26 s | 10.0 s | offered |
| wordoku | normal | 40 | 40 | 100 % | 79 ms | 946 ms | 1.23 s | 10.0 s | offered |
| wordoku | hard | 40 | 40 | 100 % | 38 ms | 283 ms | 490 ms | 10.0 s | offered |
| wordoku | expert | 40 | 40 | 100 % | 96 ms | 495 ms | 715 ms | 10.0 s | offered |
| wordoku | master | 40 | 40 | 100 % | 89 ms | 289 ms | 369 ms | 10.0 s | offered |
| wordoku | nightmare | 40 | 40 | 100 % | 387 ms | 917 ms | 3.44 s | 10.0 s | offered |
| wordoku | hell1 | 14 | 0 | 0 % | 9.69 s | 13.6 s | 13.6 s | 10.0 s | hidden (stopped: misses) |
| wordoku | hell2 | 14 | 1 | 7 % | 9.98 s | 13.5 s | 13.5 s | 10.0 s | hidden (stopped: time) |
