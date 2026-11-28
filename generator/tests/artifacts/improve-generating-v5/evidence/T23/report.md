# T23: report

Developer: Dev-Sonnet. Table applied: `tasks/improve-generating-v5/T23-publication-table.md` (answer (a) of Q-IG5-13).
Base: HEAD `5ec4e7f4`.

## Offers (T23-B01)

Six cells added, none removed; Killer `hard` and `expert` stay out (S-OD7) and every `hell1` cell stays unoffered.

| Variant | Level added | `difficultySupport` after |
|---|---|---|
| `greaterThan` | normal, expert | veryEasy, easy, normal, hard, expert, master, hell2 |
| `jigsaw9` | nightmare | veryEasy, easy, normal, hard, master, nightmare, hell2 |
| `mega16` | nightmare | veryEasy, easy, normal, hard, master, nightmare, hell2 |
| `samurai` | hell2 | veryEasy, normal, hard, expert, master, hell2 |
| `sohei` | nightmare | veryEasy, normal, hard, expert, master, nightmare, hell2 |

The registry now offers 85 of the 135 cells (`offered` 85 in `manual-corpus`).

## PERF_TARGETS (T23-T01)

Exactly five rows changed in `generator/tests/fixtures/perf-helper.js` (values copied from the table, none computed
here); the other 79 targets are untouched, and the comment gained the one sentence of the table.

| Cell | Before | After |
|---|---|---|
| greaterThan normal | none | 10000 |
| greaterThan expert | none | 10000 |
| jigsaw9 nightmare | none | 10000 |
| mega16 nightmare | none | 30000 |
| samurai hell2 | none | 30000 |
| sohei nightmare | none | 30000 |

## Gates

| Gate | Result |
|---|---|
| `QT-G mega,multigrid,controls,store,manual-corpus,help,variants-registry,perf-tooling,qualification-records,difficulty-floor,ui-contract` | 11 suites, 723 tests, 0 failed, 97 s |
| `QS-G` (eight shards) | 55 suites, 4,948 tests, 0 failed, 490 s in sum (`qs-g.txt`) |
| `QS-P` | 32 suites, 3,014 tests, 0 failed, 111 s (`qs-p.txt`) |
| `check-identity.cjs --print` | one JSON line, exit 0 (`identity.md`) |

The heavy suites (`--all`, `--manual`, `soak`, `perf`, `qualify`, `SG_DEEP`, the browser scripts) were not run.

## Fix round 1

The pack author's ruling (table amendment `f8aa31e1`, §5.2): in `generator/design.md` §15.1, paragraph "Retained
budgets and the GP targets (MS18d)", "**Eleven contrasts**" became "**Eleven contrasts in MS18d**" with the clause
"fourteen since improve-generating-v5, with the three at the end of this paragraph". Document edit only: `FMT`,
`SCOPE` and `GUARD-HEAD` re-run (all ok); the quick sets were not re-run.
