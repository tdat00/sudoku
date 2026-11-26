# Improve generating v5: SA-Astra review of the joint drafts, round 1

Date: 2026-11-27. Reviewed baseline: `607edac9de9f4f950960bc36528e457a63d903ab`, with the three
uncommitted drafts identified in `evidence\sa-astra\draft-review-evidence.json`.

**Verdict: changes requested. Ten findings: seven blocking, three non-blocking.**

**N5 decision: agree.** N5 and N5a should be admission-only, not mandatory first-delivery work. The
occurrence/adjacency measurement and the small N5a gains do not justify an unpriced broader rewrite.
Scratch allocation and key representation have not been independently priced; they are not proved to
cost at most 2.2%. Finding 8 supplies the precise wording.

The drafts take in the main architectural agreements: S6 independent of pool work, completed-only N4
with prefix replay, private ALS masks, a fail-closed comparer, versioned B1, S7-tail, D2/D5's proof
obligations, bounded Hell diagnosis, and the later pool/device gate. No new supervisor question is
necessary. The blocking findings concern implementability, evidence accuracy and informed authorization,
not a disagreement over that direction.

All four questions contain the required addressee, decision, context, evidence, options/consequences,
recommendation, blocked work and empty answer line. Their **content** needs the changes below.
No draft, production file, test or existing analyst report was edited. This review used file-only
checks; it ran no generation, timing, quick suite, heavy suite or hash command.

## 1. Blocking — the validation envelope is not a defensible authorization price

**Locations:** `plan.md:198-210,592-605`; `clarifications.md:222-246,314-332`; the D2/D5 decision rows.

**Evidence.**

- `docs\difficulty-v3\evidence\MS16\evidence.md:195-196` records **380.8 s** for all 520 hashes,
  104 shards, not 45.9-147.3 s. The latter figures occur in earlier cause/mechanism comparison estimates
  (`:188`), not the full-family run.
- The final MS18e quick record is **555.558 s Generator + 118.281 s Player = 673.839 s** for one pair
  of complete quick sets (`docs\difficulty-v3\release-v3.md:72-83`). These are observations, not promises
  for the future optimized source. The draft's cost table has no quick-set or orchestrator-verification row,
  despite requiring them repeatedly.
- The initial kernel table alone implies **660 fresh-process executions** under ABBA, before extensions,
  pilots, correctness runs, cold starts or replays of a failed/incomplete validation. That count is
  recomputed in `draft-review-evidence.json`.
- No command/selection/population manifest supports the proposed 3-4 hours or the implicit permission
  to spend another 50%. The future qualifier may require more requests when early time stops disappear.

A rough projection may be disclosed, but it cannot simultaneously be the owner's approved envelope and
stand in for D2's price-after-repair gate.

**Exact replacement for plan section 8.3:**

> ### 8.3 Validation manifest and authorization
>
> No campaign price is established yet. The historical MS18e complete quick sets cost 555.558 s for the
> Generator and 118.281 s for the Player; the MS16 complete 520-hash recording cost 380.8 s. These name
> their old source and machine and are not bounds or promised costs on the new implementation.
>
> T01 enumerates the validation work by command, source, selector, population and invocation count:
> native/no-op checks, e0/e1 and bounded boundary cases, fitting runs, initial and possible extension
> ABBA blocks, app-appropriate complete quick sets, orchestrator reruns, complete hash-record/merge
> families, census, diagnostics, startup, validation, grace and cleanup. Hash commands carry bounded
> seed selectors where a whole key would not fit. Qualification is planned in supported per-cell
> invocations and merged without changing its protocol.
>
> Foundation self-checks have their own priced admission manifest before they run. After T02/T03
> establish the attested harness, the SAs price and freeze the kernel/validation campaign, and the owner
> approves its hard total and per-command admission limits before that campaign starts. T22 likewise
> requires its separately priced qualification manifest. Approval of scope is not approval of an
> unspecified number of repetitions or a 3-4-hour estimate.
>
> Every command uses the shared lock and fits the 540 s command ceiling. Do not start a command whose
> admitted bound exceeds the remaining approved allowance. A command or cohort that cannot fit is held
> for a QUESTION, not silently truncated, retried, relabelled as complete or granted a 50% overrun.

**Replace plan 4.2's D2 pricing row with:**

> `| D2: round priced afterwards | T01 prices foundation admission; after T02/T03 prove the current-source harness, the campaign manifest is priced and approved before kernel confirmation or other long validation. No old time balance carries over. |`

**Replace the Q-IG5-1 decision-needed text with:**

