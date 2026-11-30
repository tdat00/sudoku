# Plan: classic9 Normal hit rate (S-AV14)

- **Status:** Final (2026-11-29, base `78153fcb`)
- **Amendment (2026-11-30):** the owner's publication decision on N4 (Discord message 1576762537700106342,
  2026-11-30 07:51 +07:00): the three cells that the requalification gained (diagonalX easy, jigsaw9 expert, wordoku
  normal) are published by task T06 (jigsaw9 expert later withheld by Q-c9n-pub-2 (a)), then the branch is pushed and
  a pull request is opened without merging. Base of the amendment `1d32d05c` (T05). Amended: §2, 5.1 (N4, Q-c9n-pub-1,
  Q-c9n-pub-2, Q-c9n-pub-3), 5.2 (D11-D14), §6 (B6, T11, T12), §8 (P5), §9 (N4, N13 to N16), §10. Drafted by SA-Opus
  (pack author); SA-Astra reviews it with T06.
- **Amendment status:** Q-c9n-pub-1 was answered (a) on 2026-11-30 (Discord message 1576794152044208269), and the
  answer also approved the manifest amendment of `MANUAL-T06` (7 invocations, bound 365 s). T06 is the task of that
  answer, with edit G2 for T06-R1 (`tasks/classic9-normal-hit-rate/response-2.md`). SA-Astra accepted the re-reviewed
  package, the approval is recorded in `manifest/amendment-t06/run-manifest.json`, and T06 was dispatched at
  `ae34db83`. On 2026-11-30 T06 stopped at SP-2: `MANUAL-T06` ran (13 of 17 tests passed, 95.7 s of 365 s), and its
  four failures are numerical, one availability and three timing (ruling T06-SP2,
  `tasks/classic9-normal-hit-rate/ruling-T06-1.md`). The owner disposed of them on 2026-11-30 (Discord message
  1576826681115676864, 12:06 +07:00): Q-c9n-pub-2 (a), Jigsaw 9 Expert is withheld, so T06 publishes two cells (87
  offered); Q-c9n-pub-3 (a), the CV6 budgets of the two published cells take their §9.1 targets, without a re-run.
  T06 is amended for these answers (step 7a, the amendment edits S1 to S39) and resumes by the resume ruling T06-SP2-R
  (`tasks/classic9-normal-hit-rate/ruling-T06-2.md`) once SA-Astra accepts the amendment and it is committed. The
  completed T01-T05 plan remains Final.
- **Sign-offs:** SA-Opus accept, SA-Astra accept (2026-11-29, on the revision with the owner's answers)
- **Revision:** SA-Astra's draft review ([round-1-draft-review](sa-astra/round-1-draft-review.md), R1-R6) applied;
  response in [round-1-draft-response](sa-opus/round-1-draft-response.md); the owner's answers applied (2026-11-29,
  5.1)
- **Authors:** SA-Opus (drafter this round), SA-Astra
- **Base commit:** `78153fcb` (main); request `ff78fc07` ([request.md](request.md))
- **Joint report:** [report.md](report.md) (evidence: `evidence/sa-opus/` = `O`, `evidence/sa-astra/` = `E`)
- **Owner answers:** Q-c9n-1 (a), every level and variant; Q-c9n-2 (a), the full 135-cell requalification plus the
  targeted 7-cell GP check and the common checks (Discord message 1576511196423655525, 2026-11-29 15:12 +07:00;
  questions at `bdbcd553`, answers recorded at `5d1ab538` in [clarifications.md](clarifications.md); Decisions 5.1);
  N4, publish the three gained cells (Discord message 1576762537700106342, 2026-11-30 07:51 +07:00; 5.1). N4's
  offered-set decision is settled. Q-c9n-pub-1 (a): the 17 manual tests that the publication registers for the three
  cells run once, in the family `MANUAL-T06`, before T06 is accepted. The answer also approved the manifest
  amendment: 7 invocations, bound 365 s (Discord message 1576794152044208269, 2026-11-30 09:57 +07:00). The question
  is in `tasks/classic9-normal-hit-rate/review-2.md` §3; the priced package was posted in the orchestrator's addendum,
  message 1576791177578029100; see 5.1. Q-c9n-pub-2 (a), Jigsaw 9 Expert withheld like Killer Hard and Expert, and
  Q-c9n-pub-3 (a), the CV6 budgets of Diagonal X Easy and Wordoku Normal aligned to their §9.1 targets without a
  re-run (Discord message 1576826681115676864, 2026-11-30 12:06 +07:00; questions in ruling T06-SP2,
  `tasks/classic9-normal-hit-rate/ruling-T06-1.md` §3; 5.1). No owner question is open.

## 1. Goal

A classic9 Normal request returns, far more reliably than today, a puzzle that is rated Normal and needs a Normal
technique, without changing what Normal means: the retained heavy assertion "hits the requested level in at least
90 % of the puzzles" (`generator/tests/manual/difficulty.test.js:1270-1273`, seeds 7000-7099) passes, and S-AV14 is
closed with evidence. Done by correcting the local search of the hole digger, which today cannot swap clues at the
clue floor.

## 2. Scope

**In scope**

- The local-search proposal check in `generator/js/engine/digger.js` (one block and one helper), for every level and
  variant (Q-c9n-1 (a)).
- Generator version 3 (`generator/js/engine/pipeline.js`) and the version pins of the tests.
- Focused quick tests of the new rule; the review of quick-test pins that the changed puzzles move.
- The artefacts the changed puzzles move, only through their recorders: `generator/tests/fixtures/regression.js` and
  `generator/tests/fixtures/replay-wire.js`; the formal golden check.
- Documents: `generator/design.md` §6.8, both developer guides and both user guides, the S-AV14 closure record, the
  two CI workflow comments that cite 83 of 100.
- The validation of Q-c9n-2 (a), under an owner-approved priced manifest: the common checks (acceptance T1-T10), the
  full 135-cell requalification under the unchanged protocol and the targeted 7-cell GP check (4.5).
