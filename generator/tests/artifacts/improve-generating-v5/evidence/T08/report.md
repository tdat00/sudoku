# T08 report (Dev-Sonnet): N3, ALS-XZ pair phase

Entry commit: `d81f6588ba0d3c47f0f07b294c9c91e5e9707ce1`. Start 2026-11-27T18:57:25+07:00; end
2026-11-27T20:28:05+07:00. **Stopped at the kernel gate: `STATS` is `FAIL` (mega16/nightmare); one `QUESTION:` is
open (below).** Everything else of the task is done and green.

## Files changed

- `core/js/engine/model.js`: `peerMatrices` (WeakMap) and `peerMatrix(model)`, key `geometryOf(model) || model`,
  exported as `SG.model.peerMatrix` after `withInequalities`.
- `core/js/engine/tech-als.js`: `commonDigits` and `sees` deleted; `restrictedCommon(at, n, a, b, x)`,
  `xzTargets(at, n, model, state, ctx, work, a, b, z)` read `at[p * n + q] === 1`; `xzOfPair(..., m, at, n)` walks the
  set bits of `m` (lowest first, digit = bit index + 1), no array per pair; `xzSearch` fills a private
  `Int32Array` of digit masks, takes `SG.model.peerMatrix(model)` and passes `masks[i] & masks[j]`; the header
  sentence of step 6 (rewrapped to 110 columns). `findXz`, `spend`, `enumerate` and every other probed
  declaration are untouched.
- `core/tests/suites/tech-als.test.js`: `describe('als-xz: the mask pair phase keeps every result (N3)')`, 4 cases,
  plain data of `pinned.json` (`N3_PINS`).
- `core/tests/suites/model.test.js`: `describe('model: peer matrix (N3)')`, 2 cases.
- `generator/design.md` §9.4: the one bullet of step 8.
- `generator/tests/artifacts/improve-generating-v5/evidence/T08/`: `pin.cjs`, `pinned.json` and the evidence below.

## Gates (every locked command is a listed argv of `campaign.json`, in the manifest's order; lock lines in `runs.txt`)

