# Round 1 cross-review (SA-Opus) of SA-Astra's analysis

- **Author:** SA-Opus. **Date:** 2026-11-29. **Reviewed:** `docs/classic9-normal-hit-rate/sa-astra/round-1-analysis.md`
  and every file of `docs/classic9-normal-hit-rate/evidence/sa-astra/` it cites.
- **Method:** SA-Astra's code claims re-read in the code; its numbers recomputed from its own evidence files (not from
  its report) and compared with my records (`docs/classic9-normal-hit-rate/evidence/sa-opus/`). Everything below is
  file-only or read-only Git (`git diff --stat 21821238 78153fcb -- generator/js core/js`); **no new generating run was
  needed for this review**. **[V]** verified, **[A]** assumed, as in my analysis.

## 1. Agreements

| # | Point | Basis |
|---|---|---|
| A1 | 83/100 on the batch: 16 shallow naked-pair Normals and one Easy fallback (7043); all 17 used 8 attempts / 96 samples; no time limit is involved | **[V]** both analyses; SA-Astra's `baseline-7000-7099.json` and my `baseline-plain-7000-7099.json` hold the **same 100 puzzles** (digests equal 100 of 100) |
| A2 | The 136 local searches of the misses ended 133 at the proposal cap and 3 at the shallow allowance; 7010 made 38 full ratings per attempt (12 + 26) | **[V]** both analyses; my miss table agrees seed by seed |
| A3 | Cause: `runLocalSearch` checks the clue floor and unit minimum on the removal of a swap before its addition is counted (`digger.js:1802-1808`) | **[V]** both; SA-Astra cites 1799-1824, the same block |
| A4 | Fix: check the floors on the final candidate, keep caps, targets, rating, tier, threshold; generator version 3, rating version 3, supported generation `[3]`, stored history puzzles keep opening as saved | **[V]** both |
| A5 | The 86 -> 83 history: 86 at `00647f9f`, 83 from `091a44b6`, losses 7009, 7010, 7053, 7059, 7092, gains 7035, 7057; today's 100 puzzles equal those of `091a44b6` | **[V]** both bisects; 35 puzzles differ between the two commits in both |
| A6 | Qualification inputs: 36/40 today, 39/40 with the fix, remaining miss index 13 (seed 3579566116, shallow 218) | **[V]** SA-Astra's `net-swap-qualification40.json` and my `qualification/classic9-normal-netswap.json`; its derived seeds equal the T22b record's |
| A7 | 16 attempts gives 98/100 (7043, 7076 stay shallow); the allowance is not the limit | **[V]** both |
| A8 | Definition, band, tier, clue-floor and threshold changes are owner alternatives, not the fix | both |
| A9 | Production generation sources are unchanged since `21821238` (PR #3) | **[V]** `git diff --stat 21821238 78153fcb -- generator/js core/js` is empty |
| A10 | Most code and document citations are correct | **[V]** checked: `qualify.js:640-646` (merge needs the current sources), `cache.js:132-135` (key holds `g` + generator and `r` + rating version), `pipeline.js:412-444` (`fromWire` accepts any integer version >= 1), `worker-client.js:483-506` (timed result), `controls.js:145-154`, `logical-solver.js:262-285` (each step restarts at the cheapest finder), `replay-wire.js:15-19` (G09-G13 carry `generatorVersion: 2`), `smoke.test.js:16-19, 68-76`, `design.md:49` (G1: 9x9 Normal < 150 ms p95), `qualification-records.js:35-45`, `qualification-v2.md:15-18, 119` |

SA-Astra also adds two things I did not have and that I adopt: an independent holdout, 8000-8099 (91/100 at baseline,
100/100 with the fix, 54 puzzles changed, none of the 91 losing exactness, attempts 340 -> 182, full ratings
15,187 -> 20,963; **[V]** recomputed from its two records), and the negative diagnostic `swap-witness.json` (no single
equal-sized swap of the final fallback of 7043, 7001 or 7009 is exact), which shows that the fix works through search
paths, not through one swap of the returned puzzle.

## 2. The two patches compared

| Aspect | SA-Opus `netSwap` (`evidence/sa-opus/probe.cjs`, `swapReplacement`) | SA-Astra `net-swap` (`evidence/sa-astra/measure.cjs:24-57`) |
|---|---|---|
| Scope | every level and variant | only `model.variantId === 'classic9' && spec.level === 'normal'`; production design: a registry opt-in `localSearchPolicy: { normal: 'final-state-floors' }` on classic9 |
| Where the check sits | keeps today's removal-only check; when it fails on a swap draw (`additions && kind >= 0.45`), draws the addition as today and checks the net candidate; a pure removal at the floor is skipped as today | in the scoped cell, drops the removal-only check and validates every non-sign move once on the final state, just before the memo |
| Clue floor | `clues - removed + added >= minClues` | the same |
| Unit minimum | every unit of the candidate | every unit, from `unitClues` minus the removed cells plus the added ones |
| Random draws | identical to today except one `rng.int(empty.length)` for a floor-crossing swap | the same draws (a crossing pure removal draws no addition in either) |

**Decision equivalence [V].** For any proposal, both accept exactly when the final candidate keeps the clue floor and
every unit minimum, provided the state already meets them (every start state of a search does: the dig checks them,
the refinement only adds clues). Measured: on 7000-7099 the two patches return **identical puzzles for all 100 seeds,
identical attempts, full ratings 18,260 -> 22,692 and proposals 10,333,488 -> 2,625,660 in both** (computed from
SA-Astra's `net-swap-7000-7009.json` + `net-swap-7010-7099.json` and my `netswap-check-7000-7099.json`). So the only
behavioural difference between the two proposals is the scope. For the implementation I prefer SA-Astra's structure (one
final-state check for every non-sign move, before the memo) applied without the scope guard: it is simpler to review
and decision-equivalent to mine.

**Drift counts reconciled [V].** There is no conflict:

| Count | SA-Astra (scoped) | SA-Opus (generic) |
|---|---|---|
| Batch puzzles changed | 64 / 100 | 64 / 100 (the same 64) |
| Other direct seeds changed | 54 / 100 (8000-8099) | 226 / 400 (7100-7499) |
| classic9/normal regression hashes changed | 18 / 20 (unchanged: seeds 610, 4181) | 18 / 20 (the same seeds) |
| Other regression hashes changed | 0 / 500 by construction (guard), not measured | 44 / 500: classic6/hard 6, classic9/easy 7, classic9/expert 4, diagonalX/easy 7, samurai/easy 2, butterfly/normal 4, flower/normal 2, wordoku/normal 12 |
| All regression hashes | 18 / 520 | 62 / 520 |
| Replay goldens | not run; none is classic9 Normal | 14 / 14 identical in puzzle and dig log (`goldens/`) |

Under both patches the quick smoke test's seed-1 hash fails only for `classic9/normal` (`smoke.test.js:16-19, 68-76`):
in my generic corpus run the seed-1 records of `classic9/easy`, `diagonalX/easy` and `wordoku/normal` are unchanged.

## 3. Disagreements

### D1 - Scope: every level and variant (SA-Opus) or classic9 Normal only (SA-Astra)

SA-Astra's reason for scoping is **[A]** "more actual ratings can cost more on different models". My measurements of
the generic patch speak against that risk where measured, and show gains elsewhere:

| Evidence (generic patch, baseline -> patch) | Result |
|---|---|
| classic9 GD levels, 100 requests each (`levels/`) | Easy 97 -> **100** (median 202 -> 38 ms), Hard, Expert, Master, Nightmare, Very Easy 100 -> 100; Expert p95 476 -> 374 ms; Nightmare 62.7 -> 64.0 s |
| 520 regression records (`hashes/`) | +15 exact, none lost (seed by seed over the 200 records with a baseline); classic6/hard 18 -> 20, wordoku/normal 17 -> 20, diagonalX/easy 14 -> 17, samurai/easy 11 -> 13; Killer and Greater-Than identical |
| 11 offered cells, 40 qualification requests each (`qualification/`) | hits 438 -> 439 (classic6/hard 39 -> 40), cell time 103.0 -> 90.6 s, largest slowdown +7 % (diagonalX/normal 1.71 -> 1.83 s) |
| goldens | 14 / 14 identical |

What the scoped design costs in exchange: a new validated variant field (`localSearchPolicy`), its registry checks,
developer-guide text ("adding a variant") and non-target parity tests, and a legacy path that keeps a known defect in
the other cells (classic9 Easy keeps 3 % shallow misses; classic6 Hard keeps its qualification miss). What it saves:
only 18 hashes to refresh, and a single-cell qualification instead of a full one (other cells provably unchanged).
Unmeasured for both: hidden levels on large boards (not offered, so not requested by users) and most of the 85
offered cells (the full requalification of Q-OPUS-2 measures them).

My position stays **generic**; the decision changes scope and cost beyond the literal request, so it is the owner's
(merged Q-1 below). If the owner prefers a technical arbitration first, the orchestrator can route this disagreement to
SA-Fable through `clarifications.md`.

### D2 - Timing figures used as the baseline

SA-Astra's baseline timings (batch median 679.6 ms, p95 2,321.5 ms, total 86.56 s; "Generation ms" 1,031-2,920 ms in
its miss table, e.g. 7001 2,015.7 ms) are about **twice** the times of the same puzzles measured by the official heavy
batch (`gd-normal-reference.json`: 41.5 s, median 326 ms) and by my plain call (`baseline-plain-7000-7099.json`:
41.9 s, median 331 ms, 7001 961 ms). The puzzles and the work counters are identical (section 2), so the difference is
the machine at 12:49 (its first locked run), not the algorithm. Its candidate-against-baseline time ratio
(86.56 -> 33.56 s, measured in different windows) therefore overstates the gain; my figures, taken next to the official
run, give 41.9 -> 22.9 s. SA-Astra caveats its timings as descriptive; they should not be quoted as the baseline.

