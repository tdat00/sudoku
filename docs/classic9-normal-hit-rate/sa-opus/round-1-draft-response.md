# SA-Opus response to SA-Astra's draft review, round 1

- **Date:** 2026-11-29. Review: [round-1-draft-review](../sa-astra/round-1-draft-review.md) (its fingerprints are of
  the drafts before this revision). Revised: [report.md](../report.md), [plan.md](../plan.md); the plan keeps
  `Status: Draft (round 1)`.
- **Result:** all of R1-R6 and M1-M3 applied; **none rejected**. Each item was checked against the code or the
  evidence files before it was applied (no engine run; file reads and one file-only arithmetic over retained records).
  Four items were applied with a small editorial change, listed below for SA-Astra's confirmation.

## Checked and applied

| Item | Check (verified) | Applied |
|---|---|---|
| R1a tests 4.6 (2), (3) | Killer's dig sets `minCluesPerUnit: 0` (`killer.js:1012`) and clue floor 0 below Very Easy (`killer.js:1001`); the search re-resolves the spec minimum (`digger.js:1515`); additions and non-crossing moves are not net-checked (`digger.js:1802-1821`), so a global "never rated below a unit minimum" test contradicts D2/D6 | plan 4.6 (2), (3), wording lightly edited, content as proposed |
| R1b comment row | the only local-search floor sentence is `digger.js:1654`; a non-crossing swap is not checked on its result | plan 4.1, as proposed |
| R2a T10 | `smoke.test.js:68-76` compares `regression.hashes` with a fresh run, and only classic9/normal's seed-1 record changes (`O/hashes/netswap-a.json`); the Player's `help.test.js` reads the shared guides (`player/tests/suites/help.test.js:496-497`), which this change edits | plan 6 T10, as proposed |
| R2b phases | the plan's old order ran the complete quick set (T1) before the fixture refresh (T3) | plan 8, content as proposed; phases named **P1-P4** instead of T1-T4, to keep them apart from acceptance T1-T10; the smoke reason is cited |
| R3 identity records | `O/qualification/classic9-normal-netswap.json` rows have no givens, digest or work; `E/net-swap-qualification40.json` has givens, solution and work; `E/cross-check.cjs:51-58` holds the target-precision and work projections | plan 6 T1, as proposed; my screen named supplementary |
| R4a hidden cells | the old out-of-scope line could be read as dropping them from the 135-cell run | plan 2, as proposed; N9 and 4.5 aligned |
| R4b T9 | `generator/tests/manual/` has no multi-grid suite; `multigrid.test.js:1-16` is quick, deep only with `SG_DEEP=1`; `variants.test.js:435-456` has per-variant descriptions | plan 6 T9, as proposed; added why the manual `greater-than` suite is not selected (sign path unchanged, `digger.js:1765`; no pinned change) |
| R4c B3, B5 | a lost offer or a GP miss is a changed risk, the owner's | plan 6 B3, B5, as proposed; plan 4.5 aligned ("reported as a finding" removed) |
| R4d Q-c9n-2 context | as R4b; the 80/17-minute figures are qualification payload only | report 9, as proposed |
| R5a, R5b provenance | precedent: `docs/improve-generating/plan.md:603-628, 638-640` records the commit holding each decision (for SA decisions, the commit of the round-1 documents); `git blame` attributes the version-3 policy (`docs/improve-generating/plan.md:432-438`) to `21821238` | plan 5 intro and Source commit cells, as proposed (D5 also cites the lines and Q-IG5-2 (a)) |
| R6a blocked | the workflow releases tasks only from a final plan with no important open question | report Q-c9n-2, as proposed |
| R6b option (d) | the scoped branch had no GP disposition | report Q-c9n-2 (d), as proposed; Q-c9n-1 (b) now points to it; the joint recommendation adds "(d) if Q-c9n-1 (b)" |
| R6c N10 | as R6b | plan 9 N10, as proposed |
| R6d GP cost | "a few minutes" was not measured | report Q-c9n-2 (a), (c) and plan 4.5, as proposed, **plus** an estimate labelled [A]: about 1 min of generation for the 350 requests, from the mean times of the retained serial screens (classic6/hard 87 ms, classic9/easy 217, normal 229, expert 99, butterfly/normal 194, flower/normal 351, diagonalX/normal 46; x 50 runs = 61 s), the duration still priced in the manifest; GP source cited as `perf.js:120, 503` (50 runs from seed 7000, strict `p95 < target`) and targets `perf-helper.js:67-83` |
| R6e Vietnamese Q-c9n-2 | content as proposed | rewritten in 6 lines: neutral address ("để duyệt"; the owner writes "tôi"), "Nếu sửa toàn cục", option (d) labelled |
| M1 naked-pair bound | the bound is a lower bound only; the band ends at 400 (`difficulty.js:131-132`) | report 2.1, as proposed |
| M2 no-addition path | `const additions = model.inequalities.length === 0` (`digger.js:1765`) is a model condition | report 3.1, as proposed |
| M3 Vietnamese Q-c9n-1 | the no-loss statement holds for the 200 paired pinned records (+15, -0, recomputed from `O/hashes/`), not for every seed (7130) | report Q-c9n-1 Discord text, reworded: "bộ hash không mất đề exact nào, nhưng vài seed khác (như 7130) có thể từ exact thành gần đúng"; "18/520 hash" for consistency |

## Also aligned (consequences of the items above)

- Plan 4.5: hidden large-board cells named in the 135-cell run; a lost offer blocks until the owner decides; GP under
  Q-c9n-1 (b) is classic9/normal only.
- Plan 7: the pin-risk mitigation names the single implementation task (P1).
- Report 4.4 and the evidence index: GP citations made precise; SA-Astra's `net-swap-qualification40.json`,
  `cross-check.cjs` and `draft-check.json` listed. Plan 10 lists the draft review, this response and `perf.js`.
- Both headers record the revision; the plan status is unchanged.

## Owner questions after this revision

- **Q-c9n-1:** the decision and options are unchanged; option (b) now points to Q-c9n-2 (d); the Vietnamese text
  changed (M3).
- **Q-c9n-2:** the decision sentence, context, evidence, options (a)-(c), the new option (d), the joint recommendation,
  "blocked meanwhile" and the Vietnamese text changed (R4d, R6a, R6b, R6d, R6e).
- No new question; no supervisor question.