- **Publication (amendment of 2026-11-30, owner decisions N4, Q-c9n-pub-2 and Q-c9n-pub-3):** two of the three cells
  that the requalification gained are offered, diagonalX easy and wordoku normal; jigsaw9 expert is withheld by owner
  decision Q-c9n-pub-2 (a), like Killer Hard and Expert (S-OD7). In scope: their `difficultySupport` (the `support` of
  the T04 record for all 15 variants, minus jigsaw9 expert: 87 cells), their §9.1 targets by the existing rule (D11),
  the quick assertions, the published lists of the manual suites that pin the offers and the directly coupled Wordoku
  refusal assertion and title (G2; D14), the published qualification page (with the withheld verdict and its
  section), both guides in both languages and `generator/design.md` (task T06). No recorder refresh (D13). The 17
  newly registered manual tests ran once in `MANUAL-T06` before T06 acceptance (Q-c9n-pub-1 (a)): 13 passed and 4
  failed numerically (ruling T06-SP2). Correctness, soundness, uniqueness, skipped-case and integrity problems block
  acceptance; a verified numerical (availability or timing) failure gets the owner's disposition. Budgets change only
  on the owner's authorization, given by Q-c9n-pub-3 (a) for two: the CV6 budgets of the two published cells take
  their §9.1 targets (the `extra-regions` Easy row 200 → 2185 ms, Wordoku Normal 250 → 2921 ms), without a re-run.

**Out of scope**

- Rating version, exactness (`isExact`, `requiredOf`), tiers, bands, weights, clue floors and unit minimums, the target
  policy, attempts (8/4/2), samples per grid (12/30), caps (1,024 ratings, 32,768 proposals, 256 shallow ratings),
  uniqueness and objective guards, the 90 % threshold and every retained time budget.
- Killer's local search resolving the unit minimum from the spec instead of its dig's 0 (named open item N1).
- Converting pure removals at the floor into swaps (measured slower; N5).
- `core/js` and the Player: no file changes. `difficultySupport` lists: changed only by a separate owner publication
  decision after the requalification (taken on 2026-11-30 for the gained cells: N4, T06; jigsaw9 expert withheld by
  Q-c9n-pub-2 (a); no other list changes).
- Aligning other retained budgets of the manual suites with their targets (D12: only on the owner's authorization on
  evidence; given for the two of Q-c9n-pub-3 (a)), the smoke cells of the manual `perf` suite (N14), a GP measurement
  of the two published cells (N2, D10) and publishing jigsaw9 expert (N16: a later owner decision).
- A full §9.1 GP campaign (N2), and dedicated fixes or extra exploratory campaigns for hidden large-board levels.
  Hidden large-board cells remain in the unchanged 135-cell qualification (N9); they are not left out of its
  manifest.
- The options the owner did not choose: a classic9-Normal-only opt-in (Q-c9n-1 (b)), no engine change or a
  definition or threshold change (Q-c9n-1 (c)), and the validation packages Q-c9n-2 (b), (c) and (d).

## 3. Current state (summary)

- 83/100 on the batch [V]: 16 shallow Normals (naked pair as hardest step, 204-233) and one Easy fallback (7043);
  all 17 used 8 attempts, no time limit (report 2.3).
- Cause [V]: most dig samples end Easy at 29-30 clues (94.25 % Easy, 94.54 % at 29-30 clues, 89.54 % both); the local
  search checks the floors on a swap's removal before its addition (`digger.js:1802-1808`, since `6255b1ff`), so at the
  floor only the 26 single-group additions are possible and 315 of 338 searches end at the proposal cap (report 2.2,
  2.4).
- The level, not the seeds [V]: 525/600 = 87.5 % over three direct populations; qualification 36/40, at its threshold;
  86 -> 83 on the batch at the target activation `091a44b6` (report 2.5, 2.6).
- Prototype of the fix [V]: batch 100/100, 7100-7499 399/400, 8000-8099 100/100, qualification inputs 39/40, classic9
  Easy 97 -> 100; 62 of 520 pinned puzzles change; wire G09 changes 9 work counters (report 4).

## 4. Design

### 4.1 Components and exact code locations

