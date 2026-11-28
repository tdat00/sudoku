# Improve generating (Sudoku): plan version 5

- **Status:** Final (2026-11-27, base a9a013da). Sign-offs: SA-Opus: accept (2026-11-27); SA-Astra: accept
  (2026-11-27). It takes in SA-Astra's review of the first draft
  ([sa-astra/round-1-draft-review.md](sa-astra/round-1-draft-review.md), findings 1 to 10) and the owner's answers to
  Q-IG5-1 to Q-IG5-4 (all (a)). Nothing implemented yet; timed validation runs only inside its approved manifests (8.3).
- **Authors:** SA-Opus (claude-opus-5.5) and SA-Astra (gpt-6-astra). **Date:** 2026-11-27.
- **Inputs:** plan version 4 by claude-fable-5-2 (`plan.md` at `7761da17`, which stays in git there) and the audit of
  plan v4 by SA-Neon ([plan-audit-neon.md](plan-audit-neon.md)); the joint report [report.md](report.md), which holds
  the verdict on every audit claim and item and the evidence of both SAs.
- **Base commit:** `a9a013da` on branch `improve-generating` (the analyses are at `607edac9`). Production code is
  identical to `main` at `1cfc810c` (rating-v3, post-MS18e, frozen difficulty-v3 catalogue).
- **Owner decisions:** Q-IG5-1 to Q-IG5-4 are decided; Q-IG5-7 (b) merges N1 as a one-time exception to the kernel
  gate (4.3) and Q-IG5-8 (a) keeps that gate for N3, which is not merged; Q-IG5-10 (b) runs no pilot of the T14
  nominations in this feature; Q-IG5-11 (c) routes Hell 1 to the rating feature as a request (Hell 1 stays
  unoffered); Q-IG5-12 (a) approves the qualification manifest; Q-IG5-13 (a) accepts the six new offers of the
  requalification (85 cells offered); see Decisions (5.1). The later owner gates are named open items (section 9).
- **Labels:** **V** verified (code at the base, a frozen record or a kept measurement); **A** assumption, projection or
  recommendation. A factor `2.0x` is reference time divided by new time.

## 1. Goal

Generate the upper levels faster on the frozen rating-v3 catalogue, without changing the rating, so that:

1. cells hidden only for time can pass the unchanged qualification protocol (p95 within 2, 10 or 30 s by size, at least
   36 of 40 or 90 of 100 exact hits, the 120 s request guard) and be offered again after the owner accepts them;
2. no request runs without bound in the full-grid search (the S-AV11 tail), and a request that reaches its guard
   returns an already validated puzzle instead of nothing (Q-IG5-3 (a));
3. stored puzzles survive any later change of the search (`generatorVersion`, history v2), before the search changes;
4. what Hell 1 needs is diagnosed in a bounded way, without weakening any threshold.

The canonical rating, technique weights, bands, the requiredness and exact predicates, uniqueness and the frozen limits
of `docs/difficulty-v3/limits-v3.md` do not change. Every returned canonical puzzle is rated canonically and is unique.

## 2. Scope

### 2.1 In scope

| Item | What | Where |
|---|---|---|
| Harness | A test-side differential, boundary and timing harness on the current source | 4.2; T01 to T03 |
| N1, N2, N3, N6 | Equal-result kernels: finned-fish pruning, Leftovers geometry plan, ALS-XZ pair phase (not merged: Q-IG5-8 (a)), Greater-Than geometry sharing | 4.4; T04 to T08 |
| N4 (conditional) | forcingChain to forcingChainLong graph and adjacency reuse, completed-only with a guard-prefix journal, if admitted (not built: T13a admission, wall 1.049) | 4.4; T13 |
| Provenance | `generatorVersion`, wire v2, cache schema 4, history v2 with stored puzzles, print and export restore, Player provenance | 4.5; T09 to T12 |
| Admission profile | The profile of the faster engine that admits or refuses every conditional item | 4.3; T14 |
| Version 2 (Q-IG5-2 (a)) | B1 (predictive refusal in the ordinary bounded oracles) and S7-tail (bounded full-grid tail, total ceiling, unknown outcome), activated once | 4.6; T15 to T18 |
| Anytime result (Q-IG5-3 (a)) | S6 with B3's checkpoint sources, at the request-wall guard | 4.7; T19, T20 |
| Hell 1 diagnosis | The bounded diagnosis of IG-S-D3 | 4.8; T21 |
| Requalification (Q-IG5-4 (a)) | One complete run of the unchanged protocol, then publication of what passes | 4.9; T22, T23 |

### 2.2 Out of scope

- **By admission only** (built only if the T14 profile shows an eligible share that can reach its gate on a cell that
  still fails, each then with its own costed task and, for a pool, the owner gates): N5 (occurrence reuse, BFS scratch,
  key representation), N5a (cap prediction), N7 (ordered guided-batch evaluator), S5a (attempt pool), N8 (local-search
  abort, only under a later version), K2 (trail and undo), N1b (base-subtree pruning), N4b (alsXz to sueDeCoq reuse).
  Outcome (T14c rulings, Q-IG5-10 (b)): none admitted; N5a, K2 and N4b cannot reach the gate; N5, N1b, N8, N7 and S5a
  are nominated for pilots and stay named items for a later feature or version (O-3).
- **Parked as in plan v4:** S5b, S8, S9, S10, K1. **Dropped as in plan v4:** S1, S2, the cheap S3 scopes, K3, K5.
- **Rejected:** Luby or a threshold of 200 from the first restart (B2 as written); the nishio to nishioDeep reuse (0.5 %);
  any reuse of a result ended by a cap or a budget; any test-only bypass of a guard.
- **Not this feature:** rating changes (Hell 1 calibration, Killer Hard and Expert under S-OD7), offers without the
  protocol, the attempt sweep (OD-S4), the other unbounded pieces (`secureUniqueness`, Greater-Than's per-sign solves,
  the Jigsaw layout build) unless a pathology is measured (O-4).

## 3. Current state

### 3.1 The frozen baseline (V, MS18c record, `docs/difficulty-rating/qualification.md`)

Nine cells have at least 90 % observed exact hits and fail only their time budget:

| Cell | n | Hits | p95 s | Budget s | Stopped early |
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

Hell 1: 0 of 117 in MS18c (91 approximate, 26 timeouts) and 0 of 14 in MS18e. S-AV11 (jigsaw9 Expert seed 1111) took
342.092 s in MS18e, including 335.179 s summed across five full-grid calls. Later per-fork probes identify grid 4's
unbounded continuation as the exceptional path; they do not measure its exact fraction of the historical five-grid sum.

### 3.2 Where the time goes (V, both profiles; shares of the request's wall time)

| Request (MS18c seed) | Wall ms | Leading shares |
|---|---:|---|
| classic9 Nightmare 3781267577 | 875 | alsXz 20 %, finnedSwordfish 12 %; stuck bounded solves 60 % |
| jigsaw9 Nightmare 3236444067 | 5,295 | lawOfLeftovers 42.5 %, finnedSwordfish 12 %, alsXz 10 % |
| Killer Hell 2 2090100668 | 12,287 | finnedSwordfish 38 %, forcingChain 20 %, forcingChainLong 17.5 % |
| mega16 Nightmare 2403627244 | 14,974 | finnedSwordfish 37 %, alsXz 13 %; refused guided-pass solves 70 % |
| sohei Nightmare 4010337793 | 18,309 | finnedSwordfish 63 % |
| Greater-Than Nightmare 743661144 | 12,828 | alsXz 23 %, finnedSwordfish 19 %, forcingChain 17 %, forcingChainLong 14 % |
| Greater-Than Normal 2999932227 (p95 rank) | 9,260 | `SG.model.create` 51 % (57,667 calls); DFS counts 29 % |
| Greater-Than Expert 222669478 (p95 rank) | 12,943 | `SG.model.create` 43 % (70,111 calls); DFS counts 34 % |

### 3.3 Generator facts the design depends on (V)

- Work units are charged outside the inner loops: `spend` once per base combination before `finnedOf`
  (`core/js/engine/tech-fish.js:1104-1118`); Leftovers charges every tried unit and digit (`tech-subset.js:309-318,
  430-496`); ALS-XZ charges per record pair, tried (x, z) and visited pivot peer (`tech-als.js:400-501`); the grouped
  graph charges per group, cell pair and same-digit pair and checks the parent budget every 256 units or ticks
  (`tech-chain.js:1078-1092`); `buildGraph` catches a parent `budget.exceeded` and returns the work prefix with an
  incomplete graph (`:1272-1287`), which `groupedAttempt` publishes (`:1664-1680`).
