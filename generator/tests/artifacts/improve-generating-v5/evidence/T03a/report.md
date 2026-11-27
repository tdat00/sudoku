# T03a final report

Dev-Sonnet. Start 2026-11-27T13:04:05+07:00, end 2026-11-27T13:27:40+07:00 (about 24 min; machine time 32.0 s of row F6).
`git rev-parse HEAD` at entry: `98e9dd46`; reference commit `372112c8` (resolved
`372112c806d220918a3a9ab5853fca5a795e4536`).

## Files

- Created: `H/boundary.cjs`, `H/lib/boundary-child.cjs`, `H/lib/positions.cjs`, `H/manifests/boundary-positions.json`,
  `H/manifests/boundary-cases.json`, `H/known-bad/sa-opus-patches-607edac9.cjs`, `H/known-bad/n4-count-only.cjs`,
  `H/evidence/T03a/` (`projection.json`, `boundary-self.json`, `boundary-known-bad.json`, `validate.txt`,
  `selftest.txt`, `runs.txt`, `fmt.txt`, `scope.txt`, `guard.txt`, `report.md`).
- Changed: `H/selftest.cjs` (part `d` and its dispatch; parts `a`, `b` and `c` untouched),
  `docs/improve-generating/harness.md` (layout rows, section "Boundary").

## Gates

| Gate | Result |
|---|---|
| F6 `IG5-T03a-prepare` | exit 0, 18.989 s of 540: 20 positions, 4,043 cases, 6 required reached, 12 optional dropped, projected 24.666 s |
| projection against F6 | 24.666 s against 1,620 s remaining: fits (stop not triggered) |
| F7 `boundary.cjs --validate` | `cases ok 4043`, exit 0, 0.118 s |
| F7 `selftest.cjs --part=d` | `selftest d ok`, exit 0, 0.281 s (8 cases) |
| F6 `IG5-T03a-bnd-self` | `BOUNDARY EQUAL 4043 cases`, exit 0, 6.581 s |
| F6 `IG5-T03a-bnd-bad` | `BOUNDARY DIFFER 285 of 2860 cases`, exit 1, 6.411 s; `chain.c4-blank.primed.sticky.k3` listed first |
| `FMT` | `format ok: 146 files` (`fmt.txt`) |
| `SCOPE` | `scope ok: 19 paths` (`scope.txt`) |
| frozen guard (`GUARD-HEAD`) | both outputs empty (`guard.txt`) |

F6 total 31.981 s of 1,620 s admitted. No run was repeated; no command reached its ceiling.

## The frozen list

- 20 positions: 14 captured (`classic9/nightmare:1`: 2 fish, 1 ALS, 2 chain; `diagonalX/nightmare:2`: 2 fish, 2 ALS,
  2 chain; `jigsaw9/master:21`: 2 fish, 1 leftovers) and the 6 fixed ones. K (checks of the free run) is 1 to 328.
- 4,043 cases: 20 `free`, 1,865 `sticky`, 1,865 `transient`, 53 `cancel`, 53 `error`, 166 `work`, 18 `groups`,
  3 `records`. Required: `als.m16-all3.work.{49999,50000,50001}` and `als.m16-two.records.{4095,4096,4097}`, all
  reached by their explicit-limit reference runs.
- `positionsSha256` `464d21252002f042a7c06788735dd1fe7d13b6acf71b2cac1ae2d62e42eb343d`, `casesSha256`
  `8598715749aaa71a3c69cb0dd31d9e265764366cc3f3636b2f087b6fd88d0c78`.
- Known-bad: the 285 differing cases are all of `chain.c4-blank.primed` (1 free, 139 sticky, 139 transient, 3 cancel,
  3 error; its 11 work and 3 groups cases are equal); in `sticky.k3` the reference stops the long call's construction
  at work 256 with graph `incomplete`, the count-only replay publishes work 0 and graph `skipped`. The captured chain
  positions, which have no primer, are equal under the patch.

## Questions and rulings

None asked.

## Notes on the design (the reading of the task where it left room)

- `reference` of the injected cases: the preparation runs the free case and every `work`, `records` and `groups` case
  on the reference, as the task says, and records their outcome, cap and work. It does not run the 3,836 `sticky`,
  `transient`, `cancel` and `error` cases (they are the comparison's reference arm; the projection prices them), so
  their `reference` is `{ outcome: null, capHit: null, work: null }`.
- Record compaction: a case record holds the Finding as `{ sha, head }`, the transcript as `{ count, sha, chunks (32
  checks each), head, tail }`, the observers in full; Findings are written with the harness's `canonicalJson` (sorted
  keys). The comparison reports the first differing check when it is in the first or last eight, otherwise the chunk.
- Arms: each arm runs as up to 6 child processes (`--shards`, default 6, balanced by position), the two arms side by
  side; the cases are independent (a fresh model, state and context per case), so the split changes no record.
  Extra child modes `--capture`, `--free`, `--stdin`, `--only` and `--families` serve the preparation and the
  families.
- `request.call` is the 1-based number of the find call in the canonical solve.
- A command-level failure (a child that fails, a list that does not match, an `--out` that exists) exits 2, so that
  `-AllowExit1` cannot hide it; the two preparation stops exit 1, as the task says.
- The samurai fixture has 369 cells (the task text says 405); the recipe is the task's.
- `modelOf` calls `SG.model.create` only, as the task says; no captured Killer or Greater-Than position exists, so the
  missing `enablePropagation` and `ensureExtension` calls of `SG.pipeline.fromWire` affect nothing in this list.

## Acceptance criteria

| ID | Evidence |
|---|---|
| T03a-B01 | `BOUNDARY EQUAL 4043 cases` (`boundary-self.json`: `equal: true`, equal digests of the two arms' records, equal source digests); `cases ok 4043` |
| T03a-T01 | `boundary-cases.json`: the six required cases with `required: true` and `capHit` `work` or `records`, reached by their explicit-limit runs; phase positions, groups, records, the primed and fresh chain positions; `--validate` and self-test `d` reject the damaged copies |
| T03a-T02 | `boundary-known-bad.json`: `equal: false`, 285 differences, exit 1, `chain.c4-blank.primed.sticky.k3` among them |
| T03a-T03 | `runs.txt`: three lock lines of F6, 31.981 s of 1,620 s |
| T03a-T04 | `siteId` is read only by `buildCases` (placement by the reference's ordinal, `boundary.cjs` lines 197 and 209); a case record holds no site ID; `BOUNDARY EQUAL` |
| T03a-T05 | one schema (`value`) validated by `validatePositionsFile`, one conversion (`modelOf`, `stateOf`, `build`) used by the child; self-test `handoff`; `adapter differs from the finder` did not occur for the 14 captured positions |

## Honest gaps and named items for later

- Coverage: the solves of `killer/hard:3`, `greaterThan/hard:13` and `samurai/easy:5` gave no qualifying call (the
  child does not persist its per-family call counts, so "never called" and "called with no check" are not told
  apart). No Killer or Greater-Than board is in the list, and `jigsaw9` gives no ALS or chain position. The pack
  author may want to decide whether this coverage is enough for T04 to T08.
- The free runs take milliseconds, so the projection (24.7 s) and the comparisons (about 6.5 s each) are small
  against row F6 (1,620 s); T03b can price `BND` accordingly.
- The injected cases' `reference` fields are null (see the notes).
- The case runner and the adapters were tested on stubs and on the real engine only through the manifest runs (no
  development check runs a finder on a position).