| Location (at `78153fcb`) | Change |
|---|---|
| `generator/js/engine/digger.js:1799-1821`, `runLocalSearch`, the `else` branch of the proposal (the `kind` draw, the removal, the addition) | the new floor rule of 4.2 |
| `generator/js/engine/digger.js:385-410`, next to `unitsStayFilled` | one new helper, `swapKeepsFloors` (name the task's), see 4.2 |
| `generator/js/engine/digger.js:1654` (the sentence "The clue floor and the unit minimum of the level are kept." in the comment of `searchStrategy`, 1643-1667) | describe the precise rule of 4.2: the removal pre-check stays; a swap draw whose removal crosses a floor may add its group and is then checked against the clue floor and every unit minimum on the final candidate; other moves keep their existing checks. Do not claim that every local-search state already meets the nominal unit minimum (Killer). The stage-A file header (`digger.js:8-9, 27-33`) stays unchanged |
| `generator/js/engine/pipeline.js:30-31` (and the comment at 63-64) | `GENERATOR_VERSION = 3`, `SUPPORTED_GENERATOR_VERSIONS = [3]` |
| `generator/tests/suites/pipeline.test.js:1250-1265`; `cache.test.js:1510-1517`; `digger.test.js:953`; `export.test.js:911` | version pins: current version 3, version 2 refused for generation, the cache key `|g3|r3`, provenance 3 for a new result |
| `generator/tests/suites/pipeline.test.js`, describe "recovery: shallow allowance (MS05r3)" (around 2651-2910) or `digger.test.js` | the focused cases of 4.6 |
| `generator/tests/fixtures/regression.js` | only through the approved hash recorder, with a change report (4.4) |
| `generator/tests/fixtures/replay-wire.js` | only through `node tests/replay-fixtures.js --write` after `--check`, with a change report (4.4) |
| `generator/design.md:807, 819` and the local-search paragraph of §6.8 | the rule of 4.2; generator version 3 |
| `DEVELOPERGUIDE.md:236-238`, `DEVELOPERGUIDE.vn.md:221-222` | generator version 3, the only supported one |
| `USERGUIDE.md:101-107`, `USERGUIDE.vn.md:105` | generator version 3: a seed-only link or a recipe may give another puzzle; stored puzzles open as saved |
| `.github/workflows/pull-request.yml:19`, `.github/workflows/pages.yml:19` | the comment that cites S-AV14 at 83 of 100 |
| `docs/classic9-normal-hit-rate/closure.md` (new) | the dated S-AV14 closure record with its evidence; historical records are not rewritten |

No new file in `core/js` or `generator/js`, so no script list changes (`AGENTS.md`, "Where things go").

### 4.2 Algorithm: the floor rule of a local-search proposal

The measured behaviour (`O/probe.cjs`, function `swapReplacement`, patch `netSwap`) is the specification. In the
`else` branch of the proposal (cell moves, not sign moves):

```js
const kind = rng.next();                                   // unchanged draw
const full = groups.filter(function (g) { return isFull(g, cand); });
let netCheck = false;
if (kind < 0.9 && full.length > 0) {
  removed = full[rng.int(full.length)];                    // unchanged draw
  const crosses = clues - removed.length < ctx.minClues ||
    (ctx.minCluesPerUnit > 0 && !unitsStayFilled(model, unitClues, removed, ctx.minCluesPerUnit));
  if (crosses && !(additions && kind >= 0.45)) { stats.skipped++; continue; }   // pure removal: as today
  for (let i = 0; i < removed.length; i++) cand[removed[i]] = 0;
  netCheck = crosses;
}
if (additions && (kind >= 0.45 || removed === null)) {
  // draw and apply `added` exactly as today: empty groups other than `removed`, rng.int(empty.length)
}
if (netCheck && !swapKeepsFloors(model, unitClues, clues, removed, added, ctx.minClues, ctx.minCluesPerUnit)) {
  stats.skipped++;
  continue;
}
if (removed === null && added === null) { stats.skipped++; continue; }              // unchanged
```

`swapKeepsFloors` returns false when `added` is null or `clues - removed.length + added.length < minClues`; otherwise,
when `minPerUnit > 0`, it applies the move to `unitClues` (minus one for every unit of every removed cell, plus one for
every unit of every added cell), tests **every** unit of the model against `minPerUnit`, and restores `unitClues`
before it returns, on every path. It must not test only the units the move touches: Killer states already break the
nominal minimum in untouched units, and a touched-units test would accept swaps that the measured rule refuses
(report 3.2; Decision D2).

Properties to keep (each has a test or a check in section 6):

- random draws are those of today, plus one `rng.int(empty.length)` for a swap draw that crosses a floor;
- a refused candidate never reaches the memo, the uniqueness check (`uniqueWithin`), the rating (`rateCounted`), the
  keeper or a checkpoint; `caps.proposals` and `stats.tried` count it as today;
- an accepted swap is logged as today (`entriesOf`: `accept` then `reveal` with `reason: 'search'`), so the replay
  rebuilds the final board;
- Greater-Than's sign moves and boards without additions (`digger.js:1765`) behave as today, draws included.

### 4.3 Data and interfaces

No new option, setting, shown text or exchange field. `work` keeps its shape and meaning; its counters change where
the search changes (report 4.3). The dig log keeps its entries. `SG.digger` exports nothing new (the helper is
internal).

### 4.4 Generator version 3 and compatibility

- **Version.** `GENERATOR_VERSION` 3, `SUPPORTED_GENERATOR_VERSIONS` `[3]`; no version-2 generation branch, as the
  approved improve-generating policy foresees ("a later search change needs version 3",
  `docs/improve-generating/plan.md:432-438`). Rating version stays 3; wire version 2, cache schema 4, history store v2
  and the exchange format stay.
- **History.** Stored puzzles (`kind: 'stored'`) restore without generating (`generator/js/ui/history.js:285`) and
  keep their recorded generator version; recipes regenerate with version 3 and may give another puzzle in an affected
  cell (the documented policy, `USERGUIDE.md:101-111`).
- **Cache.** The key holds `g` + the generator version (`generator/js/ui/cache.js:132-135`), so version-2 entries are
  never served as version 3.
- **Wires and exports.** `fromWire` reads any recorded version (`pipeline.js:412-444`); exported documents keep the
  provenance they state.
- **Regression hashes.** Expected changes (report 4.3): 62 of 520 keys, in classic6/hard 6, classic9/easy 7,
  classic9/normal 18, classic9/expert 4, diagonalX/easy 7, samurai/easy 2, butterfly/normal 4, flower/normal 2,
  wordoku/normal 12. The task first runs the bounded check, writes a per-key change report with the cause, and only then
  the approved refresh; any other changed key stops the task for a ruling. The quick smoke test's seed-1 record changes
  only for classic9/normal (`smoke.test.js:16-19, 68-76`), through the same refresh.
- **Wires.** Expected: G09 changes 9 `work` counters (attempts 5, 7 and 8) and all five wires their version fields
  (`generatorVersion`, `config.generatorVersion`); puzzles, ratings and dig logs unchanged (`O/wires/`,
  `E/cross-killer.json`). Any other difference stops the task for a ruling.
- **Goldens.** G01-G14 expected unchanged (their requests keep puzzle and dig log, `O/goldens/`); the formal
  `tests/replay-goldens.js --check` confirms it.
- **Help examples and Player.** `player/js/ui/help-examples.js` stores puzzle snapshots: unchanged. No Player file
  changes.

### 4.5 Qualification and GP

- **Qualification** (Q-c9n-2 (a)): the unchanged protocol of `generator/tests/qualify.js` (jobs 4, 40/100 inputs, its
  own 2/10/30 s budgets), all 135 cells (the hidden large-board cells included), one merged record on the version-3
  source. Offers follow that record only by a separate owner publication decision; a hidden level that now qualifies
  is reported, not published. A currently offered cell that loses its verdict blocks acceptance until the owner
  decides (B3).
- **GP:** a targeted 50-run check against the §9.1 targets (`generator/tests/fixtures/perf-helper.js:32, 67-83`;
  `generator/tests/perf.js:120, 503`: 50 runs from seed 7000, strict `p95 < target`) of the offered cells whose pinned
  puzzles change (classic6/hard 350 ms, classic9/easy 2,342, normal 2,627 and expert 1,323, butterfly/normal 3,000,
  flower/normal 8,000) and of diagonalX/normal (200), whose screened p95 is close to its target: 350 requests, a
  targeted subset, not a GP verdict on all 85 offers. The serial screens' mean times give about 1 min of generation
  [A]; the duration is priced in the manifest. A miss stays a failed measurement and needs a pack-author ruling; the
  owner decides any acceptance waiver or changed risk (B5); no target changes. The qualification never stands in for
  GP.

### 4.6 Tests

New focused quick cases, each failing on the base code where stated:

1. A search started from a state exactly at the clue floor (29 and 30 clues, classic9 Normal, floor 29) rates swap
   candidates (a full group removed and an empty one added) whose clue count stays at or above the floor (fails
   today: only additions are rated there).
2. A floor-crossing swap selected for `netCheck` that fails the final clue count or any unit minimum is skipped before
   the memo, the uniqueness check, the rating, the keeper and any checkpoint. A pure removal that crosses a floor stays
   skipped by the existing pre-check. All other moves keep their existing checks: this is not a new global requirement
   that every rated state (a Killer state, for example) meets the nominal unit minimum.
3. Unit minimum: for a floor-crossing swap, an addition that repairs the removal is allowed only when every unit of the
   final candidate meets the minimum; an unrepaired touched unit, or a pre-existing violation in an untouched unit
   (the Killer case), refuses that swap. An ordinary addition and a non-crossing move in a deficient state keep
   today's behaviour.
4. Unequal groups (rotational 180: pairs and the centre): removing a pair and adding the empty centre lowers the count
   by one, allowed when the result meets the floor (30 -> 29 with floor 29) and refused when it does not (30 -> 29
   with floor 30, set through the `minClues` option, `digger.js:1514`); removing the centre and adding a pair raises
   it by one (29 -> 30).
5. Greater-Than (signs, no additions): the proposals, draws and result of a seeded local search are unchanged.
6. Determinism: the same seed gives the same puzzle through the direct call, the pipeline and the cooperative stepper.

The existing work-conservation, cap, allowance and checkpoint tests stay as they are and must pass.

## 5. Decisions

### 5.1 Owner decisions

| ID | Decision | Decided by | Date | Source commit |
|---|---|---|---|---|
| Q-c9n-1 | (a): the measured final-state floor check for local-search swaps is activated in every level and variant, as generator version 3 | owner (Discord) | 2026-11-29 | question `bdbcd553` (`clarifications.md`); answer Discord message 1576511196423655525, 2026-11-29 15:12 +07:00 |
| Q-c9n-2 | (a): the common checks, the full requalification of the 135 cells under the unchanged protocol (one merged record on version 3) and the targeted 50-run GP check of the seven cells of 4.5 | owner (Discord) | 2026-11-29 | question `bdbcd553` (`clarifications.md`); answer Discord message 1576511196423655525, 2026-11-29 15:12 +07:00 |
| N4 | Publish the three cells that the requalification gained (diagonalX easy, jigsaw9 expert, wordoku normal); then push the branch and open a pull request, not merged, whose description describes the changes with screenshots | owner (Discord) | 2026-11-30 | the item N4 of `closure.md` and the `GAINED` lines of T04's `verdicts.txt` (`490d00cb`, `1d32d05c`); answer Discord message 1576762537700106342, 2026-11-30 07:51 +07:00 |
| Q-c9n-pub-1 | (a): the 17 manual tests that the publication registers for the three cells (13 per-level tests, 3 `CV3` tests of the `variants` sweep, the renamed Wordoku refusal) run once, in the family `MANUAL-T06`, after the publication edits and before T06 is accepted. Every failure returns for its required disposition: correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance, and a verified numerical (availability or timing) failure gets the owner's disposition; no budget changes without the owner's authorization. The same answer approved the manifest amendment `manifest/amendment-t06/` (7 invocations, bound 365 s) | owner (Discord) | 2026-11-30 | question `tasks/classic9-normal-hit-rate/review-2.md` §3 (SA-Astra), relayed with the priced package in the orchestrator's addendum, Discord message 1576791177578029100; answer Discord message 1576794152044208269, 2026-11-30 09:57 +07:00 ("Q-c9n-pub-1 a") |
| Q-c9n-pub-2 | (a): Jigsaw 9 Expert is not published in this release; it stays hidden like Killer Hard and Expert (S-OD7), and the published page and both user guides say so. Its two numerical failures of `MANUAL-T06` (I5 16 of 20 exact; CV6 10,636 ms) lapse with the level. This changes N4 for that one cell: T06 publishes two cells (87 offered) | owner (Discord) | 2026-11-30 | question `a5f9c446` (`tasks/classic9-normal-hit-rate/ruling-T06-1.md` §3, ruling T06-SP2), posted by the orchestrator; answer Discord message 1576826681115676864, 2026-11-30 12:06 +07:00 ("Q-c9n-pub-2 a q-c9n-pub-3 a") |
| Q-c9n-pub-3 | (a): the retained CV6 budgets of Diagonal X Easy (`extra-regions.test.js`, one table for both boards, Easy 200 → 2,185 ms) and Wordoku Normal (250 → 2,921 ms) take their §9.1 targets, as the owner decided on 2026-11-29 for seven checks that failed against their retained value inside their target; no re-run (the recorded statistics, 559.0 and 600.8 ms, are below the aligned limits of 4,370 and 5,842 ms) | owner (Discord) | 2026-11-30 | question `a5f9c446` (`ruling-T06-1.md` §3, ruling T06-SP2); answer Discord message 1576826681115676864, 2026-11-30 12:06 +07:00 |

Owner approvals still to come, by the existing rules and not open questions: the priced run manifest before any
timed, heavy or recording run (P0; given as Q-c9n-M1 (a), `1acfff39`), any publication change after the
requalification (P3; given on 2026-11-30 for the gained cells, N4 above, with jigsaw9 expert withheld by
Q-c9n-pub-2 (a)), and the manifest amendment of the family `MANUAL-T06` (given with the answer to Q-c9n-pub-1 above;
recorded in its `approval`). The disposition of a verified numerical failure of `MANUAL-T06` is an owner decision
(given for the four failures by Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a)); a correctness failure blocks acceptance. The
merge of the pull request stays an owner decision.

