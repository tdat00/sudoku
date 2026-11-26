# Improve generating v5: independent analysis, round 1

Author: SA-Astra. Date: 2026-11-27. Status: independent input to the joint plan, not an implementation approval.

**Evidence convention.** **Verified (V)** means checked against the named source, a frozen record, or the
retained experiment; its stated scope matters. **Assumed (A)** means a recommendation, forecast, unproved
extension, or future acceptance condition, not an observed result. All source line references below are to
`5608985e4e07cb5592518756f086dd2007522cfa`, whose `core`, `generator\js`, and `player` trees have no diff
against `1cfc810c5312950f2a1db1c5a1149069cfcd62c3`. The input audit and v4 plan are retained at `7761da17`.
The request was added at `5608985e`; these two base labels are not competing engine versions.
Source basenames used for readability resolve to the full repository paths in section 10.

## 1. Summary

- **A:** Retarget v5 to the frozen qualification and implement serial, equal-result kernels before pooling.
- **V:** Nine, not "10+", high-observed-hit-rate cells are hidden for time; early-stopped cohorts are not passes.
- **V:** The finned-fish hotspot, repeated Greater-Than model construction, and Jigsaw restart pathology reproduce.
- **V:** Independent N1/N2/N3 prototypes pass 4,394 differential cases, including work, cap and check boundaries.
- **A:** Admit N1, charge-preserving N2, conservative N3, per-call N5, and a geometry-correct N6 design.
- **V:** N4 overstates removable work; capped reuse is forbidden, searches differ, and Nishio checks are coupled.
- **A:** Gate N7/S5a separately; put N8 with B1/S4 under generator version 2, never behind a test-only bypass.
- **V:** B2 is sound as a bounded deterministic search; this one seed does not select Luby over constant 200.
- **V:** Hell 1's arithmetic is restrictive but does not prove impossibility; retain bounded diagnosis.
- **A:** Keep owner gates for the v2 switch, anytime results, pool enablement, measurement cost, and Hell 1's route.

## 2. Understanding of the request

| Kind | Understanding | Status and basis |
|---|---|---|
| Business goal | Deliver valid, unique, canonically exact upper-level puzzles sooner; reduce empty timeout responses and pathological stalls without lowering difficulty or offer standards | **V:** `request-v5.md:5-13`; v4 `plan.md:28-45` |
| Users | Generator users on a server and from `file://`; Player users also consume every changed shared finder through solving and hints | **V:** `docs\architecture.md:5-36,53-60`; `logical-solver.js:1-17` |
| Scope of this round | Check Neon's claims independently, recommend an implementable v5 and its proof gates; do not write production code, tests, guides, or the task pack | **V:** the assignment; only this analyst's two allowed folders were written |
| Compatibility | Preserve canonical rating v3, requiredness, findings/order, intrinsic work definitions, caps and checks; generator versioning does not waive these | **V:** v4 `plan.md:146-159`; `limits-v3.md:3-7,17-35`; IG-S-Q19 at `477cd53` |
| Runtime | Classic scripts on `SG`; no build, npm, SharedArrayBuffer dependency or fetched-WASM requirement; serial file-mode fallback remains | **V:** `AGENTS.md:40-49`; `worker-client.js:122-128`; `docs\architecture.md:38-49` |
| Validation policy | Quick suites only by default; no manual/heavy suite, qualification run, hash update, browser suite, fixture or generated-example rewrite as an incidental developer action | **V:** `AGENTS.md:5-38` |
| Planning assumption | Core optimizations should improve ordinary serial generation and Player hints before optional scheduling work spends more CPU | **A:** recommended priority, supported by the first-attempt and hotspot evidence below |
| Non-goals | No weight/band/technique-order tuning, no larger default attempts, no automatic re-offer, and no Killer Hard/Expert exception | **A:** retain v4's boundaries and S-OD7; do not turn an audit recommendation into an owner decision |

**V:** I read `AGENTS.md` first. Neither `sa-opus` nor `evidence\sa-opus` was read. I did not run a quick,
manual, deep, hash, qualification, soak, performance, or browser suite. The retained Node programs are
bounded analysis experiments, with engine changes in memory only, through `Invoke-Dv3Node`.

## 3. Current state and audit verification

### 3.1 Frozen baseline: replace, do not rescale, v4's checkpoint

**V:** The authoritative GQ record has 135 cells, 4,313 requests, 3,783 exact hits, 503 approximate results,
27 timeouts, 79 offered cells and 56 hidden cells. Its measured source is `0ca29eaeebc295b6` at `ed2fe50c`;
publication is `75b0955e3e356bd1`, a support-list-only change. Node v26.13.0, outer jobs four, host-active
timing and the recorded active-time guard belong to that evidence, not to this experiment's serial clocks.
See `docs\difficulty-rating\qualification.md:45-86` and `record-and-bound.json`.

**V:** Re-reading the raw JSON reproduces every final-MS18c cell value in Neon's section-2 table:

| Cell | Exact / n | p95 ms | Budget ms | Minimum factor to meet this *observed* p95 |
|---|---:|---:|---:|---:|
| mega16/nightmare | 25/25 | 60,754.8719 | 30,000 | 2.0252 |
| sohei/nightmare | 29/30 | 78,814.8750 | 30,000 | 2.6272 |
| jigsaw9/nightmare | 27/27 | 18,067.4613 | 10,000 | 1.8067 |
| greaterThan/nightmare | 13/13 | 46,079.9964 | 10,000 | 4.6080 |
| killer/hell2 | 40/40 | 21,188.5029 | 10,000 | 2.1189 |
| samurai/hell2 | 40/40 | 43,626.5168 | 30,000 | 1.4542 |
| greaterThan/normal | 40/40 | 10,192.4051 | 10,000 | 1.0192 |
| greaterThan/expert | 38/40 | 14,280.3533 | 10,000 | 1.4280 |
| diagonalX/expert | 37/40 | 11,795.9214 | 10,000 | 1.1796 |
| samurai/nightmare | 14/17 | 120,011.5779 | 30,000 | 4.0004, but also two completed misses and one timeout |
| greaterThan/master | 40/40 | 5,952.2994 | 10,000 | Already offered |
| classic9/nightmare | 40/40 | 2,792.0346 | 10,000 | Offered control |
| hyper/nightmare | 40/40 | 8,503.0273 | 10,000 | Offered, limited margin |
| butterfly/nightmare | 40/40 | 16,120.4641 | 30,000 | Offered control |

**V:** Exactly **nine** hidden cells satisfy observed hit rate at least 90% and p95 above their budget.
Thus "10+ cells with 93-100%" is incorrect. Sohei is 96.67%, diagonalX is 92.5%; rounding is not a new
threshold. "Hidden for time" is their recorded reason, not proof that the missing outcomes of 13-, 25-,
27- or 30-request cohorts will meet a 40/100-request hit gate. A pilot or a faster subset cannot restore an offer.
The approximate factors 2.5/3/2/5 in the audit are engineering margins, not the table's exact arithmetic.

**V:** Further targets must remain visible: mega16 Expert 35/40, Jigsaw Expert 30/34, Killer Master 11/14,
Killer Nightmare 18/22, Flower Nightmare 42/50, and Samurai Nightmare 14/17 have availability questions as
well as timing findings. Equal-result changes cannot turn their *completed* misses into hits.
See `qualification.md:128-170`. Greater-Than Master moves from primary target to control.

**V:** MS18d is a different experiment: 3,950 requests on the 79 offered cells, jobs one, its own GP
targets, 74 passing and five numerical misses: mega12 Expert, Sohei Hell 2, Butterfly Hell 2, Wordoku
Expert/Nightmare. Preserve them as controls/remaining findings, not as GQ failures or re-offer candidates.
See `performance-v3.md:13-33,37-56,186-200`. The older `release-v3.md:1-44,164-175` still describes a
then-pending CI gate; it is a historical closure record, not a reason to contradict the supplied merged
`1cfc810c` baseline or claim a new CI/browser result here.

**V:** The 5x-42x comparisons describe different-source recorded timings. They are not controlled
attribution of all added latency to fourteen finders. The grouped-forcing implementation is the backend of
`forcingChain` and `forcingChainLong`, not an additional registered technique named `groupedForcing`
(`tech-chain.js:827-856,1781-1798`). The frozen current profile, not historical ratios, should set priorities.

### 3.2 Independent profile: what reproduced, and what is not invariant

**V:** Eight named MS18c seeds were run natively and with instrumentation. All eight pairs have identical
complete canonical wires after removing `timings`: model, givens, solution, rating, exactness, attempts,
work, dig log, configuration and target. Five of the seven exact requests finish on attempt one.
These are eight samples, not a frequency estimate for all cells.