### D3 - Requalification

Not a disagreement once the scope is fixed: under the scoped design SA-Astra's single-cell qualification (its 5.3) is
coherent; under the generic one I keep the full requalification (Q-OPUS-2). Both agree that a partial run cannot be
merged into a new complete record (`qualify.js:640-646`).

## 4. Errors found in SA-Astra's analysis

| # | Where | Error | Correct |
|---|---|---|---|
| E1 | 3.1 | "A naked pair weighs 120 and belongs to the **Easy floor** because 1.25 x 120 < 180" | 1.25 x 120 < 180 puts naked pair in Easy's *allowed* set, i.e. Easy's **tier** and Normal's **floor**; Easy's floor is the three singles (`difficulty.js:348-361`; the Easy spec in `levels/easy-baseline-7000-7099.json`). Its own table lists Normal's floor correctly; the sentence is a terminology slip (or at best ambiguous) |
| E2 | 3.2, 3.6 | timing baseline (D2) | use the official batch's or a same-window measurement |
| E3 | 3.1 table | `difficulty.js:142` for the default symmetry | line 143 |
| E4 | 4 C | `generator/design.md:749-753` for the 4.6x cost of re-checking refusals | line 743 (749-753 is the technique oracle) |
| E5 | 5.3 | `docs/improve-generating/qualification-v5.md:23` for 4,754 s | line 22 |
| E6 | 3.6 | "Fixed Normal hash corpus: not regenerated as a baseline batch" | a baseline exists: 16 / 20 exact (`evidence/sa-opus/hashes/baseline-sample.json`), so the corpus moves 16 -> 20 (an omission, not a wrong number) |