> Do you approve the serial-first scope and order of plan v5 and the new realization of IG-S-D2/D5,
> retaining separate owner approval of the priced validation manifests described in plan 8.3?

**Replace Q-IG5-1 option (a)'s envelope authorization with:**

> **(a)** Approve the staged scope and the D2/D5 mapping, with the separate validation admission and
> price gates of plan 8.3. Consequences: foundation implementation can proceed after the plan is final;
> timed validation and heavy check-only commands run only within their explicitly approved manifests.
> This answer does not authorize an unpriced 3-4-hour campaign or an automatic overrun allowance.

**Replace Q-IG5-4 option (a)'s consequence sentence with:**

> Consequences: one complete qualification under a separately priced and approved manifest; offers
> change once after acceptance. MS18c's approximately 2.8 hours is historical context, not this run's
> bound or its authorization price.

Carry the same distinction into the D2/D5 decision rows and the questions' blocked-work clauses:
scope approval may unblock foundation work, but the applicable validation manifest must also be approved.

## 2. Blocking — the cohort and harness protocol cannot be executed as written

**Locations:** `plan.md:165-197,229-239,279-294`; T01, T02, T03, T13 and T21.

**Evidence.**

- All MS18c seeds of all nine target cells were used by the analyses' full-grid censuses. A literal
  exclusion of "seeds used by either analysis" leaves **zero held-out MS18c seeds** in every target.
- Even if the intended exclusion meant only full-request fitting runs, Greater-Than Nightmare has
  just **13** recorded seeds. An initial ten plus ten new extension seeds cannot come from that record.
- ABBA supplies two measurements per arm, but the per-seed reduction and which statistic triggers the
  extension are unspecified. Failed/censored pairs and unavailable extension seeds have no declared outcome.
- Hidden target levels fail ordinary `pipeline.normalizeConfig` unless the harness uses a diagnostic
  support override (`pipeline.js:65-69`). The proposed loader loads production scripts, not the existing
  fixture guard; the behavior must be explicit, not inferred by a developer.
- T13 says to measure on the source after T08, although T09-T12 subsequently change pipeline/wire behavior.
  Its comparator must be the actual source at T13 entry, differing only by N4.

**Exact replacement for the cohort/statistic/extension bullets in 4.3:**

> **Populations.** MS18c request seeds are the named fitting/diagnostic population, not the confirmation
> population. T01 freezes fresh confirmation seeds before any confirmation result is observed. For slot
> `i` and collision counter `j`, derive a candidate with
> `SG.rng.create(20261127).fork('ig-v5-confirm|' + kernel + '|' + variant + '|' + level + '|' + i + '|' + j).seed`.
> Reject any candidate already used in the analyses, the MS18c or regression populations, or the new
> confirmation manifest, and take the first remaining value. Record all values and their derivation.
> T01's validator checks deterministic derivation and disjointness; only rows claimed to reference the
> frozen record are required to occur in that record.
>
> Reserve twenty fresh slots per target and five per control. Initially run target slots 1-10 and all
> five control slots. Each slot is a fresh-process ABBA block. Its ready-wall ratio is
> `sqrt((A1 * A2) / (B1 * B2))`; use the same reduction for CPU. The per-cell statistic is the geometric
> mean of its slot ratios. The immediately preceding source at the task's entry is the reference;
> only the candidate kernel differs.
>
> Extend a target once, using its already reserved slots 11-20, when its initial ready-wall geometric
> mean is within 0.05 of the declared wall threshold. The complete twenty-slot statistic then decides;
> CPU uses that same cohort. There is no post-result choice of seeds, aggregation or further extension.
> The initial and possible extension commands must both be in the approved validation manifest.
>
> A missing, erroneous or censored execution is retained and does not become a zero, an exactness
> verdict, a replacement seed or an ordinary completed ratio. An incomplete required cohort is not a
> pass. Correctness comparisons distinguish an intrinsic mismatch from a wall-only censor; neither
> an absent reference result nor a faster completion alone establishes e0 parity.

The exact seed-base constant is a technical selection for the SAs, not a new owner question.

**Add to plan 4.2, after Loader:**

> **Request protocol.** A hidden level is enabled only in memory for the one diagnostic request, using
> the existing `withRequestedLevel` discipline or an equivalent guarded operation, and its original
> support list is restored in `finally`. Record the override and apply it identically in both arms;
> it never changes a production offer.
>
> Intrinsic e0/boundary checks use declared deterministic budgets and an external command watchdog,
> not wall timing as their equality criterion. Plain timing uses its predeclared request-wall guard
> and reports timeout/error outcomes separately. No mode silently falls back to another source or
> changes an input to finish a cohort.

