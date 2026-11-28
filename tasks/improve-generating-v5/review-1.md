# improve-generating-v5: cross-review 1

Reviewer: SA-Astra. Pack author: SA-Opus.
Base checked: `372112c806d220918a3a9ab5853fca5a795e4536`.
Verdict: **changes requested — 23 blocking findings, 3 non-blocking findings**.

## Review basis

I read the checklist and all 31 task files, the Final plan, and the relevant source, quick tests and recorder
contracts. The findings below distinguish verified source/specification defects from contingencies. They are not
claims that the future implementation has already been run.

Verified:

- The working production tree is unchanged from the stated base and from `1cfc810c`.
- The mandatory order, the N4 admission stop, the absence of a mandatory pool, the three owner-approved manifests,
  the later T18 artifact list and T23 publication table, and the two manual browser handoffs follow the plan.
  Those expressly deferred inputs are **not** themselves missing specifications.
- Every named `QT-G` and `QT-P` suite resolves to a quick-suite file. The Generator quick-shard loop selects the
  existing eight disjoint whole-suite shards. No manual suite was accidentally selected.
- The frozen qualification has 135 cells. Applying T22a's price formula to that file produces no over-450 family;
  that is a file calculation, not a measured bound on the new generator.
- The pack's 32 input files total 356,021 bytes. Their fingerprint is
  `5a62012a794fb30e667cf66748afe2e68302865708e58db1daad5a436502561d`
  (sorted file name, NUL, original file bytes, NUL, SHA-256).

I ran no generation, qualification, hash campaign, browser test, quick suite or timed experiment for this review.
The only Node probe was the non-generating typed-array freeze check in finding 7. Estimates remain estimates;
the author should split a corrected task further if its implementation no longer fits approximately three hours.

The replacement blocks below are requested task-pack text, not permission for the developer to change a plan,
approved manifest, fixture or test outside the resulting revised task.

## 1. Blocking — the validation manifests do not enumerate the work the tasks order

**Files/sections:** T01 step 6; T03 steps 6–7; checklist 4.5–4.7; subsequent Commands and gates.

**Verified:** F6 admits two invocations, but T03 orders three: prepare, self-comparison and known-bad comparison.
T02b and T03 also rerun `selftest.cjs`, although F1 names one T02a invocation. T04/T08's pre-edit finder recordings
are absent from the campaign. T16 changes an ordinary E1 run into a soundness run that re-solves every B1 stop.
T03's QUICK row says 25 pairs; the actual task tables order 22 complete quick-set pairs when N4 is built, before
orchestrator verification and targeted reruns. T10a's byte script explicitly generates outside the lock despite
checklist 4.6 saying every harness generation command uses it. These are internally conflicting execution and
cost instructions, not merely prices awaiting T03.

**Replace the manifest-enumeration rule with:**

> Every command family contains its literal executable/arguments, output pattern, invocation count, per-command
> ceiling, aggregate admitted allowance and permitted exit codes. Include preparation and pre-edit recordings,
> self-tests, soundness re-solves, initial and extension slots, check-only merges and the intended orchestrator
> verification. A file-only verification is named as such; it does not implicitly authorize another generation.
> F6 contains three invocations sharing its explicitly priced aggregate allowance. Add separate self-test rows
> for T02b and T03. Recompute the foundation total before the owner approves it; do not retain 7,920 by implication.
> The campaign includes T04/T08 pin recordings and T10a's byte script, through the lock; T16's E1 row explicitly
> includes `--soundness` and its verification work. QUICK enumerates the actual task IDs: T04, T05, T06, T07,
> T08, T09a, T09b, T10a, T10b, T11, T12, T13b, T14a, T15, T16, T17, T18a, T18b, T19, T20a, T20b, T23.
> Conditional rows say when they are omitted. No command is run merely because its family name sounds covered.

Also put `-AllowExit1` on T18a's locked artifact-check commands, whose documented expected differences exit 1.
Do not silently expand any already approved allowance.

## 2. Blocking — the recorder/comparator does not yet prove its stated contract

**Files/sections:** T02a steps 2–6; T16 step 8; T18a step 4; checklist E0/E1 definitions.

**Verified:** T02a hashes only finder/call/check ordinals at a check, then appends final work. That cannot distinguish
`check(); spend();` from `spend(); check();` when the final work and check count agree. It is not the per-check
work position promised by plan 4.2. The observer digest selects fields rather than recording the complete object.
Keys contain only variant/level/seed, not options. E1 does not compare or reject error records; two failed rows can
have all its selected fields absent. Two equally missing cohorts can also agree unless checked against the manifest.
The promised narrowed first-divergence replay has no interface. T16 says the comparator ignores `soundness`, but
does not authorize changing it. Copying E1-labelled files into an E0 baseline needs an explicit metadata rule.

**Replace those parts with:**

> The recorder has a complete-record schema and validates it before comparison. Success and error are distinct
> outcomes. E1 success requires both requests to have completed; missing, errored or censored rows never establish
> E1. Every mode verifies the exact expected manifest population, not just equality of the two populations found.
> A comparison key is `(comparisonMode, variant, level, seed, canonicalRequestOptions)`. E0 requires identical
> effective options, including generator version. E1 declares the version-1/version-2 arm pairing explicitly and
> otherwise requires identical options. Source identity, instrumentation mode and comparison mode are separate
> metadata, validated rather than inferred from a directory name.
> Hash the canonical JSON of the entire observer record. At each bounded-finder check record the actual current
> work position, including constructor and adjacency phases; a final-work suffix is not a substitute. Before
> implementation the pack author supplies the finite source-anchor/accessor table for this test-side
> instrumentation. It is applied only in memory and must pass native/no-op parity.
> Add bounded per-call chunk digests and a `record.cjs --window=<finder>:<first-call>:<count>` diagnostic mode.
> A differing request can then be replayed for the first differing chunk under an explicitly admitted diagnostic
> command; the report names the first actual check, Finding or observer difference, not only two final hashes.
> Self-tests include equally missing required rows, different options, different errors, two failed E1 rows,
> changed observer-only fields, and a moved check with unchanged final work/count.
> Diagnostic fields such as `soundness` live in a separate diagnostics object and are never silently excluded from
> an otherwise “compare everything” request schema. T16 names `H/lib/compare.cjs` and `H/compare.cjs` in its scope.
> The T18 version-2 baseline records its effective version and recording schema explicitly; conversion of its
> comparison-mode label is a file-only, validated operation, not just renaming E1 files.

This is the D2/T-1 proof foundation. It must not be left to a developer to weaken after a false pass.

## 3. Blocking — plain timing lacks the declared guard and accepts under-specified slots

**File/section:** T02b steps 1–3 and Tests.

**Verified:** `plain-child.cjs` uses an unlimited budget and the parent has no per-request watchdog. The 540-second
lock watchdog can kill a whole ABBA block without the promised censored execution record. The wrapper drops the
child's source identity. “Four executions” does not specify unique ABBA positions, expected seeds or source pairs.
The SMOKE threshold is zero, but its CPU rule is not exempted: two identical sources can fail a CPU >= 1.0 gate
solely through noise.

**Replace with:**

> Plain requests use `SG.budget.create({ ms: 120000 })`, with a parent hard watchdog of 125,000 ms per child.
> Both bounds and the maximum ABBA block size are in the manifest. Persist each execution outcome immediately,
> including a hard-watchdog timeout or abnormal child exit; preserve already completed executions if the block
> stops. Do not retry or replace the seed. A hard timeout is not a puzzle mismatch or a completed timing ratio.
> Each row records request options, the full arm source identity, patch identity where applicable, and execution
> position 1/2/3/4 with arms A/B/B/A. A valid slot contains exactly those four unique positions for the manifest's
> seed and source pair, positive finite measurements and successful outcomes. Reject duplicate, wrong-seed,
> foreign-source and malformed rows.
> SMOKE checks execution/identity/parity/completeness only; it has no performance pass threshold. Actual kernels
> retain the frozen wall and CPU thresholds and the one-extension rule. Add self-tests for a timeout, duplicate
> position, wrong seed, wrong source and a complete same-source smoke with CPU ratio below 1.0.

## 4. Blocking — the census compares an incomplete model and T17 uses the wrong reference arm

**Files/sections:** T02b steps 4–5; T17 CENSUS gate.

**Verified:** `cellRegion` is `model.layout.cellRegion`, not a top-level model property
(`core/js/engine/model.js:155–169,225–238`). The proposed model hash also omits digits, unit metadata, layout,
symbols, peers and incidence. Thus it does not prove “every model identical”. T17 compares the modified tree with
itself, one arm enabling the tail; it does not compare the frozen/reference implementation to the candidate.

**Replace with:**

