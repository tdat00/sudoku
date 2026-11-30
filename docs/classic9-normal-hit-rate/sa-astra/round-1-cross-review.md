# SA-Astra cross-review of SA-Opus, round 1

- **[verified] Date:** 2026-11-29. Reviewed `docs\classic9-normal-hit-rate\sa-opus\round-1-analysis.md` and its
  retained scripts/records after completing my independent analysis.
- **Labels:** **[verified]** = checked against source or retained/raw data; **[assumed]** = interpretation,
  recommendation, future outcome or conditional statistical model.
- **Paths:** `A` = `docs\classic9-normal-hit-rate\sa-astra`; `E` =
  `docs\classic9-normal-hit-rate\evidence\sa-astra`; `O` =
  `docs\classic9-normal-hit-rate\evidence\sa-opus`.

## Summary

**[verified]** The diagnosis and Normal results agree, including all 100 candidate output projections and work
counters, all 20 Normal hashes, and all 40 qualification-input outcomes. The drift counts are not contradictory.

**[assumed]** I now support the **measured global `netSwap` candidate**, with owner-approved full requalification,
over my initially scoped recommendation. Three corrections are necessary before accepting a final plan:

1. **[verified]** Opus's proposed touched-units-only helper is **not equivalent** to its measured all-units check:
   real Killer local-search states already violate the nominal unit minimum.
2. **[verified]** The claim that replay wires change only in generator-version metadata is **false**:
   G09's puzzle/rating/log stay equal, but **nine `work` fields change**.
3. **[verified]** Qualification does not test the distinct section 9.1 GP targets. Its gate cannot establish the
   proposed “no GP target regression” criterion.

**[assumed]** Keep Q-OPUS-1 and Q-OPUS-2, with the qualifications below; merge/withdraw standalone Q-ASTRA-1.
These are technical corrections, not a reason to weaken exactness or the 90% gate.

## 1. Agreements, independently checked

### 1.1 Diagnosis and exactness

**[verified]** The 17 misses, scores, clues, attempts, warnings and canonical technique counts agree with my records:
16 shallow Normal results, one Easy result (7043, score 129), all at eight attempts/96 samples. Neither timeout nor
the 1,024-rating cap explains these misses. The 133 proposal-cap and three shallow-cap endings of their 136 local
searches agree. Source: `E\summary.json:37-521`; `O\baseline-diag-7000-7099.json`.

**[verified]** Re-reading `generator\js\engine\digger.js:1799-1824` confirms the defect: the removal's total/unit
floors are tested before the addition of a swap. At the 29/30-clue floor, this removes the swap part of the intended
move set. The exactness rule remains complete canonical proof + requested band + required tier
(`digger.js:1922-1926`; `generator\js\engine\difficulty.js:401-413`).
Neither successful net-swap prototype changes that rule; Opus's `npTier` experiment is a separate, explicitly
semantic alternative and must not be confused with `netSwap`.

**[verified]** Historical outcomes agree: 86/100 at `00647f9f`, 83/100 at `091a44b6`, with the same five losses and
two gains. Opus adds useful earlier evidence: **99/100 at `50eeec5d`**, of which 73 in-band results have nakedPair
as hardest technique. That older acceptance used the band-only rule. I recomputed these counts from
`O\bisect\normal-*.json`, not from its report (`E\cross-check.json`, `history`).

### 1.2 Actual matching results, not just matching totals

**[verified]** `E\cross-check.cjs` recomputes both source-hash conventions: Opus's engine-prefix/LF fingerprint
`7f7cfcac...404c6e` and my full-script-list/CRLF fingerprint `429ef657...ba581b` both match the current files.
Different hash values here do not indicate different engine versions.

The following comparisons are **[verified]** from individual records:

| Comparison | Result |
|---|---|
| Current Normal baseline, my rows vs Opus plain rows | 100/100 agree |
| My scoped prototype vs Opus global `netSwap`, original Normal batch | 100/100 agree |
| Compared fields above | givens digest, exact, score, achieved, clues, attempts, samples, counts, warnings, target at Opus's recorded precision, complete recorded work projection |
| Normal regression inputs | all 20 hashes, scores, exactness and attempts agree |
| Qualification's Normal inputs | all 40 seeds' score, achieved level, attempts, warnings and exact/hit agree |
| Opus extra seeds 7100-7499 | baseline 351/400; candidate 399/400; 49 gains, one loss, seed 7130 |
| Original + extra distinct seeds | 434/500 -> 499/500 |
| Eleven other offered-cell screens | 438/440 -> 439/440; classic6 Hard gains one; Sohei Normal swaps one hit for one miss |

