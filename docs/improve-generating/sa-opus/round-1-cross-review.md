# Improve generating (Sudoku): plan version 5, round 1 cross-review of SA-Astra (SA-Opus)

- **Reviewer:** SA-Opus (claude-opus-5.5). **Date:** 2026-11-27. **Reviewed:** [round-1-analysis.md](../sa-astra/round-1-analysis.md)
  of SA-Astra and `docs/improve-generating/evidence/sa-astra/`. My round-1 analysis is unchanged; corrections are in
  section 4.
- **Labels:** **V** verified (code at `5608985e`, identical engine to `1cfc810c`, or a measurement); **A** assumed or
  projected. Factors are reference time divided by new time.
- **New measurements of this step** (all through `Invoke-Dv3Node`, about 4.5 minutes; files under
  `docs/improve-generating/evidence/sa-opus/`):
  - `fullgrid-compare.js` → `logs/fullgrid-compare-jigsaw9.json`: grid and layout churn of five restart schedules on
    every jigsaw9 MS18c seed (310 seeds x 8 grids).
  - `fullgrid-regression-seeds.js` → `logs/fullgrid-regression-seeds.json`: the same on the 20 regression seeds.
  - `ab-run.js --patch=n1+n2+n3+n4a+n5a` → `logs/ab-n123-4a-5a-B.json`, `logs/ab-n123-4a-5a-compare.txt`: full parity
    of SA-Astra's N4a form plus an exact cap prediction (N5a), 13 requests.
  - `plain-time.js` → `logs/xr-plain-<variant>.jsonl`: uninstrumented timings of N1–N3 with N4, N4a, N5a and N4a+N5a on
    Killer Hell 2 (two seeds), Greater-Than Nightmare and mega16 Nightmare.
  - `lib/patches.js`: new prototypes `n4a` (reuse of completed constructions only) and `n5a` (cap prediction).

## 1. Agreements

| # | Topic | Shared position | Evidence |
|---|---|---|---|
| 1 | Baseline | Replace plan v4's MS07e checkpoint by the frozen MS18c record; **nine** cells, not "10+", are hidden for time with at least 90 % observed hits; early-stopped cohorts are not passes | both 3.1/3.2; `qualification.md` |
| 2 | Order | Serial equal-result kernels before any pool; S5a cannot speed an exact first attempt; first-attempt hits dominate the p50 requests | both profiles (5 of 7 exact samples hit at attempt 1) |
| 3 | N1 | Necessary-condition pruning **inside** `finnedOf`, after the existing `spend` (`tech-fish.js:1104-1118`): `pool <= size`, per-box forced covers computed from the model, original cover order | Astra 2,600 kernel cases incl. caps and injected failures; Opus 13 full requests identical |
| 4 | N2 | A per-geometry ordered schedule of the unit walk, replaying every unit charge one by one through `spendLeftover`, interleaved with the unchanged assignment enumeration; the audit's 40/40 was elimination-only | Astra 204 cases; Opus 13 requests (jigsaw about 2x) |
| 5 | N3 | Pair phase first (peer matrix of `model.peers`, digit masks), enumeration and Sue de Coq unchanged; pair charging stays before the rejections | Astra 1,590 cases; Opus 13 requests |
| 6 | N4 removable work | Only the fcL graph build and adjacency can be reused (Astra: classic9 1.86 %, Greater-Than 7.48 %, mega16 3.96 %; Opus: 2.1, 7.6, 4.2 %); the nishio → nishioDeep duplicate is about 0.5 % (Astra 66 ms, Opus 67 ms of 13 s); a search answer is never shared across windows; a parent-budget-ended construction is never kept | both 3.5 / 3.4 |
| 7 | N6 | Greater-Than sign variants share immutable geometry; sign propagation, constraint extensions and cage data stay per model; Killer is excluded because cage units change incidence (`killer.js:412-419`, V) | both |
| 8 | N7 | At most an ordered evaluator of one formed guided pool, conditional on a profile of the faster engine; Greater-Than's `digSigns` and Killer's cage search are outside it | both |
| 9 | B1 | The bound `round(V + P' + 0.25 P' log2(1 + (W + w)/P'))` with rating weights is sound because the registry is weight-ordered (`technique-weights.test.js:46-66`, V); it applies to the ordinary bounded oracles only, never to Greater-Than's `solveWithin`, whose stuck state chooses the revealed clue (`greater-than.js:355-366, 405-410`, V); it changes refusal reasons, so it ships under generator version 2 (IG-S-Q04); no effect on Hell 2 (open band) | both |
| 10 | S-AV11 | Grid 4 of seed 1111 enters the unlimited search after restart 50; the other seven grids complete with the audit's exact counts | both |
| 11 | Hell 1 | The window arithmetic holds and proves no impossibility; MS18c Hell 1 is 0/117 = 91 approximate results + 26 timeouts | both |
| 12 | Versioning | `generatorVersion`, history v2 and wire v2 before any search change; strict v2 decoding with an explicit v1 decoder; the v2 bundle is frozen and activated once | both |
| 13 | Hashes | 520 hashes cover puzzles only (`perf-helper.js:187-198`); ratings, dig logs and checks are compared separately; the hash check is an explicitly authorized check-only task | both |
| 14 | Parked items | K2 deferred; S5b, S1, S2, S8, S9, S10, K1, K3, K5 as in v4 | both |
| 15 | Neon's method | Time shares are not machine invariants; the "11,800x" compares a five-grid sum with one grid | both |