- Three generator quotas count `ctx.check()` calls (`OBJECTIVE_STEPS` 100,000 per bounded solve, `digger.js:655,
  724-747`; Killer's `ANALYSIS_NODES` 30,000, `killer.js:469, 483-494`; `UNIQUE_NODES`, `digger.js:649`), so the check
  sequence is part of the dig path, not only of timing.
- The logical solver tries the ladder in order on an unchanged state until a finder returns a Finding
  (`logical-solver.js:237-302`); the ladder is in non-decreasing weight order (`technique-weights.test.js:46-66`).
- Greater-Than builds a full model for every sign trial (`greater-than.js:106-123` calls `SG.model.create`,
  `model.js:80-128, 177-245`), so every per-model cache misses; its `solveWithin` stuck state steers the revealed clue
  (`:355-366, 405-410`). Killer's cage units change incidence (`killer.js:407-419`).
- The full grid runs without limit from restart 50 (`full-grid.js:241-292`); its default threshold is 50 per cell
  (jigsaw9: 4,050); the only other caller, the Jigsaw layout check, runs under a node budget (`jigsaw.js:604-617`).
- Each worker-client instance owns at most one worker, and a generation request has one execution lane.
  Cache/background/export clients may instantiate additional workers; there is no intra-request pool. The default
  `file://` lane remains main-thread serial (`worker-client.js:120-128, 185-220`; `export.js:794-801`). The worker and
  main-thread clients charge the 120 s budget in active milliseconds, excluding time handed back between slices
  (`worker-client.js:23-31`; `gen.worker.js:13-16, 218-230`). The worker posts no checkpoint (`gen.worker.js:194-212`).
- There is no `generatorVersion`; the result wire is version 1 (`pipeline.js:280-382`) and carries typed arrays, which
  the cache encodes explicitly (`cache.js:169-192, 300-307, 352-360`); history stores recipes under `sg.history.v1`
  (`history.js:23-24`); the cache schema is 3 (`cache.js:53`) and its key holds no rating version (`:126-129`; another
  rating version is refused by `ratingProblem`, `:254-256`); a result marked `fromCache` waits for trace recovery
  (`generator/js/ui/player.js:1129-1137`), while `app.showResult` shows a result the page did not generate
  (`app.js:904-921`); batch print and export regenerate history entries (`export.js:775-812`); the Player rejects
  another `format` and keeps only listed fields (`player/js/ui/importer.js:456-468, 644-663`).
- The 520 regression hashes cover givens, solution and structure only (`generator/tests/fixtures/perf-helper.js:187-198`).
- The qualification merger requires the full 15 x 9 matrix, jobs four and the current source identity
  (`generator/tests/fixtures/qualification-records.js:427-432, 483-492, 535-544`); `PERF_TARGETS` holds targets for the
  offered cells only (`generator/tests/fixtures/perf-helper.js:62-98`); hidden levels fail `pipeline.normalizeConfig`
  (`pipeline.js:65-69`) unless a test enables them in memory (`withRequestedLevel`,
  `generator/tests/fixtures/tool-records.js:304`).
- Historical costs (V, old source and machine, not bounds): the MS18e complete quick sets took 555.558 s (Generator)
  and 118.281 s (Player) (`docs/difficulty-v3/release-v3.md:72-84`); the MS16 complete 520-hash recording took 380.8 s
  (`docs/difficulty-v3/evidence/MS16/evidence.md:195-196`); the MS18c qualification about 2.8 hours.

### 3.4 Measured and projected effect

Exploratory measurements below used N1-N3/N6 with the known-incomplete N4/n4a replay and, where indicated, B1. They are
retained observations, not results of the approved prefix-journal design. Completed-only eligibility retained a similar
nominal gain, but the corrected journal's cost is unmeasured. N4 contributes no bankable multiplier until T13's
corrected proof and admission pass. (V, SA-Opus, uninstrumented single requests on this machine.)

| Request | Reference ms | N1 to N3, N6 and the old N4 replay | + B1 |
|---|---:|---:|---:|
| jigsaw9 Nightmare 3236444067 | 5,097 | 2,201 (2.32x) | 1,517 (3.36x) |
| Killer Hell 2 2090100668 | 11,810 | 6,287 (1.88x) | 6,344 (1.86x) |
| mega16 Nightmare 2403627244 | 14,700 | 8,919 (1.65x) | 3,714 (3.96x) |
| sohei Nightmare 4010337793 | 17,956 | 7,836 (2.29x) | 6,457 (2.78x) |
| Greater-Than Nightmare 743661144 | 12,446 | 8,288 (1.50x) | 8,317 (1.50x) |
| Greater-Than Normal 2999932227 | 8,705 | 3,331 (2.61x) | 3,313 (2.63x) |
| Greater-Than Expert 222669478 | 12,696 | 5,574 (2.28x) | 5,498 (2.31x) |

SA-Astra's independent pairs agree in direction (N1 to N3: sohei 2.28x, Jigsaw 1.70x; N6 on Greater-Than Normal
2999932227: 9.48 to 3.26 s, 2.91x). Projected (A, p95-rank request of each cell with the full stack against its MS18c
time; ranks can change): inside budget mega16 Nightmare (12.7 s of 30), jigsaw9 Nightmare (5.6 of 10), samurai Hell 2
(17.2 of 30), Greater-Than Normal (3.1 of 10), Greater-Than Expert (5.5 of 10), diagonalX Expert (8.6 of 10); at the
edge sohei Nightmare (29.8 of 30); over Killer Hell 2 (about 11.3 of 10) and Greater-Than Nightmare (29.5 of 10). These
whole-stack scenarios inherit that unproved N4 performance assumption, and they include N3, which is not merged
(Q-IG5-8 (a)). They must be recomputed on the accepted bundle;
"six old p95-rank requests inside budget" is not a six-cell qualification result. Only the requalification decides.

## 4. Design

### 4.1 Contract classes

| Class | What stays identical | Version |
|---|---|---|
| **E0, equal result** | Per finder call: the complete Findings and their order, work units, local caps, `capHit`, retained counts, observer (`onPatternWork`) records, public return shapes (for example `SG.alsPatterns.enumerate` records keep exactly `cells`, `digits`, `occurrences`, `core/tests/suites/tech-als.test.js:422-431`), the ordered finder-tagged `ctx.check()` sequence, and what is published when the parent stops at any check ordinal. Per request: puzzle, full rating, exact, attempts, work counters, warnings, target, structured dig log, request check count. The 520 regression hashes. | none |
| **E1, equal puzzle on completed runs** | On completed runs not bound by an inherited guard: puzzle, rating, exact, attempts and target. The dig log may differ only by refusal reasons `techniques` to `tooHard`; check counts may fall; inherited count, time or cancellation outcomes may differ. | 2 |
| **V2, changed path** | Puzzles change only through a named path: a full-grid search that reaches restart 50 or the total ceiling. | 2 |

Rules for every class (IG-S-Q19, plan v4 3.1): the intrinsic contract of a finder (findings, order, work units, own caps)
never changes, under any version; a result ended by a cap or a budget is never stored or reused; a generator version is
never a way around the intrinsic contract.

### 4.2 The harness (T01 to T03) and the mapping of IG-S-D2 and IG-S-D5

**Location:** `generator/tests/artifacts/improve-generating-v5/` (test-side; never a quick suite; not run by CI). Usage
notes in `docs/improve-generating/harness.md`. SA-Opus's scripts (`docs/improve-generating/evidence/sa-opus/`) and
SA-Astra's (`evidence/sa-astra/`) are working references, not dependencies.

**Loader.** The files of `SOURCE_FILES` in `generator/tests/node-runner.js`, in order, in the main context
(`vm.runInThisContext`; a `vm.createContext` sandbox runs about 2x slower), one engine per process, from the working
tree or from a pinned commit (`git show <commit>:<path>`). It records the source identity (SHA-256 per file and combined).

**Request protocol.** A hidden level is enabled only in memory for the one diagnostic request, using the existing
`withRequestedLevel` discipline (`generator/tests/fixtures/tool-records.js:304`) or an equivalent guarded operation, and
its original support list is restored in `finally`. Record the override and apply it identically in both arms; it never
changes a production offer. Intrinsic `e0` and boundary checks use declared deterministic budgets and an external
command watchdog, not wall timing, as their equality criterion. Plain timing uses its predeclared request-wall guard and
reports timeout and error outcomes separately. No mode silently falls back to another source or changes an input to
finish a cohort.

**Recorder** (per request: variant, level, seed, options): puzzle (`perf-helper` serialization and hash), the full
standardized rating, exact, attempts, work counters, warnings, target, the structured dig log (the full array), the
request's budget check count, a streaming digest of the finder-tagged check transcript (finder id, call ordinal, check
ordinal in the call, work position) with per-finder counts, the digest of each finder's Findings in call order with its
null-call count, and the digest of every observer record. On a difference it re-runs the request with a narrowed
window to report the first divergence.

**Modes.**

- `e0`: every recorded field equal.
- `e1`: puzzle, rating, exact, attempts and target equal; the structured dig-log difference may contain only
  `techniques` to `tooHard`; reported in full.
- `plain`: no wrappers; arms A and B in separate processes, in ABBA order; ready wall (the generate call), cold wall
  (process start to result) and CPU (`process.cpuUsage`); outer jobs 1; every command through `Invoke-Dv3Node`.
- `census`: every generation-grid fork (`grid#a`, a = 1 to the default attempts) of every MS18c request seed of the 13
  variants, both arms, full solution, statistics and checks compared, and both models of every seed compared.
- `boundary` (T03) covers the changed finder families and the affected shared-engine paths on an explicit finite
  manifest of positions. For each admitted position it enumerates every check ordinal of the relevant call or phase,
  including sticky (the budget stays spent) and transient (one failing check) parent failure, cancellation and
  unexpected errors, which must propagate and leave no record. Separate named fixtures cover the local work and record
  caps and the cadence boundaries: limit - 1, limit and limit + 1 (check cadence 255, 256, 257; work 49,999, 50,000,
  50,001; ALS records 4,095, 4,096, 4,097; Sue de Coq budget offsets). T01 and T03 enumerate and price the exact cases;
  "every registered finder on every board" is not an implicit unbounded workload.

**Comparator.** Keyed by mode, variant, level, seed and options. A missing, extra or duplicate key fails; any
difference fails; exit code 1 on any failure, 0 only when every key is equal; it prints the first difference of each key.

**Self-tests (T02, T03).** Synthetic inputs with a missing row, an extra row, a duplicate key, a changed puzzle and a
changed check digest each fail; the reference against itself passes; the corpus's pinned pairs reproduce
`generator/tests/fixtures/regression.js`; native and no-op instrumentation give identical records; boundary mode
reports a frozen test-side copy of the withdrawn count-only N4 replay (taken from
`docs/improve-generating/evidence/sa-opus/lib/patches.js`, patch `n4`, at `607edac9`; never a dependency on that
mutable scratch file) as a failure.

**Corpus** (in the manifest of T01): the 13 requests of the analyses, the 8 pinned regression pairs they reproduced,
the p50 and p95-rank seeds of the nine cells of 3.1, classic9 Hell 1, Killer Hard, Greater-Than Hard, and one seed of
each of the 26 regression combinations. Runs are sharded so that every command stays within 540 s.

**IG-S-D2 and IG-S-D5 in this plan** (amended by Q-IG5-1 (a), see 5.1). The obligations stay; their realisation
changes:

| Recorded obligation | Plan v5 |
|---|---|
| D2: narrowed repair, actual native and no-op parity, no fallback to the old engine | T02 and T03: a new current-source harness with the same rules; the old phase-0 adapters are repaired only if an admitted pool item consumes them |
| D2: round priced afterwards | T01 prices foundation admission; after T02/T03 prove the current-source harness, the campaign manifest is priced and approved before kernel confirmation or other long validation (8.3). No old time balance carries over. |
| F0 source and capability | T01 source identity and T02 self-tests |
| F1 baseline | Done by both analyses from the MS18c record (3.1); frozen in T01's manifest |
| F2 pool pilot, F5b held-out confirmation (20 or more pairs per cell) | Only if S5a or N7 is admitted; then unchanged, with the CPU, cold-wall, ready-wall and phone-class gates |
| F3 profiles | The analyses' profiles for the phase-1 kernels; T14's profile for every conditional item |
| F4 full-grid tail | Done: census of 21,978 grid forks, two-arm equal; S-AV11 localized; T17 re-checks it |
| F5 floor diagnostic | T21 |
| F6 admitted prototypes | Each kernel task with its parity gate and the kernel gate of 4.3 |