> Census model equality is equality of the entire enumerable PuzzleModel, recursively converting typed arrays to
> arrays and sorting object keys, but preserving every array's order. It includes `layout.cellRegion`, all layout
> coordinates, units, unit metadata/partial flags, cellUnits, peers, cages, inequalities, symbols and fixedCells.
> Compare the complete expected seed/fork population; missing, extra or duplicate model/fork records fail.
> The T17 commands use `--a=372112c8 --b=tree --tail-b=luby`. Record both source identities. The expected total is
> 21,978 fork pairs and 3,969 model pairs, not just equal row counts in the two files.
> Add file-only self-tests changing only `layout.cellRegion`, `unitMeta.partial`, a symbol, a peer and a model key;
> each must fail.

## 5. Blocking — boundary coverage can miss the explicitly required cap and phase cases

**File/section:** T03 steps 3–5, Tests and T03-T01.

**Verified:** Taking the first two calls of a family does not ensure a positive case or any cap-sensitive case.
`W-1/W/W+1` and `R-1/R/R+1` are not necessarily 49,999/50,000/50,001 or 4,095/4,096/4,097. Sue de Coq's offset
checks and chain node caps are not enumerated. The manifest does not fail when a family has no collected position.
Plan 4.2 explicitly names these boundaries. Existing decisive inputs are available in
`core/tests/suites/tech-als.test.js:201–209,792–810,1944–1951,2285,3291–3379`.

**Replace the coverage specification with:**

> Give every position and every test mode a stable case ID. In addition to the captured request positions, include:
> (a) a 16x16 classic state with every candidate mask 3, value 0, for work limits 49,999, 50,000, 50,001;
> (b) the existing `twoCandidates(m16, 1)` state, using the test kit's seeded stream, for record limits
> 4,095, 4,096, 4,097;
> (c) the Sue de Coq vector `{ R1C1: '1234', R1C2: '1234', R1C5: '12', R2C3: '34' }` on classic9, and the
> existing blank-Samurai case, with explicit geometry/enumeration/classification/search boundary offsets;
> (d) the blank-classic4 chain reuse case and lowered group-node limits, with fresh contexts and primed contexts.
> Preserve the 255/256/257 and end-work boundary cases. Name the source helpers and any copied fixture
> construction in `H/lib/boundary-child.cjs`; do not execute or edit the source test suites to obtain them.
> For each case record actual check ordinals and work prefixes, local-cap options and the expected reference
> outcome. Inject sticky and transient budget failure at every admitted ordinal. Cover cancellation and unexpected
> errors at constructor, adjacency and search checks, with no observer record for the throwing call.
> The validator rejects empty families, absent required case IDs and a fixture that does not reach the boundary
> it claims to exercise. The known-bad case explicitly completes the short-call construction, then fails the
> long-call replay at its check 3: reference construction work 256 and graph `incomplete`.
> Freeze and price the resulting finite case list before its comparisons run; do not infer coverage from a total.

## 6. Blocking — shared quick tests must not load a Generator pipeline to rebuild their positions

**Files/sections:** T04 step 5; T05 step 6/Tests; T08 step 7.

**Verified:** T04's position-rebuild instructions name `SG.pipeline.fromWire` without a shared-engine alternative
for the test in `core/tests/suites`. The Player deliberately has
no `SG.pipeline` (`player/design.md:41–47`; `player/tests/node-runner.js` source list). The first two captured
positions also do not guarantee the non-null Finding T05's ownership case requires.

**Replace with:**

> Embed only plain fixture data in the shared test files. Rebuild a position with
> `SG.model.create(position.wire.model)`, `Int32Array.from(position.candidates)`,
> `Int32Array.from(position.value)` and the count of zero values as `unsolvedCount`. Use the shared constraint
> extension snapshot/restore discipline when signs or cages occur. No shared test references `SG.pipeline`,
> the Generator variant registry or a file under `H` at runtime.
> The pin-recording script records its source identity and verifies positive work before using `W - 1`.
> For T05's Finding-ownership case use
> `SG.fixtures.jigsawTechniques.byId.lawOfLeftovers.positive[0]`, rebuilt by that fixture module's `modelOf` and
> `stateOf`; assert its Finding is non-null before mutation. The pack names
> `core/tests/fixtures/jigsaw-techniques.js` as a read-only input. Do not search captured positions for an
> unspecified suitable case.

## 7. Blocking — T05 asks JavaScript to freeze non-empty typed arrays

**File/sections:** T05 steps 2–3 and T05-T02.

**Verified:** Step 2 specifies `Int32Array` cell lists and says all plan arrays are frozen. The direct probe
`node -e "Object.freeze(new Int32Array([1]))"` throws
`TypeError: Cannot freeze array buffer views with elements`. Step 3 also gives two different argument forms for
`leftoverConclusion`.

**Replace with:**

> Private plan cell lists, line-unit lists and region-unit lists are plain arrays, sorted exactly as the reference
> constructs them. Freeze each of these arrays, each event, the events array and the plan object. Keep the
> complete-unit comparison copy private; do not freeze that typed array.
> For each event assign fresh copies of the event's unit lists to the frame, replay its charges, and call
> `leftoverConclusion(frame, event.cellsA.slice(), event.cellsB.slice())`. There is exactly one call form.
> The state-dependent conclusion and its returned arrays remain unchanged.

## 8. Blocking — several predictable test changes are forbidden by the tasks that cause them

**Files/sections:** T09a step 7; T18a step 5; T20a Tests/Stop points.

**Verified:** `generator/tests/suites/pipeline.test.js:868–869` asserts the exact PuzzleResult key list and will
reject T09a's two new fields, but T09a does not authorize that assertion's update. T09b adds a key test expecting
default g1 and explicit g2 to differ; after T18 both requests are g2, but T18's list omits it.
`worker.test.js:1364–1380` explicitly expects long waits not to count, contrary to T20a; this is known now, not a
future surprising failure. Its protocol test at `:955` also pins the uninflated budget.

**Add these exact authorized migrations:**

> T09a: in `pipeline: the PuzzleResult (design.md 13.9) > has exactly the fields of the contract`, add
> `generatorVersion` and `timed` in sorted order; retain every existing key.
> T18a: in T09b's `the key holds the generator and the rating version`, the default key ends in `|g2|r3`,
> explicit version 2 produces the same key, and explicit version 1 produces `null`. Preserve a test that an old
> g1 stored entry cannot answer the default g2 request.
> T20a: replace `the time limit counts active time only: a long wait between slices is not charged` with
> `the request-wall deadline counts a wait between slices`. Use a controlled stepper that has published no
> checkpoint before the wait; the wait crosses `budgetMs`, the promise rejects `budget.exceeded` with reason
> `time`, and the iterator is closed. Keep the separate `SG.budget.createClock` tests unchanged.
> Do not change the protocol budget assertion if finding 18's recommended uninflated secondary budget is used.
> If a different secondary budget is retained, pin that explicitly and authorize its one affected assertion.

A stop rule is still appropriate for *other* failures; it is not a substitute for specifying these known ones.

## 9. Blocking — cache keys and cached producer versions can disagree

**File/section:** T09b steps 2–3 and Tests.

**Verified:** `cache.js:831–850` derives the entry key from `result.config`, whereas the proposed new admission
checks only require a positive `result.generatorVersion`. A result labelled version 2 with config version 1 can
therefore be stored and served under g1. The existing read verification does not cross-check those versions.
The new timed field also has no own-boolean admission check before `toWire` coerces it.

**Replace the new admission rules with:**

> A cache result/decoded wire must have an own positive integer `generatorVersion` and an own boolean `timed`
> equal to false. Its configuration must normalize successfully, and that normalized configuration's
> `generatorVersion` must equal the recorded producer version. Apply the same consistency check on write and
> read before admitting or serving the entry; keep the existing current-rating and full-option checks.
> Add tests for producer 2/config 1, producer 1/config 2, missing/mistyped `timed`, and a stored wire whose
> producer was changed without changing its config/key. Writes fail and damaged reads are dropped.

This is not a request to apply the cache's current-version admission policy to historical snapshots.

## 10. Blocking — history's “strict validation” and digest omit important stored claims

**File/sections:** T10a steps 2, 5–7 and Tests.

**Verified:** `snapshotProblem` checks versions and a partial puzzle digest, but not the entry's seed, variant,
recipe or displayed rating against the wire. The digest omits actual units/unit metadata, layout coordinates,
fixedCells, symbols and `cage.distinct`. A malformed `model.layout` can throw from `digestOf` outside the decoder
catch; `history.js:159–188` catches at the whole-list level, so one bad entry can suppress good entries.
`restore` does not call `snapshotProblem`. Copying `data` “as it is” through the memory-backed list leaves aliases.

**Replace with:**

> The digest covers givens, solution and the complete plain ModelSpec, including units, unit metadata,
> all layout fields, cages including `distinct`, inequalities, symbols and fixedCells. Use a canonical JSON text
> with sorted object keys and preserved array order, then the two stated FNV-1a offsets.
> `snapshotProblem` catches every malformed-data failure and returns a problem for that entry only. It validates
> the decoded wire shape and compares its seed/model variant/configuration/rating with the entry's recipe and
> displayed fields under `entryOf`'s normalization rules, as well as both versions, mode, exactness and digest.
> It does not impose today's rating
> version or today's supported generator-version list.
> `restore` first requires `snapshotProblem(entry) === null`, then rebuilds the model, validates it with
> `{ solve: false }`, validates the solution and given/solution agreement, and returns owned data. It does not
> regenerate, re-rate or count solutions. A logically bad but structurally coherent solution can still be removed
> on restore as T10b specifies.
> Copy the JSON-safe snapshot on list ingress and egress, including memory-only mode. Mutating a caller's entry
> or a returned list item must not mutate the list's saved puzzle.
> Tests cover a good entry beside a malformed one, seed/config/rating disagreement, a structure-only digest
> change, direct restore of malformed data and mutation isolation.

