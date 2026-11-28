# Improve generating (Sudoku): plan version 5, round 1 analysis (SA-Opus)

- **Analyst:** SA-Opus (claude-opus-5.5). **Date:** 2026-11-27. **Round:** 1 (independent; SA-Astra's folders not read).
- **Source:** branch `improve-generating` at `5608985e`; production code identical to `main` `1cfc810c`
  (`git diff --stat 1cfc810c HEAD -- core generator/js player` is empty). Node v26.13.0, Windows.
- **Inputs read:** [request-v5.md](../request-v5.md), [plan.md](../plan.md) (v4), [plan-v3-joint-report.md](../plan-v3-joint-report.md),
  [speed-main-v3-v4.md](../speed-main-v3-v4.md), [clarifications.md](../clarifications.md),
  [plan-audit-neon.md](../plan-audit-neon.md), `docs/difficulty-rating/qualification.md`, `docs/difficulty-v3/limits-v3.md`,
  `performance-v3.md`, `release-v3.md`, `evidence/MS18e/e4a-summary.md`, `evidence/MS18c/merge/qualification-v3.json`, and
  the engine code cited below.
- **Method:** code reading plus in-memory experiments: the engine sources are loaded by scratch scripts
  ([evidence index](#10-evidence-index)) and prototypes are applied as in-memory source patches. No repository file outside
  `docs/improve-generating/sa-opus/` and `docs/improve-generating/evidence/sa-opus/` was written. Every timed run went
  through `Invoke-Dv3Node` (the `%TEMP%\dv3-sudoku.lock` helper), about 24 minutes in all.
- **Labels:** **V** verified here (code reading with path:line, or a measurement in my evidence folder); **R** from a frozen
  record (cited); **A** assumed or projected. A factor written `1.65x` is reference time divided by new time.

## 1. Summary

1. Neon is right that the post-MS18c time sits in the MS09–MS16 finders and the dig's bounded solves, not in attempts (V);
   several of its numbers are overstated or misattributed (3.4): N4's nishio part, N8, N6's target cell, B2's scope.
2. Prototyped equal-result N1 (fish), N2 (leftovers), N3 (ALS-XZ), N4 (graph reuse), N6 (Greater-Than models): every
   compared request identical in puzzle, rating, work, dig log, check count and per-finder records; 1.3–2.6x (V).
3. B1 keeps every puzzle (0 unsound of 10,007 in-band solves) and takes mega16 Nightmare to 3.96x stacked, but changes
   dig-log reasons (version 2 under IG-S-Q04). Bounding only the full-grid tail fixes S-AV11, changes no MS18c grid (V).
4. Recommended: phase 1 N1–N4 + N6; phase 2 version field, then version 2 = B1 + tail; phase 3 one requalification;
   phase 4 S5a/N7/S6 only if needed. Projected (A): 6 of 9 time-hidden cells inside budget, sohei Nightmare at the edge.
5. Main risks: exact replay of work and check counts (N2, N4), core changes in both apps, B1's log change, projections
   from single requests. Hell 1 stays hidden (Finding 7's window). Six questions (section 9).

## 2. Understanding of the request

**The request (V, [request-v5.md](../request-v5.md)).** The owner asks to analyse SA-Neon's audit of plan v4, agree a plan
version 5, break it into tasks and implement them in this feature (`tasks/improve-generating-v5/`).

**Business goal (A, from plan v4 §1 and the audit).** Generate the upper levels faster on the frozen rating-v3 catalogue
so that cells hidden only for time can be offered again by the unchanged qualification protocol, never answer with nothing
when the search is merely slow (the unbounded full-grid tail), and settle what Hell 1 needs, without changing the rating.

**Users.** Players of the generator app (generation time, offered levels, Generation Steps); players of the player app
(hints use the same core solver, so they must not change); the owner (offers, versions, budgets); Dev-Sonnet developers.

**Constraints (V).**

- AGENTS.md: classic scripts on `SG`, no build, `file://` must work; a new `core/js/**` file goes into both apps' script
  lists; quick suites only; no heavy suite, `perf.js`, `qualify.js`, `soak.js`, hash update or fixture change unless a
  task explicitly asks; both guides in both languages kept in step.
- Plan v4 §3.1 (IG-S-Q19): the intrinsic contract of every finder (findings, order, work units, caps, `capHit`) cannot
  change; equal-result items keep the `ctx.check()` sequence; a result ended by a cap or a budget is never reused as a
  completed negative.
- Owner decisions in force: IG-S-Q01 (version field and history v2 before any search change), IG-S-Q02 (120 s guard =
  request wall time), IG-S-D1..D6, S-OD7 (Killer Hard and Expert withheld).
- The difficulty-v3 freeze: `limits-v3.md` section 1 values and the rating are not touched (V: no item below touches them).

**Assumptions.**

- A1 (V): this machine times single requests like the MS18c host: six reference p50/p85 requests ran at 0.82–1.05 of
  their MS18c times (classic9 847 vs 1,028 ms; jigsaw 5,097 vs 4,862; killer/hell2 11,810 vs 11,643; mega16 14,700 vs
  15,096; sohei 17,956 vs 18,341; Greater-Than 12,446 vs 12,895).
- A2 (A): the factor measured on a cell's p95-rank request approximates the factor on that cell's p95. Only the
  qualification can confirm an offer.
- A3 (A): browser engines see similar ratios (same algorithms, same allocation savings). Not measured.
- A4 (A): the owner wants hidden-for-time levels back when the unchanged protocol allows it.

## 3. Current state

### 3.1 Identity of the measurements (V)

My loader (`lib/engine.js`) runs the 40 engine and variant files of `generator/tests/node-runner.js` in order. Every pinned
regression pair I generated reproduces `generator/tests/fixtures/regression.js` exactly (8 pinned pairs: classic9/nightmare 1,
diagonalX/nightmare 2, killer/hard 3, greaterThan/hard 13, jigsaw9/master 21, samurai/easy 5, greaterThan/normal 1 and 2;
logs `ab-*-regression-check.txt`). The regression hash covers givens, solution, regions, cages, signs and symbols only
(`generator/tests/fixtures/perf-helper.js:187-198`), not the rating, the dig log or timings.

Method note (V): a `vm.createContext` sandbox runs this engine about 2x slower than the main context (classic9/nightmare
3781267577: 1,534 vs 854 ms cold; `console-transcripts.txt`). All timings below use one engine per process in the main
context (`vm.runInThisContext`), as `node-runner.js` does. A future harness must do the same.

### 3.2 The frozen record and the audit's target table (R, checked V)

Every MS18c value of the audit's section-2 table equals `docs/difficulty-rating/qualification.md` (table and "Removed
levels"), and every plan-v4 basis value equals plan v4 §2 / `speed-main-v3-v4.md`. The ratios are right (jigsaw9 Nightmare
18.1 / 0.429 = 42x; Greater-Than Nightmare 46.1 / 5.18 = 8.9x; classic9 Nightmare 2.79 / 0.26 = 10.7x).

The cells with at least 93 % exact hits that are hidden for time are **nine**, not "10+":

| Cell | n | Hits | p95 s | Budget s | Stopped early |
|---|---:|---:|---:|---:|---|
| mega16 Nightmare | 25 | 25 | 60.8 | 30 | yes (hit rate at n = 40 unknown) |
| sohei Nightmare | 30 | 29 | 78.8 | 30 | yes |
| jigsaw9 Nightmare | 27 | 27 | 18.1 | 10 | yes |
| Greater-Than Nightmare | 13 | 13 | 46.1 | 10 | yes |
| Killer Hell 2 | 40 | 40 | 21.2 | 10 | no (stopped: time) |
| samurai Hell 2 | 40 | 40 | 43.6 | 30 | no |
| Greater-Than Normal | 40 | 40 | 10.2 | 10 | no (1.9 % over) |
| Greater-Than Expert | 40 | 38 | 14.3 | 10 | no |
| diagonalX Expert | 40 | 37 | 11.8 | 10 | no |

Below 90 % and also time-stopped (not time-only): mega16 Expert 35/40, jigsaw9 Expert 30/34, Killer Nightmare 18/22,
flower Nightmare 42/50, samurai Nightmare 14/17, Killer Master 11/14. Hell 1: 0 of 117 in MS18c, 0 of 14 in MS18e (R).

### 3.3 Where the time goes on the final source (V)

Reference engine, every technique's `find` wrapped with a timer (`profile.js`, `logs/profile-ref.json`,
`logs/profile-gt.json`, `logs/b1-profile.json`). Shares are of the request's wall time.

| Request (MS18c seed) | Wall ms | Att. | Top finder shares | Other shares measured |
|---|---:|---:|---|---|
| classic9 Nightmare 3781267577 | 875 | 1 | alsXz 20.1, finnedSwordfish 12.2, forcingChain 7.9, wxyzWing 7.7, finnedXWing 5.4, forcingChainLong 5.2 | stuck bounded solves 60 % |
| jigsaw9 Nightmare 3236444067 | 5,295 | 2 | lawOfLeftovers 42.5, finnedSwordfish 12.2, alsXz 10.4, forcingChain 7.2 | canonical ratings 37 % |
| Killer Hell 2 2090100668 | 12,287 | 1 | finnedSwordfish 38.4, forcingChain 20.4, forcingChainLong 17.5, finnedXWing 7.0 | `extraStructure` 97.7 %; grouped graph built 2,020 + 1,942 ms, capped 214 + 210 times |
| mega16 Nightmare 2403627244 | 14,974 | 1 | finnedSwordfish 37.3, alsXz 13.4, forcingChain 12.3, forcingChainLong 7.0 | guided-pass solves 11,465 ms (77 %), 10,532 ms of them refused |
| sohei Nightmare 4010337793 | 18,309 | 1 | finnedSwordfish 63.0, forcingChain 7.1, alsXz 5.0, finnedXWing 5.0 | canonical ratings 60 % |
| Greater-Than Nightmare 743661144 | 12,828 | 1 | alsXz 22.6, finnedSwordfish 19.0, forcingChain 17.1, forcingChainLong 13.8 | 1,407 models, 0.9 % |
| classic9 Hell 1 3777041142 | 13,006 | 8 | alsXz 22.8, nishioDeep 15.4, finnedSwordfish 9.5, forcingChain 6.6 | stuck bounded solves 51 % |
| Greater-Than Normal 2999932227 (p95 rank) | 9,260 | 6 | all finders 10.4 % | **57,667 `SG.model.create`, 51 %**; DFS counts 29 % |
| Greater-Than Expert 222669478 (p95 rank) | 12,943 | 7 | all finders 15.6 % | **70,111 `SG.model.create`, 43 %**; DFS counts 34 % |

Code facts behind the contract (V):

- Work units sit outside the expensive inner loops: `spend(run)` is charged once per base combination before `finnedOf`
  (`core/js/engine/tech-fish.js:1104-1118`, `spend` at `:684-692`); Law of Leftovers charges every tried unit and every
  tried digit (`tech-subset.js:310-318, 343-370, 449-466`); ALS-XZ charges one unit per record pair, per tried (x, z) and
  per visited pivot peer (`tech-als.js:441-502`); the grouped graph charges per group, cell pair and same-digit pair and
  checks the budget every 256 ticks (`tech-chain.js:1078-1093, 1147-1270`).
- **Three generator quotas count `check()` calls**, so the check count is part of the dig path, not only of timing:
  `OBJECTIVE_STEPS` = 100,000 per bounded solve (`generator/js/engine/digger.js:655, 724-747`), Killer's `ANALYSIS_NODES`
  = 30,000 per rating or count (`generator/js/variants/killer.js:469, 483-494`) and `UNIQUE_NODES` (`digger.js:649`).
  An equal-result change must keep the number of `ctx.check()` calls of every finder call.
- The logical solver tries the ladder in order on an unchanged state until one finder returns a Finding
  (`core/js/engine/logical-solver.js:237-302`); forcingChain (order 190) and forcingChainLong (198) therefore see the same
  state whenever alsXz (194) and sueDeCoq (196) return null (`logs/ladder.txt`).
- Greater-Than rebuilds a full model for every sign trial: `withSigns` calls `SG.model.create`
  (`generator/js/variants/greater-than.js:106-123`), which copies units and rebuilds `cellUnits` and `peers`
  (`core/js/engine/model.js:80-128, 177-238`); every per-model cache then misses (DFS workspace `dfs-solver.js:26-61`,
  constraints plan, tech-basic geometry, the techniques' complete-unit table, fish info).
- The full grid runs unlimited from restart 50 (`generator/js/engine/full-grid.js:20, 244, 259`); jigsaw9 declares no
  `restartThreshold`, so its threshold is 50 x 81 = 4,050 (`full-grid.js:206`).
- One `Worker` per app (`generator/js/worker/worker-client.js:120`), main-thread mode under `file://` (`:127`); no
  `generatorVersion` anywhere in `core/`, `generator/js` or `player/`; history stores recipes (`history.js:24`,
  `VERSION = 1`), the cache schema is 3 (`cache.js:53`), the wire is 1 (`pipeline.js:280`).

### 3.4 Re-check of the audit (Findings 1–7, Experiments 1–4)

| Claim | Verdict | Evidence |
|---|---|---|
| Executive point: plan v4's targets and S5a-first order are stale after MS08–MS16 | **Holds** (V) | 3.2, 3.3 |
| "10+ cells with 93–100 % hidden solely for time" | **Overstated**: 9 cells; 4 stopped early, so their n = 40 hit rate is unknown (V) | 3.2 |
| "The 14 new finders slowed Nightmare/Hell 5x–42x" | Ratios **hold** (R); attribution **partly verified**: the new finders take most of the time today (V), but MS13c's grouped activation, tier changes and attempts also moved times (S-AV38 in `limits-v3.md`) (A) | 3.3 |
| "S5a cannot rescue the hidden cells" | **Holds for the p50 requests** (attempt 1 on mega16, sohei, Greater-Than, Killer; V); **overstated for tails**: the p95-rank requests of Greater-Than Nightmare (4 attempts), Normal (6), Expert (7), diagonalX Expert (8) and sohei (2, a miss) are multi-attempt (V, `plain-p95-*.jsonl`) | 3.3, 5.8 |
| Finding 1: finnedSwordfish #1; pruning inside `finnedOf` is equal-result | **Holds** (V): shares within 4 points of the audit; my independent pruning kept 13/13 requests identical; request gains 1.00–2.06x. The audit's projected cuts are high except sohei (mega16 39 % claimed vs 27 % measured, Killer 40 vs 31, Greater-Than 22 vs 11, jigsaw 19 vs 5) | `ab-n1-compare.txt` |
| Finding 2: lawOfLeftovers 35–41 % of jigsaw Nightmare; 16.5x with parity | Share **holds** (42.5 %, V); the 16.5x had **elimination-only parity** (the audit says work must be kept). With exact spend replay the request gain is still about 2x (V) | 5.3, `ab-n123-compare.txt` |
| Finding 3: alsXz 10–25 %; pair phase 2.3–3.4x | Share **holds** (V); my pair-phase-only prototype adds 1.14–1.26x on classic9, diagonalX, mega16 and Greater-Than requests, equal-result (V) | `ab-n123-compare.txt` against `ab-n1-compare.txt` |
| Finding 4: same-state duplicates fcL 3.6–18.2 %, sueDeCoq 2.5–4.4 %, nishioDeep 14.5 % | **Partly wrong** (V): only the graph build and adjacency of fcL are reusable: 16.9 % (Killer Hell 2), 7.6 % (Greater-Than), 4.2 % (mega16), 0.9–2.1 % elsewhere. The nishio → nishioDeep duplicate is **0.5 %** (67 ms of 13,006) on classic9 Hell 1, not 14.5 %: nishioDeep's cost is depth 2 | `profile-ref.json` (`chain`, `nishioDup`) |
| Finding 5: Greater-Than creates up to 24,815 models; Killer 115–509 | Counts **hold** (1,407 and 115 on the audit's seeds, V); impact **misattributed**: on Greater-Than Nightmare it is 0.9 %, but on Greater-Than **Normal and Expert** model creation is 43–51 % of the p95-rank request; N6 gives 2.05–2.43x there (V) | 3.3, `ab-n6-compare.txt` |
| Finding 6: S-AV11 is attempt 4, trapped by the unlimited tail; Luby fixes it | **Holds** (V): attempts 1–3 and 5–8 take 16–195 ms (3–36 restarts, numbers identical to the audit's), attempt 4 reaches restart 50 and still runs at 150 s. Luby from the first restart solves all 8 attempts in 125 ms but **changes the grids of attempts 1, 4, 5 and 6**; bounding only the tail solves attempt 4 in 341 ms and changes nothing else | `fullgrid-sav11.json` |
| Finding 7: Hell 1 window, max other work 1,984 / 1,839 / 1,813 points | **Arithmetic holds exactly** (V, `SG.difficulty.breakdown`); the implication is a narrow window, **not a proof** that no exact Hell 1 puzzle exists (A) | `hell1-window.txt` |
| Experiment 1 (profile) | **Reproduced** (V): every top share within about 4 points | 3.3 |
| Experiment 2 (kernels) | Kernel factors not re-measured; the request-level effects and full parity are (V) | 5.3 |
| Experiment 3 (Luby on S-AV11) | **Reproduced** to the backtrack (V) | `fullgrid-sav11.json` |
| Experiment 4 (Hell 1 bound) | **Reproduced** to the point (V) | `hell1-window.txt` |
| N8: local-search abort is worth doing | **Not supported** (V): abortable ratings (keeper in band, neighbour above it or unsolved) cost 2.2 % on jigsaw Nightmare and 0 % on classic9 Nightmare and Hell 1 | `profile-ref.json` (`local`) |

The audit also missed two levers (V): the **stuck** bounded solves of the guided pass (51–60 % of the classic9 requests,
38 % of jigsaw, 38 % of mega16, 19 % of sohei) and the **Greater-Than model churn** on Normal and Expert.

## 4. Options

| Option | Design | Cost | Risk | Effect on users |
|---|---|---|---|---|
| **A. Plan v4 as written** | Harness repair, frozen round F0–F6, then version field + selective S5a, then S7/S6/S4, K2 | High (repair + round + L pool) | Low code risk | S5a does nothing for attempt-1 hits; mega16, sohei and jigsaw Nightmare stay hidden; extra CPU on 4 cores |
| **B. Neon's roadmap as written** | N1–N8 + version field in 1A, N7 in 1B, B1–B3 with Luby from the first restart and jigsaw threshold 200 | High (N7 is L; B2 regenerates every jigsaw puzzle, the hashes and the jigsaw qualification) | Medium: N4 and N8 partly unfounded; B2 changes puzzles for no measured gain on ordinary grids | Large gains, but all jigsaw puzzles change for existing seeds |
| **C. Evidence-ranked hybrid (recommended)** | Phase 1: N1–N4 + N6 (and N5a if a profile asks), equal-result. Phase 2: version field/history v2/wire v2, then version 2 = B1 + bounded tail. Phase 3: one requalification. Phase 4: S5a/N7/S6 only if a cell still fails | Medium: phase 1 S/M each; phase 2 M + S/M; phase 3 machine time | Medium, controlled by a parity harness that compares everything | Same puzzles for every seed except tail seeds; 6 of 9 time-hidden cells projected inside budget, sohei Nightmare at the edge (A); hints unchanged |
| **D. Phase 1 only** | N1–N4 + N6, no version 2 | Lowest | Lowest | mega16 Nightmare projected at about 37 s (over 30 s) without B1 (A: 60.8 s / 1.65x); S-AV11 keeps timing out |

**Recommendation: C.** It takes the audit's evidence where it holds, keeps puzzles identical where the audit already
promised it and where it changed them without need (B2), retargets N6 to where it matters, and defers the architectural
items (S5a, N7) until a profile of the faster engine shows that a cell still needs them. D leaves mega16 Nightmare and
the S-AV11 tail open; A and B spend the most for less.

## 5. Proposed plan (version 5)

### 5.1 Contract classes

| Class | What must stay identical | Version |
|---|---|---|
| **E0 equal-result** | per finder call: Findings, their order, work, caps, `capHit`, retained counts and the number of `ctx.check()` calls; per request: puzzle, rating, exact, attempts, work counters, warnings, target, dig log, total budget checks; the 520 regression hashes | none |
| **E1 equal-puzzle** | puzzle, rating, exact, attempts, work counters, warnings, target; the dig log may differ only in refusal reasons; check counts may fall | generator version 2 unless the supervisor rules otherwise (Q-V5-02) |
| **V2 version 2** | puzzles may change only for a named exceptional path (grids that reach restart 50) | 2 |

Technical rule I adopt for N4 (decided, not a question): a construction that ended at its **own** local work or node cap
is a deterministic function of (model, complete units, state, limits); replaying that capped outcome with the same
work and check count is not "reusing a capped result as a completed negative" (plan v4 §3.1). A construction ended by
the **parent** budget is never kept.

### 5.2 Dispositions

| Item | Disposition | Class | Why (evidence) |
|---|---|---|---|
| N1 finned-fish pruning | **Phase 1** | E0 | 13/13 identical; 1.0–2.1x (sohei 2.06x) |
| N2 Law of Leftovers | **Phase 1**, with a per-model plan and exact spend replay | E0 | jigsaw Nightmare about 2x on top of N1; 13/13 identical |
| N3 ALS-XZ | **Phase 1**: pair phase (masks, shared peer matrix); enumerate scratch optional | E0 | +1.14–1.26x on classic9, diagonalX, mega16 and Greater-Than; 13/13 identical |
| N4 intra-solve reuse | **Phase 1** for (1) fc → fcL graph and adjacency; (2) alsXz → sueDeCoq **parked** (unmeasured, own guard); (3) nishio → nishioDeep **rejected** (0.5 %) | E0 | Killer Hell 2 1.46 → 1.92x |
| N5 grouped construction | **Phase 1b, gated**: (a) exact cap prediction of the pair sections (one Killer Hell 2 request had 424 incomplete constructions, 3.96 s); (b) constant-factor rewrite only if a later profile shows ≥ 10 % on a failing cell | E0 | Killer Hell 2 still 11.6 s at its p95 rank |
| N6 shared model data | **Phase 1, retargeted to Greater-Than**: `SG.model` derive for sign variants and geometry-keyed scratch; Killer part dropped (0.1 %) | E0 | Greater-Than Normal 2.43x, Expert 2.05x, Hard 2.21x; 9/9 identical |
| N7 distributed guided pool | **Phase 4, conditional** | E0 in principle | Ideal 4-lane saving on the reference engine: mega16 47 %, jigsaw 27 %, sohei 17 %; B1 removes much of that time first; L cost |
| N8 local-search abort | **Rejected** | (E1) | ≤ 2.2 % |
| B1 predictive bounded abort | **Phase 2 (version 2)**, replaces plan v4 S4 | E1 | 13/13 same puzzles; 0 unsound of 10,007; mega16 2.27x alone |
| B2 Luby + jigsaw 200 + ceiling | **Only the tail part (S7-tail), phase 2**; Luby from restart 0 and the jigsaw threshold **rejected** | V2 | 0 of 21,978 grids reach restart 50; jigsaw grids take 1.6 ms on average (p99 4 restarts) |
| B3 complete S6 | **Folded into S6's design; S6 phase 4** (OD-S2 open) | — | product decision first |
| Version field, history v2, wire v2 | **Phase 2a**, before version 2 (IG-S-Q01) | — | not needed while phase 1 changes no puzzle |
| S5a selective pool | **Phase 4, conditional** on multi-attempt tails (Greater-Than Nightmare, sohei misses); IG-S-D1 unchanged | E0 | gives nothing to attempt-1 hits |
| S6 anytime result | **Phase 4** (OD-S2) | timed, never canonical | fewer timeouts after phases 1–2 |
| S7 full-grid ceiling | **Phase 2 as S7-tail** | V2 | 5.4 |
| S4 | **Superseded by B1** | — | B1 stops before the step, S4 after it |
| K2 trail/undo | **Parked** (reopen only with a profile share that can reach its 1.15 gate) | E0 | no profile evidence; shared-state risk |
| K4 floor diagnostic | **Parked**, depends on Q-V5-05 | — | Finding 7 already explains the window |
| S5b, S8, S9, S10, K1 | Parked as in v4 | — | unchanged |
| S1, S2, cheap S3, K3, K5 | Dropped as in v4 | — | unchanged |
| F0–F6 round and harness repair (IG-S-D2/D5) | **Replaced** by the parity harness, per-task gates and phase 3 (Q-V5-01) | — | the old harness targeted S5a/S1/S3 on a pre-freeze source |

### 5.3 Phase 1: equal-result kernels (no version, no puzzle change)

All five items are core engine changes, so each task runs the targeted suites while working and both complete quick
sets at the end. No new file is needed (so no script-list change). Each keeps the finder's documented contract and
updates its file header where a statement changes.

**N1 — `finnedOf` pruning (`core/js/engine/tech-fish.js:1071-1102`).** Before enumerating covers for a base combination,
return null when (i) `pool === size` (choosing every cover leaves no fin; `finnedFindingOf` needs fins > 0), or (ii) no
fin box is feasible: the fins of a Finding all lie in one single-owner box B (`:986-998`), so every candidate outside B,
and every candidate with `boxOf === -1`, must lie on a chosen cover; if for every box B holding a candidate the covers of
the candidates outside B number more than `size`, no combination can succeed. Both are necessary conditions; the cover
order is unchanged; `spend` stays before `finnedOf` (`:1112-1113`), so work, cap and checks are untouched by construction.
Prototype: `lib/patches.js` `n1`. Optional N1b (later): skip whole base subtrees whose partial cover pool already rules
out every completion, charging the skipped combinations in bulk through the same `spend` semantics.

**N2 — Law of Leftovers plan (`tech-subset.js:430-499`).** The unit walk (which line and region choices are tried, and
therefore every unit spend) depends on the model and its complete units only. Build once per (model, `completeUnits`) a
plan: for each choice with at most 4 cells left over, the number of unit spends since the previous one, its units and its
two sorted cell lists; then the trailing spends. A call replays the spends one by one through `spendLeftover` (same check
positions, same cap point) and runs the unchanged `leftoverConclusion` on the planned choices in the original order.
Prototype `n2` (about 80 lines).

**N3 — ALS-XZ pair phase (`tech-als.js:400-502`).** Records carry their digit mask; `xzOfPair` tests
`(m & (m - 1)) === 0` on `a.mask & b.mask` and iterates the bits in ascending order (the same order as the sorted
common list); `sees` uses a per-model peer matrix. The same units are charged in the same order. The file header's "There
is no cache at all" (`:196-204`) must be rewritten. Recommended shared helper: `SG.model.peerMatrix(model)` in `model.js`
(cached in a WeakMap), which tech-fish (`info.peerAt`) and tech-chain (`graphGeometryOf(...).peerMatrix`) may adopt
later. Prototype `n3`.

**N4 — fc → fcL graph reuse (`tech-chain.js:1272-1287, 1328-1415, 1596-1683`).** `groupedAttempt` keeps the last
construction with its model, `completeUnits`, limits and a copy of the state's candidates and values; a call that matches
(an O(n) array comparison; no solver change needed) calls `ctx.check()` exactly as many times as the construction did and
reuses its result; the adjacency is attached to the graph and reused the same way (its check count is
`floor(ticks / 256)`). Constructions ended by the parent budget are not kept. Records (`grouped.construction`,
`.search`, `capHit`) stay identical (V: digests equal). Prototype `n4`.

**N5a — exact cap prediction (conditional, `tech-chain.js:1147-1270`).** Before the cell-pair and same-digit-pair loops,
the number of charges they would make is known (Σ C(k, 2) per cell, Σ C(m_d, 2) per digit). If it exceeds what remains of
the 50,000 units, call `ctx.check()` as the charges would (arithmetic on `work` and `checkedAt`) and throw `WORK_CAP`
at the same unit. Not prototyped (A); keep only if parity holds and Killer Hell 2 gains at least 1.10x.

**N6 — Greater-Than sign variants (`greater-than.js:106-123`, `core/js/engine/model.js`).** Add a core
`SG.model.withInequalities(model, signs)` (or `derive`) that returns a frozen model sharing the base model's immutable
derived data (units, cellUnits, peers, unitMeta, layout, cages, symbols, fixedCells; content equal to what `create`
rebuilds) and use it in `withSigns`. Key the geometry-only scratch by the shared units array: the DFS workspace (refresh
its `model` field on each call, `dfs-solver.js:26-61`), the tech-basic geometry, the techniques' complete-unit table and
the fish info. Data that reads signs or cages stays per model (constraints plans with extension data, tech-ineq analyses,
combo tables). Prototype `n6`.

### 5.4 Phase 2: version field, then generator version 2

**2a — `generatorVersion`, history v2, wire v2 (IG-S-Q01, plan v4 §3.3, unchanged).** One integer (today 1) in history
entries, cache keys, the wire (version 2, explicit `exact` and `timed`) and exported recipes. History v2 stores the puzzle
and its provenance; picking a v2 entry never regenerates; a v1 entry regenerates with a notice. UI text (both languages):
for example "Made by an earlier generator version: generating it again may give a different puzzle." (EN) and a Vietnamese
equivalent written by the developer and reviewed. Schema migration fixtures for history and wire. Guides: user guide
(history), developer guide (exchange format, wire). If the exchange format of `core/js/ui/exchange.js` carries the
version, the player app changes too (the pack author checks).

**2b — B1, the bounded-objective gate (E1).** Core (`logical-solver.js`): two optional, generic caller hooks,
`onStep(id)` after each applied step and `stopBefore(id)` before each `find`, ending the solve with a new status
`'aborted'` (not solved, no DFS completion); core stays unaware of difficulty weights, and the player passes neither.
Generator (`digger.js:724-747`): `boundedObjective` keeps P and W of the applied steps and stops before technique t when
`round(V + P' + 0.25 P' log2(1 + (W + w_t) / P')) >= spec.max`, `P' = max(P, w_t)`, V from the empty cells at the start.
Soundness: the ladder is sorted by weight (`logs/ladder.txt`; asserted by existing tests per the `difficulty.js` header),
the score never decreases when a count or the peak grows (`difficulty.js` header), and the state is unsolved, so every
completion is at or above the band, or the solve gets stuck or hits the guard: a refusal in all cases. The refusal is
logged as `'tooHard'` (existing reason and texts). Implementation note: compute the stop weight once per step (the bound is
monotone in w) so the hook costs O(1) per `find`. Measured (V): same puzzles 13/13; 0 of 10,007 in-band solves ever reached
the stop point; dig log changed on 6 of 13 requests, only through refusal reasons.

**2c — S7-tail (V2).** In `full-grid.js:243-292`: restarts 0..49 unchanged; from restart 50, `maxBacktracks = threshold x
luby(k)` (k = 1, 2, ...) instead of `Infinity`; plus a total backtrack ceiling per `generate` call with an explicit
`'fullGrid.unknown'` outcome and the deterministic reaction of IG-S-Q07 (the next fork). Sizing data (V): the largest
successful grid in 21,978 MS18c grids used 61,037 backtracks; S-AV11's bounded attempt 4 used 251,692; a ceiling of about
ten times the latter (2.5 million) never binds on the measured population. Grids that never reach restart 50 are
byte-identical (V on S-AV11's seven other attempts; the census shows none of the MS18c grids reaches it).

### 5.5 Phase 3 and phase 4

- **Phase 3 (owner decision Q-V5-04):** the unchanged MS18c qualification protocol on the final source, then publication of
  what passes (`difficultySupport`, the GP target rule of MS18d for new cells, `generator/design.md` 9.1, both guides in
  both languages). Hit rates should not move in phases 1–2 (same puzzles), only times; the protocol decides anyway.
- **Phase 4 (conditional, each with its own costed decision):** S5a for multi-attempt tails (Greater-Than Nightmare's
  p95-rank request uses 4 attempts), N7 for single-attempt dig-heavy requests, S6 with B3, N1b, N5b, and the Hell 1 route.

### 5.6 The parity and timing harness (test-side, phase 1 first task)

- **Where:** `generator/tests/artifacts/improve-generating-v5/` (not a quick suite; not in CI).
- **What it loads:** the engine files of `node-runner.js` `SOURCE_FILES` (engine, variants, word lists), either from the
  working tree or from a pinned commit through `git show <commit>:<path>`; one engine per process in the main context.
- **What it records per request:** puzzle (perf-helper `serialize` and `hash64`), rating (level, score, technique counts),
  exact, attempts, work, warnings, target, dig-log digest, the request's budget check count (`SG.budget.create({})`),
  per technique a digest of its Findings in call order and its null-call count (by wrapping registered `find`s), and the
  digest of every pattern-work record (`onPatternWork` injected through a `SG.logicalSolver.solve` wrapper).
- **Modes:** `E0` (everything equal), `E1` (puzzle-level fields equal; dig-log diff may show only refusal-reason changes),
  plain timing without wrappers, and a full-grid census (every grid of the MS18c seeds, for S7-tail).
- **Seed sets:** a committed manifest; the core set is the nine time-hidden cells (p50 and p95-rank MS18c seeds), classic9
  Nightmare and Hell 1, Killer Hard, and one seed of each of the 26 regression combinations; each run ≤ 540 s through
  the lock helper (shards when needed). My scripts (`ab-run.js`, `ab-compare.js`, `plain-time.js`, `fullgrid.js`) are a
  working reference.

### 5.7 Migration and compatibility

- Phase 1 changes no output of either app (E0): stored entries, caches, exports, hints and Generation Steps are unchanged.
- Phase 2: v1 history entries regenerate on the current path with the notice; for every seed except tail seeds the
  puzzle is the same; for some refused groups the Generation Steps say "removing them would make the puzzle harder than
  this level" instead of "without their clues, the solver did not finish the puzzle with the ..." (`player.js:1314-1316`,
  `locale.en.js:690-691`; B1). Wire v2 readers accept v1.
- `file://` and the single worker are unchanged; no new file, no `SharedArrayBuffer`, no WASM.
- Memory: per-model plans (N2), one peer matrix per geometry (N3; 136 KB for samurai), one graph entry (N4), shared
  geometry scratch (N6); all in WeakMaps, released with their models.

### 5.8 Projected effect (A; single requests, this machine)

Measured factors (V, uninstrumented, `plain-p50-*.jsonl`, `plain-p95-*.jsonl`):

| Request | Reference ms | Phase 1 (N1–N4, N6) | Phase 1 + B1 |
|---|---:|---:|---:|
| classic9 Nightmare 3781267577 | 847 | 715 (1.18x) | 606 (1.40x) |
| jigsaw9 Nightmare 3236444067 | 5,097 | 2,201 (2.32x) | 1,517 (3.36x) |
| jigsaw9 Nightmare 955232336 | 15,402 | 6,923 (2.22x) | 4,850 (3.18x) |
| Killer Hell 2 2090100668 | 11,810 | 6,287 (1.88x) | 6,344 (1.86x) |
| mega16 Nightmare 2403627244 | 14,700 | 8,919 (1.65x) | 3,714 (3.96x) |
| sohei Nightmare 4010337793 | 17,956 | 7,836 (2.29x) | 6,457 (2.78x) |
| Greater-Than Nightmare 743661144 | 12,446 | 8,288 (1.50x) | 8,317 (1.50x) |
| diagonalX Expert 4153451113 | 8,471 | 6,454 (1.31x) | 6,492 (1.30x) |
| Greater-Than Normal 2999932227 | 8,705 | 3,331 (2.61x) | 3,313 (2.63x) |
| Greater-Than Expert 222669478 | 12,696 | 5,574 (2.28x) | 5,498 (2.31x) |

The p95-rank request of each time-hidden cell with the full stack, against its MS18c time (cross-machine, A1):

| Cell | Seed (rank) | MS18c ms | Full stack ms | Budget | Outlook (A) |
|---|---|---:|---:|---:|---|
| mega16 Nightmare | 2386849625 (24/25) | 60,755 | 12,681 | 30 s | inside |
| sohei Nightmare | 3775304032 (29/30, a miss) | 78,815 | 29,778 | 30 s | at the edge |
| jigsaw9 Nightmare | 3420997876 (26/27) | 18,067 | 5,559 | 10 s | inside |
| samurai Hell 2 | 231936877 (38/40) | 43,627 | 17,206 | 30 s | inside |
| Greater-Than Normal | 2999932227 (38/40) | 10,192 | 3,127 | 10 s | inside |
| Greater-Than Expert | 222669478 (38/40) | 14,280 | 5,520 | 10 s | inside |
| diagonalX Expert | 179454741 (38/40, a miss) | 11,796 | 8,631 | 10 s | inside, small margin |
| Killer Hell 2 | 2039473621 (38/40) | 21,189 | 11,564 | 10 s | over (needs N5a or more) |
| Greater-Than Nightmare | 2873727455 (13/13) | 46,080 | 29,473 | 10 s | over (phase 4) |

Hell 1 (V): exact needs exactly one nishioDeep and at most 1,984 other points on classic9 (1,839 mega16, 1,813 samurai);
two nishioDeep steps or nishioDeep + nishio + 300 already reach Hell 2. Faster misses stay misses.

## 6. Acceptance

| # | Criterion | Kind | How verified |
|---|---|---|---|
| AC1 | Every phase-1 task is E0 on the harness core set: all recorded fields equal, including per-call Findings, work records and the request check count | technical | harness `E0` mode, run by the developer through the lock helper; log in the task's evidence |
| AC2 | The targeted quick suites pass during the task; both complete quick sets pass at its end (core touched) | technical | `node tests/node-runner.js` in `generator/` and `player/` (shards allowed per AGENTS.md) |
| AC3 | Each kernel shows its gain: geometric mean of paired plain ratios over at least five seeds per named target cell ≥ 1.15 (N1, N2, N6), ≥ 1.05 (N3), ≥ 1.10 (N4, N5a); every named control ≥ 0.95 | technical | harness timing mode, A and B in separate processes |
| AC4 | End of phase 1: the 520 regression hashes are unchanged | technical | one explicitly authorized bounded hash check (`tests/perf.js --hash-record` / `--hash-merge --check-hashes`) |
| AC5 | Version field: a v2 history entry shows its stored puzzle and never regenerates; a v1 entry regenerates with the notice in both languages; wire v1 still reads; a timed result is never cached or exported as canonical | business + technical | quick-suite tests of history, cache, wire; schema fixtures |
| AC6 | B1 is E1: puzzle-level fields equal on the core set; the dig-log diff contains only `techniques` → `tooHard` reason changes; a test-side soundness run finds no in-band solve that reaches the stop point | technical | harness `E1` mode plus a soundness counter |
| AC7 | S7-tail: every MS18c grid is identical (census mode); S-AV11 (jigsaw9 / Expert / 1111) completes inside the 120 s guard; the unknown outcome is exercised with an injected small ceiling | technical | harness census; quick-suite test of `full-grid` |
| AC8 | After phase 2 the hashes are again unchanged, or every changed key is named and regenerated only by its explicit task | technical | authorized hash check |
| AC9 | Phase 3 publishes only levels that pass the unchanged protocol; guides, design 9.1 and support lists agree | business | qualification record; `help` suites |
| AC10 | No user-visible change in phase 1 (same puzzles, hints and Generation Steps for every seed) | business | AC1 + AC4 |

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| A check-count or work drift (N2 replay, N4 replay) changes the dig path through `OBJECTIVE_STEPS` or `ANALYSIS_NODES` | The harness compares the request check count and every work record; the prototypes already pass (V) |
| A cache keyed by geometry picks up sign- or cage-dependent data (N6) | Key only data derived from units, unitMeta and peers; constraints plans, tech-ineq analyses and combo tables stay per model; parity on Greater-Than and Killer |
| Core changes affect the player | E0 by construction; both quick sets; no new files |
| B1's changed reasons break pinned replay expectations or help examples | Version 2 task updates them explicitly; `help-examples.js` only through its generator in that task |
| Projections from single requests are optimistic | Phase 3 decides; phase 4 exists for cells that still fail |
| Memory growth | WeakMaps tied to models or geometries; one N4 entry |
| Parity harness itself is wrong | It must first reproduce the pinned regression hashes of its corpus seeds (as mine does: 8 of 8) |

**Effect on performance (V/A):** 1.2–4.0x on the measured upper-level requests (phase 1 + B1); about nothing on easy
levels (samurai Easy 1.00x, Killer Hard 1.01x). **Tests:** no test weakened; new unit tests per kernel (pruning soundness,
plan equivalence, reuse invalidation, model derivation equality, B1 gate soundness, tail schedule); hash checks only by
authorized tasks. **Documents:** finder file headers (tech-als "no cache"; tech-fish performance note), `generator/design.md`
(caches, B1, S7), the developer guide (versioning, exchange format, harness), the user guide (history notice, any newly
offered levels), both languages.

## 8. Effort and phasing (task outline for break-tasks)

Sizes as in plan v4 (S 100–300 changed lines, M 300–800, L 800–1,600), code only.

| Id | Task | Size | Depends on | Gate |
|---|---|---|---|---|
| IG5-01 | Parity and timing harness, seed manifest, census mode; reproduces the pinned hashes of its corpus seeds | M | — | self-check |
| IG5-02 | N1 finned-fish pruning + tests | S | 01 | AC1–AC3 |
| IG5-03 | N2 Law of Leftovers plan with exact spend replay + tests | S/M | 01 | AC1–AC3 |
| IG5-04 | N3 ALS-XZ pair phase, `SG.model.peerMatrix`, header text + tests | S/M | 01 | AC1–AC3 |
| IG5-05 | N4 fc → fcL graph and adjacency reuse with check replay + tests | M | 01 | AC1–AC3 |
| IG5-06 | N6 model derivation for Greater-Than signs, geometry-keyed scratch + tests | M | 01 | AC1–AC3 |
| IG5-07 | N5a: profile Killer Hell 2 after 02–06; build the cap prediction only if its constructions still take ≥ 10 % and the cell is over budget, else record "not built" | S | 02–06 | AC1–AC3, or the recorded profile |
| IG5-08 | Phase-1 closure: hash check (authorized), full harness set, profile and timing table, design and guide notes | S | 02–07 | AC4, AC10 |
| IG5-09 | `generatorVersion`, history v2, wire v2, cache key, exports, texts EN/VI, fixtures, guides | M/L | 08 | AC5 |
| IG5-10 | B1 solver hooks and bounded-objective gate + soundness tests | S/M | 09 | AC6 |
| IG5-11 | S7-tail schedule, total ceiling, unknown outcome and reaction + tests | S/M | 09 | AC7 |
| IG5-12 | Version-2 closure: hash check, pinned replay expectations and help examples if changed, quick sets, docs | S | 10, 11 | AC8 |
| IG5-13 | Requalification (owner-authorized) and publication | machine time + S/M docs | 12 | AC9 |
| IG5-14 | Re-profile and costed proposal for phase 4 items | S (analysis) | 13 | owner decision |

One task at a time per repository; 02–07 in that order (largest measured gain first). The design of 09 may be written
while phase 1 runs.

## 9. Questions

**Q-V5-01 (owner): scope and order of plan v5.**
Options: (a) plan v5 as in section 5: phase 1 equal-result kernels with a parity harness and per-task gates, replacing
plan v4's harness repair and F0–F6 round (IG-S-D2, IG-S-D5); S5a, N7 and S6 move to a conditional phase 4 (IG-S-D1 stays
as the policy if S5a is built); (b) keep plan v4's round and S5a first, then add the kernels; (c) Neon's roadmap as written.
Recommendation: (a). Evidence: sections 3.3, 3.4, 5.8; S5a gives nothing to the attempt-1 p50 requests of mega16, sohei,
Greater-Than and Killer.

**Q-V5-02 (supervisor): is B1 a generator-version change under IG-S-Q04?**
B1 keeps every puzzle, rating, exact flag, attempt count and work counter (13 of 13; 0 unsound of 10,007), but some
refused groups are logged as `tooHard` instead of `techniques`, which the Generation Steps show.
Options: (a) yes: B1 ships in generator version 2 after history v2 (IG-S-Q04 unchanged); (b) no: an equal-puzzle change
that may ship in phase 1, with the pinned replay expectations updated by its task. Recommendation: (a), because it keeps
one simple rule ("the dig log of a seed changes only with the version") at the cost of a later delivery inside this
feature. If (b), the owner should confirm, since replay text changes for regenerated seeds.

**Q-V5-03 (owner): OD-S1, the content of generator version 2.**
Options: (a) version 2 = B1 + S7-tail (bounded continuation after restart 50 and a total ceiling): puzzles change only for
seeds whose grid search reaches restart 50 (none of 21,978 MS18c grids; S-AV11 changes and stops timing out); (b) Neon's
B2 in full (Luby from the first restart and jigsaw `restartThreshold` 200): every restarting grid changes, so every jigsaw
puzzle of existing seeds changes and the jigsaw hashes and qualification must be redone; (c) no version 2 (the S-AV11 tail
stays; B1 per Q-V5-02). Recommendation: (a). Evidence: `fullgrid-sav11.json`, census log.

**Q-V5-04 (owner): requalification and offers.**
Options: (a) one complete MS18c-protocol qualification (135 cells, `--jobs=4`) after phase 2, publishing what passes;
(b) only the nine time-hidden cells (cheaper; the merge tool and the protocol's "complete matrix" rule may not allow a
partial publication; the pack author checks); (c) once after phase 1 and again after phase 2. Recommendation: (a) (the
MS18c run took 2.8 hours of wall time on the EPYC host; phases 1–2 should shorten it).

**Q-V5-05 (owner): OD-S3, the Hell 1 route.**
Options: (a) keep Hell 1 hidden in this feature, document the window of Finding 7 and hand any change to the feature that
owns the rating (a later calibration); (b) run the bounded K4 floor diagnostic here first; (c) a priced seed-bank (S9)
plan. Recommendation: (a). Evidence: `hell1-window.txt`; 0 exact of 112 (Q), 117 (MS18c) and 14 (MS18e).

**Q-V5-06 (owner): OD-S2, the anytime result.**
Options: (a) defer S6 (with Neon's B3 refinements) to phase 4 and decide after the requalification shows which timeouts
remain; (b) keep it in phase 2 as in plan v4. Recommendation: (a).

## 10. Evidence index

All paths under `docs/improve-generating/evidence/sa-opus/`. Commands ran from that folder, each through
`. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1; Invoke-Dv3Node -Task 'SA-Opus-<label>'
-NodeArgs @(...)`. Seeds are MS18c request seeds (`ms18c-target-cells.json`, extracted by `extract-seeds.js`).

| File | What it is | Produced by |
|---|---|---|
| `lib/engine.js` | Loader of the 40 engine files (sandbox or main context), puzzle text and hash helpers, `offerLevel` | — |
| `lib/patches.js` | In-memory prototypes `n1`, `n2`, `n3`, `n4`, `n6`, `b1` (combinable as `n1+n2+...`) | — |
| `ladder.js`, `logs/ladder.txt` | Technique order, base cost and v3 weight | `node ladder.js` |
| `profile.js`, `logs/profile-ref.json`, `logs/profile-gt.json` | Per-finder self time, chain build/adjacency split, nishio duplicate, guided-pool makespans, bounded-solve classes, local-search abortable ratings, models, ratings, DFS | `profile.js --label=ref <7 items>`; `--label=gt <2 items>` |
| `b1-profile.js`, `logs/b1-profile.json` | B1 stop point per bounded solve, saved time, soundness counter | `b1-profile.js <7 items>` |
| `ab-run.js`, `ab-compare.js` | E0/E1 parity runner and comparer | — |
| `logs/ab-n1-A.json`, `logs/ab-n1-B.json`, `logs/ab-n1-compare.txt` | Reference vs N1, 13 requests | `ab-run.js --patch=none` and `--patch=n1` |
| `logs/ab-n123-B.json`, `logs/ab-n123-compare.txt` | N1+N2+N3 | `--patch=n1+n2+n3` |
| `logs/ab-n1234-B.json`, `logs/ab-n1234-compare.txt` | N1+N2+N3+N4 | `--patch=n1+n2+n3+n4` |
| `logs/ab-b1-B.json`, `logs/ab-b1-compare-puzzle.txt`, `logs/ab-b1-compare-log.txt` | B1: puzzle-level fields vs dig log and checks | `--patch=b1`; `ab-compare.js ... --fields=...` |
| `logs/ab-n6-A.json`, `logs/ab-n6-B.json`, `logs/ab-n6-compare.txt` | N6 on Greater-Than and controls, 9 requests | `--patch=none` and `--patch=n6` |
| `check-regression.js`, `logs/ab-*-regression-check.txt` | Pinned pairs against `generator/tests/fixtures/regression.js` | `node check-regression.js <B.json>` |
| `plain-time.js`, `logs/plain-p50-*.jsonl`, `logs/plain-p95-n1_n2_n3_n4_n6_b1.jsonl` | Uninstrumented timing (reference, phase 1, phase 1 + B1; p95-rank seeds) | `plain-time.js --patch=... --out=...` |
| `logs/console-transcripts.txt` | Verbatim console lines of the first timing runs (sandbox calibration, first plain round, first p95 round) | — |
| `fullgrid.js`, `logs/fullgrid-sav11.json`, `logs/fullgrid-census-*.json` | S-AV11 attempts under three schedules; restart census of 21,978 MS18c grids in 13 variants | `fullgrid.js sav11 150000`; `fullgrid.js census 3000 <variants>` |
| `hell1-window.js`, `logs/hell1-window.txt` | Finding 7 arithmetic with `SG.difficulty.breakdown` | `node hell1-window.js` |
| `extract-seeds.js`, `ms18c-target-cells.json` | MS18c seeds and times of the target cells, sorted | `node extract-seeds.js` |
