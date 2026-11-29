# Classic9 Normal hit rate: SA-Astra, independent round 1

- **[verified] Author/role:** SA-Astra, solution architect; 2026-11-29. No production or test edit.
- **[verified] Source:** `fix/classic9-normal-hit-rate`, request commit `ff78fc07177577cac2e91f27c0ca0f585b61cbfa`,
  based on `78153fcb`. Production generation sources are unchanged since `21821238` (PR #3).
- **[verified] Independence:** this analysis was written without reading this feature's SA-Opus folders.
- **Labels:** **[verified]** means checked in source, a named historical record, or this round's retained run.
  **[assumed]** means a proposal, interpretation of intent, projection, or an unmeasured outcome.
- **Evidence shorthand:** `E` means `docs\classic9-normal-hit-rate\evidence\sa-astra`.
  References of the form `E\summary.json:37` use that repository-relative directory, not another SA's evidence.

## 1. Summary

1. **[verified]** Reproduced **83/100**: **16 shallow Normal proofs and one Easy result**, not 17 timeouts.
2. **[verified]** All 17 used **8 attempts / 96 samples**; their 136 local searches hit 133 proposal caps and 3 shallow caps.
3. **[verified]** A local swap is rejected on the intermediate removal's clue/unit floors, before its addition can restore them.
4. **[verified]** An in-memory final-state-floor correction, scoped to classic9 Normal, reached **100/100** on 7000-7099.
5. **[verified]** The unchanged prototype reached **100/100** on 8000-8099 and **39/40** on qualification inputs.
6. **[assumed]** Recommend that scoped search repair, not weaker exactness, wider bands, a lower test threshold or more time.
7. **[verified]** Historical isolation reproduces **86 -> 83 at target-policy activation `091a44b6`**; PR #3 did not cause it.
8. **[verified]** Seed compatibility is material: **64/100 selected puzzles and 18/20 Normal regression hashes change**.
9. **[assumed]** Ship as generator version 3, keep rating version 3 and stored puzzles; obtain Q-ASTRA-1's compatibility decision.
10. **[verified]** These are validated prototypes, not a production fix, formal qualification, or a full regression pass.

## 2. Understanding of the request

**[verified] Owner's actual text**, read first from `docs\classic9-normal-hit-rate\request.md:12-16`:

> phân tích và tìm hướng sửa classic9 Normal 83/100 (S-AV14), dùng skill progress-report báo cáo tiến độ cho tôi
> qua discord channel ai-ws-1

**[verified] Recorded translation** (`request.md:18-21`):

> Analyse and find a way to fix classic9 Normal 83/100 (S-AV14); use the progress-report skill to report progress
> to me through the Discord channel ai-ws-1.

- **[assumed] Business goal:** make the offered Normal choice more reliably deliver a genuinely required Normal-tier
  puzzle, while retaining honest fallbacks, soundness, uniqueness and reasonable wait time. The owner asked for an
  analysis and a repair direction, not permission to change what Normal means or to implement immediately.
- **[verified] Users:** Generator users selecting classic9 Normal; the control enumerates supported levels
  (`generator\js\ui\controls.js:145-154`) and classic9 offers Normal
  (`generator\js\variants\classic.js:53-57`). Players receive the resulting puzzle, not a promise of an exact hit.
- **[verified] Scope of S-AV14:** the existing heavy assertion counts `p.exact === true` for seeds **7000-7099** with
  `SG.digger.generate(model9, 'normal', SG.rng.create(seed), {})`; it requires at least 90
  (`generator\tests\manual\difficulty.test.js:1237-1275`).
- **[verified] Constraints:** read-only production/tests/fixtures/guides; writes only to my two feature folders;
  no commits, branch changes or qualification/hash updates. Every run that used the engine was locked.
  `AGENTS.md:5-35` and the parent's task are the execution authority, not historical task permissions.
- **[verified] Coordination:** reporting to Discord and asking the owner belong to the orchestrator. I did not contact
  the owner or start a second reporting bot.
- **[assumed] Non-goals:** changing the technique catalogue, Player hints, ratings, band edges, published support
  lists, default symmetry, attempts or retained timing budgets; solving every variant's availability findings.

## 3. Current state

### 3.1 Architecture and the exactness contract

**[verified]** Shared solving/model code lives in `core\js\engine`; generation/rating policy lives in
`generator\js\engine`, and variants provide data/hooks through their registry
(`docs\architecture.md:21-51`; `DEVELOPERGUIDE.md:181-215`). The proposed repair need not change shared solver code.

**[verified] Normal on classic9 today:**

| Item | Value | Source |
|---|---|---|
| Score band | `[180, 400)` | `generator\js\engine\difficulty.js:124-136` |
| Clue floor / per-unit floor | 29 / 1 | same table; `difficulty.js:462-507` |
| Default symmetry | rotational180 | `difficulty.js:142`; `digger.js:2119-2124` |
| Floor techniques | nakedSingle, hiddenSingleBox, hiddenSingleLine, pointing, boxLine, nakedPair | `difficulty.js:343-370`; `E\baseline-7000-7099.json`, `meta.spec` |
| Normal tier | hiddenPair, nakedTriple, hiddenTriple, nakedQuad, hiddenQuad | same sources |
| Exact | complete canonical proof, Normal score band, required tier | `digger.js:1909-1937`; `difficulty.js:401-413` |
| Normal proposals | ordinary bounded dig; no top-tier uniqueness proposal schedule | `difficulty.js:503`; `digger.js:2266-2278` |
| Attempts / samples per grid | 8 / 12, absent explicit options | `digger.js:688-711` |
| Per-attempt caps | 1,024 full ratings, 32,768 proposals | `digger.js:714-723` |
| Local shallow allowance | 256 subsequent full ratings, not 256 proposals or a request timeout | `digger.js:731-745,1158-1189` |

**[verified]** The score is `round(V + P + 0.25 P log2(1 + W/P))`, with
`V = 80 E/(E + 40)`; the level is a pure score-band lookup
(`difficulty.js:1-24,257-291`). A naked pair weighs 120 and belongs to the **Easy floor** because
`1.25 * 120 < 180`. Its peak plus empty-cell and repeated-work terms can nevertheless put a proof in the
Normal score band. This is not a rater/exactness inconsistency: score and requiredness answer different questions.

**[verified]** Seed 7001 illustrates it: E=52, counts
`{nakedSingle:38, hiddenSingleBox:9, hiddenSingleLine:5, pointing:2, nakedPair:1}`, score **215**,
no Normal-tier step. All sixteen shallow misses have nakedPair as their hardest technique. Independent floor solves
finish all sixteen; derived and reference requiredness agree. Seed 7043 instead scores **129**, achieved **Easy**,
hardest boxLine. Sources: `E\baseline-7000-7099.json`; `E\summary.json:37-521`.

**[verified]** `logical-solver.js:246-285` tries the ordered ladder and restarts from the cheapest finder after a
deduction. The floor is a prefix of that ladder, so the complete canonical rating's counts derive requiredness;
`certifyFloor` independently runs the restricted floor (`difficulty.js:392-448`). No change to this certificate is
needed. Version-2 B1 only stops bounded dig-oracle solves that cannot remain below the band maximum
(`digger.js:295-379`); the canonical rating is still unrestricted (`difficulty.js:573-585`).

### 3.2 Complete miss classification

**[verified]** `E\baseline-7000-7099.json` contains all 100 results, complete ratings/counts, givens/solutions,
targets, work records, times, warnings and validation. `E\summary.json:37-521` is the compact miss ledger.
Times below are **generation milliseconds in one serial Node run**, rounded to 0.1 ms; not UI latency estimates.

**[verified]** Result class and stopping reason are separate dimensions. The result classes partition the 17 misses:
**16 shallow / 1 below band / 0 above band / 0 incomplete or other**. **All 17 ended at the attempt limit**.
There was **no time budget** on the exact `{}` digger call, no timeout and no `generation.timed` result.

`A = difficulty.approximate`, `S = difficulty.shallow`. Every row below is verified.

| Seed | Result class | Score | Achieved | Clues | Attempts | Samples | Warnings | Generation ms |
|---:|---|---:|---|---:|---:|---:|---|---:|
| 7001 | shallow | 215 | normal | 29 | 8 | 96 | A, S | 2015.7 |
| 7009 | shallow | 229 | normal | 30 | 8 | 96 | A, S | 2076.5 |
| 7010 | shallow | 214 | normal | 30 | 8 | 96 | A, S | 1633.3 |
| 7013 | shallow | 233 | normal | 30 | 8 | 96 | A, S | 1250.2 |
| 7043 | below band | 129 | easy | 30 | 8 | 96 | A | 1031.4 |
| 7053 | shallow | 204 | normal | 30 | 8 | 96 | A, S | 1829.4 |
| 7055 | shallow | 215 | normal | 29 | 8 | 96 | A, S | 2834.1 |
| 7059 | shallow | 214 | normal | 31 | 8 | 96 | A, S | 2919.8 |
| 7061 | shallow | 214 | normal | 30 | 8 | 96 | A, S | 1824.3 |
| 7069 | shallow | 223 | normal | 29 | 8 | 96 | A, S | 2115.3 |
| 7076 | shallow | 214 | normal | 30 | 8 | 96 | A, S | 2433.3 |
| 7080 | shallow | 224 | normal | 30 | 8 | 96 | A, S | 1951.0 |
| 7081 | shallow | 219 | normal | 30 | 8 | 96 | A, S | 1851.8 |
| 7082 | shallow | 209 | normal | 30 | 8 | 96 | A, S | 2321.5 |
| 7087 | shallow | 214 | normal | 30 | 8 | 96 | A, S | 2403.8 |
| 7092 | shallow | 216 | normal | 30 | 8 | 96 | A, S | 2274.3 |
| 7099 | shallow | 209 | normal | 30 | 8 | 96 | A, S | 2643.1 |

**[verified]** The 17 requests used 136 local searches: **133 proposal-cap endings**, **three shallow-allowance
endings**, **zero full-rating-cap endings**. The shallow-cap endings were seed 7001 attempt 2, 7013 attempt 2 and
7087 attempt 4; every other local search of these misses exhausted 32,768 proposals. Seed 7010 used just
**38 full ratings per attempt (12 sample ratings plus 26 local ratings)**, yet every attempt spent 32,768 proposals.
No unsound-technique warning occurred. This is mostly proposal starvation/repetition, not a shortage of the
1,024-rating allowance (`E\summary.json:37`; underlying `work` records).

**[verified]** All 100 baseline outputs were independently checked for a unique solution, valid solution and givens,
complete matching canonical re-rating, agreement with the reference floor, and sound recorded deductions.
The file-only reconciler also checks symmetry, final clue/unit floors, exact/warning consistency and work caps
across all **477 current-source/prototype request records** (`E\summary.json:10`).
**[assumed]** These checks are strong prototype evidence, but are not a claim that the official heavy suite,
candidate determinism/replay/worker contracts or the whole I1-I7 campaign has run.

### 3.3 A concrete search defect, not merely an unfavourable score distribution

**[verified]** In `runLocalSearch`, a random `kind < 0.9` first selects a removal. It rejects that removal on
`clues - removed.length < minClues` or the removal-only unit-floor test **before** the `kind >= 0.45` branch chooses
an addition (`digger.js:1799-1824`). Thus the intended swap moves are filtered as if they were removals.
At 29 clues a two-cell removal has 27 clues; at 30 it has 28. Both fail a 29 floor even if the addition restores
29 or 30 clues and every unit's minimum. A unit emptied by removal may similarly be refilled by the addition.
`unitsStayFilled` itself is explicitly a removal-only predicate (`digger.js:385-409`).

**[verified]** A valid compound move is fully constructed only later; uniqueness and rating already apply to that
compound candidate, and accepted moves already log removal plus reveal
(`digger.js:1743-1753,1826-1889`). Applying the floors to the final compound candidate is therefore a search repair,
not permission to publish fewer clues, an ambiguous intermediate board, or a weaker proof.

**[verified]** The ordinary guided phase can reach the floor: random digging hands over at about 38 clues
(`GUIDED_START = 0.47`, `digger.js:674`), then guided removals reach the 29/30-clue region. Target comparison already
prefers tier-using candidates (`digger.js:794-828,1981-2008`); simply adding another tier check would duplicate a
check that is present. The keeper only retains verified unique candidates (`digger.js:1331-1368`).

**[verified] Experimental isolation:** the prototype changes only this floor-placement rule in memory, with an
explicit classic9/Normal guard. It selects removal/addition with the existing distribution, then checks the
**net final clue count and final per-unit counts**, before memo/uniqueness/rating. It does not change the target
policy, rating, tier, symmetry, budgets, attempts or samples. The exact patch is retained in
`E\measure-v2.cjs:24-57` and the current `E\measure.cjs`.

**[verified] Result:** that correction alone recovered all 17 misses and kept all 83 prior hits exact on this batch.
It is a demonstrated sufficient intervention on these inputs, **not proof that this restriction is the only
cause of every miss on every seed**.

**[verified] Negative diagnostic, retained:** testing only **equal-sized single swaps of the returned fallback**
found no exact neighbour in three cases: 7043 (331 tested), 7001 (364), 7009 (358).
`E\swap-witness.json` and `runs.txt:4` retain the intentional diagnostic exit 1. Unequal centre/pair swaps and
multi-move paths were not covered by that diagnostic. It does not refute the successful during-search repair;
it prevents claiming that a one-shot equal-sized swap of each final fallback is sufficient.

### 3.4 Generality, recorded populations, and user impact

**[verified]** The following populations are different and must not be pooled as repeated confirmations of the
same hundred seeds:

| Population / source | Exact hits | What it establishes |
|---|---:|---|
| S-AV14 current direct seeds 7000-7099 | 83/100 | the specific retained failure reproduces |
| Independent current direct seeds 8000-8099 | 91/100 | not every cohort fails 90%; eight shallow and one Easy fallback still occur |
| MS06a soak, base 20260101, tags `classic9:normal:0..11` | 10/12 | pre-target requiredness-active availability shortfall |
| MS06d / MS18a matched soak, same tags | 11/12 | one cohort passes; not a repaired 100-seed gate |
| MS07e qualification checkpoint, FNV-derived base 20260601 inputs | 36/40 | offered exactly at its hit threshold |
| MS18c final qualification, same qualification inputs | 36/40 | retained offer, not a GD pass |
| Improve-generating-v5 T22b, same qualification inputs | 36/40 | faster engines did not remove the four qualification misses |

Sources: `E\summary.json:12,570`; `docs\difficulty-v3\target-scope-2026-11-14.md:322,804`;
`docs\difficulty-v3\evidence\MS18a\comparison-tables.md:469`;
`docs\difficulty-v3\qualification-checkpoint-2026-11-15.md:34,159`;
`docs\difficulty-rating\qualification.md:94-97,230`;
`generator\tests\artifacts\improve-generating-v5\evidence\T22b\qualification.json`.

**[verified]** The four repeated qualification misses are indices **13, 14, 20, 31**:
seeds **3579566116, 3562788497, 1046395910, 1130431100**, scores **215, 243, 214, 239**,
all valid complete Normal-band approximate results. Source changes after T22b only publish support arrays of
other variants (`E\history-sources.txt:9-75`), not classic9 search or rating.

**[assumed] Interpretation:** classic9 Normal has a genuine reliability problem, with seed-population variation;
83% is not a universal probability, and 91/100 or 36/40 does not guarantee 90% on future random seeds.
The prescribed 90% is a finite-cohort engineering availability gate, not a confidence-bound guarantee, and not a
correctness percentage. Qualification uses 36/40, or an expanded 90/100 cohort, plus its separate time budget
(`generator\tests\fixtures\qualification-records.js:35-45,120-151`).

**[verified] What a user gets on a miss:** still a valid, unique, completely solvable puzzle. Sixteen current misses
show reached **Normal**, the score, and the explanatory shallow warning; 7043 shows reached **Easy**.
The result panel shows a yellow approximate alert and **one** “Retry with a different seed” button, even with both
warnings. It does not silently mark equal requested/reached labels exact
(`generator\js\ui\result-view.js:1-10,59-82,156-185`;
`generator\js\ui\locale.en.js:737-743`). A different seed is a retry, not a guarantee of success.

**[verified]** The application's 120-second request-wall deadline is separate: it may return a checked checkpoint
with `timed: true` and `generation.timed`, or a budget error when no checkpoint exists
(`generator\js\worker\worker-client.js:483-506`). Neither mechanism caused this direct batch's misses.

### 3.5 Was it ever at least 90%, and what changed?

**[verified]** Older rating-v2 qualification recorded classic9 Normal **40/40**, but its hit predicate was a complete
proof in the score band, without today's required-tier condition
(`docs\difficulty-v3\qualification-v2.md:15-18,119`). The pre-requiredness matched soak had 12/12 score hits but
only 3/12 required proofs; MS18a preserves the distinction
(`docs\difficulty-v3\evidence\MS18a\comparison-tables.md:32,469`). Those old “100%” numbers do not prove current
Normal exactness once exceeded 90% on seeds 7000-7099.

**[verified]** MS05b1 activated required exactness: shallow samples stopped ending the search, and the old
proposal/rating caps became important. The retained notes document both the intended behavioural change and
classic9 Normal shallow fallbacks (`docs\difficulty-v3\notes.md:106-157`; combined accepted commit `00647f9f`).
MS05r6b already measured **86/100**, below 90
(`docs\difficulty-v3\evidence\MS05r6b\evidence.md:229,314`).

**[verified] Narrow historical isolation, rather than a guessed regression date:**

- Loaded historical source objects with read-only `git show`, in independent VM contexts, without checkout.
- At **`00647f9f`**, the exact original batch returns **86/100**.
- At **`091a44b6`** (MS06c2, full target policy active), it returns **83/100**.
- Five exactness losses: **7009, 7010, 7053, 7059, 7092**.
- Two gains: **7035, 7057**. Net **-3**; 35 selected puzzles differ between those historical versions.
- The target-active historical batch and today's batch have **100/100 identical selected givens/solutions,
  scores, technique counts and attempts**. The rating version marker is different; complete output/log identity
  is not claimed.

Sources: `E\history-compare.cjs`, `E\history-compare.json`; `E\summary.json:734-798`.
The locked historical command took **199.328 s**. Between the two commits, the directly exercised generation
algorithm changes are in the digger; the other changed files are pipeline/explanation/UI transport/text
(`E\history-sources.txt:1-7`). MS06b (`1d657b10`) prepared pure helpers, MS06c1 (`9563c631`) transported nullable
targets, and **MS06c2 activated them**. It changed guided selection, stopping and local comparisons, not band edges.

**[verified]** The documented soak **10/12 -> 11/12** is that same target activation on a different population:
request 11 changed shallow score 220 to exact 245, request 9 stayed shallow 220
(`target-scope-2026-11-14.md:367-430,804`). A gain in twelve and a loss in a different hundred are compatible.

**[verified]** The 83/100 persisted through MS07e, MS17b and MS18e
(`qualification-checkpoint-2026-11-15.md:115-118`; `limits-v3.md:83`; `release-v3.md:90-93`).
Commit **`2b5bc354`** explicitly retained S-AV14 and edited no engine file. PR #3's version-2 search optimisations
are therefore not its origin. **[assumed]** I found no evidence of a >=90/100 pass on this exact corpus under the
current required-tier meaning; that is an evidence statement, not an exhaustive claim about every unrecorded run.

### 3.6 Prototype outcomes and performance evidence

Every measurement row below is **[verified]**. “Candidate” is the same scoped net-floor algorithm, not a tuned
second candidate. The original candidate hundred combines disjoint 10- and 90-request shards; statistics are
recomputed from individual rows, never averaged shard percentiles.

| Population | Baseline exact | Candidate exact | Candidate median / p95 / max ms | Evidence |
|---|---:|---:|---|---|
| 7000-7099 | 83/100 | **100/100** | 210.4 / 963.7 / 2474.9 | `E\summary.json:522` |
| 8000-8099 holdout | 91/100 | **100/100** | 107.8 / 763.0 / 1042.5 | `E\summary.json:570` |
| Qualification's 40 inputs, real pipeline | historical 36/40 | **39/40** | 231.6 / 1047.0 / 1177.2 | `E\summary.json:635` |
| Fixed Normal hash corpus | not regenerated as a baseline batch | **20/20** | 198.8 / 891.8 / 1285.2 | `E\summary.json:800` |

**[verified]** The remaining qualification-input miss is **3579566116**, shallow 218 after eight attempts.
The three gains are 3562788497, 1046395910 and 1130431100; no old exact qualification input is lost.
This was **serial** diagnostic execution, not `qualify.js`'s jobs=4 measurement; it does not republish an offer.

**[verified] Work on 7000-7099:** attempts **404 -> 186**, proposals **10,333,488 -> 2,625,660**,
full ratings **18,260 -> 22,692**, local searches **338 -> 154**, proposal-cap endings **315 -> 77**.
Thus the candidate does more useful ratings but far fewer futile proposals. On the holdout, full ratings rise
from **15,187 to 20,963**, while attempts fall **340 -> 182** (`E\summary.json:12,522,570`).

**[verified] Raw timing context:** original 7000-7099 median/p95 were **679.6 / 2321.5 ms**, total 86.56 s;
its candidate total was 33.56 s. Holdout baseline median/p95 were **241.1 / 977.3 ms**, total 31.35 s;
its candidate total was 22.63 s. Runs were on AMD EPYC 7763 / Windows / Node v26.13.0 under the lock, not a
strict-quiet Chrome reference machine. **[assumed]** These observations support testing a speed improvement, not a
promised multiplier or an automatic timing-gate pass; the sizeable variation between baseline populations/windows
is a reason not to normalize away an inconvenient number.

**[verified] Budget distinctions:** the manual Normal assertion still uses **median < 150 ms times TIME_FACTOR**,
normally 2; current design 9.1 has **p95 < 2627 ms**, and qualification has **p95 <= 10000 ms** for classic9.
The original design goal also still says p95 <150 ms. None is the 120-second application guard.
Sources: `difficulty.test.js:1240-1244,1362-1364`; `generator\design.md:49,1269-1295,2065-2067`.
The first baseline's descriptive median would exceed the default retained manual limit; the official timed
assertion was not run here. The candidate's measured medians are encouraging, not permission to change that limit.

## 4. Options and recommendation

The designs, effort and future effects in this section are **[assumed]** unless a measurement is explicitly marked
**[verified]**. All options must keep uniqueness and complete sound proofs; an invalid puzzle is never an acceptable
way to gain a hit.

### A. Correct final-state floors in local swaps; initially enable classic9 Normal — recommended

- **Design:** validate the compound removal/addition, not the transient removal. Retain all current caps, RNG
  distribution, target preference and exactness. Use registry policy metadata to scope activation; do not put a
  production `variantId === 'classic9'` special case in the shared algorithm.
- **[verified] Evidence:** 100/100 target, 100/100 holdout, 39/40 qualification inputs, all returned proofs/uniqueness
  checked. This fixes a concrete rejected-move class rather than relabelling an outcome.
- **Cost/risk:** small search change, moderate integration/compatibility work. More actual ratings can cost more on
  different models, which is why global activation is not recommended in this request. The unit-delta predicate
  must handle centre groups, unequal group sizes, and rejection without mutating counters.
- **Users:** fewer Retry warnings at the same meaning of Normal; some previously exact seeds also change.
- **Other levels/variants:** keep the legacy branch unless explicitly opted in. All six other classic9 offered
  levels, Wordoku, Jigsaw, cage/sign variants and large-board CV6 paths stay out of the new branch.
- **Proof required:** move-level tests, unchanged formal Normal batch and timing, frozen holdout, affected hashes,
  replay/history/cache/worker checks and non-target parity. Version/record implications are in section 5.

### B. Increase attempts or dig samples / shallow allowance

- **Design:** more independent grids or more digs per grid; optionally more local full ratings.
- **[verified] Attempt probe:** with `maxAttempts:16`, **15/17 original misses recover**; 7043 and 7076 remain shallow.
  The original 83 exact requests stop before the new bound can matter, so the derived whole-batch count is
  **98/100**, not a separately executed 100-request acceptance run (`E\summary.json:685`).
- **Cost/risk:** easy to code, more worst-case work and user wait; a global small-board default changes every
  <=81-cell variant, store default/explicit intent, links, history recipes, qualification and CV6 costs.
  A level-specific default requires consistent resolution in digger, pipeline and store, not one constant edit.
- **[verified]** More shallow allowance alone does not address the 133/136 proposal-cap endings in the misses.
  More time alone cannot fix the `{}` batch: it has no time limit.
- **Users:** more time before the same honest fallback, or a later exact puzzle. Explicit attempt settings must
  retain their meaning.
- **Proof required:** same availability/correctness gates plus cap/default-intent contracts and wider performance
  evidence. Generator version changes if default search/output changes. Not preferred while A gives stronger
  measured results without raising a cap.

### C. Retarget, change local tie acceptance, dig order, or retry refused removals

- **Design:** aim higher within Normal, use attainable rather than raw target bounds, allow selected equal-score
  lateral moves, change the random/guided handover, or reconsider heuristic refusals.
- **[verified] Basis:** target activation changed the historical Normal corpus 86 -> 83; removing it is not a known
  >=90 fix. Tier-first guided comparison already exists. The permanent-rejection heuristic is explicit
  (`digger.js:837-858`), not a logical monotonicity theorem.
- **Cost/risk:** medium search research; changes score distributions, target provenance, dig logs, RNG consumption
  and often other levels. Equal-score moves need cycle/memo/cap handling. Reconsidering all refused groups has a
  historical 4.6x qualification cost without better aggregate hits (`generator\design.md:749-753`).
- **Users:** different puzzle mix and possibly latency; changes must not silently restore the old high-score bias.
- **Proof required:** target-policy truth-table tests, distributions and required-tier counts, replay goldens,
  hashes and broad performance checks. Unmeasured in this round; do not treat prepared scratch modes as runs.

### D. Lower clue floors, widen/reposition bands, change weights or the Normal tier

- **Design:** allow fewer than 29 clues; move a band edge; make nakedPair part of Normal's tier; change scoring.
- **[verified] Basis:** sixteen current misses are nakedPair proofs in the Normal band. Band edges also determine
  allowed/floor/tier sets through `1.25 * weight < max`, so moving an edge is not merely renaming scores
  (`difficulty.js:343-370`). For example, increasing Normal's lower edge can move hiddenPair into Easy's allowed
  set and make it part of Normal's floor.
- **Cost/risk:** large semantic scope. Effects propagate to other levels/variants, labelled references, help,
  Player difficulty claims, qualification lists and performance targets. Lower clues also changes published I6
  specifications and clue-density expectations.
- **Users:** “Normal” changes meaning or appearance rather than search becoming more reliable.
- **Authority/proof:** an **owner decision**, with a separately scoped calibration/rating-version analysis,
  references and full qualification; never the default repair for S-AV14.

### E. Accept shallow Normal results, lower 90%, replace seeds, or remove the offer

- **[verified] Relabelling the existing outputs:** accepting shallow results would call 99/100 current returned
  puzzles hits, but 7043 is still below the band. It would violate the current exactness contract; a new early-exit
  generator's actual outputs are unmeasured. Checking `achieved === requested` in the test alone would hide the
  producer's deliberate `exact:false`.
- **Design alternatives:** lower the aggregate threshold; choose a different seed population; remove Normal from
  the public menu according to an authorized availability policy.
- **Cost/risk:** code can be small, but product/test meaning changes. Lowering or replacing the test fixes no user's
  miss. Removing an offered level loses functionality even though the recorded qualification passes.
- **Authority/proof:** **owner decisions**, not architect-selected fixes. A semantic change needs rating/version,
  documentation and qualification work; a threshold/seed change needs an explicit revised test contract.
  Not recommended because a search-only intervention already works on independent evidence.

### Why A

**[assumed] Recommendation:** A has the best causal justification and scope containment: it restores legal search
moves while preserving the promised difficulty, clue floors, default attempts and time guards.
**[verified]** The measured improvement is not a threshold trick, is not confined to the failing hundred, and
does not depend on lifting 256/1024/32768. **[assumed]** Keep other cells on the old branch initially; global
final-state-floor activation is a later, separately measured change, not a silent extension of this fix.

## 5. Proposed plan

Everything in this section is **[assumed: proposed, not implemented]**, except the cited existing behaviours.

### 5.1 Components, data and algorithm

1. Add an optional validated registry table, for example
   `localSearchPolicy: { normal: 'final-state-floors' }`, only on classic9. No form option is added.
   The registry rejects unknown levels/policy values; absent entries mean the existing path.
   Resolve policy generically in the digger through the variant definition, including direct `generate(...,{})`
   callers. Do not alter `DifficultySpec`, bands or rating derivation.
2. For opted-in local searches, draw the move as today, construct the candidate's removed/added groups, then test:
   `nextClues = clues - removedCount + addedCount >= minClues`, and every touched unit's net clue count meets its
   minimum. Do not assume equal-sized groups. A pure removal remains rejected when below either floor.
3. Only a final-state-feasible candidate reaches memoization, guarded DFS uniqueness, canonical rating, keeper or
   acceptance. Rejected trials restore/no-op all state. Existing target preference, strict exactness, proposal
   accounting, full-rating accounting and shallow allowance remain unchanged.
4. Keep accepted move logging/replay reconstruction exact. No checkpoint exposes the transient removed-only
   candidate. Add a focused replay check for a remove-plus-reveal move at the floor; final givens must reconstruct
   exactly. A log's intermediate display is not a newly published rated puzzle.
5. Keep `core\js`, technique orders/weights/finders, all other variant policies, `difficultySupport`, attempts
   8/4/2, samples 12/30, time guards and thresholds unchanged.

### 5.2 Version, history, replay and compatibility

- Bump **generator version 2 -> 3**, keep **rating version 3**, wire v2, cache schema 4, history v2 and the
  exchange document format. Under recommended Q-ASTRA-1(a), supported generation is `[3]`, not an untested
  perpetual two-engine implementation. Old versioned **data** stays readable.
- **[verified existing support]** Pipeline normalization currently allows only generation version 2
  (`generator\js\engine\pipeline.js:30-31,110-126`); wire decoding accepts a positive recorded version rather than
  consulting the currently supported generator list (`pipeline.js:405-444`).
  Cache keys already include generator and rating versions (`generator\js\ui\cache.js:132-135`).
- **[verified existing support]** Stored history snapshots restore without generating or rating
  (`generator\js\ui\history.js:230-268,280-298`); recipe entries regenerate with the current engine
  (`DEVELOPERGUIDE.md:453-489`). Preserve stored boards, scores, versions, digests and exports; never stamp a
  version-2 puzzle as version 3. Cache version separation must prevent serving a version-2 Normal result as new.
- Keep current explanatory UI strings: recovered exact results use the existing successful path, residual misses
  retain both warnings when shallow. No new translated runtime string is necessary. Document seed-only/legacy
  recipe regeneration and the unchanged saved-puzzle behaviour in both guide languages where appropriate.
- **[verified measured impact]** 64/100 target-batch selected puzzles and 54/100 holdout puzzles change
  (`E\summary.json:547,620`). **18/20** Normal regression hashes change, including seed 1 used by quick smoke.
  Only seeds 610 and 4181 keep their Normal hash (`E\summary.json:800-836`;
  `generator\tests\suites\smoke.test.js:16-19,68-76`). These require authorized regeneration, not weakened asserts.
- **[verified corpus scope]** The fixed hash matrix is 26 cells x20 seeds; classic9 Normal is one cell
  (`generator\tests\fixtures\perf-helper.js:155-174`). The scoped design should leave the other 500 puzzle hashes
  unchanged, which remains a required check, not a measured result of this round.
- **[verified corpus scope]** None of the 14 replay-golden requests is classic9 Normal
  (`generator\tests\fixtures\replay-goldens.js`, request records); no analysis change is expected from the scoped
  algorithm. The five stored replay wires currently contain generator version 2
  (`generator\tests\fixtures\replay-wire.js:15-19`); regeneration under version 3 must distinguish expected version
  metadata changes from any unexpected puzzle/rating/log change. Do not manually blanket-replace golden data.

### 5.3 Qualification and publication

- Run the unchanged **classic9/normal** qualifier cell at **jobs=4**, under an owner-authorized bounded manifest,
  with its original fixed population and possible second round. A serial probe is not this gate.
- Keep the support arrays and published full table unchanged. A scoped validation report can close this finding
  without pretending to have rerun all 135 cells or retagging historical ledgers.
- Preserve the old full qualification and its identity. The merger requires a complete current-source matrix
  (`generator\tests\qualify.js:643`; `generator\tests\fixtures\qualification-records.js`, merger);
  do not merge one new cell with stale cells and call it a new complete qualification.
- If rollout is broadened beyond classic9 Normal, or offers/table publication is requested, price a full
  requalification separately. **[verified cost reference]** T22b's last full run took **4,754 s of payload**,
  not counting a new validation campaign (`docs\improve-generating\qualification-v5.md:23`).

## 6. Acceptance

The following are **[assumed: proposed acceptance criteria]**. Prototype results motivate them; they are not a
declaration that the implementation already meets them.

| ID | Measurable criterion | Verification |
|---|---|---|
| B1 | Original S-AV14 batch >=90/100 exact, same seeds/options/threshold; no weakened requiredness | unchanged filtered manual classic9 Normal group, all eight tests; retained results |
| B2 | Frozen independent 8000-8099 cohort >=90/100; report every miss, not just aggregate | bounded direct/pipeline ledgers with strict exact and reference-floor checks |
| B3 | Normal remains offered by the unchanged targeted qualification protocol | existing qualifier, jobs=4, default attempts, original 40/100 inputs, p95 <=10 s |
| B4 | Users always receive a valid complete proof or the existing honest failure/checked-time-limit path | independent DFS, solution/givens checks, canonical rating and sound deductions; warnings tested |
| T1 | Legal swaps at the total or unit floor are considered; illegal net states never reach a solver/keeper | focused existing-suite tests: 29/30-clue cases, centre/pair sizes, repaired unit, unrepaired unit, pure removal |
| T2 | Attempt, proposal, full-rating and shallow budgets unchanged; no invalid intermediate checkpoint | work-conservation/cap tests and checkpoint tests; preserve cancellation behaviour |
| T3 | Same version/seed/options give same output, sync/cooperative/worker routes agree | repeated fixed cases including recovered misses; existing pipeline/worker/replay contracts |
| T4 | All non-target algorithm branches stay unchanged | full hash comparison with 500 non-Normal hashes unchanged; focused non-target exact/work/log controls |
| T5 | Changed Normal hashes are explicitly authorized and independently validated | recorder-generated current-source ledger and reviewed per-key changes; seed-1 smoke updated only via artifact workflow |
| T6 | Version-2 stored puzzles/history/export survive unchanged; new cache/generation use version 3 | history/cache/export/wire tests, legacy recipe notice, version-aware cache refusal |
| T7 | Existing Normal manual median limit passes; GP target is measured separately and unchanged | median <150 x TIME_FACTOR; proper 50-run GP p95 <2627 ms; no threshold alignment |
| T8 | Replay reconstructs compound moves and final puzzle; expected version-only wire drift is separated | scoped Normal replay case plus all 14 golden analyses / five wires via bounded record/check workflow |
| T9 | Relevant quick suites and document contracts pass; no unrelated failures silently repaired | focused suites during development, complete Generator quick set in existing shards, Player compatibility/help checks as affected |

**[assumed]** At implementation acceptance, use the actual default time factor and preserve raw slow observations.
A failed retained time gate is an escalation, not permission to exchange it for the larger GP target.
Do not demand 100% as a new contractual promise merely because two exploratory hundreds reached it.

## 7. Risks and mitigations; performance, tests and documents

| Risk | Status / evidence | Mitigation |
|---|---|---|
| Seed drift affects previously exact puzzles too | **[verified]** 64/100 target puzzles differ; 18/20 Normal hashes differ | **[assumed]** version 3, Q-ASTRA-1, snapshots preserved, no silent golden blessing |
| More full ratings cost more than saved proposals on some populations | **[verified]** 18,260 ->22,692 and 15,187 ->20,963 ratings | **[assumed]** scoped activation, real retained/GP gates; do not infer large-board gains |
| Final unit-count arithmetic is wrong or mutates a rejected state | **[assumed]** implementation risk | test overlapping units and unequal group sizes; pure net-delta validation before DFS/rating/checkpoint |
| Global fix unintentionally reaches cage/sign/fixed-cell/large-board paths | **[verified]** shared local-search code; variant hooks and models differ | **[assumed]** registry opt-in only for classic9 Normal; no Wordoku/GT/Killer/mega rollout here |
| Prototype overfits the original hundred | **[verified]** independent 100 and qualification/hash inputs also tested, but one miss remains | **[assumed]** freeze populations before implementation, keep all outcomes and 90% criterion |
| Historical passing percentages mislead | **[verified]** older predicate and populations differ | keep rating-v2, required-tier GD, soak and qualifier numbers separately labelled |
| Timing conclusions exceed the evidence | **[verified]** single locked shared-host runs; original candidate used two shards | retain raw times, gate in declared environment; never infer reference Chrome performance |
| Replay/debug trace shows removal then reveal | **[verified]** existing log represents both operations | **[assumed]** reconstruct final board exactly; never publish/rate the transient board as a puzzle |
| Version bump triggers fixture/guide failures outside the changed cell | **[verified]** current wires and docs explicitly say generator 2 | **[assumed]** declared metadata migration tests and bounded artifact task; no unrelated test relaxation |
| Re-running full GQ is expensive | **[verified]** prior payload 4,754 s | **[assumed]** targeted unchanged cell gate for scoped finding; separate authorization for full-table refresh |

**[assumed] Documents to update with implementation:** both developer guides' generation/version/search explanation,
`generator\design.md` sections 6.8 and the generation API/version descriptions, and both user guides only where the
seed/history behaviour needs a concrete release note. Keep the score/level definitions and timing tables intact.
Add a dated S-AV14 closure record linking evidence; **do not rewrite historical release/MS17b failures into passes**.
`docs\architecture.md` need not change unless implementation adds a new component, which this design does not.

**[verified] Test-tier boundary:** no heavy suite, `soak.js`, `perf.js`, `qualify.js`, `SG_DEEP`, replay recorder or
hash updater was executed in this round. Scratch scripts generated/rated under the lock; historical task packs
were read as evidence, not used as authorization to run their old manifests.

## 8. Effort and phasing

All estimates and task boundaries are **[assumed]**, for a later `break-tasks` step rather than an implementation
authorization.

| Phase / later task | Deliverable | Indicative effort |
|---|---|---|
| 1. Freeze contract and scope | Q-ASTRA-1 answer, allowed artifact changes, bounded validation manifest; preserve this evidence | 1-2 hours SA/orchestrator |
| 2. Correct local swap validation | generic registry opt-in, final-state clue/unit check, focused regressions and non-target branch tests | 3-5 developer hours |
| 3. Version and persistence compatibility | generator 3; old stored puzzles/export/wire remain readable; cache and recipe behaviour tested | 2-4 developer hours |
| 4. Validate and rebaseline deliberately | original/holdout/qualifier cell, retained timing and GP, hash/replay records, quick-suite shards | 3-6 active hours plus priced machine time |
| 5. Documentation and closure | bilingual guides as affected, dated finding disposition, reviewed acceptance evidence | 1-2 developer hours plus SA review |

**[assumed] Overall:** approximately **1-2 developer days** for the scoped path, plus review and serial machine
slots. The validation manifest, not this estimate, should bound execution; historical full-GQ cost is a reason to
keep broad rollout separate. No AI-credit estimate is supportable from these engine measurements.
**[verified] This analysis actually used:** **10 locked payloads, 420.606 s total (7.01 minutes)**, longest
199.328 s; one expected negative diagnostic exit 1, no timeout/retry/overwritten result.
`E\runs.txt:1-10`, `E\summary.json:855-909`.

## 9. Questions

### Q-ASTRA-1 — Owner: accept versioned Normal seed changes, or require old-engine regeneration?

- **Decision needed:** may the search-only fix ship as the new default generator version 3, changing the puzzles
  from some existing classic9 Normal seeds, while preserving already stored puzzles as snapshots?
- **[verified] Context:** the prototype changes **64 of the original 100 selected puzzles**, including prior exact
  requests, and **18 of the 20 Normal hashes**. It leaves the score/tier definitions intact. Existing history v2
  restores stored puzzles without generation; recipe-only history and seed-only links use the current generator.
- **Options:**
  - **(a) Recommended:** version 3 becomes current, only version 3 generates; version-2 stored data remains readable.
    Existing seed-only recipes may produce a different Normal puzzle. Bounded artifact updates and clear
    documentation are required; no additional old engine is maintained.
  - **(b)** Require selectable exact regeneration with version 2 as well. This expands scope to two supported
    generation paths, explicit version selection/transport for recipes or links, and a larger regression matrix.
    Stored-puzzle compatibility alone does not require this extra work.
  - **(c)** Require every old seed to keep its old puzzle under the unchanged rating/exactness definition.
    That cannot also turn the seventeen fixed-corpus misses into exact hits: the same puzzle and proof retain
    their verdict. The owner would need to change the goal/contract or defer the repair.
- **[assumed] Recommendation:** **(a)**; the existing snapshot design was built to preserve users' saved boards
  across search changes. Do not weaken Normal to preserve a seed-only recipe.
- **Evidence:** `E\summary.json:547,800-836`;
  `generator\js\ui\history.js:230-298`; `DEVELOPERGUIDE.md:453-489`;
  `generator\js\engine\pipeline.js:30-31,405-444`.
- **Blocked:** final activation/compatibility task scope, not further read-only analysis.

**Vietnamese message for the orchestrator to send:**

> **Q-ASTRA-1:** Hướng sửa giữ nguyên định nghĩa Normal và ngưỡng 90%, nhưng đổi đề của 64/100 seed mẫu.
> Em đề nghị phát hành bằng generatorVersion 3; đề đã lưu đầy đủ trong History v2 vẫn giữ nguyên.
> Link chỉ có seed và lịch sử cũ chỉ lưu công thức có thể sinh ra đề Normal khác.
> Anh chọn **A: chấp nhận cách này** (đề nghị), hay **B: cần giữ thêm bộ sinh v2 để tái tạo seed cũ**?
> B tăng phạm vi và bộ kiểm thử; giữ nguyên mọi đề cũ thì không thể sửa 17 ca trượt với cùng định nghĩa exact.

**[verified]** No supervisor question is raised in this independent round. **[assumed]** Global activation,
definition/threshold changes and a new full qualification publication remain alternatives requiring separate
scope/cost authority, not hidden prerequisites of the recommended scoped repair.

## 10. Evidence index

### 10.1 Current code and historical sources

All entries below are **[verified sources read]**.

| Area | Key references |
|---|---|
| Owner wording / repository rules | `docs\classic9-normal-hit-rate\request.md:12-21`; `AGENTS.md:5-35`; `docs\architecture.md:21-51` |
| Score, band, tier and reference floor | `generator\js\engine\difficulty.js:75-136,343-448,462-507,573-585` |
| Search, floors, caps, exactness and attempts | `generator\js\engine\digger.js:385-409,674-745,837-951,1158-1208,1690-1937,2114-2371` |
| Solver order | `core\js\engine\logical-solver.js:246-315`; techniques read in the runner's script order |
| UI Normal offer / warning / deadline | `generator\js\variants\classic.js:53-57`; `generator\js\ui\controls.js:145-154`; `result-view.js:59-82,156-185`; `locale.en.js:737-743`; `worker-client.js:483-506` |
| Tests / seeds / protocols | `generator\tests\manual\difficulty.test.js:1237-1379`; `generator\tests\soak.js:419-456,790`; `generator\tests\qualify.js:207-252`; `generator\tests\fixtures\qualification-records.js:35-45,104-151` |
| Retained and GP budgets | `generator\design.md:49,1269-1295,2055-2067`; `DEVELOPERGUIDE.md:1290-1343,1459-1467` |
| Requiredness introduction / target activation | `docs\difficulty-v3\notes.md:106-164,861-924`; commits `00647f9f`, `1d657b10`, `9563c631`, `091a44b6` |
| 86/100, 83/100, soak change | `docs\difficulty-v3\evidence\MS05r6b\evidence.md:229,314`; `target-scope-2026-11-14.md:322,367-430,804`; `qualification-checkpoint-2026-11-15.md:115-118,159` |
| Final retained finding / policy | `docs\difficulty-v3\limits-v3.md:59-83`; `after-2026-11-18.md:171`; `release-v3.md:90-93`; `tasks\difficulty-v3\MS18c-qualify-and-publish-offers.md:47-112`; `MS18e-release-evidence-closure.md:1-28` |
| Later generator work and qualification | `docs\improve-generating\plan.md:21-68`; `report.md:155-174`; `qualification-v5.md:12-34`; commit `21821238`; retained-finding commit `2b5bc354` |
| Read-only historical diff proof | `E\history-sources.txt:1-75`; generated by `E\summarize.cjs` with read-only Git commands |

### 10.2 Exact measurement invocations and kept outputs

**[verified] All engine runs used this wrapper from `Q:\git\sudoku`:**

```powershell
Set-Location Q:\git\sudoku
. Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
Invoke-Dv3Node -Task '<task below>' -NodeArgs @(<arguments below>) 6>&1 |
  Tee-Object -Append -FilePath docs\classic9-normal-hit-rate\evidence\sa-astra\runs.txt
```

In the table, `M` is the literal first argument
`docs\classic9-normal-hit-rate\evidence\sa-astra\measure.cjs`; all subsequent arguments are literal strings.
The two other scripts have that same directory prefix. `swap-witness` alone also passed **`-AllowExit1`**.
The helper contract was read at
`generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1:1-45` and
`tasks\improve-generating-v5\check-list.md:191-230`.

| Task | Node arguments after the script | Script/content snapshot | Result file / helper seconds |
|---|---|---|---|
| `S-AV14-astra-baseline-7000-7099` | `baseline 7000 100 baseline-7000-7099.json` | M; `measure-v1.cjs` | `baseline-7000-7099.json`; 88.322 |
| `S-AV14-astra-net-swap-pilot` | `net-swap 7000 10 net-swap-7000-7009.json` | M; `measure-v2.cjs` | `net-swap-7000-7009.json`; 6.910 |
| `S-AV14-astra-net-swap-7010-7099` | `net-swap 7010 90 net-swap-7010-7099.json` | M; `measure-v2.cjs` | `net-swap-7010-7099.json`; 28.497 |
| `S-AV14-astra-swap-witness` | none | `swap-witness.cjs` | `swap-witness.json`; 0.316, exit 1 retained |
| `S-AV14-astra-baseline-holdout8000` | `baseline 8000 100 baseline-8000-8099.json` | M; `measure-v3.cjs` | `baseline-8000-8099.json`; 31.832 |
| `S-AV14-astra-net-swap-holdout8000` | `net-swap 8000 100 net-swap-8000-8099.json` | M; `measure-v3.cjs` | `net-swap-8000-8099.json`; 23.085 |
| `S-AV14-astra-historical-target-isolation` | none | `history-compare.cjs` | `history-compare.json`; 199.328 |
| `S-AV14-astra-net-swap-qualification-inputs` | `net-swap 0 40 net-swap-qualification40.json qualification` | M; `measure-v3.cjs` | `net-swap-qualification40.json`; 13.020 |
| `S-AV14-astra-attempts16-original-misses` | `attempts16 misses 17 attempts16-original-misses.json` | M; `measure-v3.cjs` | `attempts16-original-misses.json`; 23.130 |
| `S-AV14-astra-net-swap-regression-inputs` | `net-swap 0 20 net-swap-regression20.json regression` | M; final `measure.cjs` | `net-swap-regression20.json`; 6.166 |

**[verified] Reproducibility:** each measurement JSON stores the executed command, input seeds or derivation,
Node/source/script identity and raw records. Earlier `measure.cjs` contents are frozen as `measure-v1.cjs`,
`measure-v2.cjs` and `measure-v3.cjs`; their bytes match the recorded script hashes. All use the runner's
`SOURCE_FILES` order, with in-memory patches only. Unused experimental modes in the script are **not measurements**.

**[verified] File-only reconciliation command**, no generation or timing:

```powershell
Set-Location Q:\git\sudoku
node docs\classic9-normal-hit-rate\evidence\sa-astra\summarize.cjs
```

It writes `E\summary.json` and `E\history-sources.txt`, recomputes cohort statistics and contracts, compares the
historical/current rows, reads the archived qualifier record and records all scratch-script hashes.
No production source, test, fixture, qualification list or guide was changed; no Git state-changing operation
was used.