## 2. Disagreements, with evidence

### 2.1 B2 and S7: 200-based restarts from the first restart, or bounding only the tail

- **SA-Astra:** a total-work ceiling is mandatory; Luby 200 is "a named Jigsaw candidate", constant 200 its control,
  chosen by a calibration pilot (V5-16, V5-17).
- **SA-Opus:** S7-tail: the existing schedule for restarts 0..49 unchanged, a bounded continuation after restart 50
  (`threshold x luby(k)`), plus the total ceiling and the explicit unknown outcome.
- **Evidence (V, new):** on all 2,480 jigsaw9 generation grids of the MS18c seeds (`fullgrid-compare-jigsaw9.json`):

| Schedule | Grids changed | Total grid time | Longest grid |
|---|---:|---:|---:|
| reference (4,050, unlimited from restart 50) | — | 4,125 ms | 87.8 ms |
| S7-tail (`threshold x luby` after restart 50) | **0** (0 %) | 4,085 ms | 87.4 ms |
| Luby with the existing base from restart 0 | 7 (0.3 %) | 4,400 ms | 123.5 ms |
| constant 200 from restart 0 | **491 (19.8 %)** | 766 ms | 8.0 ms |
| Luby 200 from restart 0 | **488 (19.7 %)** | 841 ms | 14.4 ms |

  S7-tail applied to **every** caller, the jigsaw layout check included, changes **0 of 310** layouts. On the 20
  regression seeds the 200-based schedules change grid#1 of **6 seeds** (5, 8, 13, 55, 4181, 6765) and 47 of their
  160 grids, so the pinned jigsaw9 normal and master requests of those six seeds start from another grid: 12 of the 40
  pinned jigsaw9 hashes are expected to change (A: a puzzle returned from attempt 1 is dug from grid#1); S7-tail
  changes 0 of 160 grids (`fullgrid-regression-seeds.json`). Round 1: 0 of 21,978 MS18c grids in 13 variants reach
  restart 50. On S-AV11,
  grid 4 takes 341 ms under S7-tail, 21 ms under constant 200 (Astra) and 54–55 ms under Luby 200 (both).
- **Reading:** the 200-based start saves about 1.35 ms per ordinary grid (3.4 s over 2,480 grids) and changes about
  one jigsaw generation grid in five, with hash regeneration and jigsaw requalification; the tail bound alone fixes
  the only measured pathology and changes nothing else measured.
- **Proposed resolution:** S7-tail plus the total ceiling. SA-Astra's calibration task stays, scoped to the tail
  (Luby multiples against a constant threshold after restart 50) and to sizing the ceiling on the census corpus
  (largest successful grid 61,037 backtracks; S-AV11's bounded grid 4 251,692). If the joint step does not converge,
  this is an SA disagreement for the supervisor before OD-S1 reaches the owner.

### 2.2 N4: reuse of capped constructions, and its phase

- **SA-Astra:** N4a reuses completed, uncapped graphs only; conditional after the post-kernel profile (V5-23).
- **SA-Opus round 1:** replay also constructions ended by their own cap; phase 1.
- **Evidence (V, new):** uninstrumented, one cold run each (`xr-plain-*.jsonl`):

| Request | N1–N3 | + N4 (capped replay) | + N4a (completed only) | + N5a | + N4a + N5a |
|---|---:|---:|---:|---:|---:|
| Killer Hell 2 2090100668 | 8,311 | 6,379 (1.30x) | 6,613 (1.26x) | 7,878 (1.05x) | 6,300 (1.32x) |
| Killer Hell 2 2039473621 (p95 rank) | 14,969 | 11,333 (1.32x) | 11,390 (1.31x) | 14,922 (1.00x) | 11,293 (1.33x) |
| Greater-Than Nightmare 743661144 | 9,366 | 8,472 (1.11x) | 8,476 (1.11x) | 9,363 (1.00x) | 8,468 (1.11x) |
| mega16 Nightmare 2403627244 | 9,372 | 8,826 (1.06x) | 8,939 (1.05x) | 9,479 (0.99x) | 8,873 (1.06x) |

  N1–N3 + N4a + N5a is identical to the reference on all 13 parity requests, including check counts and every
  grouped observer record (`ab-n123-4a-5a-compare.txt`).
- **Resolution:** I adopt N4a and withdraw capped replay (section 4, C1). N4a already passes a 1.10 admission on its
  targets (Killer Hell 2 1.26–1.31x, Greater-Than Nightmare 1.11x after N1–N3), so I propose it as the last phase-1
  kernel, with its admission measurement as the first step of its task, rather than a later conditional item.

### 2.3 N5: mandatory in the first delivery (SA-Astra V5-10, V5-11) or admission-gated

- **Evidence (V):** the adjacency, which contains the repeated occurrence scan, costs 276 ms of 12,287 (2.2 %) in Killer
  Hell 2, 277 ms (2.2 %) in Greater-Than Nightmare, 195 ms (1.3 %) in mega16 and below 1 % in jigsaw, sohei and classic9
  Hell 1 (`profile-ref.json`, `chain.adj:*`); N4a already removes the fcL half. The exact cap prediction N5a gives
  1.00–1.05x (table 2.2). The grouped searches themselves are about 1.6 s (12 %) of Greater-Than Nightmare and about
  0.15 s of Killer Hell 2; the cost of their scratch allocation is unmeasured by either analysis.
- **Resolution:** N5 (occurrence reuse, BFS scratch, key representation) goes behind the same post-phase-1 admission
  profile that SA-Astra sets for N4 and N7 (its own rule "no eligible share ⇒ do not build"); N5a is dropped.

### 2.4 N8: generator version 2 (SA-Astra) or dropped (SA-Opus)

- **Evidence (V):** ratings that N8 could stop (keeper in band, neighbour above the band or unsolved) cost 117.5 ms
  (2.2 %) on jigsaw Nightmare and nothing on classic9 Nightmare (0 of 117 local-search ratings) and classic9 Hell 1
  (0 of 1,132) (`profile-ref.json`, `local`).
- **Resolution:** not in the plan; reopened only if the post-phase-1 profile shows an eligible share that can reach its
  gate on a failing cell, then under version 2 and SA-Astra's conditions (explicit overshoot memo state, counters
  kept, never in refinement). Both analyses already refuse a test-only bypass.

### 2.5 B1: conditional on admission (SA-Astra V5-18 after V5-15) or planned (SA-Opus)

- **Evidence (V):** 0 of 10,007 in-band bounded solves ever reached the stop point (`b1-profile.json`); the saveable
  share is 56 % on mega16 Nightmare, 13–30 % on classic9, jigsaw and sohei Nightmare; the B1 prototype keeps puzzle,
  rating, exact, attempts and work on 13 of 13 requests (`ab-b1-compare-puzzle.txt`); mega16 Nightmare 3.96x stacked
  (`plain-p50-*.jsonl`).
- **Resolution:** B1 is admitted on this evidence; it stays in the version-2 bundle (OD-S1). I accept SA-Astra's
  scope: both ordinary bounded oracles (`boundedObjective` and Stage A's `techniqueOracle`, `digger.js:292-317,
  724-747`), generic solver hooks, canonical rating path untouched.

### 2.6 S6 timing: phase 2 (SA-Astra) or deferred (SA-Opus)

- SA-Astra builds the checkpoint protocol (V5-21) and the deadline coordinator (V5-22) after history/wire v2, gated by
  OD-S2, with B3's checkpoint sources; I proposed to decide after the requalification.
- **Resolution:** I accept SA-Astra's timing (section 4, C6). The benefit is for slow devices, which a desktop
  requalification does not measure (the slowest offered request in MS18c took 66.8 s on the EPYC host); plan v4
  already had S6 in phase 2; it remains subject to OD-S2.

### 2.7 Plan v4's harness repair and staged round (IG-S-D2, IG-S-D5)

- SA-Astra keeps both in narrowed form (V5-01, V5-02, "repair old hooks only if consumed", F2/F5b for a pool); I
  proposed to replace them. Proposed common reading, which changes no owner decision:

| v4 element | v5 realisation |
|---|---|
| IG-S-D2 narrowed repair | The new current-source differential harness (native and no-op parity, no fallback to the old engine); the phase-0 adapters are repaired only if an admitted pool item consumes them |
| F0 source and capability | Source attestation inside the harness task |
| F1 baseline | Done: both analyses re-derived the targets from the MS18c record |
| F2, F5b pool pilot and confirmation | Only if S5a or N7 is admitted |
| F3 profiles | The post-phase-1 admission profile |
| F4 full-grid tail | Done: census of 21,978 grids, S-AV11 localized, churn table 2.1 |
| F5 floor diagnostic | The small bounded Hell 1 diagnosis of IG-S-D3 |
| F6 admitted prototypes | The admitted kernels, each with its parity and timing gate |

### 2.8 Smaller differences

- **N6 evidence:** SA-Astra prices model creation on Greater-Than Nightmare (0.9 % and 5.7 % of its two requests). The
  decisive cells are Greater-Than **Normal and Expert**, where model creation is 43–51 % and DFS counts 29–34 % of the
  p95-rank request; my N6 prototype gives 2.05–2.61x there with full parity (`profile-gt.json`, `ab-n6-compare.txt`,
  `plain-p50-*.jsonl`). Same design, higher priority.
- **Version field timing:** SA-Astra places it in the first delivery; I placed it in phase 2a. I accept phase 1
  (section 4, C4).
- **Request factors:** SA-Astra's combined N1–N3 pairs (sohei 2.28x, jigsaw 1.70x, Greater-Than slow seed 1.23x) and
  mine (sohei 2.20x, jigsaw 2.16x, Greater-Than p50 seed 1.32x, instrumented) agree except jigsaw; both are single cold
  pairs, and implementation efficiency (SA-Astra's deliberately simple Set-based predicates) can explain the gap. Not a
  disagreement of substance; the gates of the tasks decide.

## 3. Errors found in SA-Astra's analysis

| # | Statement | Error | Evidence |
|---|---|---|---|
| E1 | 5.1 and 3.7: B2 pursued with "Luby 200 a named Jigsaw candidate, constant 200 its control" | The churn of a 200-based start is not considered: about 20 % of jigsaw generation grids and grid#1 of 6 of the 20 regression seeds change, for about 1.35 ms per grid; the tail-only alternative, which changes none, is not evaluated | 2.1; `fullgrid-compare-jigsaw9.json`, `fullgrid-regression-seeds.json` |
| E2 | IG5-A-Q02 asks the owner to approve "the admitted S7/B2 and B1/N8 bundle" | It does not tell the owner which puzzles change: B1 and N8 keep the puzzle unless a check-counted quota or the budget then ends differently (B1 kept the puzzle on 13 of 13 measured requests), while a 200-based B2 changes about one jigsaw generation grid in five, with 12 pinned jigsaw hashes expected to change | 2.1, 2.5 |
| E3 | 8: N5 (V5-10, V5-11) in the mandatory first delivery while N4 and N7 wait for admission | Inconsistent with its own admission rule: the measured N5 shares are at most 2.2 %, while N4a gives 1.26–1.31x on Killer Hell 2 | 2.2, 2.3 |
| E4 | 3.2 and 3.6: Greater-Than model churn priced on Nightmare only | Misses Greater-Than Normal and Expert, where model creation dominates (43–51 %) and N6 is worth 2.05–2.61x; two of the nine target cells depend on it | 2.8 |
| E5 | 5.1: B1 conditional on a later admission profile | B1 already has the evidence an admission needs (0 unsound of 10,007; up to 56 % of a request); leaving it conditional delays the largest lever for mega16 Nightmare | 2.5 |
| E6 | 5.1: N8 kept as versioned conditional work | No eligible share was measured; mine is at most 2.2 % | 2.4 |
| E7 | 3.7: the MS18e 335,178.670 ms is "not a measured grid-4-only duration" and the 11,800x "overstates that record" | Formally true, but grids 1–3 and 5 of the same request take 361 ms together on this machine, so at least 99.8 % of the sum is grid 4; the magnitude stands | `fullgrid-sav11.json` |

No error was found in SA-Astra's code citations that I checked: `export.js:775-805` (batch print and export regenerate
history entries), `importer.js:456-468` (another `format` is rejected) and `:644-663` (only listed fields are stored),
`killer.js:407-419, 907-914`, `gen.worker.js:194-212` (no checkpoint message), `greater-than.js:355-366, 405-410`,
`technique-weights.test.js:46-66`, `dfs-solver.js:164-168`.

## 4. Corrections to my own analysis

| # | My round-1 statement | Correction |
|---|---|---|
| C1 | 5.1 "technical rule": replay a construction ended by its own cap; 5.3 N4 keyed on model, limits and state content | Withdrawn. N4 becomes N4a: completed constructions only (same gain, 2.2). Key also on the solver's `ctx` (one solve), so direct finder calls stay uncached; record the work value at each replayed check so that a parent stop at check k gives the same observer record |
| C2 | 5.2 and 5.8: "424 incomplete constructions, 3.96 s"; Killer Hell 2 "needs N5a or more" | The 3.96 s is the build time of **all** constructions (2,020 + 1,942 ms), not of the 424 incomplete ones; N5a gives 1.00–1.05x and is dropped. Killer Hell 2 stays over budget (11.3 s at its p95 rank with N1–N3 + N4a + N5a) |
| C3 | 4 (option B) and Q-V5-03 (b): a 200-based B2 changes "every jigsaw puzzle" | About one jigsaw generation grid in five (491 of 2,480) and grid#1 of 6 of the 20 regression seeds |
| C4 | 5.4 and 8: version field, history v2, wire v2 in phase 2a; "the pack author checks" the exchange format | Move to phase 1, as IG-S-Q01 says ("ship in phase 1, before the search changes"). Scope it with SA-Astra's findings: batch print and export regenerate history entries (`export.js:775-805`); the Player rejects another format and keeps only listed fields (`importer.js:456-468, 644-663`). Keep `sudoku-generator/v1` with additive, validated provenance preserved through import and re-share; split into two or three tasks (SA-Astra V5-03 to V5-05) |
| C5 | 9 Q-V5-05: keep Hell 1 hidden without the diagnosis | IG-S-D3 (bounded diagnosis) is an owner decision in force; keep a small, test-side diagnosis late in the plan; the route question waits for its result |
| C6 | 5.5 and Q-V5-06: defer S6 | S6 with B3's checkpoint sources in phase 2 after history/wire v2, if OD-S2 is approved (2.6) |
| C7 | 5.6 and AC1: E0 compares the request check total and per-call work records | Add SA-Astra's finder-tagged, ordered check transcript and its boundary injections (limits 255/256/257, cap and cap + 1, injected budget and cancellation failures); the total alone does not prove the order |
| C8 | 5.3 N6: key geometry scratch by the shared units array | Use an explicit immutable geometry identity created by model construction and shared by the sign-variant derivation (SA-Astra 5.5); same effect, safer for Player-imported models |
| C9 | 9 Q-V5-02 to the supervisor (is B1 a version change?) | Withdrawn: both analyses read IG-S-Q04 the same way (version 2) |
| C10 | 2.4 B1 "the boundedObjective only" | Include Stage A's `techniqueOracle` as well (both are ordinary bounded oracles); state why Greater-Than is excluded (its stuck state steers reveals) |

## 5. Merged question list

**Kept or merged (owner).**

**MQ-1 (owner): scope, order and the mapping of IG-S-D2/D5.** Merges SA-Opus Q-V5-01 and SA-Astra IG5-A-Q01.
- Options: (a) phase 1 = harness, N1, N2, N3, N6, version field/history v2/wire v2/export and import provenance, N4a
  (admission-gated), closure with an authorized 520 check; then the version-2 bundle; N5, N7, N8, S5a only through the
  post-phase-1 admission profile; IG-S-D2/D5 realised by the mapping of 2.7; (b) plan v4's order (round, then S5a);
  (c) Neon's roadmap as written.
- Recommendation: (a). Evidence: 2.1–2.8; both analyses' profiles and parity runs.

**MQ-2 (owner): OD-S1, the content of generator version 2.** Merges Q-V5-03 and IG5-A-Q02.
- Options: (a) B1 + S7-tail with the total ceiling: B1 changes dig logs and check counts (6 and 10 of 13 measured
  requests) but none of their puzzles, ratings or attempts; S7-tail changes puzzles only for requests whose grid
  search reaches restart 50 (0 of 21,978 MS18c grids, 0 of 310 jigsaw layouts, 0 of 160 regression-seed grids;
  S-AV11 stops timing out);
  (b) B1 + S7 with a 200-based restart schedule for jigsaw (Luby or constant): about 20 % of jigsaw generation grids
  change, with 12 of the 40 pinned jigsaw hashes expected to change, jigsaw cells requalified; (c) no version 2.
- Recommendation: (a) (SA-Opus); SA-Astra's round-1 position was (b) with a calibration pilot. If the joint step does
  not agree, the supervisor first rules on the SA disagreement.

**MQ-3 (owner): OD-S2, the anytime result.** Merges Q-V5-06 and IG5-A-Q03.
- Options: (a) yes: at the 120 s request guard return the best already validated checkpoint (ordinary samples and
  keeper, any worker if a pool exists), stored with `timed: true`, never cached or exported as the seed's result; built
  in phase 2 after history/wire v2; (b) decide after the requalification; (c) keep the timeout failure.
- Recommendation: (a) (both, after correction C6).

**MQ-4 (owner): requalification and offers.** Kept from Q-V5-04; SA-Astra's V5-28 covers the same step.
- Options: (a) one complete MS18c-protocol run (135 cells, `--jobs=4`) after the version-2 bundle, publishing what
  passes; (b) only the time-hidden cells, if the protocol and the merge tool allow a partial publication; (c) after
  phase 1 and again after version 2.
- Recommendation: (a): phase 1 keeps every puzzle and the version-2 bundle (a) changed none of the measured ones, so
  mainly times move, and the protocol needs complete cohorts.

**Later owner gates, not questions now (from SA-Astra).**
- Pool enablement (IG5-A-Q04): only if S5a or N7 is admitted, after their pilot and confirmation and a phone-class
  check.
- Hell 1 route (IG5-A-Q05): after the bounded diagnosis of IG-S-D3; replaces my Q-V5-05.

**Withdrawn.** Q-V5-02 (supervisor; agreement on IG-S-Q04); Q-V5-05 (superseded by IG-S-D3 and the later gate);
Q-V5-06 (merged into MQ-3).

**Supervisor.** None now. One conditional item: if the joint step keeps the B2 / S7-tail disagreement of 2.1, the
supervisor rules on it before MQ-2 goes to the owner.