### 5.2 SA technical decisions

Decided by SA-Opus and SA-Astra (authority: the role rules); recorded at `bdbcd553` (this plan §5 and both round-1
cross-reviews). The inspected code base is `78153fcb`. D5 inherits the approved version policy of improve-generating
and is activated by Q-c9n-1 (a).

| ID | Decision | Decided by | Date | Source commit |
|---|---|---|---|---|
| D1 | The cause of S-AV14 is the order of the floor check in the local search's swap (`digger.js:1802-1808`) combined with digs that end at the floor; the fix changes only that check | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D2 | The rule is the measured one (4.2): pure removals as today; a floor-crossing swap draw keeps its addition and is checked on the net clue count and **every** unit; not a touched-units variant (CR-ASTRA-1) | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D3 | The implementation must reproduce the prototype's records exactly (puzzles, exact flags, attempts, work) on the frozen populations; the reference text of the behaviour is `O/probe.cjs` `swapReplacement` | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D4 | Unchanged: rating version 3, exactness, target policy, bands, weights, tiers, clue floors and unit minimums, attempts, samples, caps, guards, the 90 % threshold, retained time budgets | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D5 | Generator version 3, `SUPPORTED_GENERATOR_VERSIONS = [3]`, no version-2 generation branch; recorded versions of stored data are never rewritten (existing approved policy) | SA-Opus, SA-Astra | 2026-11-29 | `21821238`, `docs/improve-generating/plan.md` §4.6, lines 432-438 (Q-IG5-2 (a)): inherited policy; activated by Q-c9n-1 (a) |
| D6 | Killer's local-search unit-minimum resolution is not changed in this plan (N1) | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D7 | Artefacts change only through their recorders, after a check and a per-key change report; unexpected keys or fields stop the task for a ruling | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D8 | The acceptance gate is the existing 90 % batch plus the record identity of D3; the measured 99.7 % and the score mix are characterisation, not a new service level or a definition | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D9 | No new shown text; the guides change only for generator version 3 and the documented local-search rule | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D10 | The qualification is not a GP measurement; GP is a separate, priced item (CR-ASTRA-3) | SA-Opus, SA-Astra | 2026-11-29 | `bdbcd553` |
| D11 | The publication follows the repository's mechanism (improve-generating-v5 T23, `b16d4276`): the support lists equal the `support` of the T04 record; each new §9.1 target is `min(board budget, max(the target of the level before, 0 when it has none, ceil(3 q)))` from the record's raw p95 q (diagonalX easy 2,185 ms, wordoku normal 2,921 ms); jigsaw9 expert, withheld by Q-c9n-pub-2 (a), keeps no target and the support lists equal the record's `support` minus that cell; the other 85 targets are kept: no refit, no cascade, no GP measurement (D10) | SA-Opus (pack author; SA-Astra reviews T06) | 2026-11-30 | this amendment; ruling T06-SP2 |
| D12 | Retained manual budgets stay unchanged unless the owner later authorizes a change on evidence (Jigsaw Expert 900 ms, Wordoku Normal 250 ms, the extra-regions Easy row 200 ms, documented as contrasts). N13 is an unverified CV6 risk, not a measured failure. Whether to validate it before T06 acceptance or defer it is the owner's Q-c9n-pub-1 decision; the 2026-11-29 decision is a precedent, not an advance waiver. On the evidence of `MANUAL-T06` the owner authorized the two budgets of the published cells (Q-c9n-pub-3 (a): the extra-regions Easy row 200 → 2,185 ms, Wordoku Normal 250 → 2,921 ms); Jigsaw Expert's 900 ms stays with its withheld level | SA-Opus (pack author); text of SA-Astra's review 2 | 2026-11-30 | this amendment; `tasks/classic9-normal-hit-rate/review-2.md` §3; ruling T06-SP2 |
| D13 | No recorder refresh is required by the support-only production diff (the support lists are not part of the regression records, the replay wires or the goldens). The validation package of T06 is the family `MANUAL-T06` of the approved amendment `manifest/amendment-t06/` (Q-c9n-pub-1 (a)), built by `O/pack-tools/build-amendment-t06.cjs` with the bound rule of the approved manifest | SA-Opus (pack author); text of SA-Astra's review 2 | 2026-11-30 | this amendment; `review-2.md` §3; answer Q-c9n-pub-1 (a) |
| D14 | The published lists of the manual suites `jigsaw`, `wordoku` and `extra-regions` (one list per board from now on) and the directly coupled Wordoku refusal assertion and title (G2) follow the offers: the owner's N4 decision is the request that AGENTS.md requires for changing the qualification lists and the heavy suites. The 17 newly registered manual tests run once in `MANUAL-T06` before T06 acceptance (Q-c9n-pub-1 (a)). Correctness failures block acceptance; a verified numerical failure gets the owner's disposition; budgets change only on the owner's authorization. The manual `perf` suite's smoke substitution `wordoku/normal` → `wordoku/easy` stays (N14), as `greaterThan/normal`'s did in T23. With jigsaw9 expert withheld (Q-c9n-pub-2 (a)), Jigsaw's published list stays as it was | SA-Opus (pack author; SA-Astra reviews T06) | 2026-11-30 | this amendment; `review-2.md` §2 and §3; answer Q-c9n-pub-1 (a); ruling T06-SP2 |