| Request | Seed | Native ms | Profiled ms | Attempts / default | Exact | Selected profiled shares |
|---|---:|---:|---:|---:|---|---|
| classic9/nightmare | 3781267577 | 830.5512 | 830.2339 | 1/8 | true | finnedSwordfish 12.46%; ALS-XZ 18.64% |
| jigsaw9/nightmare | 3236444067 | 5,349.9837 | 7,510.7022 | 2/8 | true | Leftovers 56.45%, **instrumentation-inflated** |
| greaterThan/nightmare | 743661144 | 13,168.6776 | 13,492.7364 | 1/8 | true | finnedSwordfish 18.53%; ALS-XZ 21.28% |
| greaterThan/nightmare | 676550668 | 36,545.4053 | 37,577.8424 | 3/8 | true | finnedSwordfish 18.25%; ALS-XZ 20.58% |
| mega16/nightmare | 2403627244 | 15,013.8711 | 15,408.2348 | 1/2 | true | finnedSwordfish 36.90%; ALS-XZ 13.16% |
| sohei/nightmare | 4010337793 | 18,628.5291 | 19,189.6908 | 1/2 | true | finnedSwordfish 61.02%; finnedXWing 4.94% |
| killer/hell2 | 2090100668 | 12,125.0790 | 12,227.8722 | 1/8 | true | finnedSwordfish 37.82%; forcingChainLong 17.02% |
| classic9/hell1 | 3777041142 | 12,946.7151 | 13,777.5324 | 8/8 | false | ALS-XZ 21.44%; nishioDeep 16.75% |

**V:** `profile-*-direct.json` contains the exact counts, stage clocks and nested-function clocks. In
particular, Greater-Than creates **1,407** and **24,815** models, direct measured create cost **122.0568**
and **2,137.2431 ms**; Killer Hell 2 creates **115**, **15.4407 ms**. These reproduce Neon's call counts
for those seeds, not its different-machine times or the un-repeated Killer Nightmare 509-call sample.
Killer Hell 2's `extraStructure` is **11,917.5302 / 12,227.8722 ms = 97.46%** of profiled wall time.

**V:** Neon's assertion that per-finder time shares are deterministic invariants is false. Timings depend on
hardware, warmup, GC, contention and instrumentation. Our Jigsaw nested `leftoverChoice` timers visibly
inflate its share; the earlier isolated-VM control also changed the profile substantially. Both raw records
are retained and neither supplies a production speed factor. Attempt counts and work counts are reproducible
for these normally completed requests; a different time guard can censor a request before that count.

**V:** S5a alone cannot accelerate the work of an exact first attempt. It can help a late-hit request such
as Greater-Than seed 676550668, but cannot turn one long first attempt into four independent attempts'
worth of useful progress. The two-attempt size policy is unchanged (`digger.js:615-636,2050-2053`).
"Only solver/finder optimization accelerates Killer" is too strong: model construction, cage operations and
late-attempt scheduling also cost time. Candidate-pool parallelism does not address this sampled request's
dominant cage-search phase (`killer.js:791-921`).

### 3.3 Findings 1-7 and Experiments 1-4: individual verdicts

| Audit claim | Disposition | Verified evidence / remaining assumption |
|---|---|---|
| Finding 1: finned fish dominates important cells | **V: supported**, with sample-specific shares | `tech-fish.js:1050-1137`; the profile above reproduces the hotspot. It is not dominant in every cell |
| Finding 1 / Experiment 2: geometrical pruning can be equal-result | **V: supported for the precisely placed pruning below**; the advertised 16.34x/40-position artifact is not independently attested | Our independent prototype passes 2,600 cases including caps/checks; measured warm factor 4.30-4.33x on a different, specified corpus |
| Finding 2: repeated Leftovers geometry is avoidable | **V: supported** | `tech-subset.js:321-496`; geometry is rebuilt within every call. Our charge-replaying prototype passes 204 cases |
| Experiment 2: Leftovers already has complete 40/40 contract parity | **V: overstated by the audit's own table** | Its row says eliminations only, and its footnote leaves `spendLeftover` accounting to production. Our independent result does not retroactively complete that proof |
| Finding 3: ALS peer lookups/temporary lists cost time | **V: supported; effect unpriced** | `tech-als.js:287-357,400-501`; our conservative peer/mask prototype passes 1,590 cases, with 1.44-1.52x whole-call warm factors |
| Finding 4: same-state duplicates exist | **V: partly supported**, but removable fractions are overstated | Same solver iteration is unchanged after null finders; different windows/guards/searches still do different work. See 3.5 |
| Finding 5: fresh models defeat per-model reuse | **V: supported for repeated construction; unsafe generalization to arbitrary shared shapes** | `greater-than.js:106-123`; `killer.js:407-447,901`; `model.js:180-245`. A fresh model does not literally invalidate all existing WeakMaps; it gets cold entries only in the caches actually used |
| Finding 6 / Experiment 3: fourth Jigsaw grid reaches the unlimited path; short restarts avoid this specimen's stall | **V: reproduced**, not a universal Luby selection or 11,800x measured speedup here | `full-grid.js:241-283`; `restarts.json`; native grid 4 is censored at 3.002 s, its last call has `maxBacktracks: Infinity` |
| Finding 7 / Experiment 4: Hell 1's formula has a narrow remaining-work window | **V: arithmetic supported with qualifications**, impossibility conclusion rejected | `difficulty.js:81-138,251-294,382-410`; exact computations in 3.7 |
| Experiment 1: attempt counts and major hotspots | **V: corroborated on eight of its named requests**, not all eleven or exact timing shares | Native/instrumented equality and retained clocks above; no source or raw results for Neon's micro-prototypes are linked in the audit |
| Combined projection: N1-N6 will certainly rescue named cells; N7 then achieves the shown p95s | **A: unsupported** | One profile is not a cell-tail distribution; optimizations overlap, startup changes, and GT's sign strategy does not run `digGuidedSteps`. No newly offered cell is established |

**V:** The ALS table's "31.1 ms total / 31.4 ms pair" cannot describe one nested timing interval. It may
describe separate runs, but the audit does not identify that protocol. Do not reuse the pair ratio as an
additive whole-request saving.

### 3.4 N1, N2 and N3: the actual equal-result proof boundary

**V — N1.** A complete base combination is charged by `spend(run)` **before** `finnedOf`
(`tech-fish.js:1104-1118`). Cover enumeration makes no budget check and charges no additional unit.
Therefore a necessary-condition rejection *inside* `finnedOf`, after the existing spend, can remove
calculation without changing work or check sites:

1. With `pool < size`, no cover selection exists; with `pool === size`, every candidate is body and no fin
   exists. The new `<=` test is safe.
2. In a valid pattern all candidates outside the selected `size` covers belong to one uniquely owned
   complete fin box. Hence the number of distinct covers in the pool is at most
   `size + coversAvailableInThatBox`. Compute that upper bound from **this model and orientation**, not a
   hard-coded 3x3 box width.
3. For each possible fin box, every cover holding a selected-base candidate outside that box is forced.
   If more than `size` distinct covers are forced for every box, no valid cover combination exists.
   This is a necessary filter only: surviving covers still use the original order and body/target tests.
4. `boxOf === -1`, multi-grid overlaps, Jigsaw regions, partial units, alternate `completeUnits` tables,
   and scratch-mark cleanup must retain the original meanings (`tech-fish.js:169-226,974-1000`).
5. At a work-limit boundary the original spend must still refuse the next base combination before any
   pruning. Moving the pruning outside/before that charge would be incorrect.

**V:** Our independently written, deliberately simple Set-based predicate preserves Findings, full observer
records, check-site sequence, thrown error code and state immutability in **2,600 cases** over **185 real
captured calls plus 14 constructed blank-board calls**. It includes X-Wing and Swordfish, positive findings,
different models/cages/signs, limits 0/1/255/256/257 and each specimen's `work-1/work/work+1`, and injected
budget and cancellation boundaries. There are **890 capped cases and 816 injected failures**, zero
mismatches. These are not an exhaustive proof or the 520 regression run; the structural argument above is
necessary as well. The production implementation should use bounded scratch instead of our Set allocations.

**V — N2.** Static difference sets and peer relationships can be cached, but unit-selection extensions are
charged even when the eventual pair is geometrically useless (`tech-subset.js:445-485`). Cache an ordered
schedule of valid geometry and the exact intervening/trailing **unit-extension charge runs**. Replay those
charges through the unchanged spender, interleaved with the original state-dependent assignment enumeration.
Do not charge a combined total at the start or end. Inconsistent support still declines the whole call;
zero-open choices, incomplete enumeration and the "exact limit but no refused next unit" case stay distinct.

**V:** Our schedule-only prototype, leaving the assignment algorithm unchanged, passes **204 cases** on
12 captured Jigsaw positions (four positive), including **72 capped cases and 96 injected failures**, zero
mismatches. Three tiny warm runs give 8.79/19.38/24.00x: the spread and sub-millisecond new times preclude a
precise advertised multiplier. This establishes feasibility of preserving the missing charge contract.

**A:** N2's production cache is weakly owned by immutable geometry plus the effective completeness table;
it stores ordered units, differences and static side peer masks, never candidate masks/support results.
Use bounded lazily prepared geometry, preserve budget responsiveness, and reset typed-array assignment
storage on all exits. A dense `5^digits` signature array is not an acceptable memory design; retain sparse
signature indexing with bounded flat support slots.

**V — N3.** A peer matrix is a representation of `model.peers`, including cage/extra-unit peers and
excluding self, not of visual coordinates. Digit masks are safe for the supported maximum 16 digits;
board cells are **not** a 32-bit mask (Samurai has 369 cells). Pair charging must precede disjointness and
common-digit rejection exactly as now (`tech-als.js:418-501`). Keep sorted x/z and target order, record
prefixes, and the independent Sue de Coq counter.

