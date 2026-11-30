# classic9 Normal hit rate (S-AV14): joint report

- **Status:** joint draft, round 1. Drafted by SA-Opus, revised after SA-Astra's draft review
  ([round-1-draft-review](sa-astra/round-1-draft-review.md), R1-R6 and M1-M3; response in
  [round-1-draft-response](sa-opus/round-1-draft-response.md)); final when both have replied "accept".
- **Request:** [request.md](request.md) (owner tdat00, 2026-11-29): "phân tích và tìm hướng sửa classic9 Normal 83/100
  (S-AV14)", that is, analyse and find a way to fix classic9 Normal 83/100. The progress reports to Discord are the
  orchestrator's.
- **Repository:** branch `fix/classic9-normal-hit-rate`, base `78153fcb` (main), request commit `ff78fc07`. The
  generation sources are unchanged since `21821238` (PR #3): `git diff --stat 21821238 78153fcb -- generator/js core/js`
  is empty.
- **Ground rules kept:** no production code, test, fixture, qualification list or guide was edited; every engine
  variation was applied in memory by scratch scripts; every engine run went through the timing lock helper
  (SA-Opus 62 commands, 1,821 s; SA-Astra 11 commands, 476 s; none near the 540 s limit).
- **Sources:** SA-Opus [round-1-analysis](sa-opus/round-1-analysis.md) and
  [round-1-cross-review](sa-opus/round-1-cross-review.md); SA-Astra [round-1-analysis](sa-astra/round-1-analysis.md)
  and [round-1-cross-review](sa-astra/round-1-cross-review.md).
  `O` = `evidence/sa-opus/`, `E` = `evidence/sa-astra/`.
- **Labels:** **[V]** verified (code read, retained record or run), **[A]** assumed (interpretation, proposal,
  projection).

## Summary

- **What fails [V].** The heavy assertion `generator/tests/manual/difficulty.test.js:1270-1273` counts 83 exact
  puzzles of 100 (seeds 7000-7099; it needs 90). All 17 misses used 8 of 8 attempts (96 dig samples); no time limit is
  involved. 16 are *shallow*: rated Normal (204-233) but their hardest step is a naked pair, an Easy technique. One,
  7043, is an Easy fallback (129).
- **Why [V].** Two effects compound. (1) The dig usually stops at the 29-30-clue floor of Normal without needing a
  Normal technique: of 4,417 dig samples 94.25 % are Easy, 94.54 % have 29-30 clues (89.54 % both) and 1.5 % are
  exact. (2) The local search that should rescue an attempt cannot swap at the floor: `runLocalSearch` checks the clue
  floor and the unit minimum on a swap's removal *before* its addition is counted
  (`generator/js/engine/digger.js:1802-1808`, present since `6255b1ff`), so only single-group additions remain. 315 of
  338 local searches end at the 32,768-proposal cap, 259 of them after exactly 26 ratings (the 26 possible additions at
  29-30 clues).
- **A property of the level [V].** Same call, other seeds: 351/400 (7100-7499) and 91/100 (8000-8099); pooled with
  the batch 525/600 = 87.5 % (Wilson 95 %: 84.6-89.9 %). The final qualification offers Normal at exactly its 36/40
  threshold. On the fixed batch the 90 % line was never met under the required-tier rule: 86 at `00647f9f` (MS05),
  83 since `091a44b6` (MS06c2) with today's very puzzles; it was 99/100 under rating v2's band-only rule (`50eeec5d`).
- **Fix [V as a prototype, A as production code].** Check the floors of a swap on its final candidate: net clue count
  at least `minClues` and **every** unit of the candidate at least `minCluesPerUnit`, at the point where today's code
  refuses the swap; nothing else changes. Two independent prototypes return identical puzzles and work on the batch.
  Generator version 3; rating version 3, exactness, tiers, bands, weights, clue floors, attempts, caps and the 90 %
  threshold stay as they are.
- **Measured effect, in memory [V].** Batch 83 -> **100**/100 (median 331 -> 126 ms); 7100-7499 351 -> 399/400 (one
  loss, 7130); 8000-8099 91 -> 100/100; qualification inputs 36 -> 39/40; classic9 Easy 97 -> 100, the other classic9
  levels unchanged; no invariant failure on any checked puzzle. Elsewhere: 62 of the 520 pinned regression puzzles
  change (18 in classic9/normal, 44 in eight other combinations; +15 exact, none lost among them); the 14 replay-golden
  requests keep their puzzle and dig log; wire fixture G09 changes 9 `work` counters, G10-G13 none; 11 offered cells
  screened with their qualification inputs: hits 438 -> 439, time 102.4 -> 90.4 s.
- **Compatibility [V/A].** A search change needs generator version 3 (`docs/improve-generating/plan.md:437-438`). Only
  version 3 generates; version-2 stored history puzzles, exports and wires stay readable; seed-only links and history
  recipes of affected cells may give another puzzle; version-2 cache entries are not served. The regression fixture and
  the wire fixtures change only through the approved recorders, with every changed key explained.
- **Open.** Two owner decisions, [Q-c9n-1](#q-c9n-1-owner-activation-scope-of-the-fix) (activation scope) and
  [Q-c9n-2](#q-c9n-2-owner-validation-coverage-and-cost) (validation coverage and cost); both SAs recommend the global
  fix with a full requalification. Both were answered (a, a) on 2026-11-29 (section 9). No disagreement between the
  SAs is open. Named open items are in section 6 and in the plan.

## 1. Request, users and constraints

- **Goal [A].** Make a classic9 Normal request reliably return a puzzle that is rated Normal *and needs a Normal
  technique*, without weakening exactness, uniqueness, soundness or the honest fallback, and close S-AV14 (the
  retained failure since MS05r6b; kept as a recorded finding by `2b5bc354`).
- **Users [V].** classic9 Normal is the Generator's default request (`generator/js/ui/store.js:36-37`,
  `generator/js/engine/pipeline.js:25`); links and history recipes of classic9 Normal; indirectly Player users of
  exported puzzles. The Player does not load `digger.js`.
- **Constraints [V].** Level definitions (bands, weights, clue floors, tiers) and test thresholds are owner decisions;
  a seed is deterministic and machine-independent; a search change needs a new generator version; CI runs the quick
  tier only, heavy suites, hashes, qualification and GP run under owner-approved manifests (`AGENTS.md`;
  `tasks/improve-generating-v5/check-list.md` 4.4-4.5).

## 2. Current behaviour

### 2.1 Normal on classic9 [V]

| Item | Value | Source |
|---|---|---|
| Band, clue floor, unit minimum | [180, 400), 29, 1 | `generator/js/engine/difficulty.js:131` |
| Floor (Easy's allowed set) | nakedSingle, hiddenSingleBox, hiddenSingleLine, pointing, boxLine, nakedPair | `difficulty.js:348-370`; `spec` in every probe record |
| Tier | hiddenPair, nakedTriple, hiddenTriple, nakedQuad, hiddenQuad | same |
| Exact | complete canonical proof, score in the band, a tier technique used | `digger.js:1922-1926`; `difficulty.js:405-414` |
| Shallow | complete proof in the band, no tier technique; quality 0.5 | `digger.js:1914-1916, 1929-1938` |
| Attempts, samples, caps | 8 attempts of 12 samples; 1,024 ratings and 32,768 proposals per attempt; 256 ratings after the first shallow state | `digger.js:696-704, 718-719, 738` |

Score arithmetic (`difficulty.js:5-12, 257-295`): with a naked pair as the hardest step, P = 120 and R >= 0.25 P = 30,
and V = 80 E / (E + 40) >= 30 once E >= 24 (at most 57 clues). So a puzzle of at most 57 clues whose hardest step is
a naked pair scores at least 180. When its score is also below 400, it is in Normal's band but not exact Normal. All
16 measured shallow misses satisfy both bounds. (The bound is stated for E >= 24 and for the observed cohorts, not as
an enumeration of every possible shallow puzzle.)

### 2.2 The generation path and the defect [V]

- A sample digs randomly with the bounded technique oracle down to `round(0.47 x 81) = 38` clues
  (`digger.js:674, 1002`), then the guided stage removes the group that suits the sample's target best down to the
  floor (`digGuidedSteps`, `digger.js:862-953`). An attempt without an exact sample runs one local search from its
  closest candidate (`digger.js:2291-2306`).
- The local search proposes a removal (`kind < 0.45`), a swap (`0.45 <= kind < 0.9`: removal plus addition) or an
  addition (`digger.js:1800-1821`). The clue floor and the unit minimum are checked on the removal alone, before the
  addition is drawn (`digger.js:1802-1808`), so a swap whose removal crosses a floor is skipped whole. At 29 or 30
  clues every removal crosses the floor (30 - 2 < 29); the only surviving moves are the 26 single-group additions
  (at 30 clues 25 empty pairs and the empty centre, at 29 clues 26 empty pairs). Each is rated once (memo,
  `digger.js:1767-1772, 1823-1826`); the rest of the 32,768 proposals are skipped removals and memo repeats. An
  accepted addition can still lead somewhere (17 of the 338 searches found an exact state), but removal-bearing moves
  are blocked.
- The documented move set is "removal, swap of a full group for an empty one, addition" with the floors "kept"
  (`digger.js:1647, 1654`; `generator/design.md:807`). The block was written in `6255b1ff` (2026-10-19, `git blame`,
  `E/cross-blame.txt`) and was harmless while a shallow result counted as a hit; it became decisive when rating v3
  required the tier (MS05). Both SAs read it as a latent defect, not an intended rule.

### 2.3 The 17 misses [V]

Same 17 seeds, scores, clues and technique counts in both baselines (`O/baseline-plain-7000-7099.json`,
`O/baseline-diag-7000-7099.json`, `E/baseline-7000-7099.json`; 100 of 100 puzzles identical). Every miss: 8 attempts,
96 samples, warnings `difficulty.approximate` and (the 16 shallow ones) `difficulty.shallow`; none hit the rating cap
(largest attempt 268 ratings) or a time limit. "ms" is the plain call (`O/baseline-plain`), taken in the conditions of
the official batch run. "Local searches" lists how the eight searches ended and how many proposal-capped ones made
exactly 26 ratings. "With the fix" is identical in both prototypes (`O/netswap-check-7000-7099.json`,
`E/net-swap-70*.json`).

| Seed | Class | Score | Clues | Hardest (uses) | ms | Samples exact / shallow / Easy | Local searches | With the fix |
|---:|---|---:|---:|---|---:|---|---|---|
| 7001 | shallow | 215 | 29 | nakedPair (1) | 961 | 0 / 4 / 92 | proposals 7, shallow 1 (6 x 26) | exact 278, attempt 6 |
| 7009 | shallow | 229 | 30 | nakedPair (2) | 959 | 0 / 4 / 92 | proposals 8 (7 x 26) | exact 273, attempt 4 |
| 7010 | shallow | 214 | 30 | nakedPair (1) | 776 | 0 / 2 / 94 | proposals 8 (8 x 26) | exact 277, attempt 2 |
| 7013 | shallow | 233 | 30 | nakedPair (2) | 630 | 0 / 1 / 95 | proposals 7, shallow 1 (6 x 26) | exact 267, attempt 3 |
| 7043 | below band (Easy) | 129 | 30 | boxLine (3) | 519 | 0 / 0 / 96 | proposals 8 (8 x 26) | exact 260, attempt 5 |
| 7053 | shallow | 204 | 30 | nakedPair (1) | 865 | 0 / 3 / 93 | proposals 8 (5 x 26) | exact 252, attempt 3 |
| 7055 | shallow | 215 | 29 | nakedPair (1) | 1355 | 0 / 7 / 89 | proposals 8 (5 x 26) | exact 264, attempt 4 |
| 7059 | shallow | 214 | 31 | nakedPair (1) | 1403 | 0 / 7 / 89 | proposals 8 (6 x 26) | exact 275, attempt 1 |
| 7061 | shallow | 214 | 30 | nakedPair (1) | 912 | 0 / 3 / 93 | proposals 8 (6 x 26) | exact 270, attempt 1 |
| 7069 | shallow | 223 | 29 | nakedPair (1) | 1061 | 0 / 5 / 91 | proposals 8 (7 x 26) | exact 247, attempt 2 |
| 7076 | shallow | 214 | 30 | nakedPair (1) | 1141 | 0 / 4 / 92 | proposals 8 (5 x 26) | exact 272, attempt 4 |
| 7080 | shallow | 224 | 30 | nakedPair (1) | 951 | 0 / 2 / 94 | proposals 8 (4 x 26) | exact 258, attempt 1 |
| 7081 | shallow | 219 | 30 | nakedPair (1) | 931 | 0 / 4 / 92 | proposals 8 (5 x 26) | exact 293, attempt 2 |
| 7082 | shallow | 209 | 30 | nakedPair (1) | 1115 | 0 / 5 / 91 | proposals 8 (6 x 26) | exact 236, attempt 4 |
| 7087 | shallow | 214 | 30 | nakedPair (1) | 1159 | 0 / 7 / 89 | proposals 7, shallow 1 (6 x 26) | exact 255, attempt 1 |
| 7092 | shallow | 216 | 30 | nakedPair (1) | 1101 | 0 / 5 / 91 | proposals 8 (7 x 26) | exact 252, attempt 3 |
| 7099 | shallow | 209 | 30 | nakedPair (1) | 1293 | 0 / 5 / 91 | proposals 8 (7 x 26) | exact 290, attempt 2 |

The floor certificate `certifyFloor` confirms all 16 shallow ones (the floor techniques solve them; derived and
reference requiredness agree). SA-Astra's negative diagnostic `E/swap-witness.json` shows that no single equal-sized
swap of the final fallback of 7043, 7001 or 7009 is exact: the fix works through search paths, not through one swap of
the returned puzzle.

### 2.4 Where the work goes, whole batch [V]

From `O/baseline-diag-7000-7099.json` (`O/analyze-baseline.txt`, `O/local-count.cjs`) and `E/cross-check.json`:

| Quantity | Value |
|---|---|
| Attempts; successful | 404; 83 (20.5 % per attempt, so 8 attempts give 1 - 0.795^8 = 84 %) |
| Dig samples by outcome | 4,417: Easy 4,163 (94.25 %), shallow 188 (4.3 %), exact 66 (1.5 %) |
| Samples by clues | 29-30 clues 4,176 (94.54 %); Easy and 29-30 clues 3,955 (89.54 %) |
| Hardest step of the samples | singles only 3,616 (81.87 %); singles only and 29-30 clues 3,455 (78.22 %) |
| Local searches | 338: exact 17, proposal cap 315 (259 with exactly 26 ratings), shallow allowance 6 |
| Exact results found by | a dig sample 66, the local search's keeper 17 |
| Full ratings; proposals | 18,260; 10,333,488 |

The shallow allowance is not the limit: with `SHALLOW_SEARCH_RATINGS = Infinity` the batch stays at 83
(`O/alternatives/allowance-inf-7000-7099.json`).

### 2.5 Populations [V]

| Population (classic9 Normal) | Exact | Record |
|---|---:|---|
| Batch, `SG.rng.create(7000 + i)` | 83 / 100 | `O/gd-normal-reference.json` (the heavy batch itself), `O/baseline-plain-7000-7099.json`, `E/baseline-7000-7099.json` |
| Same call, 7100-7499 | 351 / 400 (48 shallow, 1 Easy) | `O/pop-baseline-7100-7499.json` |
| Same call, 8000-8099 | 91 / 100 (8 shallow, 1 Easy) | `E/baseline-8000-8099.json` |
| Pooled direct seeds | 525 / 600 = 87.5 % (Wilson 95 %: 84.6-89.9 %) | the three records |
| Qualification inputs (base 20260601), MS07e, MS18c, v5 T22b, replayed here | 36 / 40 (shallow 215, 243, 214, 239) | `O/qualification/classic9-normal-baseline.json`; `generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/classic9-normal.json` |
| Soak cell, base 20260101, 12 requests | 10/12 (MS06a), 11/12 (MS06d, MS18a), 10-11/12 (MS18b) | `docs/difficulty-v3/target-scope-2026-11-14.md:322, 804` |

The level's rate is about 87 %; 91/100 and 36/40 cohorts show the variation between populations, not a solved
problem. The qualification seeds are fixed, so the unchanged engine reproduces 36/40; but any change that reshuffles
these requests is a fresh draw, and at a rate of 0.87 the protocol would keep Normal offered with probability about
0.45 (binomial arithmetic on the protocol of `qualification-records.js:35-45`) [A: an independence model].

### 2.6 History [V]

Bisects with sources read by `git show` into memory (`O/bisect/*.json`, `E/history-compare.json`):

| Commit | Step | Exact / 100 | Note |
|---|---|---:|---|
| `50eeec5d` | MS01, rating v2 exactness (rated in the band) | 99 | 73 of the 99 in-band puzzles have a naked pair as hardest step: shallow under rating v3 |
| `00647f9f` | MS05: required exactness (exact needs the tier), shallow candidates no longer end the search, the local-search allowance | 86 | the guided objective still returned a numeric score, the largest won; equals MS05r6b's 86 |
| `091a44b6` | MS06c2: the target policy and the typed tier-first objective activated | 83 | lost 7009, 7010, 7053, 7059, 7092; gained 7035, 7057; 35 puzzles differ from MS05 |
| `1ee14fcf`, `78153fcb` | MS07b, today | 83 | the same 100 puzzles as at MS06c2 |

The same target activation moved the soak cell the other way (10 -> 11 of 12); nothing since MS06c2 has changed the
batch.

### 2.7 What a user gets today [V]

About one default request in eight returns a valid, unique puzzle labelled Normal by its score that the Easy
techniques solve, with the yellow alert ("The generator could not hit the requested level exactly ..." and "... does not
need a technique from the Normal tier."), one "Retry with a different seed" button
(`generator/js/ui/result-view.js:1-10, 26-31`; `locale.en.js:737-743`) and the slowest generation of the cell
(8 attempts, 0.5-1.4 s in Node); rarely an Easy puzzle. The official heavy batch also failed its median-time check on
the base source, 326 ms against 300 ms (150 ms times the time factor 2), on a shared host-active machine
(`O/gd-normal-reference.json`); it passed at MS18e.

## 3. The fix

### 3.1 The predicate [V as measured]

In `runLocalSearch`, keep the draws as they are (`kind`, the removed group, the added group). Let `C` be "the removal
alone crosses the clue floor" and `U` "the removal alone leaves a unit it touches below the unit minimum".

- A pure removal (`kind < 0.45`) with `C || U`: skipped, as today.
- A swap draw (`additions && 0.45 <= kind < 0.9`) with `C || U`: no longer skipped at that point; its addition is drawn
  as today (`rng.int(empty.length)`) and the candidate is kept for checking only if an addition exists,
  `clues - |removed| + |added| >= minClues`, and **every unit of the model** holds at least `minCluesPerUnit` clues in
  the candidate. Otherwise it is skipped (`stats.skipped`), before the memo, the uniqueness check, the rating, the
  keeper and any checkpoint.
- Every other move is unchanged. Sign moves and searches whose entry model has inequalities keep their existing
  no-addition path (`additions === false`, `digger.js:1765`); this is a model condition, not a variant-ID exception.

Random draws are identical to today except one `rng.int` for a swap draw that crosses a floor; the run stays
deterministic. `isExact`, `requiredOf`, the target policy, bands, weights, attempts, samples and caps are untouched:
the change is a proposal-feasibility condition, not an exactness rule.

### 3.2 Why every unit, not only the touched ones [V]

The equivalence "touched units = every unit" holds only when the state already meets the unit minimum everywhere, and
that is false for Killer: Killer's dig uses `minCluesPerUnit: 0` (`generator/js/variants/killer.js:1003-1018`), but the
local search resolves the minimum again from the level's spec (`digger.js:1515, 1529, 2297-2302`), so a Killer Expert
search runs with a minimum of 1 on states where many units hold no clue. On G09 (Killer Expert, seed 3514204290) all 8
search entry states violate it; in the first distinguishing candidate (remove cells 27 and 53, add 37 and 43, 21
untouched units below 1) a touched-units check would accept and the measured all-units check refuses
(`E/cross-killer.json`, `E/cross-check.json` `killerFollowup`). With the all-units predicate a Killer search therefore
keeps refusing such swaps, as today, but spends one extra draw on each, which is why G09's work counters move (4.3).
The plan implements exactly the measured predicate; a touched-units optimisation would be a different, unmeasured
algorithm.

### 3.3 Two independent prototypes, one behaviour [V]

SA-Opus `netSwap` (`O/probe.cjs`, `swapReplacement`) keeps today's pre-check and adds the net check for crossing
swaps, in every cell; SA-Astra `net-swap` (`E/measure-v2.cjs:24-57`) drops the pre-check inside classic9 Normal and
checks every non-sign candidate once on its final state. On classic9 Normal they make the same decisions with the same
draws: on 7000-7099 both give the same 100 puzzles, attempts, full ratings (18,260 -> 22,692) and proposals
(10,333,488 -> 2,625,660), and the same 20 regression hashes and 40 qualification outcomes (`E/cross-check.json`).
Elsewhere only `netSwap` was active, so the global measurements below are `netSwap`'s.

## 4. Measured effects (in memory, not yet production)

### 4.1 classic9 Normal [V]

| Population | Before | With the fix | Records |
|---|---:|---:|---|
| Batch 7000-7099 | 83 | **100** | `O/netswap-check-7000-7099.json` (invariant checks), `E/net-swap-70*.json` |
| 7100-7499 | 351 | 399 (49 gains; lost 7130: exact 246 at attempt 7 -> shallow 208) | `O/pop-netswap-7100-7499.json` |
| 8000-8099 | 91 | 100 (none lost) | `E/net-swap-8000-8099.json` |
| Qualification inputs | 36 / 40 | 39 / 40 (remaining: index 13, seed 3579566116, shallow 218) | `O/qualification/classic9-normal-netswap.json`, `E/net-swap-qualification40.json` |
| Regression corpus, 20 seeds | 16 / 20 | 20 / 20 (18 hashes change, seeds 610 and 4181 do not) | `O/hashes/`, `E/net-swap-regression20.json` |

Work on the batch: attempts 404 -> 186, local searches 338 -> 154, proposal-cap endings 315 -> 77, full ratings
18,260 -> 22,692, proposals 10,333,488 -> 2,625,660; per-attempt success 20.5 % -> 53.8 %; exact results found by the
local search 17 -> 68. Over the 640 measured requests with the fix (batch, 7100-7499, 8000-8099, qualification inputs)
2 miss (0.31 %; read as independent draws, a Wilson 95 % interval of 0.09-1.13 %). These characterise fixed cohorts;
they are not a new service level: the gate stays the 90 % batch.

Times: the plain call on the batch goes from 41.9 s (median 331 ms, p95 1,115 ms) to 22.9 s (median 126 ms, p95 776 ms)
next to the official run (41.5 s, median 326 ms). SA-Astra's windows were slower for identical puzzles and work
(baseline 86.6 s, median 680 ms; candidate 33.6 s, median 210 ms), a machine-condition difference; the direction
agrees. On 7100-7499: median 309 -> 139 ms, p95 916 -> 806 ms, maximum 1,325 -> 1,897 ms (the loss 7130).

The exact puzzles keep their character (500 requests, `O/`): score p10/p50/p90 241/262/304 -> 243/263/301, hidden pair
the hardest step of 84 % -> 87 %, mean clues 30.7 -> 30.2.

### 4.2 Other classic9 levels [V]

`O/levels/*-7000-7099.json`, 100 requests each, invariant checks on every puzzle:

| Level | Exact before -> after | Puzzles changed | Times |
|---|---|---:|---|
| Very Easy | 100 -> 100 | 0 | equal |
| Easy | **97 -> 100** | 32 | median 202 -> 38 ms, total 33.1 -> 21.7 s |
| Hard | 100 -> 100 | 1 | equal |
| Expert | 100 -> 100 | 11 | p95 476 -> 374 ms |
| Master | 100 -> 100 | 0 | equal |
| Nightmare | 100 -> 100 | 0 | 62.7 -> 64.0 s |

### 4.3 Other variants [V]

**Regression corpus** (26 combinations x 20 seeds; `O/hashes/netswap-a.json`, `netswap-killer-hard.json`; the loader
reproduces the fixture: 0 of 100 baseline records differ, `O/hashes/baseline-sample.json`; reconciled in
`E/cross-check.json`):

| Combination | Hashes changed / 20 | Exact before -> after (paired records) | Offered |
|---|---:|---|---|
| classic6/hard | 6 | 18 -> 20 | yes |
| classic9/easy | 7 | 19 -> 20 | yes |
| classic9/normal | 18 | 16 -> 20 | yes |
| classic9/expert | 4 | 20 -> 20 | yes |
| diagonalX/easy | 7 | 14 -> 17 | no |
| samurai/easy | 2 | 11 -> 13 | no |
| butterfly/normal | 4 | 20 -> 20 | yes |
| flower/normal | 2 | 20 -> 20 | yes |
| wordoku/normal | 12 | 17 -> 20 | no |
| the other 17 combinations (Killer and Greater-Than included) | 0 | unchanged | |
| **Total** | **62 / 520** | +15 exact, none lost (200 paired records) | |

No loss among the paired records does not mean no loss anywhere: classic9 Normal 7130 and Sohei Normal seed
3899037254 (qualification index 29) lose exactness in other populations, while gaining more.

**Offered cells screened** with their 40 qualification inputs, serial, through the pipeline (`O/qualification/*`;
not a jobs-4 qualification and not every qualifier guard, `E/cross-check.json`): hits 438 -> 439 (classic6/hard
39 -> 40; sohei/normal 39 -> 39 with one gain and one loss), summed time 102.4 -> 90.4 s; the largest cell increase is
diagonalX/normal, 1.71 -> 1.83 s (about 7 %). Indicative p95 of these 40 serial requests, against the §9.1 targets:
diagonalX/normal 166 -> 178 ms (target 200, already close before the change), classic9/normal 865 -> 986 ms (2,627),
classic6/hard 268 -> 268 ms (350); every other screened cell far below its target. This is not the GP protocol (4.5).

**Replay artefacts.** Golden requests G01-G14: puzzle and dig-log digests, exactness, score, attempts and warnings
identical (`O/goldens/`); this is input parity, not the formal replay-analysis check. Wire fixtures G09-G13, compared
field by field with `tests/fixtures/replay-wire.js` as the recorder builds them (`O/wires/`; baseline 0 differences in
all five): with the fix only **G09** differs, in 9 `work` counters (attempts 5, 7, 8: full, local and shallow ratings,
337 -> 341, 253 -> 257, 466 -> 454), same puzzle, rating and dig log; G10-G13 identical. SA-Astra measured the same 9
fields (`E/cross-killer.json`). With generator version 3 the version fields of all five wires change as well.

### 4.4 Limits of the evidence [V]

The fix is a validated prototype, not production code. The screens are serial and partial; no heavy suite other than
the reference batch, no `soak.js`, `perf.js` or `qualify.js`, no hash update and no replay recorder ran. The GP
targets of §9.1 (50 runs, strict `p95 < target`, `generator/tests/perf.js:120, 503`; targets
`generator/tests/fixtures/perf-helper.js:32, 67-83`) were not measured: the qualification uses its own budgets
(2/10/30 s, `qualification-records.js:105-109`) and cannot establish GP compliance. Timings are single shared-machine
observations.

## 5. Options considered

| Option | Normal exact (batch) | Median / p95 / max ms | Definition change | Joint view |
|---|---:|---|---|---|
| **Final-state floors for swaps, every cell** | **100** | 126 / 776 / 1,201 | no | **recommended** |
| The same, classic9 Normal only (variant opt-in) | 100 | the same on Normal | no | valid lower-scope option; leaves the defect elsewhere (Q-c9n-1 (b)) |
| The same, and pure removals at the floor become swaps | 100 | 201 / 887 / 1,709 | no | slower, more drift; not adopted |
| 16 attempts | 98 | 344 / 1,564 / 2,148 | user-visible default | hides the defect; not adopted |
| 24 samples per grid | 97 | 232 / 1,107 / 1,641 | no | not the cause; not adopted |
| No shallow allowance | 83 | 302 / 1,129 / 1,386 | no | no effect |
| Guided stage from 60 % clues | 91 | 306 / 1,180 / 1,554 | no | weaker, global; not adopted |
| Normal clue floor 29 -> 27 | 98 | 172 / 864 / 1,447 | **yes (owner)** | not needed |
| Naked pair counts for Normal | 99 | 33 / 227 / 535 | **yes (owner)** | changes what Normal means; not recommended |
| Lower the threshold, or keep the finding | 83 | unchanged | **test (owner)** | fixes nothing for users |

Sources: `O/alternatives/*.json`, `O/comparisons.txt`; `E/attempts16-original-misses.json` (15 of 17 recover, 7043
and 7076 stay shallow).

## 6. Compatibility and what remains open

- **Version [V/A].** `SG.pipeline.GENERATOR_VERSION` 2 -> 3 and `SUPPORTED_GENERATOR_VERSIONS` `[3]`
  (`pipeline.js:30-31`), as the approved improve-generating policy foresees; no version-2 generation branch.
  `fromWire` keeps reading any recorded version (`pipeline.js:412-444`); the cache key holds the generator version
  (`generator/js/ui/cache.js:132-135`); stored history puzzles restore without generating
  (`generator/js/ui/history.js:285`).
- **Artefacts [V].** Regression fixture: 62 keys expected to change (4.3), refreshed by the approved recorder with a
  change report; the quick smoke test's seed-1 record changes only for classic9/normal (`smoke.test.js:16-19, 68-76`).
  Wires: G09 work counters plus the version fields of G09-G13. Goldens: expected unchanged, to be confirmed by the
  formal check. `player/js/ui/help-examples.js` holds puzzle snapshots and does not change.
- **Not changed [V].** Killer's local search keeps resolving the unit minimum from the spec (3.2); fixing that is a
  separate, unmeasured change.
- **Named open items** (the plan carries them): GP measurement scope (part of Q-c9n-2); hidden levels that may now
  qualify (wordoku/normal is a candidate) need a separate publication decision; residual Normal misses (2 in 640) stay
  honest fallbacks; the manual median-time check stays machine-dependent; pure removals at the floor are still skipped;
  the shallow region of classic9 Normal (naked-pair puzzles score at least 180) is a calibration observation for a later
  rating review.

## 7. Process and independence [V]

Each SA wrote its round-1 analysis before reading the other's. SA-Opus disclosed that a directory listing showed
SA-Astra's evidence *file names* before its measurements, and that a later search returned three lines of SA-Astra's
analysis after its prototype measurements; SA-Astra opened none of SA-Opus's files before finishing its analysis. The
cross-reviews reconciled the records themselves, not the reports. Corrections accepted in the cross-reviews: the
unit-minimum helper (3.2), the G09 wire (4.3), qualification is not GP (4.4), the sample statistics (2.4), the
history row of MS05 (2.6), the origin commit `6255b1ff` (2.2), the scope of the naked-pair bound (2.1), the screen
times (4.3), the population wording (2.5) and the pooled rate.

## 8. Evidence index

| Folder | Main records |
|---|---|
| `evidence/sa-opus/` | `probe.cjs` (loader, in-memory patches, `--diag`, `--check`), `gd-normal-reference.json` (the heavy batch), `baseline-*`, `netswap-*`, `pop-*`, `levels/`, `alternatives/`, `hashes/`, `goldens/`, `wires/`, `qualification/`, `bisect/`, `miss-table.md`, `analyze-baseline.txt`, `comparisons.txt`, `runs.txt` |
| `evidence/sa-astra/` | `measure*.cjs` (loader and scoped patch), `baseline-7000-7099.json`, `baseline-8000-8099.json`, `net-swap-*.json` (`net-swap-qualification40.json`: the 40 qualification inputs with givens and work), `swap-witness.json`, `attempts16-original-misses.json`, `history-compare.json`, `cross-check.cjs` and `cross-check.json` (record-level reconciliation and its field projections), `cross-killer.json` (G09 and the unit-minimum counterexample), `cross-blame.txt`, `draft-check.json` (file-only checks of the drafts), `summary.json`, `runs.txt` |

## 9. Owner questions

The orchestrator copies this section into `clarifications.md`. Withdrawn earlier IDs: Q-OPUS-1 and Q-ASTRA-1 (merged
into Q-c9n-1), Q-OPUS-2 (became Q-c9n-2). No supervisor question: the SAs agree on cause, predicate, version and
recommendations.

**Answered (2026-11-29).** The owner answered both questions on Discord, message 1576511196423655525 (2026-11-29
15:12 +07:00, from the owner's account), verbatim "Q-c9n-1 a, Q-c9n-2 a": Q-c9n-1 (a), every level and variant, as
generator version 3; Q-c9n-2 (a), the common checks, the full 135-cell requalification and the targeted 7-cell GP
check. The questions were committed at `bdbcd553` (`clarifications.md`); the plan records the answers in its
Decisions 5.1. The question texts below are kept as asked.

### Q-c9n-1 (owner): activation scope of the fix

- **Addressee:** owner.
- **Decision needed:** activate the measured final-state floor check for local-search swaps in every level and variant,
  or only in classic9 Normal, as generator version 3.
- **Context:** both SAs agree on the cause (the floor is checked on a swap's removal before its addition) and on the
  predicate (net clue count and every unit's minimum on the final candidate). Generator version 3 follows the approved
  version policy: only version 3 generates, version-2 stored puzzles, exports and wires stay readable, seed-only links
  and history recipes of affected cells may give another puzzle. Rating, tiers, bands, clue floors and the 90 %
  threshold do not change.
- **Evidence:** batch 83 -> 100/100; 7100-7499 351 -> 399/400; 8000-8099 91 -> 100/100; qualification inputs
  36 -> 39/40; classic9 Easy 97 -> 100; 62 of 520 pinned puzzles change globally (18 of them in classic9/normal), +15
  exact and none lost among the paired records, single losses elsewhere (7130; Sohei Normal 3899037254); goldens'
  inputs identical; wire G09 changes 9 work counters (sections 4.1-4.3; `O/hashes/`, `O/levels/`, `O/qualification/`,
  `O/wires/`, `E/cross-check.json`, `E/cross-killer.json`).
- **Options:**
  - **(a) Every level and variant.** Fixes S-AV14 and the same defect in classic9 Easy, classic6 Hard and hidden
    cells; one code path; 62 regression keys and the G09 wire to refresh; needs the requalification chosen in
    Q-c9n-2 (full recommended).
  - **(b) classic9 Normal only**, through a variant opt-in (for example `localSearchPolicy` on classic9). Fixes S-AV14
    with 18 regression keys; the other cells keep the defect; adds a validated variant setting, its documents and a
    second code path; validation follows the answer to Q-c9n-2, normally its scoped package (d).
  - **(c) No engine change.** S-AV14 stays a recorded finding, or a separate definition or threshold decision is taken
    (clue floor, naked pair for Normal, lower threshold); neither SA recommends it.
- **Joint recommendation:** (a).
- **Blocked meanwhile:** the task pack (break-tasks) and all implementation.
- **Discord (VI):**
  > **Q-c9n-1 (phạm vi sửa):** Hai SA thống nhất: lỗi nằm ở bước tìm kiếm cục bộ, vì ngưỡng 29 gợi ý được kiểm tra
  > trước khi tính gợi ý được thêm vào khi hoán đổi. Sửa: kiểm tra trên kết quả cuối, trình sinh đề phiên bản 3, không
  > đổi định nghĩa Normal hay ngưỡng 90%. (a) Áp dụng cho mọi mức, mọi biến thể (đề nghị): Normal 83 -> 100/100, Easy
  > 97 -> 100, đổi 62/520 hash; bộ hash không mất đề exact nào, nhưng vài seed khác (như 7130) có thể từ exact thành
  > gần đúng. (b) Chỉ classic9 Normal: đổi 18/520 hash, các ô khác giữ lỗi cũ. (c) Không sửa máy. Đề đã lưu trong
  > History vẫn mở như cũ; link chỉ có seed có thể ra đề khác.

### Q-c9n-2 (owner): validation coverage and cost

- **Addressee:** owner.
- **Decision needed:** which validation, beyond the common checks, the implementation must complete before the change
  is accepted.
- **Context:** common checks for global activation (Q-c9n-1 (a)): both complete quick sets after the approved artefact
  refresh; deterministic prototype-record identity (batch, 7100-7499, 8000-8099 and the 40 qualification inputs);
  classic9 GD at its 7 offered levels and the confusion matrix; bounded selected manual `wordoku`, `extra-regions`,
  `jigsaw` and `killer` cases and manual `variants` descriptions for classic6 and the four multi-grid variants; the
  bounded 520-hash check, the approved refresh and its change report; the five full-wire and the fourteen formal
  golden-analysis checks. The quick `multigrid` suite is part of the complete quick set; no `SG_DEEP=1` campaign is
  implied. Correctness and contract failures block; numerical failures stay failed and need a ruling, the owner
  deciding any acceptance waiver or changed risk. The qualification uses its own budgets and is not GP. The 80- and
  17-minute figures below are the historical qualification payload alone, not package totals; the common checks, the
  selected variant cases and GP are priced separately in the manifest before the owner approves those runs.
- **Evidence:** v5 cell times 4,754 s for all 135 cells and 1,021 s for the 85 offered ones
  (`generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/*.json`); the merge accepts only cells of the
  current source (`generator/tests/qualify.js:640-646`); MS18e GD rows 452.7 s
  (`docs/difficulty-v3/evidence/MS18e/e2-summary.md`); GP: 50 runs from seed 7000, strict `p95 < target`
  (`generator/tests/perf.js:120, 503`), targets `perf-helper.js:67-83`; the serial screens' mean times give about
  1 min of generation for the seven GP cells [A] (`O/qualification/*-netswap.json`, `O/levels/`,
  `O/netswap-check-7000-7099.json`).
- **Options:**
  - **(a) Full requalification of the 135 cells** (about 80 min for the qualification alone, hidden large-board cells
    included) plus a **targeted GP check** of seven cells, 50 runs each against the §9.1 targets: the six offered
    cells whose pinned puzzles change and diagonalX/normal, the close cell (classic6/hard, classic9/easy, normal and
    expert, butterfly/normal, flower/normal, diagonalX/normal: 350 requests; the additional duration is priced in the
    manifest and is not part of the 80-minute reference). One merged qualification record on version 3; a hidden
    level that now qualifies is only reported, its publication is a separate owner decision.
  - **(b) The 85 offered cells only** (about 17 min for the qualification alone) plus the same targeted GP check: every
    current offer re-measured, no merged 135-cell record and no new verdict for hidden levels (a recorded gap).
  - **(c) Common checks only**, at the separately priced common-manifest cost: no fresh qualification or GP verdict.
    Offers and §9.1 status keep their historical version-2 evidence, recorded explicitly as unmeasured current-source
    gaps, not as passing gates.
  - **(d) Scoped package, available when Q-c9n-1 (b) is selected:** both quick sets, frozen Normal-record identity,
    classic9 GD, hashes, wires and goldens; the unchanged classic9/normal qualification cell (jobs 4, its original
    inputs and a possible second round); a 50-run GP check of classic9/normal only; and parity checks on the other
    cells. The other-variant manual cases and the other six GP cells are not required. Priced as its own manifest.
- **Joint recommendation:** (a) with Q-c9n-1 (a); (d) if the owner chooses Q-c9n-1 (b).
- **Blocked meanwhile:** the task-pack release and the implementation need both owner answers and a final plan
  accepted by both SAs; timed, heavy and recording runs also need the owner's approval of their priced manifest.
  Read-only analysis and file-only pricing may continue meanwhile.
- **Discord (VI):**
  > **Q-c9n-2 (mức kiểm chứng):** Nếu sửa toàn cục, mọi lựa chọn đều gồm hai bộ quick, GD classic9, các ca manual đã
  > chọn, 520 hash, wire và goldens. (a) Đề nghị: qualification đủ 135 ô (~80 phút riêng phần này) và GP 50 lần cho 7
  > ô (chi phí GP tính riêng). (b) Qualification 85 ô đang mở (~17 phút riêng phần này) và cùng GP; không có bản ghi
  > gộp 135 ô. (c) Chỉ kiểm tra chung: không có qualification/GP mới, ghi rõ là khoảng trống, không tính là đạt. (d) Nếu
  > chỉ sửa classic9 Normal: qualification và GP chỉ ô Normal, cộng kiểm tra các ô khác không đổi. Tổng chi phí sẽ
  > được chốt trong manifest để duyệt trước khi chạy.
