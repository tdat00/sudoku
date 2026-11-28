# Improve generating v5: SA-Astra cross-review of SA-Opus, round 1

Author: SA-Astra. Date: 2026-11-27. Status: input to the joint report, not a final-plan sign-off.

**Scope.** I reviewed `sa-opus\round-1-analysis.md`, its cited scripts/results, the relevant current source,
and the recorded decisions. Production remains identical to `1cfc810c` at branch HEAD `5608985e`.
Neither production/tests nor my original analysis was changed. That analysis retains SHA-256
`289068f204e97ee07d96cd595df7af66a0de970f12745f2baf98adb220bb5f49`.

**Labels.** **V** = verified from the stated code/record or the new experiment, with that scope;
**A** = recommendation or unproved extension. `Opus:<line>` below means
`docs\improve-generating\sa-opus\round-1-analysis.md:<line>`. New evidence paths are under
`docs\improve-generating\evidence\sa-astra\`; Opus evidence is explicitly identified.
Unqualified `tech-*.js` and `model.js` mean `core\js\engine\`; `digger.js` and `difficulty.js` mean
`generator\js\engine\`; named variant scripts mean `generator\js\variants\`. Planning documents are in
`docs\improve-generating\`; `qualification.md` is `docs\difficulty-rating\qualification.md`, and
`technique-weights.test.js` is in `generator\tests\suites\`.

**Overall assessment (A).** Agree with the serial-first direction, adopt Opus's tail-only S7 priority,
and promote N6 on Greater-Than Normal/Expert. Do not admit the current N4 replay as E0: an independent
guard-boundary counterexample fails it even when the cached construction completed. Preserve staged proof
and owner gates, keep B1 versioned without another supervisor question, and decide S6/Hell scope explicitly.

## 1. Agreements

| Topic | Agreement and verification | Status |
|---|---|---|
| Current targets | Replace the MS07e checkpoint with the final GQ record. Nine cells have observed hit rate >=90% and fail time; incomplete cohorts are not qualification passes. Greater-Than Master is now a control | **V:** `qualification.md:45-86,128-170`; `cross-records.json` |
| Serial before workers | N1/N2/N3/N6 address measured serial cost. First-attempt exact requests cannot be accelerated by merely distributing later attempts. S5a can still help multi-attempt tails | **V:** `digger.js:2050-2187`; both analyses' profiles. **A:** shared priority |
| N1 | Reject only impossible fin geometries inside `finnedOf`, leaving `spend` before the complete base combination. Keep cover order, single-owner semantics and scratch cleanup | **V:** `core\js\engine\tech-fish.js:974-1118`; Opus `lib\patches.js:14-48`; my 2,600 differential cases |
| N2 | A model/completeness geometry plan with interleaved unit-charge runs and trailing charges is a viable equal-result design; do not skip its original spender or assignment-prefix semantics | **V:** `tech-subset.js:309-318,430-496`; both independently built charge-replaying prototypes |
| N3 | Peer membership and digit-mask representation are useful low-risk targets; broader ALS/SDC enumeration changes are not automatically included | **V:** `tech-als.js:400-501`. **A:** accept after the public-record-shape correction in section 3 |
| N6 retargeting | Greater-Than Normal and Expert are more compelling targets than model-creation cost alone on Nightmare. Sign models may share proved immutable incidence; sign/constraint preparation stays model-dependent | **V:** `greater-than.js:106-123`; `model.js:180-245`; new independent Normal pair below |
| N4's actual duplication | Only construction/adjacency, not the long BFS, is duplicated. Nishio's repeated depth-1 portion is about 0.5% on the measured Hell 1 request; ALS/SDC guards differ | **V:** `tech-chain.js:827-987,1600-1769`; both profiles. **A:** no Nishio-cache task in the mandatory scope |
| B1 scope and version | Predictive refusal in the ordinary bounded objective is sound under its stated weight-order conditions and is a generator-version change | **V:** `digger.js:724-747`; `difficulty.js:251-294`; `technique-weights.test.js:35-66`; IG-S-Q04 |
| N8 | It should not be a mandatory v5 item on the current small-share evidence. If later admitted, it remains versioned; no test-only node-budget bypass | **A:** park rather than declare the optimization universally worthless |
| N7/S5a | Conditional late scheduling work, after the faster serial engine has been profiled, is a reasonable placement. Preserve ordered target/RNG/keeper/event/guard semantics, not just puzzle hashes | **V:** `digger.js:777-876,2064-2187`; `killer.js:904-917`. **A:** same result as my conditional placement, not a substantive phase-number disagreement |
| S7-tail | Preserve internal attempts 0..49 and replace the unbounded continuation. This addresses the demonstrated pathology with less search disruption than early Luby/200 | **V:** independent census and S-AV11 checks below. **A:** adopt as the preferred v5 design |
| Canonical rating and validation | No rating-version/weight/band/requiredness relaxation, no automatic re-offer, and no incidental heavy run or artifact regeneration | **V:** v4 `plan.md:146-159`; `AGENTS.md:18-38`; frozen limits and S-OD7 |

### 1.1 Recorded A/B evidence is real, but has a narrower scope than the proposed gate

**V:** I independently re-compared the saved row sets and their fields, without running generation:

| Recorded comparison | Rows in each arm | Missing/duplicate keys | Differences in the fields recorded/selected |
|---|---:|---:|---:|
| Native / N1 | 13 | 0 | 0 |
| Native / N1+N2+N3 | 13 | 0 | 0 |
| Native / N1+N2+N3+N4 | 13 | 0 | 0 |
| Native / N6 | 9 | 0 | 0 |
| Native / B1, its selected puzzle-level fields | 13 | 0 | 0 |

**V:** Opus's B1 profile records **10,007 in-band bounded solves and zero would-cut cases**, over seven
requests. This is a useful check of the proposed bound, not an exhaustive soundness proof or 10,007
independently generated, canonically exact puzzles. The nominal N4 comparisons are not invalidated by the
new counterexample: they passed on their unbounded-parent inputs. They simply do not cover the required
guard-boundary contract. Evidence: `cross-records.json`; Opus `ab-run.js:95-116`,
`b1-profile.js:8-66`.

### 1.2 N6: an independent Normal request confirms the new target

**V:** On Greater-Than Normal seed **2999932227**, Opus's N6 alone gave:

| Quantity | Native | N6 |
|---|---:|---:|
| Wall time | 9,480.4016 ms | 3,263.2973 ms |
| `SG.model.create` calls | 57,667 | 1 |
| Parent checks | 1,248,403 | 1,248,403 |

**V:** The complete canonical wire excluding timings, including model, rating, work and dig log, is equal.
The single observed factor is **2.9052x**, not a cell-p95 or browser claim. This corroborates the direction
of Opus's recorded 2.43x Normal / 2.05x Expert pairs, rather than requiring identical single-run timings.
Evidence: `cross-n6-normal.json`, command `cross-review-probes.cjs n6`.

**A:** Keep N6 scoped to trusted immutable-geometry derivation. A shared `units` object can be a sufficient
identity **only if** equal identity guarantees equal digits, cell count, incidence, metadata/partial flags
and peers. The current model factory copies units; the proposed sign derivation must preserve that invariant.
Do not generalize it into a size/variant key. The DFS workspace has mutable `model`, budget and state
buffers (`core\js\engine\dfs-solver.js:26-76`), so sharing it also needs an explicit lease/non-reentrancy
contract; immutable geometry sharing alone does not prove scratch sharing safe. These are implementation
proof obligations, not a demonstrated failure of the measured N6 requests.

### 1.3 B2: the stronger evidence supports tail-only S7

**V:** Opus's census counts reconcile with all **3,969 MS18c request seeds in its thirteen variants**:
each recorded count equals request seeds times the board's default attempt count, totaling **21,978**.
These are **potential grid forks**, including attempts a successful request would never consume; they
are not the actual number of grids generated by qualification. Classic4/classic6 are outside this census.

**V:** I then independently ran **all 21,978 reference/tail-treatment pairs**, also independently building
both models for each seed. The treatment preserves attempts 0..49, then uses threshold-scaled Luby and a
candidate total failed-guess ceiling of 2,500,000:

- **3,969/3,969 model pairs equal**, including Jigsaw layout construction.
- **21,978/21,978 full solutions, full-grid statistics and parent-check counts equal**.
- Every full solution passed `SG.model.isSolution`.
- Maximum backtracks **61,037**, maximum internal searches **16**, matching Opus's maxima; no tail reached.
- Jigsaw contributes **2,480** pairs; its maximum restarts is **15**.
- No truncation, timeout, skipped pair or mismatch; the thirteen per-variant aggregate SHA-256 pairs agree.

**V:** `cross-census.json` retains the full digest/statistics checks; `cross-fullgrid-census.cjs` fails on
any missing pair, censoring or mismatch. This closes the original census's reference-only/full-grid-prefix
measurement limitation. It is not a puzzle-generation qualification or a proof over all seeds/options.

**V:** I also checked the exceptional seed **jigsaw9 / Expert / 1111**:

| Check | Result |
|---|---|
| Non-tail forks 1,2,3,5,6,7,8 | Full solution hashes, statistics and check counts equal |
| Tail fork 4 | 338.9872 ms; 58 searches, 57 restarts, **251,692** backtracks; valid full solution |
| Traced/untraced tail fork 4 | Same full solution, statistics and checks |
| Complete pipeline with tail policy only | **6,384.7668 ms**, exact Expert, score **979**, **5 attempts**, no warnings |
| Independent result checks | DFS count **1**; canonical rerating equal; native layout unchanged |
| Additional archived-puzzle check | **6,429.1729 ms**; givens/solution digest matches the archived MS18e result exactly |

**V:** The common archived/current puzzle digest is
`ce02aeaf5d2fdefa47df447f2b8f7057b5816607e9acf0140f8cb15c39550a2e`.
Its definition is `profile-s-av11.cjs:92`; the archive is
`docs\difficulty-v3\evidence\MS18e\profile\s-av11\record-1.json:145-158`.
Only the selected puzzle equality is claimed: attempt 4's ratings change from **215** in the archive
to **43** in the tail run. Thus internal work/path changes even though the final puzzle is the same.
The historical 342-second run was not repeated, and no controlled historical speed factor is asserted.

**A:** Adopt the tail-only direction. A literal 2.5-million backtrack cap is still a proposed policy,
not a statistically selected universal bound. Define its unit, account for `> maxBacktracks`, bound all
outer retries, preserve the complete-unsatisfiable/unknown distinction, and keep the request-wall backstop.
An injected small cap must test the actual unknown/retry path before implementation is accepted.
For the currently registered defaults, the largest threshold is `369*50 = 18,450` (Mega thresholds are
300/400); the first fifty bounded searches use at most `50*(18,450+1) = 922,550` failed guesses.
Consequently this candidate cap cannot cut that prefix. An explicit threshold/restart override needs its
own argument; do not silently extend the default-policy claim to arbitrary caller options.

## 2. Disagreements, with evidence

### CR-A-01 — N4 cannot be admitted as E0 on check counts alone

**V:** Opus's E0 definition reduces the requirement to check counts (`Opus:186-193,251-255`).
The prototype replays `built.checks` by calling `ctx.check()` in a loop **before** assigning
`g.construction`, outside `buildGraph`'s error handler
(`evidence\sa-opus\lib\patches.js:219-235`). The reference catches a parent-budget error inside
`buildGraph`, returns the **work prefix reached**, and marks the graph incomplete:
`core\js\engine\tech-chain.js:1272-1286,1663-1682,1720-1768`.

**V:** Independent counterexample, entirely in memory:

1. Use a blank classic4 model/state.
2. Prime `forcingChain` normally. Its construction completes with **2,144 work units and 10 checks**.
3. Call `forcingChainLong` on the same model/state/completeness table, but fail the parent at the named
   check ordinal with `budget.exceeded`.

| Stop ordinal | Reference construction work / graph | Cached replay construction work / graph |
|---:|---|---|
| 1 | 0 / incomplete | 0 / skipped |
| 2 | 0 / incomplete | 0 / skipped |
| 3 | **256 / incomplete** | **0 / skipped** |
| 4 | **512 / incomplete** | **0 / skipped** |
| No stop | 2,144 / complete; total finder work 6,112 | Same |

**V:** All four stopped cases differ in the published work/phase record. Both return null; this
counterexample is **not** a demonstrated unsound elimination. It is a direct failure of the mandatory E0
work/check-boundary contract. A parent check that stays spent follows the same first-stop path here;
transient failures are not permission to publish a different prefix.
Evidence: `cross-contracts.json`, `cross-review-probes.cjs contracts`.
The same counterexamples were reproduced after pinning the selected prototype dictionaries in
`cross-opus-patch-input.json`; see `cross-contracts-pinned.json`.

**V:** The prototype also deliberately stores a locally capped result:
`workLimit: 1` produces `{complete:false, capHit:'work'}` and the second call increments its cache-hit
count. It preserves those flags on a successful replay; I am **not** claiming that it relabels the cap as
a completed negative. Nevertheless, this round's assignment forbids capped-result reuse. The analysis's
unilateral technical rule at `Opus:191-194` does not relax that instruction.

**V:** A later `n4a` variant in Opus's shared helper restricts retention to `built.complete` only
(`lib\patches.js:319-320` at review). That is useful, but it does not repair this counterexample:
the primed artifact above **already completed**. It needs the complete prefix-replay requirement from my
N4a proposal, not just its completed-only eligibility.

**A — resolution.**

- Keep N4 conditional; it may land late in phase 1 **after** a corrected proof, rather than necessarily
  waiting for a later version. A generator-version bump cannot waive intrinsic finder semantics.
- Cache completed artifacts only. Replay a journal of check phase and work/guard position, including
  the prefix that the reference publishes when that particular check fails.
- Put budget handling at the equivalent builder boundary. Preserve cancellation/unexpected errors and
  the original observer/no-observer behavior. Recheck adjacency's own tick/check phase too.
- Full-state snapshots are a valid alternative to a solver-owned state version, but include every actual
  read dependency and manage ownership/lifetime. Do not share the short/long BFS answer or allowance.
- Re-measure eligible saving after disallowed cap reuse is removed and journal overhead is included.
  The existing 13/13 unbounded-parent comparisons are not the missing proof.

### CR-A-02 — S6 is not contingent on worker-pool or qualification failure

**V:** Opus moves S6 to phase 4 only if residual failures warrant it (`Opus:26-27,213,306-307,464-466`).
S6 addresses a different product outcome: a valid checkpoint already exists but the request ends at its
guard. The current worker sends no checkpoint (`generator\js\worker\gen.worker.js:8-38,194-213`), and
ordinary completed samples are not all keeper offers (`digger.js:1461-1511,2148-2165`).

**A:** Keep checkpoint/provenance work independent of pooling and, if OD-S2 is approved, retain S6 in
the behavior/versioned delivery. It works with the existing single worker and main-thread lane. An offered
Node cell can still time out on another device or an exceptional seed; a faster GQ matrix is not evidence
that anytime behavior has no value. Extend to all workers only when a pool actually exists.

**A:** Deferral is a legitimate owner scope/cost choice, but must explicitly defer the failure-handling goal.
It should not follow automatically from a speed forecast. Keep stored-puzzle history/wire support before
timed output, and keep the request-wall 120 s deadline, cancellation distinction, already-received proof
precondition, and noncanonical seed provenance.

### CR-A-03 — Replace obsolete harness consumers, not IG-S-D2/D5's proof obligations

**V:** The v4 round was not merely S5a/S1/S3 on an old engine, as `Opus:220` suggests. Its retained work
includes F0 source/no-op parity, F1 reconciliation, F3 profiling, F4 full-grid sizing, F5 bounded floor
diagnosis, F5b held-out confirmation and F6 admitted prototypes (`plan.md:319-387`).
IG-S-D2/D5 are recorded owner decisions, not expendable adapter names
(`clarifications.md:123-129`; full record at `477cd53`).

**A:** Both analyses can converge on a lean new current-source harness instead of repairing unused old
frontier/cheap-scope adapters. Preserve the staged intent:

| Retained obligation | v5 expression |
|---|---|
| F0 / repair | Costed current-source loader/identity/no-op proof; fail closed, no old-engine fallback |
| F1 | Frozen GQ/GP matrix and precise outcome-reuse rules |
| F3 | Profiles of the selected current baseline, then reprofile after serial kernels |
| F4 | Reuse the attested census plus named exceptional paths; complete count/unknown/retry policy |
| F5 | Small hypothesis-led Hell diagnosis, unless the owner explicitly removes it |
| F2 / F5b | Conditional on building a pool; retain fitting/held-out separation, CPU, cold/ready and phone gates |
| F6 | Individually admitted prototypes; unchanged intrinsic semantics and frozen comparison protocol |

**A:** A new 135-cell qualification does not replace these correctness, CPU, source or device proofs.
Seek owner approval for the revised scope/order/price, not a blanket cancellation disguised as harness repair.
Kernel confirmation must retain the CPU statistic and cold-wall reporting of IG-S-Q27
(`plan.md:388-406`); Opus AC3 currently omits them. Five-seed measurements can be an explicitly named
kernel pilot; they cannot replace F5b's twenty-or-more held-out pairs if a pool is built. Thresholds and
comparators must be frozen before confirmation, not selected from whichever prototype ratio looks best.

### CR-A-04 — The Hell formula does not justify removing diagnosis or routing directly to calibration

**V:** Both SAs agree that the one-deep window is nonempty and the formula proves no impossibility.
Final MS18c's real-board 0/117 includes **26 timeouts**, not 117 complete failures. Nevertheless Opus
parks K4 and recommends handing the issue to calibration (`Opus:217,457-461`).
IG-S-D3/Q23 retained bounded diagnosis; v4 explicitly distinguishes floor-stuck-but-over-band candidates
from failure to reach the tier (`plan.md:413-427`).

**A:** Keep a small costed diagnosis of actual floor/one-deep/overshoot/cap outcomes, using the arithmetic
to avoid blind search. Do not make a bank, rating-v4 change or unlimited live search mandatory. Removing
this diagnosis and its product goal is an owner choice; the shared formula does not settle it technically.

### CR-A-05 — B1 needs no new supervisor ruling, but its universal equality wording needs narrowing

**V:** IG-S-Q04 already answers the exact log-refusal issue:
"**(b): S4 moves to phase 3 under the version.**"
The historical question explicitly contrasts `techniques` and `tooHard` in Generation Steps and wires:
`477cd53:docs/improve-generating/clarifications.md:118-141`, retained in `cross-records.json`.
B1 stopping before rather than after the expensive step does not remove that observable change.
Both analyses recommend version 2 already.

**V:** The stronger assertion "B1 keeps every puzzle" is also false with a binding inherited budget.
For classic9 Nightmare **3781267577**, with the **same parent node limit 276,269**:

- Native throws `budget.exceeded` at check **276,270**.
- B1 returns an exact puzzle after **245,620** checks.

**V:** This is expected useful versioned behavior, not an unsound bound. It falsifies universal E1/request
outcome equality and the suggestion that only tail seeds can change request outcomes (`Opus:24,188-189,304`).
Even an equal-result speedup can turn a wall-guard timeout into a completed hit; GQ hit rates are not
invariant merely because completed puzzles retain their ratings.

**A:** Keep B1 versioned under the existing ruling. State its narrower claim: for compared completed,
non-guard-bound runs, the admitted bounded-oracle change preserves the selected puzzle while changing
allowed refusal reasons; inherited count/time/cancellation outcomes are not generally identical.
Withdraw Q-V5-02 rather than consume a supervisor round to reconfirm an answered question.

## 3. Errors found in SA-Opus's analysis

| ID / severity | Error or unsupported assertion | Correction and evidence |
|---|---|---|
| E1 / high, E0 admission | N4's count-only replay is presented as sufficient phase-1 parity | CR-A-01's completed-artifact counterexample changes construction work from 256/512 to zero. Require exact stop-prefix replay |
| E2 / medium, helper API | N3 adds enumerable `mask` to records from `SG.alsPatterns.enumerate` while claiming no output changes | The existing quick test asserts exactly `cells,digits,occurrences` (`core\tests\suites\tech-als.test.js:423-432`). My direct probe returns those three keys natively and four with N3 (`cross-contracts.json`). Keep masks in private side storage or otherwise preserve the declared public shape; do not weaken that test |
| E3 / high for a gate harness | The cited comparer can report success on missing rows and exits zero even on a difference | `evidence\sa-opus\ab-compare.js:25-33,47-49` intersects A with B and never sets a failing exit. A two-row A/one-row B self-test prints "equal 1 of 1", exit 0; a changed puzzle prints DIFFER, exit 0 (`cross-records.json`). Reject missing/extra/duplicate keys and nonzero differences. Existing saved cohorts were independently checked complete, so this is not an accusation that their 13/13 or 9/9 results were fabricated |
| E4 / medium, equality scope | "B1 keeps every puzzle"/E1 is generalized from unbounded-parent requests | Narrow it as CR-A-05; a fixed caller node budget gives failure versus exact completion |
| E5 / medium, change scope | "Every restarting grid changes, so every Jigsaw puzzle changes" (`Opus:447-448`) | Early Luby changes a search schedule, not necessarily its final grid. On seed 1111 the full solution hashes of forks 2,3,7,8 are unchanged despite restarts in both schedules (`sa-astra\restarts.json`). A changed intermediate grid also need not become the selected puzzle |
| E6 / medium, S-AV11 | "S-AV11 changes" is used in the puzzle-change justification (`Opus:446`) | Its internal path/work changes, but the **returned puzzle is identical to the archived native result**, as section 1.3's full digest check proves. Say which object changes. Native grid 4 is censored in Opus's experiment, so null versus a new grid is not a measured native/new grid difference |
| E7 / low, count/rate precision | "At least 93%" includes diagonalX Expert 37/40 (`Opus:85`) | That is **92.5%**. The meaningful observed threshold is >=90%; nine remains correct |
| E8 / low, Hell bound precision | The 1,984/1,839/1,813 limits are stated as universal board bounds (`Opus:366-367`) | They are integer bounds at **E=55/180/250**. E matters, and quarter-point weights allow maxima **1984.75/1839.50/1813.25** there. Use the strict unrounded-score `<3599.5` inequality, not an integer-only universal assertion. My original `record-and-bound.json` retains both boundary sides |
| E9 / medium, evidence scope | A reference-only census is treated as an already measured byte-parity gate | Opus `fullgrid.js:76-111` runs reference only; `:55` stores 18-character grid prefixes in the other mode. Its summary counts are complete, but identity was a source-derived implication. My new two-arm census and full SHA-256 checks supply the missing direct proof for this corpus |
| E10 / low, memory description | All cache data is described as WeakMap-owned and released with models (`Opus:332-334`) | N4 uses the strong global `SG.__n4.entry` holding a model/state copy/graph. It is bounded to one entry, but not weakly released. Specify cleanup/ownership rather than claiming WeakMap lifetime |

**V:** The comparer also records only the request's total checks, not their complete site/order stream, and
its saved rating subset is level/score/counts (`ab-run.js:106-115`). A future E0 harness must compare the
full standardized rating and guard-prefix sequence as well. E1 must compare structured dig logs outside
the permitted refusal-reason changes; omitting the log or comparing only its digest cannot verify that
the differences are *only* reasons. The present B1 code supports that narrower implication on unbounded
completed runs, but it is not what the saved log-digest comparison itself measures.

**V/A:** Opus A1's six measured timing ratios are observations; the general statement that serial current
timing is interchangeable with MS18c's jobs-four timing is **A**, not **V**. Likewise, a treatment time
for one old p95-rank request is not the treatment cell's p95: ranks can change. Opus does label its outlook
as projected; retain that qualification rather than promoting "six of nine inside" into an offer forecast.

**V:** The current full GQ merger does **not** leave partial publication as an unresolved tool detail:
`generator\tests\fixtures\qualification-records.js:483-492,535-544` requires the full 15x9 matrix and jobs
four; `:427-432` requires current source identity. Nine new-source rows cannot be merged with old-source
rows as an unchanged-protocol final record. They can be a diagnostic. A partial-publication policy would
need an explicit owner-approved protocol change, not a casual merger adjustment.

## 4. Corrections and refinements to my own analysis

The original file remains unchanged; these are the corrections for the joint plan.

1. **B2 priority — change my recommendation (A).** My round-1 report kept early Luby/200 and constant-200
   as candidates pending wider evidence. Opus supplied that evidence, and my two-arm census confirms it.
   Prefer preserving the first fifty internal attempts and fixing the tail; do not make a from-start
   restart-policy experiment mandatory. The same-seed S-AV11 final puzzle can remain unchanged even when
   its fourth grid/path changes. Versioning is still needed for the changed search/work and other seeds.
2. **N6 target — strengthen and retarget (V/A).** My Nightmare-only model-cost examples understated the
   best admission target. Promote Greater-Than Normal/Expert ahead of speculative worker or shared-state
   work; the independent Normal pair now establishes a material opportunity with full-result parity.
3. **N4 mechanism/phase — narrow my architectural insistence (A).** A solver `stateVersion` is not the
   only valid state identity: a complete immutable dependency key plus comparison of copied candidate/value
   arrays can prove equality across calls. My "invalidate every step" choice was conservative, not a theorem
   that identical byte states can never reuse an artifact. N4 may be conditional late phase 1 if corrected;
   the hard requirement is exact guard-prefix replay, not its phase number. Completed-only retention by
   itself is insufficient, as the new counterexample shows.
4. **N5a — add a useful hypothesis (A).** Opus's current-call cap prediction deserves a bounded proof task.
   After group collection and the occurrence scan, the cell-pair and same-digit-pair loops charge every
   pair before testing it (`tech-chain.js:1236-1264`). If their known total exceeds the remaining guard,
   replaying the **current call's** exact charges to the refusal can avoid building an unusable graph.
   This is not reuse of an old capped answer. Preserve the strict `>` condition, check/work prefix on
   parent failure, and both fallback policies; an aggregate count added only after checks is still wrong.
   Prefer a proved material N5a over an unpriced broad allocation rewrite.
5. **N8/GT expansion — reduce default scope (A).** Treat N8 as parked absent a new material residual
   profile, not as a presumed v2 implementation task. The sampled <=2.2% bound is an admission reason,
   not a proof over every cell. Keep B1's ordinary bounded objective distinct from GT's reveal-state/minimal
   sign algorithm; do not add a blanket GT `solveWithin` cutoff to the mandatory package.
6. **Qualification — make the closure explicit (V/A).** My "changed-cell requalification" wording needed
   the merger constraint above. Under the unchanged publication protocol, recommend one complete,
   current-source final 135-cell record; targeted early measurements do not authorize partial new offers.
   Price it explicitly. The historical 2.8 hours is an observation, not the future command/campaign bound.
7. **Profiling — retain my limitations rather than combine clocks (V).** My Jigsaw fine-grained timers
   inflated Leftovers' share; Opus's coarse per-finder result is a cleaner hotspot indication. My initial
   isolated-VM sample and in-process fitting pairs remain disclosed, not confirmation data. Future binding
   timing should use the agreed main-context, isolated-arm protocol with CPU/cold/ready statistics.

**A — proposed common order after corrections:** frozen source/manifest and fail-closed harness;
provenance/history before changed search; N1/N2/N3/N6, plus separately admitted N5a/corrected N4;
versioned B1 and S7-tail; S6 in that behavior delivery if the owner accepts OD-S2; one authorized final
qualification; conditional S5a/N7 and remaining performance work only from the post-kernel profile.
Keep bounded Hell diagnosis unless the owner explicitly removes it. No rating change or capped-result
reuse is accepted by renaming it a generator optimization.

## 5. Merged question list: kept, withdrawn, added

### 5.1 Owner questions/gates retained for the joint report

All recommendations below are **A**, not answers adopted for the owner.

| Joint candidate ID / status | Sources | Addressee / timing | Options | Recommendation and evidence |
|---|---|---|---|---|
| IG5-CR-Q1 — kept, merged | Astra Q01; Opus Q-V5-01 | **Owner**, before final scope/campaign envelope | (a) Serial-first staged v5, replace unused adapters but retain D2/D5's source/parity/profile/confirmation obligations; (b) explicitly replace/cancel the old round's obligations with a different priced protocol; (c) retain pool-first ordering | **(a)**. Both profiles support the ordering, but CR-A-01 and the comparer self-test show why a smaller harness is not a waiver of proof. Include explicit authorization/prices for 520 checks, any later artifact refresh and qualification |
| IG5-CR-Q2 — kept, merged | Astra Q02 / OD-S1; Opus Q-V5-03 | **Owner**, before changed-search activation | (a) One new generator version for admitted ordinary B1 and bounded S7-tail after stored-puzzle migration; (b) equal-result delivery only, postpone changed search; (c) broader changed-search scope/legacy executable maintenance | **(a)**. Tail-first policy is the SAs' technical recommendation, not an owner choice between raw restart constants. State that seed outcomes may change, without the false "every Jigsaw changes" or "S-AV11's returned puzzle changes" claims. CR-A-05, full census and archive digest |
| IG5-CR-Q3 — kept and made explicit | Opus Q-V5-04; Astra validation/offer gates | **Owner**, once the campaign is priced | (a) One final 135-cell, jobs-four current-source qualification after the selected bundle; (b) target-only diagnostics with no new official offers yet; (c) explicitly design/approve a different partial-publication protocol; (d) qualify after both phases separately | **(a)**, once. The existing merger rejects missing cells or old source identities. Keep S-OD7 regardless of raw Killer Hard/Expert results. No assumed speed reduction makes an unpriced campaign authorized |
| IG5-CR-Q4 — kept, phasing disagreement exposed | Astra Q03 / OD-S2; Opus Q-V5-06 | **Owner**, before timed-success behavior | (a) S6/B3 in the behavior delivery, independent of pool work; (b) explicitly defer it to a later scope; (c) retain timeout failure | **(a)**. Single-worker S6 has value beyond GQ failures. Return only already-received validated checkpoints, store complete timed provenance, never seed-cache as canonical. Future pool fallback may consider all received workers; if the owner wants consumed-prefix-only selection, record that narrower choice |
| IG5-CR-Q5 — kept, no automatic calibration route | Astra Q05 / OD-S3; Opus Q-V5-05 | **Owner**, if changing the approved bounded-diagnosis scope; broader route after evidence | (a) Keep Hell 1 hidden and run only a small costed floor/one-deep/overshoot/cap diagnosis; (b) explicitly omit that diagnosis and hand off without claiming impossibility; (c) price a distinct-root bank or a named live-search hypothesis; (d) request a separate rating feature | **(a)**. The formula leaves nonzero headroom; 0/117 includes timeouts. Neither a bank nor rating v4 is implied by the arithmetic. CR-A-04 |
| IG5-CR-Q6 — kept as a later gate, not a present enablement request | Astra Q04; IG-S-D1; Opus's conditional phase 4 | **Owner**, after any admitted pool's held-out and device evidence | (a) Selective measured cells/devices with early-hit policy and serial/file fallback; (b) opt-in only; (c) serial only | Retain **(a) as the already approved direction**, but no actual default/mobile list now. Preserve F2/F5b, CPU waste, cold/ready and phone checks. Worker-only offer publication would require a distinct protocol decision |

### 5.2 Withdrawn or not escalated

- **Withdraw Opus Q-V5-02 to the supervisor.** Both SAs recommend versioning; IG-S-Q04 already settles
  the refusal-log issue. The new inherited-budget counterexample strengthens that classification.
  A request to change the recorded policy would need the owner's authority, not a supervisor bypass.
- **Do not ask the owner to pick restart arithmetic or a cache implementation.** Those are technical
  decisions for the SAs within the approved scope. The owner approves compatibility risk, scope, price
  and release/offer changes.
- **Do not add a supervisor question merely because the N4 prototype fails.** The current evidence gives
  a concrete correction: exact prefix replay and completed-only artifacts, or retain the reference path.
  The nominal result/cap replay is not accepted as a proof. If the SAs remain in substantive disagreement
  after reviewing this counterexample, the orchestrator can formulate the unresolved technical issue
  for the supervisor; no relaxation of the task's capped-reuse boundary is presumed.
- **No current supervisor question is necessary.** S6/Hell/harness cancellation and qualification scope
  are owner choices, not matters for the supervisor to decide for the owner.

### 5.3 Evidence and exact commands for this review

**V:** Additional timed work: **56.244 s in six locked invocations**, all exited zero.
This is separate from the first analysis's 357.040 s. No quick/heavy suite, qualifier, hash-update command,
fixture generator, browser script or production edit was run.

```powershell
# Working directory: Q:\git\sudoku
. .\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
$e = 'docs\improve-generating\evidence\sa-astra'
Invoke-Dv3Node -Task 'SA-Astra-cross-contracts' -NodeArgs @("$e\cross-review-probes.cjs", 'contracts')
Invoke-Dv3Node -Task 'SA-Astra-cross-tail' -NodeArgs @("$e\cross-review-probes.cjs", 'tail')
Invoke-Dv3Node -Task 'SA-Astra-cross-n6' -NodeArgs @("$e\cross-review-probes.cjs", 'n6')
Invoke-Dv3Node -Task 'SA-Astra-cross-census' -NodeArgs @("$e\cross-fullgrid-census.cjs")
Invoke-Dv3Node -Task 'SA-Astra-cross-tail-archive' -NodeArgs @("$e\cross-tail-archive.cjs")
# After pinning the selected prototype inputs, the contracts mode writes cross-contracts-pinned.json:
Invoke-Dv3Node -Task 'SA-Astra-cross-contracts-pinned' -NodeArgs @("$e\cross-review-probes.cjs", 'contracts')

