# T01 report

Start 2026-11-27T11:40:14+07:00, end 2026-11-27T11:45:57+07:00 (Dev-Sonnet). HEAD at entry `b4f49fb8`; the task's
base `372112c8` is its parent chain (resolved). No locked command was run; no question was asked.

## Gates (Q:\git\sudoku)

| Gate | Result | Seconds |
|---|---|---|
| `derive-seeds.cjs` | 270 seeds written (largest collision step j = 0), exit 0 | 0.11 |
| `build-corpus.cjs` | 55 requests; shard sizes 1:9 2:9 3:9 4:9 5:9 6:10, exit 0 | 0.10 |
| `validate-manifests.cjs` | `manifests ok` | 0.12 |
| `validate-manifests.cjs --selftest` | six `rejected:` lines, `selftest ok` | 0.18 |
| `FMT` | `format ok: 79 files` | 0.51 |
| `SCOPE` (Allowlist of the task) | `scope ok: 21 paths` | 0.42 |
| `GUARD-HEAD` (Frozen paths) | both outputs empty | 0.27 |

## Interpretations of step 6 (for the pack author)

- A family has one `outputPattern` string: for a family with several invocations the per-invocation patterns are
  joined by `; ` in invocation order (F3v, F6, F7, FV).
- `out` is one string per invocation; the `--prepare` invocation of F6 writes three files, joined by `; `.
- FV `out` files: `evidence/<task>/verify-<script name>.txt` (`verify-selftest.txt` in T02a, T02b, T02c and T03a,
  `verify-compare.txt`, `verify-check-pinned.txt`, `verify-stats.txt`, `verify-boundary.txt`).
- Locked invocations carry `allowExit1: false` when `exitCodes` is `[0]`; unlocked ones carry no `label` and no
  `allowExit1`.
- The validator also compares `foundation.json` with its own copy of step 6 (everything but the `what` text and
  `approval`) and rebuilds `corpus.json` byte for byte.