Sources: `E\cross-check.json:13-105`, `otherQualification`; underlying `O\pop-*.json`,
`O\qualification\*.json`, and my original ledgers.

**[verified]** The fixed 520-hash candidate corpus contains every combination/seed once: 26 unique cells,
520 records, 62 changed hashes. The 200 freshly paired baseline records reproduce the saved hashes and show
15 gains in exactness, zero losses. The remaining records' hash identities are checked against the unchanged
fixture, not against an invented second complete baseline run.

### 1.3 Existing contracts

**[verified]** Generator version 3 is the appropriate version boundary, with rating version 3 unchanged.
The previously approved plan explicitly says a later search change needs version 3 and old recipes regenerate
on the current path (`docs\improve-generating\plan.md:432-438`). History v2 stored puzzles restore without
generation (`generator\js\ui\history.js:280-298`); no second old generator is necessary to preserve those snapshots.

**[verified]** Opus's official filtered Normal reference run executed eight tests: **six pass, two fail**:
83 <90 and median 326 ms >=300 ms (`O\gd-normal-reference.json:11-27`). The second failure is a retained timing
result, not a new classification of S-AV14, and must remain visible.

## 2. Patch differences, scope and drift

### 2.1 The actual conditions

All descriptions of current/prototype code in this subsection are **[verified]**.

Let `C` mean the removal-only clue floor fails and `U` mean the removal-only unit minimum fails.

| Path | Before constructing the addition | After constructing the candidate |
|---|---|---|
| Production | skip when `C || U` | no new final-floor test |
| Opus `netSwap` | `floorHit = C || U`; skip only if `floorHit && !(additions && kind >= 0.45)`; remember `netCheck = floorHit` | only for `netCheck`, require an addition, final clue count, and **every unit** of the candidate to meet the minimum |
| Astra `net-swap` | outside classic9 Normal, keep production; inside it, defer the floor check | for every scoped cell candidate, check final clue count and **all** final unit counts |

Sources: `O\probe.cjs:99-144`; `E\measure-v2.cjs:24-57`; `digger.js:1800-1826`.

**[verified]** Opus leaves pure removals on the existing early-check path. Mine constructs a scoped pure-removal
candidate and then rejects the same invalid state, without an extra random draw. A safe removal followed by an
addition cannot worsen floors; a pure addition cannot worsen them either. On Normal states that already meet their
floors, the extra all-unit checks in my prototype are redundant. Neither prototype converts pure removals into
swaps; that is Opus's separate `netSwapAll` option.

**[verified]** This explains the matching Normal results and work, despite different placement of checks. It is not
a proof that the two patches are interchangeable on every variant: mine is inactive there, and the valid-initial-unit
precondition does not hold everywhere (CR-ASTRA-1).

**[verified]** The actual `netSwap` patch does **not** change `isExact`, `requiredOf`, target preference, bands,
weights, attempt/sample counts or cap values. The changing condition is the **proposal feasibility condition**,
not the exactness predicate.

### 2.2 The three drift numbers count different things

**[verified]**

- **64/100** = changed selected puzzles for the original direct Normal seeds 7000-7099; both prototypes give the
  same changed Normal results.
- **18/20** = changed hashes for the separate fixed Normal regression seeds; both prototypes again agree.
- **62/520** = Opus's **global** patch across the whole regression matrix: those same 18 Normal hashes plus
  **44 changes outside classic9 Normal**.

The global changed-cell accounting, recomputed from the individual candidate hashes, is **[verified]**:

| Hash cell | Changed of 20 | Exact before -> after in paired records |
|---|---:|---|
| classic6/hard | 6 | 18 ->20 |
| classic9/easy | 7 | 19 ->20 |
| classic9/normal | 18 | 16 ->20 |
| classic9/expert | 4 | 20 ->20 |
| diagonalX/easy | 7 | 14 ->17 |
| samurai/easy | 2 | 11 ->13 |
| butterfly/normal | 4 | 20 ->20 |
| flower/normal | 2 | 20 ->20 |
| wordoku/normal | 12 | 17 ->20 |
| **Total** | **62** | **15 gains, no losses** |

