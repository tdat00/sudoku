# T14a: Phase-1 closure, final report

## Times

- Start 2026-11-28 08:08:27 +07:00, end 2026-11-28 08:34 (about 26 min, no waiting for rulings).
- Entry commit (`git rev-parse HEAD` before any edit): `3bab64667a0e2f52ab5b406368e78dcf2694ec49`; the tree was clean.
  The baseline `baseline/e0` was captured at `372112c8` (production-identical to `1cfc810c`).

## Files changed

- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`: "Running the tests" / "Chạy kiểm thử", one paragraph each ("The
  improve-generating harness." / "Bộ harness của improve-generating."), added after the paragraph on the regression
  hashes (before "Final GP of rating v3 (MS18d)." / "GP cuối của xếp hạng v3 (MS18d)."), with the exact text of
  step 2. +7 lines each; CRLF kept, no bare LF, no BOM.
- Created `generator/tests/artifacts/improve-generating-v5/evidence/T14a/`: `qs-g.txt`, `qs-g-times.txt` (seconds per
  shard), `qs-p.txt`, `e0/e0-1.json` to `e0-6.json`, `difference-e0.json`, `e0.txt`, `h520/` (26 ledgers), `h520.txt`,
  `runs.txt`, `report.md`.
- No production file, test, fixture, manifest or baseline changed.

## Gate results

| Gate | Command | Result | Time |
|---|---|---|---|
| `QS-G` (family `QUICK-G-T14a`, 8 shards of `generator-quick.json`, exact argv, in order; not locked) | `node tests/node-runner.js --suite=<shard>` in `generator/` | every shard `0 failed`, exit 0: shard 1 2,439 passed; 2 (steps) 59; 3 (replay) 159; 4 (mega) 108; 5 1,808; 6 (digger-target) 75; 7 (pipeline) 160; 8 (player) 70; total 4,878 passed, 0 failed, 0 skipped | 99.4 + 36.9 + 35.4 + 27.2 + 189.1 + 2.2 + 39.5 + 49.9 = 479.6 s (bound 910 s) |
| `QS-P` (`QUICK-P-T14a`; not locked) | `node tests/node-runner.js` in `player/` | `Tests: 3009 total, 3009 passed, 0 failed, 0 skipped`, exit 0 | 110.5 s (bound 190 s) |
| `E0 T14a` (`E0-T14a`, locked, six shards) | the manifest's six `record.cjs --mode=e0 --source=tree --shard=k/6` invocations | 6 x `exit=0`, 9, 9, 9, 9, 9 and 10 requests, 0 errors (55 requests) | 120.433 + 107.847 + 127.153 + 94.359 + 52.772 + 53.231 = 555.795 s (largest 127.153 s against the 260 s bound; aggregate bound 1,280 s) |
| `E0-T14a-cmp` (file-only) | `compare.cjs --mode=e0 --a=baseline/e0 --b=evidence/T14a/e0 --population=manifests/corpus.json --difference=...` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`) | 0.62 s |
| `H520 T14a` (`H520-T14a`, locked, from `generator/`) | 26 x `tests/perf.js --hash-key=<k> --hash-record=<ledger>` | 26 `exit=0` (largest: killer/hard 110.781 s, bound 200 s) | 272.803 s (aggregate bound 750 s) |
| `H520-T14a-merge` (file-only) | `tests/perf.js --hash-merge=<h520 dir> --check-hashes` | `merged 26 ledgers: all 520 keys exactly once, recorded from the current sources`; `regression hashes: all 520 puzzles unchanged`, exit 0 (`h520.txt`) | 0.6 s |
| `QT-G help` | `node tests/node-runner.js --suite=help` in `generator/`, after the guide edit (development check, not manifest evidence) | 30 total, 30 passed, 0 failed | 5.8 s |
| `QT-P help` | same in `player/` | 28 total, 28 passed, 0 failed | 6.3 s |
| `NORM` | on `qs-g.txt qs-g-times.txt qs-p.txt e0.txt h520.txt runs.txt` | `normalized 6 files` | < 1 s |
| `FMT` | `check-format.cjs` | `format ok: 874 files`, exit 0 | < 1 s |
| `SCOPE` | `--allow=DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T14a/` | `scope ok: 41 paths`, exit 0 | < 1 s |
| `GUARD-HEAD` (Frozen paths) | `git diff --stat HEAD -- <Frozen>` and `git status --porcelain -- <Frozen>` | both outputs empty | < 1 s |

