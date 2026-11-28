# Improve generating (Sudoku): joint report on plan version 5 (round 1)

- **Authors:** SA-Opus (claude-opus-5.5, drafter) and SA-Astra (gpt-6-astra, reviewer). **Date:** 2026-11-27.
  **Status:** Final (2026-11-27), basis of plan v5 Final. Round 1, revision 2: takes in SA-Astra's review of the first
  draft ([round-1-draft-review.md](sa-astra/round-1-draft-review.md), section 8). The v4-era report stays in git at
  `7761da17`.
- **Base:** branch `improve-generating` at `607edac9` (both round-1 analyses and cross-reviews). Production code is
  identical to `main` at `1cfc810c` (PR #2, rating-v3, post-MS18e, frozen difficulty-v3 catalogue).
- **Inputs:** [request-v5.md](request-v5.md); plan v4 (`plan.md` at `7761da17`, author claude-fable-5-2) with
  [plan-v3-joint-report.md](plan-v3-joint-report.md) and [speed-main-v3-v4.md](speed-main-v3-v4.md); the audit
  [plan-audit-neon.md](plan-audit-neon.md); the owner decisions in [clarifications.md](clarifications.md) (full text of
  IG-S-Q01 to Q27 at `477cd53`); SA-Opus [round-1-analysis.md](sa-opus/round-1-analysis.md) and
  [round-1-cross-review.md](sa-opus/round-1-cross-review.md); SA-Astra [round-1-analysis.md](sa-astra/round-1-analysis.md)
  and [round-1-cross-review.md](sa-astra/round-1-cross-review.md); the frozen records `docs/difficulty-rating/qualification.md`,
  `docs/difficulty-v3/limits-v3.md`, `performance-v3.md`, `release-v3.md`, `evidence/MS18e/e4a-summary.md` and
  `evidence/MS18c/merge/qualification-v3.json`.
- **Labels:** **V** verified (code at the base, a frozen record, or a measurement kept in an evidence folder);
  **A** assumption, projection or recommendation. A factor `2.0x` is reference time divided by new time. Single
  requests on one machine are observations, not cell percentiles or offers.

## 1. Summary

1. The audit is right on direction (V): after MS08 to MS18 the time of the upper levels sits in the new finders (finned
   fish, Law of Leftovers, ALS-XZ, the grouped forcing chains) and in the dig's bounded solves. Several named high-time
   requests, including the measured p50 examples on large boards, are exact on attempt one; S5a alone cannot accelerate
   that first attempt. These samples do not establish the attempt distribution of every slow cell or its p95 tail.
2. Several audit numbers are overstated or misattributed (V): nine cells, not "10+", are hidden for time with at least
   90 % observed exact hits; the Leftovers 16.5x had elimination-only parity; the Nishio duplicate is 0.5 %, not 14.5 %;
   Greater-Than model churn matters on Normal and Expert (43 to 51 % of the request), not on Nightmare; Luby restarts
   from the first restart change about one Jigsaw generation grid in five to save about 1.3 ms per ordinary grid.
3. Agreed plan v5 (A): a test-side differential harness first; phase 1 = equal-result kernels N1, N2, N3 and N6 (N4 in a
   corrected form, if admitted) plus the provenance work (`generatorVersion`, wire v2, history v2, print and export
   restore, Player provenance); phase 2 = generator version 2 (B1 and a tail-only S7) and the anytime result (S6 with
   B3), both decided by the owner (Q-IG5-2 (a), Q-IG5-3 (a)); phase 3 = the bounded Hell 1 diagnosis, one complete
   requalification and publication.
   Everything else enters only through an admission profile.
4. Measured (V, single requests): N1 to N3 and N6 keep every compared request identical and speed the measured upper
   levels 1.3 to 2.9x; with B1, mega16 Nightmare reaches 3.96x. Projected (A): 6 of the 9 time-hidden cells inside their
   budget, sohei Nightmare at the edge, Killer Hell 2 and Greater-Than Nightmare still over. These whole-stack scenarios
   inherit an unproved N4 performance assumption (they used the known-incomplete N4/n4a replay). They must be recomputed
   on the accepted bundle; "six old p95-rank requests inside budget" is not a six-cell qualification result.
5. The cross-reviews found real defects in both analyses (sections 6 and 7); the most important is that SA-Opus's N4
   replay breaks the guard-prefix contract. SA-Astra's review of the first draft raised ten findings, all taken in
   (section 8). No SA disagreement remains, so there is no supervisor question. The four owner questions are decided,
   option (a) each on 2026-11-27 (see the Decisions of plan 5.1): Q-IG5-1 (scope and order, amending IG-S-D2/D5, with
   validation priced by separate manifests), Q-IG5-2 (OD-S1, version 2), Q-IG5-3 (OD-S2, anytime result and its clock
   policy), Q-IG5-4 (requalification and publication).

## 2. Method

Both SAs worked independently first (round-1 analyses), then cross-reviewed each other with new measurements. Each
loaded the current engine in memory with scratch scripts, applied prototypes as in-memory source patches, compared
complete outputs and timed requests through the machine's lock helper (`Invoke-Dv3Node`). No production file, test,
fixture or hash was changed. SA-Opus's loader reproduces the 8 pinned regression pairs of its corpus exactly; SA-Astra's
two-arm census rebuilt both models of every seed independently.

## 3. Verdicts on the audit

### 3.1 Executive claims and the target table

| Audit claim | Verdict | Evidence |
|---|---|---|
| Plan v4's targets (the MS07e checkpoint) and its S5a-first order are stale | **Holds** (V) | both analyses, section 3; the MS18c record replaces the checkpoint |
| "10+ cells with 93 to 100 % hidden solely for time" | **Overstated** (V): nine cells with at least 90 % observed hits are hidden for time; four stopped early, so their rate at n = 40 is unknown; diagonalX Expert is 37/40 = 92.5 % | `qualification.md`; Opus analysis 3.2 |
| "The new finders slowed Nightmare and Hell 5 to 42x" | Ratios **hold** (R); attribution **partly verified**: the time sits in the new finders and in the dig's bounded solves today (V), but MS13c's grouped activation, tier changes and attempts also moved times (A) | both profiles |
| "S5a cannot rescue the hidden cells" | **Holds** for the measured p50 requests (attempt 1 on mega16, sohei, Greater-Than, Killer); **overstated** for tails: the p95-rank requests of Greater-Than Nightmare (4 attempts), Normal (6), Expert (7), diagonalX Expert (8) and sohei (2, a miss) use several attempts (V). These samples do not establish the attempt distribution of every slow cell | Opus `plain-p95-*.jsonl`, profiles |
| N1 to N6 will rescue the named cells and N7 reaches the shown p95s | **Unsupported** (A): one profile is not a cell tail, optimisations overlap, and Greater-Than's sign dig does not run `digGuidedSteps`; only the requalification can establish an offer | both analyses |

The nine time-hidden cells (V, MS18c record; n = requests, hits = exact; p95 and budget in seconds):

| Cell | n | Hits | p95 | Budget | Stopped early |
|---|---:|---:|---:|---:|---|
| mega16 Nightmare | 25 | 25 | 60.8 | 30 | yes |
| sohei Nightmare | 30 | 29 | 78.8 | 30 | yes |
| jigsaw9 Nightmare | 27 | 27 | 18.1 | 10 | yes |
| Greater-Than Nightmare | 13 | 13 | 46.1 | 10 | yes |
| Killer Hell 2 | 40 | 40 | 21.2 | 10 | no |
| samurai Hell 2 | 40 | 40 | 43.6 | 30 | no |
| Greater-Than Normal | 40 | 40 | 10.2 | 10 | no |
| Greater-Than Expert | 40 | 38 | 14.3 | 10 | no |
| diagonalX Expert | 40 | 37 | 11.8 | 10 | no |

Hell 1 is 0 of 117 in MS18c (91 approximate results and 26 timeouts, not 117 completed misses) and 0 of 14 in MS18e (V).

### 3.2 Findings 1 to 7 and Experiments 1 to 4

| Item | Verdict | Evidence |
|---|---|---|
| Finding 1: finned fish leads several cells; pruning inside `finnedOf` is equal-result | **Holds** (V) for pruning placed after the existing `spend` (`tech-fish.js:1104-1118`). The audit's projected cuts are high except sohei (mega16 39 % claimed against 27 % measured, Killer 40 against 31, Greater-Than 22 against 11, Jigsaw 19 against 5) | Opus `ab-n1-compare.txt` (13 of 13 requests identical, 1.0 to 2.06x); Astra `parity-fish.json` (2,600 cases with caps and checks; warm kernel 4.30 to 4.33x) |
| Finding 2: Law of Leftovers takes 35 to 41 % of Jigsaw Nightmare; 16.5x with parity | Share **holds** (42.5 %, V). The 16.5x had **elimination-only** parity (the audit's own footnote leaves `spendLeftover` accounting open); with exact charge replay the request gain is about 2x (V) | Opus `ab-n123-compare.txt`; Astra `parity-leftovers.json` (204 cases) |
| Finding 3: ALS-XZ takes 10 to 25 %; a pair phase is 2.3 to 3.4x | Share **holds** (V); the pair phase adds 1.14 to 1.26x on classic9, diagonalX, mega16 and Greater-Than requests (Opus, instrumented) and 1.44 to 1.52x on the whole call (Astra, warm). The audit's "31.1 ms total / 31.4 ms pair" cannot be one nested interval | Opus `ab-n123-compare.txt`; Astra `parity-als.json` (1,590 cases) |
| Finding 4: same-state duplicates (forcingChainLong 3.6 to 18.2 %, sueDeCoq 2.5 to 4.4 %, nishioDeep 14.5 %) | **Partly wrong** (V): only the grouped graph construction and adjacency of forcingChainLong are reusable: Killer Hell 2 16.9 %, Greater-Than 7.5 to 7.6 %, mega16 4.0 to 4.2 %, 0.9 to 2.1 % elsewhere. The Nishio duplicate is 0.5 % (66 to 67 ms of 13,006 on classic9 Hell 1): nishioDeep's cost is depth 2. sueDeCoq reuse is unmeasured and has its own guard | both profiles (`profile-ref.json` `chain`, `nishioDup`; Astra `profile-*-direct.json`) |
| Finding 5: Greater-Than creates up to 24,815 models, Killer 115 to 509 | Counts **hold** (V); impact **misattributed**: 0.9 % on Greater-Than Nightmare, but 51 % (57,667 creates) and 43 % (70,111) of the Normal and Expert p95-rank requests. N6 gives 2.05 to 2.91x there with full parity | Opus `profile-gt.json`, `ab-n6-compare.txt`; Astra `cross-n6-normal.json` |
| Finding 6: S-AV11 (jigsaw9 Expert seed 1111) is trapped in the unlimited tail; Luby fixes it | **Holds for the localized pathology** (V): grid 4 reaches the unlimited continuation and is censored in the native probes; tail-only S7 solves it in 339 to 341 ms in the recorded experiments. Non-tail forks retain their complete solutions, and the final returned puzzle matches the archived MS18e digest (`ce02aeaf…`). Early Luby changes the observed native solutions of forks 1, 5 and 6; the native solution of fork 4 was not retained, so its output change is not established by comparing null with a completed grid. The "11,800x" calculation is not a controlled per-grid speed ratio | Opus `fullgrid-sav11.json`; Astra `cross-tail.json`, `cross-tail-archive.json` |
| Finding 7: Hell 1 leaves 1,984 / 1,839 / 1,813 points for the rest | **Arithmetic holds** (V) as integer bounds at E = 55 / 180 / 250 (quarter-point maxima 1,984.75 / 1,839.50 / 1,813.25, from the strict unrounded inequality below 3,599.5). It proves a narrow window, **not** that no exact Hell 1 puzzle exists | Opus `hell1-window.txt`; Astra `record-and-bound.json` |
| Experiment 1 (profile) | **Reproduced** (V): top shares within about 4 points on the named requests | both profiles |
| Experiment 2 (kernels) | Request-level effects and full parity **verified** (V); the audit's micro-benchmarks have no linked source and are not re-used | as Findings 1 to 3 |
| Experiment 3 (Luby on S-AV11) | **Reproduced** to the backtrack (V) | as Finding 6 |
| Experiment 4 (Hell 1 bound) | **Reproduced** (V), with the precision of Finding 7 | as Finding 7 |

The audit also missed two levers (V): the stuck bounded solves of the guided pass (51 to 60 % of the classic9 requests,
38 % of Jigsaw and mega16, 19 % of sohei), which B1 addresses, and the Greater-Than model churn on Normal and Expert.

### 3.3 Items N1 to N8 and B1 to B3

| Item | Verdict | v5 disposition |
|---|---|---|
| N1 finned-fish pruning | Equal-result when placed inside `finnedOf` after `spend`, with necessary conditions only (`pool <= size`, per-box forced covers) and the original cover order (V) | **Phase 1**, task T04 |
| N2 Leftovers geometry | Equal-result only with interleaved unit-charge replay and the unchanged assignment enumeration (V) | **Phase 1**, T05; scratch pooling only by admission |
| N3 ALS-XZ | Pair phase with digit masks and a peer lookup is equal-result (V); the prototype's enumerable `mask` broke the public record shape (`core/tests/suites/tech-als.test.js:422-431`) | **Phase 1**, T08, masks kept private, peer matrix keyed by geometry |
| N4 intra-solve reuse | (1) forcingChain to forcingChainLong graph and adjacency: removable 4 to 17 % on three cells; reuse needs completed-only artifacts **and** a journal replay of the guard prefix (V, counterexample in 6.2); (2) alsXz to sueDeCoq: unmeasured; (3) nishio to nishioDeep: 0.5 % | (1) **phase 1, conditional** (T13: admission, then the corrected replay); (2) parked; (3) rejected |
| N5 grouped construction | The measured adjacency phase, which contains the repeated occurrence scan, is at most about 2.2 % of the named requests (V); scratch allocation and key representation are not separately priced; the exact cap prediction (N5a) gave about 1.00 to 1.05x (V) | **By admission only** (T14 profile) |
| N6 shared model data | Equal-result for Greater-Than sign variants with an explicit immutable geometry identity; Killer excluded (cage units change incidence, `killer.js:407-419`) (V) | **Phase 1**, T06 and T07 |
| N7 distributed guided pool | Result-identical only with one ordered evaluator that consumes every candidate, RNG draw, target, keeper update, event and check in order; Greater-Than's `digSigns` and Killer's cage search are outside it (V) | **By admission only** (T14), then its own costed plan and the pool gates |
| N8 local-search abort | Abortable ratings cost at most 2.2 % (Jigsaw Nightmare 117.5 ms; none on classic9 Nightmare or Hell 1) (V); an early stop changes checks and budget outcomes, so it could only ship under a version | **Parked**; no test-only bypass |
| B1 predictive bounded abort | Sound for the ordinary bounded oracles because the ladder is weight-ordered (`technique-weights.test.js:46-66`) and the score never falls when a step is added (V): 0 of 10,007 in-band bounded solves reached the stop point; puzzle, rating, exact, attempts and work equal on 13 of 13 requests; the dig log differs on 6 and check counts on 10. With an inherited node budget it can turn a failure into a completed result (V, Astra's classic9 Nightmare 3781267577 at limit 276,269) | **Phase 2, generator version 2** (IG-S-Q04), T15 and T16, activated in T18; not for Greater-Than's `solveWithin`, canonical ratings, local search or refinement |
| B2 Luby restarts and Jigsaw threshold 200 | Fixes S-AV11, but the 200-based schedules change about one fifth of the measured Jigsaw generation grids (491 of 2,480 for constant 200, 488 for Luby 200). Six regression seeds have a changed first grid, putting twelve normal/master recipes at risk; the number of changed selected-puzzle hashes is not measured. The ordinary-grid saving is about 1.3 ms per grid in that experiment, not a whole-request speed factor (V) | **Replaced by S7-tail** (phase 2, T17): restarts 0 to 49 unchanged, then threshold x Luby, a total ceiling and an explicit unknown outcome: 0 of 21,978 grid pairs and 0 of 3,969 model pairs change (V) |
| B3 complete S6 | Valid: checkpoints should include ordinary completed samples and keeper improvements, and a pool's best received checkpoint (V, `digger.js:1461-1511, 2148-2165`; `gen.worker.js:194-212` posts none today) | **Folded into S6**, phase 2, T19 and T20 (OD-S2 decided by Q-IG5-3 (a)) |

## 4. Verdicts on plan-v4 items

| v4 item | Verdict | v5 disposition |
|---|---|---|
| Version field, history v2, wire v2 (IG-S-Q01) | Still required before any search change. Scope is larger than v4 said (V): batch print and export regenerate history entries (`export.js:775-812`); the Player rejects another `format` (`player/js/ui/importer.js:456-468`) and keeps only listed fields (`:644-663`) | **Phase 1**, T09 to T12; exchange format stays `sudoku-generator/v1`, provenance additive |
| S5a selective attempt pool (IG-S-D1) | Cannot accelerate a request that is exact on attempt one, as several measured high-time requests are; may help multi-attempt tails (V) | **By admission only**; IG-S-D1 stays the policy if a pool is built |
| S6 anytime result (OD-S2) | Valuable independent of any pool: a validated candidate can exist when the request ends at its guard (V) | **Phase 2** (T19, T20), decided by Q-IG5-3 (a) |
| S7 full-grid ceiling (IG-S-Q07) | Needed; sized now by the census | **S7-tail** in version 2 (T17) |
| S4 monotone-score exit | B1 stops before the expensive step, S4 after it | **Superseded by B1** |
| K2 trail and undo | No profile share measured | **Parked** (admission) |
| K4 true-floor diagnostic (IG-S-D3) | The window arithmetic narrows the hypothesis but proves nothing about supply | **Kept** as the bounded Hell 1 diagnosis (T21), no production filter |
| S5b, S8, S9, S10, K1 | Unchanged | **Parked** as in v4 |
| S1, S2, cheap S3, K3, K5 | Unchanged | **Dropped** as in v4 |
| Harness repair (IG-S-D2) and frozen round F0 to F6 (IG-S-D5) | The old adapters serve S5a, S1 and S3 on a pre-freeze source; their proof obligations still apply | **Realised by plan v5's tasks** (plan 4.2 maps each step); an amendment the owner confirmed (Q-IG5-1 (a)) |
| OD-S4 attempt sweep | No named 81-cell failure | Not reopened |

## 5. Agreements

1. **Baseline:** the frozen MS18c record replaces plan v4's MS07e checkpoint; early-stopped cohorts are not passes.
2. **Order:** serial equal-result kernels before any pool; provenance before any search change (IG-S-Q01).
3. **Contract:** plan v4 3.1 (IG-S-Q19) stands and is made precise: an equal-result change keeps per finder call the
   complete Findings and their order, work units, local caps, `capHit`, observer records, public return shapes, the
   ordered finder-tagged `ctx.check()` sequence and the published prefix when the parent stops at any check ordinal;
   per request the puzzle, the full rating, exact, attempts, work, warnings, target and the structured dig log.
   A result ended by a cap or a budget is never reused, and a generator version cannot waive the intrinsic contract.
4. **N1, N2, N3, N6** are phase-1 work with the designs of section 3.3; N6 uses an explicit immutable geometry identity
   and keeps sign- and cage-dependent data per model.
5. **N4** (graph and adjacency only) is conditional, late in phase 1, completed-only, with a guard-prefix journal.
6. **N5, N5a, N7, N8, K2, S5a** enter only through the post-phase-1 admission profile, by the admission formula of
   plan v4 5.4.
7. **B1 and S7-tail** form generator version 2, staged on an unreleased path and activated once, after provenance.
8. **S6 with B3** in phase 2 (decided by Q-IG5-3 (a)), independent of any pool.
9. **Hell 1** stays unoffered with a small bounded diagnosis (IG-S-D3); the formula proves no impossibility.
10. **Hashes:** the 520 regression hashes cover givens, solution and structure only (`perf-helper.js:187-198`); ratings,
    dig logs and checks are compared separately by the harness; hash checks are explicitly authorized check-only runs;
    hashes change only by an explicit artifact task.
11. **Requalification:** one complete current-source run of the unchanged protocol; the merger requires the full 15 x 9
    matrix, jobs four and the current source identity (`generator/tests/fixtures/qualification-records.js:427-432,
    483-492, 535-544`), so a partial publication would be a protocol change.
12. **Neon's method:** time shares are not machine invariants; projections stack overlapping savings.

## 6. Disagreements resolved

### 6.1 B2 against S7-tail

SA-Astra first kept a total ceiling mandatory with Luby 200 as a named Jigsaw candidate and constant 200 as its
control; SA-Opus proposed to bound only the tail after restart 50. Evidence (V): on all 2,480 Jigsaw generation grids
of the MS18c seeds the 200-based schedules change 19.7 to 19.8 % of the grids for about 1.3 ms per grid, while the
tail bound changes none (`sa-opus/logs/fullgrid-compare-jigsaw9.json`); SA-Astra's two-arm census confirms 21,978 of
21,978 grid pairs and 3,969 of 3,969 model pairs equal, Jigsaw layouts included, and that the S-AV11 result is the
archived puzzle. **Resolved:** S7-tail (SA-Astra changed its recommendation). A from-start restart experiment is not
part of the plan.

### 6.2 N4: capped reuse, the replay contract and the phase

SA-Opus first replayed constructions ended by their own cap and replayed only the check count; SA-Astra required
completed-only artifacts and a conditional placement. SA-Opus withdrew capped reuse in its cross-review: the measured
`n4a`, which only changes cache eligibility and still uses the count-only replay, retained a similar nominal gain
(Killer Hell 2 1.26 to 1.31x, Greater-Than Nightmare 1.11x after N1 to N3). SA-Astra then showed (V) that
completed-only is not enough: on a blank classic4 board, after forcingChain built a complete graph (2,144 work units,
10 checks), a parent stop at check 3 or 4 of forcingChainLong gives the reference record `construction 256` or `512`,
graph `incomplete`, and the replay `construction 0`, graph `skipped`, because the replay calls `ctx.check()` outside
`buildGraph`'s handler (`tech-chain.js:1272-1287, 1664-1680, 1706-1755`; `sa-astra/cross-contracts.json`,
`cross-contracts-pinned.json`). Both return null, so no unsound elimination, but the work record differs.
**Resolved:** N4 caches completed constructions only and replays a journal of each check's work position, returning
exactly what `buildGraph` returns when the parent fails at that check; it is the last, conditional kernel of phase 1.
No retained measurement establishes the journal design's factor; its admission is a new measurement on the source at
T13 entry, journal overhead included, and no result of the old count-only N4/n4a replay satisfies it.

### 6.3 N5 and N5a

Resolved: N5 and N5a are admission-only. The measured adjacency phase, which contains the repeated occurrence scan, is
at most about 2.2 % in the named requests; scratch allocation and key representation are not separately priced. N5a's
current measured request factors are about 1.00 to 1.05x. These results justify neither a mandatory N5 rewrite nor a
universal 2.2 % ceiling on all possible N5 work. T14 can admit a separately costed, proved candidate only from a
material eligible share.

### 6.4 N6 target

SA-Astra priced model creation on Greater-Than Nightmare (0.9 % and 5.7 %); SA-Opus measured 43 to 51 % on Normal and
Expert. **Resolved:** N6 is retargeted to Greater-Than Normal and Expert; SA-Astra's independent Normal pair
(2999932227: 57,667 to 1 model creates, 1,248,403 checks in both arms, 9.48 to 3.26 s) confirms it.

### 6.5 N7 and S5a

Same in substance: conditional after the profile of the faster engine. **Resolved:** admission candidates (T14).

### 6.6 N8

SA-Astra first placed N8 in the versioned bundle; SA-Opus dropped it. **Resolved:** parked; reopened only by a new
material residual profile, and then only under a version.

### 6.7 B1: conditional or admitted, and its claim

SA-Astra first left B1 conditional on a later profile; SA-Opus treated the evidence as sufficient. **Resolved:** B1 is in
the version-2 bundle (both). Its claim is narrowed (SA-Opus accepted): on completed runs not bound by an inherited guard,
B1 keeps the puzzle and changes only refusal reasons; inherited count, time or cancellation outcomes may differ.
IG-S-Q04 already classifies it as a version change, so SA-Opus's supervisor question was withdrawn.

### 6.8 S6 timing

SA-Opus first deferred S6 to a conditional phase 4; SA-Astra kept it in the behaviour delivery. **Resolved:** phase 2,
independent of any pool (OD-S2 decided by Q-IG5-3 (a)), for slow devices and exceptional seeds that a desktop
requalification does not measure.

### 6.9 Plan v4's harness repair and staged round (IG-S-D2, IG-S-D5)

SA-Opus first proposed to replace them; SA-Astra required their proof obligations. **Resolved:** a lean current-source
harness replaces the repair of unused adapters, and every F0 to F6 obligation keeps a place (plan 4.2), including the
kernel gate's CPU statistic and cold-wall reporting (IG-S-Q27) and F2/F5b's held-out cohorts of 20 or more if a pool is
ever built. The owner confirmed this reading (Q-IG5-1 (a)), which amends two recorded decisions.

### 6.10 Hell 1

SA-Opus first proposed to hand Hell 1 to the rating feature without diagnosis; SA-Astra kept IG-S-D3. **Resolved:** the
bounded diagnosis stays (T21); the later route is an owner gate after its report.

### 6.11 Smaller points

- **Version field phase:** phase 1, as IG-S-Q01 says (SA-Opus had phase 2a).
- **E0 harness:** an ordered finder-tagged check transcript with boundary injections, not a check total (SA-Opus
  accepted); the comparer must fail on missing, extra or duplicate keys and exit non-zero on any difference (SA-Opus's
  `ab-compare.js:25-33` intersected the cohorts and always exited 0; its saved cohorts were checked complete by SA-Astra).
- **Kernel thresholds:** plan v4's defaults (1.15 medium, 1.5 large, controls at least 0.95) with targets, controls and
  any smaller declared threshold frozen in the plan before confirmation (plan 4.3).

## 7. Corrections each SA accepted

| SA | Statement | Correction |
|---|---|---|
| Opus | N4's check-count replay is equal-result; capped constructions may be replayed | Withdrawn: completed-only plus guard-prefix journal (6.2) |
| Opus | N3 records carry `mask` | Masks stay private; the public record shape is unchanged |
| Opus | "B1 keeps every puzzle"; only tail seeds can change outcomes | Narrowed to completed, non-guard-bound runs; an equal-result speed-up can also turn a timeout into a hit |
| Opus | B2 changes "every Jigsaw puzzle"; "S-AV11 changes" | About one Jigsaw generation grid in five, with twelve normal/master regression recipes at risk (changed selected-puzzle hashes not measured); S-AV11 returns the archived puzzle, only its internal path changes |
| Opus | "At least 93 %" | At least 90 % observed (diagonalX Expert 92.5 %); nine cells stands |
| Opus | Hell 1 limits as universal integers | Integer bounds at the stated E; quarter-point maxima; strict unrounded inequality |
| Opus | The reference-only census proves grid parity | It implied it from the source; SA-Astra's two-arm census is the direct proof for this corpus |
| Opus | All caches are WeakMap-owned | The N4 prototype held a strong global entry; ownership and cleanup must be specified |
| Opus | 3.96 s of incomplete constructions; Killer Hell 2 "needs N5a" | 3.96 s is all constructions; N5a gives 1.00 to 1.05x; Killer Hell 2 stays over budget (about 11.3 s at its p95 rank) |
| Opus | Kernel gate without CPU and cold wall | IG-S-Q27's CPU statistic and cold-wall reporting kept |
| Astra | B2 from the first restart pursued | Tail-only S7 adopted (6.1) |
| Astra | N5 mandatory | Admission only (6.3) |
| Astra | Greater-Than model churn priced on Nightmare only | Retargeted to Normal and Expert (6.4) |
| Astra | B1 conditional; N8 a versioned task | B1 admitted; N8 parked (6.6, 6.7) |
| Both | Localization versus historical timing | The later probes establish the pathological fork. They do not establish an exact per-grid fraction of the archived sum or a controlled 11,800x speedup |
| Astra | IG5-A-Q02 asks to approve "the S7/B2 and B1/N8 bundle" without naming what changes | Q-IG5-2 states which outputs change |

## 8. SA-Astra's review of the first draft

SA-Astra reviewed the first draft of this report, the plan and the questions
([round-1-draft-review.md](sa-astra/round-1-draft-review.md); file-only checks in
`evidence/sa-astra/draft-review-checks.cjs` and `draft-review-evidence.json`). SA-Opus checked the decisive facts
against the repository (the MS16 and MS18e costs, the manual suite inventory, the history key, the cache key, the
worker's active-time budget, `withRequestedLevel`, `PERF_TARGETS` and the new-cell rule) and took in all ten findings.

| # | Finding | Severity | Taken in |
|---|---|---|---|
| 1 | The 3 to 4 hour envelope was not a defensible authorization price (MS16's complete 520 run took 380.8 s, MS18e's quick pair 673.839 s; the kernel table alone means hundreds of fresh-process executions) | blocking | Plan 8.3 is a priced-manifest gate: foundation self-checks, the campaign after T03 and the qualification each priced and approved by the owner; Q-IG5-1 and Q-IG5-4 reworded; the D2/D5 rows |
| 2 | "Held-out MS18c seeds excluding those used by either analysis" leaves none; ABBA reduction, extension, failure and hidden-level rules unspecified; N4 admission on the wrong source | blocking | Fresh derived confirmation seeds, slot ratio, extension, missing-result rules (plan 4.3); request protocol with `withRequestedLevel` (4.2); finite boundary manifest; N4 admission at T13 entry with the full journal; fresh Hell 1 diagnostic seeds |
| 3 | `difficulty` and `jigsaw` named as quick gates are manual suites | blocking | T-9 and T-10 name quick suites only; selector classification rule in 8.4 |
| 4 | History identity, persistence, restore and provenance contract incomplete | blocking | Plan 4.5: identity with result mode, JSON codec, restore through `app.showResult`, storage keys, legacy provenance omitted, timed-seed rule in both apps; cache key adds the rating version; T-8 cases; Q-IG5-1 discloses the compact replay |
| 5 | S6 tie rule and clock policy not explicit | blocking | One tuple comparator, whole-tuple improvements, request start defined (plan 4.7); T-11 cases; Q-IG5-3 discloses the active-time to wall-time change |
| 6 | Publication data incomplete | blocking | `PERF_TARGETS` alignment under the new-cell rule and separate measured and publication identities (plan 4.9, T23); Q-IG5-4 |
| 7 | Overclaimed evidence: 99.8 % share, grid-4 output change, twelve hash changes, corrected N4 factor, first-attempt majority, option (c) | blocking | Finding 6, B2, 6.2, the summary, plan 3.1 and 3.4, Q-IG5-1 and Q-IG5-2 corrected as written by SA-Astra |
| 8 | N5 attribution too broad | non-blocking | 3.3 and 6.3 reworded; admission recheck on the implementation source (plan 4.3, O-1) |
| 9 | Task dependencies assumed every owner choice | non-blocking | Conditional dependencies (plan 8.2), B-3 reworded, T15 and T17 inputs, `fullGrid.limit` text |
| 10 | Source terminology and gate choices | non-blocking | Worker wording (plan 3.3, 4.11), N3 `maskOf`, N4 failure shape, N3 targets (diagonalX Expert now a control), section 9 below |

## 9. Remaining disagreements

None. Both SAs accept the resolutions of sections 6 and 8. Review findings are first resolved by the SAs. Only a
substantive disagreement that remains unresolved is escalated to the supervisor; owner scope, budget and behaviour
choices remain with the owner.

## 10. Owner decisions and later gates

Owner decisions, decided on 2026-11-27, option (a) each (see the Decisions of plan 5.1; the question and answer text
is in [clarifications.md](clarifications.md) at `a9a013da`):

- **Q-IG5-1:** scope and order of plan v5, amending IG-S-D2 and IG-S-D5; validation priced by separate manifests.
- **Q-IG5-2:** OD-S1, generator version 2 = B1 + S7-tail.
- **Q-IG5-3:** OD-S2, the anytime (time-limited) result at the 120 s guard, with the request-wall clock in every mode.
- **Q-IG5-4:** one complete requalification after the approved changes, then publication.

Later owner gates (not questions now): the priced manifests of plan 8.3 (foundation self-checks, the validation campaign
after T03, the qualification before T22); pool enablement (IG-S-D1) only if S5a or N7 is admitted; the Hell 1 route
(OD-S3) after the diagnosis T21. Withdrawn: SA-Opus Q-V5-02 (answered by IG-S-Q04), Q-V5-05 (superseded by IG-S-D3)
and Q-V5-06 (merged into Q-IG5-3).

## 11. Evidence index

| Topic | SA-Opus (`evidence/sa-opus/`) | SA-Astra (`evidence/sa-astra/`) |
|---|---|---|
| Loader and prototypes | `lib/engine.js`, `lib/patches.js` | `engine-loader.cjs`, `kernel-transforms.cjs` |
| Profiles | `logs/profile-ref.json`, `logs/profile-gt.json`, `logs/b1-profile.json` | `profile-*-direct.json`, `states-*-direct.json` |
| N1 to N4 parity | `logs/ab-n1-*`, `logs/ab-n123-*`, `logs/ab-n1234-*`, `logs/ab-n123-4a-5a-*` | `parity-fish.json`, `parity-leftovers.json`, `parity-als.json`, `request-pair-*.json` |
| N4 guard prefix, N3 shape, B1 budget | — | `cross-review-probes.cjs`, `cross-contracts.json`, `cross-contracts-pinned.json`, `cross-opus-patch-input.json` |
| N6 | `logs/ab-n6-*`, `logs/plain-p50-*.jsonl` | `cross-n6-normal.json` |
| B1 | `logs/ab-b1-*`, `logs/b1-profile.json` | `cross-contracts.json` |
| Timing | `logs/plain-p50-*.jsonl`, `logs/plain-p95-*.jsonl`, `logs/xr-plain-*.jsonl` | `request-pairs.txt`, `kernel-and-restart-runs.txt` |
| Full grid | `logs/fullgrid-sav11.json`, `logs/fullgrid-census-*.json`, `logs/fullgrid-compare-jigsaw9.json`, `logs/fullgrid-regression-seeds.json` | `restarts.json`, `cross-census.json`, `cross-fullgrid-census.cjs`, `cross-tail.json`, `cross-tail-archive.json` |
| Hell 1 | `logs/hell1-window.txt` | `record-and-bound.json` |
| Records and comparer | `ab-compare.js`, `check-regression.js` | `cross-records.json`, `cross-comparator-*.json`, `cross-review-verification.json` |
| Review of the first draft | — | `draft-review-checks.cjs`, `draft-review-evidence.json`, `draft-review-verification.json` |
