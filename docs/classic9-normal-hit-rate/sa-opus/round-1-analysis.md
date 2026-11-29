# Round 1 analysis (SA-Opus): classic9 Normal hit rate (S-AV14)

- **Author:** SA-Opus (solution architect, `claude-opus-5.5`). **Date:** 2026-11-29.
- **Repository state:** branch `fix/classic9-normal-hit-rate`, HEAD `ff78fc07` (request) on `78153fcb` (main). Engine
  source hash of every probe run here: `7f7cfcac...404c6e` (`evidence/sa-opus/*.json`, field `sourceHash`).
- **Request analysed:** `docs/classic9-normal-hit-rate/request.md` ("phân tích và tìm hướng sửa classic9 Normal 83/100
  (S-AV14)": analyse and find a way to fix classic9 Normal 83/100). The Discord reporting part of the request is the
  orchestrator's (progress-report skill), not part of this analysis.
- **Marking:** **[V]** verified here (code read with `path:line`, or a run with its record), **[A]** assumed.
- **Production code, tests, fixtures and guides were not edited.** Every engine variation below was applied in memory
  by scratch scripts (`docs/classic9-normal-hit-rate/evidence/sa-opus/`), every generating command ran through the
  timing lock helper (60 locked commands, 1,709 s in all, none near 540 s; `evidence/sa-opus/runs.txt`).

## 1. Summary

1. **Cause [V]:** all 17 misses used 8/8 attempts; 16 are shallow Normals (naked pair, 204-233), 1 an Easy fallback.
   94 % of dig samples end Easy at the 29-30-clue floor, and the local search that should rescue an attempt is inert
   there: it checks the floor on a swap before counting its addition, so only the 26 possible additions get rated.
2. **Not the seeds [V]:** 351/400 on seeds 7100-7499, pooled 86.8 % (95 % CI 83.5-89.5 %), qualification 36/40 (the
   offer edge); under rating v3 never >= 90 % (86 at MS05, 83 since MS06c2 with today's very puzzles).
3. **Recommendation, option A:** check a swap's clue floor and unit minimum on its net result (generator version 3).
   In memory: batch 100/100, 399/400, qualification 39/40, median 331 -> 126-139 ms, Easy 97 -> 100, no invariant
   failure, 62/520 pinned puzzles change (+15 exact, 0 lost), goldens identical, 11 offered cells 438 -> 439 hits.
4. **Risks:** some seeds give another puzzle once (version 3, hash refresh), quick-test pins to review, the
   requalification scope (owner, Q-OPUS-2), a residual miss rate of about 0.3-0.5 %.

## 2. Understanding of the request

**Business goal.** The default request of the Generator is classic9 Normal **[V]** (`generator/js/ui/store.js:36-37`,
`generator/js/engine/pipeline.js:25`). The owner wants the retained failure of the heavy assertion
`difficulty.test.js:1270-1273` ("hits the requested level in at least 90 % of the puzzles", 100 requests,
`SG.rng.create(7000 + i)`) analysed and a fix found, so that a Normal request reliably returns a puzzle that is rated
Normal **and needs a Normal technique** (rating v3 exactness, `digger.js:1922-1926`, `difficulty.js:405-414`).

**Users.** Everyone who opens the Generator (the default cell) and every link or history recipe of classic9 Normal;
indirectly Player users of exported Normal puzzles **[V]** (the Player does not load `digger.js`: 0 references in
`player/tests/node-runner.js`, `player/index.html`, `player/help.html`).

**Constraints.**
- The published level definitions (bands, weights, clue floors, tiers) and the test threshold are owner decisions
  (request brief; `AGENTS.md` "Do not weaken ... a test"). **[V]**
- A seed must stay deterministic and independent of the machine (`digger.js:2047-2048`, design §6.8 ⑥). **[V]**
- A search change needs a new generator version: "A later search change needs version 3"
  (`docs/improve-generating/plan.md:437-438`). **[V]**
- Budgets: §9.1 p95 target of classic9 Normal 2.627 s (`generator/design.md:1277`); the manual median budget 150 ms
  times the time factor 2 (`difficulty.test.js:1241-1243, 1363-1366`). **[V]**
- CI runs the quick tier only; heavy suites, hashes and qualification run only under owner-approved manifests
  (`AGENTS.md`; `tasks/improve-generating-v5/check-list.md` 4.5). **[V]**

**Assumptions.**
- A1 **[A]** The owner wants the 90 % threshold met by better generation, not by changing what Normal means; options
  that change the definition are listed as owner decisions (section 4).
- A2 **[A]** "Fix" covers the generator for every user, not only the 100 test seeds; I therefore measured other
  populations as well.
- A3 **[A]** One-time changes of the puzzle of some seeds are acceptable when the generator version is raised, as at
  MS06c2 and improve-generating-v5 (`USERGUIDE.md:101-107` states the policy); this is part of Q-OPUS-1.

## 3. Current state

### 3.1 The level and why "shallow" exists [V]

- classic9 Normal (`difficulty.js:131`): band [180, 400), `minClues` 29, `minCluesPerUnit` 1. Its technique floor is
  Easy's allowed set: nakedSingle, hiddenSingleBox, hiddenSingleLine, pointing, boxLine, nakedPair; its tier is
  hiddenPair, nakedTriple, hiddenTriple, nakedQuad, hiddenQuad (`spec` printed in every probe record).
- A sample is *exact* only with a complete canonical proof in the band that uses a tier technique
  (`digger.js:1922-1926`); in the band without it, it is *shallow* (`digger.js:1914-1916`), quality 0.5
  (`digger.js:1929-1938`).
- Arithmetic of the score (`difficulty.js:5-12, 257-295`): with naked pair as the hardest step, P = 120 and
  R >= 0.25 P = 30; V = 80 E / (E + 40) >= 30 once E >= 24. So **every classic9 puzzle whose hardest step is a naked
  pair scores >= 180** (and, in practice, < 400): it is rated Normal but needs no Normal technique. This is the whole
  shallow region of classic9 Normal; all 16 shallow misses are naked-pair puzzles (table 3.3).

### 3.2 The generation path (code) [V]

- `generate` (`digger.js:2089-2376`): up to 8 attempts on 81 cells (`digger.js:696-701`), each a fresh grid and up to
  12 dig samples (`digger.js:704`); a sample is stage A (random dig with the bounded technique oracle down to
  `round(0.47 x 81) = 38` clues, `digger.js:674, 1002`) then the guided stage down to the clue floor
  (`digGuidedSteps`, `digger.js:862-953`). An attempt without an exact sample runs one local search from its closest
  candidate (`digger.js:2291-2306`), capped per attempt at 1,024 full ratings and 32,768 proposals
  (`digger.js:718-719`), and after its first shallow state at 256 more ratings (`digger.js:738`).
- The local search's proposal (`digger.js:1798-1818`): `kind < 0.45` a removal, `0.45 <= kind < 0.9` a swap (removal
  plus addition), else an addition. **The clue floor and the unit minimum are checked on the removal alone, before the
  addition is drawn** (`digger.js:1802-1808`): a swap whose removal would cross the floor is skipped as a whole.
  At 29 or 30 clues every removal crosses the floor (30 - 2 < 29), so only pure additions survive: one per empty
  symmetry group, 26 of them (at 30 clues 25 empty pairs and the empty centre, at 29 clues 26 empty pairs). Each is
  rated once (the memo, `digger.js:1767-1772, 1823-1826`), and the search then burns the rest of the 32,768 proposals
  on skipped removals and memo repeats. The behaviour is unchanged since the rating v2 local search
  (`git show f69329c5:generator/js/engine/digger.js`, lines 1415-1436: the same block).
- The documented intent is a move set of "removal, swap of a full group for an empty one, addition" with the floors
  "kept" (`digger.js:1647, 1654`; `generator/design.md` §6.8 "Exact, shallow and the stops"). No document I found
  states that a swap must pass the floor before its addition. **My technical reading: a latent defect that became
  decisive when rating v3 made the tier required (MS05).**

### 3.3 The 17 misses of the batch, one by one [V]

Records: `baseline-plain-7000-7099.json` (the exact call of the test, options `{}`; 83/100) and
`baseline-diag-7000-7099.json` (the same call with `onCheckpoint`; identical puzzles). Reference: the filtered heavy
batch itself (`gd-normal-reference.json`): **83 of 100**, and today also its median-time test failed, 326 ms against
300 ms (host-active machine; it passed at MS18e) - a borderline that option A removes (section 4).

"Class": *shallow* = complete proof in the Normal band, and the reference certificate `certifyFloor` says the floor
solves it (`required: false`); *off-band* = best candidate outside the band. Every miss used all 8 attempts (the
attempt limit); no miss hit a time limit (the call has none) or the rating cap (largest attempt: 268 ratings).
"Dig samples" counts the 96 samples by outcome; "Local searches" gives how the 8 searches ended (`capHit`) and how
many of the proposal-capped ones rated exactly 26 candidates. "netSwap" is the same seed with option A in memory.

| Seed | Class | Achieved, score | Clues | Hardest (uses) | ms | Target | Dig samples exact / shallow / easy | Local searches | netSwap |
|---|---|---|---:|---|---:|---:|---|---|---|
| 7001 | shallow | normal 215 | 29 | nakedPair (1) | 988 | 211.6 | 0 / 4 / 92 | proposals 7, shallow 1 (26 r: 6) | exact 278, attempt 6 |
| 7009 | shallow | normal 229 | 30 | nakedPair (2) | 972 | 382.9 | 0 / 4 / 92 | proposals 8 (26 r: 7) | exact 273, attempt 4 |
| 7010 | shallow | normal 214 | 30 | nakedPair (1) | 787 | 222.6 | 0 / 2 / 94 | proposals 8 (26 r: 8) | exact 277, attempt 2 |
| 7013 | shallow | normal 233 | 30 | nakedPair (2) | 641 | 213.5 | 0 / 1 / 95 | proposals 7, shallow 1 (26 r: 6) | exact 267, attempt 3 |
| 7043 | off-band (Easy) | easy 129 | 30 | boxLine (3) | 528 | 200.6 | 0 / 0 / 96 | proposals 8 (26 r: 8) | exact 260, attempt 5 |
| 7053 | shallow | normal 204 | 30 | nakedPair (1) | 884 | 359.0 | 0 / 3 / 93 | proposals 8 (26 r: 5) | exact 252, attempt 3 |
| 7055 | shallow | normal 215 | 29 | nakedPair (1) | 1360 | 361.7 | 0 / 7 / 89 | proposals 8 (26 r: 5) | exact 264, attempt 4 |
| 7059 | shallow | normal 214 | 31 | nakedPair (1) | 1394 | 245.6 | 0 / 7 / 89 | proposals 8 (26 r: 6) | exact 275, attempt 1 |
| 7061 | shallow | normal 214 | 30 | nakedPair (1) | 921 | 222.7 | 0 / 3 / 93 | proposals 8 (26 r: 6) | exact 270, attempt 1 |
| 7069 | shallow | normal 223 | 29 | nakedPair (1) | 1059 | 378.5 | 0 / 5 / 91 | proposals 8 (26 r: 7) | exact 247, attempt 2 |
| 7076 | shallow | normal 214 | 30 | nakedPair (1) | 1145 | 315.2 | 0 / 4 / 92 | proposals 8 (26 r: 5) | exact 272, attempt 4 |
| 7080 | shallow | normal 224 | 30 | nakedPair (1) | 950 | 273.7 | 0 / 2 / 94 | proposals 8 (26 r: 4) | exact 258, attempt 1 |
| 7081 | shallow | normal 219 | 30 | nakedPair (1) | 922 | 271.0 | 0 / 4 / 92 | proposals 8 (26 r: 5) | exact 293, attempt 2 |
| 7082 | shallow | normal 209 | 30 | nakedPair (1) | 1098 | 196.3 | 0 / 5 / 91 | proposals 8 (26 r: 6) | exact 236, attempt 4 |
| 7087 | shallow | normal 214 | 30 | nakedPair (1) | 1146 | 251.0 | 0 / 7 / 89 | proposals 7, shallow 1 (26 r: 6) | exact 255, attempt 1 |
| 7092 | shallow | normal 216 | 30 | nakedPair (1) | 1095 | 394.6 | 0 / 5 / 91 | proposals 8 (26 r: 7) | exact 252, attempt 3 |
| 7099 | shallow | normal 209 | 30 | nakedPair (1) | 1285 | 212.1 | 0 / 5 / 91 | proposals 8 (26 r: 7) | exact 290, attempt 2 |

Every miss carries `attempts 8, samples 96`; the 16 shallow ones the warnings `difficulty.approximate,
difficulty.shallow`, 7043 only `difficulty.approximate`. The full table with the uses of every technique is
`evidence/sa-opus/miss-table.md` and `analyze-baseline.txt`.

**Batch-wide mechanics [V]** (`baseline-diag-7000-7099.json`, computed by `analyze.cjs` and `local-count.cjs`; output
in `analyze-baseline.txt`):

| Quantity | Value |
|---|---|
| Attempts in the 100 requests | 404; 83 successful: **20.5 % per attempt**, so 8 attempts give 1 - 0.795^8 = 84 % |
| Dig samples | 4,417: exact 66 (1.5 %), shallow 188 (4.3 %), Easy 4,163 (94.2 %) |
| Clues of the samples | 29: 821, 30: 3,355, 31-34: 241 (94.5 % at 29-30) |
| Hardest step of the Easy samples | singles 3,616, pointing 433, box/line 114 |
| Attempts with a local search | 338; ended exact 17, at the proposal cap 315, by the shallow allowance 6 |
| Proposal-capped searches that rated exactly 26 candidates | 259 of 315 |
| Exact results found by | a dig sample 66, the keeper of a local search 17 |
| Attempts used by the exact results | 1: 23, 2: 17, 3: 10, 4: 8, 5: 9, 6: 9, 7: 6, 8: 1 |
| Exact puzzles | hardest hiddenPair 67, nakedTriple 13, hiddenTriple 3; scores 234-385, median 264; 29-34 clues |

So the mechanism is twofold: the dig reaches the floor before the puzzle needs a tier technique (most samples are
singles-only), and the rescue cannot move at the floor. The shallow allowance (256) is not the limit: with
`SHALLOW_SEARCH_RATINGS = Infinity` the batch stays at **83/100** (`alternatives/allowance-inf-7000-7099.json`).

### 3.4 Property of the level, not of the seeds [V]

| Population (classic9 Normal, current source) | Exact | Record |
|---|---:|---|
| GD batch, `SG.rng.create(7000 + i)`, i = 0..99 | 83 / 100 | `baseline-plain-7000-7099.json`, `gd-normal-reference.json` |
| Same call, seeds 7100-7499 | 351 / 400 (48 shallow, 1 Easy) | `pop-baseline-7100-7499.json` |
| Pooled | 434 / 500 = 86.8 % (Wilson 95 %: 83.5-89.5 %) | the two records |
| Final requalification cell (pipeline, base 20260601), replayed here | 36 / 40 (4 shallow: 215, 243, 214, 239) | `qualification/classic9-normal-baseline.json`; recorded in `generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/classic9-normal.json` |
| Soak cell, seed base 20260101 (12 requests) | 10/12 (MS06a), 11/12 (MS06d, MS18a), 10-11/12 (MS18b by allowance) | `docs/difficulty-v3/target-scope-2026-11-14.md:322, 804`; `evidence/MS18a`, `evidence/MS18b/logs` |

The rate of the level is about 87 %, below 90 % with 95 % confidence; the batch's 83 is a somewhat unlucky draw of
that rate. The qualification offers Normal at exactly its threshold (36/40,
`docs/difficulty-rating/qualification.md:37-40, 95-96`). Its seeds are fixed, so the unchanged engine reproduces 36/40
(verified, `qualification/classic9-normal-baseline.json`); but any later change that reshuffles these requests is a
fresh draw, and at a rate of 0.87 the protocol keeps the level offered with probability 0.45 only (0.39 in the first
round, 0.06 after the second; exact binomial arithmetic, not a run) - the default level of the app could be hidden.

### 3.5 Was it ever >= 90 %, and what changed [V]

Bisect of the batch on historical commits, sources read with `git show` into memory (`bisect.cjs`, locked):

| Commit | Step | Exact / 100 | Note |
|---|---|---:|---|
| `50eeec5d` | MS01 (rating v2 exactness: "rated in the band") | 99 | 73 of the 99 in-band puzzles have naked pair as hardest step: shallow under rating v3 |
| `00647f9f` | MS05: required exactness, tier-first guided objective, local search allowance | 86 | equals MS05r6b's 86 (`docs/difficulty-v3/evidence/MS05r6b/gd/classic9-normal.json`) |
| `091a44b6` | MS06c2: the target policy activated | 83 | lost 7009, 7010, 7053, 7059, 7092; gained 7035, 7057; 65 of 100 puzzles as at MS05 |
| `1ee14fcf` | MS07b | 83 | the same 100 puzzles as today |
| `78153fcb` | today | 83 | the same 100 puzzles and 17 misses as at MS06c2 |

So the 90 % line was met only under the rating v2 meaning of "exact"; with the required tier (MS05) the batch fell to
86, and the target policy reshuffled it to 83 (it moved the soak cell the other way, 10 -> 11 of 12, which is the
"change" behind `target-scope-2026-11-14.md:804`). Nothing since MS06c2 has changed these 100 puzzles.

### 3.6 What a user gets today [V]

About one default request in eight (49/400 on 7100-7499) returns the closest candidate: a puzzle labelled Normal by
its score (204-251) that the Easy techniques solve, with the yellow alert "The generator could not hit the requested
level exactly, so this is the closest puzzle it found." and "The puzzle is in the requested score band but does not
need a technique from the Normal tier.", one "Retry with a different seed" button (`result-view.js:1-10, 26-31`;
`locale.en.js:737-742`), and the slowest generation of the cell (all 8 attempts, 0.5-1.4 s in Node). Rarely (2 in 500)
an Easy puzzle (score 129-131).