| Gate | Result | Seconds |
|---|---|---|
| `PIN-T08` (before any edit) | `pinned 2 positions`, exit 0; W 14,704 (position `classic9.nightmare.1.als.1`, Finding) and 1,052 (`als.sdc-base`, Finding); cut at W - 1 gives no Finding and `capHit: 'work'` | 3.79 |
| `QT-G tech-als,model,techniques,logical-solver,solver` (development check, `qt.txt`) | 674 passed, 0 failed | 23.9 |
| `QT-P tech-als,model` (development check, `qt-p.txt`) | 235 passed, 0 failed | 16.0 |
| `QUICK-G-T08` (8 shards, `qs-g.txt`) | 2445 + 59 + 159 + 108 + 1767 + 75 + 151 + 70 = 4834 tests, 0 failed | 455.4 (97.7, 33.1, 31.2, 23.4, 185.8, 2.2, 38.0, 44.0) |
| `QUICK-P-T08` (`qs-p.txt`) | 3008 tests, 0 failed | 109.3 |
| `E0-T08` e0-1 to e0-6 | all exit 0; 9, 9, 9, 9, 9, 10 requests (55), 0 errors | 530.671 (114.795, 103.226, 119.212, 91.047, 51.225, 51.166) |
| `E0-T08-cmp` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`, `difference-e0.json`) | file-only |
| `WINDOW-T08` | not run (no difference) | |
| `BND-T08` (`boundary.json`) | `BOUNDARY EQUAL 1072 cases`, exit 0 | 6.737 |
| `H520-T08` | 26 ledgers exit 0 | 265.976 |
| `H520-T08-merge` (`h520.txt`) | exit 0: `all 520 puzzles unchanged` | file-only |
| `KGATE-N3` initial blocks `plain-1..20.jsonl` | all exit 0 | 1925.903 |
| `KGATE-N3-stats` first (`stats.txt`) | `EXTEND mega16/nightmare`, exit 2 | file-only |
| `KGATE-N3-ext` mega16/nightmare slots 11 to 20 (`plain-26..35.jsonl`; the greaterThan blocks `plain-21..25` not run: that cell passed) | all exit 0 | 735.688 |
| `KGATE-N3-stats` second (`stats-ext.txt`) | **`FAIL mega16/nightmare`**, exit 1 | file-only |
| `FMT`, `SCOPE`, `GUARD-HEAD` | `format ok: 483 files`; `scope ok: 81 paths`; both guard outputs empty | |

`STATS` (`stats-ext.txt`; targets need wall at least 1.10, `manifests/kernels.json`):

| Cell | Slots | Wall | CPU | Verdict |
|---|---|---|---|---|
| greaterThan/nightmare (target) | 10 | 1.174 | 1.152 | PASS |
| mega16/nightmare (target) | 20 | 1.084 | 1.075 | **FAIL** (at 10 slots: 1.066, 1.058, EXTEND) |
| classic9/nightmare (control) | 5 | 1.218 | 1.092 | PASS |
| jigsaw9/nightmare (control) | 5 | 1.119 | 1.043 | PASS |
| killer/hell2 (control) | 5 | 1.024 | 1.017 | PASS |
| diagonalX/expert (control) | 5 | 1.075 | 1.056 | PASS |

Arm A cold-wall 1556.348 s, cpu 1295.550 s; arm B cold-wall 1091.081 s, cpu 1179.340 s (reported, not judged).

Locked seconds used: PIN 3.79, E0 530.671, BND 6.737, H520 265.976, KGATE-N3 1925.903, KGATE-N3-ext 735.688. The
unlocked quick runs: 455.4 and 109.3 s. No setup failure, no 540 s kill, no re-run, no retry. The allowance file was
read before the first locked run and again before E0 and before the extension (all T08 families at 0 used) and not
edited. The quick runs were made on the final code (afterwards only evidence files were written), so none is
superseded.

`lib/probes.cjs` anchors `function spend(work, ctx) {`, `function enumerate(...) {`, `function findXz(...) {` (with
`found = xzSearch(`), `function checkpoint(ctx, work) {` and `function findSueDeCoq`; all are literal and
unchanged: `applyProbes` on the new `tech-als.js` text applies (checked, a development check, before the first
locked run after the edit) and returns `model.js` unchanged.

## Ruling and outcome

The pack author (SA-Opus) ruled that under plan 4.3 N3 is not merged unless the owner decides otherwise, and raised
owner question Q-IG5-8; the owner answered "Q-IG5-8 a" (2026-11-27 21:03 +07:00, recorded at commit `fab92987`):
keep the rule, N3 is NOT merged. The five files (`core/js/engine/model.js`, `core/js/engine/tech-als.js`,
`core/tests/suites/tech-als.test.js`, `core/tests/suites/model.test.js`, `generator/design.md`) are restored to
`HEAD`; the whole change is kept in `candidate.patch` (13,357 bytes, `git diff` of those five files). The
"Ownership." wording change is not applied (moot). Only `H/evidence/T08/` remains changed.

## Questions and rulings

QUESTION 1 (open): see the final reply. `STATS` is `FAIL` on mega16/nightmare (wall 1.084 at 20 slots against the
target 1.10). No other statistic fails and the result is equal everywhere (E0, BND, H520, quick sets).

## Checklist

- [x] Every step done (steps 1 to 9 up to the failed kernel gate); nothing outside the scope changed (`SCOPE`,
  `GUARD-HEAD`)
- [ ] Tests added and green (6 cases); the full gate green: **not green, `KGATE N3` is `FAIL`**
- [x] Documents updated (`generator/design.md` §9.4; no guide change, as the task states)
- [x] File format checks pass (`FMT`; `NORM` run on the captured evidence files)
- [x] Evidence files written
- [ ] Every AC row has its evidence: T08-B02 has its evidence (`stats.txt`, `stats-ext.txt`) and it is `FAIL`

## Acceptance criteria

| ID | Evidence |
|---|---|
| T08-B01 | `e0.txt`: `E0 EQUAL 55 keys`; `h520.txt`: all 520 puzzles unchanged; `qs-g.txt` 4834 tests and `qs-p.txt` 3008 tests, 0 failed |
| T08-B02 | **not met**: `stats-ext.txt` `FAIL mega16/nightmare` (wall 1.084, target 1.10); greaterThan/nightmare wall 1.174 PASS; controls 1.218, 1.119, 1.024, 1.075 |
| T08-T01 | `boundary.json`: `BOUNDARY EQUAL 1072 cases` (family `als`, reference `372112c8`); the four pinned cases of `tech-als.test.js` (Finding, observer record, cut at W - 1 with `capHit`) pass |
| T08-T02 | `qt.txt`: the existing assertion at `tech-als.test.js:429` (record shape, no new enumerable field) and the whole `tech-als` suite (178) green; `enumerate` and its records are untouched |
| T08-T03 | `qt.txt`: `peerMatrix marks exactly the peers` and `peerMatrix is one per geometry`; the diff: `xzSearch` takes `peerMatrix` once and neither it nor `xzOfPair`, `restrictedCommon` or `xzTargets` ever writes to it |
| T08-T04 | `runs.txt`: 64 lock lines (1 pin, 6 E0, 1 BND, 26 H520, 20 initial blocks, 10 extension blocks), all argv of the approved manifest, in its order; the extension only for the cell `STATS` named |

## Deviations

- The header paragraph "Ownership." still opens with "nothing is shared between calls or kept after one"; step 6
  replaces only the sentence it names, and the peer matrix is the one shared table, which the new sentence states.
  Left as the task says.
- Evidence capture used PowerShell redirection (`*>`) as 4.8 allows; one scratch file `runs.txt` was first created
  with `Set-Content` (one line) and then replaced with the `edit` tool.

## Named items

- N3 kernel gate: mega16/nightmare `FAIL` (wall 1.084 at 20 slots; 1.066 at 10); greaterThan/nightmare 1.174. See the
  question.

## Honest gaps

- The mega16 target is missed although the code is as the task prescribes; no further optimisation was tried
  because the task fixes the design and the gate rule forbids tuning against the cohort.
- The `VERIFY-*` families and the orchestrator's re-runs are not mine.

## Pack author's statement (added by the orchestrator, verbatim)

Kernel gate (T08-B02): `STATS T08 N3` (`stats.txt`, exit 1): Greater-Than Nightmare wall 1.174, CPU 1.152 PASS; mega16 Nightmare 1.066 after 10 slots (EXTEND), then wall 1.084, CPU 1.075 on its full 20-slot cohort, FAIL against 1.10; controls classic9 Nightmare 1.218, jigsaw9 Nightmare 1.119, Killer Hell 2 1.024, diagonalX Expert 1.075 PASS. Under plan 4.3 the owner kept the rule (Q-IG5-8 (a), `clarifications.md` at `fab92987`): N3 is not merged; the orchestrator keeps its code as `candidate.patch` and commits this evidence only. No target, threshold, seed or cohort was changed.