**Replace the boundary population opening with:**

> `boundary` covers the changed finder families and the affected shared-engine paths on an explicit
> finite manifest of positions. For each admitted position it enumerates every check ordinal of the
> relevant call/phase, including sticky/transient parent failure, cancellation and unexpected errors.
> Separate named fixtures cover local work/record caps and cadence boundaries. T01/T03 enumerate and
> price the exact cases; "every registered finder on every board" is not an implicit unbounded workload.

Keep the existing boundary values and known-bad detection as requirements on those named cases.
Use frozen test-side copies of the known-bad patch, not a mutable analyst scratch file as a dependency.

**Replace N4's admission opening with:**

> Admission runs on the source at T13 entry, after T12 and including T08, against a test-side
> candidate containing the complete journal design. Both arms include the same provenance changes.
> No result from the old count-only N4/n4a replay satisfies this admission.

For T21, replace "five held-out MS18c seeds each" with "five fresh diagnostic seeds each, frozen and
priced in its manifest"; do not reuse the contradictory exclusion rule.

## 3. Blocking — two advertised quick gates invoke manual suites

**Locations:** plan T-9 at line 524 and T-10 at line 525.

**Evidence:** `generator\tests\manual\difficulty.test.js` and
`generator\tests\manual\jigsaw.test.js` are manual suites. Neither name is in the Generator/shared quick
trees. A named `--suite` selector can load a manual suite even without `--manual`
(`generator\tests\node-runner.js:145-147`; `AGENTS.md:18-29`).

**Exact replacements for the verification cells:**

> T-9: Harness `e1`; quick `digger`, `difficulty-floor`, `technique-weights` and `logical-solver`.
> Add the few new bound/abort cases to the existing quick suites.

> T-10: Harness `census`; quick `full-grid`, `digger`, `pipeline` and `model`.
> Add focused Jigsaw caller/retry cases to these quick suites; do not invoke or edit the manual `jigsaw`
> suite under this gate.

**Add to 8.4:**

> Classify selectors against the actual quick/manual inventories before launch. A suite name does not
> become quick because `--manual` is absent. Any genuinely required manual assertion is a separately
> named, priced, owner-authorized exception, not part of these quick gates.

## 4. Blocking — history/provenance identity and restoration need a complete contract

**Locations:** `plan.md:300-334`, TD-7, T09-T12 and B-2/T-8.

**Evidence.**

- The proposed content hash covers givens/solution/structure, so it is **identical** when a timed
  checkpoint and a later canonical result contain the same puzzle and recipe. Adding that hash alone
  does not deliver the claimed "never collides" property; the timed/canonical mode must enter identity.
- Pipeline wire data includes typed arrays (`pipeline.js:283-307,326-346`). It is postMessage data, not
  an automatically valid JSON persistence format. The existing cache explicitly encodes/decodes typed
  arrays (`cache.js:169-192,300-307,352-360`).
- Treating a stored puzzle as a cache hit can ask for its missing dig log. `player.js:1129-1137` waits for
  cache trace recovery when `fromCache === true`. `app.showResult` supplies the existing non-regenerating,
  imported-result route (`app.js:904-921`), and `cache.js:1388-1395` excludes it from recovery/pregeneration.
- Legacy wire v1 is deliberately decoded with `generatorVersion: null`, but the proposed export always
  emits a provenance object whose version T12 requires to be positive. Legacy exports need an explicit
  unknown-producer rule.
- The current cache key does not contain rating version (`cache.js:126-129`); the draft must **add** it,
  not say it is kept.

**Exact replacement for the cache paragraph:**

> Cache schema 4 explicitly includes the effective `generatorVersion` and current
> `SG.difficulty.RATING_VERSION` in its stable key, together with every effective option.
> Schema-3 entries are not served. A timed result is never inserted under a canonical request key.

**Exact replacement for the new-entry identity/persistence/restoration part of History v2:**