## 11. Blocking — the N4 candidate's prescribed verification cannot keep passing

**Files/sections:** T13a step 5; T13b step 1; later calls of `H/selftest.cjs`.

**Verified:** From `H/selftest.cjs`, `require('../candidates/n4-journal.cjs')` addresses the wrong directory.
The first patch inserts code *before* an existing comment, so its replacement necessarily retains its search
text; T13b's `!t.includes(s)` check must fail. After adoption, the “candidate applies to tree” self-test tries to
patch the already-patched file and fails its exact-once anchors.

**Replace with:**

> The module path from `H/selftest.cjs` is `./candidates/n4-journal.cjs`. Run the candidate-load self-test in its own
> child process, against the T13a entry commit recorded in `evidence/T13a/entry.txt`, never against a later tree.
> Verify its pinned candidate hash and source identity; this remains a reproducible test after T13b.
> T13b verifies adoption by reading the original `tech-chain.js` from that entry commit, applying the three
> exact-once replacements once, and comparing the resulting normalized source with production, apart from the
> precisely specified added header sentence. Do not test that every search substring disappeared: insertion
> patches legitimately retain their anchors. Freeze that expected transformed-source digest in the T13b evidence.

## 12. Blocking — the admission profile attributes entire finders to much smaller candidate mechanisms

**File/sections:** T14b Authority, steps 2–5 and T14b-B01/T01.

**Verified:** N5's specified scope is occurrence reuse/BFS scratch/key representation, not all forcing-chain,
ALS-XZ and Sue de Coq time (`plan.md:50–53`, `report.md:189–196`). N5a needs capped *construction* work; the outer
short-chain observer can have `capHit: null` even when grouped construction caps and falls back
(`tech-chain.js:1709–1751`). N7 is guided-batch candidate evaluation, not every logical solve in the dig stage.
N4b is shared ALS enumeration, not all Sue de Coq time. S5a and N8 are explicitly “not timed”, yet B01 claims
measured verdicts for every item. The infinite-speed, zero-kernel-cost bound is an optimistic screening bound,
not a measured achievable gain.

**Replace with:**

> Report the broad finder/stage shares as context, not as the eligible fraction `f`.
> The candidate table measures separately: N5 construction/occurrence/key/scratch phases; N5a the completed work
> of grouped constructions that hit a construction cap, excluding fallback/search; N7 the ordered candidate
> evaluation inside `digGuidedSteps`; N4b enumeration reusable at an unchanged ALS-XZ/Sue de Coq state; N1b the
> removable base-subtree work; K2 state-copy/restore work, not the whole DFS/propagation time. Name the source
> functions and test-side instrumentation anchors in this task before implementation.
> S5a records per-attempt work/time and the first exact attempt; N8 records local-search oracle time eligible
> for the specified abort predicate. If a fraction is not measured, the result is “not built: insufficient
> admission evidence”, not “measured unable to reach the gate”.
> `s = Infinity` and `u = 0.02` are labelled assumptions used only to reject an impossible candidate or nominate
> a separately priced pilot. A nomination is not permission to build or enable it. The SAs' ruling distinguishes
> “not built”, “pilot needed” and “admitted with named measured gain/overhead evidence”. Later implementation,
> especially pooling after B1, rechecks admission on its actual source.

## 13. Blocking — B1's soundness counter can pass incomplete or non-exercising evidence

**File/sections:** T16 steps 7–8, Tests and T16-T01.

**Verified:** The tool exits 0 whenever `inBand === 0`, including zero observed stops, unfinished re-solves or
missing required requests. The task orders a re-solve for every stop without pricing or bounding that additional
work. Its private `techniqueOracle` test has no callable interface; only `b1Guard` is added to the exports
(`digger.js:294`, exports at `:2229–2252`). T-9's allowed-subset/later-technique cases are not stated concretely.

**Replace with:**

> `B1 SOUNDNESS` passes only for the complete declared request population, at least one exercised B1 stop,
> zero in-band completions and zero unfinished verification solves. Exceptions and watchdog exhaustion remain
> explicit incomplete evidence. Every verification solve uses the original model and an owned copy of the
> original givens/options, without the two hooks and without the production request's budget or observer.
> Disable the production recorder around each verification solve and record verifier data separately, restoring
> the recorder in `finally`. Verification work is separately counted and priced; it must not alter the production
> arm's check count or dig log. If it cannot fit, stop for a priced verification manifest rather than reporting
> a soundness pass.
> Exercise the infinite-upper-edge path through the public
> `SG.digger.dig(model, solution, rng, { allowedTechniques: ['nakedSingle'], maxScore: Infinity, b1: true })`
> on classic4 with a valid fixed solution; spy on solver options and assert no hook. Do not call a private helper.
> Add a guard case with allowed IDs in reverse input order and a case that first applies a lower-weight step,
> then tests a higher-weight technique and every later allowed weight at the exclusive rounded upper edge.
> Compute expected values from the stated bound and pin the pass/stop decisions, not only the registry ordering.

## 14. Blocking — a skipped grid is currently specified to announce that it completed

**File/sections:** T17 step 7, event vocabulary/texts and Tests.

**Verified:** Returning null from the grid-stage body still makes `createStageSteps` emit `fullGrid.end`
(`digger.js:107–125`), whose English text is “The full grid is complete.”
The new retry loop has no retry/skip event; `continue` bypasses `retry.difficulty`. Contrary to the task's ruling,
the existing following events do not explain its action. This conflicts with plan 4.6.

**Replace the ruling and event steps with:**

> A grid retry emits `fullGrid.retry` before the next fork, with `{ attempt, retry }`, retry 1 or 2.
> Exhausting all three forks emits the full-grid stage's end as `fullGrid.skipped`, not `fullGrid.end`, with
> `{ attempt }`; then the attempt is counted once and skipped. A successful grid keeps `fullGrid.end`.
> Add a private optional `scope.endKey` to both stage-runner forms used by the digger; absent keeps the current
> `stepId + '.end'`. Only the failed-grid body sets it. The retry uses `em.retry('fullGrid', 'fullGrid.retry', args)`.
> Add vocabulary entries `entry('retry', 'fullGrid', 'progress', 'fullGrid.retry', 'summary', ['attempt', 'retry'])`
> and `entry('step', 'fullGrid', 'end', 'fullGrid.skipped', 'off', ['attempt'])`, and these texts:
>
> - `fullGrid.retry` EN: “Attempt {attempt}: trying grid retry {retry} of 2.”
> - `fullGrid.retry` VI: “Lần thử {attempt}: thử lại lưới lần {retry} trong 2 lần.”
> - `fullGrid.skipped` EN: “Attempt {attempt}: all three complete-grid searches reached their work limit;
>   skipping this attempt.”
> - `fullGrid.skipped` VI: “Lần thử {attempt}: cả ba lần tìm lưới đầy đủ đều chạm giới hạn công việc;
>   bỏ qua lần thử này.”
>
> Add these technical text entries to plan 4.10 in the pack-author revision. Tests pin the event sequence for
> retry-then-success and three failures, and assert that no failed/skipped grid announces completion.
> A restart's reported limit is the actual clipped `searchOptions.maxBacktracks`, not the unclipped Luby value.

Name `generator/js/engine/events.js`'s synchronous stage runner as an allowed change too; its default behaviour
must remain identical.

## 15. Blocking — the S7 schedule and tests do not cover the declared input contract

**File/sections:** T17 steps 1–3/10 and Tests.

**Verified:** `1 << m` is signed 32-bit arithmetic. For sufficiently large valid safe-integer `k`, the supplied
Luby loop cycles instead of terminating. The task permits safe-integer ceilings and restart counts, not only
small 32-bit values. The test table also calls private `luby` without an interface, gives no exact retry-stub
configuration, and lacks T-10's Jigsaw caller check. `SAV11 MATCH` must not mean only digest equality.

**Replace with:**