## 4. Options

All numbers on the batch seeds 7000-7099 unless stated, from one locked run each (`alternatives/`, `levels/`,
`hashes/`, `goldens/`, `qualification/`). Baseline: 83/100, median 331 ms, p95 1,115 ms, max 1,403 ms, 41.9 s.

| Id | Option | Exact | Median / p95 / max ms | Puzzles changed / 100 | Definition change | Scope of change |
|---|---|---:|---|---:|---|---|
| **A** | **Net floor for local-search swaps** (`netSwap`) | **100** (399/400 on 7100-7499; qual. 39/40) | **131 / 802 / 1,201** | 64 | no | shared local search, all levels and variants |
| A2 | A, and a pure removal at the floor becomes a swap too (`netSwapAll`) | 100 | 201 / 887 / 1,709 | 65 | no | as A, more trajectories change |
| B | 16 attempts instead of 8 (`attempts=16`) | 98 | 344 / 1,564 / 2,148 | 16 | user-visible default | attempt policy (`defaultMaxAttempts`) |
| C | 24 dig samples per grid (`tries=24`) | 97 (one loss) | 232 / 1,107 / 1,641 | 45 | no | every level and variant |
| D | No shallow allowance (`allowance=inf`) | 83 | 302 / 1,129 / 1,386 | 1 | no | no effect: the allowance is not the limit |
| E | Guided stage starts at 60 % clues (`guidedStart=0.6`) | 91 (9 losses, 17 gains) | 306 / 1,180 / 1,554 | 100 | no | every level and variant |
| F | Normal clue floor 29 -> 27 (`minClues=27`) | 98 | 172 / 864 / 1,447 | 67 | **yes (owner)** | Normal of every variant (scaled floors) |
| G | Naked pair counts as a Normal technique (`npTier`) | 99 | 33 / 227 / 535 | 60 | **yes (owner)** | the meaning of Normal, every variant |
| H | Lower the test threshold, or keep S-AV14 as an accepted finding | 83 | unchanged | 0 | **test (owner)** | none in the engine |