**V:** Our modest peer-table/common-digit prefilter, without changing enumeration or its returned record
shape, passes **1,590 cases** on 94 ALS-XZ calls, with **600 capped cases and 744 injected failures**, zero
mismatches. This does **not** test a new scratch-backed enumerator or a new Sue de Coq algorithm. Those
extensions need their own proof, particularly record-cap and partial-prefix behavior.

**V:** The three kernel experiments total **4,394 comparisons**, zero mismatches; no production file was
changed. `parity-fish.json`, `parity-leftovers.json`, `parity-als.json` identify the corpus and outcomes.

**V:** A further three **complete-request** pairs combine these independent N1/N2/N3 prototypes.
Every pair preserves the complete canonical wire excluding timings, the total parent checks, and a
finder-tagged rolling transcript hash of those checks:

| Request / seed | Reference ms | Candidate ms | Wall factor | CPU factor | Parent checks, both arms |
|---|---:|---:|---:|---:|---:|
| sohei/nightmare / 4010337793 | 18,790.9461 | 8,231.2386 | 2.2829 | 2.0978 | 3,834,437 |
| jigsaw9/nightmare / 3236444067 | 5,253.0365 | 3,096.6153 | 1.6964 | 1.6666 | 1,166,462 |
| greaterThan/nightmare / 676550668 | 36,677.0267 | 29,905.3416 | 1.2264 | 1.2234 | 9,288,245 |

**V:** These are one cold pair each, reference first, on fitting seeds. They establish useful
current-source feasibility, **not** a performance gate, complete internal-site proof, population p95, or
520-hash result. In particular, Greater-Than's modest whole-request gain cautions against the audit's
stacked optimistic forecast. See `request-pair-{sohei,jigsaw,greaterSlow}.json`.

### 3.5 N4 and N5: unchanged state does not mean unchanged computation

**V:** `logicalSolver.iterate` calls finders against the same state until one returns a Finding; it then
applies placements/eliminations and starts the ladder again (`logical-solver.js:237-304`). Object identity
survives that mutation. A `stateVersion` must advance after **every** applied Finding, including an
elimination with unchanged `unsolvedCount`. Cross-step reuse based on the object alone is wrong.
The context itself is frozen (`techniques.js:215-234`).

**V:** In our native-equivalent profile all reached `forcingChainLong`/`sueDeCoq` calls in the recorded
pairing see the unchanged arrays of the preceding short-forcing/ALS-XZ call. But:

| Reusable candidate component | What is actually different | Consequence |
|---|---|---|
| Forcing graph and adjacency | Short searches 1..4; long searches 5..12, with different minimum rejection, traversal depth, best-length pruning, work and fallback policy | Reuse a completed graph at most, **never** the short search answer/work as the long answer |
| ALS enumeration | Sue de Coq first spends geometry work, has its own guard and different subsequent phases | Do not transplant ALS-XZ's `used`, `checkedAt`, `capHit`, or remaining allowance |
| Nishio depth 1 | Deep Nishio has an entry check, a finite trial cap, iterative deepening and nested propagation through the inherited budget | A completed depth-1 negative is not permission to skip its check/propagation transcript |

**V:** Sources: `tech-chain.js:827-987,1147-1285,1328-1415,1603-1769`;
`tech-als.js:358-388,512-543,569-599,773-818`; `constraints.js:163-186`.

**V:** The measured whole `forcingChainLong` share is not the graph/adjacency saving. Examples:
classic9 Nightmare **5.06% whole versus 1.86% build+adjacency**; Greater-Than median **13.62% versus
7.48%**; mega16 **6.73% versus 3.96%**. These latter figures remain upper opportunity estimates before
eligibility, replay and cache overhead. In Killer Hell 2, 1,027 long calls comprise **210 construction-work
caps, 775 search-work caps, 40 completed searches and two calls without an observer record**. The latter
are not counted as completed. Reusing the capped outcome, especially as
"no long chain", is forbidden. Completed construction data is not a capped negative, but its replay must
still reproduce the second call's construction charges and its own possible stop.

**V:** On classic9 Hell 1, `nishioDeep` takes **2,307.3407 ms**, but its repeated **top-level depth-1**
trials take **66.0500 ms**, **2.86% of that finder and 0.48% of profiled request time**, not the audit's
whole-finder 14.5% saving. A depth-2 trial is not a duplicate of depth 1. Sue de Coq enumeration is likewise
only part of the call: **1.34%** of the Greater-Than median request, not the whole SDC 4.4% quoted by Neon.

**A — N4 ruling.** Split it:

- N4a: optional same-iteration reuse of **completed, uncapped** graph/adjacency artifacts, with complete
  dependency keys and a replayable check/work transcript. No reuse of an incomplete graph, cached cap,
  parent failure, cancellation, negative window result or the other ID's BFS result.
- N4b: optional completed ALS enumeration only; replay its own entry, unit/check boundaries and prefix
  publication under the recipient's remaining allowance. If the recipient can stop part-way, either
  reconstruct exactly the reference retained prefix at that boundary or take the reference path.
- N4c: **do not implement Nishio reuse in v5's mandatory scope**. The inseparable inherited checks put it
  on the reference path under IG-S-Q19; the measured eligible share is tiny here.
- No cache entry survives a changed step, model, candidate array, effective complete-unit table, or other
  dependency that its artifact actually reads, including construction/enumeration limits. Graph geometry
  is independent of the short/long window; the **search** still runs anew with its own window and allowance.
  Direct finder calls without a solver-owned workspace remain uncached.
- Capture only completed artifacts, keep returned data owned, and bound retention to the active solve
  iteration. Never fast-forward by merely adding `work` or calling one aggregate `check`.

**V — N5.** Construction and adjacency really repeat the same complete-unit occurrence/placed scan
(`tech-chain.js:1211-1234,1340-1360`). Reusing its arrays within a call is lower risk than N4. However,
adjacency's separate tick stream checks every 256 scanned cells and then continues into nodes; removing
the scan without replaying those checks **and its tick remainder** changes the parent guard. Typed
BFS buffers can be reused with capacity control, cleared marks/stamps, overflow handling and cleanup;
public graph/Findings must not alias scratch. Replacing `join(',')` keys must remain collision-free and
preserve node sort/deduplication and edge ordering (`tech-chain.js:1044-1053,1185-1208,1369-1415`).

### 3.6 N6, N7 and N8: important boundary corrections

**V — N6.** Greater-Than's signs do not alter all-different units/peers, so a new model with changed
inequalities can share immutable incidence geometry. But sign propagation data, DFS/constraint active
extensions, fixed state and signs remain model-dependent. `constraints.js:40-119` caches prepared extension
data by model and extension-registry version; replacing that key with "9x9" would be wrong.

**V:** Killer is not the same case. `killer.js:412-419` appends all-different cage units. Changing cages
changes `cellUnits` and peers (`model.js:76-128`), even for a visually identical 9x9 board. Jigsaw layouts,
diagonals, windows and overlap ownership also differ at equal size.

**A:** Introduce an explicit immutable **geometry identity** in shared model construction, not a
variant-name/size/global string cache. A generic model-with-inequalities operation can share verified
geometry and give GT's new models fresh sign-dependent data. Cache peers/roles against full incidence
identity; candidate tables stay state-scoped. Killer may share only proved invariant base components or
cleared capacity-only scratch; changed cage incidence gets a new identity. Do not move all WeakMaps to
one universal shape key. Weak ownership, byte/capacity accounting and 1/2/4-worker memory measurements
are required. One 369-cell byte peer matrix is **136,161 bytes**, before other buffers and worker copies.
The same generic implementation must work for Player-imported models.

**V — N7.** A **single, already formed guided candidate batch** is a plausible independent unit:
`digger.js:833-855` restores each candidate's givens before evaluating the next, uses no candidate RNG,
and does not consult the keeper. The coordinator must own the one shuffle, group order, copied starting
givens, target, symmetry, first-strictly-better reduction, rejection marks and event/statistics merge
(`digger.js:777-876`). The next batch depends on the winner and cannot be launched early.

**A:** This supports an ordered batch evaluator, not the audit's unconditional "100% equal-result,
0% speculative waste" product claim. A cancellation/error/parent budget can discard later candidate work;
serialization, model reconstruction and worker startup are real costs. Preserve local objective and
uniqueness guards; define how parent checks are consumed in canonical order, rather than resetting them
per worker. Direct engine calls with caller-owned budgets must retain the reference behavior. No tests
are disabled to make the pooled path pass.

**V:** Greater-Than uses `digStrategy: 'signs'` and `digSignsSteps`, not this guided pool
(`greater-than.js:212-239,451-467`). Thus the audit's N7 time projections for Greater-Than are unsupported.
Killer's sampled dominant `searchCagesSteps` is also outside the candidate pool. N7 and S5a need consumed-
prefix measurements **after** serial kernels shrink candidate costs; their gains cannot be assumed additive.

**V:** S5a has an additional dependency: the keeper is global across attempts
(`digger.js:2064-2071,2141-2187`); Killer conditionally performs uniqueness work based on `keeper.closer`
(`killer.js:904-917`). Running each attempt with an empty private keeper and merging only its final
puzzle is not yet a full check/event/work-equivalence proof. Pool design must preserve/replay that ordered
interaction or leave the affected strategy serial. RNG fork names alone do not prove independence.