> Implement Luby with numeric powers, not bit shifts: start `size = 2`, double while `size - 1 < k`; while
> `k !== size - 1`, halve `size` and subtract `size - 1` from k when `k >= size`; return `size / 2`.
> Validate its internal input as a positive safe integer. Pin both the 1..15 schedule and
> `luby(2 ** 32 - 1) === 2 ** 31` in the test-side schedule test. The pack author supplies the exact test-side
> extraction helper and command in the revised task before development; do not leave a nonexistent public call
> or an extraction-method decision to the developer.
> Retry tests call `SG.digger.generate` with classic4, level veryEasy, root seed 1 and maxAttempts 2. The stub
> recognizes the RNG seeds derived from `grid#1`, `grid#1.1`, `grid#1.2`, `grid#2`; the first three throw
> `fullGrid.workLimit`, and grid#2 delegates to the original function. Pin the four forks and exactly two attempts.
> Add a quick Jigsaw-builder spy test proving its layout-check call still has its original node budget and no
> tail/workCeiling option, while the digger's call has the tail.
> Unwrap `withRequestedLevel(...).value` explicitly in `sav11.cjs`. A MATCH requires a completed result, the
> archived digest, and measured request elapsed time below 120,000 ms. Record errors and overruns as failures.
> The existing K4/two-digits unsatisfiable fixture has no fixed cells; describe it as such, not as a fixed-cell clash.

## 16. Blocking — checkpoint validation omits the request and most of the wire

**File/sections:** T19 steps 4–5 and worker Tests.

**Verified:** The plan requires session, request, versions and origin to be validated. The task drops request
identity and checks only the outer version plus `result.v`; a wire with another seed/configuration, a missing
model, a different inner generator version or malformed exact/timed fields can become the winning checkpoint.
It is not decoded until T20's deadline, when it can turn a promised timed result into an exception.

**Replace with:**

> A checkpoint carries the run session and an explicit request identity derived from the accepted input, including
> whether its seed was supplied. Constructing that identity performs no RNG draw. For an unseeded request the
> produced seed must still agree between result and normalized result config.
> Before considering a checkpoint, validate the session/request identity, current generator and rating versions,
> wire version, positive safe-integer attempt/ordinal, the declared source rank and finite non-negative quality.
> Decode with `SG.pipeline.fromWire` inside a guarded validation path. Require inner/outer producer agreement,
> `timed === false`, an own boolean exact, a complete rating, matching model/config variant and seed, correct
> typed-array lengths, a valid solution and givens consistent with it. Validate origin bounds against the request.
> No extra solution count or rating is run: uniqueness/canonical-rating provenance comes from the producer's
> already-validated candidate path.
> A bad message is ignored before comparison and cannot replace a good checkpoint or make the request fail.
> Store the validated owned result/wire, not an unchecked message. Apply the same validator and comparator in
> main-thread mode. Tests include same-session foreign-request data, mismatched inner version, invalid exact/timed,
> missing model, wrong lengths and a bad origin following a valid checkpoint.

## 17. Blocking — checkpoint construction and its parity gate are under-specified

**File/sections:** T19 steps 1–2 and Tests/Commands.

**Verified:** The pipeline has both its initial `model` and a candidate-specific `puzzle.model`
(`pipeline.js:203–205,253–265`); Killer/Greater-Than structure changes make the distinction essential.
The checkpoint object uses shorthand `model` without specifying which. Only givens/solution are copied, not
rating, log, config or warnings. The ordinary E0 recorder calls `pipeline.run` without a checkpoint listener, so
the corpus gate does not exercise the new path. Its one real listener test is classic9 and misses structure keepers.
The client tests have no stated way to observe the private kept checkpoint before T20 exists.

**Replace with:**

> The pipeline checkpoint uses `model: puzzle.model`, never the pre-structure model. Its exact flag, rating,
> target and valid replay log come from that same candidate. Copy mutable rating/counts, config/options, warnings
> and log data as well as givens/solution; model sharing is allowed only under the existing immutable-model contract.
> Preserve pipeline warnings such as trace downgrade and applicable candidate warnings; do not fabricate timings
> or work. Count every actual keeper offer, including refused offers, in the per-attempt ordinal.
> Add `record.cjs --checkpoints` for the T19 tree arm: drive `runSteps` with an enabled, collecting listener and
> compare the normal request record to the frozen version-2 baseline. Listener output is separate diagnostic data.
> Price this exact gate in the campaign. Also compare listener/no-listener traces and budget transcripts on the
> focused cases.
> Tests cover a structure keeper whose model differs from the pipeline's base (Killer and Greater-Than wire
> fixtures), a refused offer followed by a kept offer, an equal-quality sample following a keeper, and mutation
> of a delivered checkpoint without mutation of later checkpoints or the final result.
> For the private client selection tests, spy on `SG.pipeline.compareCheckpoints` and send a further valid,
> worse sentinel checkpoint: its incumbent argument identifies the retained winner. Do not add a UI-facing
> checkpoint accessor or wait for T20 to make T19's acceptance observable.

## 18. Blocking — deadline errors, cleanup and races need a precise state rule

**File/sections:** T20a steps 1–3 and Tests.

**Verified:** The task converts every `budget.exceeded` into a time-limited success, though budgets distinguish
`reason: 'nodes'` and `'time'` (`core/js/engine/budget.js:39–88`). Checking the clock before dispatching every
message conflicts with “non-time errors stay errors”. `worker-client.js:221–228` closes a main iterator only on
failed settlement, so a timed *successful* settlement needs explicit closure. Ignoring every post-latch message
would also ignore the cancellation acknowledgement needed by `workerFree` (`:286–305,319–354`).

**Replace with:**

> Keep `opt.budgetMs` as the worker/main secondary active budget; do not add an unexplained 5,000 ms grace.
> The coordinator's request-wall timer and boundary checks are the primary deadline.
> A timer/boundary reaching the deadline latches once. An engine error is converted only when its code is
> `budget.exceeded`, its reason is `time`, and the request-wall deadline has been reached. A node-budget error,
> cancellation or another error before latch retains its error outcome, even with a checkpoint.
> An explicitly delivered cancellation/non-time error is handled before a clock-based message-path fallback;
> an already-latched answer is never changed. State this ordering in the fake-clock tests.
> Stop work without calling the public `cancel()` settlement path: close the main iterator and clear pending
> events explicitly; for a sent worker job send cancel and arm the existing kill timer. Clear the request timer
> on every settlement, replacement and dispose. A deadline reached while waiting for readiness must prevent a
> later dispatch. Post-latch result/events/checkpoints cannot affect the answer, but a terminal acknowledgement
> still releases workerBusy and the kill timer so the next request can start.
> Test time and node errors separately, timeout before readiness, cancel/deadline ordering, main iterator closure,
> acknowledged and unacknowledged worker cancellation, and a new request immediately after a timed result.
> The 119,000 ms handshake test explicitly sets `readyTimeoutMs` above 120,000 ms, or separately tests the normal
> 5,000 ms fallback; it must not accidentally test a different lane.

## 19. Blocking — the Hell 1 diagnostic is neither bounded as priced nor the stated arithmetic

**File/sections:** T21 steps 1–4, classes and T21-T01.

**Verified:** Three requests can consume 360 seconds, followed by an unbounded number of 30-second floor solves,
yet the command allowance is 540 seconds. Givens are retained by reference, although local-search/refinement
callers mutate trial boards; the captured model is not stored. Subtracting apportioned score shares is not the
other weighted work X in the Hell 1 window. `certifyFloor` errors are written as a string but the next step reads
`floor.required`, and the row schema has no explicit floor-error field.

**Replace with:**

> Capture `{ model, givens: Int32Array.from(givens), report, caps }` at each canonical solve boundary, including
> an explicit failed/unfinished-call row when it throws. Attribute cap records to that call, not the whole request.
> After generation use a separate aggregate diagnostic budget for the block, not 30 seconds for an unlimited
> number of candidates. Its exact bound and maximum per-candidate bound are priced before execution so generation,
> analysis and output fit the command ceiling. Process candidates in recorded order. Every candidate not examined
> before the analysis budget ends gets `floorOutcome: 'not-run:analysis-budget'`; a thrown check gets
> `floorOutcome: 'error:<code>'`; neither becomes a required/not-required verdict or disappears.
> Record the uniqueness premise of each floor check; do not claim a unique-puzzle certificate merely because a
> solve assumed uniqueness. Any independent uniqueness checking consumes that same bounded analysis allowance.
> Store E, V, P, W, unrounded score, nishio/nishioDeep counts and
> `otherWeight = W - 2600 * nishioDeep`. For exactly one deep step, compare X = otherWeight with
> `2600 * (2 ** ((3599.5 - V - 2600) / 650) - 2)`, strictly. This is weighted work, not apportioned score share.
> Classify by the rounded lower edge and strict unrounded upper edge; keep unsolved, floor error, unexamined and
> generation-timeout outcomes separate. Report completeness denominators. An incomplete floor cohort is useful
> bounded diagnostic evidence, not a completed diagnosis of every candidate.
> The pack author fixes these aggregate bounds in the DIAG manifest before approval; any additional work needs
> another priced decision, never an implicit extension.

## 20. Blocking — the qualification base check is a commit-identity deadlock

**Files/sections:** T22a step 1; T22b step 1/Stop points; T23 step 5.

**Verified:** T22a writes `base: HEAD` and then must be committed before T22b starts. T22b insists that its new HEAD
equals that recorded old HEAD, so it must stop even when no generation source changed. An approval commit moves
HEAD again. T23's `git rev-parse HEAD` after uncommitted edits likewise identifies the pre-publication commit.
The merged qualification record has `engine.sources`/`engine.commit`, not a top-level `base`.
The existing merger uses the source hash, not equality of commit labels
(`qualify.js:174–181,260–298`; `qualification-records.js:423–437`).

