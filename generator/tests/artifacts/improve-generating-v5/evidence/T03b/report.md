# T03b final report

Dev-Sonnet. Start 2026-11-27T13:34:27+07:00, end 2026-11-27T13:48:20+07:00 (about 14 min; machine time none, no
locked command was run). `git rev-parse HEAD` at entry: `e038030d45a9457e99de823f722feb015dd50666`; reference commit
`372112c8`. `campaign.json` is a draft: `approval` and `totalBoundSeconds` are `null`.

## Files

- Created: `H/tools/build-campaign.cjs`, `H/manifests/campaign.json`, `H/evidence/T03b/` (`families.md`, `build.txt`,
  `campaign-selftest.txt`, `validate.txt`, `validate-selftest.txt`, `fmt.txt`, `scope.txt`, `guard.txt`, `runs.txt`,
  `report.md`).
- Changed: `H/tools/validate-manifests.cjs` (the campaign checks; the bound rule of `checkManifest` now also checks a
  bound that is set while `approval` is `null`), `docs/improve-generating/harness.md` (layout, manifests, tools and
  the new section "Campaign").

## Gates

| Gate | Result |
|---|---|
| `build-campaign.cjs --selftest` | `campaign selftest ok` (cases `two working folders`, `quick-only task`), exit 0, 0.20 s |
| `build-campaign.cjs` | `campaign.json written: 306 families, 1474 invocations (887 locked)`, exit 0, 0.26 s |
| `validate-manifests.cjs` | `manifests ok`, exit 0, 0.28 s |
| `validate-manifests.cjs --selftest` | 15 `rejected:` lines (6 of T01 and the 9 of this task), `selftest ok`, exit 0, 1.32 s |
| `FMT` | `format ok: 158 files` (`fmt.txt`), 0.76 s |
| `SCOPE` | `scope ok: 14 paths` (`scope.txt`), 0.49 s |
| `GUARD-HEAD` of Frozen | both outputs empty (`guard.txt`), 0.21 s |

No quick set: no app file changes. No locked command was run; nothing of `campaign.json` was executed.

## The campaign draft for the pack author's pricing

306 families, 1,474 invocations, of which 887 are locked (the machine runs). `meas.` is the largest observed seconds
of that kind of command in the `runs.txt` of T02b, T02c and T03a; `n x meas.` is the count times that value, for
orientation only (the full per-family table, with `task`, kind, count, `meas.` and `n x meas.`, is in `families.md`).

| Group (family ids) | Families | Invocations | Unit measured | n x meas. s |
|---|---|---|---|---|
| `E0-<t>` (L, 17 tasks x 6) | 17 | 102 | `record.cjs --mode=e0`: 166.761 s (T02b `e0-1`) | 17,009 |
| `E0-<t>-cmp` (F) | 17 | 17 | `compare.cjs`: 0.37 s | 6 |
| `E1-T16`, `E1-T18a` (L) and `-cmp`, `E1-T16-soundness` (F) | 5 | 15 | none (e1 mode never run) | none |
| `H520-<t>` (L, 21 tasks x 26) and `-merge` (F, 21) | 42 | 567 | none | none |
| `WINDOW-<t>` (L, 19 tasks x 2) | 19 | 38 | none (window mode never run) | none |
| `PIN-T04`, `PIN-T08`, `BYTES-T10b` (L) | 3 | 3 | none | none |
| `BND-T04`, `BND-T05`, `BND-T08`, `BND-T13b` (L) | 4 | 4 | boundary comparison: 6.581 s | 26 |
| `KGATE-<K>` initial (L) | 5 | 70 | `plain.cjs` smoke: 20.246 s (2 slots) | 1,417 |
| `KGATE-<K>-ext` (L, conditional) | 5 | 47 | same | 952 |
| `KGATE-<K>-stats` (F, 2 each) | 5 | 10 | `stats.cjs`: 0.09 s | 1 |
| `SELFTEST-<t>` (F) and `BUILD-T22a` (F) | 9 | 10 | `selftest.cjs`: 0.281 s | 2 |
| `ADMIT-T13a` (L, 2 blocks), `-stat` (F), `ADOPTED-T13b` (F) | 3 | 4 | plain 20.246 s per block | 41 |
| `PROFILE-LIST-T14b` (F), `PROFILE-T14b` (L, 5), `REPORT-T14c` (F) | 3 | 7 | none | none |
| `CENSUS-T17a` (L, 13), `SAV11-T17b`, `SAV11-T18a` (L) | 3 | 15 | census 11.13 s | 145 |
| `REBASE-T18a` (F, 2), `ARTIFACT-CHECK-T18a` (L, 19) | 2 | 21 | none | none |
| `REFRESH-T18b` (L, 19, conditional), `REFRESH-T18b-merge` (F, 4, conditional) | 2 | 23 | none | none |
| `DIAG-T21` (L, 5), `DIAG-T21-summary` (F) | 2 | 6 | none | none |
| `IDENTITY-T23` (F) | 1 | 1 | none | none |
| `QUICK-G-<t>` (Q, 25 tasks x 8 shards) | 25 | 200 | bounds 350 s per shard, 910 s per family (fixed by step 2) | |
| `QUICK-P-<t>` (Q) | 25 | 25 | bounds 190 s | |
| `VERIFY-<t>-<F>`, `VERIFY-G-<t>`, `VERIFY-P-<t>` | 109 | 289 | copies; `G` 910 s, `P` 190 s per task | |