## 6. Acceptance criteria

**Business**

| ID | Criterion | Verified by |
|---|---|---|
| B1 | The S-AV14 assertion passes: at least 90 of 100 exact on 7000-7099, test unchanged (expected 100) | the filtered heavy Normal batch, all 8 tests, `--results` record |
| B2 | The frozen holdout 8000-8099 has at least 90 of 100 exact, every miss reported (expected 100) | a bounded probe with the batch call |
| B3 | Every currently offered cell keeps its offer in the full 135-cell requalification under the unchanged protocol; a lost verdict blocks acceptance until the owner decides; a hidden cell that now qualifies is reported, its publication a separate owner decision | the merged 135-cell qualification record on the version-3 source; no stale-cell retagging |
| B4 | Every returned puzzle is valid and unique with a complete sound proof; a miss keeps its honest warnings | the invariant checks of the batch and of the probes |
| B5 | Each of the seven GP cells of 4.5 has a complete 50-run record against the strict `p95 < target`. A miss stays a failed measurement and needs a pack-author ruling; the owner decides any acceptance waiver or changed risk; targets stay unchanged | the seven GP records and their dispositions; no all-offer GP claim |
| B6 | (amendment 2026-11-30, Q-c9n-pub-2 (a)) Users are offered exactly the 88 cells of the requalification record minus Jigsaw 9 Expert, withheld: 87 cells. Diagonal X Easy and Wordoku Normal can be chosen in the Generator, its help dialog and both guides list them, the published page and both user guides say that Jigsaw expert is withheld, and no other offer changes | `check-support.cjs` against the T04 record with `--withhold=jigsaw9/expert` (`SUPPORT EQUAL 15 variants, 87 cells`); both apps' `help` suites; the screenshots of the pull request (shots and expected states: `O/pr-screenshots.md`) |