### 4.3 The kernel gate and the admission profile

The kernel gate of plan v4 5.4 (IG-S-Q20, IG-S-Q27) applies to every phase-1 kernel, with these targets and controls,
frozen now, before any confirmation run (the analyses' timings were pilots):

| Kernel | Target cells (threshold) | Controls (at least 0.95) | Identity only |
|---|---|---|---|
| N1 | sohei Nightmare, Killer Hell 2, mega16 Nightmare (1.15) | classic9 Nightmare, jigsaw9 Nightmare, Greater-Than Hard | samurai Easy |
| N2 | jigsaw9 Nightmare (1.15) | jigsaw9 Normal, jigsaw9 Expert | classic9 Nightmare |
| N3 | Greater-Than Nightmare, mega16 Nightmare (1.10, a small item declared now) | classic9 Nightmare, jigsaw9 Nightmare, Killer Hell 2, diagonalX Expert | — |
| N6 | Greater-Than Normal, Greater-Than Expert (1.15) | Greater-Than Hard, Greater-Than Nightmare | Killer Hard |
| N4 | Killer Hell 2 (1.15) | Greater-Than Nightmare, mega16 Nightmare, classic9 Nightmare | — |

- **Statistic:** per cell, the geometric mean of its slot ratios (below), reference over new, on ready wall; CPU uses
  the same reduction, at least 1.0 on targets and 0.95 on controls. Cold wall and CPU totals are reported, not judged.
  The immediately preceding source at the task's entry is the reference; only the candidate kernel differs.
- **Populations.** MS18c request seeds are the named fitting and diagnostic population, not the confirmation
  population. T01 freezes fresh confirmation seeds before any confirmation result is observed. For slot `i` and
  collision counter `j`, derive a candidate with
  `SG.rng.create(20261127).fork('ig-v5-confirm|' + kernel + '|' + variant + '|' + level + '|' + i + '|' + j).seed`.
  Reject any candidate already used in the analyses, the MS18c or regression populations, or the new confirmation
  manifest, and take the first remaining value. Record all values and their derivation. T01's validator checks the
  deterministic derivation and disjointness; only rows claimed to reference the frozen record must occur in it.
- **Cohorts.** Twenty fresh slots are reserved per target and five per control. Initially run target slots 1 to 10 and
  all five control slots. Each slot is a fresh-process ABBA block, outer jobs 1 (the serial clause of IG-S-D4), through
  the lock helper; its ready-wall ratio is `sqrt((A1 * A2) / (B1 * B2))`.
- **Extension rule:** extend a target once, using its reserved slots 11 to 20, when its initial ready-wall geometric
  mean is within 0.05 of the declared wall threshold. The complete twenty-slot statistic then decides; CPU uses that same
  cohort. There is no post-result choice of seeds, aggregation or further extension. The initial and possible extension
  commands must both be in the approved validation manifest (8.3).
- **Missing results:** a missing, erroneous or censored execution is retained and does not become a zero, an exactness
  verdict, a replacement seed or an ordinary completed ratio. An incomplete required cohort is not a pass. Correctness
  comparisons distinguish an intrinsic mismatch from a wall-only censor; neither an absent reference result nor a
  faster completion alone establishes e0 parity.
- **Pass:** every target reaches its threshold and every control 0.95, on wall and CPU; identity-only cells are E0-equal.
  A kernel that fails is not merged; the developer stops with a QUESTION for the pack author. One owner exception,
  Q-IG5-7 (b) (5.1): N1 is merged although its Killer Hell 2 target failed (wall 1.079, CPU 1.071, below 1.15 and
  outside the extension band), recorded as failed; every other kernel keeps this rule. Under it N3 is not merged
  (Q-IG5-8 (a): mega16 Nightmare 1.084 on its full 20-slot cohort). The seed-base constant is
  a technical selection of the SAs.
- **Admission profile (T14):** on the source after T13, the p50 and p95-rank requests of the nine cells of 3.1 plus
  Killer Master and Nightmare and two Hell 1 requests, attributed by finder, stage and kernel. A conditional item is
  admitted only if `1 / (1 - f + f/s + u)` can reach its threshold on a cell that still fails its budget (`f` share,
  `s` kernel gain, `u` overhead; plan v4 5.4). The report names each item admitted or not built, with its numbers. An
  admission hypothesis must be rechecked against the source actually used for its later implementation; in particular,
  a pool is not built or enabled on a pre-B1 profile as if it described the final selected bundle. Result (T14c,
  `tasks/improve-generating-v5/T14c-admission-rulings.md`): no item admitted; five nominated for pilots, none run in
  this feature (Q-IG5-10 (b)).

### 4.4 Equal-result kernels (E0)

**N1, finned-fish pruning (T04; `core/js/engine/tech-fish.js:974-1118`).** Inside `finnedOf`, after the unchanged
`spend` of the base combination, return null before enumerating covers when (i) `pool === size` (every cover chosen
leaves no fin, and a finned Finding needs fins), or (ii) no fin box is feasible: the fins of a Finding lie in one
single-owner box B (`:986-998`), so every candidate outside B, and every candidate with `boxOf === -1`, must lie on a
chosen cover; if for every box B holding a candidate the covers needed for the candidates outside B exceed `size`, no
combination can succeed. Both are necessary conditions; the cover order and scratch cleanup are unchanged.

**N2, Law of Leftovers plan (T05; `tech-subset.js:309-318, 321-496`).** The unit walk (which line and region choices
are tried, hence every unit charge) depends only on the model's geometry and its complete units. Build once per
(geometry, complete-unit table) an ordered plan: for each choice with at most four leftover cells, the number of unit
charges since the previous choice, its units and its two sorted cell lists, then the trailing charges. A call replays
the charges one by one through `spendLeftover` (same check positions, same cap point), interleaved with the unchanged
`leftoverConclusion` on the planned choices in the original order. Findings never share plan arrays.

**N3, ALS-XZ pair phase (T08; `tech-als.js:400-501`).** Not merged: its kernel gate failed on mega16 Nightmare
(Q-IG5-8 (a)); the code is kept as `generator/tests/artifacts/improve-generating-v5/evidence/T08/candidate.patch`.
The design was: the records keep exactly `cells`, `digits` and `occurrences`.
Let `m = maskOf(a) & maskOf(b)`, where `maskOf` reads private storage filled during enumeration (a parallel array or a
WeakMap), not a new public record property. Test `(m & (m - 1)) === 0` after the unchanged pair charge, and iterate the
common digits in ascending order (the order of the sorted common list); `sees` uses a byte peer matrix (a helper in
`model.js`, for example `SG.model.peerMatrix(model)`, keyed by the geometry identity of T06, so Greater-Than's sign
models share one; 136 KB for samurai). Units are charged in the same order; the record caps are unchanged. The header
sentence "There is no cache at all" (`tech-als.js:196-204`) is rewritten. N3 comes after N6 so that its matrix is never
built once per sign model.

**N6, Greater-Than geometry sharing (T06, T07).**

- T06 (`core/js/engine/model.js`): `SG.model.create` gives every model a geometry identity, an opaque frozen token held
  in a module WeakMap and read through `SG.model.geometryOf(model)` (no new enumerable model property). A derivation
  (`SG.model.withInequalities(base, inequalities)`; T06 fixes the name) returns a model equal field by field to
  `SG.model.create` of the same specification with the new inequalities, validates them as `create` does, shares the
  base's immutable arrays (units, cellUnits, peers, unitMeta, layout, cages, symbols, fixedCells) and copies its token.
  Only `create` mints a token, so equal tokens guarantee equal digits, cell count, ordered units, unit metadata and
  partial flags, cellUnits and peers. No caller uses it yet.
- T07: `withSigns` (`greater-than.js:106-123`) uses the derivation. Keyed by geometry: the DFS workspace
  (`dfs-solver.js:26-76`) with a lease (a workspace in use is never handed to a nested or concurrent call, which gets
  its own; its `model` is set per call), the tech-basic geometry, the techniques' complete-unit table and the fish info
  (N3's peer matrix would have used the same key; N3 is not merged). Per model: constraints plans and their extension
  data, tech-ineq analyses, combo tables and anything that reads signs or cages. Killer does not derive (its cage units
  change incidence).

**N4, graph and adjacency reuse (T13, conditional; `tech-chain.js:1272-1287, 1664-1680, 1706-1755`).** Not built:
T13a's admission gave wall 1.049 and CPU 1.007 over the five Killer Hell 2 pilot slots (it needed 1.15 and 1.0; every
puzzle unchanged), so T13b and its families are skipped and T14a follows T13a. The design below stays as the record.

1. *Admission first:* admission runs on the source at T13 entry, after T12 and including T08's commit (which has no
   N3 code: Q-IG5-8 (a)), against a test-side
   candidate containing the complete journal design below, timed on Killer Hell 2 pilot seeds with the journal overhead
   included. Both arms include the same provenance changes. No result from the old count-only N4/n4a replay satisfies
   this admission. Below 1.15 the task records "not built" with its numbers and ends.
2. *Design:* `groupedAttempt` keeps at most one entry per solve, in a WeakMap keyed by the solver's `ctx`: model
   identity, effective complete-unit table, group and work limits, copies of the candidates and values, the completed
   construction and its journal, the work position `run.work` at each `ctx.check()` the construction made, including
   the constructor's entry and pre-geometry checks as well as the charged and uncharged scan checks (`chargeGraph`,
   `tickGraph`, `:1078-1092`); and, once built, the adjacency with its own journal. Only `built.complete === true` is
   kept. A matching call replays the journal: it calls `ctx.check()` at each position; if the parent fails at check j
   with `budget.exceeded`, the constructor replay returns the complete reference result shape
   `{ nodes: [], weak: [], strong: [], complete: false, work: journal[j], capHit: null }`, exactly what `buildGraph`
   returns there; adjacency failures use the original search-phase error path, not this constructor-result shape;
   cancellation and any other error propagate unchanged; after the last check it returns the cached graph with the
   recorded work. The short and long searches' answers and allowances are never shared. The entry is replaced when the
   state differs and released with the `ctx`.