**V — N8.** The quality observation is valid: an above-band complete rating has quality at least 1000,
cannot improve a keeper already below 1000, and cannot satisfy `follows`, which explicitly requires
`next.score < spec.max` (`digger.js:1753-1774,1806-1857`). But early termination removes solver checks,
can change budget/observer outcomes, and cannot be stored as a complete canonical rating.
`rateCounted` and its local shallow counters count an invocation before it runs (`digger.js:1080-1103`).

**A:** Classify N8 as **generatorVersion 2**, a narrowly scoped extension of B1/S4. Preserve proposal and
rating-attempt charges, use an explicit proven-overshoot memo state rather than a fake `rating` or `null`
meaning "cap exhausted", and never apply it to refinement or other places where an above-band puzzle
is a useful starting point. The audit's "disabled under node-budget tests" is rejected outright.

### 3.7 B1-B3, S-AV11 and the Hell 1 bound

**V — B1.** For a fixed initial empty count, nonnegative canonical counts give the valid lower bound
`round(V + P' + 0.25 * P' * log2(1 + (W + w) / P'))`, with **P' = max(P, w)**. Before a finder is called,
it bounds any completion requiring that finder or any later finder only when their weights are all at
least `w` and the state is still unsolved. The frozen registry has that monotone weight order
(`technique-weights.test.js:35-66`; `difficulty.js:251-294`). It must use rating weights, not the logical
solver's legacy base-cost score, and the exact single rounding. No benefit is available for an infinite band.

**V:** `boundedObjective` and Stage A's `techniqueOracle` already reject above-band completed proofs
(`digger.js:292-317,724-747`). Early bound refusal can replace `techniques` by `tooHard` and alter checks:
IG-S-Q04 already requires the generator version. In contrast, GT's `solveWithin` is **not** a score-bounded
oracle: its returned stuck state guides clue reveals, and its sign pass seeks solvability/minimal signs
before later tuning (`greater-than.js:193-200,341-419`). Injecting a score limit there changes the search
path and potentially yield. Do not claim a mere log-only optimization or apply one blanket hook to every call.

**A:** First implement B1/S4 for the genuinely bounded ordinary oracles with a generator-supplied generic
solver progress/stop hook. Keep all canonical rating calls on the unmodified default solver path. Add N8
only at its proved neighbor-rejection call site. Treat GT lookahead as a separate versioned experiment
with explicit reveal-state semantics, sign-minimality, uniqueness and exact-yield gates.

**V — B2 / Experiment 3.** On the exact v1 layout generated by `rng(1111).fork('model')`, independent
`grid#1`..`grid#8` runs reproduce **all seven completed native backtrack counts in the audit**. Grid 4
completes 50 capped restarts, **202,550 backtracks**, then enters an `Infinity` search and is censored by our
3 s guard. This localizes the exceptional fork without waiting 335 s. MS18e measured **335,178.670 ms summed
over five grids**, not a measured grid-4-only duration (`e4a-summary.md:46-57`). Calling the full sum a paired
grid-4 speedup of 11,800x overstates that record.

| Frozen-layout policy | Grid 4 | All eight completed? | Sum failed guesses | Sum elapsed ms |
|---|---|---|---:|---:|
| Existing 4050 then unlimited | Censored at 3,002.1548 ms | No | Not a completed sum | Not comparable |
| Luby 200, total failed-guess ceiling 200,000 | 55.0446 ms; 64 restarts; 38,665 backtracks | Yes, all solutions checked | 87,867 | 142.5300 |
| Constant 200, same total ceiling | 20.9157 ms; 64 restarts; 12,865 backtracks | Yes, all solutions checked | 49,306 | 90.4386 |

**V:** Luby's eight backtrack/restart counts match Neon's exactly. A traced Luby grid 4 produces the same
solution, statistics and **budget-check count** as its untraced twin. The sequence and forks are deterministic;
restarting cannot invent a solution, and a capped failure is unknown, not unsatisfiable. Constant 200 is a
useful control: this seed supports shorter restarts, not Luby's unique superiority.

**A:** Pursue S7's total-work bound with B2 as a candidate schedule under version 2. Size the production
count ceiling on a bounded, declared success/tail corpus; 200,000 is a prototype value, not selected policy.
Keep the fixed-200 control in the Luby pilot and freeze the selected policy before held-out validation.
Count all restart work, retain a finite number of outer retry forks, and distinguish complete unsatisfiability
from unknown. The existing DFS stops on `++backtracks > maxBacktracks`, so account for the refused
restart's extra failed guess. A backtrack limit alone is not a wall-clock guarantee; a total check/node
budget should also cover seeding/propagation. Both traced and untraced searches must follow the same policy.

**V:** Jigsaw's `SOLVE_RESTART = 200` belongs to **layout validation**, under a separate 4,000-node budget
(`jigsaw.js:42-49,602-615`), not to ordinary full-grid generation. Changing global `fullGrid` also affects that
layout-validation caller. Our experiment holds the old layout fixed; a production change must test layout
acceptance, the resulting new layout, and complete request behavior, not just replay its eight grid forks.

**V — B3.** The checkpoint gap is real: ordinary `digLevelSteps` results are uniqueness-checked and rated,
then become `best`; they are not all keeper offers (`digger.js:1461-1511,2148-2165`). The current worker sends
events/done/error but no validated checkpoint (`gen.worker.js:8-38,194-213`). Timeout cannot recover its
private keeper after termination.

**A:** Retain S6 and include ordinary-sample and keeper checkpoints. Under OD-S2 approval, at the guard
choose the best **already received, validated** checkpoint from any worker, with stable origin tie-breaking;
never perform the missing proof after expiry. This is explicitly device-dependent and not the seed's canonical
result. It belongs in the v2 behavior phase, after stored-puzzle history/wire support. Details are in 5.4.

**V — Finding 7 / Experiment 4.** `tier(hell1)` is exactly `['nishioDeep']`. For one deep step and other
weight sum `X`, its unrounded score is
`V + 2600 + 650 * log2(2 + X/2600)`. With positive scores, rounded score `< 3600` requires unrounded
score `< 3599.5`, hence:

`X < 2600 * (2^((3599.5 - V - 2600)/650) - 2)`.

| E | V | One deep step | Largest whole-number X | Largest quarter-point X | Two deep steps | Deep + Nishio + 300 |
|---:|---:|---:|---:|---:|---:|---:|
| 55 | 46.315789... | 3296 | 1984 | 1984.75 | 3677 | 3601 |
| 180 | 65.454545... | 3315 | 1839 | 1839.50 | 3696 | 3621 |
| 250 | 68.965517... | 3319 | 1813 | 1813.25 | 3699 | 3624 |

**V:** The audit's **integer** table is correct. Since weights include 1.25 and 1.5, it is not the exact
continuous/quarter-point bound; `record-and-bound.json` retains the strict bound and both sides of each
integer boundary. These are formula inputs, not constructed puzzles. Two deep steps already score **3630
at E=0**, so can never be Hell 1 under this formula. One deep step plus one Nishio and *300* more points
overshoots at the three stated E values; "plus any minor steps" would be too broad.

**V:** The formula leaves a **nonempty** window for one deep step and limited floor work. It proves neither
that an exact Hell 1 puzzle cannot exist nor that a bank can supply enough distinct roots. The audit reuses
the stale **0/112** checkpoint count: final MS18c real-size Hell 1 is **0/117**, comprising **91 approximate
results and 26 timeouts**, not 117 completed shallow proofs. The separate MS18e mega cohort is 0/14 shallow
fallbacks with different guards (`release-v3.md:103-117`).

**A:** Replace broad blind Hell searching with a small costed K4/F5 diagnosis: canonical floor-stuck,
one-deep candidates; their `E`, weighted prefix/suffix work, cap/unknown status and uniqueness; distinguish
"no candidate reached the tier" from "reached but overshot". Keep the owner-approved bounded-diagnosis
route, not Neon's asserted impossibility and automatic jump to seed bank or rating v4.

## 4. Options and recommendation

| Option | Design | Cost | Risk | User effect | Status |
|---|---|---|---|---|---|
| Keep v4's pool-first sequence | Repair old harness; selective S5a, S6/S7; kernels later | Significant pool machinery before current hot kernels | First-attempt cells remain slow; stale targets | Tail assistance on some late-hit requests, little for the principal first-attempt targets | **A: not recommended** |
| Adopt Neon's roadmap literally | N1-N8 all "equal"; blanket shape cache and capped memo; fixed Luby choice | Large shared-kernel and scheduler rewrite | Violates work/budget/geometry contracts; unsupported yield/p95 promises | Fast when it happens to work, but risk of changed ratings, recipes and warnings | **A: reject** |
| Serial proof-first, versioned search second, selective scheduling last | Narrow N1/N2/N3/N5/N6; migration before changed search; bounded B2/B1/N8/B3; N4/N7 conditional | Small/medium independent kernel tasks plus migration; optional large scheduling tasks | Explicit proof/admission stops; no promise every item passes | Benefits file mode, worker mode and Player; preserves existing puzzles in equal-result phases | **A: recommended** |
| Change rating/calibration or serve a bank now | Different rating feature or content-supply system | Unpriced search/content and migration program | Changes scope/owner decisions; bank supply unproved | Could change difficulty meaning or repeat content | **A: outside this plan without an owner decision** |

**A:** The third option follows the current hotspot evidence while retaining v4's strongest provisions:
intrinsic-contract parity, versioned changed search, no silent offer changes, independent confirmation and
owner decisions. No serial or pooled p95 is promised before its declared gate.

## 5. Proposed plan: components, data, interfaces and compatibility