# File-only checks, no timing benchmark:
node "$e\cross-review-records.cjs"
node "$e\cross-review-verify.cjs"
git --no-pager diff --stat 5f697ef9 1cfc810c -- core\js\engine generator\js\engine generator\js\variants
git --no-pager show 477cd53:docs/improve-generating/clarifications.md
Get-FileHash -LiteralPath 'docs\improve-generating\sa-astra\round-1-analysis.md' -Algorithm SHA256
```

| Evidence | Contents |
|---|---|
| `cross-review-probes.cjs`, `cross-contracts.json`, `cross-contracts-pinned.json` | Original and pinned Opus patch probes, in memory only; N4 completed-artifact failure-prefix and local-cap replay; N3 exact record keys; B1 fixed-node-budget counterexample |
| `cross-opus-patch-input.json` | Immutable selected N4/N3/B1/N6 patch dictionaries and the baseline count; reproducible despite additions to the other SA's scratch helper |
| `cross-tail.json` | Full native/tail grid hashes, trace/check parity, complete S-AV11 result, uniqueness and canonical rerating |
| `cross-n6-normal.json` | Greater-Than Normal 2999932227 full-wire/check parity and model-creation counts |
| `cross-fullgrid-census.cjs`, `cross-census.json` | Two-arm complete potential-grid census, independently built models, all thirteen aggregate hash pairs, no truncation |
| `cross-tail-archive.cjs`, `cross-tail-archive.json` | Additional S-AV11 final givens/solution digest comparison against the archived native result; full new wire retained |
| `cross-review-records.cjs`, `cross-records.json` | File-only A/B cohort/key/field reconciliation, B1 count recomputation, census counts, historical Q04 excerpt and original-analysis checksum |
| `cross-comparator-A.json`, `cross-comparator-missing.json`, `cross-comparator-different.json` | Tiny synthetic comparer self-test inputs; not performance or puzzle evidence |
| `cross-review-runs.txt`, `cross-census-run.txt`, `cross-tail-archive-run.txt`, `cross-pinned-contracts-run.txt` | Shared-lock task names, elapsed seconds, exit receipts and exact launch commands |
| `cross-review-verify.cjs`, `cross-review-verification.json` | File-only verification of all headline claims, exact prototype input hash, receipt totals, final text/file hashes and the untouched original analysis |

**V:** The first Opus helper is a moving scratch file while the other SA performs its own review. The
original contract counterexample records its observed helper hash; the pinned repeat binds the exact selected
patch dictionaries and reproduces all the contract failures independently of that moving helper. The later
completed-only `n4a` eligibility change is distinguished above; it is not retroactively called a successful
prefix-replay implementation. Source production and the original Astra analysis remain unchanged.
