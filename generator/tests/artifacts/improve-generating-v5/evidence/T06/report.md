# T06 report (Dev-Sonnet): N6a, geometry identity and sign-model derivation

Entry commit: `19fda9c6e5357eefd68f120a0e7f6a0def1a52d0`. Start 2026-11-27T17:19:31+07:00; end
2026-11-27T17:47:47+07:00. No question was needed.

## Files changed

- `core/js/engine/model.js`: `geometryTokens` (WeakMap); `create` assigns the frozen model to `model`, registers
  `Object.freeze({})` for it and returns it (same keys, order and values); `geometryOf`; `withInequalities`;
  both exported after the existing members.
- `core/tests/suites/model.test.js`: `describe('model: geometry identity and sign derivation (N6)', ...)`, the 6
  cases of the Tests table.
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`: the step 6 paragraph at the end of "Adding a variant" / "Thêm một
  biến thể".
- `generator/tests/artifacts/improve-generating-v5/evidence/T06/`: the evidence below.

## Gates (commands in `runs.txt`; every locked command is a listed argv of the approved manifest)

| Gate | Result | Seconds |
|---|---|---|
| `QT-G model,constraints,solver,logical-solver,techniques,help` (development check, `qt.txt`) | 562 passed, 0 failed | 14.6 |
| `QT-P model,help` (development check, `qt.txt`) | 83 passed, 0 failed | 6.5 |
| `QUICK-G-T06` (8 shards, `qs-g.txt`) | 2434 + 59 + 159 + 108 + 1767 + 75 + 151 + 70 = 4823 tests, 0 failed | 499 (99.2, 36.7, 36, 27.2, 205.8, 2.3, 41.5, 50.3) |
| `QUICK-P-T06` (`qs-p.txt`) | 2997 tests, 0 failed | 110.8 |
| `E0-T06` e0-1 to e0-6 | all exit 0; 9, 9, 9, 9, 9, 10 requests (55), 0 errors | 125.802, 119.853, 138.922, 100.41, 54.427, 56.196 (595.61) |
| `E0-T06-cmp` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`, `difference-e0.json`: `eligible: false`, `reason: equal`) | 0.59, file-only |
| `WINDOW-T06` | not run (no difference) | |
| `H520-T06` | 26 ledgers exit 0 | 312.673 |
| `H520-T06-merge` | exit 0: `all 520 puzzles unchanged` (`h520.txt`) | 0.6, file-only |
| `FMT` | `format ok: 340 files` | |
| `SCOPE` with the Allowlist | `scope ok: 43 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

Locked seconds used: 595.61 + 312.673 = 908.283 (E0-T06 admitted 1280, H520-T06 admitted 750). The quick runs are
unlocked: 499 and 110.8 s. No setup failure, no 540 s kill, no re-run. The quick runs were made on the final code
(nothing in `core/`, the guides or the tests changed afterwards; only evidence files were normalized), so none is
superseded.

`lib/probes.cjs` anchors only the tech-fish, tech-subset, tech-als and tech-chain files; `applyProbes` on the new
`model.js` text returns it unchanged (checked before the first locked run). No harness source was touched.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty)
- [x] Tests added and green (6 cases); the full gate green (E0, H520, quick sets)
- [x] Documents updated (each language)
- [x] File format checks pass (`FMT`; `NORM` run on the captured evidence files)
- [x] Evidence files written: `runs.txt`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `e0/`, `e0.txt`, `difference-e0.json`,
  `h520/`, `h520.txt`, `report.md`
- [x] Every AC row has its evidence (below)

## Acceptance criteria

| ID | Evidence |
|---|---|
| T06-B01 | `e0.txt`: `E0 EQUAL 55 keys`; `h520.txt`: all 520 puzzles unchanged; `qs-g.txt` and `qs-p.txt` 0 failed. No caller uses the new API |
| T06-T01 | `qt.txt` (model suite green): `withInequalities equals create with the same signs` and `with no signs` compare `Object.keys` and `toEqual` against `createLike`; `shares the geometry arrays` checks the 8 shared members with `toBe` |
| T06-T02 | test `one token per created model`: base, `d` and the derivation of `d` give one frozen token; `createLike(base, [])` another; code: only `create` calls `geometryTokens.set` with a new token, `withInequalities` copies the base's; test `refuses a model it did not make` (`model.invalidSpec`) |
| T06-T03 | `QT-G help`, `QT-P help` in `qt.txt`; the guide diff (5 lines in each guide) |

## Questions and rulings

None.

## Deviations

None.

## Named items for later

None.

## Honest gaps

- `qt.txt` shows counts only (the runner prints one line per suite); the six case names are in the test file.
- The six E0 lock lines of `runs.txt` were transcribed by hand from the console output (the 26 H520 lines were
  extracted from the captured output); values are those printed by the helper.