### 5.1 Disposition of every new audit item

| Item | v5 disposition | Version / proof requirement | Status |
|---|---|---|---|
| N1 | Implement first after frozen no-op/parity harness | Same-result; spend stays before pruning; all geometry and cap/check gates | **A, supported by V in 3.4** |
| N2 | Implement charge-preserving static geometry; then separately justify scratch pooling | Same-result only with interleaved unit/assignment accounting and owned outputs | **A, supported by V** |
| N3 | Implement peer lookup/common-digit representation first; defer broader enumerate/record scratch to measured need | Same-result, record/pair order, caps and both apps; no board-cell bitmask | **A, supported by V** |
| N4 | Split graph/ALS artifact proofs; conditional only; no capped-result or cross-mutation reuse; Nishio stays reference | Same-result or not admitted at all if intrinsic semantics change; a generator bump is not an escape | **A** |
| N5 | Prioritize per-call occurrence reuse with tick replay, then BFS scratch; key representation only after proof | Same-result; node/edge/neighbor order, fallback and observer equality | **A** |
| N6 | Split generic immutable geometry identity + GT reuse from cage-dependent data; no blanket Killer shape cache | Same-result, separate full-incidence/structure/state dependencies; memory gate in both apps | **A** |
| N7 | Conditional guided-batch evaluator plus shared pool, after post-kernel consumed-prefix evidence | Equal-result only if ordered RNG/target/keeper/event/check contracts are proved; otherwise new scoped proposal, not silent v1 | **A** |
| N8 | Move to B1/S4's versioned phase; local-neighbor overshoot only | Version 2; no node-budget-test bypass, no fabricated canonical rating | **A** |
| B1 | Ordinary bounded oracles first; GT and N8 separate bounded experiments | Version 2; canonical default solver unchanged; bound/refusal/yield tests | **A** |
| B2 | Total-work ceiling mandatory; Luby 200 a named Jigsaw candidate, constant 200 its control | Version 2; calibration manifest, unknown/retry protocol, trace parity, all affected callers | **A** |
| B3 | Complete S6's checkpoints from ordinary samples and keeper; all-worker best only as timed output | OD-S2; stored puzzle + explicit provenance; never seed-cache canonical output | **A** |

### 5.2 Disposition of every v4 item

| v4 item | v5 disposition | Status |
|---|---|---|
| `generatorVersion`, history v2, wire v2 | Mandatory; implement while new generation is still version 1; not a speed claim | **A; IG-S-Q01 already confirmed** |
| S5a | Keep selective, do not lead with it; prove global keeper interactions before admission; retain early-hit and serial lanes | **A; IG-S-D1 retained** |
| S6 | Keep and expand to B3's valid ordinary checkpoints; owner decision still needed | **A** |
| S7 | Keep total ceiling/unknown handling; add B2 candidate policies rather than declaring Luby selected by one seed | **A** |
| S4 | Keep conditional, include predictive B1 and narrowly scoped N8; always versioned | **A** |
| K2 | Defer; N1/N2/N3/N5 are lower shared-state risk. Reopen only on post-kernel clone share meeting the existing kernel gate | **A** |
| K4 | Keep a reduced diagnostic, not a production filter. Formula accounting narrows the hypothesis, not a proof of no yield | **A** |
| S5b sample pool | Park pending consumed-prefix evidence and a serial quota reference; N7 is a finer batch mechanism, not proof that samples are independent | **A** |
| S1 frontier dig / S2 early exit | Remain outside mandatory scope. Reopen only for a named final-catalogue target and approved exact-yield/CPU/wall gate | **A** |
| S3 cheap scopes / chain work | Old cheap rewrite remains dropped as a speed claim; narrow new kernels are separately proved, not blanket dirty-scope skipping | **A** |
| S8 stock | Park. Existing cache pre-generation already exists; new stock needs product demand, full identity and revised costs | **A** |
| S9 seed bank | Park pending priced distinct-root feasibility, verification, symmetries/provenance and exhaustion policy; not implied by the Hell bound | **A** |
| S10 WASM | Park behind post-optimization eligible share and kernel gate, with JS/file fallback | **A** |
| K1 negative Nishio cache | Remain parked; model identity is not a candidate-state dependency proof; never cache incomplete negatives | **A** |
| K3 bit-parallel canonical chains | Remain out of this feature if findings/order/units change; belongs to rating owner | **A** |
| K5 Killer cage masks/MRV | Remain dropped as already present; do not budget a duplicate implementation | **A; v4 `plan.md:172-184`** |
| OD-S4 attempt sweep | Not reopened merely because some cells fail; it needs a separate named 81-cell hypothesis and owner decision | **A** |

### 5.3 Provenance and storage before the v2 switch

**V:** Today pipeline wire is v1 and absent exactness becomes false (`pipeline.js:282,318-382`); history
stores recipes, not puzzles (`history.js:23-27,70-129`); cache schema is 3 with its own normalization and
stable key (`cache.js:53,119-150`); JSON exports carry seed/settings but not generator version
(`export.js:145-186`). The export/print history picker regenerates saved entries (`export.js:775-812`).
Changing only the history row click would leave that compatibility bug.

**A:** Define independent integers: generator algorithm version, rating version and each storage/wire
schema version. Use cache schema 4 for the new result representation, retaining rating version 3;
history and generator-result wire are version 2. New v1-generation records get a real
`generatorVersion: 1`, explicit boolean `exact`,
`timed: false`, complete givens/solution/model structure and normalized request provenance. History v2
stores that puzzle; selection **and batch print/export** restore it without regeneration. Do not invent a
producer version for old entries that never recorded one.

**A:** Preserve v1 history as legacy recipes with the existing values and a regeneration notice. Migrate
without deleting the old data before a successful write; keep memory-only operation and quota-error behavior.
Timed snapshots of the same request must not collide with its later canonical result: store snapshot/content
identity in addition to the versioned recipe identity. Versioned cache keys include every effective option;
symbols may retain the cache's existing representation dimension. Unknown future schemas fail explicitly.
Wire v2 validates required own booleans; wire v1 remains an explicit compatibility decoder, not a permissive
interpretation of malformed v2.

**V:** The **generator result wire** is not the public puzzle document's
`format: 'sudoku-generator/v1'`. The Player rejects a changed format version
(`player\js\ui\importer.js:456-468`) and currently strips unfamiliar metadata when building its stored
document (`:645-662`). Merely adding timed/version fields to Generator JSON would therefore lose them
on a Player import/re-share.

**A:** Keep the existing public puzzle format backward compatible with additive validated provenance;
preserve it through the Player importer, storage and re-share path. For a representation that cannot carry
timed provenance, omit a canonical seed-recipe claim rather than exporting a misleading seed. Test old
documents/tokens as well as new canonical/timed documents. This is part of the migration/export task,
not an unrelated new Player feature.

**A:** Stage all changed-search algorithms on the unreleased v2 path and switch the current version once
the selected bundle is frozen. Do not publish several different search algorithms under the same released
version. Stored v2-history snapshots survive the switch; supporting an old generator executable indefinitely
is not required by IG-S-Q01. An old recipe regeneration is explicitly on the current path with the notice.
Schema/provenance fields intentionally change the wire; test those changes separately from search parity.
Keep old wire fixtures readable through the legacy decoder, without regenerating them during an equal-result
kernel task or claiming that wire v1 and v2 are byte-identical.

### 5.4 Anytime result and scheduler contract

**A:** Add a private validated-candidate callback to the generator/pipeline. Invoke it only after the
candidate has a complete canonical rating, matching model/givens/solution and an existing uniqueness
proof/check; checkpoint sources are ordinary completed samples, refinement/local-search keeper improvements,
and valid variant-structure keeper improvements. No partial graph, pending count or incomplete rating qualifies.

**A:** The worker message contains session/task identity, generator/rating versions, normalized request,
stable origin `(attempt, source, ordinal)`, complete puzzle wire, exact flag and quality. Bound transmission
to improvements; clone owned data. The coordinator ignores stale/invalid messages and retains the best
validated received candidate. Break quality ties by the declared canonical-origin order, not arrival order;
ordinary sample/keeper/search priority must be explicit, not inferred from timestamps.

**A:** On the **request-wall** 120 s deadline (IG-S-Q02), latch the result, stop busy workers and return
that snapshot with `timed: true`, or the existing failure if none exists. Cancellation/replacement still
rejects and never becomes a timed success. No new proof is attempted after the deadline and no late
checkpoint can replace the latched answer. Main-thread mode uses the same checkpoint eligibility and
deadline semantics, with its documented non-preemptible-piece limitation.

**A:** `exact` describes intrinsic band/requiredness; `timed` describes provenance. An exact checkpoint can
still be timed and noncanonical for its seed. Always show the time warning; show `difficulty.approximate`
only when not exact and `difficulty.shallow` only when in band but not required. Never write a timed
result to the canonical seed cache or export a seed-only recipe as if it reproduces the snapshot. Sharing
the actual puzzle remains possible with explicit timed provenance; timed outcomes are not new GQ hits.

**A:** Proposed English i18n texts, with matching Vietnamese keys required in implementation:

- `history.legacyRecipe`: "This entry stores an older recipe. Regenerating it may produce a different puzzle."
- `generation.timeLimited`: "Time limit reached. Showing the best validated puzzle found so far."
- `generation.timedProvenance`: "This time-limited result may not be reproduced from its seed."
- `fullGrid.workLimit`: "The search reached its work limit before finding a complete grid."

