# T02b report: generator version 3 activation

Entry commit: `3b2390f4a03efc0ac290d494fbacf0034474fb89` (`entry.txt`). Start 2026-11-29T21:01:23+07:00, end
2026-11-29T21:26+07:00.

## Gates

| Gate | Result | Seconds |
|---|---|---|
| Development check, `pins.txt` | exit 0, 704 total, 704 passed, 0 failed | 111 |
| Development check, `smoke-before.txt` | exit 1, 44 total, 43 passed, 1 failed (the classic9/normal regression hash, as expected) | 3 |
| `IDENT-T02b` | `IDENTITY EQUAL 40 rows (E pipeline), exact 39 of 40`; `IDENTITY EQUAL 100 rows (O digger), exact 100 of 100`; both exit 0 | 33.8 of 114 |
| `H520-T02b` | 26 invocations, each `exit=0` | 269.1 of 1,200 |
| `H520-T02b-check` | exactly the expected lines: 62 of 520 changed (nine `CHANGED` lines, no Greater-Than key); command exit 1 (permitted) | 0.6 of 60 |
| `H520-T02b-update` | exit 0; `62 of 520 hashes differ from the current fixture`; `wrote generator/tests/fixtures/regression.js` | 0.9 of 60 |
| Byte comparison `regression.js` with `regression-v3.js` | `True` (`hashes.txt`) | |
| `H520-T02b-recheck` | `all 520 puzzles unchanged`, exit 0 | 0.6 of 60 |
| `WIRE-T02b` | 5 invocations, each `exit=0` | 60.0 of 242 |
| `WIRE-T02b-check` | exactly the expected lines: G09 11 fields, G10 to G13 two version fields each; command exit 1 (permitted) | 0.5 of 60 |
| `WIRE-T02b-write` | exit 0; `wrote generator/tests/fixtures/replay-wire.js (21 lines)` | 0.6 of 60 |
| Byte comparison `replay-wire.js` with `replay-wire-v3.js` | `True` (`hashes.txt`) | |
| `WIRE-T02b-recheck` | G09 to G13 match; `replay-wire.js is up to date`; exit 0 | 0.5 of 60 |
| `GOLD-T02b` | 14 invocations, each `exit=0` | 97.2 of 570 |
| `GOLD-T02b-check` | 14 keys once, G01 to G14 match, `replay-goldens.js is up to date`, exit 0 | 0.5 of 60 |
| `QS-G` | core-shared 2,444; steps 59; replay 159; mega 108; own-fast 1,864; digger-target 75; pipeline 174; player 70: 4,953 tests, 0 failed | 451 |
| `QS-P` | 3,014 total, 3,014 passed, 0 failed | 111 |
| `FMT` | `format ok: 98 files` | |
| `SCOPE` (Allowlist) | `scope ok: 98 paths` | |
| `GUARD-HEAD` (Frozen) | both outputs empty | |

## Change reports (cause: generator version 3, plan §4.4)

Regression records (`console-H520-T02b-check.txt`), 62 keys:

```text
CHANGED classic6/hard: seeds 21, 89, 144, 233, 4181, 6765
CHANGED classic9/easy: seeds 3, 5, 21, 34, 987, 1597, 2584
CHANGED classic9/normal: seeds 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 987, 1597, 2584, 6765, 10946
CHANGED classic9/expert: seeds 13, 89, 233, 10946
CHANGED diagonalX/easy: seeds 3, 8, 55, 89, 233, 1597, 4181
CHANGED samurai/easy: seeds 8, 987
CHANGED butterfly/normal: seeds 3, 610, 1597, 10946
CHANGED flower/normal: seeds 2, 1597
CHANGED wordoku/normal: seeds 3, 5, 8, 13, 21, 55, 233, 610, 2584, 4181, 6765, 10946
```

Wires (`console-WIRE-T02b-check.txt`): G09 differs in `generatorVersion` and `config.generatorVersion` (2 to 3) and
in nine work counters of attempts 5, 7 and 8 (`work[4]`, `work[6]`, `work[7]`: `ratings`, `localSearches[0].ratings`,
`localSearches[0].shallowRatings`); G10, G11 (Greater-Than), G12 (Greater-Than) and G13 differ only in the two version
fields. The 14 goldens match unchanged.

## Diff stat (`git --no-pager diff --stat HEAD`, before this report was added)

```text
 DEVELOPERGUIDE.md                                  |  18 +-
 DEVELOPERGUIDE.vn.md                               |  14 +-
 USERGUIDE.md                                       |   6 +-
 USERGUIDE.vn.md                                    |   5 +
 .../evidence/allowance.json                        | 865 +++++++++++++++++++++
 generator/design.md                                |  18 +-
 generator/js/engine/digger.js                      |  10 +-
 generator/js/engine/pipeline.js                    |   4 +-
 generator/tests/fixtures/regression.js             |  64 +-
 generator/tests/fixtures/replay-wire.js            |  10 +-
 generator/tests/suites/cache.test.js               |  19 +-
 generator/tests/suites/digger-target.test.js       |   6 +-
 generator/tests/suites/digger.test.js              |   3 +-
 generator/tests/suites/export.test.js              |   2 +-
 generator/tests/suites/history.test.js             |  41 +-
 generator/tests/suites/pipeline.test.js            |  55 +-
 generator/tests/suites/player.test.js              |  10 +-
 17 files changed, 1027 insertions(+), 123 deletions(-)
```
