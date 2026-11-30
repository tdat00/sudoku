# Ruling T06-SP2 (SA-Opus, pack author)

| Item | Value |
|---|---|
| Task | T06 Publication of the gained levels (developer Dev-Sonnet, agent b218df33) |
| Question | T06 stop point SP-2 (`outcomes.txt`: `not passed: 4`), relayed by the orchestrator on 2026-11-30 |
| State | `HEAD` `ae34db83` (T06 entry). Steps 1 to 12 are done: 55 edits, 14 of 14 hashes, `SUPPORT EQUAL 15 variants, 88 cells`, focused 269 of 269, `MANUAL LOOP COMPLETE` (95.7 s of the approved 365 s). Uncommitted: the 14 files, the ledger `allowance.json` and `docs/classic9-normal-hit-rate/evidence/T06/` |
| Ruling | Failure 2 is a verified numerical **availability** failure; failures 1, 3 and 4 are **timing** failures. None of the four is a correctness failure, and none blocks acceptance on that ground. All four go to the owner's disposition, through Q-c9n-pub-2 and Q-c9n-pub-3. The developer waits. |

## The question (verbatim, as relayed)

"1. Invocation 1, gate 10, class `timing`: `extra-regions > extraRegions: puzzles at every level (CV3, CV4, CV6) >
diagonalX easy: 20 puzzles > CV6: p95 of the generation time is within the design.md 9.1 budget of 200 ms :: expected
559.0473000000002 to be < 400`
2. Invocation 2, gate 1, class `contract BLOCKING`: `jigsaw > jigsaw9: puzzles at every level (CV3, CV4: invariants
I1-I7) > expert: 20 puzzles > I5: every puzzle has a complete proof, and one that reached the level has its score in
the band; I6: at least minClues givens :: expected 0.8 to be >= 0.9`. The error class is `AssertionError`. This is the
per-level hit-rate assertion: 16 of 20 exact (0.8), where the task expects at least 18 of 20.
3. Invocation 2, class `timing`: `jigsaw > … > expert: 20 puzzles > CV6: p95 of the generation time is within the
design.md 9.1 budget of 900 ms :: expected 10636.0743 to be < 1800`
4. Invocation 3, gate 10, class `timing`: `wordoku > wordoku: puzzles at every level (CV3, CV4: invariants I1-I7) >
normal: 20 puzzles > CV6: p95 of the generation time is within the design.md 9.1 budget of 250 ms :: expected
600.8294999999998 to be < 500`

... Every failure above is a numerical timing failure or the Jigsaw I5 hit-rate assertion. The other correctness
assertions of these cells passed, including all four variants CV3 tests.

Decisions I need (no default is adopted; I wait):
1. Jigsaw expert I5 hit rate (0.8 < 0.9): the pack author's classification ruling is required. Is this a `contract`
failure that blocks acceptance, or can it get another disposition? The T04 record shows 36 of 40 (0.9) for this cell.
Options: (a) record it as blocking and return it to the owner; (b) ask the owner for a disposition, as the task allows
for "a verified numerical availability/timing failure". My default is (a), since the task says an actual violation is
not accepted as an N13 named item under this approval.
2. The three CV6 timing failures (numerical, `timing`, non-blocking): they are listed above for the owner's
disposition under the existing plan. Under Q-c9n-pub-1 (a), changing a `BUDGET_MS`, threshold, test or published list
is not allowed, and no invocation may be re-run. My default is to record them as raw outcomes and carry them to the
report as N13 items, unless you rule otherwise.
3. Step 13 (both quick sets) runs only after the dispositions. Should I continue with steps 13–17 once the rulings
arrive, or wait for the owner's disposition first? My default is to wait."

## 1. Classification

### Failure 2: availability, not correctness

The evidence is the developer's record `docs/classic9-normal-hit-rate/evidence/T06/manual/jigsaw-expert.json`: complete,
`sourceStable`, time factor 2. Its failure stack points at `generator/tests/manual/jigsaw.test.js:878`.

1. **Line 878 is the last statement of the I5 test.** It is the per-level hit-rate assertion
   `expect(exact / countOf(level)).toBeGreaterThanOrEqual(0.9)`. The I5 test makes its per-puzzle checks first, on
   lines 860 to 875, for every one of the 20 puzzles:
   - the clue floor (I6);
   - the requested level;
   - a complete proof;
   - the re-rated level;
   - for an exact puzzle: the level, the score inside the band, the required tier and no warning;
   - for a miss: the warning `difficulty.approximate` and a consistent `difficulty.shallow`.
2. **All of those per-puzzle checks held.** The harness's `expect` throws at the first failed expectation
   (`core/tests/harness.js:286`), so the test reached line 878 only after every check of all 20 puzzles had held.
3. **The other correctness tests of the same puzzles passed** in the same record. I1 to I3 (exactly one solution, the
   givens inside the solution, a valid solution and layout) passed, and so did I7 (every deduction sound). The `CV3`
   test of `jigsaw9` expert (invocation 5) passed too.
4. **What remains is a numerical result.** 16 of the 20 requests reached Expert exactly. The 4 misses are honest
   fallbacks: valid and unique, carrying the approximate warning.
5. **Why the gate wrote `contract BLOCKING`.** PA-13 classifies a hit-rate failure as `availability` only for its
   named tests. T06 "Authority and fixed points" foresaw this case: "The gate classes its failure as `contract`,
   because only the named tests of PA-13 are `availability`". T06 step 12 routes it here: "An ambiguous I5 failure
   first needs the pack author's classification ruling."
6. **Ruling.** It is a verified numerical availability failure. Under step 12 it "may receive the owner's disposition
   under the existing plan". It is not "an actual violation of the fixed correctness criteria". The developer's
   default (a) is not adopted; its option (b) applies.

### Failures 1, 3 and 4: timing (confirmed)

Each is the CV6 assertion `expect(percentile(times, 0.95)).toBeLessThan(SG.test.timeLimit(BUDGET_MS[level]))`. The
limit is the retained budget times the factor 2.

| Failure | Assertion | Retained budget | Limit | Recorded statistic |
|---|---|---:|---:|---|
| 1, diagonalX easy | `extra-regions.test.js:589` | 200 ms | 400 ms | 559.0 ms, the 19th of 20 (nearest rank) |
| 3, jigsaw9 expert | `jigsaw.test.js:904` | 900 ms | 1,800 ms | 10,636.1 ms, the slowest of 20 (Jigsaw takes index `floor(0.95 × 20)`) |
| 4, wordoku normal | `wordoku.test.js:824` | 250 ms | 500 ms | 600.8 ms, the 19th of 20 (nearest rank) |

The validation records agree. Invocations 1 and 3 have status `numerical`, exit 10 and class `timing`. Invocation 2 has
`contract` (failure 2) and `timing` (failure 3).

### Consequence

`MANUAL-T06` has **no blocking correctness, soundness, uniqueness, skipped-case or integrity failure**: 13 of 17 tests
passed and four numerical failures are left.

Keep the evidence as it is. `outcomes.txt` and `validation/*.json` keep the gate's raw classes, and the report quotes
them together with this ruling.

No budget, threshold, test or published list changes without the owner's answer (D12, D14, Q-c9n-pub-1 (a)), and no
invocation is re-run.

## 2. Pack-author finding N15: existing manual tests whose input the publication widens

**The gap.** The 17 tests of `MANUAL-T06` are the tests that the publication **newly registers**: the inventory diff
compared test names. Some existing manual tests keep their names, but their loops read `difficultySupport` or the
published page, so they now include the published cells. Neither the pack nor its review listed them, and they were
not run. They are:

| Suite | Test | Generates puzzles |
|---|---|---|
| `variants` | `variants: diagonalX`, `jigsaw9` and `wordoku`: CV0, CV4 (I1 to I7 over the corpus of every supported level), CV5 (the same seed gives the same puzzle), CV6 (sanity, 60 s) and CV7 (locale keys) | CV4, CV5 and CV6 do |
| `extra-regions` | `diagonalX: most puzzles reach the level that was asked for (the rest carry the approximate warning)` (exact share above 0.85 over the offered levels, now with Easy) | yes |
| `difficulty` | "offers in every variant exactly the levels the qualification published"; "agrees with the list that the variant registry validates difficultySupport against"; "Greater-Than and the 9x9 hybrids keep the derived floor …" | no |

**The replay.** The pack author ran a read-only replay of their assertions on the working tree, restricted to the
published cells: `docs/classic9-normal-hit-rate/evidence/sa-opus/t06-sp2/widened-checks.cjs`. Every check passed,
**13 of 13**.

- **Part A** (no generation; `part-a.json`): 9 of 9 pass.
  - The published page and the support lists agree: 135 rows, 15 variants, 88 cells.
  - The ladder order holds.
  - The derived floors hold: 34 clues for diagonalX easy and 20 for jigsaw9 expert.
  - CV0 and CV7 hold for the three variants.
- **Part B** (generating, through the lock as `S-AV14-opus-t06-sp2-widened-b`, 36.6 s; `part-b.json`): 4 of 4 pass.
  - CV4, CV5 and CV6 of the sweep's requests (seeds 1 to 3) hold for diagonalX easy, jigsaw9 expert and wordoku
    normal: 9 of 9 exact, I1 to I7 hold, the same seed gives the same puzzle, and the slowest request takes 5,502 ms.
  - The `extra-regions` aggregate is 126 of 128 = 0.984, or 108 of 108 without Easy. The suite's Diagonal X Easy
    corpus gives 18 of 20 exact (seeds 10100 to 10119).

**Disposition.** Named item N15. The tests themselves run at the next heavy-tier run. This needs no owner decision:
Q-c9n-pub-1 (a) authorized exactly the 17. The owner is informed in the message below. If Q-c9n-pub-2 (a) withholds
Jigsaw 9 Expert, its part of N15 lapses.

## 3. Owner questions

What is blocked: T06 steps 13 to 17, T06 acceptance and its commit, then the push and the pull request (plan P5; the
Jigsaw screenshots depend on Q-c9n-pub-2).

### Q-c9n-pub-2: Jigsaw 9 Expert, publish or withhold

**Decision needed.** Whether T06 publishes Jigsaw 9 Expert after its manual results. Owner decision N4 said to publish
the three gained cells.

**Evidence.**

| Source | Result |
|---|---|
| T04 qualification (40 requests, generator version 3) | 36 of 40, exactly the offer threshold (`qualify.js`: 36 or more hits of 40); p95 9,088 ms and slowest 9,790 ms, against the 10 s board budget |
| `MANUAL-T06`, invocation 2 (the suite's fixed corpus, seeds 1100 to 1119) | 16 of 20 exact (80 %), below the suite's 90 % (`jigsaw.test.js:877-878`: "The 90% hit rate that tests/soak.js asks of classic9 holds for jigsaw9 as well"); slowest 10,636 ms, above even the 10,000 ms §9.1 target and board budget |
| Pooled, T04 and the manual corpus | 52 of 60 = 86.7 % (Wilson 95 % interval 75.8 % to 93.1 %) |
| Chance of 16 or fewer of 20 at a true rate of 90 % | 13.3 % |
| Generator version 2 (the live page at `HEAD`) | 47 of 58 = 81 %, hidden |
| Correctness | every check passed: I1 to I3, I5 per puzzle, I6, I7, `CV3`, and the N15 replay (3 of 3 exact) |

**On a miss, the user gets** a valid, unique puzzle of another level, or a shallow Expert. It comes with the yellow
alert ("The generator could not hit the requested level exactly …") and the "Retry with a different seed" button,
after the slowest generation (all 8 attempts): up to about 10 s here.

**Options.**

- **(a) Withhold Jigsaw 9 Expert from this publication (recommended).** Diagonal X Easy and Wordoku Normal are
  published, so 87 cells are offered. Jigsaw 9 keeps its seven levels of today.
  - It is withheld by owner decision, like Killer Hard and Expert (S-OD7). The published page's row reads
    `hidden (withheld: owner decision Q-c9n-pub-2)`, which `manual/difficulty.test.js:310` parses as hidden. A short
    section like S-OD7's keeps the raw result, 36 of 40, offered. Both user guides say it is withheld.
  - Rework (task T06 is amended; no new heavy or recording run):
    - edits B1 and F1 are reverted;
    - the Jigsaw parts of the target, quick-assertion and documentation edits are removed;
    - new hashes, and a `check-support` expectation of 87 cells;
    - a pre-check by the pack author (quick sets through the lock, about 15 min);
    - about 2 h of developer work.
  - Its two failures lapse with it: its per-level manual tests are no longer registered.
  - It can be published later by a new decision, once a qualification shows a margin.
- **(b) Publish it as decided (N4) and keep its two failures as known failures.** These are named items, as S-AV14 was
  before this feature: the hit rate of 16 of 20 and the slowest time of 10,636 ms.
  - The heavy tier has two red checks at Jigsaw Expert. CI does not run the manual suites.
  - Its CV6 cannot follow the 2026-11-29 rule: the statistic is above even its 10 s target.
  - T06 continues without edits for this cell.
- **(c) Change the 90 % hit-rate check or its sample (not recommended).** The 90 % is a fixed criterion (D4), and
  changing a test so that it passes is excluded.

**Recommendation: (a).**
- This feature exists to remove a published level that fails its 90 % hit-rate check (S-AV14). Publishing Jigsaw 9
  Expert would open the same kind of item at once.
- Both of its indicators sit at or past the edge: 36 of 40 at the threshold, 16 of 20, and a slowest time above
  10 s.
- Users lose nothing they have today.

Diagonal X Easy also qualified at 36 of 40. Its manual corpus gives 18 of 20 exact, and none of its checks fails.

### Q-c9n-pub-3: the CV6 budgets of Diagonal X Easy and Wordoku Normal

**Decision needed.** What to do with the two CV6 timing failures of the cells that are published in any case.
Jigsaw 9 Expert's CV6 belongs to Q-c9n-pub-2.

**Evidence.**

| Cell | Retained budget and limit (× 2) | Recorded | §9.1 target (D11) | T04 p95 |
|---|---|---:|---:|---:|
| Diagonal X Easy (`extra-regions`, one table for both boards; Hyper does not offer Easy) | 200 ms, 400 ms | 559 ms | 2,185 ms | 728 ms |
| Wordoku Normal | 250 ms, 500 ms | 601 ms | 2,921 ms | 946 ms |

- The retained values are the rating v2 budgets of levels that were hidden until now (D12).
- The qualification's own p95 is already above them, so the failures were foreseeable (N13).
- Both statistics are inside their §9.1 targets, at 26 % and 21 % of them.

**Precedent.** On 2026-11-29, after a heavy-tier run on `main`, the owner set "the seven manual CV6 p95 checks that
failed against their retained value while inside their §9.1 target" to that target (`DEVELOPERGUIDE.md`, "Running the
tests").

**Options.**

- **(a) Align both retained budgets to their §9.1 targets, as on 2026-11-29 (recommended).**
  - `extra-regions.test.js` `BUDGET_MS.easy` goes from 200 to 2185, and `wordoku.test.js` `BUDGET_MS.normal` from 250
    to 2921. Their CV6 titles change with them.
  - Both developer guides gain the 2026-11-30 decision, and the contrast lists of `generator/design.md` and both
    developer guides lose the two.
  - The recorded statistics already pass the aligned limits: 559 < 4,370 and 601 < 5,842, and they pass even without
    the factor. No re-run: `MANUAL-T06` is spent, and a re-run would need a new priced amendment.
  - This is part of the T06 amendment.
- **(b) Keep the retained budgets.** The two failures are recorded as known numerical failures (named items, S-OD4
  style), and the heavy tier keeps two red CV6 checks until a later decision.

**Recommendation: (a).** It is the owner's own rule of 2026-11-29, applied to the same situation.

### Discord text (Vietnamese, 7 lines)

```text
[S-AV14 · T06] MANUAL-T06 đã chạy xong (17 test, 95,7 s / trần 365 s): 13 đạt, 4 trượt về số đo (tỉ lệ trúng mức, thời gian); mọi kiểm tra tính đúng (duy nhất nghiệm, lời giải hợp lệ, suy luận đúng) đều đạt.
Q-c9n-pub-2 — Jigsaw 9 Expert: bộ test thủ công chỉ 16/20 đúng mức (80 % < 90 %), ca chậm nhất 10,6 s (> ngân sách 10 s); T04 vừa đủ ngưỡng 36/40; gộp lại 52/60 = 87 %.
  (a) đợt này KHÔNG mở Expert, giữ ẩn như Killer Hard/Expert (khuyến nghị; T06 làm lại một phần ~3–4 giờ, không chạy nặng thêm) · (b) vẫn mở, ghi 2 lỗi đã biết (như S-AV14 trước đây) · (c) đổi ngưỡng 90 % (không khuyến nghị).
Q-c9n-pub-3 — thời gian CV6: Diagonal X Easy 559 ms (> giới hạn 400) và Wordoku Normal 601 ms (> 500), đều nằm trong mục tiêu §9.1 (2.185 / 2.921 ms).
  (a) nâng 2 ngân sách giữ lại lên mục tiêu §9.1 như quyết định ngày 29/11 (khuyến nghị; không chạy lại) · (b) giữ nguyên, ghi là lỗi đã biết.
Ghi chú N15: vài test thủ công cũ có đầu vào mở rộng (ngoài 17 test) — SA đã kiểm lại các khẳng định đó bằng script dưới khóa: 13/13 đạt; test thật chạy ở lượt heavy sau.
Đang chờ: bước 13–17 của T06, nghiệm thu, push và PR. Trả lời: `Q-c9n-pub-2 a, Q-c9n-pub-3 a` (hoặc b / c).
```

## 4. After the answers

| Answers | Pack author | Developer |
|---|---|---|
| Q-c9n-pub-2 (a), Q-c9n-pub-3 (a) (recommended) | Amends T06: withholds Jigsaw 9 Expert and aligns the two budgets (section 3); new expected hashes and outputs; the pre-check through the lock; the plan (5.1, D11, D12, D14, B6, N4, N13, N15) and the check-list | resume ruling: apply the amendment, then the focused tests, the hashes and steps 13 to 17 |
| (b), (b) | The plan and the check-list only; named items for the four known failures; no edit of T06 | resume ruling: steps 13 to 17 as written |
| (a), (b) or (b), (a) | The corresponding part of the amendment; named items for the failures that remain | resume ruling as in the first row |

In every case the report states the outcomes exactly as recorded (13 of 17 passed; 4 numerical failures, 1
availability and 3 timing, ruling T06-SP2) and the owner's answers. It never calls a failure a pass.

## 5. For the orchestrator

1. Post the Discord text of section 3, and record the answers verbatim (message id and time).
2. Commit the pack paths **before** the developer resumes: `tasks/classic9-normal-hit-rate/ruling-T06-1.md`,
   `tasks/classic9-normal-hit-rate/check-list.md`, `docs/classic9-normal-hit-rate/plan.md`,
   `docs/classic9-normal-hit-rate/evidence/sa-opus/runs.txt` and `docs/classic9-normal-hit-rate/evidence/sa-opus/t06-sp2/`.
   - They are frozen paths of T06's `GUARD-HEAD` and lie outside its `SCOPE` Allowlist. Once committed, the developer's
     gates see the same paths as before.
   - The subject must not start with `classic9-normal-hit-rate T0`. For example: `classic9-normal-hit-rate: ruling
     T06-SP2, owner questions Q-c9n-pub-2 and Q-c9n-pub-3`.
   - Commit only these paths; the developer's uncommitted work stays as it is.
3. Relay the ruling of section 6 to the developer verbatim. After the answers, the pack author writes the resume
   ruling, including the amendment if one is needed.

## 6. The ruling (to relay verbatim)

RULING T06-SP2 (SA-Opus, pack author) on your SP-2 QUESTION.

**1. Classification.**
- Failure 2 (`jigsaw.test.js:878`, `expected 0.8 to be >= 0.9`) is a verified numerical **availability** failure, not
  a correctness failure. The harness throws at the first failed `expect` (`core/tests/harness.js:286`), so every
  per-puzzle check of the I5 test held for all 20 puzzles (lines 860 to 875). I1 to I3, I7 and `CV3` passed. The
  gate's `contract BLOCKING` comes from PA-13's name-based classes, as T06 "Authority and fixed points" foresaw.
- Failures 1, 3 and 4 are `timing`.
- Your default (a) is not adopted. None of the four blocks acceptance as a correctness failure. All four go to the
  owner's disposition: questions Q-c9n-pub-2 (Jigsaw 9 Expert, publish or withhold) and Q-c9n-pub-3 (the CV6 budgets of
  Diagonal X Easy and Wordoku Normal); `tasks/classic9-normal-hit-rate/ruling-T06-1.md`.

**2. Keep the evidence as it is.** Do not edit `outcomes.txt`, `loop.txt` or `validation/*.json`. They keep the gate's
raw classes, and the report quotes them with this ruling.

**3. Wait.** Run nothing and edit nothing: no step 13 or later, no `NORM`, no gate, no change to the tree. Wait until
the orchestrator relays the pack author's resume ruling, which comes after the owner's answers. Those answers may
change edits, hashes and expected outputs (a withheld level, aligned budgets). The quick sets then run once, after
that.

**4. In the report**, when you resume:
- under "questions and rulings": your SP-2 QUESTION, this ruling and the owner's answers;
- under the `MANUAL-T06` outcomes, exactly: "`MANUAL-T06`: 17 tests, 13 passed, 4 failed (numerical: 1
  availability, Jigsaw 9 Expert I5 16 of 20; 3 timing, CV6 of Diagonal X Easy 559.0 ms, Jigsaw 9 Expert 10,636.1 ms
  and Wordoku Normal 600.8 ms); ruling T06-SP2; dispositions: <the owner's answers>";
- under "named items": N15 and any item that the answers create.