> A stored entry has a distinct kind from a legacy recipe. Its identity combines the complete normalized
> recipe identity, recorded generator/rating versions, result mode (`canonical` or `timed`) and a digest
> of givens, solution and structure. Two identical puzzles with different timed/canonical provenance
> therefore remain distinguishable; no missing producer version is filled with today's version.
>
> Persist an owned JSON-safe encoding of the compact wire, with explicit typed-array round trips and
> strict decoded validation. Reuse/factor the cache's data codec where appropriate, not its policy that
> only a current rating may be cached: historical snapshots must remain readable as historical data.
> Do not JSON-stringify raw typed-array wire fields without a codec.
>
> Restore through `app.showResult` as a stored/imported snapshot, never by `generate` or the cache-hit
> recovery route, and never set `fromCache: true` for this operation. With no saved dig log, use the
> existing unavailable-record replay (solution, structure and final puzzle only). Preparing score tables,
> printing or exporting must not regenerate a stored snapshot. Document that compact history does not
> retain the original full generation replay. Omitted timings/work remain unavailable, not fabricated
> as zero.
>
> Use default storage key `sg.history.v2`, with a one-time read of `sg.history.v1` when no v2 store exists.
> Keep the legacy bytes on migration/write failure and do not let an older tab overwrite v2 snapshots.
> An existing empty v2 store is intentional and must not re-import entries removed by the user.
> Preserve the 100-entry policy and the stated byte measurement/QUESTION gate.

The task pack must pin custom-key migration behavior and the codec APIs before development; those
details must not be chosen ad hoc by the developer.

**Replace the export/Player provenance rule with:**

> New generated results carry complete valid additive provenance. When the source never recorded a
> generator version, omit the provenance block rather than emitting `generatorVersion: null` into a
> schema requiring a positive integer or stamping the current version. Old documents without the block
> remain valid. When present, validate and preserve its recorded values through Generator export and
> Player import, storage and re-share; do not infer missing booleans from matching level names.
>
> The timed-seed rule applies to **both** apps and every output representation: a timed puzzle remains
> shareable as actual puzzle data, but any text, bundle, print or compact representation unable to carry
> timed provenance omits a canonical seed-recipe claim. Worker wire v2 retains its separate strict,
> required-field contract.

**Add these gates to T10-T12/T-8:**

> Test persistent storage round trips, identical-content timed versus canonical entries, legacy export
> with unknown producer, historical-version snapshot restore, unavailable replay without regeneration,
> failed migration, deliberate empty history, and timed Player re-share. No old fixture is rewritten merely
> to satisfy these new cases.

In Q-IG5-1 option (a), disclose that compact saved history restores the puzzle without the full original
dig replay. This is a visible consequence of TD-7, not just an internal storage optimization.

## 5. Blocking — S6's tie rule and the clock-policy change are not yet explicit enough

**Locations:** `plan.md:387-401`, T-11; `clarifications.md:287-309`.

**Evidence.** The current generator reduces ordinary samples before merging keeper/search results,
with strict quality improvement (`digger.js:2148-2187`). "Canonical origin order" is not defined by the
draft's string-valued `(attempt, source, ordinal)`. Moreover, "post improvements only" could suppress an
equal-quality sample that wins the stated tie over an earlier-posted keeper.

The current worker client uses **active** milliseconds, pausing between slices
(`worker-client.js:23-31`; `gen.worker.js:13-16,218-230`). IG-S-Q02's recorded approval is expressly
"with a pool". Q-IG5-3 may approve a wall deadline for the single-worker/main-thread modes, but should
disclose that extension rather than treat it as already authorized for every mode.

**Exact replacement for the checkpoint comparison wording:**

> Use one declared comparison in the worker and coordinator: lower quality first; ties by
> `(attempt, sourceRank, ordinal)`, where source ranks are ordinary completed sample = 0, keeper
> candidate = 1, terminal local-search result = 2. Sample ordinals are sample indices; keeper ordinals
> are the deterministic offer order within that attempt, including structure/refinement/local-search
> offers; terminal-search ordinals identify the entered search. No rank or ordinal is derived from
> arrival time, elapsed time or a new RNG draw.
>
> Publish an improvement of this **whole tuple**, including an equal-quality checkpoint with a better
> origin. Validate session/request/version/origin fields before considering a message. The coordinator
> uses the same comparator over already received, validated checkpoints. The selected timed result need
> not be the seed's canonical final result; `exact` and `timed` remain independent.

**Add to T-11:**

> Include an equal-quality keeper posted before an ordinary sample, reverse message delivery, exact
> timed checkpoints, and an invalid origin/version. Verify the tuple winner, no post-latch replacement,
> no cached canonical result and unchanged cancellation behavior.

**Add to Q-IG5-3's current-state/context and option (a):**

> The current single-worker and main-thread clients charge 120 s of active execution, excluding time
> handed back between slices. Option (a) also authorizes the proposed request-wall deadline in these
> modes, counting elapsed waiting time; the prior IG-S-Q02 decision expressly covered the pool.
> Background/slow-device outcomes can therefore change even if the puzzle-search algorithm is unchanged.