**A:** Pool capacity remains at most `max(1, min(4, hardwareConcurrency - 1))`, with a safe missing-value
fallback. One application pool, not nested four-worker pools per attempt; background pre-generation must
not secretly multiply it. Jobs have stable attempt/batch/candidate indices, immutable model identities,
bounded buffers, ordered consumption and cancellation/session isolation. File mode/no Worker stays serial.
Do not emit later speculative attempts' Generation Steps into the canonical trace.

### 5.5 Shared-engine cache rules

**A:** A cache design document precedes each implementation: list every read dependency, key, lifetime,
reset/error path, maximum retained bytes and owned return value. Use three distinct layers:

1. Immutable geometry: ordered units, incidence, peer membership and roles; completeness-sensitive data
   also keys the actual effective complete-unit table. Geometry must distinguish overlapping/irregular/cage
   structures, not merely digits/cell count.
2. Capacity-only scratch: may be reused across geometry only when fully reset and never contains a
   live model-dependent answer, stale extension data or externally retained array.
3. Active-solve artifacts: explicit solve/step identity plus all options/dependencies; completed-only,
   invalidated after every applied Finding and discarded on errors/cancellation.

**A:** Keep engine code generic and classic-script based. If a new `core\js` file is warranted, update
both apps' index/test/Node lists, Player help and Generator worker lists in the same task
(`AGENTS.md:40-45`). Prefer adding a narrow helper in existing model/technique files when that avoids an
unnecessary new script-order dependency.

## 6. Acceptance: measurable criteria and verification

All rows below are **A: proposed mandatory acceptance conditions**, not test results already achieved.

| Gate | Criterion | Verification |
|---|---|---|
| Source/no-op | Frozen engine/limits/weights and tool identity; native versus no-op full puzzle, rating, work and trace equality | Small named current-source cases first; fail closed on textual adapter mismatch, never fall back to the old engine |
| Equal-result semantic proof | Same complete Finding objects and order, steps, ratings, targets, keeper result, dig log, work units/observer records, local caps and capHit | Reference/candidate differential harness; original reference reachable in debug/test mode |
| Check boundary | Same check sites in the same order and the same stop prefix, not merely equal totals | Entry, 255/256/257, exact cap and cap+1, 49,999/50,000/50,001; every check ordinal on bounded representative cases; budget, cancellation and unexpected exceptions |
| Incomplete results | No incomplete graph/enumeration/support/negative is reused as complete; owned prefix/finding behavior unchanged | Group work/node caps, ALS record limits 4095/4096/4097, SDC remaining-budget offsets, partial target scans, sticky and transient parent failure tests |
| Geometry/state | No cross-model, cage, sign, variant, completeness, options or step contamination | Alternating equal-sized/different-geometry models; step with only elimination; import/reload; repeated and cancelled calls; both app providers |
| Shared correctness | Existing soundness/order-invariant/independent proof checks remain green | Targeted quick `tech-fish`, `tech-subset`, `tech-als`, `tech-chain`, `model`, `constraints`, `solver`, `logical-solver`, `techniques` in both apps as applicable |
| Generator contract | Canonical rating/requiredness and uniqueness; ordinary/guided/proposal/cage/sign paths unchanged where declared equal | Quick `digger`, `digger-target`, `difficulty-floor`, `technique-weights`, `pipeline`, `steps`, `replay`, `smoke`, `full-grid`; focused new cases only |
| Version/storage | Stored history opens/prints/exports without generation; legacy recipes warn; timed never seed-cached; strict v2/explicit v1 decoding | Quick `history`, `cache`, `export`, `pipeline`, `worker`, `store`, `result-view`, `i18n`, both `help` and `ui-contract` suites |
| Complete quick coverage | Every quick test of both apps for shared changes, none skipped, source-stable disjoint shards | Existing runner/quick manifest and registration-only inventory; no manual or browser suite substituted |
| 520 hashes | All 520 generated puzzle hashes unchanged for equal-result source; frozen reference file itself unchanged | **Explicitly authorized, check-only hash task**, bounded selections and full merge; never `--update-hashes` to make parity pass |
| More than hashes | Canonical rating/trace/check equality independently of the 520 puzzle digests | `perf-helper.js:187-204` hashes givens/solution/structure/symbols, **not ratings, logs or checks**; compare these separately |
| S7/B2 | Finite total work including retries, correct unknown/unsatisfiable distinction; deterministic forks; trace on/off parity | Boundary tests with small injected caps; distribution manifest, S-AV11, ordinary controls and Jigsaw layout-validation caller |
| B1/N8 | Proven lower-bound refusals only; no partial rating accepted; counters and memo states documented; canonical default path identical | Boundary arithmetic, later-technique minimum, uniqueness/requiredness, finite/infinite bands, guard errors, local-neighbor/refinement distinction |
| Anytime | Timeout with checkpoint returns that valid stored puzzle; no checkpoint still fails; cancel/error/late-message behavior correct | Fake-clock worker/main tests, receipt-before-deadline tests, stale session and malformed checkpoint tests; no wall-sensitive sleeps as proof |
| Pool | Same canonical result/keeper/target/work/events at widths 1/2/4; width-one serial not slower | Native/no-op pilot, reordered completions/errors, budgets, cancellation, then frozen held-out paired protocol; mobile held until phone-class evidence |
| Kernel performance | A per-cell request gate, not a microbenchmark or a sum of overlapping shares | Frozen targets/controls, paired ready-wall geometric mean; CPU reference/new geometric mean >=1 on targets, >=0.95 controls; cold wall and CPU totals also reported; this is not S5a's CPU rule |
| Offers | >=36/40 or >=90/100 exact, valid unique outcomes and unchanged GQ time budgets, all outcomes counted | A separately authorized current-source GQ run using its existing jobs-four protocol; no projected/pilot/20-pair re-offer |

**A:** Retain v4's 1.15 ready-wall target factor for admitted medium equal-result kernels and 1.5 for
large/backend work, with >=0.95 kernel controls, as defaults frozen before evaluation. New small-scope
items may have a separately declared threshold at admission, **before** viewing their confirmation outcomes;
do not reinterpret a failed large rewrite as a small item afterwards. Compare each treatment with the same
immediately preceding, frozen generator/quotas/pool, differing only in that treatment, rather than adding
Neon's projected savings or counting pooling twice. N4 must pass eligible-share admission first.

**A:** Keep three protocols distinct:

1. Analysis/pilot timings: named samples, no offer or performance-gate verdict.
2. F2/F5b confirmation: roughly five fitting pilot seeds, then at least 20 independent held-out pairs per
   admitted target/control; outer jobs one, width one versus the frozen chosen width/policy, cold and ready
   definitions predeclared. No-gain pilot cells remain serial; incomplete/censored confirmation is not a pass.
3. Existing GQ offer protocol: jobs four, 40/100 outcomes, serial pipeline. The current qualifier does not
   invoke the UI worker pool. A worker-only offer policy would be a **new owner decision**, not an unnoticed
   change to `qualify.js` or a substitution of F5b statistics.

**A:** Heavy checks and fixture regeneration are explicit task-pack work requiring the corresponding owner
authorization. Equal-result phases never regenerate hashes/help examples/replay fixtures. If version 2 is
approved, one separately reviewed artifact-refresh task runs **after the full selected v2 bundle is frozen**,
lists every permitted artifact, retains old provenance, and explains each changed output. AGENTS.md wins
over stale runner/guide comments suggesting `--all`.

## 7. Risks, mitigations and effects

| Risk | Mitigation / effect | Status |
|---|---|---|
| Pure-result equality hides a cap/check regression | Structural argument plus failure-prefix differential tests; sample hash equality alone cannot admit a kernel | **A, supported by V in 3.4-3.6** |
| Memory/GC grows while CPU falls | Weak geometry identity, one active-step cache, capacity ceilings and clear/ownership tests; measure cold allocation and worker multiplication | **A** |
| Cached geometry silently ignores cages/signs/overlaps | Separate immutable incidence from model-specific arithmetic extensions; never key all caches by board size | **A** |
| Hotspot percentages are treated as transferable constants | Keep raw timings, tool overhead and hardware/protocol; only held-out same-source paired request gates authorize claims | **A** |
| Optimizations are stacked into a fictitious 2x-3x p95 guarantee | Reprofile after each bundle; distinguish representative request from tail, and full-call from reusable subphase | **A** |
| Worker scheduling changes keeper counts or returns completion-order winner | One ordered coordinator and reference budget/keeper semantics; unsupported strategies stay serial | **A** |
| More concurrency worsens phones or startup | Early-hit serial/head-start policy, host CPU including waste, cold/ready measurements; no default/mobile enablement without owner evidence gate | **A** |
| S7 cap throws away solvable layouts or loops forever on retries | Unknown status, finite total retry policy, held-out success-rate controls, preserved complete-unsatisfiable meaning | **A** |
| Lookahead changes GT clue reveals/minimal signs | Isolate GT from ordinary B1; versioned yield/sign/uniqueness checks, never substitute a partial stopped state blindly | **A** |
| History snapshots exhaust storage or print a regenerated puzzle | Preserve the 100-entry upper limit, validate compact wires and measure bytes; keep old persistent data on write failure and memory fallback, not an unapproved smaller retention limit; all consumers restore | **A** |
| Hell 1 diagnosis is replaced by an impossibility claim | Record one-deep weight margin and actual floor/cap outcomes; keep bounded diagnosis and unoffered status | **A** |
| Test/golden updates conceal bugs | No weakening/skipping; read-only 520 comparison for equal phases; explicit v2 artifact task only | **A** |

