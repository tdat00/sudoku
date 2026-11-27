# T04: N1: finned-fish pruning

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.3, §4.4 N1 (Q-IG5-1 (a); TD-4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T03b and the owner's approval of `H/manifests/campaign.json` |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2.5 h, machine about 60 min (inside the campaign manifest) |

## Goal

The finned X-Wing and finned Swordfish searches, which take 12 to 63 % of several slow upper-level requests, skip
base-line combinations that cannot hold a finned fish before trying every cover combination. Every puzzle, rating,
hint and step stays exactly the same; the measured requests get faster (sohei Nightmare about 2x).

## Authority and fixed points

- Plan §4.4 N1 (the two necessary conditions, cover order and cleanup unchanged, `spend` before `finnedOf`), §4.1
  (E0), §4.3 (gate N1 of `H/manifests/kernels.json`).
- Must not change: the findings, their order, the work units (`spend(run)` at `core/js/engine/tech-fish.js:1112`, in
  `extendFinnedBases`, before `finnedOf`), the caps, `capHit`, the observer records and the `ctx.check()` sequence.
  `finnedOf` calls no `ctx.check()` and charges no unit; it must stay so.

## Scope

- **Change:** `core/js/engine/tech-fish.js` (function `finnedOf`, lines 1071-1102 at `372112c8`, and the comment
  above it); `core/tests/suites/tech-fish.test.js` (new `describe` block of the Tests table).
- **Create:** `H/evidence/T04/pin.cjs` (step 1), `H/evidence/T04/` (gate outputs).
- **Allowlist** (`SCOPE`): `core/js/engine/tech-fish.js,core/tests/suites/tech-fish.test.js,generator/tests/artifacts/improve-generating-v5/evidence/T04/`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline generator/tests/artifacts/improve-generating-v5/lib generator/tests/fixtures`
  → empty.

## Steps

1. Before any edit, record the entry commit (`git rev-parse HEAD`) in the final report and write
   `H/evidence/T04/pin.cjs` (Node CommonJS; run through the lock as the campaign family `PIN-T04`:
   `Invoke-Dv3Node -Task 'IG5-T04-pin' -NodeArgs @('generator/tests/artifacts/improve-generating-v5/evidence/T04/pin.cjs',
   '--source=HEAD', '--out=generator/tests/artifacts/improve-generating-v5/evidence/T04/pinned.json')`). It loads the
   engine with `loadEngine({ source })` of `H/lib/load.cjs` (no probes), reads
   `H/manifests/boundary-positions.json`, and walks the positions with `kind: 'captured'`, `family: 'fish'` and
   `request` `{ variant: 'classic9', level: 'nightmare', seed: 1 }`, in file order. For each it asserts that the
   canonical JSON of `modelOf(SG, position)` of `H/lib/positions.cjs`
   (`require('../../lib/positions.cjs')`; the whole enumerable model, typed arrays as
   arrays, keys sorted, as the census digest of T02c) equals that of `SG.classicModel.build(9)` (stop otherwise),
   rebuilds the state with `stateOf(position)` of the same module (`value`, singular, as T03a writes it) and runs
   `SG.fishSearch.finnedXWing(model, state, ctx)` and `SG.fishSearch.finnedSwordfish(model, state, ctx)`, each with
   `ctx = SG.techniques.createContext(model, { onPatternWork: function (r) { seen.push(r); } })` and a fresh `seen`.
   It keeps the first two positions whose `finnedSwordfish` work is at least 1 (stop when fewer than two) and writes
   `{ source: <identity of loadEngine>, positions: [ { positionId, candidates, value, finnedXWing: { finding, work },
   finnedSwordfish: { finding, work } } ] }` (`finding` = `JSON.stringify` of the Finding or `null`).
2. In `finnedOf`, after the pool is built, its marks are cleared and `if (pool < size) return null;` (line 1086),
   add, before the insertion sort:
   - `if (pool === size) return null;` (every cover is chosen, so no base candidate is left as a fin, and
     `finnedFindingOf` needs `fins > 0`);
   - the fin-box test: let the base candidates be `info.finCell[i * stride + k]` with cover
     `info.finCover[i * stride + k]` for `i = info.finPick[s]`, `s` in `0..size-1`, `k` in `0..info.finCount[i]-1`.
     For each distinct box `B = info.boxOf[c]` of a base candidate with `B !== -1`, count the distinct covers of the
     base candidates `c` with `info.boxOf[c] !== B` (a candidate with `boxOf === -1` always counts); when that count
     is at most `size` for at least one such `B`, continue; otherwise `return null`. Use `info.finPoolMark` (all
     zero at that point) to mark covers and clear every mark you set before returning or continuing.
3. Do not change the cover order (the sort and `extendCovers`), `finnedFindingOf`, `extendFinnedBases`, `spend` or
   `findBounded`. The new code allocates nothing per call (no `new`, no array literal in the loop).
4. Rewrite the comment above `finnedOf` (lines 1068-1070) to say, in English: the covers are every combination among
   the covers of the base candidates, in unit order; a base combination is rejected before that enumeration when all
   its covers would be chosen (no fin) or when no single box can hold all its fins (more than `size` covers outside
   every box); both are necessary conditions, so the result and the work of the call are unchanged.
5. Add the tests of the Tests table to `core/tests/suites/tech-fish.test.js` in a new
   `describe('finned fish: pruning keeps every result (N1)', ...)`. Embed only plain data from `pinned.json` (the
   two `candidates` and `value` arrays, the Finding texts and the work values); the model is
   `SG.classicModel.build(9)`; the state is rebuilt as in step 1; the context is
   `SG.techniques.createContext(model, { onPatternWork: ... })`. The tests call only the two seams (no propagation,
   so no constraint extension is registered or removed), and reference no `SG.pipeline`, no Generator variant and no
   file under `H` at run time.
6. Run the gates in the order of the table below; the kernel gate is `KGATE T04 N1` (check-list 4.6), run as the
   approved family `KGATE-N1` with `--reference=HEAD`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/tech-fish.test.js` | `finnedXWing keeps its result and work on position 1` | position 1, `SG.fishSearch.finnedXWing` with an observer | Finding and `work` equal the pinned values |
| same | `finnedSwordfish keeps its result and work on position 1` | position 1, `SG.fishSearch.finnedSwordfish` | equal the pinned values |
| same | `finnedXWing keeps its result and work on position 2` | position 2 | equal the pinned values |
| same | `finnedSwordfish keeps its result and work on position 2` | position 2 | equal the pinned values |
| same | `a work limit still caps at the same unit` | position 1, `SG.fishSearch.finnedSwordfish(model, state, ctx, { workLimit: W - 1 })`, W = its pinned work (at least 1) | Finding null, observer `{ work: W - 1, capHit: 'work' }` |

## Documentation

The comment of step 4. No guide or design change (no behaviour or interface changes).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `PIN-T04` (step 1, before any edit) | `Q:\git\sudoku` | `exit=0`; `pinned.json` with two positions | 540 s |
| `QT-G tech-fish,techniques,logical-solver,solver` | generator | `0 failed` | 10 min |
| `QT-P tech-fish` | player | `0 failed` | 5 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T04` | `Q:\git\sudoku` | `E0 EQUAL <corpus.count> keys` | 6 x 540 s |
| `BND T04 fish` | `Q:\git\sudoku` | `BOUNDARY EQUAL` | 540 s |
| `H520 T04` | generator | merge-check exit 0 | 26 x 540 s |
| `KGATE T04 N1` | `Q:\git\sudoku` | `PASS` | 540 s per block |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before `PIN-T04` and before the first `E0`, `BND`, `H520` or `PLAIN` command if the campaign manifest is not
  approved or the command's bound exceeds the remaining allowance (check-list 4.5).
- Stop if the pin script finds fewer than two qualifying positions or a non-classic model (report; never pick
  other positions).
- Stop and report if `E0`, `BND` or `H520` differs (never weaken the pruning to the point of passing by trial: report
  the first difference, with `WINDOW T04` when `E0` names a differing chunk), if `STATS` gives `FAIL` or
  `INCOMPLETE`, or if `EXTEND` would need slots that the manifest does not admit.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T04-B01 | No puzzle, rating, hint or Generation Steps line changes | `E0`, `H520`, both quick sets | `H/evidence/T04/e0.txt`, `h520/` |
| T04-B02 | The N1 target cells get faster by the frozen rule; by the owner's one-time exception Q-IG5-7 (b) (`806ef940`), N1 is accepted with sohei and mega16 Nightmare `PASS` and Killer Hell 2 recorded as `FAIL` | `STATS T04 N1`: `PASS` on sohei and mega16 Nightmare and the three controls, `FAIL` on Killer Hell 2 (exit 1, no extension), accepted under Q-IG5-7 (b) | `H/evidence/T04/stats.txt`; the exception paragraph of `H/evidence/T04/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T04-T01 | Findings, work, caps and checks of the fish finders are unchanged at every check ordinal and cap boundary | `BND T04 fish` | `H/evidence/T04/boundary.json` |
| T04-T02 | The new tests pin results and work on two real positions (at `HEAD` they are one board state, both `null`: named item N-7, accepted) | `QT-G tech-fish` | `H/evidence/T04/qt.txt` |
| T04-T03 | No allocation per call, cover order unchanged | code review of the diff | the diff in the report |
| T04-T04 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T04/runs.txt` |

## Checklist

The developer confirms every item in the final report:

- [ ] Every step done; nothing outside the scope changed (guard command output)
- [ ] Tests added and green; the full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report

The developer's reply: start and end times; files changed; gate results with numbers; each AC row with its
evidence; questions and rulings; deviations; named items for later.

## Execution log

Filled by the orchestrator, not by the developer.

| Field | Value |
|---|---|
| Start, end, duration | 2026-11-27 14:27 to 16:20 +07:00, 1 h 53 min (developer's own: 14:27 to 15:35 for the gates, report 16:06) |
| Waiting for rulings | 28 min (15:35 to 16:03: pack author's ruling and the owner's answer to Q-IG5-7) |
| Agent id, model | `050bc541-e69d-4c3d-a535-aa483e3f51e2`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 64 calls; 6,885,053 input, 33,933 output, 6,634,111 cache-read |
| AI credits | 163.00 |
| Questions and rulings | `QUESTION:` 1, `KGATE T04 N1` FAIL on killer/hell2 (wall 1.079 < 1.15): SA-Opus ruled N1 not mergeable under plan 4.3 and IG-S-Q20 and raised owner question Q-IG5-7; the owner answered "Q-ig5-7 b" (16:03): N1 merged as a one-time exception with the Killer Hell 2 target recorded as failed (plan Decisions, `37b6474c`). `QUESTION:` 2, the twice-pinned position: default accepted (named item N-7). `KGATE-N1-ext` not run |
| Fix rounds | 0 (the second turn only wrote `report.md`) |
| Gates re-run by the orchestrator | `VERIFY-T04-E0-T04-cmp` `E0 EQUAL 55 keys` (difference file SHA unchanged); `VERIFY-T04-H520-T04-merge` all 520 unchanged; `VERIFY-T04-KGATE-N1-stats` byte-identical to `stats.txt` (exit 1, FAIL killer/hell2); `VERIFY-G-T04` 8 shards 0 failed (2423, 59, 159, 108, 1767, 75, 151, 70), 507.6 s; `VERIFY-P-T04` 2986 passed, 112 s; FMT ok |
| Commit | the commit "improve-generating-v5 T04: N1 finned-fish pruning" |
| Issues and named items | N-6 (N1 merged by exception), N-7 (pinned positions are one board state). Allowance: KGATE-N1 2,286.4 s of 4,280; E0-T04 596.8 of 1,280; H520-T04 317.0 of 750 |