**Replace with:**

> The qualification manifest records `sourceBaseCommit` and the generation-source fingerprint, qualifierHash,
> attempt-policy fingerprints, rating version and protocol options, using exactly the existing qualifier's file
> set and byte/hash rules. T22b verifies those identities immediately before running and merging.
> Intervening manifest, approval or documentation commits are permitted when these measured inputs are unchanged;
> their commits are recorded, not required to equal sourceBaseCommit. An engine/tool/policy change stops the run.
> Before freezing the manifest, the orchestrator also records that every separately approved implementation item
> is closed or explicitly deferred; admission alone is not an implemented change.
> T23 reads the measured identity from the approved manifest and merged record's `engine` fields. Record the
> publication's actual source-file fingerprint and the complete allowed diff. The orchestrator records the final
> publication commit after committing, in the execution log; do not pretend an uncommitted tree has a new HEAD.
> Do not re-merge the measured ledgers against changed support lists or rewrite their original identity.

## 21. Blocking — explicit plan acceptance cases are still absent

**Files/sections:** T10a/T10b, T11, T12 and T20a Tests.

**Verified:** The plan's T-8 requires historical-version snapshot restore; every proposed history case uses the
then-current producer, and T18 changes those expectations to 2. T12 checks import and immediate re-share but
not the actual puzzle-document store, `player/js/ui/progress.js:177–204`; its `store` selector is the settings
store. T-11 requires exact timed checkpoints and worker/main symmetry; the new table has only one main-mode
deadline case. The manual print check does not exercise a timed puzzle.

**Add these tests with explicit inputs/expectations:**

> History: in T10a persist a well-formed snapshot with generator version 1 and rating version 2, including matching
> config metadata, and restore it while generation and re-rating entry points throw. Preserve its original
> versions, rating, exact flag, model and arrays. Keep this same fixture and its literal versions through T18,
> so the test then verifies restoration with generator version 2 current; do not update it to the current version.
> Player: use `SG.testkit.document('classic9')`, add a valid timed provenance block, open it, save its document
> through `SG.progress.createProgress(SG.store.createStorage(backend), now)` with a fresh in-memory backend,
> recreate the store over that backend, load and reopen it, then encode/decode and reopen the share. All four
> provenance fields and the puzzle id survive. Put the persistence case in `player/tests/suites/progress.test.js`,
> using its `fakeBackend` helper; add that test file to T12's Change list and `progress` to its targeted selector.
> Name `player/js/ui/progress.js` as a read-only input.
> Deadline: parameterize checkpoint/no-checkpoint, cancellation and non-time-error outcomes over worker and main
> modes. Include `exact: true` and `exact: false` checkpoints; only timed changes to true, exact is preserved.
> Assert the same tuple winner for reversed delivery, no late replacement and no canonical cache entry.
> Export/manual print: a timed stored snapshot prints/exports its actual puzzle with no canonical seed claim;
> a canonical snapshot keeps the seed. Pin `ctx.generatedAt` in JSON comparisons so the test cannot differ merely
> because its two calls happen in different milliseconds.

## 22. Blocking — several scopes and guards contradict their required outputs

**Files/sections:** checklist 4.3/4.8; T04, T14b, T21, T22a Scope; T16/T19 harness changes.

**Verified:** T04's `GUARD-HEAD generator` includes its required new `H/evidence/T04` files; the parenthetical
exception is not in the command. T22a similarly guards all `generator/tests`. T14b, T21 and T22a order changes to
`H/selftest.cjs` outside their allowed Change lists, and T22a's Documentation orders `harness.md` outside its
scope. `git diff --stat HEAD` cannot prove an allowlist for untracked files. Several command tables use literal
`.../` rather than the defined H expansion, and the named new wrappers lack a complete CLI/output schema.

**Replace/add the shared rule with:**

> Add `H/tools/check-scope.cjs --allow=<comma-separated repository paths>` in T01. It inspects the union of
> `git diff --name-only HEAD` and `git ls-files --others --exclude-standard`; exact files and explicitly
> slash-terminated directory prefixes are the only allowed matches. It exits 1 and lists every other changed
> path. Each task gives its literal allowlist, including `H/evidence/<ID>/`, and separately retains guards for
> frozen fixtures/manifests. An evidence exception in prose is not an exclusion in a command.
> Add `H/selftest.cjs` to T14b, T21 and T22a's Change lists; add `docs/improve-generating/harness.md` to T22a.
> Add the comparator changes required by T16 and recorder/listener changes required by T19 explicitly.
> Expand every `.../` command to its repository-relative path. Define the arguments, output schema and exit
> conditions of every new orchestration CLI, including `hell1-diag.cjs` and the admission/profile report tools.
> For generated output the documented writer emits CRLF/no-BOM directly; after console capture normalize the
> named evidence files before FMT. Never alter unrelated files merely because the global format checker finds them.

## 23. Blocking — behaviour documentation is deferred to a different commit, and one text changes the wrong budget

**Files/sections:** T20a Documentation; T20b step 4; T12 Scope/Documentation.

**Verified:** AGENTS.md and plan 4.11 require both guide languages in the behaviour-changing task. T20a explicitly
defers the guides to T20b. T20b then says “a budget is the request's wall time” under design 9.1's *performance
targets*, whose p95/50-run GP contract is not the 120-second application guard. T12 omits the Player design update
for its changed import/persistence contract.

**Replace with:**

> T20a updates both user guides and both developer guides for the request-wall deadline, timed-result warning,
> main-thread safe-boundary limitation, saved actual puzzle and non-canonical seed/cache rules. Move those
> paragraphs from T20b into T20a's Scope/Steps. T20b adds only the history-note wording when that note is added.
> In `generator/design.md` 9.1 write:
> “The application's separate 120-second generation guard counts request wall time (§9.3). This does not change
> the qualification protocol or the p95 performance-target definitions above.”
> T12 also updates `player/design.md` §5 with the additive provenance block, validation/drop policy,
> preservation through `SG.progress` and Share, and unchanged saved-progress identity. The Player shows no new text.

## 24. Non-blocking — the fresh-seed rejection set omits one analysis seed

**File/section:** T01 step 2/validator.

**Verified:** Plan 4.3 excludes analysis-used seeds as well as MS18c and regression seeds. Recursively checking
numeric seed fields in both SAs' JSON evidence adds exactly `1111` beyond the T01 rejection set; it is not an
MS18c seed. No collision in a future derived cohort is asserted here.

**Exact addition:**

> R also contains the analysis-only S-AV11 seed 1111. The validator checks this exclusion explicitly and includes
> a damaged confirmation manifest containing 1111 in its self-tests.

## 25. Non-blocking — specify the activation/refresh transaction if a quick-pinned artifact changes

**Files/sections:** checklist order; T18a/T18b handoff.

**Verified contingency, not a measured failure:** T18a may find an authorized changed replay golden, but must be
committed green before T18b may refresh it. The quick replay suite consumes those goldens
(`replay.test.js:658–675`). Wire-v1 compatibility can let some planned fixture changes coexist harmlessly;
I am not asserting that every activation necessarily breaks a quick assertion.

**Add:**

> If an authorized activation difference makes a quick-pinned artifact fail, do not commit a failing T18a or
> weaken the assertion. Stop for the pack author to make activation and its listed refresh one atomic
> green acceptance/commit unit, with the artifact-list approval as an intermediate stop. If all quick gates
> remain green, the existing two-task sequence is permitted. The later artifact list cannot silently override
> a forbidden-path guard or admit an unpriced generator command.

## 26. Non-blocking — resolve the remaining small naming/wording ambiguities

**Files/sections:** T12 Authority/Tests; T17 Scope/Documentation; T19 Scope; checklist decisions.

**Verified:** The repeated “never decide” stop language is appropriate, not vague delegation. Most “as today”
references name a concrete unchanged function. The following remaining phrases can be made exact without a decision:

**Exact replacements:**

> T12: replace “an existing valid document of the suite (a classic9 one)” with
> “`SG.testkit.document('classic9')`, cloned with the suite's `open` helper”.
> Replace “not exactly `{ generatorVersion, ratingVersion, exact, timed }`” with
> “missing or mistyping one of the four required fields; unknown extra fields are discarded”, matching
> `readProvenance` as specified.
> T17: replace “§6.8 or §8, where restartThreshold is described” with
> “`generator/design.md` §6.2, paragraph beginning `For large / multi-grid boards` (base line 424)”.
> T17's historical example says “the S-AV11 request took 342.092 s; its five full-grid calls totalled 335.179 s”,
> not that one grid took the whole request time.
> T19: keep `generator/js/engine/pipeline.js` as one unbroken path.
> T14a's guide paragraph says “Commands that generate puzzles use the machine's timing lock under an approved
> manifest; file-only comparison and validation commands do not use the lock.” The Vietnamese counterpart says
> “Các lệnh tạo đề dùng khóa đo thời gian của máy trong một manifest đã được duyệt; các lệnh chỉ đọc tệp để so sánh
> hoặc xác thực không dùng khóa.” It must not say that every harness command takes the lock.
> Checklist §5 copies the binding TD-1..TD-10 and plan-author constraints needed by developers, or explicitly
> names plan §§5.2–5.3 as mandatory read-only inputs; a statement that they “stay in force” is not their contents.