None of these changes a conclusion.

## 5. Corrections to my own analysis

| # | My statement | Correction |
|---|---|---|
| C1 | 3.4: pooled 434 / 500 = 86.8 % | With SA-Astra's holdout: **525 / 600 = 87.5 %** (Wilson 95 %: 84.6-89.9 %) at baseline; with the fix **599 / 600** (99.8 %), 638 / 640 including the qualification inputs. The conclusion stands: below 90 % |
| C2 | 3.3 table, "ms" | the column comes from the diag run (checkpoint callbacks on); the plain call is a few per cent lower (7001: 961 against 988 ms). The 0.5-1.4 s range stands |
| C3 | Q-OPUS-1 (b): "a special case in shared code and the same defect left in Easy, Wordoku and the multi-grid boards" | SA-Astra's scoped design is a registry opt-in, not a hard-coded special case. Measured hit gains outside classic9 Normal are classic9 Easy (GD 97 -> 100), classic6 Hard (qualification 39 -> 40, corpus 18 -> 20) and hidden cells (wordoku/normal, diagonalX/easy, samurai/easy); the offered multi-grid cells change puzzles, not hits |
| C4 | Q-OPUS-2 asked unconditionally | it applies only to the generic scope; under the scoped one the single-cell qualification suffices |
| C5 | 5.3: "the `smoke` hash sample" | precisely: only the `classic9/normal` seed-1 record of `smoke.test.js` changes, under either scope |
| C6 | 5.1, 5.3, 6 | adopt from SA-Astra: the single final-state check structure (section 2); acceptance on the frozen holdout 8000-8099 (>= 90 / 100, every miss reported); a test that no transient removed-only candidate reaches memo, uniqueness, rating, keeper or checkpoint; a replay test that a remove-plus-reveal move at the floor reconstructs the final board |

## 6. Merged question list

| Id | Status | Addressee | Decision |
|---|---|---|---|
| **Q-1** | merges the scope part of Q-OPUS-1 | owner | which cells get the fix |
| **Q-ASTRA-1** | kept; absorbs the version part of Q-OPUS-1 | owner | versioned seed changes |
| **Q-OPUS-2** | kept, now conditional on Q-1 (a) | owner | validation and requalification scope |
| Q-OPUS-1 | withdrawn as such (split into Q-1 and Q-ASTRA-1; its option (c) becomes Q-1 (c)) | - | - |

No supervisor question: the SAs agree on cause, mechanism and versioning; the remaining difference is scope and cost,
which is the owner's (the orchestrator may still ask SA-Fable for an opinion on D1 first).