**A:** Documentation changes belong to implementation: Generator design; both developer guides for versions,
cache ownership, work policies, APIs and exact commands; both user guides for legacy history, timed provenance
and visible behavior; both language packs. Core changes can affect Player help/hints even without UI changes.
Do not edit frozen limit values or retag old MS18c/MS18d evidence; v5 results need their own source/protocol records.

## 8. Effort and phasing: outline for `break-tasks`

**A:** This is the recommended dependency outline, not the task pack itself. S means a bounded one-area
change; M means one cohesive mechanism plus focused tests/documents; L indicates a design/proof spike
that must be split before a Dev receives an implementation task. These are scope estimates, not measured
developer hours, token credits, or permission to launch a measurement campaign. One developer works one
task at a time in this repository.

| ID | Task-sized output | Depends on | Size / stop gate |
|---|---|---|---|
| V5-01 | Freeze source/decision/target matrix; preserve GQ versus GP versus analysis identities; costed repair manifest | Final joint plan | S; unsupported source stops |
| V5-02 | Narrow current-source no-op/differential harness, check-site injection and owned evidence format | 01 | M; no-op mismatch stops; repair old hooks only if consumed |
| V5-03 | Current generator-version field, strict wire v2 and explicit legacy decode; normalized versioned cache keys | 01 | M; generation remains v1, new metadata only |
| V5-04 | History v2 stored snapshot/migration and history selection restore | 03 | M; no regeneration for v2; preserve legacy records/storage failure behavior |
| V5-05 | History-backed batch print/export restoration and timed/version provenance exports; a separate subtask preserves additive provenance through Player import/re-share | 04 | Two S/M tasks; all consumers tested; i18n/guides in step |
| V5-06 | N1 geometric necessary filters after the original spend | 02 | S/M; fish/cap/check/overlap proof gate |
| V5-07 | N2 ordered static geometry schedule with exact charge replay | 02 | M; Leftovers support/cap/check gate |
| V5-08 | N2 bounded assignment scratch only if allocation remains material | 07 profile | S/M conditional; output ownership and no dirty slots |
| V5-09 | N3 peer lookup and common-digit representation, enumeration unchanged | 02, post-06 profile | S/M; ALS record/order/counter gate |
| V5-10 | N5 per-call occurrence reuse with exact adjacency tick replay | 02 | M; grouped graph/observer/parent-stop parity |
| V5-11 | N5 bounded BFS scratch; key-allocation changes only if still justified | 10 | M; independent graph ownership, ordering, cleanup |
| V5-12 | Generic immutable-geometry identity/model derivation API, no changed variant behavior | 02 | M; model/incidence/both-provider tests |
| V5-13 | GT geometry-preserving sign models and correct cache adoption; no blanket Killer alias | 12 | M; GT/cage/sign alternate-model and memory gates |
| V5-14 | Combined equal-result acceptance: both complete quick sets, authorized 520 check-only proof, paired kernel confirmation | 03-05 and selected 06-13 | Validation task; no artifact regeneration; any mismatch blocks |
| V5-15 | Small post-kernel profile/admission report for N4, N7/S5a, B1 and bounded Hell diagnosis | 14 | M evidence; no eligible share => do not build |
| V5-16 | S7 count-distribution/policy calibration, fixed-200/Luby pilot, precise unknown/retry specification | 01, 02 | M evidence; freeze constants and caller scope before coding |
| V5-17 | Version-2 full-grid total work/finite retries and admitted B2 policy, traced and plain | 03-05, 16, OD-S1 | M; shared result policy, layout caller and guard tests |
| V5-18 | Generic optional solver progress/stop hook plus ordinary B1/S4, canonical default untouched | 02, 15, OD-S1 | M; lower-bound/refusal/guard proof |
| V5-19 | N8 local-neighbor proven-overshoot evaluation/memo, only if admitted | 18 | M conditional; counters/shallow allowance/default canonical path tests |
| V5-20 | GT lookahead experiment with explicit reveal/minimal-sign semantics, only if admitted | 13, 18 | M conditional; no exact-yield loss; no blanket solveWithin replacement |
| V5-21 | Validated candidate checkpoints for keeper and ordinary samples; protocol data only | 03-05 | M; no timeout behavior enabled yet |
| V5-22 | S6/B3 coordinator deadline, timed storage/warnings, cancellation and late-message handling | 21, OD-S2 | M; fake-clock worker/main gates |
| V5-23 | N4a graph artifact replay proof, then N4b ALS replay proof if separately admitted | 10-11, 15 | Separate M tasks; no Nishio/capped-result shortcut |
| V5-24 | Serial ordered guided-batch seam and unchanged-result proof; no parallel execution yet | 15 | M conditional; consumes all original candidates/checks in order |
| V5-25 | Shared scheduler protocol/lifecycle and N7 batch dispatch | 24 | L split into transport and dispatch tasks; width invariance |
| V5-26 | S5a ordered attempt/keeper integration for proved strategies only | 15, 25 | L split by extraction and merge; unsupported lanes stay serial |
| V5-27 | Pool pilot freeze then >=20-pair confirmation; phone-class evidence as separately authorized | 25-26 | Validation; no automatic enablement |
| V5-28 | Freeze selected v2 bundle, activate version once; explicitly authorized artifact refresh and changed-cell requalification | Selected 17-22; OD-S1/OD-S2 | Separate activation, artifact and qualification tasks; offers require owner acceptance |

**A:** The mandatory first delivery is 01-07, 09-14, with 08 conditional; that proves and delivers useful
serial work without making a v2/pool decision on the owner's behalf. S7 robustness and provenance-ready
S6 are the next delivery when their owner gates close. Optional tasks are not authorization to spend their
full budget. Any additional unbounded pieces (`secureUniqueness`, GT per-sign solves/counts, Jigsaw layout
build) receive a separately scoped v2 follow-up, not a surprise change inside a finder task.

**A:** Before `break-tasks` calls the pack final, the pack author must turn each admitted experiment's
selection rule and output into a concrete implementation input; developers do not choose limits, cache
eligibility, algorithm winners or offer lists from scratch. A failed gate returns a developer QUESTION,
not a self-approved contract change.

## 9. Questions and decision gates

**V:** IG-S-Q01/Q02 and IG-S-D1-D6 remain recorded owner decisions
(`clarifications.md:13-20,129-139`; full answers at `477cd53`). No supervisor question is needed for the
code/arithmetic corrections above; they are technical findings, not an unresolved SA disagreement.
The following are owner decisions or explicitly later owner gates, not assumed approvals.

### IG5-A-Q01 — staged scope and validation budget

- **Addressee:** owner. **When:** approve v5's scope; price the repaired manifest before campaign runs.
- **Decision:** adopt the serial-proof-first sequence and authorize its separately costed validation tasks,
  rather than Neon's entire N1-N8 "equal" program as one mandatory package?
- **Options:** (a) staged core/migration delivery with conditional pool and versioned work; (b) expanded
  mandatory scheduler/memoization program with its larger proof and device-validation cost; (c) a smaller
  explicitly bounded subset.
- **Recommendation (A):** (a). Preserve the approved reduced-round/stop rules; authorize read-only 520
  verification and later v2 artifact/qualification work explicitly, not via a general quick-test command.
- **Evidence (V):** 3.2-3.6; IG-S-D2/D5; `AGENTS.md:18-38`.
- **Blocked:** final campaign envelope and heavy validation execution, not read-only analysis.

### IG5-A-Q02 — OD-S1, generator version 2

- **Addressee:** owner. **When:** before enabling changed search.
- **Decision:** approve changed seed recipes under version 2 for the admitted S7/B2 and B1/N8 bundle?
- **Options:** (a) yes, after v2-history/wire migration and gates; (b) ship only equal-result kernels and
  postpone changed search; (c) require a maintained legacy generator backend, a larger compatibility scope.
- **Recommendation (A):** (a), no mandatory legacy executable. Store old puzzles; legacy recipes regenerate
  only with the explicit notice; freeze and publish version 2 once.
- **Evidence (V):** `full-grid.js:241-283`; `restarts.json`; `digger.js:724-747,1753-1774`;
  IG-S-Q04/Q07; history/export currently regenerate.
- **Blocked:** v2 activation and its artifact refresh/requalification, not equal-result kernels.

### IG5-A-Q03 — OD-S2, timed fallback including speculative workers

- **Addressee:** owner. **When:** before enabling S6.
- **Decision:** at the request-wall guard return the best already-validated checkpoint from all workers,
  including a later speculative attempt, with explicit timed/noncanonical provenance?
- **Options:** (a) all received validated checkpoints; (b) only the consumed canonical prefix, potentially
  a worse puzzle or none; (c) keep timeout failure.
- **Recommendation (A):** (a), with the receipt/deadline/cancel rules of 5.4. Keep `exact` and `timed`
  independent, no seed-cache insertion and no reproducible-seed claim.
- **Evidence (V):** `digger.js:1247-1280,1461-1511,2148-2187`; `gen.worker.js:8-38`; IG-S-Q13.
- **Blocked:** timed-success behavior only; checkpoint/provenance infrastructure can be prepared.