### Option A - net floor for local-search swaps (recommended)

- **Design.** In `runLocalSearch` (`digger.js:1798-1818`) a proposal keeps its draws (`kind`, the removed group, the
  added group). A pure removal keeps today's check. A swap (`additions && 0.45 <= kind < 0.9`) whose removal alone
  would cross the clue floor or a unit minimum is no longer skipped: its addition is drawn as today, and the floors are
  checked on the net candidate (`clues - |removed| + |added| >= minClues`, and every unit the removed group touches
  keeps `minCluesPerUnit` after the addition). Everything after the proposal is unchanged: the uniqueness check of a
  move that removes clues (`uniqueWithin`), the full rating, the keeper offer, `preferRated`, the caps, the allowance.
  Greater-Than is untouched (it has no additions, `digger.js:1765`). Random draws are identical to today until the
  first floor-crossing swap draw, where one `rng.int(empty.length)` is added; the result stays deterministic.
- **Evidence [V].** In memory (`probe.cjs --patch=netSwap`): batch 83 -> **100**; 7100-7499 351 -> **399** (one loss,
  7130: exact 246 at attempt 7 -> shallow 208 after 8 attempts, 1.9 s; 49 gains); qualification cell 36 -> **39/40**;
  median 331 -> 131 ms (pop. 309 -> 139), total time -44 % / -31 %; per-attempt success 20.5 % -> 53.8 %; exact
  results now found by the local search 68 times (17 before). The exact puzzles keep their character: scores
  p10/p50/p90 241/262/304 -> 243/263/301, hidden pair 84 % -> 87 % of exact puzzles, mean clues 30.7 -> 30.2
  (`netswap-diag`, `pop-netswap`). The batch's per-puzzle assertions (I1, I2/I3/I6, I5, technique set, I7, symmetry)
  and the unit minimum held on every checked puzzle: 100 of 100 on the batch seeds (`netswap-check-7000-7099.json`,
  the plain call: median 126 ms, p95 776 ms), 400 of 400 on 7100-7499 and 100 of 100 at each of the 6 other offered
  levels.