## Closing

The high-level traceability and later owner gates are sound. The blockers are in executable contracts and proof
details, not a request to reopen the owner's four decisions or to add a mandatory pool. No owner/supervisor
follow-up is required to correct these technical defects within the Final plan. Reprice the changed validation
inventory before asking for the respective manifest approvals.

## Re-check — revised pack (2026-11-27)

**Verdict: changes requested — eight remaining blocking items, R1–R8 below.**

The six additional task boundaries are sensible. I accept the changed forms described in the response: diagnostics
outside the comparator's compared data, shared Jigsaw fixtures, separate measurement/report tasks, and automated
timed-print coverage through the actual print metadata function. These do not weaken the original requirements.

### Verification and disposition

Verified against the revised task text and the unchanged source at `372112c8`:

- The pack has 37 tasks and 37 index entries, in dependency order. Its 39 non-review input files total
  516,535 bytes, fingerprint
  `25e6366ab6786c736af45fc0c131a1a69c13009ac7830b7f5ccc88947078e7a1`
  using the same sorted-name/NUL/bytes/NUL rule as above.
- The original review's SHA-256 before this append was
  `0362e9c969fc71fbe676c96d7d3d91788a3dc3b9db4a46bf53850f0948794c7a`.
- The read-only author tools were rerun: `validate.cjs` reports `files 40, tasks 37, index 37`, `no problems`;
  `scope-conflicts.cjs` reports no conflict; `check-probes.cjs` reports `rows 26 bad 0`.
  Their paths are under `docs/improve-generating/evidence/sa-opus/pack-tools/`. I did not run `expand.cjs`.
- All named targeted selectors still resolve to quick suites. The revised task tables contain 25 complete
  quick-set pairs. The foundation family totals sum to 10,020 seconds. These are inventory/arithmetic checks,
  not validation of the future engine or a timing promise.
- No production/test file, pack-author file or plan was edited. No generation, suite, benchmark or qualification
  was run for this re-check.

| Original findings | Re-check |
|---|---|
| 3, 4, 6, 7, 9, 10, 11, 13, 18, 20, 21, 22, 23, 24, 25, 26 | The requested corrections are present. The additional split-task integration issues below still need correction. |
| 1 | Partly closed; R1 resolves a remaining manifest dependency problem. |
| 2, 5 | Partly closed; R2 and R3 resolve schema and boundary-data wiring. |
| 8, 15 | Partly closed; R4 names additional predictable test failures. |
| 12 | Partly closed; R7 corrects the actual measured paths and eligibility rules. |
| 16, 17 | Partly closed; R5 and R6 make the checkpoint implementation executable and correctly validated. |
| 19 | Partly closed; R8 fixes the diagnostic after hidden-level restoration and on failed calls. |
| 14 | The code/task correction is accepted; the plan-text alignment described below should also be made. |

### R1. Blocking — a literal frozen campaign cannot contain future WINDOW selectors

**Locations:** T03b steps 1–3; checklist 4.5–4.6; T01 step 5.

The manifest must have literal `argv`, contain no placeholders and be frozen before T04. But each
`WINDOW-<task>` needs a finder, first call and request chosen from a *future* difference. Those values do not exist
when T03b writes the manifest. The developer cannot both satisfy the validator and later run exactly the frozen
`argv`. Merely reserving two invocations does not resolve that dependency.

The QUICK/VERIFY families also need their actual Node invocations and working directories, rather than a family
with one `cwd` implicitly running both apps.

**Exact replacement:**

> The comparator can write `--difference=<file.json>` containing its validated population identity, arm source
> identities/options, and the first differing finder chunk in deterministic key/finder order. Add
> `record.cjs --window-from=<file.json> --arm=a|b --out=<file>`; it validates that descriptor against the declared
> population and recorded sources, then reproduces that arm's request, version and execution options (including
> an enabled checkpoint listener). It runs at most that one request and one 64-call window.
> A WINDOW manifest family contains these two literal invocations with the task's fixed difference-file path.
> It is conditional on the comparator having produced an eligible chunk descriptor; no approved manifest is
> edited after a result. Include the descriptor schema and malformed-descriptor self-tests in T02a/T02b.
> Expand each quick pair into the eight Generator shard invocations from `generator-quick.json` and one Player
> invocation. Use separate G/P families, or explicitly support per-invocation `cwd`; give the actual argv,
> counts and bounds. Apply the same rule to the orchestrator's verification pair.

### R2. Blocking — the new baseline header is not in the frozen record schema

**Locations:** T02a step 4 (`:115–129`); T18a Scope and step 4 (`:56–67`).

T02a specifies a closed `ig5-record-2` header and rejects different fields. T18a adds a top-level `rebasedFrom`,
but freezes `H/lib`, including `validateRecordFile`. The following E0 readers are required to validate that new
baseline using the old schema. The reference in T02b saying that a rebaseline “counts as e0” is not a schema
definition or a validator change.

**Exact replacement:**

> Reserve optional `rebasedFrom` in the T02a file schema now:
> `{ mode: 'e1', file: <input file name>, sha256: <64 lowercase hex characters> }`.
> It is allowed only on an E0/full record file whose requests have effective generator version 2 and default
> options. Validate its fields explicitly; ordinary baseline/record files omit it.
> T02a's schema self-test accepts that form and rejects malformed forms. T18a's file-only rebaseline gate
> validates every written output with the same `validateRecordFile` and runs an E0 self-comparison of the complete
> new baseline. Price those file-only checks in REBASE/VERIFY. Keep the comparator frozen as proposed.

The diagnostic window format should likewise have an explicitly named validator rather than depending on the
normal record-file validator accepting its different `ig5-window-1` shape.

### R3. Blocking — boundary phase selection and cap reachability still cannot be implemented as written

**Locations:** T02a steps 2–3 (`:63,106–112`); T03a steps 2–5 (`:45–103`).

The probes call `SG.__ig5Probe(expr)` and retain only a value. T03a nevertheless selects checks by site IDs such
as `als.checkpoint` and `chain.construct.geometry`; those IDs are never delivered to its recorder.

Also, the default free run of the all-3 ALS case stops at work 50,000, so the “free run never reaches the boundary”
rule can discard the mandatory 50,001 case. The same issue applies to the 4,097-record case after a default
4,096-record cap. A cap of the default run does not prove that the *explicit seam* cannot reach its boundary.
The fresh and primed classic4 cases also need distinct case keys and an explicit measured finder/primer.

**Exact replacement:**

> Probes call `SG.__ig5Probe(position, siteId)`. Preserve site IDs as diagnostic metadata for preparation, not
> as an E0 equality field: a cache replay legitimately has a different physical source site.
> T03a preparation records the reference check ordinal, work position and site ID. It uses those ordinals to
> select phase injections; candidate equality compares the required ordinal/work/outcome data, not physical
> source-site names.
> Validate each cap case using a reference run with that case's explicit limit, not the default capped free run.
> The required 49,999/50,000/50,001 and 4,095/4,096/4,097 cases may not be marked unreachable merely because the
> default allowance is smaller. A truly unreachable required case is a preparation failure, not silently omitted
> coverage.
> Give the classic4 positions separate IDs `chain.c4-blank.fresh` and `chain.c4-blank.primed`. Their measured
> finder is `forcingChainLong`; the primed case first runs `forcingChain` to completion on the same context
> outside the measured/injected interval. Reset that interval's check ordinal before the long call.
> Write the preparation projection and site/case data to explicit paths under `H/evidence/T03a/` and the two
> named manifest files, with their schemas and digests stated in the task.

### R4. Blocking — the revised tests introduce further known version/API failures

**Locations:** T09b Tests; T10b Tests; T17a Tests (`:97`); T18a step 5.

After T18a, `runOnce(EASY)` is version 2. Therefore setting its producer or config version to 2 in
`the producer must match its configuration` and `a stored wire whose producer was changed is not served` is
now a no-op, yet both tests still expect rejection. The history damaged-entry case that sets
`generatorVersion` to 2 becomes a valid unchanged entry for the same reason. T18a does not authorize these
necessary migrations.

Independently, `SG.classicModel.build(16)` does not exist: the supported digits are 4, 6 and 9
(`core/js/engine/classic-model.js:15–30`). It throws `model.invalidSpec` before the new small-ceiling test
can exercise S7.

**Exact replacement:**