### IG5-A-Q04 — pool enablement and offer policy

- **Addressee:** owner. **When:** after F2/F5b and the applicable device check; **not ready for enablement now**.
- **Decision:** which measured cells/devices, if any, get the shared pool by default?
- **Options:** (a) selective cells with the frozen early-hit policy and serial/file fallback; (b) opt-in only;
  (c) serial only. Worker-only offer qualification would require an additional explicit protocol decision.
- **Recommendation (A):** retain (a) as the already approved direction, but decide the actual enablement
  list from held-out CPU/cold/ready and phone evidence. Retain the current GQ offer protocol.
- **Evidence (V):** first-attempt profiles; `worker-client.js:122-128`; IG-S-D1/D4/Q26/Q27;
  `qualification.md:29-40` requires complete cohorts and jobs four.
- **Blocked:** default/mobile enablement and any new worker-only offer policy, not kernel work.

### IG5-A-Q05 — Hell 1 route after bounded diagnosis

- **Addressee:** owner. **When:** after the small current-source K4/F5 report; **not an implementation blocker now**.
- **Decision:** continue a named live-search hypothesis, price a distinct-root bank, or request a separate
  rating-calibration feature if diagnosis still shows no usable supply?
- **Options:** (a) remain unoffered with bounded diagnosis only; (b) separately budget a named generator
  hypothesis; (c) price bank feasibility; (d) a separate rating-v4 request.
- **Recommendation (A):** keep (a) now, as IG-S-D3 already chose. Do not infer (c) or (d) from the algebra;
  choose the later route from actual one-deep/floor/cap evidence and its price.
- **Evidence (V):** 3.7; `record-and-bound.json`; final 0/117 is not 117 complete failures, and the formula
  leaves nonzero one-deep headroom.
- **Blocked:** broader Hell search/bank/calibration scope only.

## 10. Evidence index and reproduction

### Source concordance

**V:** Basename citations in the report resolve as follows, at the engine/source commit stated above.

| Area | Full paths and principal line ranges |
|---|---|
| Finned fish | `core\js\engine\tech-fish.js:169-226,677-691,974-1178` |
| Leftovers | `core\js\engine\tech-subset.js:309-496,503-543` |
| ALS / SDC | `core\js\engine\tech-als.js:251-388,400-543,569-599,773-818` |
| Chains / grouped graph | `core\js\engine\tech-chain.js:827-987,995-1053,1147-1415,1603-1769` |
| Solver / context | `core\js\engine\logical-solver.js:237-345`; `core\js\engine\techniques.js:198-234` |
| Model / propagation | `core\js\engine\model.js:76-128,180-245`; `core\js\engine\constraints.js:40-119,163-186` |
| Board sizes | `core\js\engine\classic-model.js:95-103` |
| Digger | `generator\js\engine\digger.js:292-317,615-747,777-876,1080-1123,1247-1280,1461-1555,1753-1857,2050-2187` |
| Rating / full grid | `generator\js\engine\difficulty.js:81-138,251-294,382-435`; `generator\js\engine\full-grid.js:115-170,241-283` |
| Pipeline / worker | `generator\js\engine\pipeline.js:110-128,184-272,282-382`; `generator\js\worker\worker-client.js:122-128`; `generator\js\worker\gen.worker.js:8-38,194-213` |
| Variants | `generator\js\variants\greater-than.js:106-123,193-200,341-419,451-467`; `generator\js\variants\killer.js:407-447,791-921`; `generator\js\variants\jigsaw.js:42-49,602-615,659-709` |
| Persistence / export | `generator\js\ui\history.js:23-27,70-129,147-196`; `generator\js\ui\cache.js:53,119-150`; `generator\js\ui\export.js:145-186,775-812` |
| Public exchange / Player import | `core\js\ui\exchange.js:1-34`; `player\js\ui\importer.js:456-468,622-662,762-778` |
| Weight order / hash scope / loader | `generator\tests\suites\technique-weights.test.js:35-66`; `generator\tests\fixtures\perf-helper.js:187-219`; `generator\tests\node-runner.js:38-80` |
| Frozen records | `docs\difficulty-rating\qualification.md:11-40,45-86,128-170`; `docs\difficulty-v3\limits-v3.md:3-7,17-35`; `docs\difficulty-v3\performance-v3.md:13-56`; `docs\difficulty-v3\release-v3.md:103-117`; `docs\difficulty-v3\evidence\MS18e\e4a-summary.md:46-57` |
| Planning contract / decisions | `docs\improve-generating\plan.md:146-159,388-440,462-500`; `docs\improve-generating\clarifications.md:13-20,129-139`; full answers `477cd53:docs/improve-generating/clarifications.md` |

### New analysis evidence

**V:** All new evidence below is under `docs\improve-generating\evidence\sa-astra`. Models/states are
captures of the specified generated requests, not changes to repository fixtures. The scripts use Node
built-ins and load the engine list from `generator\tests\node-runner.js:38-80`.

| Evidence | Content / limitation |
|---|---|
| `record-and-bound.cjs`, `.json` | Frozen raw-JSON table/count recomputation and direct `SG.difficulty.breakdown` boundary arithmetic |
| `engine-loader.cjs` | Exact source-file list/hash inventory, classic-script loader, strict textual-transform anchors and JSON normalization |
| `profile.cjs`; `profile-{classic,jigsaw,greater,greaterSlow,mega,sohei,killer,hell}-direct.json` | Eight native/instrumented pairs; model counts, inclusive finder/private clocks, same-array checks and grouped observer records |
| `states-*-direct.json` | Exact models, candidate/value arrays and Findings used by the differential experiments |
| `profile-classic.json`, `states-classic.json` | Earlier isolated-VM exploratory control; **excluded from direct-profile and parity corpora**, retained to disclose methodology |
| `kernel-transforms.cjs` | Independent in-memory N1, charge-replaying N2 geometry and conservative N3 implementations; not Neon's unreleased prototype |
| `kernel-parity.cjs`; `parity-fish.json`, `parity-leftovers.json`, `parity-als.json` | 4,394 comparisons with complete observer/check/error/nonmutation equality; warm micro timings, not request/offer gates |
| `restarts.cjs`, `.json` | Frozen Jigsaw layout, all eight native/Luby/constant-200 forks, 3 s censoring and traced-Luby parity |
| `request-pairs.cjs`, `request-pair-*.json` | Additional combined-prototype complete-request parity, one cold pair each; see each record, not a cell-tail claim |
| `initial-runs.txt`, `direct-profiles.txt`, `kernel-and-restart-runs.txt`, `request-pairs.txt` | Shared-lock task receipts, exact PowerShell launch commands and elapsed invocation seconds; child data is in the JSON records |
| `summarize-evidence.cjs`, `evidence-index.json` | File-only recomputation of counts/ratios and lock receipts, plus final file hashes; missing observer records are separate from completed searches; text formatting is normalized to CRLF/no trailing whitespace |

**V:** Commands, from `Q:\git\sudoku` (all generation/kernel timing uses the same shared lock):

```powershell
. .\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
$e = 'docs\improve-generating\evidence\sa-astra'
Invoke-Dv3Node -Task 'SA-Astra-record-bound' -NodeArgs @("$e\record-and-bound.cjs")
Invoke-Dv3Node -Task 'SA-Astra-profile-classic' -NodeArgs @("$e\profile.cjs", 'classic')
foreach ($tag in @('classic','jigsaw','greater','greaterSlow','mega','sohei','killer','hell')) {
  Invoke-Dv3Node -Task "SA-Astra-profile-$tag-direct" -NodeArgs @("$e\profile.cjs", $tag, 'direct')
}
foreach ($kind in @('fish','leftovers','als')) {
  Invoke-Dv3Node -Task "SA-Astra-parity-$kind" -NodeArgs @("$e\kernel-parity.cjs", $kind)
}
Invoke-Dv3Node -Task 'SA-Astra-restarts' -NodeArgs @("$e\restarts.cjs")
foreach ($tag in @('sohei','jigsaw','greaterSlow')) {
  Invoke-Dv3Node -Task "SA-Astra-request-pair-$tag" -NodeArgs @("$e\request-pairs.cjs", $tag)
}
```

**V:** Native source attestation commands:

```powershell
git --no-pager rev-parse HEAD
git --no-pager branch --show-current
git --no-pager diff --stat 1cfc810c -- core generator\js player
git --no-pager status --short -- core generator\js generator\tests player
git --no-pager show 477cd53:docs/improve-generating/clarifications.md
node --version
```

**V:** The observed engine diff and protected-path status are empty; branch is `improve-generating`, HEAD
is `5608985e`, Node v26.13.0 on the 16-logical-processor EPYC host. The frozen qualification JSON hashes
to `b8e546fc0ba5bd1f79f408984bf3bf8f82559305ea6bd63cbe6dc53beff0df04`. The regression file's Git blob at
`1cfc810c` is `442f71de64574b8f1d3d19342cce32ffdb921663`; no hash regeneration or 520-run claim is made.
The shared-slot helper limits each invocation to 540 s; the four launch transcripts total **357.040 s**
of locked Node invocation time, including the disclosed exploratory VM control, below six minutes of
the assignment's approximately 60-minute timed-work allowance. No strict-quiet admission, browser result,
phone result, full qualification, production implementation, commit or push is claimed.