- **Other classic9 levels [V]** (`levels/*`, 100 requests each, baseline -> A): veryEasy 100 -> 100 (0 puzzles
  changed); **Easy 97 -> 100** (32 changed, median 202 -> 38 ms); Hard 100 -> 100 (1 changed); Expert 100 -> 100
  (11 changed, p95 476 -> 374 ms); Master 100 -> 100 (0); Nightmare 100 -> 100 (0 changed, 62.7 -> 64.0 s).
- **Other variants [V].** The 520 regression records computed with A (`hashes/netswap-a.json`,
  `hashes/netswap-killer-hard.json`; my loader reproduces the fixture: 0 of 100 differ at baseline,
  `hashes/baseline-sample.json`): **62 of 520 change**, in classic6/hard 6 (exact 18 -> 20), classic9/easy 7
  (19 -> 20), classic9/normal 18 (16 -> 20), classic9/expert 4 (20 -> 20), diagonalX/easy 7 (14 -> 17), samurai/easy 2
  (11 -> 13), butterfly/normal 4 (20 -> 20), flower/normal 2 (20 -> 20), wordoku/normal 12 (17 -> 20); seed by seed
  over these 200 records 15 become exact and none stops being exact; the other 17 combinations, Killer and
  Greater-Than included, are identical. Replay goldens G01-G14: 14 of 14 identical in puzzle and dig log
  (`goldens/`), so the wire fixtures G09-G13 change only in their provenance version. A screen of
  11 offered cells with their 40 qualification requests each (`qualification/*`): hits 438 -> 439 (classic6/hard
  +1; sohei/normal one gain and one loss, 39 -> 39), cell time 103.0 -> 90.6 s, no cell slower than +7 %
  (diagonalX/normal 1.71 -> 1.83 s), every baseline hit equal to the recorded qualification.
