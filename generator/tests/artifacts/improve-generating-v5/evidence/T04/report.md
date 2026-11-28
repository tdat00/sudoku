# T04: N1: finned-fish pruning, final report

Developer: Dev-Sonnet. Entry commit `938995349d131691dc148e4be31a74c4b9b354da`. Start 2026-11-27 14:27, end 2026-11-27 15:35
(report completed 16:06 after the rulings).

## Files changed

- `core/js/engine/tech-fish.js`: helper `finBoxFits`; `finnedOf` returns null when `pool <= size` or no box can hold
  every fin; the comment above `finnedOf` is rewritten.
- `core/tests/suites/tech-fish.test.js`: `describe('finned fish: pruning keeps every result (N1)')`, 5 cases.
- `generator/tests/artifacts/improve-generating-v5/evidence/T04/`: `pin.cjs`, `pinned.json`, `runs.txt` (60 lock
  lines), `qt.txt`, `qt-p.txt`, `qs-g.txt`, `qs-p.txt`, `e0/`, `e0.txt`, `difference-e0.json`, `boundary.json`,
  `h520/`, `h520.txt`, `plain-1` to `plain-26.jsonl`, `stats.txt`, this report.

## Gates

| Gate | Result |
|---|---|
| `PIN-T04` | exit 0, 2 positions, 3.7 s |
| `QT-G tech-fish,techniques,logical-solver,solver` | 922 passed, 0 failed, 28 s (tech-fish 488) |
| `QT-P tech-fish` | 488 passed, 0 failed, 19 s |
| `QS-G` (8 manifest shards) | every shard exit 0, 0 failed; largest 205 s |
| `QS-P` | 2986 passed, 0 failed, 112 s |
| `E0 T04` | `E0 EQUAL 55 keys` (six shards, 56 to 136 s each) |
| `BND T04 fish` | `BOUNDARY EQUAL 72 cases`, 5.35 s |
| `H520 T04` | 26 runs exit 0; merge-check exit 0, all 520 unchanged |
| `KGATE-N1` | 26 runs exit 0 (14 to 201 s each) |
| `STATS T04 N1` | exit 1, `FAIL killer/hell2` (see below); `KGATE-N1-ext` not run |
| `FMT`, `SCOPE`, `GUARD-HEAD` | ok, `scope ok`, empty |

Kernel gate (T04-B02): `STATS T04 N1` (`stats.txt`, exit 1): sohei/nightmare wall 1.801, CPU 1.689 PASS; killer/hell2 wall 1.079, CPU 1.071 FAIL (below 1.15 and outside the extension band 1.10 to 1.20, so `KGATE-N1-ext` was not run); mega16/nightmare 1.266, 1.249 PASS; controls classic9/nightmare 1.017, 1.014; jigsaw9/nightmare 1.031, 1.031; greaterThan/hard 1.005, 1.084, all PASS. Plan 4.3 does not merge a kernel that fails; the owner's one-time exception Q-IG5-7 (b) (`clarifications.md` at `806ef940`) merges N1 with its Killer Hell 2 target recorded as failed. No target, threshold, seed or cohort was changed.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE`, `GUARD-HEAD`)
- [x] Tests added and green (the kernel gate is covered by the owner's exception above)
- [x] Documents: no guide change; the comment above `finnedOf` rewritten
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T04-B01 | `e0.txt` (`E0 EQUAL 55 keys`), `h520.txt` (all 520 unchanged), `qs-g.txt`, `qs-p.txt` |
| T04-B02 | `stats.txt` and the kernel gate paragraph above (owner exception Q-IG5-7 (b)) |
| T04-T01 | `boundary.json` (`BOUNDARY EQUAL 72 cases`) |
| T04-T02 | `qt.txt`, `qt-p.txt`: the 5 new cases pass |
| T04-T03 | the diff: no allocation per call, sort and `extendCovers` unchanged |
| T04-T04 | `runs.txt`: 1 PIN, 6 E0, 1 BND, 26 H520, 26 KGATE lines, all inside the manifest |

## Questions and rulings

1. `FAIL killer/hell2`: the owner ruled Q-IG5-7 (b) (2026-11-27 16:03): N1 merged as a one-time exception, no
   `KGATE-N1-ext`, code not restored.
2. The two pinned positions are identical (both Findings null; work 184 and 240): kept as is (named item N-7).

## Deviations

- `finBoxFits` is a helper function, not inline code.
- `pool <= size` merges the existing `pool < size` check with the `pool === size` check.

## Named items for later

- N-7: the two pinned positions are the same state; the pinned Findings are null.

## Honest gaps

- The new tests pin work and caps but no non-null Finding text; BND and E0 cover non-null Findings.
- Killer Hell 2 reached 1.079 wall, below the 1.15 target.