> Make each producer/config mismatch case derive a different version from its own fresh result:
> `other = made.generatorVersion === 1 ? 2 : 1`. Mutate only the producer in one case and only its configuration
> in the other, preserving mismatch tests across activation. Do the same for the stored-wire cases.
> The history damaged-producer case uses `e.generatorVersion + 1`, leaving the wire's producer unchanged.
> Every mutation case, including each iteration of the memory/disk ownership test, starts with a fresh entry or
> deep copy; it does not reuse the entry mutated by the preceding case. Name these edits in T18a's migration
> list if the pre-activation tests have already been written with literals.
> For the sixteen-digit S7 fixture use
> `SG.fixtures.models.boxGrid('tail16', 4, 4)` with `fastSeed: false`, not `SG.classicModel.build(16)`.
> Also add a deterministic ceiling case on classic4: stub `SG.dfs.searchFrom` to return
> `{ found: 0, solution: null, backtracks: options.maxBacktracks + 1, aborted: true }`.
> With threshold 1, maxRestarts 1 and ceiling 5, pin search limits `[1, 1, 0]`, total backtracks 5 and
> `fullGrid.workLimit`; restore the stub in `finally`. This proves the guard independently of a lucky real grid.

### R5. Blocking — the checkpoint producer references two variables outside their scopes

**Locations:** T19a steps 1–2 (`:51–76`); `generator/js/engine/digger.js:2030–2061`;
`generator/js/engine/pipeline.js:179`.

The new outer `checkpoint` helper reads `attempt`, which is currently declared only by
`for (let attempt = ...)`. The keeper wrapper is outside that block. The pipeline passes only the callback as
one extra `executeSteps` parameter, but its wrapper calls `options.onCheckpoint`; `executeSteps` has no `options`
binding. Following the prescribed placement produces a ReferenceError on the first checkpoint.
The nested `variantOptions` copy also remains shallow despite the owned-data contract.

**Exact replacement:**

> In `generateAttempts`, define `let checkpointAttempt = 0` beside the offer counter. Set it to the loop's
> attempt at the start of each iteration, before any grid/structure work, and use it in the outer checkpoint
> helper. Keep the per-attempt offer reset there.
> The exact extended pipeline signature is
> `executeSteps(config, em, owned, budget, stage, startedAt, clock, coop, onCheckpoint)`.
> `runSteps` passes its validated callback in that final argument. `wrapper(cp)` calls `onCheckpoint(...)`,
> not `options.onCheckpoint`.
> Copy the normalized configuration with `JSON.parse(JSON.stringify(cfg))`; the existing normalizer already
> requires JSON-plain variant options and deep-copies them (`pipeline.js:95–110`). Preserve model sharing only
> under its stated immutable-model contract.
> Add an ownership case that mutates a nested variant-option object in a delivered checkpoint and verifies that
> later checkpoints and the final result retain the original value.

### R6. Blocking — checkpoint validation still accepts a different request and can itself throw

**Locations:** T19b step 3 (`:55–83`).

Only `fromWire` is caught. A wire without `config`, for example, can decode and then throw at
`result.config.variantId`; missing arrays can similarly throw at `.length`. The raw request string is checked,
but the returned difficulty, symmetry, dig order, options, maxAttempts and config producer are not checked
against the request. A foreign wire can therefore carry the current request string and be accepted.

Comparing a returned seed to the *raw* supplied seed also rejects valid normalized inputs, such as -1 becoming
4,294,967,295 (`pipeline.js:71`; the existing normalization tests). Typed-array classes and the upper bound on
sample ordinals are absent. Finally, a function returning only a problem string/null has no specified channel
for handing its local decoded `result` to `consider`.

**Exact replacement:**

> Retain the complete normalized expected configuration from the existing deterministic seed-0 normalization;
> retain separately whether a seed was supplied. Compare a supplied seed to its normalized value, not its raw
> string. For an unseeded request require result/config seed agreement and a valid normalized seed.
> Use `readCheckpoint(message, run) -> { problem, checkpoint }`, with the entire validation inside a catch that
> returns a problem without throwing. On success `checkpoint` is the owned `{ quality, origin, result }` used
> directly by `consider`; decode once.
> Validate all returned effective configuration fields against the expected configuration, allowing only the
> documented full-trace downgrade. Check inner/outer/config generator versions, rating version, own boolean
> exact/timed fields, actual typed-array classes and lengths, model/solution/givens agreement, and every origin
> bound. A sample ordinal is at most 12, or 30 when a symmetry group has more than two cells
> (`digger.js:636–638,2033–2037`); a terminal-search ordinal is 1. Keep session gating in the caller.
> Preserve the pipeline's usual asynchronous error path for an invalid configuration; computing request metadata
> must not introduce a synchronous throw or leave the worker without an error reply.
> Tests include a matching request string with a changed returned difficulty/options, missing config, missing
> arrays, plain arrays instead of typed arrays, a sample ordinal above its limit, and valid negative/large
> numeric seeds. Each malformed message is ignored without losing the previous good checkpoint.

### R7. Blocking — the profile still misidentifies conditional paths as measured/eligible

**Locations:** T14b step 2 (`:56–64`); T14c steps 1–4; T13a step 2a.

When N4 is built, grouped attempts call `reusableGraph`, whose miss path contains the builder body directly.
Wrapping only `buildGraph` consequently misses the production construction work N5a is supposed to measure.
The N4b “reusable” predicate does not require the prior enumeration to be complete and uncapped, so it counts
reuse forbidden by the plan. N8's “after this local search became shallow” is not the stated predicate involving
the keeper: a shallow candidate can already be in the shared keeper before this search reaches a shallow state.

The split into an optimistic screening report is accepted, but these are not accurate eligible fractions.
Missing required profile rows and modelled/proxy estimates also need a distinct disposition, rather than a
numerical “cannot reach” verdict.

**Exact replacement:**

> N5a instruments both the original builder and, when N4 is present, the actual `reusableGraph` miss/build path.
> A cached completed return is not a capped construction. State the optional anchor and count each real
> construction once.
> N4b records eligibility only from a prior enumeration that completed with no cap or parent-budget exit,
> on the required matching state/context/limits. Keep incomplete/capped predecessor time separate.
> N8 records the local-search rating calls for which the shared keeper already satisfies its stated admission
> predicate at call entry. If only a proxy is collected, name it as a proxy and do not use it to prove that N8
> cannot reach its gate.
> Whole-phase upper bounds may nominate a priced pilot, not establish an achieved gain. A micro-benchmark
> estimate such as K2 is not a certified upper bound; it cannot justify “cannot reach” without that qualification.
> Before reporting, validate all 24 expected profile requests exactly once and their source/patch identity.
> Missing/error/unmeasured data yields “insufficient admission evidence” for the affected comparison, not zero
> time or an empty-set “cannot reach” result. Add self-tests for the N4-built path, a capped ALS predecessor,
> a pre-existing shallow keeper and a missing p95 row.

### R8. Blocking — the Hell 1 analysis fails after restoration of the support list, and on failed calls

**Locations:** T21 steps 2–5 (`:51–81`);
`generator/tests/fixtures/tool-records.js:304–318`;
`generator/js/engine/difficulty.js:460–466`.

Generation is inside `withRequestedLevel`, but analysis runs afterwards. That helper restores the original
support list in `finally`; Hell 1 remains hidden. `SG.difficulty.spec('hell1', model)` then throws
`difficulty.unsupportedLevel` for these real models. Thus the current analysis cannot classify even a successful
request as written.

A captured failed call has no `report`, but step 3 unconditionally calls `classify(report, model)` and reads
`report.techniqueCounts`. It never reaches the advertised `call failed` output class. The failed-call capture
also needs the owned givens/cap data, not the mutable argument shorthand.

**Exact replacement:**

> The score bands are global in rating v3; obtain the analysis min/max with
> `SG.difficulty.spec('hell1', null)`. Continue using the candidate's real model for classification and
> `certifyFloor`; do not change production support lists. Alternatively changing offers is not part of this task.
> At canonical-call entry capture one owned givens array and a per-call cap-record collector. Both success and
> failure records use them.
> Handle a failed call before any report/classification access: emit its `failed` value and cap records, null
> unavailable rating/work/window fields, `band: 'call-failed'` and `floorOutcome: 'not-run:call-failed'`.
> It counts in the failed-call denominator, not as score zero or an ordinary unsolved proof.
> Use `not-run:out-of-band` for an intentionally unexamined floor outside the band, distinct from a verdict that
> the tier is not required. Summary distributions exclude null measurements and report their denominators.
> Add file-only analysis self-tests for a captured throwing call and a successful captured report whose model's
> variant still has Hell 1 hidden. Neither case may abort the block or alter the support list.

### Finding 14: amendment of plan 4.10

**Yes.** SA-Opus should add `fullGrid.retry` and `fullGrid.skipped` to the plan's text table with the exact English
and Vietnamese strings already given in T17b step 5. Use task `T17 (pack T17b)` and add this one-line note:

> Technical elaboration of the already approved S7 retry/skip trace contract (task-pack review 1, finding 14);
> no owner decision or change of search scope is introduced.

The corresponding task/checklist references should then point to the amended table rather than say that the texts
exist only in the pack. This is within the SAs' technical authority and does not reopen Q-IG5-2.