The quick sets are not timed locked runs: `QUICK-G` (910 s) and `QUICK-P` (190 s) per task and per verification are
fixed by step 2; `n x meas.` for them overstates (the eight shards differ), so it is left out of the table.

Pricing inputs the pack author asked for:

- **N-5 (`BND`).** The preparation (24.666 s, 18.989 s measured, F6 used 31.981 s in all) is not part of any `BND`
  family: each `BND-<t>` is one comparison of at most 4,043 cases, about 6.5 s (6.581 s and 6.411 s measured).
- **Kernel gates (ruling on T03b: blocks of at most 10 slots, projection at most 450 s, 4 executions per slot at the
  MS18c p95 `ms`, plus 10 s per slot).** Initial blocks and projections: N1 26 blocks, 7,354.2 s; N2 4 blocks,
  1,201.0 s; N6 8 blocks, 2,257.0 s; N3 20 blocks, 5,749.8 s; N4 12 blocks, 3,289.8 s. The extension blocks (target
  cells, slots 11 to 20): N1 23 blocks, 6,730.5 s; N2 2 blocks, 822.6 s; N6 4 blocks, 1,178.9 s; N3 15 blocks,
  4,473.0 s; N4 3 blocks, 947.5 s. The only measured plain run (smoke, 2 slots, 20.246 s) is far below its
  projection; the projection is the rule of the task, not a measurement.
- **`ADMIT-T13a`.** Two blocks, `killer/hell2:1-4` (379.0 s) and `killer/hell2:5-5` (94.8 s).
- **`PROFILE-T14b`.** The 24 requests sum to 509,619.5 ms; the greedy blocks of at most 150,000 ms are five: requests
  1-3 (93,053 ms), 4-7 (114,640 ms), 8-15 (146,638 ms), 16-23 (139,334 ms) and 24 (15,956 ms).
- **`CENSUS-T17a`.** 13 invocations; the largest measured census was 11.13 s (jigsaw9, T02c).
- **`E0-<t>`.** 166.761 s is the largest of the T02b `record.cjs --mode=e0` runs (`--source=372112c8`, shard 1); the
  tree runs (`native`, other instrumentation) were at most 111.593 s.

## Checklist

- [x] Every step done; nothing outside the scope changed (`scope.txt`: `scope ok: 14 paths`; `guard.txt`: empty).
- [x] Tests added and green (the two self-tests: `campaign selftest ok` and `selftest ok`; the full gate green).
- [x] Documents updated (`docs/improve-generating/harness.md`, section "Campaign"; English only, a feature document;
  no guide changes).
- [x] File format checks pass (`format ok: 158 files`).
- [x] Evidence files written (`H/evidence/T03b/`).
- [x] Every AC row has its evidence (below).

## Acceptance criteria

| ID | Evidence |
|---|---|
| T03b-B01 | `report.md` (this file) and `families.md`; `H/manifests/campaign.json` (draft, `approval: null`, 306 families) |
| T03b-T01 | `validate.txt` (`manifests ok`: every family of step 2 present by `id`, literal commands, counts, exit codes and conditions) and `validate-selftest.txt` (`selftest ok`) |
| T03b-T02 | `campaign-selftest.txt` (`campaign selftest ok`: T04's `VERIFY-T04-E0-T04-cmp` with `Q:\git\sudoku`, `VERIFY-T04-H520-T04-merge` with `Q:\git\sudoku\generator` and `VERIFY-T04-KGATE-N1-stats`, each with its source's `argv`; T20a only `VERIFY-G-T20a` and `VERIFY-P-T20a`) and `validate.txt` |

## Questions and rulings

None asked. N-1 (output patterns joined by `; `) was applied: a family whose invocations all have the same pattern
carries it once (as the foundation manifest does), otherwise the patterns are joined in invocation order.

## Ruling of the pack author (2026-11-27, after this report)

Readings 1, 2, 3, 5 to 10, both deviations and the named items accepted. Reading 4 (blocks) changed: kernel and `ADMIT`
blocks are sized at the MS18c p95 `ms` plus 10 s per slot, the profile blocks at 150,000 ms; the builder, the
validator input, `harness.md`, `families.md` and this report were regenerated (306 families, 1,474 invocations, 887
locked; gates rerun: selftest ok, `manifests ok`, `selftest ok`).

## Readings of the task where it left room (for the pack author to confirm in pricing)

1. **`KGATE-<K>-stats`** ("1 or 2") has two invocations (`stats.txt`, `stats-ext.txt`), exit codes `[0, 1, 2]`; its
   `conditional` says the second runs only after `KGATE-<K>-ext`, which runs only on `EXTEND`. Its pattern is `PASS`.
