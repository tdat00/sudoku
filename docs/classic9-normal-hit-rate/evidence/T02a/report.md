# T02a report: Swap rule staged under generator version 3, with its focused tests

Executor: Dev-Sonnet. Start 2026-11-29 20:27 +07:00 (task entry 20:28), end 2026-11-29 20:48 +07:00.
Entry commit: `1acfff390c56dc3dbed8bacacd821da27aaba907` (`entry.txt`).

## Gates

| Gate | Result | Evidence |
|---|---|---|
| Red, before A1 to A3 (`--suite=pipeline --filter=S-AV14`) | exit 1; `Tests: 5 total, 0 passed, 5 failed`; the failures are exactly `S-AV14-T01` to `S-AV14-T05` | `red.txt` |
| Green, after A1 to A3 | exit 0; `Tests: 5 total, 5 passed, 0 failed` | `green.txt` |
| `QS-G` (eight shards) | every shard `0 failed`: core-shared 2,444, steps 59, replay 159, mega 108, own-fast 1,864, digger-target 75, pipeline 174, player 70; total 4,953; 499 s | `qs-g/*.json` |
| `QS-P` | 3,014 total, 3,014 passed, 0 failed; 111 s | `qs-p.json` |
| Family `H520-T02a` | 26 invocations, 26 `exit=0`; used 295.3 s of 1,200 s | `runs.txt`, `console-H520-T02a.txt`, `h520/` |
| Family `H520-T02a-merge` | `merged 26 ledgers: all 520 keys exactly once, recorded from the current sources`; `regression hashes: all 520 puzzles unchanged (merged ledgers, nothing generated)`; exit 0; 0.6 s | `console-H520-T02a-merge.txt` |
| Family `IDENT-T02a` | `IDENTITY EQUAL 100 rows (O digger), exact 100 of 100` (batch 7000-7099, with `--check`, 22.3 s); `IDENTITY EQUAL 400 rows (O digger), exact 399 of 400` (7100-7499, 95.7 s); `IDENTITY EQUAL 100 rows (E digger), exact 100 of 100` (8000-8099, 20.6 s); used 138.6 s of 311 s | `console-IDENT-T02a.txt`, `identity-*.json` |
| `NORM` | `normalized 5 files`, exit 0 | |
| `FMT` | `format ok: 51 files`, exit 0 | |
| `SCOPE` (Allowlist) | `scope ok: 51 paths`, exit 0 | |
| `GUARD-HEAD` (Frozen) | both outputs empty | |

Fresh invariant checks (`--check`) ran on the batch 7000-7099 only; the 7100-7499 and 8000-8099 populations reproduce
their checked reference puzzles and ratings (PA-2).

## Diff stat (`git --no-pager diff --stat HEAD`, tracked files)

```text
 DEVELOPERGUIDE.md                       |   6 +-
 DEVELOPERGUIDE.vn.md                    |   6 +-
 generator/design.md                     |   6 +-
 generator/js/engine/digger.js           |  49 ++++++++-
 generator/tests/suites/pipeline.test.js | 185 ++++++++++++++++++++++++++++++++
 5 files changed, 241 insertions(+), 11 deletions(-)
```

Edits A1 to A3 (`digger.js`), B1 (`pipeline.test.js`) and C1 to C4 (the quick-test count 4,948 to 4,953 in both
developer guides and `design.md`, and the `pipeline.test.js` row of `design.md` §15.2) were applied as written.

## Questions, deviations

No question; no deviation.