### Q-1 (owner) - which cells get the fix?

Both SAs: the same cause, the same final-state floor check (identical results on classic9 Normal), generator version 3,
unchanged rating, tiers, bands and 90 % threshold.

- **(a) Every level and variant (SA-Opus recommends).** classic9 Normal 83 -> 100 / 100, Easy 97 -> 100 and faster;
  62 / 520 pinned puzzles change (+15 exact, none lost); goldens identical; needs the full requalification of Q-OPUS-2
  (about 80 min machine).
- **(b) classic9 Normal only, through a variant opt-in (SA-Astra recommends).** The same Normal result; 18 / 520 pinned
  puzzles change; single-cell qualification; adds a variant setting and keeps the known defect in the other cells.
- **(c)** Neither: a definition or test change (clue floor, naked pair as Normal, threshold); not recommended by
  either SA.

*Discord (VI):* Q-1 (phạm vi sửa): Hai SA thống nhất nguyên nhân (tìm kiếm cục bộ kiểm tra ngưỡng 29 gợi ý trước khi
tính gợi ý được thêm vào) và cách sửa (kiểm tra trên kết quả cuối, trình sinh đề phiên bản 3, giữ nguyên định nghĩa
Normal và ngưỡng 90%). Khác nhau ở phạm vi: (a) mọi mức, mọi biến thể (SA-Opus đề nghị): Normal 83 -> 100, Easy
97 -> 100, đổi 62/520 đề mẫu, cần chạy lại toàn bộ qualification (~80 phút máy); (b) chỉ classic9 Normal qua một cấu
hình biến thể (SA-Astra đề nghị): đổi 18/520 đề mẫu, chỉ đo lại ô classic9 Normal, các ô khác giữ lỗi cũ; (c) không
sửa máy mà đổi định nghĩa hoặc ngưỡng test.

### Q-ASTRA-1 (owner) - accept versioned seed changes?

As SA-Astra wrote it: **(a)** version 3 becomes current and alone generates; version-2 stored puzzles, exports and wires
stay readable; a seed-only link or recipe may give another puzzle (classic9 Normal under Q-1 (b); also the cells listed
in section 2 under Q-1 (a)); **(b)** keep version-2 generation selectable as well; **(c)** keep every old seed's puzzle,
which cannot fix the 17 misses under the same exactness. **Both SAs recommend (a).**

*Discord (VI):* Q-ASTRA-1: Cách sửa giữ nguyên định nghĩa Normal và ngưỡng 90%, nhưng đổi đề của một số seed (64/100
seed mẫu của Normal). Hai SA đề nghị (a): phát hành bằng trình sinh đề phiên bản 3; đề đã lưu trong History vẫn mở như
cũ, chỉ link chỉ có seed và mục lịch sử cũ chỉ lưu công thức có thể ra đề khác. (b) giữ thêm bộ sinh phiên bản 2 để tái
tạo seed cũ (tăng phạm vi và kiểm thử); (c) giữ nguyên mọi đề cũ thì không sửa được 17 ca trượt.

### Q-OPUS-2 (owner) - validation and requalification, only if Q-1 is (a)

- **(a) Recommended:** full requalification of the 135 cells (about 80 min machine at the v5 cell times) plus the GD
  batches, the hash refresh and the goldens check: one merged record on version 3; a newly qualifying hidden level
  (wordoku/normal is a candidate) is published only by a separate owner decision.
- **(b)** the 85 offered cells only (about 17 min): protects every offer, no merged record (named gap).
- **(c)** GD batches, hashes and goldens only (about 10 min): offers keep the version-2 measurement (named gap).

Under Q-1 (b) this question is withdrawn: SA-Astra's single-cell qualification of classic9/normal (jobs 4, the original
inputs) is the gate.

*Discord (VI):* Q-OPUS-2 (chỉ khi chọn Q-1 (a)): (a) chạy lại toàn bộ qualification 135 ô (~80 phút máy) cùng GD, hash
và goldens, có một bản ghi gộp trên phiên bản 3 (đề nghị); (b) chỉ 85 ô đang cung cấp (~17 phút), không có bản ghi gộp;
(c) chỉ GD, hash và goldens (~10 phút), danh sách mức giữ số đo phiên bản 2. Nếu chọn Q-1 (b) thì chỉ cần đo lại ô
classic9 Normal.

## 7. Evidence of this review

All file-only; inputs are the two evidence folders. Recomputed figures: puzzle digests of SA-Astra's baseline and
net-swap records against mine (100 / 100 equal each), work totals of both, the holdout drift (54), attempts and
ratings, the qualification seeds, the regression seeds that change (18, the same in both), and the pooled Wilson
intervals (C1). Git: `git diff --stat 21821238 78153fcb -- generator/js core/js` (empty).