**Technical**

| ID | Criterion | Verified by |
|---|---|---|
| T1 | Record identity (D3) on 7000-7099, 7100-7499, 8000-8099 and the 40 qualification inputs | compare with `O/netswap-check-7000-7099.json`, `O/pop-netswap-7100-7499.json`, `E/net-swap-8000-8099.json` and `E/net-swap-qualification40.json` (givens and work present), using the deterministic field and work projections of `E/cross-check.cjs`, targets at their recorded precision; timings, source and tool metadata and the expected generator-version change are excluded. `O/qualification/classic9-normal-netswap.json` (no givens, no work) is a supplementary screen, not an identity record |
| T2 | The cases of 4.6 fail on the base code where stated and pass on the new code | the focused suites, then a run of the new cases against the base `digger.js` |
| T3 | Caps, counters and the allowance keep their meaning | the existing work-conservation, cap and allowance tests |
| T4 | Determinism and route agreement | the existing I4, pipeline, worker and stepper tests |
| T5 | Version 3: pins updated, version-2 stored puzzles restore unchanged, version-2 cache entries not served, a new export states 3 | the history, cache, export and pipeline suites |
| T6 | Regression keys changed = the change report (expected 62), each explained; all other records equal | the bounded hash check, then the approved refresh |
| T7 | Wires differ only as expected (G09 work counters; version fields of all five); goldens G01-G14 unchanged | `tests/replay-fixtures.js --check`, `tests/replay-goldens.js --check` |
| T8 | The classic9 GD batches of the 7 offered levels and the confusion matrix pass, the Normal median-time check included | the per-level heavy shards |
| T9 | Every selected manual case has a complete retained outcome. Correctness and contract failures block; numerical availability or timing failures stay failed with their cause and need a pack-author ruling, the owner deciding any waiver or changed risk | bounded selections of the manual `wordoku`, `extra-regions`, `jigsaw` and `killer` suites and of the manual `variants` descriptions for classic6 and the four multi-grid variants (there is no manual multi-grid suite; the quick `multigrid` suite is part of T10; no `SG_DEEP=1` run; the manual `greater-than` suite is not selected: its sign path is unchanged, `digger.js:1765`, and its pinned records do not change). Exact selectors, counts and bounds are frozen in the manifest |
| T10 | Both complete quick sets (Generator and Player) are green after the authorized artefact refresh; both apps' `help.test.js` guide checks pass | the existing disjoint quick shards of `docs/difficulty-v3/recovery-quick-cost.md`; no skipped smoke test and no omitted guide check |
| T11 | (amendment 2026-11-30) The publication changes only the two support lists, the two §9.1 targets, the named quick assertions, the manual suites' published lists and the directly coupled Wordoku refusal assertion and title (G2), the two CV6 budgets of Q-c9n-pub-3 (a), and the documents (12 files; `jigsaw.js` and `jigsaw.test.js` unchanged); `regression.js`, `replay-wire.js` and `replay-goldens.js` are unchanged; both complete quick sets are green with unchanged counts (4,953 and 3,014); the measured and the publication identity are recorded separately | `SCOPE` and `GUARD-HEAD` of T06; its quick-set records; its `identity.txt` |
| T12 | (amendment 2026-11-30, Q-c9n-pub-1 (a)) The 17 manual tests that the publication registers for the three cells ran once in `MANUAL-T06` under the approved amendment, each with a complete retained outcome. Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance; an ambiguous I5 failure first has the pack author's classification ruling; a verified numerical failure has the owner's disposition. No budget, threshold, test or published list was changed to obtain a pass, except by the owner's dispositions. Result: 13 passed, 4 numerical failures (ruling T06-SP2), disposed of by Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a) | T06 steps 10 to 12 (`lists.txt`, `loop.txt`, `validation/`, `outcomes.txt`), ruling T06-SP2, the owner's answers and T06 step 7a |