### Small non-blocking cleanups

- T02c should explicitly bind `def = SG.variants.get(variant)` before using `cellCountOf(def)`.
- T20a's limitation should say “after 120 seconds, at the next safe boundary”, not promise “a little after”;
  no such numerical overrun bound was measured. Make the same change in Vietnamese.
- T23 should allow exactly the additions **and removals** named by its publication table, rather than “new rows
  only”, and say its publication fingerprint differs **if** support files changed, not that it necessarily differs.

The remaining corrections require no owner or supervisor question. The separately priced manifests, later
artifact/publication inputs, pool gate and Hell 1 route gate remain in force.

## Re-check 2 — R1–R8 and plan 4.10 (2026-11-27)

**Verdict: changes requested — two remaining blocking handoff issues, R1 and R3.**

I accept the changed forms for deterministic window descriptors, the shared `digTriesFor` rule and construction
measurement at the common `constructGraph` entry. The plan diff is also accepted: it adds exactly the two agreed
English/Vietnamese text rows and the technical-authority note in §4.10, with no change of owner decision or scope.

### Verified inputs and checks

- The 39 pack-author input files contain 37 tasks and total 559,237 bytes. Their fingerprint is
  `3832cd1b79437058a660d34137886e2cf64a69fa8c03eb12fb19a556b79cc5cb`
  under the same sorted-name/NUL/bytes/NUL rule.
- The prior review is 72,816 bytes, SHA-256
  `42ea8c4738cc7d80a1c7d51c6f553908d1235e6ba374c1a19507355515f55cb3`.
- The reviewed plan's SHA-256 is
  `b77b749020718c6cca36d46f516ae143864cf81ea54f7d388b8fa938135d844d`.
  `git diff -- docs/improve-generating/plan.md` contains only the five added lines described above.
- The read-only format/template, scope-conflict and probe-anchor checks pass again: 40 files, 37 tasks,
  37 index entries, no format/template or scope conflicts, 26 probe anchors and zero bad anchors.
- The quick-family arithmetic matches `generator-quick.json`: eight Generator shards, largest measured shard
  228.1 seconds, maximum projection 350, summed projections 910; Player 118.3 measured and 190 projected.
- The named `rotational90` option and chain cap objects exist; the S7 line-number corrections and the
  `classic4Wire()` seed/trace inputs agree with the source.

These are source, specification and file-only checks. No future implementation, generation, suite, timing
campaign or qualification was run. Only this review is being appended.

| Item | Disposition |
|---|---|
| R1 | Window descriptors, source reload selection, execution-option recording and separate quick working folders are corrected. The file-only VERIFY grouping still needs the correction below. |
| R2 | Closed: the reserved rebaseline schema, malformed-form tests, output validation and E0 self-comparison are specified. The diagnostic window has its own validator. |
| R3 | Probe site metadata, explicit-limit reachability and fresh/primed chain identities are corrected. The new boundary-position schema is inconsistent with its consumers; the special-call adapters also need alignment below. |
| R4 | Closed: version-independent mismatch cases, fresh mutation inputs, the supported sixteen-digit fixture and deterministic ceiling stub are specified. |
| R5 | Closed: attempt/callback bindings, deep configuration ownership and the new focused tests are specified. |
| R6 | Closed on the raised issues: one caught validator returns the decoded checkpoint, checks the complete configuration and normalized seeds, and uses the shared ordinal-limit helper. |
| R7 | Closed on the raised issues: both construction paths meet the measured hook; capped predecessors are excluded; the shared keeper predicate is measured; missing data and estimates are explicitly qualified. |
| R8 | Closed: global score-band lookup, failed-call-first handling, owned captures, null-preserving summaries and hidden-level/failed-call self-tests are specified. |
| Plan §4.10 | Accepted. The two texts and note are a technical elaboration of the approved retry/skip behaviour. No owner decision is needed. |

### Remaining R1 — VERIFY families still cannot represent their working folders or an empty selection

**Locations:** T01 step 6 (`:115–119`); T03b step 2 (`:73–78`); checklist 4.5.

Verified: the manifest schema has one `cwd` per family, not per invocation. Yet a single `VERIFY-T04`, for
example, must copy the root-working-folder E0 comparison and the Generator-working-folder hash merge with
their original argv and cwd. One family cannot preserve both working folders under that schema.

Also, T20a/T20b have quick families but no eligible file-only family in T03b's list. The instruction to create
`VERIFY-<task>` for every task then produces an empty family, which T01's validator rejects. The separate
`VERIFY-G` and `VERIFY-P` families are already correct.

**Exact replacement:**

> For each task and each eligible file-only source family F, create a separate family
> `VERIFY-<task>-<F.id>`, retaining F's cwd, conditions, argv and exit codes. Remove the explicitly excluded writer
> invocations first; if none remain, create no verification family for F. Retain the per-invocation bound and
> price the retained invocation subset explicitly; do not copy an aggregate bound that exceeds the retained
> count times its per-invocation bound. Keep `VERIFY-G-<task>` and `VERIFY-P-<task>` unchanged.
> Update the checklist and manifest validator to enumerate these families. Self-tests cover T04's two working
> folders and a quick-only task such as T20a, which has no file-only VERIFY family.

This needs no change to the owner gate or to the already fixed WINDOW commands.

### Remaining R3 — boundary producers and consumers use different state fields

**Locations:** T03a step 2 (`:52–59`); T04 step 1 (`:45–46`); T08 step 1 (`:52–53`).

Verified: T03a now writes `candidates, values`, but both pin scripts still read
`Int32Array.from(position.value)`. That receives undefined under the declared schema and throws before the
first kernel's pin recording can finish.

Two related adapter details remain:

- The fixed blank-Samurai case is now measured as `alsXz`, although its purpose was Sue de Coq's geometry/cadence
  coverage (`core/tests/suites/tech-als.test.js:3291–3379`). The one-call representation must not drop that path.
- The fixed enumerator call has no observer work record: `SG.alsPatterns.enumerate` deliberately publishes none
  (`core/tests/suites/tech-als.test.js:435–449`). Its work must come from the supplied work object, not the
  generic “free run's observer work” rule.

**Exact replacement:**

> Use the singular boundary-position field `value` throughout T03a's schema, preparation and child rebuild,
> matching `SolveState.value` and the existing T04/T08 pin readers. Do not silently support both spellings:
> the schema validator rejects a position with a missing/misnamed array or a wrong length.
> Add a file-only handoff test that serializes a position under this schema and rebuilds it by the same
> state-array conversion used by the pin scripts.
> The fixed `als.samurai-blank` case measures `sueDeCoq`, so its geometry checks are present in preparation.
> Define the enumerator adapter explicitly: retain
> `const work = SG.alsPatterns.createWork(workLimit)`, pass it to `enumerate`, record `work.used` as work and
> the enumeration result's `capHit`, and expect no observer record. Use that adapter for the enumerator's
> free, work-limit and record-limit cases.

No other blocker remains from R1–R8. The original owner approvals and later priced-manifest, artifact,
publication, pool and Hell 1 route gates remain unchanged.

## Re-check 3 — remaining R1 and R3 (2026-11-27)

**Verdict: accept. R1 and R3 are closed; no blocking finding remains from this review.**

Verified within the requested two-item scope:

- **R1:** T03b now creates one `VERIFY-<task>-<source-family>` per eligible file-only source family, retaining
  that family's working folder, condition, command and per-invocation bound. Writer removal happens first;
  empty selections create no family, and retained subsets receive their own aggregate price. The T04 and T20a
  builder tests and the validator check both mixed working folders and quick-only tasks. Checklist 4.5 agrees.
- **R3:** T03a consistently uses `value`, and its new shared `positions.cjs` defines validation and reconstruction.
  Both T04/T08 pin readers use that module; the relative module path is correct from their evidence folders.
  The handoff self-test covers serialization/reconstruction and rejects the old spelling and wrong lengths.
  Blank Samurai measures Sue de Coq. The enumerator adapter retains its work object and reads `work.used`,
  while requiring no observer record. The chain adapters match the registered windows and fallback at
  `core/js/engine/tech-chain.js:833–856`, with preparation explicitly checking adapter/finder parity.
- The read-only checks still report 40 files, 37 tasks and 37 index entries, no format/template or scope
  conflicts, and 26 valid probe anchors. No generation, suite, benchmark or qualification was run.

Input attestation: the 39 pack-author files total 568,509 bytes and have fingerprint
`c62672f97b17a27eba7a09be463819c4635bf36265936d1a75659da18e9754b2`.
The prior 79,933-byte review has SHA-256
`cfa5445017bf4a3bb7d66fa9fcd2add7f59edcda3692001a1ae5a4e02f30cebc`.
Plan §4.10 is unchanged since its accepted amendment; the plan SHA-256 remains
`b77b749020718c6cca36d46f516ae143864cf81ea54f7d388b8fa938135d844d`.

This accepts the task pack's specification, not an implementation or a performance result. The separate manifest
approvals, later artifact/publication inputs, browser handoffs and other recorded gates remain mandatory.
