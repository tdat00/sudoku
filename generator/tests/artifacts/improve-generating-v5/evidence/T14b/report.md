# T14b report: admission profile, instrumentation and runs

Developer: Dev-Sonnet. Start 2026-11-28 08:47:13 +07:00, end 09:04 (reply time). `git rev-parse HEAD` at entry:
`0a4f2440` (branch improve-generating; the task's own "372112c8" base is the pack's, the tree arm is the working
copy). Nothing staged, committed, stashed or pushed.

## Files changed

Created: `H/tools/build-profile-list.cjs`, `H/manifests/profile.json`, `H/lib/profile-patches.cjs`,
`H/lib/profile-hooks.cjs`, `H/lib/profile-child.cjs`, `H/profile.cjs`, `H/evidence/T14b/` (`profile-1.jsonl` to
`profile-5.jsonl`, `runs.txt`, `selftest.txt`, `report.md`). Changed: `H/selftest.cjs` (part `g`),
`docs/improve-generating/harness.md` (layout rows, section "Profile"). No production file, test, fixture,
manifest or guide changed.

## Gates

| Gate | Command | Result | Seconds |
|---|---|---|---|
| `PROFILE-LIST-T14b` | `node H/tools/build-profile-list.cjs` | `profile.json written, 24 requests`, exit 0 | 0.08 |
| `SELFTEST-T14b` | `node H/selftest.cjs --part=g` (`*> selftest.txt`) | `selftest g ok` (7 cases), exit 0 | 0.31 |
| `PROFILE-T14b` block 1 (requests 1-3) | `Invoke-Dv3Node -Task IG5-T14b-profile-1` | `exit=0` | 74.365 |
| block 2 (4-7) | `IG5-T14b-profile-2` | `exit=0` | 78.157 |
| block 3 (8-15) | `IG5-T14b-profile-3` | `exit=0` | 108.185 |
| block 4 (16-23) | `IG5-T14b-profile-4` | `exit=0` | 127.907 |
| block 5 (24) | `IG5-T14b-profile-5` | `exit=0` | 17.42 |
| `FMT` | `node H/tools/check-format.cjs` | `format ok: 892 files` | < 1 |
| `SCOPE` (the Allowlist) | `node H/tools/check-scope.cjs --allow=...` | `scope ok: 15 paths` | < 1 |
| `GUARD-HEAD` (Frozen) | `git diff --stat HEAD -- ...; git status --porcelain -- ...` | both empty | < 1 |

`PROFILE-T14b` locked seconds in all: 406.034 of the 1,570 admitted (remaining 1,163.966); the largest block
127.907 s against the 540 s ceiling. `allowance.json` was only read, never edited (used 0 before the first block).
Before block 1 the remainder 1,570 covered the 540 s bound; each later block was checked against the remainder
(1,495.6, 1,417.5, 1,309.3, 1,181.4, all above 540). Every lock line is in `runs.txt` (captured with
`6>&1 | Tee-Object -Append`); no setup failure, no 540 s kill, no retry. Development checks (not evidence):
`node --check` of the six new or changed scripts; one console run of `selftest.cjs --part=g` (exit 0, 0.3 s) before
the evidence run, which ran on the same code.

## The 24 requests (`outcome` and `wallMs`)

All 24 ended `ok`; none at its 120 s budget. `wallMs` includes the timer overhead (no uninstrumented run of the same
requests was made).

| # | Request | Rank | outcome | wallMs |
|---|---|---|---|---|
| 1 | mega16/nightmare:2403627244 | p50 | ok | 12,700 |
| 2 | mega16/nightmare:2386849625 | p95 | ok | 49,165 |
| 3 | sohei/nightmare:4043893031 | p50 | ok | 12,189 |
| 4 | sohei/nightmare:3775304032 | p95 | ok | 51,100 |
| 5 | jigsaw9/nightmare:3236444067 | p50 | ok | 3,100 |
| 6 | jigsaw9/nightmare:3420997876 | p95 | ok | 10,800 |
| 7 | greaterThan/nightmare:743661144 | p50 | ok | 12,800 |
| 8 | greaterThan/nightmare:2873727455 | p95 | ok | 42,100 |
| 9 | killer/hell2:1972363145 | p50 | ok | 3,000 |
| 10 | killer/hell2:2039473621 | p95 | ok | 18,900 |
| 11 | samurai/hell2:239264227 | p50 | ok | 11,500 |
| 12 | samurai/hell2:231936877 | p95 | ok | 26,200 |
| 13 | greaterThan/normal:700957139 | p50 | ok | 800 |
| 14 | greaterThan/normal:2999932227 | p95 | ok | 3,400 |
| 15 | greaterThan/expert:272855240 | p50 | ok | 1,800 |
| 16 | greaterThan/expert:222669478 | p95 | ok | 6,500 |
| 17 | diagonalX/expert:95566646 | p50 | ok | 1,900 |
| 18 | diagonalX/expert:179454741 | p95 | ok | 11,900 |
| 19 | killer/master:1241628333 | p50 | ok | 16,000 |
| 20 | killer/master:398248222 | p95 | ok | 41,000 |
| 21 | killer/nightmare:2596528236 | p50 | ok | 5,900 |
| 22 | killer/nightmare:667646504 | p95 | ok | 30,900 |
| 23 | classic9/hell1:3777041142 | p50 | ok | 13,500 |
| 24 | classic9/hell1:3844151618 | p95 | ok | 16,600 |

