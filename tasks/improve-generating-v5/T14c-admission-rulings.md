# T14c: the SAs' admission rulings

| Item | Value |
|---|---|
| Status | Final, 2026-11-28: revision 2 by SA-Opus (pack author), taking SA-Astra's review findings 1 to 6; Q-IG5-10 answered (b) |
| Source | `generator/tests/artifacts/improve-generating-v5/evidence/T14c/report.md` and `report.json` (tree at `25f84c35`), from the T14b profile (`evidence/T14b/profile-1..5.jsonl`: 24 requests, all `ok`, one identity) |
| Authority | Plan §4.3 "Admission profile (T14)", §2.2 "By admission only", §8.1 phase 4, §9 O-1 and O-3; TD-3; the stop point of T14c (an item ruled `pilot needed` or `admitted` becomes its own costed task outside this pack; a pool item also needs the owner's gates) |

A screening bound `1 / (1 - f + 0.02)` (with `s = Infinity`) only nominates a pilot; it is no measured gain. No item
is `admitted`, because none has a pilot's measured gain and overhead. The profile is of the version-1 source after
T13 (before B1 and S7-tail) and of one instrumented run per request; plan §4.3 requires any admission hypothesis to
be rechecked on the source it would ship on.

## 1. Rulings per item

| Item | Ruling | Numbers on the nine failing cells | Reason |
|---|---|---|---|
| N5 (occurrence reuse, BFS scratch, key representation) | **pilot needed**; not admitted | maximum combined bound 1.807 (as recorded, open point 2; reaches 1.15 on 7 cells); exclusive-search bound 1.100; adjacency at most 1.012; construction alone 1.600 (Killer Hell 2), 1.298 (Killer Master), 1.227 (Killer Nightmare) | only the construction share reaches the gate on its own; the sub-item that acts on it is the construction representation and key handling, whose removable subshare remains unmeasured (open point 3) |
| N5a (cap prediction) | **not built: cannot reach the gate** | at most 0.992 where measured; absent on four cells where construction ran | the absence is a measured zero (open point 1) |
| N7 (ordered guided-batch evaluator, a pool) | **pilot needed**; not admitted | reaches on 5 cells (mega16 Nightmare 4.837, jigsaw9 Nightmare 2.601, classic9 Hell 1 2.296, sohei Nightmare 1.987, Killer Nightmare 1.434); zero on Greater-Than Nightmare (no pool ran) | a pool item: also subject to O-1 and IG-S-D1's gates |
| S5a (attempt pool) | **pilot needed**; not admitted | reaches on 4 cells (Killer Master 31.301, jigsaw9 Nightmare 5.307, Greater-Than Nightmare 3.826, Killer Nightmare 2.347); unmeasured on 3 (inexact results) | a pool item: also subject to O-1 and IG-S-D1's gates |
| N8 (local-search abort) | **pilot needed**; versioned, not admitted | reaches on 5 cells (up to 3.545, diagonalX Expert) | it changes the search path, so it can ship only under a later generator version (plan §2.2; version 2 is B1 and S7-tail, Q-IG5-2 (a)); excluding it from this feature requires the owner's decision (Q-IG5-10) |
| K2 (trail and undo) | **not built: cannot reach the gate (estimate only)** | at most 0.983 | |
| N1b (base-subtree pruning) | **pilot needed**; not admitted | reaches on 8 cells (1.231 to 1.609); classic9 Hell 1 1.122 | its share comes from 3.2 million calls of about 1.1 microseconds and is an upper bound (timer overhead); a pilot needs an uninstrumented control |
| N4b (alsXz to sueDeCoq reuse) | **not built: cannot reach the gate** | at most 0.991 | |

## 2. Rulings on the open points of the report

1. **Absent timer where its anchor ran.** A sub-timer that records only when its condition holds (`N5a.capped` inside
   `N5.construction`, `N8.keeperInBand` inside `N8.rate`) and a pool timer whose pool never ran (`N7.pool` on
   Greater-Than Nightmare) are absent because the condition never held while the anchor ran: that is a measured share
   of 0, not missing data. "Unmeasured" stays for a missing or failed request and for S5a's inexact results. N5a
   becomes `not built: cannot reach the gate`; N7 and N8 keep their verdicts.
2. **N5 `searchOnly`.** The as-recorded reading is the mechanism: T14b's hook already leaves `N5.adjacency` out of
   `N5.search`, so the task's `N5.search - N5.adjacency` subtracts it twice. As recorded, the maximum combined bound
   is 1.807 and the exclusive-search bound 1.100; the verdict and the reaching cells are the same. A later screen uses
   the as-recorded reading.
3. **N5 by part.** Only construction reaches the gate on its own. The sub-item that acts on it is the construction
   representation and key handling, whose removable subshare remains unmeasured. Occurrence reuse saves adjacency
   work, not construction: the occurrence table is built in `constructGraph` and again in `searchAdjacency`
   (`core/js/engine/tech-chain.js:1213`, `:1340`), and adjacency stays at most 1.012. A pilot, if one is ever
   approved, targets construction on the Killer cells.
4. **Overlap.** The timers nest (`N1b.cover` inside `N7.pool` and `N8.rate`), so the bounds are not additive. Each
   pilot is measured alone on the then-current source, and the other items are screened again after any adoption.
5. **Instrumented wall.** This screen nominates; it does not settle which cells fail. That is the requalification's
   (uninstrumented, complete cohorts): jigsaw9 Nightmare (1.085 of its budget here) and diagonalX Expert (1.195) may
   pass there.

## 3. What follows

- No item is admitted and nothing is built in this pack from T14. No manifest command is added.
- Phase 2 starts: T15 depends on T14c and these rulings recorded; T15 to T21 are unchanged.
- T22 starts, as written, after the closure of the approved changes (T18a, T18b, T20a, T20b). If the owner answers
  Q-IG5-10 with (a) or (c), T22 also waits for the additions the owner approves under it.
- O-1 (pool enablement) is not triggered: no pool item is admitted. Enabling a pool stays subject to IG-S-D1's gates
  (F2, F5b, CPU, cold-wall, ready-wall and phone-class) and an owner decision.
- After the owner's answer, the pack author records the rulings in plan §2.2, §4.3 and O-3 and in the check-list's
  named items.

## 4. Owner question

### Q-IG5-10 — The five items the T14 screen nominates: pilots in this feature, or later?

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra, from T14c's admission report. **Date:** 2026-11-28.
- **Decision needed:** when, if at all, should the five nominated items (N5, N1b, N8, and the pools N7 and S5a) get
  pilots: before the requalification, in this feature, or in a later feature or version?
- **Context and current state:** T14's screen (24 instrumented requests on the version-1 source after T13) gives an
  upper bound per item; it cannot admit anything, because admission needs a pilot's measured gain. Plan §4.3 requires
  any admission hypothesis to be rechecked on the source it would ship on (version 2, after T18). Each pilot, and
  each item that passes one, is its own costed task with its own priced manifest; a pool also needs IG-S-D1's gates;
  N8 can ship only under a later generator version. N5a, K2 and N4b cannot reach the gate.
- **Evidence:** `generator/tests/artifacts/improve-generating-v5/evidence/T14c/report.md` (per item and cell) and
  `tasks/improve-generating-v5/T14c-admission-rulings.md`. Nine of the twelve profiled cells fail at their p95-rank
  request. The largest bounds: N5 combined 1.807, N1b 1.609, N8 3.545, N7 4.837, S5a 31.3.
- **Options:**
  - **(a) Re-screen after T18, then rule on pilots, all before T22:** a version-2 profile of the same 24 requests with
    an uninstrumented control, about 2,700 s of machine time and one small developer task; then one owner decision
    per nominated pilot (each about 150 to 950 s of machine time plus a developer task), and a costed task for each
    item that passes. These prices are provisional estimates, not authorization. Finite manifests covering both arms
    and all gates require separate owner approval before any run. T22 waits for all of it; a pool also needs its
    gates.
  - **(b) No pilots in this feature:** T22 requalifies the bundle as planned (N1, N2, N6, B1, S7-tail and the
    anytime result); the five nominations, with their numbers, stay as named items for a later feature or version.
    T22 supplies uninstrumented cell outcomes, not mechanism shares or pilot gains; future admission still needs
    those proofs. No particular cell rescue is established.
  - **(c) Pilots now, on the version-1 source:** exploratory version-1 pilots require separately approved tasks and
    manifests; adoption requires source-current confirmation (plan §4.3), so a passing pilot is confirmed again after
    T18. T22 waits for the additions approved under it. Not recommended: the confirmation after T18 repeats the
    work.
- **SAs' recommendation:** (b). The bounds are upper bounds (no gain measured, `s = Infinity`, instrumented runs) and
  no particular cell rescue is established; (a) or (c) would delay T22 by a re-screen or pilots and at least one
  implementation task without a measured gain. The nominations stay recorded for a later feature or version, which
  still needs a source-current screen and pilots.
- **What is blocked meanwhile:** nothing now (T15 to T21 proceed). T22's start needs the answer.

**Answer (owner, 2026-11-28 11:46 +07:00, Discord ai-ws-2):** "Q-ig5-10 b": option (b), no pilots in this feature.
T22 requalifies the planned bundle; the five nominations (N5, N1b, N8, N7, S5a) stay as named items for a later
feature or version (check-list N-14); plan §2.2, §4.3, §5.1 and O-3 record it.