3. *Gate:* boundary mode at every check ordinal of a reused construction (SA-Astra's classic4 counterexample, report
   6.2, must pass), local caps, cancellation; E0 corpus; the kernel gate of 4.3.

### 4.5 Provenance (T09 to T12), no search change

**Versions are independent integers:** `generatorVersion` (the search; today's search is 1), `rating.ratingVersion`
(3, unchanged), the result wire (1 to 2), the history store (1 to 2), the cache schema (3 to 4). The exchange
document keeps `format: 'sudoku-generator/v1'`; its provenance is additive.

**`generatorVersion` (T09).** A pipeline constant (for example `SG.pipeline.GENERATOR_VERSION`, 1 until T18) copied
into every result, the wire, the cache key, history entries, JSON exports and exchange provenance. The normalized
configuration carries the effective version; before T18 only tests and the harness may request version 2; it is never
read from a URL or the UI; an unsupported value raises the existing `pipeline.invalidOption`.

**Wire v2 (T09; `pipeline.js:280-382`).** `v: 2`, with required `generatorVersion` (integer of at least 1), `timed`
(boolean) and `exact` (an own boolean). `fromWire` validates v2 strictly (a missing or mistyped required field throws
the existing `unexpected` error) and reads v1 through an explicit legacy branch (absent `exact` is false as today,
`timed` false, `generatorVersion` null for "not recorded"); other versions are rejected. The wire fixtures G09 to G13
stay version 1 and are read through the legacy branch until T18's artifact refresh.

**Cache schema 4 (T09; `cache.js:53, 119-150`).** Cache schema 4 explicitly includes the effective `generatorVersion`
and the current `SG.difficulty.RATING_VERSION` in its stable key, together with every effective option. Schema-3 entries
are not served. A timed result is never inserted under a canonical request key.

**History v2 (T10; `history.js`).** The store becomes `{ version: 2, entries }` under the default storage key
`sg.history.v2`, with a one-time read of `sg.history.v1` when no v2 store exists. Legacy entries stay recipe entries:
they keep their recipe fields (no missing producer version is filled with today's version) and regenerate on the current
path. The note of an earlier version (`madeEarlier`, `history.js:322-327`) shows for a recipe entry whose rating version
is absent or smaller, and, from T18, for every recipe entry made before version 2.

- *Identity.* A stored entry has a distinct kind from a legacy recipe. Its identity combines the complete normalized
  recipe identity, the recorded generator and rating versions, the result mode (`canonical` or `timed`) and a digest of
  givens, solution and structure. Two identical puzzles with different timed or canonical provenance therefore remain
  distinguishable.
- *Persistence.* Persist an owned JSON-safe encoding of the compact wire (wire v2 without `digLog`, `timings` and
  `work`), with explicit typed-array round trips and strict decoded validation. Reuse or factor the cache's data codec
  where appropriate, not its policy that only a current rating may be cached: historical snapshots must remain readable
  as historical data. Do not JSON-stringify raw typed-array wire fields without a codec.
- *Restore.* Restore through `app.showResult` as a stored or imported snapshot, never by `generate` or the cache-hit
  recovery route, and never set `fromCache: true` for this operation. With no saved dig log, use the existing
  unavailable-record replay (solution, structure and final puzzle only). Preparing score tables, printing or exporting
  must not regenerate a stored snapshot. The user guide says that compact history does not retain the original full
  generation replay. Omitted timings and work remain unavailable, not fabricated as zero.
- *Storage safety.* Keep the legacy bytes on migration or write failure, and do not let an older tab overwrite v2
  snapshots. An existing empty v2 store is intentional and must not re-import entries removed by the user. Memory-only
  mode and quota errors behave as today. Preserve the 100-entry policy; T10 measures the bytes of stored entries
  (classic9, mega16, samurai, Killer, Greater-Than) and stops with a QUESTION if 100 entries could exceed 2 MB. T10b
  measured 21,222 bytes for a samurai entry, so 100 of them take 2,122,200 bytes (1.2 % over); the pack author accepted
  it (a worst case that needs 100 samurai entries; a mixed list stays near 1 MB; on a quota error the stored list is
  kept and the new entries live in memory, `history.js` `write`), with no change to the snapshot or the 100 entries.
- The task pack pins the custom-key migration behaviour and the codec APIs before development; the developer does not
  choose them ad hoc.

**Print and export (T11; `export.js:145-186, 775-812`).** History-backed batch print and export restore stored entries
without regeneration; recipe entries regenerate as today.

**Provenance in exports and the Player (T11, T12; `player/js/ui/importer.js:456-468, 644-663`, the Player's store and
re-share path).** New generated results carry complete valid additive provenance,
`provenance: { generatorVersion, ratingVersion, exact, timed }`. When the source never recorded a generator version,
omit the provenance block rather than emitting `generatorVersion: null` into a schema requiring a positive integer or
stamping the current version. Old documents without the block remain valid. When present, validate and preserve its
recorded values through Generator export and Player import, storage and re-share; do not infer missing booleans from
matching level names. The timed-seed rule applies to both apps and every output representation: a timed puzzle remains
shareable as actual puzzle data, but any text, bundle, print or compact representation unable to carry timed provenance
omits a canonical seed-recipe claim. Worker wire v2 keeps its separate strict, required-field contract. The Player
shows nothing new.

### 4.6 Generator version 2 (T15 to T18; decided by Q-IG5-2 (a))

**Staging.** B1 and S7-tail run only when the effective generator version is 2. Until T18 the current version stays 1,
so the user-visible behaviour, the 520 hashes and every quick suite keep version 1, and tests and the harness run
version 2 explicitly. T18 makes version 2 current once B1 and S7-tail pass their gates, removes the version-1 branches
(old recipes regenerate on the current path, IG-S-Q01), and runs the authorized artifact refresh. A later search change
needs version 3.

**Solver hooks (T15; `core/js/engine/logical-solver.js`).** Two optional options: `onStep(id)`, called after each applied
step, and `stopBefore(id)`, called before each technique's `find`; when it returns true the solve ends with the new
status `'aborted'` (not solved). An aborted logical solve is never completed by DFS, including with
`stopOnStuck: false`. A value that is not a function raises the existing `solver.invalidOption`. Core stays
unaware of difficulty; the Player passes neither; without them every path is unchanged (E0).

**B1 (T16; `generator/js/engine/digger.js:292-317, 724-747`).** Stage A's `techniqueOracle` (when `maxScore` is finite)
and Stage B's `boundedObjective` follow the applied steps through `onStep`: P is the largest weight applied, W the sum
of weights applied. Before technique t (weight `w_t`) the solve stops when
`round(V + P' + workFactor * P' * log2(1 + (W + w_t) / P')) >= max`, with `P' = max(P, w_t)`, V the empty-cell term of
the initial givens and `workFactor` from `SG.difficulty.SCORING`, and max the band's exclusive upper edge. The refusal
is the existing `tooHard` (`REFUSED_TOO_HARD`, `oracle.reason = 'tooHard'`), with its existing texts. B1 is not applied
when max is infinite, nor to Greater-Than's `solveWithin`, canonical ratings, local search or refinement. Soundness
rests on two invariants that T16 asserts in tests: the ladder and every allowed subset are in non-decreasing weight
order, and the score never decreases when a step is added. The stop weight is computed once per applied step.

**S7-tail (T17; `generator/js/engine/full-grid.js:241-292`).** A new option `tail: 'luby'`, passed only by the digger's
grid call (`digger.js:2067`) under version 2; the Jigsaw layout check keeps its node-budgeted behaviour. With it:

- restarts 0 to `maxRestarts - 1` are unchanged;
- restart `maxRestarts + k - 1` (k = 1, 2, ...) gets `maxBacktracks = threshold * luby(k)` (1, 1, 2, 1, 1, 2, 4, ...)
  instead of `Infinity`;
- a ceiling `C = max(2,500,000, 2 * maxRestarts * (threshold + 1))` on the call's total failed guesses (backtracks), so
  the unchanged prefix can never reach it (with the default options the prefix is at most 50 x 18,451 = 922,550);
  each search gets at most `C - total - 1`, so the total never exceeds C;
- when nothing remains the call throws `fullGrid.workLimit`, an unknown outcome, distinct from
  `fullGrid.unsatisfiable`, which keeps meaning that a completed search found no grid; the error code is
  `fullGrid.workLimit` and `error.fullGrid.workLimit` is its translation key;
- reaction (IG-S-Q07): the digger retries the attempt's grid with forks `grid#a.1` and `grid#a.2`; if all three end with
  `fullGrid.workLimit`, the attempt is counted and skipped; a request whose every attempt ends so fails with
  `error.fullGrid.workLimit`; the 120 s request guard stays the backstop;
- trace: tail restarts use the existing `fullGrid.restart` text with their actual limit; a ceiling stop emits the new
  step `fullGrid.limit`; retry, skip and error events explain the actual subsequent action separately;
- inputs: in bounded mode the threshold, restart count and ceiling are validated as finite safe integers; T17 defines
  a test seam for a small ceiling and keeps the complete-unsatisfiable and unknown outcomes apart.

Sizing (V): the largest successful MS18c grid used 61,037 backtracks; S-AV11's bounded grid 4 used 251,692.

**Activation and artifacts (T18; authorized by Q-IG5-2 (a)).** The current version becomes 2; the version-1 branches
go; both quick sets run; the 520 check runs; every changed key is named with its cause (harness e1 or census on that
key) and the fixture is rewritten only here, by `--hash-merge --update-hashes`; pinned replay expectations, the wire
fixtures (to v2) and `help-examples.js` (through its generator) are refreshed only if their content changes, each
listed with its cause. Expected (A): no hash changes (S7-tail changes none of the 160 regression-seed grids; B1 keeps
every puzzle of completed unbounded runs), some Generation Steps reasons change.

### 4.7 Anytime result, S6 with B3 (T19, T20; decided by Q-IG5-3 (a))

- **Checkpoints (T19).** A private callback in the digger and the pipeline fires only for a candidate with a complete
  canonical rating, matching model, givens and solution, and a passed uniqueness check: ordinary completed samples,
  keeper improvements (refinement, local search) and valid variant-structure keeper improvements; never a partial
  graph, a pending count or an incomplete rating. One declared comparison is used in the worker and the coordinator:
  lower quality first; ties by `(attempt, sourceRank, ordinal)`, where the source ranks are ordinary completed sample
  = 0, keeper candidate = 1, terminal local-search result = 2. Sample ordinals are sample indices; keeper ordinals are
  the deterministic offer order within that attempt, including structure, refinement and local-search offers;
  terminal-search ordinals identify the entered search. No rank or ordinal is derived from arrival time, elapsed time
  or a new RNG draw. The worker publishes an improvement of this whole tuple, including an equal-quality checkpoint
  with a better origin, as owned copies: session, request, versions, origin, quality and the result as wire v2. The
  coordinator validates session, request, version and origin fields before considering a message and applies the same
  comparator over already received, validated checkpoints. The main-thread lane keeps the same checkpoints in memory.
  The selected timed result need not be the seed's canonical final result; `exact` and `timed` stay independent. No
  visible behaviour changes in T19.
- **Deadline (T20).** The request starts at the accepted `generate` call, readiness and startup waiting included. At the
  request-wall 120 s guard the coordinator latches: it stops the worker and returns the best received checkpoint by the
  comparator above, with `timed: true` and the warning `generation.timed`, plus `difficulty.approximate` when it is not
  exact and `difficulty.shallow` when it is in band but not required. Without a checkpoint the request fails as today
  (`error.budget.exceeded`). Cancellation stays a cancellation and a non-time error stays an error, never a timed
  success; nothing received after the latch replaces the answer. A timed result goes to history with `timed: true` and
  the note `history.item.timed`, is never written to the cache and is never exported as its seed's canonical result.
  A busy or non-preemptible main-thread piece observes the deadline only at its next safe boundary (a documented
  limitation). With a future pool, any received validated checkpoint is eligible.
- **Clock policy.** Today the single-worker and main-thread clients charge 120 s of active execution, excluding time
  handed back between slices (3.3); IG-S-Q02 fixed the request wall time for a pool. T20 applies the request-wall
  deadline to these modes too, counting elapsed waiting time, so background and slow-device outcomes can change even
  though the search is unchanged. The owner approved this extension (Q-IG5-3 (a)).

### 4.8 Hell 1 bounded diagnosis (T21; IG-S-D3)

Test-side, on the version-2 generator (after T18): classic9, diagonalX
and samurai Hell 1, five fresh diagnostic seeds each, frozen and priced in its manifest. For each evaluated candidate:
whether the floor is reached (`difficulty.certifyFloor`,
`difficulty.js:412-435`, with the frozen floor techniques and canonical uniqueness assumptions), the nishioDeep and
nishio steps, the other points against the window of its E (strict unrounded score below 3,599.5), overshoot to Hell 2,
caps, budget exits and timeouts. Output: counts per outcome class in `docs/improve-generating/hell1-diagnosis.md`. No
production filter; Hell 1 stays unoffered; the route is an owner gate after it (O-2). Outcome (T21; Q-IG5-11 (c)):
15 of 15 requests approximate, 4,747 in-band candidates of 18,554 and none needing the Hell 1 tier, every use of the
deep step in Hell 2; the owner routed Hell 1 to the rating feature as a request (O-6), recorded only: an investigation,
not authorization or proof of a rating change. Hell 1 stays unoffered in this feature.

### 4.9 Requalification and publication (T22, T23; decided by Q-IG5-4 (a))

One complete current-source run of the unchanged protocol (`qualify.js`, 135 cells, `--jobs=4`, the 120 s guard,
complete cohorts), after the closure of every approved change (T18 and T20), planned in supported
per-cell invocations under its separately priced and approved manifest (8.3) and merged with the existing merger without
changing its protocol. MS18c's approximately 2.8 hours is historical context, not this run's bound or its price. The
approved manifest (Q-IG5-12 (a)) totals 11,558 s; its cells pool their allowances under the gate of T22b step 2
(before each cell its full 540 s ceiling plus the remaining file-only bounds are reserved), so the run never uses
more. T23 publishes only cells that pass, after the owner accepts them: `difficultySupport`, `generator/design.md`
9.1, both guides in both languages. S-OD7 and Hell 1's status are kept. The owner accepted all six cells that the
requalification offers again (Q-IG5-13 (a)); the publication table is
`tasks/improve-generating-v5/T23-publication-table.md`.

Publication also aligns `generator/tests/fixtures/perf-helper.js`'s active `PERF_TARGETS` data and the corresponding
current-population assertions with the accepted offers and design 9.1. This is an explicit T23 fixture-data edit, not
permission to change puzzle fixtures, regression hashes, historical GQ or GP ledgers or test semantics. Targets of
retained offered cells stay unchanged. Newly offered cells receive the documented new-cell rule (`perf-helper.js:57`;
`generator/design.md` 9.1) from the raw new qualification p95 `q`:
`min(boardBudget, max(previousSelectedLevelTarget, ceil(3 * q)))`, with the previous target zero
when none exists, processed in global level order. Do not cascade a new value into an otherwise retained target, fit a
target to a GP miss, or call this a new GP measurement. Removed offers leave the active population while their
historical records remain unchanged. Keep the qualification's measured source identity and record the publication
identity separately; list the support, target and document-only diff that shows why publication does not invalidate
the measured generation behaviour; never re-merge old ledgers as if they were measured on the published source. Quick
checks show that offered cells, active target entries and the guides and design agree. The pack author supplies and
reviews the derived publication table after T22 and before T23 starts; the developer does not select new target values.

### 4.10 Shown texts (English and Vietnamese)

Every text goes through `SG.i18n.t()` in `generator/js/ui/locale.en.js` and `locale.vi.js`, or the history fragment of
`generator/js/ui/history.js`.

| Key | Task | English | Vietnamese |
|---|---|---|---|
| `history.item.earlier` (changed) | T10 | Made by an earlier version; selecting this entry generates the puzzle again with the current generator and rating model. | Do phiên bản cũ hơn tạo; chọn mục này sẽ tạo lại đề bằng trình sinh đề và mô hình tính điểm hiện tại. |
| `history.item.earlier.title` (changed) | T10 | This entry stores the seed and settings, not the puzzle. Generating it again uses the current generator and rating model, so the puzzle, difficulty level or score may change. A compatible cached result may be reused. | Mục này lưu seed và các tùy chọn, không lưu đề. Khi tạo lại, trình sinh đề và mô hình tính điểm hiện tại được dùng, nên đề, mức độ khó hoặc điểm có thể thay đổi. Có thể dùng lại kết quả trong bộ nhớ đệm nếu còn phù hợp. |
| `history.open.stored.title` (new) | T10 | Open this saved puzzle | Mở đề đã lưu này |
| `fullGrid.limit` (new, Generation Steps) | T17 | Work limit reached after {backtracks} dead ends. | Đã chạm giới hạn công việc sau {backtracks} ngõ cụt. |
| `error.fullGrid.workLimit` (new) | T17 | The search for a complete grid of {variantId} reached its work limit. Try another seed. | Việc tìm lưới đầy đủ cho {variantId} đã chạm giới hạn công việc. Hãy thử seed khác. |
| `fullGrid.retry` (new, Generation Steps) | T17 (pack T17b) | Attempt {attempt}: trying grid retry {retry} of 2. | Lần thử {attempt}: thử lại lưới lần {retry} trong 2 lần. |
| `fullGrid.skipped` (new, Generation Steps) | T17 (pack T17b) | Attempt {attempt}: all three complete-grid searches reached their work limit; skipping this attempt. | Lần thử {attempt}: cả ba lần tìm lưới đầy đủ đều chạm giới hạn công việc; bỏ qua lần thử này. |
| `generation.timed` (new warning) | T20 | The time limit was reached, so this is the best checked puzzle found so far. Its seed may not give this puzzle again. | Đã hết thời gian nên đây là đề tốt nhất đã được kiểm tra tìm được đến lúc này. Seed của đề có thể không tạo lại đúng đề này. |
| `history.item.timed` (new) | T20 | Returned at the time limit; its seed may not give this puzzle again. | Được trả về khi hết thời gian; seed của đề có thể không tạo lại đúng đề này. |
| `export.playOnline.intro` (changed; the export fragment of `export.js`) | T11 | The player gets every puzzle of the list, as it was saved; only an entry saved by an older version is generated again first, which can take a moment. | Trình chơi nhận mọi đề trong danh sách, đúng như khi lưu; chỉ mục do phiên bản cũ hơn lưu mới được tạo lại trước, việc này có thể mất một lúc. |

`fullGrid.retry` and `fullGrid.skipped`: added during break-tasks (finding 14 of
`tasks/improve-generating-v5/review-1.md`) as a technical detail within the SAs' authority; no owner decision.
`export.playOnline.intro`: changed during T11 (ruling), because saved puzzles no longer generate again; the same
authority, no owner decision.

B1 adds no text: its refusals use the existing `tooHard` texts.

### 4.11 Compatibility, both apps, memory and documents

- Classic scripts on `SG`, no build step; the default `file://` main-thread lane and the request's single execution lane
  (no intra-request pool) are unchanged. No new file
  is planned in `core/js`; if one is needed it goes into both apps' lists (`index.html`, `tests.html`,
  `tests/node-runner.js`, the Player's `help.html`, the Generator's `js/worker/gen.worker.js`) in the same task.
- The Player shares the core engine: every kernel is E0, so its hints and solver output do not change; the Player's
  complete quick set runs in every task that touches `core/`.
- Determinism: a request gives the same puzzle on every machine; a timed result is the stated exception.
- Memory: the N2 plan per geometry and complete-unit table, the shared N6 geometry (no N3 peer matrix: N3 is not
  merged), one N4 entry per solve; all keyed weakly and released with their keys.
- Documents, in the task that changes the behaviour, in both languages: finder headers (tech-als, tech-fish,
  tech-subset, tech-chain), `generator/design.md` (caches, versions, B1, S7, S6), `DEVELOPERGUIDE.md` and
  `DEVELOPERGUIDE.vn.md` (versions, wire v2, history v2, cache 4, exchange provenance, solver hooks, full-grid tail,
  harness commands), `USERGUIDE.md` and `USERGUIDE.vn.md` (saved puzzles and their compact replay, earlier-version
  note, time-limited results, new offers). Both `help.test.js` suites check the guides.

## 5. Decisions

### 5.1 Owner decisions in force

Only the owner can amend these; the last column says how plan v5 applies them.

| ID | Decision | Decided by | Date | Source commit | Plan v5 |
|---|---|---|---|---|---|
| IG-S-Q01 | `generatorVersion` and history version 2 (stored puzzle and provenance) ship in phase 1, before the search changes; version-1 entries regenerate on the current path with a notice that they may differ | owner (`ask_user`, email) | 2026-11-14 | `8f6dfe01` (full text at `477cd53`) | Kept: T09 to T12 before T15 to T18; print, export and Player provenance included as part of it |
| IG-S-Q02 | With a pool, the 120 s guard is the wall time of the request from its start | owner | 2026-11-14 | `8f6dfe01` | **Extended by Q-IG5-3 (a):** S6 applies the request-wall deadline to the single-worker and main-thread modes too, which today count active time (4.7) |
| Phase 0 | Official measurements start once difficulty-v3 freezes; prototypes are test-side harnesses | owner | 2026-11-14 | `8f6dfe01` | Fulfilled: the catalogue is frozen |
| IG-S-D1 (OD-S5) | Selective pooling up to four workers with an early-hit path and a serial fallback; default enablement after the frozen CPU, cold-wall and ready-wall results; a phone-class check before mobile | owner | 2026-11-15 | `099bef18` | Kept as the policy if a pool is admitted (O-1); no pool in the mandatory scope |
| IG-S-D2 (D10/A8) | A narrowed, separately costed harness repair after MS18e on the attested frozen source, with actual native and no-op parity and no fallback to the old engine; the round priced afterwards; no provisional time carries over | owner | 2026-11-15 | `099bef18` | **Amended by Q-IG5-1 (a):** a new current-source harness (T02, T03) under the same parity and no-fallback rules replaces the repair of unused adapters. Scope approval unblocks the foundation work only; each validation manifest of 8.3 (foundation self-checks, the campaign after T03, the qualification) is priced and needs its own owner approval |
| IG-S-D3 (OD-S3) | Bounded diagnosis while Hell 1 stays unoffered; a hypothesis or a priced plan for anything more; no bank before the final catalogue | owner | 2026-11-15 | `099bef18` | Kept: T21 |
| IG-S-D4 | Inner width four and outer `--jobs=1` for paired timing and budget verdicts, serial controls at outer `--jobs=1`; throughput studies apart; difficulty-v3's qualification unchanged | owner | 2026-11-15 | `099bef18` | Kept: serial kernel verdicts at outer `--jobs=1`; a pool item would use width four; T22 uses the unchanged protocol |
| IG-S-D5 | The reduced staged frozen round F0 to F6, each with its stop condition; the Nightmare screen and the attempt sweep retired; cohorts of 20 or more costed after the repair | owner | 2026-11-15 | `099bef18` | **Amended by Q-IG5-1 (a):** F0 to F6 realised by plan v5's tasks (4.2); the phase-1 kernels start on the analyses' profiles before T14's profile; F2 and F5b only for an admitted pool; every timed cohort runs only inside an approved manifest (8.3) |
| IG-S-D6 | No preliminary SM5 before the freeze | owner | 2026-11-15 | `099bef18` | Kept (moot after the freeze) |
| Q-IG5-0 | Set-up: this repository only, branch `improve-generating`, base `7761da17`, documents in `docs/improve-generating/`, `plan.md` replaced by version 5, task pack `tasks/improve-generating-v5/` | owner (Discord) | 2026-11-27 | `5608985e` | Kept |
| Q-IG5-1 | (a): the serial-first scope and order of plan v5 and the new realization of IG-S-D2 and IG-S-D5 are approved, with separate owner approval of the priced validation manifests of 8.3 | owner (Discord ai-ws-2) | 2026-11-27 | `a9a013da` (full question and answer text in `clarifications.md` there) | In force; amends IG-S-D2 and IG-S-D5 |
| Q-IG5-2 | (a): generator version 2 = B1 and S7-tail, activated once after the provenance work, with the artifact refresh its activation task lists | owner (Discord ai-ws-2) | 2026-11-27 | `a9a013da` (as above) | In force: T15 to T18; decides OD-S1 |
| Q-IG5-3 | (a): the anytime (time-limited) result at the 120 s guard, in phase 2, independent of any pool, with the request-wall deadline in the single-worker and main-thread modes as well | owner (Discord ai-ws-2) | 2026-11-27 | `a9a013da` (as above) | In force: T19, T20; decides OD-S2; extends IG-S-Q02 |
| Q-IG5-4 | (a): one complete requalification under the unchanged protocol after the closure of every approved change, under its separately priced and approved manifest, then publication of the passing cells after the owner's acceptance, with the `PERF_TARGETS` alignment under the new-cell rule | owner (Discord ai-ws-2) | 2026-11-27 | `a9a013da` (as above) | In force: T22, T23 |
| Q-IG5-7 | (b): N1 merged as a one-time exception; its Killer Hell 2 target recorded as failed (wall 1.079); later kernels keep the rule | owner (Discord ai-ws-2) | 2026-11-27 | `806ef940` (full question and answer text in `clarifications.md` there) | In force: T04 (evidence `H/evidence/T04/stats.txt`); an exception to the pass rule of 4.3 (IG-S-Q20), which stays in force for N2, N3, N4 and N6 |
| Q-IG5-8 | (a): N3 not merged (mega16 Nightmare 1.084 < 1.10 on its full 20-slot cohort); the code is kept as `evidence/T08/candidate.patch` | owner (Discord ai-ws-2) | 2026-11-27 | `fab92987` (full question and answer text in `clarifications.md` there) | In force: T08 closes with its evidence only (`H/evidence/T08/stats.txt`); the pass rule of 4.3 applies unchanged |
| Q-IG5-9 | (a): a reserve of five quick sets for fix rounds, 5 x (Generator 910 s + Player 190 s) = 5,500 s, each use logged in `allowance.json` with its task and reason | owner (Discord ai-ws-2) | 2026-11-28 | `ae8f7ff2` | In force: a priced amendment of the campaign (8.3) for quick sets only; first use T10c; check-list 4.5 states the rule |
| Q-IG5-10 | (b): no pilots in this feature for the five items the T14 screen nominates (N5, N1b, N8, N7, S5a); T22 requalifies the planned bundle; the nominations stay as named items for a later feature or version | owner (Discord ai-ws-2) | 2026-11-28 | `61c9f699` (full question in `clarifications.md` there; the SAs' rulings in `tasks/improve-generating-v5/T14c-admission-rulings.md`) | In force: no item is admitted from T14 (N5a, K2 and N4b cannot reach the gate); phase 4 is empty in this feature; T22 follows T18 and T20 only; O-1 not triggered |
| Q-IG5-11 | (c): the Hell 1 route after T21 is a request to the rating feature (its Hell 1 calibration, O-6), recorded only: an investigation, not authorization or proof of a rating change; Hell 1 stays unoffered in this feature, and later changes require separate approval and qualification | owner (Discord ai-ws-2) | 2026-11-28 | `f0094bf6` (full question in `clarifications.md` there; evidence `hell1-diagnosis.md`) | In force: closes O-2; O-6 carries the request; no code in this feature |
| Q-IG5-12 | (a): `qualification.json` approved as priced (11,558 s; 138 families, 139 invocations), with the pooled gate: before each cell its full 540 s ceiling plus the remaining file-only bounds are reserved, file-only deadlines are enforced and every actual second is charged; an overrun that ends before 540 s keeps its result | owner (Discord ai-ws-2) | 2026-11-28 | `f0094bf6` (full question in `clarifications.md` there); approval recorded in the manifest and `allowance.json` at `c60f806e` | In force: T22b (step 2 and its stop point); check-list 4.5 |
| Q-IG5-13 | (a): all six cells that the requalification offers again are accepted for publication (Greater-Than Normal and Expert, Jigsaw 9 Nightmare, mega16 Nightmare, Samurai Hell 2, Sohei Nightmare), so 85 of the 135 cells are offered; T23 applies `tasks/improve-generating-v5/T23-publication-table.md` (2026-11-28) as written, the two heavy-suite `PUBLISHED` lists included (edit only, never run; this answer is the owner's request that AGENTS.md requires) | owner (Discord, 20:18 +07:00, message 1576225687646376109) | 2026-11-28 | `65904934` (full question in `clarifications.md` there) | In force: T23 |
| OD-S1 (plan v4) | A new generator-algorithm version for the changed search | owner | 2026-11-27 | `a9a013da` | **Decided by Q-IG5-2 (a)** |
| OD-S2 (plan v4) | At the time guard, return the best validated puzzle with a warning (S6) | owner | 2026-11-27 | `a9a013da` | **Decided by Q-IG5-3 (a)** |
| S-OD7 (difficulty-v3) | Killer Hard and Expert withheld until a later calibration; no weight change inside v3 | owner | recorded in difficulty-v3 | — | Kept: speed re-offers nothing |

### 5.2 Plan-author answers in force

IG-S-Q03 to IG-S-Q27 as listed in plan v4 section 7 (`7761da17`; text at `477cd53`), read as follows (SA readings, no
change): Q04 (S4 under the version) now covers B1; Q07 (total ceiling under the version) covers S7-tail; Q13 (timed
results) covers S6; Q19 (contract boundary) is made precise by 4.1; Q20 and Q27 (kernel gate, CPU statistic) are applied
by 4.3; Q22, Q24 and Q26 (protocol, telemetry, F5b) apply to an admitted pool only; Q23 to T21. Q06 and Q12 stay
superseded.

### 5.3 SA technical decisions of this plan

Decided by SA-Opus and SA-Astra on 2026-11-27 (round-1 documents at `607edac9`; reasons in [report.md](report.md)).

| ID | Decision |
|---|---|
| TD-1 | S7-tail replaces B2: restarts 0 to 49 unchanged, then threshold x Luby, a total ceiling and an explicit unknown outcome |
| TD-2 | N4 only as completed-only reuse with a guard-prefix journal, conditional on its admission measurement (not built: T13a, wall 1.049, CPU 1.007) |
| TD-3 | N5, N5a, N7, N8, K2, S5a, N1b and N4b only through the admission profile of T14 |
| TD-4 | Kernel targets, controls, thresholds, cohorts and the extension rule of 4.3 |
| TD-5 | B1 applies to the ordinary bounded oracles (Stage A and Stage B) only |
| TD-6 | The version-2 bundle is staged on an unreleased path and activated once (T18) |
| TD-7 | History v2 stores the compact result without dig log, timings and work; a restored entry replays only its solution, structure and final puzzle |
| TD-8 | The comparator fails on missing, extra or duplicate keys and exits non-zero on any difference |
| TD-9 | Confirmation cohorts use fresh seeds derived as in 4.3; MS18c seeds are the fitting and diagnostic population |
| TD-10 | S6 uses one checkpoint comparator, quality then `(attempt, sourceRank, ordinal)`, in the worker and the coordinator |

### 5.4 Later owner gates

No owner question is open: Q-IG5-1 to Q-IG5-4 and Q-IG5-7 to Q-IG5-13 are decided (5.1). The later owner gates are
named open items (section 9): the priced manifests of 8.3 (the foundation self-checks, the validation campaign after
T03 and the qualification before T22, all approved; O-8) and the pool's enablement only if T14 admits a pool item
(O-1, not triggered). The Hell 1 route after T21 (O-2) is decided by Q-IG5-11 (c). The owner accepted the offers
for T23 (Q-IG5-13 (a)).

## 6. Acceptance criteria

### 6.1 Business

| ID | Criterion | How it is verified |
|---|---|---|
| B-1 | Phase 1 changes no puzzle, rating, hint or Generation Steps for any seed | T-2 and T-4 in every phase-1 task and in T14 |
| B-2 | A puzzle saved after T10 opens, prints and exports as stored, without regeneration, and replays its solution, structure and final puzzle (not the original full generation replay); an older entry regenerates and shows the note when its versions are earlier; texts in English and Vietnamese | Quick `history`, `export`, `i18n` and `help` suites; a manual check in both languages from `file://` and from a server at the repository root, recorded in T10 and T11 |
| B-3 | Version-2 search changes are limited to the specified mechanisms and inherited-guard effects. Every observed difference in the declared validation corpora is classified by cause; this is not an enumeration of all changed seeds in the 32-bit seed space. S-AV11 completes inside the guard | T17 census and S-AV11 run; T18 hash check |
| B-4 | A request that reaches the 120 s guard with a validated checkpoint returns that puzzle with the time warning; without one it fails as today; a timed result is never cached or exported as its seed's canonical result | T20 tests (T-11) |
| B-5 | Offers change only through the complete requalification and the owner's acceptance; S-OD7 and Hell 1's status are kept | T22 record; T23 review |
| B-6 | For each of the nine cells of 3.1 the requalification reports hits and p95 against budget; the projection of 3.4 is not a promise | T22 record |

### 6.2 Technical

| ID | Criterion | How it is verified |
|---|---|---|
| T-1 | The harness detects every synthetic failure, reproduces the pinned hashes of its corpus, gives identical native and no-op records, and reports the withdrawn N4 prototype as a failure | T02, T03 self-tests, logs in the task evidence |
| T-2 | E0: every recorded field equal on the corpus (4.2) | Harness `e0` |
| T-3 | Guard prefix and caps: boundary records equal for the changed finders at every injected check ordinal and cap boundary; cancellation and unexpected errors propagate with no record | Harness `boundary` |
| T-4 | The 520 regression hashes unchanged after every equal-result task and at T14 | Check-only, inside the approved manifest: `node tests/perf.js --hash-key=<variant/level> [--hash-from=N --hash-count=N] --hash-record=<ledger.json>` per shard through `Invoke-Dv3Node` (a bounded seed selector where a whole key would not fit in 540 s), then `node tests/perf.js --hash-merge=<directory> --check-hashes`; never `--update-hashes` outside T18 |
| T-5 | Targeted quick suites during the task; both complete quick sets green at its end (`cd generator && node tests/node-runner.js`; `cd player && node tests/node-runner.js`; shards as in `docs/difficulty-v3/recovery-quick-cost.md`); no test weakened, skipped or deleted; public shapes unchanged | Runner output in the task evidence |
| T-6 | The kernel gate of 4.3 | Harness `plain` on the frozen cohorts |
| T-7 | Geometry and state isolation: a derived model equals `SG.model.create`; alternating models of one geometry with different signs give the reference results; Killer models never share cage data; a DFS workspace is never shared by nested or concurrent calls; an N4 entry never survives a state change or its solve | New unit tests in the touched suites; harness `e0` |
| T-8 | Provenance: strict wire v2, explicit v1 decoding, other versions rejected; cache keys with the generator and rating versions; history v1 data kept on a failed write; stored entries restored in selection, print and export without regeneration; the Player keeps provenance through import and re-share; old documents and tokens still import. Tests cover persistent storage round trips, identical-content timed versus canonical entries, legacy export with an unknown producer, historical-version snapshot restore, unavailable replay without regeneration, failed migration, deliberate empty history and timed Player re-share; no old fixture is rewritten merely to satisfy these new cases | Quick `pipeline`, `worker`, `cache`, `history`, `export`, `result-view`, `i18n`, `ui-contract`, `help` (Generator) and the Player's importer, store and exchange suites |
| T-9 | B1 is E1 on the corpus (version 2 against 1); a soundness counter (every B1 stop solved to its end test-side) finds no in-band completion; unit tests of the bound (rounding edge, infinite max, allowed subsets, later-technique minimum); an aborted solve is never completed by DFS | Harness `e1`; quick `digger`, `difficulty-floor`, `technique-weights` and `logical-solver`, with the few new bound and abort cases added to these quick suites |
| T-10 | S7-tail: every MS18c generation-grid fork (21,978) and every model identical under version 2; S-AV11 returns the archived puzzle; injected small ceilings exercise unknown, retries and the error; a completed unsatisfiable search stays `fullGrid.unsatisfiable`; total failed guesses never exceed C; trace on and off give the same grid | Harness `census`; quick `full-grid`, `digger`, `pipeline` and `model`, with focused Jigsaw caller and retry cases added to these quick suites; the manual `jigsaw` suite is neither invoked nor edited under this gate |
| T-11 | Fake-clock tests in worker and main-thread modes: a checkpoint before the deadline is returned timed; none gives the failure; cancellation and non-time errors unchanged; stale, malformed or invalid-origin or invalid-version messages ignored; no late replacement; the tuple winner, including an equal-quality keeper posted before an ordinary sample, reverse message delivery and exact timed checkpoints; no cached canonical result | Quick `worker`, `pipeline`, `history`, `result-view` |
| T-12 | Activation: version 2 current; every changed hash key named with its cause; artifacts refreshed only in T18, each listed | T18 evidence; authorized by Q-IG5-2 (a) |
| T-13 | Both guides in both languages and `generator/design.md` updated with the behaviour; both `help.test.js` suites green | Quick `help` suites; review |
| T-14 | One complete record of the unchanged protocol, merged with the current source identity | T22 merger output |

## 7. Risks

| Risk | Mitigation |
|---|---|
| A work, check or prefix drift (N2, N4) changes the dig path through a check-counted quota | Transcript digests, boundary mode at every ordinal, 520 checks; the harness proves it catches the known-bad N4 |
| A geometry cache picks up sign- or cage-dependent data (N6) | Opaque token minted by `create` only; derive equals create; per-model sign and cage data; Killer excluded; DFS lease |
| Core changes affect the Player | E0 by construction; the Player's complete quick set in every core task |
| Single-request projections are optimistic; p95 ranks change | Held-out kernel cohorts; the requalification decides; the admission profile names what still fails |
| Version 2 surprises (inherited budgets, tail seeds) | Staged path, `e1` and census gates, T18 names every change |
| History storage grows or hits the quota | Compact entries, measured bytes, the 100-entry limit, old data kept on a failed write |
| S6 races (late checkpoints, cancellation) | One latch; fake-clock tests; no wall-clock sleeps as proof |
| The harness itself is wrong | Self-tests, pinned-hash reproduction, no-op parity, known-bad detection |
| A kernel misses its gate | Not merged; QUESTION to the pack author; the other kernels proceed |
| Killer Hell 2, Greater-Than Nightmare and sohei Nightmare stay over budget | T14 profile and admission; phase-4 items with their own gates; the owner decides offers |
| Hell 1 has no generator-side remedy | T21 diagnosis, then the owner's route (O-2) |
| Timing on a shared machine | The lock helper, outer jobs 1, ABBA order, approved manifests whose admission limits hold a command that cannot fit |
| Browser against Node | Kernel ratios are Node; offers follow the Node protocol; browser and device checks only for a pool |

## 8. Phases and tasks

### 8.1 Phases

| Phase | Tasks | Version | Gate to continue |
|---|---|---|---|
| 0. Foundation | T01 to T03 | none | The plan final (Q-IG5-1 (a)); the foundation self-check manifest approved (8.3) before T02 and T03 run their self-checks; T-1 |
| 1. Equal results and provenance | T04 to T14 | 1 | The validation campaign manifest approved (8.3) before any kernel confirmation or 520 run; every task: T-2 to T-8 as listed; T14: both complete quick sets, the complete 520 check, the admission report |
| 2. Version 2 and anytime result | T15 to T20 | 2 from T18 | Decided (Q-IG5-2 (a) for T15 to T18, Q-IG5-3 (a) for T19 and T20); T-9 to T-12 |
| 3. Diagnosis, requalification, publication | T21 to T23 | 2 | Q-IG5-4 (a); the approved qualification manifest for T22; the owner's acceptance of offers for T23 (Q-IG5-13 (a)) |
| 4. Admitted items | from T14's report | per item | Their own costed tasks and owner gates (none in this feature: T14 admitted no item, and Q-IG5-10 (b) runs no pilot) |

### 8.2 Task outline

Sizes: S about 100 to 300 changed lines, M 300 to 800 (code only). One task at a time, in this order; the only
conditional task, T13, is recorded and skipped if its admission fails.

| ID | Task | Size | Depends on | Gate |
|---|---|---|---|---|
| T01 | Manifests: source identity, the cells of 3.1, the correctness corpus (MS18c and regression seeds), the fresh confirmation and diagnostic seeds derived as in 4.3, the kernel table of 4.3, statistics, and the priced foundation self-check manifest of 8.3; `docs/improve-generating/harness.md` started | S | — | A file-only validator checks the deterministic seed derivation, disjointness, and every row that claims the frozen record against it; no timing |
| T02 | Harness: loader, recorder, comparator, `e0`, `e1`, `plain`, `census` | M | T01 | T-1 (its part) |
| T03 | Harness: `boundary` mode with transcript and injections on its finite manifest; then the SAs price the validation campaign manifest for the owner (8.3) | M | T02 | T-1, including the known-bad N4 detection |
| T04 | N1 finned-fish pruning, focused tests | S | T03 | T-2, T-3 (fish), T-4, T-5, T-6 (N1) |
| T05 | N2 Leftovers plan with interleaved charge replay, focused tests | S/M | T04 | T-2, T-3 (Leftovers), T-4, T-5, T-6 (N2) |
| T06 | Geometry identity and model derivation API in `model.js`, no caller yet | M | T05 | T-2, T-4, T-5, T-7 (derive equals create) |
| T07 | Greater-Than adoption, geometry-keyed scratch with the DFS lease, memory note | M | T06 | T-2, T-4, T-5, T-6 (N6), T-7 |
| T08 | N3 ALS-XZ pair phase, private masks, geometry-keyed peer matrix, header text, focused tests (gate failed; not merged, Q-IG5-8 (a)) | S/M | T07 | T-2, T-3 (ALS, record limits), T-4, T-5 (record shape test unchanged), T-6 (N3) |
| T09 | `generatorVersion`, wire v2 with the v1 decoder, cache schema 4, developer guides | M | T03 | T-2 (puzzles unchanged), T-4, T-5, T-8, T-13 |
| T10 | History v2: stored entries, conversion, restore on selection, notes and texts (4.10), byte measurement, user guides | M | T09 | T-4, T-5, T-8, T-13, B-2 |
| T11 | History-backed print and export restore; provenance in Generator exports | S/M | T10 | T-5, T-8, T-13, B-2 |
| T12 | Player: provenance kept through import, storage and re-share | S/M | T11 | T-5 (Player complete set), T-8, T-13 |
| T13 | N4 (conditional): admission measurement on the source at T13 entry with the complete journal candidate, then the journal replay (not built: the admission failed; the replay is skipped) | M | T08, T12 | Admission record; then T-2, T-3 (forcingChain family, every ordinal), T-4, T-5, T-6 (N4), T-7 |
| T14 | Phase-1 closure: complete quick sets, complete 520 check, full `e0` corpus against `1cfc810c`, admission profile and report, design notes | S + machine | T13 | T-2, T-4, T-5, T-13; report in the task evidence |
| T15 | Solver hooks `onStep`, `stopBefore`, status `'aborted'` | S | T14 | T-2 (default path), T-4, T-5 |
| T16 | B1 on the version-2 path, soundness tests | S/M | T15 | T-4 (version 1 unchanged), T-5, T-9 |
| T17 | S7-tail on the version-2 path: schedule, ceiling, unknown outcome, retries, texts | S/M | T16 | T-4 (version 1 unchanged), T-5, T-10 |
| T18 | Version-2 activation and the authorized artifact refresh, guides and design | S + machine | T17 | T-5, T-12, T-13 |
| T19 | Validated checkpoints and their comparator, worker and main-thread | M | T18 | T-2, T-4, T-5 |
| T20 | Anytime result at the request-wall guard, clock policy, timed storage, texts, guides | M | T19 | T-5, T-8, T-11, T-13 |
| T21 | Hell 1 bounded diagnosis (test-side) on the version-2 generator | S/M | T18 | Report with all outcome classes; within its approved manifest |
| T22 | Requalification, complete record and merge | machine + S | T18 and T20 (the closure of every approved change) | T-14 |
| T23 | Publication of what passes, after the owner's acceptance, with the `PERF_TARGETS` alignment of 4.9 | S/M | T22 | B-5, B-6, T-5, T-13 |

With the owner's answers (5.1) the dependencies are resolved: T15 to T18 exist; T19 and T20 follow T18; T21 diagnoses
the version-2 generator after T18; T22 follows the closure of every approved change (T18 and T20) and its approved
qualification manifest; T23 follows T22 and the owner's acceptance of the offers. Only T13 stays conditional, on its
admission measurement.

### 8.3 Validation manifest and authorization

No campaign price is established yet. The historical MS18e complete quick sets cost 555.558 s for the Generator and
118.281 s for the Player; the MS16 complete 520-hash recording cost 380.8 s. These name their old source and machine and
are not bounds or promised costs on the new implementation.

T01 enumerates the validation work by command, source, selector, population and invocation count: native and no-op
checks, `e0`/`e1` and bounded boundary cases, fitting runs, initial and possible extension ABBA blocks (the initial
kernel table of 4.3 alone means 160 ABBA slots, 640 fresh-process executions), app-appropriate complete quick sets,
orchestrator reruns,
complete hash-record and merge families, census, diagnostics, startup, validation, grace and cleanup. Hash commands
carry bounded seed selectors where a whole key would not fit. Qualification is planned in supported per-cell
invocations and merged without changing its protocol.

Foundation self-checks have their own priced admission manifest, approved by the owner before they run. After T02 and
T03 establish the attested harness, the SAs price and freeze the kernel and validation campaign, and the owner approves
its hard total and per-command admission limits before that campaign starts. T22 likewise requires its separately
priced qualification manifest. Approval of scope is not approval of an unspecified number of repetitions or of a
rough estimate.

Every command uses the shared lock and fits the 540 s command ceiling. Do not start a command whose admitted bound
exceeds the remaining approved allowance. A command or cohort that cannot fit is held for a QUESTION, not silently
truncated, retried, relabelled as complete or granted an overrun.

### 8.4 Rules for every task

- AGENTS.md applies: quick suites only, never `--all`, `--manual`, `soak.js`, `qualify.js` (except T22), `SG_DEEP=1`,
  the browser scripts or `perf.js` (except the check-only commands of T-4 and T18's refresh); fixtures, hashes,
  `help-examples.js`, qualification lists and replay goldens change only in T18 or T23 as listed there (T23's only
  fixture-data edit is the `PERF_TARGETS` alignment of 4.9).
- Classify selectors against the actual quick and manual inventories before launch (`generator/tests/suites`,
  `core/tests/suites`, `player/tests/suites` against `generator/tests/manual`). A suite name does not become quick
  because `--manual` is absent: a named `--suite` selector can load a manual suite (`generator/tests/node-runner.js:145-147`).
  Any genuinely required manual assertion is a separately named, priced, owner-authorized exception, not part of these
  quick gates.
- A developer edits the task's code, tests and documents only, stops with `QUESTION:` for the pack author on anything
  important, never edits the task pack and never commits; the orchestrator verifies and commits one task per commit.
- Conventions: 2-space indent, single quotes, semicolons, at most 110 columns in engines, English comments only where
  the code is hard to follow; colours only in `core/css/tokens*.css`; every shown string through `SG.i18n.t()` in
  English and Vietnamese; files UTF-8 without BOM, CRLF, no trailing whitespace, final newline.
- Evidence of each task (commands, logs, harness reports) under
  `generator/tests/artifacts/improve-generating-v5/evidence/<task>/`.

## 9. Named open items for later

| ID | Item | Trigger |
|---|---|---|
| O-1 | Pool enablement (IG-S-D1, OD-S5) with F2 and F5b, CPU, cold-wall, ready-wall and phone-class gates | Only if T14 admits S5a or N7; the admission is rechecked on the source used for the implementation (never a pre-B1 profile standing for the final bundle), and F2, F5b and the CPU, cold, ready and phone gates stay mandatory for any default or mobile enablement |
| O-2 | Hell 1 route (OD-S3): a named live-search hypothesis, a priced bank plan, or a request to the rating feature. **Closed** by Q-IG5-11 (c): a request to the rating feature (O-6), recorded only, with `hell1-diagnosis.md` as its input; Hell 1 stays unoffered in this feature | Decided by the owner after T21 (2026-11-28) |
| O-3 | Admission candidates: N5, N5a, N7, S5a, N4b, N8, K2, N1b, S10, K1, S5b. T14 (Q-IG5-10 (b)): N5 (construction representation and key handling), N1b, N8 (a later generator version), N7 and S5a (pools, O-1) nominated for pilots; N5a, K2 and N4b cannot reach the gate | A later feature or version: a screen on its current source, then a pilot per item |
| O-4 | Other unbounded pieces (`secureUniqueness`, Greater-Than per-sign solves, Jigsaw layout build) | A measured pathology; a later generator version |
| O-5 | Greater-Than look-ahead or a `solveWithin` bound | A measured share and a design that keeps its reveal semantics |
| O-6 | Killer Hard and Expert (S-OD7), Hell 1 calibration. Request of this feature (Q-IG5-11 (c)): investigate Hell 1 with `docs/improve-generating/hell1-diagnosis.md` as input (in T21's bounded sample the band [2,400, 3,600) and the required tier, `nishioDeep`, never coincided); an investigation only, not authorization or proof of the necessity of a rating change; any change needs its own approval and qualification | The rating feature |
| O-7 | S8, S9; reopening S1 or S2 (plan v4 3.8 conditions) | Owner |
| O-8 | The priced validation manifests of 8.3: the foundation self-checks, the validation campaign and the qualification. **All three approved**: `foundation.json` (Q-IG5-5 (a)), `campaign.json` (Q-IG5-6 (a), with the quick-set reserve of Q-IG5-9 (a)) and `qualification.json` (Q-IG5-12 (a)), each recorded in its `approval` field and in `allowance.json` | Owner approval before T02 and T03 run their self-checks, after T03 (before any kernel confirmation or 520 run), and before T22 |

## 10. References

- [report.md](report.md) (joint report, round 1); [clarifications.md](clarifications.md) (the questions Q-IG5-1 to
  Q-IG5-4 and the owner's answers are in that file at `a9a013da`); [request-v5.md](request-v5.md);
  SA-Astra's review of the first draft, [sa-astra/round-1-draft-review.md](sa-astra/round-1-draft-review.md).
- Plan v4 and its report: `plan.md` and `report.md` at `7761da17`; [plan-v3-joint-report.md](plan-v3-joint-report.md);
  [speed-main-v3-v4.md](speed-main-v3-v4.md); [plan-audit-neon.md](plan-audit-neon.md).
- Analyses: [sa-opus/round-1-analysis.md](sa-opus/round-1-analysis.md),
  [sa-opus/round-1-cross-review.md](sa-opus/round-1-cross-review.md),
  [sa-astra/round-1-analysis.md](sa-astra/round-1-analysis.md),
  [sa-astra/round-1-cross-review.md](sa-astra/round-1-cross-review.md); evidence in `evidence/sa-opus/` and
  `evidence/sa-astra/`.
- Frozen records: `docs/difficulty-rating/qualification.md`, `docs/difficulty-v3/limits-v3.md`, `performance-v3.md`,
  `release-v3.md`, `docs/difficulty-v3/evidence/MS18e/e4a-summary.md`,
  `docs/difficulty-v3/evidence/MS18c/merge/qualification-v3.json`.
- Repository rules: `AGENTS.md`; `DEVELOPERGUIDE.md` ("Running the tests", "Conventions"); `generator/design.md`.