`E\cross-check.json`, `hashes`; `O\hashes\netswap-a.json`, `netswap-killer-hard.json`,
`baseline-sample.json`, `baseline-changed.json`.

**[assumed]** My scoped design would leave the other 500 hashes unchanged by its inactive branch; I did not measure
all 500. It must not be described as a separately completed 520-hash run. Similarly, no loss among the paired hash
inputs does not mean no loss anywhere: Normal **7130** and Sohei Normal **3899037254** are actual prior-hit losses
in the other measured populations.

## 3. Disagreements and errors requiring correction

### CR-ASTRA-1 — Blocking: the proposed unit-floor helper is not the measured predicate

**Claim reviewed:** Opus analysis `:321-324` says checking only units touched by the removed group is equivalent
to its all-unit prototype because every local-search start state meets the unit minimum.

**[verified] False precondition.** Killer's ordinary dig deliberately overrides `minCluesPerUnit` to **0**
(`generator\js\variants\killer.js:1003-1018`), but the later local search resolves its options again from the outer
specification (`digger.js:1515,1529,2297-2302`). A Killer Expert local search can therefore have
`ctx.minCluesPerUnit = 1` while many units have zero given clues.

**[verified] Live counterexample, G09 / Killer Expert / seed 3514204290:** one locked diagnostic ran baseline and the
literal measured `netSwap` patch. All **8/8 local-search entry states** in both arms had units below the nominal
minimum. In the first such candidate that distinguishes the helpers:

- remove cells **[27, 53]**, add **[37, 43]** (zero-based);
- `minClues = 0`, `minCluesPerUnit = 1`;
- all units touched by removal finish at or above 1;
- **21 untouched units remain below 1**;
- touched-units-only accepts the feasibility check; the measured all-unit predicate refuses it.

This is a predicate counterexample, not a claim that the candidate would pass uniqueness or become the final
puzzle. Full current/candidate givens, units and unit counts are retained in
`E\cross-killer.json:3923-4630`; its compact reconciliation is `E\cross-check.json`, `killerFollowup`.

**[assumed] Required correction:** retain the measured all-unit predicate **at the same `netCheck` boundary**.
A helper may temporarily apply the net deltas to `unitClues`, scan **all** unit counts, then restore them;
it must account for pre-existing violations. Add this negative case to its focused tests.
Do not silently substitute the proposed touched-only optimization or separately repair Killer's policy propagation
under the assumption that the 62-hash evidence still describes that different algorithm.

**[verified] Qualification:** this does not invalidate the measured Normal repair or the global prototype.
It invalidates the asserted equivalence between the prototype and the proposed optimized implementation.

### CR-ASTRA-2 — Blocking: replay wire changes are not provenance-only

**Claims reviewed:** Opus analysis `:238,337-338` and acceptance T4 say the five wire fixtures change only in
`generatorVersion`.

**[verified]** `O\goldens.cjs:68-72` records puzzle and dig-log digests, exactness, score, attempts and warnings.
I confirm equality of all those recorded projections for all 14 requests. It does **not** record the full
`work`, target, full rating/model or the replay analysis. This is input-parity evidence, not the formal golden/wire
check.

**[verified]** The G09 diagnostic's baseline wire is **exactly the saved G09 fixture**. With the measured global
`netSwap` patch, both arms still return the same puzzle, score 809, exact false, and same dig log; both are still
generator version 2 because this is an in-memory search probe. Nevertheless these wire fields change:

| Attempt, 1-based | Full ratings before -> after | Local ratings before -> after | Shallow ratings before -> after |
|---:|---:|---:|---:|
| 5 | 337 ->341 | 69 ->73 | 69 ->73 |
| 7 | 253 ->257 | 41 ->45 | 41 ->45 |
| 8 | 466 ->454 | 198 ->186 | 198 ->186 |

**[verified]** Nine differences are retained at `E\cross-killer.json:7878`; the fixture recorder preserves `work`
and removes only timing data (`generator\tests\replay-fixtures.js:187-198`;
`generator\js\engine\pipeline.js:304-321`). The seed's canonical puzzle and uniqueness remain unchanged.

**[assumed] Required correction:** authorize and review **declared search-work changes as well as version metadata**
in the bounded wire refresh. Do not waive arbitrary differences. Run all five full-wire checks and all fourteen
actual replay-analysis checks on the final implementation; unchanged golden analyses remain a plausible expectation,
not a completed formal gate. Other wires' full-field differences remain unmeasured by this cross-review.