## 7. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Seed drift | links and recipes of affected cells give another puzzle once | generator version 3, documented; stored puzzles unaffected |
| The code differs from the measured rule (for example a touched-units helper) | other puzzles, unmeasured behaviour (Killer) | D2, D3, T1, test 4.6 (3) |
| More ratings in some searches | slower requests in a cell | measured faster on most cells, about +7 % at worst on the screen; caps unchanged; GP check (4.5) |
| Quick-test pins on real seeds | failing quick tests | code and fixture refresh in one task (P1); per-failure cause in the task report; pack-author ruling; no blind re-pin |
| Killer work drift from the extra draw | changed `work` in wires and records | declared artefact change (G09); D7 |
| Requalification moves an offer | a level hidden or a new one qualifying | publication is a separate owner decision |
| Machine timing noise | the Normal median check (326 ms on the base source against 300) or a GP cell near its target | runs in declared conditions; raw results kept; no budget change |
| Single seeds lose exactness | 7130, Sohei Normal 3899037254 | acceptance on rates and record identity, not on single seeds |

## 8. Phases and task outline (for break-tasks)

| Phase / task | Content | Gate |
|---|---|---|
| P0 | Owner answers recorded (5.1, done); both SAs accept the final plan; task pack released; the priced run manifest approved by the owner, each invocation below 540 s | no implementation before the final plan; no timed, heavy or recording run before the manifest approval |
| P1 Implementation, identity and artefacts | in this order, in one task: the 4.2 rule and helper, version 3 and pins, the cases of 4.6 and the EN/VI documents; the frozen-record comparison; the bounded hash and wire checks with per-key change reports; the authorized recorder refresh; the formal golden and wire checks; then both complete quick sets | acceptance T1-T7 and T10, B2; one coherent green implementation and artefact commit |
| P2 Heavy validation | GD classic9 (7 levels) and the confusion matrix; the selected manual cases of acceptance T9; the targeted 7-cell GP check | B1, B4, B5, T8, T9 |
| P3 Requalification | the full requalification of the 135 cells under the unchanged protocol, one merged record on the version-3 source; a current-source report and any publication proposal to the owner | B3 |
| P4 Closure | the dated S-AV14 closure record, the workflow comments, the evidence index and every disposition | all criteria met, or each failure ruled on by the pack author with any waiver decided by the owner; no unresolved blocking failure |
| P5 Publication (amendment of 2026-11-30) | two of the three gained cells (N4; jigsaw9 expert withheld by Q-c9n-pub-2 (a)): support lists, §9.1 targets, quick assertions, the manual suites' published lists and the Wordoku refusal assertion (G2), the two CV6 budgets of Q-c9n-pub-3 (a), the published qualification page and the documents; the 17 newly registered manual tests once in `MANUAL-T06` (Q-c9n-pub-1 (a)) (task T06, with its amendment of ruling T06-SP2); then the orchestrator pushes the branch and opens the pull request, not merged, with screenshots | B6, T11, T12; both complete quick sets green; no unresolved blocking failure of `MANUAL-T06`, and each verified numerical failure with the owner's disposition |

Order: P0 -> P1 -> P2 -> P3 -> P4 -> P5. The code and the fixtures it changes stay in one implementation task: the complete
quick sets run after the approved fixture refresh, never against the known stale smoke hash of classic9/normal
(`smoke.test.js:68-76` reads `regression.js`). Every priced timed or recording invocation runs through the lock
helper under its approved manifest; no broad unpriced run is implied. (Phases are named P to keep them apart from
the technical criteria T1-T10.)

## 9. Named open items