Define the request start as the accepted `generate` call, including readiness/startup waiting, and document
that a busy/non-preemptible main-thread piece can observe that deadline only at its next safe boundary.
Do not silently reclassify cancellation or a non-time error as a successful timed result.

## 6. Blocking — T23 does not yet include all data needed to publish new offers

**Locations:** `plan.md:411-417,590,609-612`; Q-IG5-4.

**Evidence.** `generator\tests\fixtures\perf-helper.js:48-77` currently contains targets only for the
79 offered cells; the nine time-hidden cells are absent. Its `cells()` enumerates the target table, not
all newly supported levels (`:85-98`). Updating `difficultySupport` and design 9.1 alone leaves the
executable performance population and the document out of step. The fixture-edit exception currently
does not explicitly list this T23 change.

**Exact addition to 4.9 and T23:**

> Publication also aligns `generator/tests/fixtures/perf-helper.js`'s active `PERF_TARGETS` data and
> the corresponding current-population assertions with the accepted offers and design 9.1. This is an
> explicit T23 fixture-data edit, not permission to change puzzle fixtures, regression hashes, historical
> GQ/GP ledgers or test semantics.
>
> Keep targets of retained offered cells unchanged. Newly offered cells receive the documented new-cell
> rule from the raw new qualification p95:
> `min(boardBudget, max(previousSelectedLevelTarget, ceil(3 * q)))`, with the previous target zero when
> none exists, processed in global level order. Do not cascade a new value into an otherwise retained
> target, fit a target to a GP miss, or call this a new GP measurement. Removed offers leave the active
> population while their historical records remain unchanged. S-OD7 and the stated Hell 1 policy still apply.
>
> Keep the qualification's measured source identity and record the publication identity separately.
> List the support/target/document-only diff proving why publication does not invalidate the measured
> generation behavior. Never remerge old ledgers as if they were measured on the published source.
> Quick checks must show that offered cells, active target entries and the guides/design agree.

The pack author supplies/reviews the derived publication table after T22 and before T23 starts; the
developer does not select new target values independently.

**Add to Q-IG5-4 option (a)'s consequences:**

> Accepted publication includes this explicitly listed target-data/document alignment under the existing
> new-cell rule; it does not authorize recalibrating retained targets or claiming an unrun GP result.

This keeps T23 one cohesive publication task and avoids a developer discovering an unapproved fixture
change only after the new offers have been written.

## 7. Blocking — several statements overclaim evidence or attribute an agreement I did not make

**Locations:** `report.md:21-26,86,109,170-185,252-259`; `plan.md:76-77,121-140`;
`clarifications.md:227,238-245,258-280`.

These are not reasons to rerun the 342-second native request. Correct the claims using the retained record.

### 7.1 S-AV11 time, grid 4 and the alleged 99.8% agreement

MS18e measured **342,091.5 ms total**, with **335,178.670 ms summed full-grid time over five attempts**.
The later individual probes localize the exceptional fork, but their ordinary-grid times are not
per-attempt timings of that historical run. Grid 4 was censored in the subsequent native probes.
I did **not** accept "at least 99.8%" as a verified bound on the old sum.

**Replace plan 3.1's S-AV11 sentence and Q-IG5-2's corresponding premise with:**

> S-AV11 (jigsaw9 Expert seed 1111) took 342.092 s in MS18e, including 335.179 s summed across five
> full-grid calls. Later per-fork probes identify grid 4's unbounded continuation as the exceptional
> path; they do not measure its exact fraction of the historical five-grid sum.

**Replace report Finding 6's verdict with:**

> Holds for the localized pathology: grid 4 reaches the unlimited continuation and is censored in the
> native probes; tail-only S7 solves it in 339-341 ms in the recorded experiments. Non-tail forks retain
> their complete solutions, and the final returned puzzle matches the archived MS18e digest. Early
> Luby changes the observed native solutions of forks 1, 5 and 6; the native solution of fork 4 was not
> retained, so its output change is not established by comparing null with a completed grid. The
> "11,800x" calculation is not a controlled per-grid speed ratio.

**Replace the report's Astra correction row about 11,800x with:**

> `| Both | Localization versus historical timing | The later probes establish the pathological fork. They do not establish an exact per-grid fraction of the archived sum or a controlled 11,800x speedup. |`

### 7.2 Corrected N4 has no measured production factor yet

The measured `n4a` only changes cache eligibility. It still uses the count-only replay that fails the
completed-artifact counterexample. No retained measurement establishes the complete prefix-journal
implementation's factor. Report 6.2 itself correctly requires remeasurement including journal overhead.

