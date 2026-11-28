# T15 final report (Dev-Sonnet)

Start 2026-11-28 09:34:55, end 2026-11-28 10:02 (about 27 min). `HEAD` at entry: `1d7d60b91985eb53143636d26c615a789a9dc5fe`.

## Files changed

- `core/js/engine/logical-solver.js`: `ABORTED = 3`, `STATUS_NAMES` gains `'aborted'`; `normalizeOptions` validates
  `onStep` and `stopBefore` (null or function; else `solver.invalidOption` with `reason: 'not a function'`); `iterate`
  reads both hooks once, calls `stopBefore(tech.id)` before each `find` (true returns `ABORTED`) and `onStep(tech.id)`
  after each applied and recorded step; comments of SolveOptions, SolveReport and `iterate`. `solve` is unchanged
  (`solved` only for `SOLVED`; DFS only for `STUCK`).
- `core/tests/suites/logical-solver.test.js`: `describe('logical solver: the step hooks (T15)')`, 5 cases of the
  Tests table (stub singles on `classic-easy`).
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`: the step 7 paragraph at the end of "Adding a technique" / "Thêm một kỹ thuật".
- `generator/design.md` §13.6: options gain `onStep?`, `stopBefore?`; status list gains `'aborted'`.
- `generator/tests/artifacts/improve-generating-v5/evidence/T15/` (created).

Re-wrapped long lines (4.2): none (no existing line over 110 characters in a changed file).

## Gates

| Gate | Result |
|---|---|
| QT-G `logical-solver,techniques,solver,digger,difficulty-floor,help` | 586 passed, 0 failed, 32.5 s (`qt-g.txt`) |
| QT-P `logical-solver,help` | 133 passed, 0 failed, 6.6 s (`qt-p.txt`) |
| QUICK-G-T15 (8 shards, manifest argv, final code; sha of `generator-quick.json` matches) | 2444+59+159+108+1808+75+160+70 = 4,883 passed, 0 failed; 98.0+37.3+35.2+27.0+188.8+2.2+39.1+49.8 = 477.4 s (`qs-g.txt`) |
| QUICK-P-T15 | 3,014 passed (32 suites), 0 failed, 109.8 s (`qs-p.txt`) |
| E0-T15 (6 locked shards) | exit 0 each; 119.691 + 108.875 + 126.469 + 94.435 + 53.061 + 52.726 = 555.257 s |
| E0-T15-cmp | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`) |
| WINDOW-T15 | not run (E0 equal; family conditional) |
| H520-T15 (26 locked ledgers) | all `exit=0`; 272.32 s in sum (killer/hard 111.5 s the longest) |
| H520-T15-merge | exit 0, `regression hashes: all 520 puzzles unchanged` (`h520.txt`) |
| FMT, SCOPE, GUARD-HEAD | `format ok: 945 files`; `scope ok: 46 paths`; GUARD-HEAD of Frozen: both outputs empty |

Locked lines: `runs.txt` (32 lines, no setup failure, no retry, no run outside the manifest).
Lock seconds used: E0 555.257 (admitted 1,280), H520 272.32 (admitted 750). Both quick families by their own timings
(477.4 s of 910; 109.8 s of 190). `allowance.json` was only read.

## Checklist

- [x] Every step done; nothing outside the scope changed (SCOPE, GUARD-HEAD below)
- [x] Tests added and green; the full gate green
- [x] Documents updated (each language)
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T15-B01 | `e0.txt` (`E0 EQUAL 55 keys`), `h520.txt` (520 unchanged), `qs-g.txt`, `qs-p.txt` all 0 failed |
| T15-T01 | `qt-g.txt`: the 5 new cases pass in `logical-solver` (105 passed); an aborted solve has `status: 'aborted'`, `solved` false, `solution` null, no steps, also with `stopOnStuck: false` |
| T15-T02 | both guides and `design.md` §13.6 carry the text; `help` green in `qt-g.txt` and `qt-p.txt` |
| T15-T03 | `runs.txt`: only the 6 `IG5-T15-e0-*` and 26 `IG5-T15-h520-*` lines, all manifest labels |

## Questions, deviations, named items, gaps

- Questions: none. Deviations: none. The task header names base `372112c8`; the real `HEAD` is `1d7d60b9` (later
  commits of the pack); no conflict with the code lines the task cites.
- `logical-solver.js` is not in the probe table of `lib/probes.cjs`, so `applyProbes` is not affected.
- Named items: none. Honest gaps: the hooks are exercised only through the stub singles on `classic-easy`; a
  throwing hook is not caught (it propagates), which the task does not specify.