| ID | Item | Status |
|---|---|---|
| N1 | Killer's local search uses the spec's unit minimum (1 or 2) while its dig uses 0 (`killer.js:1003-1018`, `digger.js:1515, 2297-2302`) | pre-existing; not changed here; a later Killer task |
| N2 | A full §9.1 GP campaign after version 3 | not planned; only the targeted cells of 4.5 |
| N3 | Residual Normal misses (2 of 640 measured: 7130, qualification index 13) | honest fallbacks; no new service level |
| N4 | Hidden levels that may now qualify (wordoku/normal is a candidate) | decided 2026-11-30 (5.1): of the three gained cells, diagonalX easy and wordoku normal are published by T06 (P5); jigsaw9 expert is withheld (Q-c9n-pub-2 (a), N16) |
| N5 | Pure removals at the floor are still skipped; 77 of 154 searches still end at the proposal cap on the batch | a later efficiency topic; `netSwapAll` measured slower |
| N6 | classic9 Normal's shallow region (naked-pair puzzles score at least 180 when E >= 24) | a calibration observation for a later rating review |
| N7 | The manual Normal median check is machine-dependent (326 ms on the base source) | expected to pass (126-139 ms measured); results kept raw |
| N8 | Independence: SA-Opus saw SA-Astra's file names and three report lines before its round-1 analysis was written | disclosed in both analyses and the report |
| N9 | Hidden large-board levels were not measured with the fix | not offered; the 135-cell requalification (Q-c9n-2 (a)) covers their verdicts |
| N10 | The classic9-Normal-only opt-in and the scoped validation package (d) | closed 2026-11-29: the owner chose Q-c9n-1 (a) and Q-c9n-2 (a) (5.1); out of scope (section 2) |
| N13 | The manual tests that the publication newly registers for the three cells (inventory: 13 per-level tests, 3 `CV3` tests of the `variants` sweep and the renamed Wordoku refusal; `O/pack-precheck/t06/inventory-diff.txt`) have not run yet. Among them the CV6 checks keep their retained budgets (Jigsaw Expert 900 ms, Wordoku Normal 250 ms, the extra-regions Easy row 200 ms), below their new §9.1 targets (10,000, 2,921 and 2,185 ms) and below the record's p95 (9,088, 946 and 728 ms): an unverified risk of failure, not a measured one; the per-level hit-rate assertions of Jigsaw and Wordoku (at least 18 of 20 exact) are unverified too | Q-c9n-pub-1 (a): they run once in `MANUAL-T06` (T06 steps 10 to 12, T12); a correctness failure blocks acceptance, a verified numerical failure gets the owner's disposition; budgets change only on the owner's authorization (D12, D14). Ran on 2026-11-30: 13 of 17 passed, no correctness failure; four numerical failures (Jigsaw Expert I5 16 of 20 and CV6 10,636 ms; Diagonal X Easy CV6 559 ms; Wordoku Normal CV6 601 ms), classified by ruling T06-SP2; disposed of on 2026-11-30 by Q-c9n-pub-2 (a) (Jigsaw Expert withheld; its two failures lapse) and Q-c9n-pub-3 (a) (the two other CV6 budgets aligned to their targets; not run again) |
| N14 | The manual `perf` suite keeps its smoke substitution `wordoku/normal` → `wordoku/easy` (pinned by the quick `manual-corpus` test) although `wordoku/normal` is offered now | kept (D14), as `greaterThan/normal` in improve-generating-v5; a later review of the smoke cells |
| N15 | Existing manual tests whose input the publication widens (their names are unchanged, so they are not among the 17 of N13): the `variants` tests CV0, CV4, CV5, CV6 (sanity) and CV7 of diagonalX, jigsaw9 and wordoku; the `extra-regions` test "diagonalX: most puzzles reach the level that was asked for"; the `difficulty` tests of the published offers, the support order and the derived floors | not run by `MANUAL-T06` (outside Q-c9n-pub-1 (a)). The pack author's replay of their assertions on the published cells passed 13 of 13 (`evidence/sa-opus/t06-sp2/`: 9 of 9 without generation, 4 of 4 through the lock in 36.6 s; the `extra-regions` share is 126 of 128). The tests themselves run at the next heavy-tier run (ruling T06-SP2). With jigsaw9 expert withheld (Q-c9n-pub-2 (a)), its part lapses |
| N16 | Jigsaw 9 Expert, which the requalification offers (36 of 40, p95 9,088 ms), is withheld by owner decision Q-c9n-pub-2 (a) after `MANUAL-T06` (16 of 20 exact, slowest 10,636 ms; pooled 52 of 60), like Killer Hard and Expert (S-OD7) | hidden until a later calibration; publishing it is a later owner decision |

(N11 and N12 are items of the task pack, `tasks/classic9-normal-hit-rate/check-list.md` §6.)

## 10. References

- Request and questions: [request.md](request.md), [clarifications.md](clarifications.md), [report.md](report.md).
- Analyses and cross-reviews: [SA-Opus analysis](sa-opus/round-1-analysis.md),
  [SA-Opus cross-review](sa-opus/round-1-cross-review.md), [SA-Astra analysis](sa-astra/round-1-analysis.md),
  [SA-Astra cross-review](sa-astra/round-1-cross-review.md); draft review
  [SA-Astra](sa-astra/round-1-draft-review.md) and [SA-Opus response](sa-opus/round-1-draft-response.md).
- Evidence: `evidence/sa-opus/` (probes, records, `runs.txt`), `evidence/sa-astra/` (measurements,
  `net-swap-qualification40.json`, `cross-check.cjs` and `.json`, `cross-killer.json`, `draft-check.json`, `runs.txt`).
- Code: `generator/js/engine/digger.js` (local search 1690-1896, helper area 385-410, caps 718-738), `difficulty.js`
  (levels 124-136, sets 348-375, `requiredOf` 405-414), `pipeline.js` (versions 30-31, wire 412-444),
  `generator/js/variants/killer.js:1003-1018`, `generator/js/ui/cache.js:132-135`, `history.js:285`.
- Tests and tools: `generator/tests/manual/difficulty.test.js:1237-1379`, `generator/tests/qualify.js`,
  `generator/tests/perf.js`, `generator/tests/fixtures/qualification-records.js`, `perf-helper.js`, `regression.js`,
  `replay-wire.js`, `generator/tests/replay-fixtures.js`, `generator/tests/suites/smoke.test.js`.
- Policy: `AGENTS.md`; `docs/improve-generating/plan.md` §4.6 (generator versions); `generator/design.md` §6.8, §9.1,
  §15; `docs/difficulty-rating/qualification.md`; `tasks/improve-generating-v5/check-list.md` 4.4-4.5 (lock, manifests).
- Publication (amendment of 2026-11-30): the record `evidence/T04/qualification.json` (its `support`) and its table
  `evidence/T04/qualification.md`; the precedent `tasks/improve-generating-v5/T23-publication.md` and
  `T23-publication-table.md` (`b16d4276`); the task `tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md` and
  its pre-check `evidence/sa-opus/pack-precheck/t06/`; SA-Astra's review `tasks/classic9-normal-hit-rate/review-2.md`
  (T06-R1, Q-c9n-pub-1) and SA-Opus's response `response-2.md`; for Q-c9n-pub-1 (a), the manifest amendment
  `manifest/amendment-t06/run-manifest.json` (built by `evidence/sa-opus/pack-tools/build-amendment-t06.cjs`; its
  draft, calibration, preflight, gate and loop simulations in `evidence/sa-opus/pack-precheck/t06/option-a/`); the
  outcomes of `MANUAL-T06` (`evidence/T06/`), the ruling T06-SP2 with Q-c9n-pub-2 and Q-c9n-pub-3
  (`tasks/classic9-normal-hit-rate/ruling-T06-1.md`) and its replay of N15 (`evidence/sa-opus/t06-sp2/`); after the
  owner's answers, the amendment of T06 (step 7a, the amendment edits S1 to S39, its pre-check
  `evidence/sa-opus/pack-precheck/t06/sp2/`) and the resume ruling T06-SP2-R
  (`tasks/classic9-normal-hit-rate/ruling-T06-2.md`).