- **Cost.** About 30 lines in `digger.js` plus a version bump; small. **Risk.** Low on correctness (no oracle or rating
  change; uniqueness still checked); moderate on churn (version 3, 62 hashes, quick-test pins, requalification).
- **Effect on users.** Default requests almost always exact (2 approximate in 540 measured requests instead of about
  one in eight) and about twice as fast; Easy too. One-time: a link or recipe of an affected seed may give another
  puzzle (the documented version policy); stored history puzzles open as saved; version-2 cache entries are not served.

### Option A2 - every removal draw at the floor becomes a swap

Also 100/100, but slower than A (median 201 ms, max 1,709 ms) and it changes more random trajectories. **Not
recommended**; A is the minimal correction of the stated move set.

### Option B - more attempts (attempt policy)

98/100, slower tails (p95 1,564 ms, max 2,148 ms) and the default "8 up to 81 cells" is user-visible
(`USERGUIDE.md:236`, `digger.js:686-701`); it hides the defect instead of fixing it. Owner decision if wanted.

### Option C - more dig samples per grid

97/100, median 232 ms; `DEFAULT_DIG_TRIES` is global, so every level and variant changes. Not the cause.

### Option D - shallow allowance Infinity

No effect (83/100): the searches end at the proposal cap, not at the allowance. Rejected; it proves the diagnosis.

### Option E - start the guided stage with more clues

91/100 with `GUIDED_START = 0.6` (global constant, every level and variant changes), no speed gain. Weaker than A;
could be studied later as a complement, not needed.

### Option F - lower Normal's clue floor (owner decision)

98/100 and faster with 27 clues (42 of its 98 exact puzzles have 27-28 clues), but it changes a published definition
(`generator/design.md` §6.7 table, `TABLE` in `difficulty.js:131`), the floor of Normal on every variant that derives
it (scaled by `cellCount / 81` unless a variant declares `clueFloor`), Normal's look (fewer clues), all their hashes
and the qualification. Not needed if A is approved.

### Option G - count naked pair for Normal, or accept shallow results (owner decision)

99/100 and very fast, because the generator then stops at the first naked-pair puzzle: 76 of its 99 exact puzzles
have naked pair as hardest step (`alternatives/nptier-7000-7099.json`), puzzles that the Easy techniques solve. It
reverses rating v3's required-tier rule (design §6.7 "Floor and tier"), changes every variant's Normal and the rating
model. Not recommended.

### Option H - test level (owner decision)