2. **Family split.** A family has one `locked` flag, so `REFRESH-T18b` is `REFRESH-T18b` (L, the 19 recorders) and
   `REFRESH-T18b-merge` (F, the two `--merge ... --write`, the `--update-hashes` and the hash check). The task lists
   the "file-only part of `REFRESH-T18b`" among the writers: all four invocations are left out of verification, so
   the final hash check has no `VERIFY` family. The same reading gives `E1-T16-soundness`, `E1-T16-cmp` and
   `E1-T18a-cmp` their own families.
3. **`out` of a verification invocation** is its source's `out` with the file name prefixed `verify-` (as the
   foundation manifest's `FV`), so that the orchestrator never overwrites the developer's evidence; `argv`, `cwd`,
   `conditional`, `exitCodes`, `outputPattern` and the per-invocation bound are literal copies (the quick copies
   also copy both bounds). The validator compares everything else of the copy except `out`.
4. **`out`** is a repository path for every family (also for those whose `cwd` is `generator/`); the eight shards of
   `QUICK-G-<t>` share one `out` (`qs-g.txt`), as T14a names it.
5. **Output patterns with no exact text in the task** use the gate's expected text: `profile.json written, 24
   requests`, `report.md and report.json written`, `summary.md written`, `qualification.json written; manifests ok`,
   `ADMITTED or NOT BUILT`, `exit=0 or exit=1` for the artifact checks, `one JSON line`; a family whose normal
   outcome is the zero exit carries the success text (`E0 EQUAL`, `E1 EQUAL`, `PASS`, `regression hashes: all 520
   puzzles unchanged`), the alternative outcome is in `what`. `REFRESH-T18b-merge` carries `exit 0; exit 0; wrote;
   regression hashes: all 520 puzzles unchanged` (the first three are not verified text).
6. **`measuredUnitSeconds` kinds:** `record.cjs --mode=e0` (also `E0-T19a` and `E0-T19b`), `plain.cjs` (the `KGATE`
   and `ADMIT` blocks), `census.cjs`, a boundary comparison, `selftest.cjs`, `compare.cjs` (the two `-cmp` families),
   `stats.cjs`; a family of mixed or never-measured commands has `null`. A verification family copies its source's.
7. **`base`** is the full 40-hex `git rev-parse HEAD` at the time of the build; the validator checks its form, not
   its equality with a later `HEAD`. The builder refuses to overwrite a priced or approved `campaign.json` (exit 2)
   unless `--force`.
8. **`SHA-256` of `generator-quick.json`** is that of the blob at `HEAD` with LF line ends
   (`5260f4e65fc76284f332ea1b9884266948388b7f5e0a49655e038396a18c587b`); the file is unchanged since `372112c8`.
9. **`DIAG-T21`** names `--analysis-ms=140000 --floor-ms=10000` explicitly (T21 step 3), equal to the defaults.
10. **Family order** is by task, in the order of each task's gates, with a task's verification families after its own.

## Deviations

- One line of `validate-manifests.cjs` (a task-id regex `[ab]?` to `[a-c]?`) was changed through a PowerShell
  `-replace` and `Set-Content` instead of the `edit` tool (the content is what the edit would have written; no BOM,
  CRLF normalized afterwards with `NORM`). No other file was written that way.
- `validate-manifests.cjs` was changed beyond the campaign checks in one place the task implies: the bound rule of
  `checkManifest` also validates a bound that is set while `approval` is `null` (positive integer, at most the
  ceiling, aggregate at most the count times the per-invocation bound, `totalBoundSeconds` equal to the sum of fully
  priced aggregates). Foundation behaviour is unchanged.

## Named items for later

- The pack author prices the bounds (the `null` ones), sets `totalBoundSeconds`, and freezes the file; after that
  `build-campaign.cjs` will refuse to overwrite it. The owner approves it before T04.
- `plain.cjs` does not yet have `--pilot` and `--patch-b` (T13a adds them); `ADMIT-T13a`, `PROFILE-T14b` and the other
  scripts of later tasks are named in `CREATED` of `build-campaign.cjs`, so the validator accepts them before they
  exist; the output texts of their later tools (point 5) must match, or the pack author adjusts the patterns.
- `VERIFY` copies that overwrite a descriptor (`--difference=...` of the `-cmp` copies, `--out` of `compare.cjs` in
  `REBASE`) rewrite the developer's descriptor at the same path; they are literal copies as the task orders.

## Honest gaps

- No command of the manifest was executed (by design), so the output patterns, the exit codes of later tools and the
  block projections are not confirmed by any run; the projections follow the task's rule, not a measurement.
- The `PROFILE-T14b` blocks (five, at most 150,000 ms each) follow the ruling on T03b and T14b step 4; the kernel
  and `ADMIT` blocks follow the p95 rule of the ruling; none is confirmed by a run.
- `E1`, `WINDOW`, `H520`, `PIN`, `BYTES`, `PROFILE`, `SAV11`, `DIAG`, `ARTIFACT-CHECK`, `REFRESH` have no
  `measuredUnitSeconds` (never run in T02b to T03a).