### CR-ASTRA-3 — Blocking validation claim: qualification is not the GP gate

**Claim reviewed:** Opus acceptance B2 (`:370`) proposes that requalification proves no offered cell's p95 exceeds
its section 9.1 target because of the change.

**[verified]** Qualification uses **2/10/30-second** budgets, 40 or 100 requests, jobs=4, and `p95 <= budget`
(`generator\tests\fixtures\qualification-records.js:105-151`). Classic9's qualifying budget is 10 seconds.
The distinct GP table uses **50 runs**, its own targets, and strict `p95 < target`; classic9 Normal's target is
**2627 ms**, not 10000 (`generator\tests\fixtures\perf-helper.js:30-32,68-81,124-145`).
The manual Normal median uses yet another retained rule, 150 ms times the time factor
(`generator\tests\manual\difficulty.test.js:1240-1244,1362-1366`).

**[assumed] Required correction:** B2 should state offer retention under the **unchanged qualification protocol**.
Preserve the retained Normal median check and explicitly scope/price any GP check separately. A full qualification
does not authorize an unpriced 85-cell GP campaign or permit relabelling a GP miss as passed.
No budget or threshold change is needed for this correction.

**[verified] Related limits of the screening evidence:** `O\qual.cjs:49-54` is serial, calls the pipeline without a
request budget, and checks strict exact, approximate warning, uniqueness and solved; it does not perform every
independent qualifier guard. All recorded hits do have the requested achieved level, which I checked file-only.
These are useful input screens, not current jobs=4 qualification records or full invariant sweeps on all variants.

### CR-ASTRA-4 — Correct the sample description and over-generalized rate statements

**[verified]** The condensed “94% singles-only” statement is incorrect. The raw checkpoint counts are:

| Quantity | Count / 4,417 samples |
|---|---:|
| Easy | 4,163 =94.25% |
| Singles as hardest technique | 3,616 =81.87% |
| 29/30 clues | 4,176 =94.54% |
| Easy **and** 29/30 clues | 3,955 =89.54% |
| Singles **and** 29/30 clues | 3,455 =78.22% |

Source: `E\cross-check.json:37-47`, derived directly from `O\baseline-diag-7000-7099.json`.
Opus's detailed table already separates Easy and singles, but its summary also conflates the Easy/floor marginals.
Use the separate counts. “Inert at the floor” should mean removal-bearing moves are initially blocked, not that
all searches can never escape by an accepted addition: the baseline found 17 exact answers through local search.

**[verified]** “Under rating v3 never >=90%” needs **“on the fixed original 7000-7099 batch”**.
My other current cohort is 91/100; the required-tier soak reaches 11/12 and qualification reaches 36/40.
Those are not evidence that the original failure disappeared.

**[verified]** The Wilson arithmetic for 434/500 is correct: **83.55%-89.49%**. The candidate's observed two misses
in 540 inputs are **0.370%**, but even an IID interpretation gives a much wider 95% Wilson interval,
**0.102%-1.340%** for the miss rate (`E\cross-check.json`, `samplingArithmetic`).
**[assumed]** Fixed cohorts and a PRNG justify useful engineering evidence, not an unconditional population
promise of a 0.3%-0.5% residual miss rate or >=99% for every user's request.

**[assumed] Acceptance recommendation:** retain the existing 90% contract and verify the final implementation against
the frozen prototype records, reviewing drift. Treat 499/500 and the score median/technique mix as measured
characterization. Do not silently convert them into a new universal 99% product SLO or redefine Normal with a
255-270 median-score requirement.

### CR-ASTRA-5 — Smaller precision corrections

- **[verified] History:** `git blame -L 1799,1818` attributes the original removal-first block to **`6255b1ff`**
  (2026-10-19), not `f69329c5`; the latter is a valid “already present by” witness. See `E\cross-blame.txt:1-20`.
- **[verified] History:** the `00647f9f` bounded objective returns a numeric score and the pool takes the largest
  value. Tier-first typed guided comparison is part of the later activated policy; it should not be listed as
  already active in the MS05 row of Opus's history table. The word `tierUsed` exists in an old comment, but not
  that runtime return/comparator. `E\cross-check.json`, `history`, records the code checks.