Lowering the 90 % line (or keeping S-AV14 as an accepted finding, its status since MS18e, `release-v3.md:36`) changes
nothing for users and leaves the default cell at the edge of its offer. Not a fix; only as a fallback if A is refused.

**Recommendation: A.** It is the only option that removes the cause, needs no definition change, raises or keeps the
hit count of every measured cell (single seeds can move either way: +49/-1 on 7100-7499), and makes the default
request faster. Its cost is bookkeeping that the project already knows how to do (a generator version, a hash refresh,
a requalification of the owner's chosen scope).

## 5. Proposed plan

### 5.1 Engine (`generator/js/engine/digger.js`)

Replace the proposal block of `runLocalSearch` (`digger.js:1800-1818`) by, in outline (names are the task's choice):

```js
const kind = rng.next();
const full = groups.filter(function (g) { return isFull(g, cand); });
let net = false;                                   // floors to check on the result of a swap
if (kind < 0.9 && full.length > 0) {
  removed = full[rng.int(full.length)];
  const crosses = clues - removed.length < ctx.minClues ||
    (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit));
  if (crosses && !(additions && kind >= 0.45)) { stats.skipped++; continue; }   // pure removal: as today
  for (...) cand[removed[i]] = 0;
  net = crosses;
}
if (additions && (kind >= 0.45 || removed === null)) { ...draw and apply `added` exactly as today... }
if (net && (added === null || clues - removed.length + added.length < ctx.minClues ||
    !unitsFilledAfterSwap(model, unitClues, removed, added, ctx.minCluesPerUnit))) {
  stats.skipped++;
  continue;
}
```

`unitsFilledAfterSwap` is `unitsStayFilled` with the added cells counted (decrement the removed, increment the added,
test the units of the removed cells, restore), O(cells x units per cell). My in-memory patch (`probe.cjs`,
`swapReplacement`) checked every unit of the candidate instead; the two are equivalent while the state meets the unit
minimum, which every start state of the search does (the dig and the refinement keep it). Comments: the search header
(`digger.js:1643-1667`) says that the floors are checked on the candidate a move produces.

### 5.2 Version and compatibility

- `SG.pipeline.GENERATOR_VERSION` 2 -> **3**, `SUPPORTED_GENERATOR_VERSIONS` `[3]` (`pipeline.js:30-31`), no
  version-2 branch, as improve-generating-v5 did with version 1 (a link carries no version, so a version-2 path would
  serve only the harness). Effects, all through existing mechanisms: the cache key holds the generator version
  (`DEVELOPERGUIDE.md:440-441`), so version-2 entries are not served; history stored puzzles keep opening as saved and
  recipes regenerate with version 3 (`DEVELOPERGUIDE.md:481-490`); exported documents keep the `provenance` version
  they state; wire v2 carries `generatorVersion: 3`.
- **Regression hashes:** expected 62 of 520 to change (list in section 4); refreshed only through the approved command
  (`node tests/perf.js --update-hashes` or the bounded `--hash-record`/`--hash-merge` flow), each changed key named
  with its cause. **Goldens:** expected unchanged. **Wire fixtures** G09-G13: provenance version only
  (`tests/replay-fixtures.js --write`). **Help examples:** snapshots with their puzzle text, not regenerated
  (`player/js/ui/help-examples.js:1-14`) - unchanged. **Player:** no file changes.
- **Qualification lists:** see Q-OPUS-2; any newly qualifying level (for example wordoku/normal, 17 -> 20 of 20 in
  its hash corpus) is published only by a separate owner decision, as in improve-generating-v5 T23.

### 5.3 Tests (quick tier, existing suites)

- New focused cases where the local-search seams already live (`generator/tests/suites/pipeline.test.js`, the
  `sampling()` / `withRater()` harness of the "recovery" describe, around lines 2651-2910): (1) a search started from a
  scripted sample exactly at the clue floor rates swap candidates with the same clue count (fails today: only additions
  are rated); (2) no rated candidate is below the floor or below a unit minimum, and a pure removal at the floor is
  never rated; (3) a swap that would leave a unit under its minimum after the addition is refused, one whose addition
  refills it is allowed; (4) Greater-Than's sign branch proposes no addition (unchanged).
- Version pins: `pipeline.test.js:1252-1258`, `digger.test.js:953` (passes `generatorVersion: 2`), `cache.test.js:1514`,
  `export.test.js:911` (to be read in the task: claims stay as stated).
- Expect **[A]**, and review one by one with the pack author, pins of real seeds whose local search reaches the floor
  (`pipeline.test.js` recovery counts, `digger-target.test.js` local-search cases, the `smoke` hash sample). Nothing is
  re-pinned without its cause; the heavy suites are not edited.

### 5.4 Documents (both languages where a guide is concerned)

`generator/design.md` §6.8 (local search: floors checked on the net result of a move; version 3), `DEVELOPERGUIDE.md`
/ `.vn.md` (generator version 3, lines 236-238 / 221-222), `USERGUIDE.md` / `.vn.md` ("Rating version
compatibility", lines 101-107 / 105: generator version 3 changes some puzzles of a seed), the S-AV14 status
(`docs/classic9-normal-hit-rate/`, and the comment lines of `.github/workflows/pull-request.yml:19` and
`pages.yml:19` that cite 83 of 100), `docs/difficulty-rating/qualification.md` only if a requalification runs.

## 6. Acceptance

| # | Criterion | How it is verified |
|---|---|---|
| B1 | A default request (classic9 Normal) returns an exact puzzle in >= 99 % of requests | probe of seeds 7000-7499 on the final source (expected 499/500 as measured), locked |
| B2 | No offered level of any variant loses its offer; no offered cell's p95 exceeds its §9.1 target because of the change | the requalification of the scope chosen in Q-OPUS-2 |
| B3 | Normal puzzles keep their character | exact puzzles of B1: score median within 255-270, hidden pair still the most common hardest step |
| T1 | S-AV14 passes: >= 90 of 100 exact, and the other 7 Normal batch tests pass (median < 300 ms) | the filtered heavy batch, locked, `--results` JSON |
| T2 | The other classic9 GD batches and the confusion matrix pass | the GD describe per level, locked |
| T3 | Changed regression keys are exactly those of the task's change report, every one with its cause; the other records equal | bounded hash check, then the approved update |
| T4 | Goldens G01-G14 unchanged; wire fixtures differ only in `generatorVersion` | `tests/replay-goldens.js --check`, `tests/replay-fixtures.js --check` |
| T5 | New quick tests fail on the old code and pass on the new one; Generator and Player quick sets green | quick sets (shards per `recovery-quick-cost.md`), and a run of the new cases against the old `digger.js` |
| T6 | Deterministic: the same seed twice gives the same puzzle; trace-independent | existing `I4` and pipeline tests |

## 7. Risks and mitigations

| Risk | Effect | Mitigation |
|---|---|---|
| Changed puzzles for some seeds | links and recipes of affected cells give another puzzle once | generator version 3 and the documented policy; stored history puzzles unaffected |
| Quick-test pins on real seeds | failing quick tests | the task lists every failure with its cause; pack-author review; no blind re-pin |
| A cell where the search now rates many candidates without success | slower requests (up to 1,024 ratings per attempt instead of about 26) | measured: no cell slower beyond +7 %; the requalification p95 check (Q-OPUS-2); the caps are unchanged |
| A rare loss (7130 exact -> shallow; sohei/normal one loss) | single misses | net effect +49/-1 and +2/-1; acceptance on rates, not on single seeds |
| Implementation differs from the in-memory patch | different numbers | the task re-measures B1/T1 on the real code; the patch text is in `probe.cjs` (`swapReplacement`) as the reference |

**Performance.** Measured faster for classic9 Easy, Normal and Expert, equal elsewhere. **Tests.** New quick cases,
version pins, reviewed real-seed pins; the heavy suites unchanged. **Documents.** Section 5.4.

## 8. Effort and phasing (outline for break-tasks)

| Task | Content | Effort |
|---|---|---|
| T1 | Engine change (5.1), comments, focused quick tests (5.3), version 3 and its pins, guides and design (5.4), the Generator quick set (the Player's too if a shared file is touched) | Dev-Sonnet about 3-4 h; review 30 min |
| T2 | Artifacts: bounded 520-hash check and change report, approved hash refresh, goldens check, wire fixtures `--write` | about 15 min machine, 1 h work |
| T3 | Heavy evidence: GD classic9 (7 levels, per-level shards) and the confusion matrix; S-AV14 closure record | about 6 min machine |
| T4 | Requalification of the owner's scope (Q-OPUS-2; recommended: all 135 cells, one merged record); publication of a newly qualifying level only by a separate owner decision | about 80 min machine (all 135 cells at the v5 cell times; 17 min for the offered cells only) |

Order: T1 -> T2 -> T3 -> T4; T2-T4 run under an owner-approved priced manifest.

## 9. Questions

### Q-OPUS-1 (owner) - approve the engine fix and generator version 3?

- **(a) Recommended:** apply option A to every level and variant, as generator version 3. Measured: classic9 Normal
  83 -> 100 of 100 (399/400 on 400 other seeds), Easy 97 -> 100, about twice as fast; some seeds give another puzzle
  (62 of the 520 pinned ones, none less exact); history puzzles open as saved.
- **(b)** Option A for classic9 Normal only: fewer changed puzzles, but a special case in shared code and the same
  defect left in Easy, Wordoku and the multi-grid boards; still a version 3.
- **(c)** No engine change: choose instead F (Normal clue floor 29 -> 27), G (naked pair counts for Normal) or H
  (threshold or accepted finding); F and G change what Normal means on every variant.
- Evidence: sections 3.2, 3.3, 4.

*Discord (VI):* Q-OPUS-1: Nguyên nhân S-AV14 là bước tìm kiếm cục bộ bị kẹt ở ngưỡng 29 gợi ý: phép hoán đổi (bỏ một
cặp gợi ý, thêm một cặp khác) bị chặn vì ngưỡng được kiểm tra trước khi tính phần thêm vào. Đề xuất (a): kiểm tra
ngưỡng trên kết quả cuối của phép hoán đổi, cho mọi mức và mọi biến thể, nâng trình sinh đề lên phiên bản 3. Đo thử:
Normal 83 -> 100/100 (399/400 trên 400 seed khác), Easy 97 -> 100, nhanh gấp khoảng 2 lần; một số seed sẽ ra đề khác
(62/520 đề mẫu, không đề nào kém chính xác hơn). (b) chỉ sửa cho classic9 Normal; (c) không sửa máy mà đổi định nghĩa
mức hoặc ngưỡng test. Khuyến nghị: (a).

### Q-OPUS-2 (owner) - how much heavy validation and requalification after the change?

- **(a) Recommended:** full requalification of the 135 cells (about 80 min machine at the v5 cell times,
  4,754 s; the v5 manifest bound was 11,558 s) plus the GD batches, the hash refresh and the goldens check: every
  offer is measured on version 3 in one merged record, as after improve-generating-v5 (the merge accepts only cells
  of the current source, `generator/tests/fixtures/qualification-records.js:427-430`); a hidden level that now
  qualifies (wordoku/normal is a candidate) is published only by a separate owner decision.
- **(b)** Requalify the 85 offered cells only (about 17 min machine, 1,021 s at v5) plus the same checks: protects
  every current offer, but gives per-cell records without a merged qualification record (named gap), and hidden cells
  keep their version-2 measurement.
- **(c)** Minimal: GD batches, hashes and goldens only (about 10 min); the offer lists keep the version-2 measurement,
  recorded as a named gap.
- Evidence: section 4 (screen of 11 offered cells, 520 hashes), `generator/tests/artifacts/improve-generating-v5/
  evidence/T22b/cells/*.json` (cell times).

*Discord (VI):* Q-OPUS-2: Sau khi sửa, cần kiểm chứng nặng tới mức nào? (a) Chạy lại toàn bộ qualification 135 ô
(khoảng 80 phút máy) cùng GD, hash và goldens: mọi mức được đo lại trên phiên bản 3 trong một bản ghi gộp; mức ẩn nào
đạt chuẩn sẽ chờ anh quyết định công bố. (b) Chỉ chạy lại 85 ô đang cung cấp (khoảng 17 phút máy): bảo vệ các mức đang
cung cấp nhưng không có bản ghi gộp. (c) Tối thiểu: GD, hash và goldens (khoảng 10 phút), danh sách mức giữ số đo
phiên bản 2. Khuyến nghị: (a).

No question for the supervisor: the reading of the floor check as a defect (3.2) and every implementation detail of
section 5 are within the pack author's authority; whoever holds evidence that the removal-first check was intended
should raise it, and it would then go to SA-Fable.

## 10. Evidence index

All under `docs/classic9-normal-hit-rate/evidence/sa-opus/` unless a path says otherwise; JSON records carry their
argv, source hash and per-request rows. Locked runs and seconds: `runs.txt` (60 commands, 1,709 s).

| File | What |
|---|---|
| `probe.cjs` | engine loader (node-runner order) and in-memory patches (`netSwap`, `netSwapAll`, `attempts`, `tries`, `allowance`, `minClues`, `guidedStart`, `npTier`); `--diag` checkpoints, `--check` the batch's per-puzzle assertions |
| `analyze.cjs`, `compare.cjs`, `miss-table.cjs`, `local-count.cjs` | file-only analysis, before/after comparison, the miss table (`miss-table.md`), the local-search and sample counts |
| `hashes.cjs`, `goldens.cjs`, `qual.cjs`, `bisect.cjs` | regression records, golden requests, qualification-cell replay, historical commits (`git show`, in memory) |
| `gd-normal-reference.json` | the filtered heavy batch on today's source: 83/100, median 326 ms against 300 |
| `baseline-plain-7000-7099.json`, `baseline-diag-7000-7099.json` | the batch call: 83/100, checkpoints and floor certificates |
| `netswap-diag-7000-7099.json`, `netswap-check-7000-7099.json` | option A: 100/100 (with checkpoints; and the plain call with the invariant checks) |
| `pop-baseline-7100-7499.json`, `pop-netswap-7100-7499.json` | 351/400 against 399/400, with invariant checks |
| `levels/<level>-{baseline,netswap}-7000-7099.json` | the 6 other offered classic9 levels |
| `alternatives/*.json` | options A2, B, C, D, E, F, G |
| `hashes/baseline-sample.json`, `hashes/netswap-a.json`, `hashes/netswap-killer-hard.json`, `hashes/baseline-changed.json` | 520 regression records |
| `goldens/baseline.json`, `goldens/netswap.json` | 14 golden requests |
| `qualification/<cell>-{baseline,netswap}.json` | 12 qualification cells replayed |
| `bisect/normal-<commit>.json` | 50eeec5d, 00647f9f, 091a44b6, 1ee14fcf |
| `analyze-baseline.txt` | output of `analyze.cjs` (with `--misses`) and `local-count.cjs` for the baseline and option A diag records (the counts of 3.3) |
| `comparisons.txt` | `compare.cjs` of every before/after pair (levels, population, alternatives): identical puzzles, transitions, times |

**Process notes.** (1) Independence: before my measurements a directory listing showed the *file names* of
`evidence/sa-astra/` (two of them mention a swap); I opened none of them. After my option A measurements (every record
above except `netswap-check-7000-7099.json`, a re-run of the same patch with the invariant checks), a `grep` over
`docs/` returned three lines of `sa-astra/round-1-analysis.md`: a heading recommending final-state floors for local
swaps and two lines on the net clue count and its tests. My diagnosis comes from my own records (the 26-rating searches
of 3.3), my option A runs preceded that grep, and I have not read SA-Astra's analysis. (2) The reference batch's
median-time failure (326 ms) is a machine-load observation on a shared, host-active machine; it is not part of S-AV14.
(3) The quick-test pins named in 5.3 are expectations **[A]**: the quick suites cannot load an in-memory patch, so no
quick test was run against option A.