Locked seconds used by T14a (sum of the lock lines in `runs.txt`): 828.598 s (E0 555.795 s, H520 272.803 s). No
setup failure, no retry, no `WINDOW-T14a` run (not conditional-eligible: no difference), no unlisted run; the
quick-set reserve was not used. `allowance.json` was read before the locked runs (campaign: `E0-T14a` 1,280 s,
`H520-T14a` 750 s admitted, nothing used) and not edited.

## Phase-1 commits (`git --no-pager log --oneline 372112c8..HEAD`)

```text
3bab6466 improve-generating-v5 T13b: skipped (N4 not built in T13a)
0feef947 improve-generating-v5 T13a: N4 admission measurement (not built)
55fc169d improve-generating v5: N4 not built (T13a admission 1.049 < 1.15); T13b skipped; check-list 4.4 capture rule, N-13
6d039e5a improve-generating-v5 T12: Player: provenance through import, storage and re-share
98b40bc1 improve-generating-v5: T12 step 3 key placement accepted; guide test counts deferred to T23, N-12 (T12 ruling)
1360c4c4 improve-generating-v5 T11: History-backed print and export; export provenance
b8098eee improve-generating-v5: named item N-11 (Player language from the Play link) (T11 ruling)
a6f8c0b6 improve-generating-v5: T11 step 2 provenance position, assertion and playOnline.intro texts; plan 4.10 (T11 ruling)
44ff68eb improve-generating-v5 T10c: History v2: restore without regeneration, notes and guides
beced389 improve-generating v5: clarifications: remove answered Q-IG5-8
327736d2 improve-generating v5: plan decision Q-IG5-9 (a); check-list 4.5 quick-set reserve rule and register
ae8f7ff2 improve-generating v5: owner answer Q-IG5-9 (a): quick-set reserve of five for fix rounds
27fd66d1 improve-generating v5: open question Q-IG5-9 (quick-set reserve for fix rounds)
6535a8cf improve-generating-v5: T10c step 4 in-place replacement rule, two tests, item 2 settled by TD-7 (T10c B-2 ruling)
a6a7b465 improve-generating-v5: N-9 extended (T10c note and title lines) (T10c ruling)
756a27f8 improve-generating-v5 T10b: History v2: stored snapshots, validation and restore
1dddf5fb improve-generating-v5: T10b byte measurement accepted (plan 4.5, T10b gate/stop/B02, N-10) (T10b ruling)
d0861628 improve-generating-v5 T10a: History v2: the version-2 store and its one-time migration
577e6750 improve-generating-v5: named item N-9 (MS17a mutation script, design.md §18 history rows) (T10a ruling)
e0f917f1 improve-generating-v5 T09b: cache schema 4 and the shared data codec
8080616f improve-generating-v5: T09b step 5/7 amendments; check-list 4.2 re-wrap rule for touched files (T09b ruling)
d8202ca9 improve-generating-v5 T09a: generatorVersion and result wire v2
3f110e1f improve-generating-v5: T18a step 5 covers the two T09a version assertions (T09a ruling)
a5f41b98 improve-generating-v5: T09a step 7 lists the two normalizeConfig assertions; classic4 tests at veryEasy (T09a ruling)
ba1aeed5 improve-generating-v5 T08: N3 kernel gate FAIL on mega16 Nightmare, not merged (Q-IG5-8 a)
27607317 improve-generating v5: plan decision Q-IG5-8 (a) N3 not merged; T08-B02, T13a wording, register and N-8 (pack author)
fab92987 improve-generating v5: owner answer Q-IG5-8 (a): N3 not merged
d65d28c1 improve-generating v5: open question Q-IG5-8 (N3 gate FAIL); T08 step 6 Ownership wording
d81f6588 improve-generating-v5 T07: N6b Greater-Than adoption and geometry-keyed scratch
f5f3eebd improve-generating-v5 T06: N6a geometry identity and sign-model derivation
19fda9c6 improve-generating-v5 T05: N2 Law of Leftovers geometry plan
e2f3cfb0 improve-generating-v5: check-list 4.4 setup failures, 4.5 superseded quick-set evidence (T05 ruling)
94470fd2 improve-generating-v5 T04: N1 finned-fish pruning
37b6474c improve-generating v5: plan decision Q-IG5-7 (b) N1 exception; T04-B02/T02 notes, register and N-6 (pack author)
806ef940 improve-generating v5: owner answer Q-IG5-7 (b): merge N1 as a one-time exception
2ba4bedb improve-generating-v5: T08 step 1 pin positions, named items N-6/N-7; open question Q-IG5-7 (N1 exception)
93899534 improve-generating-v5: owner approval of campaign.json (Q-IG5-6 a); allowance.json campaign section
a1f5a7b4 improve-generating-v5 T03b: campaign manifest draft, priced
766cfee4 improve-generating-v5: p95 block sizing (T03b step 2, T14b step 4), check-list 4.5 verification copies and overruns; campaign pricing evidence (T03b ruling)
e038030d improve-generating-v5 T03a: harness boundary mode
7e5c00c9 improve-generating-v5: check-list 4.4 exit 2, named items N-3..N-5, T03a Samurai wording (T03a ruling)
98e9dd46 improve-generating-v5 T02c: harness timing and census modes
db340122 improve-generating-v5: check-list 4.6 slot options per arm, census untimed, cold totals context only (T02c ruling)
6006bc51 improve-generating-v5 T02b: harness comparator, pinned check and the frozen baseline
d80991e3 improve-generating-v5: check-list 4.6 file digests are raw bytes (T02b ruling)
50213b22 improve-generating-v5 T02a: harness loader, probes, instrumentation and recorder
37e82363 improve-generating-v5: check-list 4.4 development checks, 4.6 LF-only digests (T02a ruling)
02c1e98b improve-generating-v5: owner approval of foundation.json (Q-IG5-5 a)
d900f797 improve-generating-v5 T01: harness manifests, seed derivation and tools
b4f49fb8 improve-generating-v5: task pack T01-T23
```