**Replace plan 3.4's opening with:**

> Exploratory measurements below used N1-N3/N6 with the known-incomplete N4/n4a replay and, where
> indicated, B1. They are retained observations, not results of the approved prefix-journal design.
> Completed-only eligibility retained a similar nominal gain, but the corrected journal's cost is
> unmeasured. N4 contributes no bankable multiplier until T13's corrected proof and admission pass.

**Add after the forecast in both plan 3.4 and report Summary item 4:**

> These whole-stack scenarios inherit that unproved N4 performance assumption. They must be recomputed
> on the accepted bundle; "six old p95-rank requests inside budget" is not a six-cell qualification result.

### 7.3 Grid churn does not measure twelve changed puzzle hashes

The new records verify 491/2,480 and 488/2,480 changed generation grids, and six changed first-grid
regression seeds. The selected puzzle need not come from grid 1; twelve final hash changes were not measured.

**Use this replacement in report B2 and Q-IG5-2 option (c):**

> The 200-based schedules change about one fifth of the measured Jigsaw generation grids. Six regression
> seeds have a changed first grid, putting twelve normal/master recipes at risk; the number of changed
> selected-puzzle hashes is not measured. The ordinary-grid saving is about 1.3 ms per grid in that
> experiment, not a whole-request speed factor.

### 7.4 Do not infer a population majority or offer a known-broken contract as an option

**Replace the first-attempt majority wording in report Summary item 1 and Q-IG5-1 context with:**

> Several named high-time requests, including the measured p50 examples on large boards, are exact on
> attempt one; S5a alone cannot accelerate that first attempt. These samples do not establish the
> attempt distribution of every slow cell or its p95 tail.

**Replace Q-IG5-1 option (b)'s specific unmeasured p50 examples with:**

> Consequences: repair/pool work is paid first; any pool benefit is limited to eligible independent work,
> while the serial finder/model-construction costs remain until the kernel tasks land.

**Replace Q-IG5-1 option (c) with:**

> **(c)** Broader early kernel-and-pool scope, but with the audit's contract errors corrected, N8/B1/B2
> versioned where required, and separately priced proof/device gates. Consequences: more scheduler and
> verification work before delivery. This is not authorization to ship the known-bad N4 replay, call N8
> equal-result, or weaken the frozen rating contract.

## 8. Non-blocking — N5 admission-only is accepted; narrow the share attribution

**Locations:** report 3.3/6.3 and plan TD-3/T14.

I agree with the requested disposition. Keep N5 and N5a admission-only. The **2.2%** figure is the
measured adjacency phase, containing the duplicate occurrence scan, not all grouped-construction,
key-representation or allocation cost. N5a's 1.00-1.05x observations do not admit a mandatory rewrite.

**Exact replacement for report 6.3:**

> Resolved: N5 and N5a are admission-only. The measured adjacency phase, which contains the repeated
> occurrence scan, is at most about 2.2% in the named requests; scratch allocation and key representation
> are not separately priced. N5a's current measured request factors are about 1.00-1.05x. These results
> justify neither a mandatory N5 rewrite nor a universal 2.2% ceiling on all possible N5 work. T14 can
> admit a separately costed, proved candidate only from a material eligible share.

**Add to T14/O-1:**

> An admission hypothesis must be rechecked against the source actually used for its later implementation.
> In particular, a pool is not built/enabled using a pre-B1 profile as if it described the final selected
> bundle. F2/F5b, CPU/cold/ready and phone gates remain mandatory for any later default/mobile enablement.

## 9. Non-blocking — make task dependencies follow the actual owner choices

**Locations:** plan 8.1/8.2; Q-IG5-2/3/4 blocked-work clauses.

The outline is usable for one developer per cohesive task once the blocking specifications are fixed.
It is not yet a task pack. Avoid treating "skipped" as a successful implementation prerequisite:
Q-IG5-2 can decline version 2 while Q-IG5-3 approves S6, and bounded Hell diagnosis is retained independently.

**Exact replacement after the task table:**

> After owner answers, resolve conditional dependencies before writing the task pack. T15-T18 exist only
> if version 2 is approved. S6 depends on the stored-result/wire facilities and the selected canonical
> source, not logically on B1 or S7; it may follow T14/T12 without T18 if OD-S2 is approved but OD-S1 is
> not. T21 diagnoses the selected accepted generator, with or without T18. T22 follows closure of all
> approved changes (T18 and/or T20 as applicable). A denied optional scope must not silently cancel the
> retained diagnosis or create an unmet dependency.