- **[verified] Arithmetic scope:** the naked-pair lower-bound argument in Opus `:69-71` establishes its stated
  180 bound when **E >=24**. It does not by itself prove that condition for every possible classic9 puzzle or
  enumerate the whole possible shallow region. Limit the claim to the derived condition and observed cohorts.
  I did not run a separate counterexample search; this is a missing universal proof, not a measured contrary puzzle.
- **[verified] Screen times:** summing the eleven other cells' retained rounded `row.ms` yields
  **102.353 ->90.441 s**, not precisely 103.0 ->90.6 s. The direction is unchanged. The largest observed cell-total
  increase is diagonalX Normal, **7.33%**; say “about 7%”, not a strict <=7% bound or a p95 guarantee.
- **[verified] Validation cost:** the old qualification JSONs sum to **4,754 rounded seconds /135 cells**, and
  **1,021 /85 offered cells**. Those historical incremental GQ costs check out. Opus's minimal-package estimate
  of about 10 minutes should be reconciled with its phase table's approximately 15 minutes for artifacts plus
  6 minutes for GD. **[assumed]** Price the common GD/hash/wire/golden checks once in the later manifest, then add
  the chosen qualification scope; none of these historical figures is a per-command admission bound.

## 4. Corrections and changes to my own analysis

1. **[assumed] Broader recommendation:** my round-1 recommendation limited activation to classic9 Normal because I
   had not measured broad effects. Opus's now-reconciled 520 hashes, other classic9 batches and eleven offered-cell
   screens materially strengthen the global option. I now recommend **Q-OPUS-1(a)**, conditional on preserving
   the measured all-unit predicate and the owner's validation choice. This avoids adding registry policy solely
   for one cell. My scoped design remains a valid lower-scope option if the owner chooses it.
2. **[verified] Earlier exact-batch evidence added:** Opus's `50eeec5d` record establishes 99/100 on the actual
   original hundred under band-only exactness. My prior qualification-only historical comparison was incomplete,
   not a contradictory measurement.
3. **[verified] Seed loss caveat added:** no loss on my measured hundreds does not imply per-seed dominance.
   The additional Normal corpus loses 7130; Sohei Normal loses 3899037254 while gaining 4150848634.
   Keep both in the joint record rather than summarizing the fix as “no puzzle ever becomes less exact”.
4. **[verified] Formal timing evidence added:** my first report disclosed a descriptive slow median but did not
   run the actual timed assertion. Opus's retained runner result now establishes an actual **326 >=300 ms failure**
   in its execution window. Neither our different raw times nor the candidate's faster probes erase that failure.
5. **[assumed] Artifact expectation revised for global rollout:** my version-only wire expectation applied to an
   inactive Killer branch in the scoped design. It does not carry over to the global design. G09 work drift is now
   measured and must be allowed only through an explicit, reviewed artifact change.
6. **[assumed] Standalone compatibility question withdrawn:** existing approved version/history policy already
   anticipates later search versions. Merge the concrete seed-change disclosure into Q-OPUS-1 instead of asking the
   owner the same compatibility question separately. Preserve `[3]` generation and old snapshot readability unless
   the owner explicitly reopens that policy.

**[verified]** My original analysis and measurements are retained unchanged; this cross-review is the dated
correction record. Prototype repeats from the two architects are verification of matching outputs, not additional
independent seeds for statistical denominators.

## 5. Merged question list

### Kept: Q-OPUS-1 — Owner, scope of activation

**[assumed] Recommended merged wording:** approve the **measured global net-swap correction** under generator
version 3, with rating/exactness/thresholds unchanged, or restrict activation to classic9 Normal?

- **(a), recommended after the technical corrections:** shared routine, all applicable levels/models. Measured
  impact: 62/520 hashes change; 15 paired hash inputs gain exactness and none lose it, but individual losses exist
  in other cohorts. Existing stored puzzles remain unchanged; affected seed-only recipes may regenerate differently.
- **(b):** classic9 Normal only, still generator 3; smaller blast radius, measured 18/20 Normal hashes change.
  Other cells retain the old restriction. Registry policy is possible; it need not be a hard-coded variant if-chain.
- **(c):** decline the engine repair. Definition/threshold alternatives require their own explicit decision;
  neither is adopted by default.

**[verified] Evidence:** matching Normal results and the 62-hash breakdown above; `E\cross-check.json`.
**[assumed] Technical condition, not another owner question:** the final plan must not replace the measured predicate
with the non-equivalent helper described in CR-ASTRA-1.

### Kept: Q-OPUS-2 — Owner, revalidation cost and coverage