T13b was **skipped** (N4 not built, T13a; N-13), so no N4 code or families ran. Phase 1 merged N1 (by the one-time
exception, Q-IG5-7 (b)), N2, N6a and N6b; N3 is not merged (Q-IG5-8 (a)).

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty)
- [x] Tests added and green; the full gate green (no new test by the task; `QS-G`, `QS-P`, `E0`, `H520` green)
- [x] Documents updated (each language)
- [x] File format checks pass (`FMT` ok after `NORM` on the captured files)
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T14a-B01 (phase 1 changed no puzzle, rating, hint or Generation Steps line) | `E0 EQUAL 55 keys` (`e0.txt`), 520 of 520 regression hashes unchanged (`h520.txt`), both complete quick sets green (`qs-g.txt`, `qs-p.txt`) |
| T14a-T01 (complete corpus E0-equal to the frozen baseline) | `e0.txt`: `E0 EQUAL 55 keys` (the corpus count is 55), exit 0; `e0/e0-1.json` to `e0-6.json`; `difference-e0.json` |
| T14a-T02 (520 of 520 regression hashes unchanged) | `h520/` (26 ledgers, 26 `exit=0` in `runs.txt`), `h520.txt`: all 520 puzzles unchanged, exit 0 |
| T14a-T03 (both complete quick sets green) | `qs-g.txt` (4,878 passed, 0 failed over 8 shards), `qs-p.txt` (3,009 passed, 0 failed) |
| T14a-T04 (guides in both languages point to the harness; `help` green) | the diff of `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md` (link `docs/improve-generating/harness.md`, no harness command shown); `QT-G help` 30/30, `QT-P help` 28/28 |

## Questions

None.

## Deviations

- `QS-G` was run shard by shard with one loop (exact manifest argv, manifest order, output appended to one `qs-g.txt`
  with a `=== shard n : ...` header line before each shard); the per-shard seconds are in `qs-g-times.txt`. These
  marker lines are not output of the runner.
- `QS-G` and `QS-P` ran before the guides were edited (the `help` suite inside `QS-G` therefore read the old guides);
  the `help` suites were re-run after the edit (`QT-G help`, `QT-P help`), as development checks.
- The task header names the base commit `372112c8`; the entry commit is `3bab6466` (the orchestrator's instruction).

## Named items

None new. N-13 (N4 not built, T13b skipped) applies as recorded.

## Honest gaps

- `E0` records the 55 requests of the corpus on the tree arm only; timing was not a gate here and the locked runs were
  sequential, one slot each.
- The guide test counts are still stale (N-12, T23).