**Replace B-3's exhaustive wording with:**

> Version-2 search changes are limited to the specified mechanisms and inherited-guard effects.
> Every observed difference in the declared validation corpora is classified by cause; this is not an
> enumeration of all changed seeds in the 32-bit seed space. S-AV11 completes inside the guard.

**Add to the T15 and T17 pack inputs:**

> An aborted logical solve is never completed by DFS, including with `stopOnStuck: false`.
> In bounded full-grid mode validate finite safe-integer thresholds/restart/ceiling inputs, define the
> small-ceiling test seam, and preserve complete-unsatisfiable versus unknown. Error code is
> `fullGrid.workLimit`; `error.fullGrid.workLimit` is its translation key.

**Replace the `fullGrid.limit` text, which currently promises another start even after the final failed fork:**

| Language | Replacement |
|---|---|
| English | Work limit reached after {backtracks} dead ends. |
| Vietnamese | Đã chạm giới hạn công việc sau {backtracks} ngõ cụt. |

Retry/skip/error events can explain the actual subsequent action separately.

## 10. Non-blocking — tighten source terminology and prospective gate choices

**Locations:** plan 3.3, 4.4 and 4.11; report 8.

**Replace "One Worker per app" / "the single worker" where describing current architecture with:**

> Each worker-client instance owns at most one worker, and a generation request has one execution lane.
> Cache/background/export clients may instantiate additional workers; there is no intra-request pool.
> The default `file://` lane remains main-thread serial.

This follows `worker-client.js:185-220`, `cache.js`'s background client and `export.js:794-801`.

**Replace the N3 mask notation with:**

> Let `m = maskOf(a) & maskOf(b)`, where `maskOf` reads private storage, not a new public record property.
> Test `(m & (m - 1)) === 0` after the unchanged pair charge.

**Clarify N4's failure representation:**

> The constructor replay preserves the complete reference result shape on a parent stop:
> `{ nodes: [], weak: [], strong: [], complete: false, work: journal[j], capHit: null }`.
> Adjacency failures use the original search-phase error path, not this constructor-result shape.
> Include constructor entry/pre-geometry checks as well as charged and uncharged scan checks in the journal.

The measured N3-specific diagonalX parity/timing specimen is Nightmare seed 2, not the Expert target
listed in 4.3. Do not call that Expert threshold empirically admitted by the Nightmare result.
My conservative table recommendation is:

> N3 targets: Greater-Than Nightmare and mega16 Nightmare (1.10).
> Controls: classic9 Nightmare, jigsaw9 Nightmare, Killer Hell 2 and diagonalX Expert (>=0.95).

Alternatively keep Expert explicitly prospective and obtain its eligible-share pilot **before** freezing
the confirmation decision; do not change its role after seeing a failed confirmation.

**Replace report section 8's final two sentences with:**

> This remains a draft pending SA-Astra's review and the correction of its findings. Review findings
> are first resolved by the SAs. Only a substantive disagreement that remains unresolved is escalated
> to the supervisor; owner scope, budget and behavior choices remain with the owner.

## Verification and close-out

The questions' format is complete; findings 1, 4-7 change facts/consequences that must be clear before
asking them. Four owner questions remain sufficient, with the priced-admission, pool and Hell-route
gates named for their proper stages. No supervisor round is required to correct these draft defects.

Evidence:

- `docs\improve-generating\evidence\sa-astra\draft-review-checks.cjs`
- `docs\improve-generating\evidence\sa-astra\draft-review-evidence.json`
- Both round-1 analyses and cross-reviews at `607edac9`.
- The source and frozen records cited under each finding.

File-only reproduction, from `Q:\git\sudoku`:

```powershell
node docs\improve-generating\evidence\sa-astra\draft-review-checks.cjs
git --no-pager diff --stat 1cfc810c -- core generator\js player
git --no-pager status --short -- core generator\js generator\tests player
```

The evidence records the reviewed draft hashes. Those three files and the original analysis/cross-review
are left unchanged; only this review and its new evidence were written.

## Re-check — revised joint drafts (2026-11-27)

**Verdict: accept.** All ten findings above are closed; no blocking finding remains.

I re-read revision 2 of `report.md`, `plan.md` and Q-IG5-1..4 against the original findings, the cited
source and retained evidence. Their exact input hashes are in
`evidence\sa-astra\draft-recheck-inputs.json`. The original review text above is preserved as the record
of the first draft; this section is the current verdict.