(wallMs rounded to 100 ms except 1 to 3; exact values are in the `.jsonl` lines.) Requests 4, 18, 23 and 24 ended
with `exact: false` (the request's own result, not an error). `optional['N4.reuse']` is `false` in every line (N4
not built, N-13); no line has an `N4.reuse` timer. `N4b.afterIncomplete` appears in no line, `N4b.reusable` in 21 of
the 24 (absent in requests 13, 15 and 16). `N8.keeperInBand` appears in 13 lines.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty).
- [x] Tests added (self-test part `g`, 7 cases) and green; no app change, so no quick set is owed (T14b has no
  `QUICK-*` family).
- [x] Documents updated: `harness.md` is English only (no Vietnamese twin); no guide change, as the task says.
- [x] File format checks pass (`FMT` 892 files).
- [x] Evidence files written (`profile-1..5.jsonl`, `runs.txt`, `selftest.txt`, `report.md`).
- [x] Every AC row has its evidence (below).

## Acceptance criteria

- **T14b-B01** (each conditional item gets the time of its own mechanism on the 24 deciding requests): 24 JSON lines
  in `profile-1..5.jsonl`, each with `timers` (`N5.construction`, `N5a.capped`, `N5.adjacency`, `N5.search`,
  `N7.pool`, `N8.rate`, `N8.keeperInBand`, `N1b.cover`, `N1b.coverEmpty`, `N4b.enumerate`, `N4b.reusable` /
  `N4b.afterIncomplete`), `counters` (`K2.dfsCopy`, `K2.clone`), `finders`, `attemptStarts`, `doneT` and
  `k2UnitMs`. A timer that never ran is absent (for example `N7.pool` in requests 7, 8, 13, 14, 15 and 16, the
  Greater-Than requests, where no pool evaluation ran; `N5.construction` in request 15). No timer has `calls` 0.
- **T14b-T01** (anchors apply once, nesting counted once): `selftest.txt`: `patches apply` (9 required entries each
  found exactly once in the tree, the engine loads with them, the `patchSha` is the digest of `PATCHES`; two
  built-in `tech-chain.js` texts: with the `reusableGraph` anchor the entry is included, without it, or with it
  twice, it is left out and `optional['N4.reuse']` is `false`) and `nesting`.
- **T14b-T02** (every locked command inside `PROFILE-T14b`): `runs.txt`: five lines `IG5-T14b-profile-<n> exit=0`,
  exact argv of the manifest, 406.034 s of 1,570.
- **T14b-T03** (each real construction counted once on both build paths; N4b and N8 by their stated predicates; an
  absent timer is never 0): `selftest.txt`: `N4-built path` (a throwing construction feeds `N5.construction` and
  `N5a.capped`, a returning one only `N5.construction`, a replayed hit adds no construction, a miss counts its one),
  `capped ALS predecessor` (incomplete predecessor: `N4b.afterIncomplete`, `N4b.reusable` absent; complete:
  `N4b.reusable`; other candidates, values, ctx, limits, no predecessor, a finder other than `sueDeCoq`: neither) and
  `pre-existing shallow keeper` (only distance 0.5 with `caps.local` set feeds `N8.keeperInBand`). The profile lines
  hold no timer with `calls` 0.

## Questions

None.

## Interpretations and deviations

1. `key` of a profile request is `<variant>/<level>:<seed>` (the corpus form), because the cell key alone is not
   unique (p50 and p95 share it); `--keys` of the child takes these. The self-test checks that every request is a
   request of its cell in `qualification-v3.json` with the same `ms` and `budget`.
2. `timers` entries are `{ ms, calls }`; `counters` are the flat names `<name>.count` and `<name>.cells`;
   `finders` is `{ id: { calls, ms } }`. The task fixes the names, not the container shapes.
3. `N5.search` is exclusive of `N5.adjacency` (subtracted in the hook, at the time of the call), as the task says;
   `N1b.cover` is a nested part of `N7.pool` and `N8.rate` where those run, so the timers overlap by design (each is
   the time of its own mechanism, not a partition).
4. `K2.clone` counts, per `cloneState` call, `state.candidates.length` cells (as `K2.dfsCopy` counts `cand.length`);
   `k2UnitMs` is the time of 100,000 copies (the task's wording), not per copy.
5. `profile.cjs` creates its output with the first line (so a setup failure leaves no file, 4.4) and exits 2 on a
   command-level failure, as the harness convention in 4.4 says.
6. The self-test modules of part `g` are required inside `mainG`, so a later change of an anchor breaks only part `g`.
7. A PowerShell string replace (not the `edit` tool) was used once on `selftest.cjs` to rename a test helper's
   parameter list; the result was normalized with `NORM`.
8. No long line over 110 characters exists in a file that `FMT` limits; no existing line was re-wrapped.

## Named items for later (T14c and after)

- N-13 is honoured: no N4 timer; `N4b.afterIncomplete` never fed in these 24 requests.
- `N8.keeperInBand` is the item's stated predicate at the rating call's entry; its share is large on requests 4, 18,
  20, 23 and 24 (for example request 20: 23.7 s of 30.6 s in `N8.rate`).
- The sub-timer shares are of an instrumented run; the wrapper overhead is highest for `N1b.cover` and `N8.rate`
  (many short calls).

## Honest gaps

- No uninstrumented control run: the cost of the hooks (two `performance.now()` calls per wrapped call, array
  copies for the ALS predecessor) is not measured, so the shares are upper bounds for the short, frequent mechanisms
  (`N1b.cover`, `K2` counts are counters only).
- One execution per request (no repeated runs): the shares carry the machine's noise of a single run each.
- `K2.dfsCopy` counts copies and cells only; it does not time them (`k2UnitMs` gives the unit for T14c's estimate).
- The `finders` context sums include nested timing of the wrapped finders and are not a partition of `wallMs`.
- Attribution "by stage" is the `timings` of each result and the `attemptStarts`/`doneT` events; no per-stage
  breakdown of the timers was made.