**[assumed] Recommend (a) for global activation.** All choices retain the common authorized correctness,
GD, hash, complete-wire and replay-analysis checks; present their separately priced common cost consistently.

- **(a):** full 135-cell jobs=4 qualification; historical incremental reference **79.23 minutes**.
  One complete current-source merged record; newly passing hidden levels still need a separate publication decision.
- **(b):** the 85 currently offered cells; historical incremental reference **17.02 minutes**.
  No complete 135-cell merge and no new hidden-level verdict; disclose that limitation.
- **(c):** no fresh qualification, common checks only. The support list retains historical evidence; do not claim
  its current-source qualification or all-variant GP coverage.
- **Conditional alternative if Q-OPUS-1(b) is chosen:** a focused unchanged classic9/Normal qualifier cell plus
  non-target parity checks is a coherent lower-scope choice. It is not a full matrix refresh and should be stated
  explicitly, rather than forcing an unnecessary 85-cell run or silently dropping the affected cell's gate.

**[verified]** The 135/85 costs are recomputed from the old per-cell records, not estimates of this implementation.
**[assumed]** The final manifest must bound each command below 540 seconds and separately name retained CV6 and any
GP work. Correct CR-ASTRA-3 before presenting this as a performance-coverage decision.

### Withdrawn / added

| ID | Disposition | Reason |
|---|---|---|
| Q-ASTRA-1 | **Withdrawn as a standalone question; merged into Q-OPUS-1** | version-3 seed drift and snapshot compatibility are part of activation; existing policy already uses the current generator for recipes |
| Q-OPUS-1 | **Kept** | global versus scoped rollout changes scope and risk |
| Q-OPUS-2 | **Kept, coverage/cost wording corrected** | qualification extent is an owner cost/risk choice |
| New owner/supervisor question | **None** | the helper and wire counterexamples are technical facts with a precise correction, not an owner waiver or unresolved architectural disagreement |

**[assumed]** I support the direction but **do not yet accept the proposed final-plan text** until CR-ASTRA-1 through
CR-ASTRA-3 are corrected. If either architect wants a different predicate or a new reliability/GP promise, that
different candidate and its cost must be made explicit before task writing.

## 6. Evidence, commands and process

All source reads and computations below are **[verified]**. No production, test, fixture, qualification list,
guide, branch or index was modified.

### File-only reconciliation

```powershell
Set-Location Q:\git\sudoku
node docs\classic9-normal-hit-rate\evidence\sa-astra\cross-check.cjs
```

Outputs: `E\cross-check.json` (per-record agreement, sample counts, population transitions, hash accounting,
golden comparison scope, serial qualification screens, manual result, history, old qualification costs and Killer
follow-up); `E\cross-blame.txt` (read-only `git --no-pager blame -L 1799,1818 -- generator\js\engine\digger.js`).
The script recomputes source fingerprints and reads historical engine objects using `git show`, without running
them. One early console-only schema inspection incorrectly assumed `results` was an array; it was corrected to
`results.tests`. That call ran no engine and wrote no evidence.

### One bounded engine follow-up

```powershell
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
Invoke-Dv3Node -Task 'S-AV14-astra-cross-killer-G09' -NodeArgs @(
  'docs\classic9-normal-hit-rate\evidence\sa-astra\cross-killer.cjs'
) 6>&1 | Tee-Object -Append -FilePath docs\classic9-normal-hit-rate\evidence\sa-astra\runs.txt
```

**[verified]** **55.373 s, exit 0** (`E\runs.txt:11`). Two sequential arms of the same G09 request, ordinary current
engine and the literal Opus `netSwap` text patch; hidden-level enablement is in memory only. Per-arm guard 150 s;
the second arm is admitted only within 240 s elapsed, keeping the planned whole below 540 s. Observers record unit
counts/predicate disagreement without changing draws or solver calls. Full wires and exact field differences are
retained in `E\cross-killer.json`; script and peer-patch hashes are recorded there. This is a functional diagnostic,
not a new performance benchmark, qualifier run or fixture update.

### Independence disclosure

**[verified]** My own independent analysis existed before I opened Opus's report or files. Opus discloses a prior
filename listing and three later search-result lines from my report after its main measurements. Keep that
qualification in the joint process record rather than claiming perfect blinding. The cross-reconciliation independently
verifies the retained numeric results and matching Normal candidates; it does not erase the disclosure.