| Finding | Re-check result | Revised locations |
|---|---|---|
| 1 — validation authorization | **Closed.** Foundation self-checks, the campaign after T03 and qualification each require their own owner-approved, priced manifest. Historical quick/hash costs are correctly identified; no rough total or automatic overrun authorizes work | Plan 4.2, 8.3, D2/D5 rows; Q-IG5-1 and Q-IG5-4 |
| 2 — populations and harness | **Closed.** Fresh deterministic confirmation seeds replace the contradictory MS18c exclusion. ABBA slot reduction, reserved extensions, incomplete/censored outcomes, hidden-level guards and finite boundary populations are specified. N4 admission uses the source at T13 entry and the complete journal design; Hell diagnosis uses fresh seeds | Plan 4.2-4.4, 4.8; T01-T03, T13 |
| 3 — quick/manual routing | **Closed.** T-9/T-10 use quick suites and explicitly exclude the manual Jigsaw suite. Selector classification is required before launch | Plan T-9, T-10, 8.4 |
| 4 — persistence and provenance | **Closed.** Identity includes result mode and recorded versions; the JSON codec, non-regenerating `app.showResult` route, compact replay, storage migration, unknown-producer omission and timed re-share rules are explicit. Cache keys add rating version as well as generator version | Plan 4.5, T-8; Q-IG5-1 |
| 5 — anytime ordering and clock policy | **Closed.** Both sides use quality then the defined origin tuple, including equal-quality improvements. Session/request/version validation, latching and cancellation/error behavior are specified. Q-IG5-3 explicitly asks for the active-time-to-wall-time extension in single-worker and main-thread modes | Plan 4.7, T-11, IG-S-Q02 row; Q-IG5-3 |
| 6 — publication | **Closed.** T23 explicitly aligns `PERF_TARGETS` under the new-cell rule, preserves retained targets and historical evidence, separates measured/publication identities, and requires the pack author's reviewed table. No unrun GP result is claimed | Plan 4.9, T23, 8.4; Q-IG5-4 |
| 7 — evidence claims | **Closed.** Historical total/full-grid time and censored grid 4 are distinguished; the alleged 99.8% agreement is removed. Twelve recipes are identified as at risk, not measured hash changes. Corrected N4 has no bankable multiplier; stack scenarios remain conditional. First-attempt examples are not a population majority and the broader-scope option cannot authorize known contract violations | Report 1, 3.2-3.3, 6.2, 7; plan 3.1/3.4; Q-IG5-1/2 |
| 8 — N5 admission | **Closed; agreed.** N5/N5a remain admission-only. The 2.2% observation is confined to the measured adjacency phase; allocation/key cost is not presumed measured. Admission is rechecked on the actual implementation source, including the final selected bundle for a later pool | Report 6.3; plan 4.3, TD-3, O-1 |
| 9 — task/approval branches | **Closed.** S6 and diagnosis can follow T14 when version 2 is declined; qualification follows all approved changes. B-3 limits difference accounting to declared corpora. Abort/no-DFS behavior, bounded-mode input checks, unknown/error distinction and the non-promissory limit text are specified | Plan 4.6-4.10, B-3, 8.2 |
| 10 — terminology and gates | **Closed.** Worker-instance/request-lane wording, private `maskOf`, full constructor-failure shape and separate adjacency error path are corrected. DiagonalX Expert is an N3 control rather than an empirically unsupported binding target | Plan 3.3, 4.3-4.4, 4.11; report 9 |

**Count verification:** the revised kernel table contains **160 initial ABBA slots, or 640 fresh-process
executions**, not the earlier table's 660. This excludes possible extensions and other validation work;
the manifest must price those as the revised plan requires.

All four questions retain a complete decision form and an empty owner answer line. S6 remains independent
of pool work; D2/D5 proof obligations, bounded Hell diagnosis and the later pool/device enablement gate
remain intact. There is no unresolved SA disagreement requiring a supervisor question.

This acceptance is of the revised **draft for owner decisions**, not authorization to implement, run
heavy checks, change offers, merge or deploy. Q-IG5-1..4, the priced-manifest approvals and the stated later
gates remain in force.

Re-check evidence:

- `evidence\sa-astra\draft-recheck.cjs` (`record` and `verify`, file-only).
- `evidence\sa-astra\draft-recheck-inputs.json` (reviewed hashes, cohort count and question-format checks).
- `evidence\sa-astra\draft-recheck-verification.json` (unchanged joint drafts, original-review-prefix
  preservation, text/file checks).

No joint draft, production code, test, fixture or earlier analysis was changed. No timing or test suite
was run for this re-check.
