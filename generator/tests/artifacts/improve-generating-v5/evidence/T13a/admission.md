# T13a: N4 admission (request for the pack author's ruling)

| Item | Value |
|---|---|
| Entry commit (both arms' reference; `entry.txt`) | `6d039e5a9c3361bde070056f380108d4f198db66` (T12) |
| Candidate | `generator/tests/artifacts/improve-generating-v5/candidates/n4-journal.cjs` |
| Candidate SHA-256 (`candidate.sha256`) | `76d38c1e4f4b361360a739a8ff0b005891bb99519b7ab171b5a569342320a4cb` |
| Candidate `patchSha` (B lines) | `f8a460031513230e41f08584c69267408fddfc888413d9092f15240257c1e4ce` |
| Cell, seeds | `killer/hell2`, the five `pilot:killer/hell2` slots of `diagnostic-seeds.json` |
| Rule | geometric mean of the five ABBA slot ratios: wall at least 1.15 and CPU at least 1.0 |

## Slots

`readyMs` and `cpuMs` of the four executions in the order A, B, B, A (positions 1 to 4); the ratio is
`sqrt((A1 * A2) / (B1 * B2))`. Every execution has `outcome: ok`; the four `puzzleSha` of each slot are equal.

| Slot | Seed | readyMs A1 / B1 / B2 / A2 | cpuMs A1 / B1 / B2 / A2 | wall | cpu |
|---|---|---|---|---|---|
| 1 | 4222188518 | 2844.0 / 2804.7 / 2789.6 / 2846.8 | 3828 / 3813 / 3735 / 3828 | 1.017 | 1.014 |
| 2 | 1408756028 | 8399.2 / 8000.5 / 8002.2 / 8489.2 | 9298 / 9312 / 9327 / 9625 | 1.055 | 1.015 |
| 3 | 2004373985 | 2942.2 / 2825.6 / 2853.1 / 2909.3 | 3922 / 3922 / 4000 / 3797 | 1.030 | 0.974 |
| 4 | 1576126661 | 4894.9 / 4435.5 / 4458.1 / 4929.6 | 5750 / 5610 / 5625 / 5922 | 1.105 | 1.039 |
| 5 | 2820028403 | 7036.8 / 6742.8 / 6756.9 / 7002.4 | 8172 / 8422 / 8093 / 8219 | 1.040 | 0.993 |

## Verdict

```
NOT BUILT wall=1.049 cpu=1.007
```

(`admission.txt`.) The wall statistic is 1.049, below the 1.15 of the admission rule (and below the 1.079 that N1
reached on this cell); the CPU statistic 1.007 would pass its 1.0 minimum.

## Request

The pack author is asked to rule: **admitted** (T13b starts) or **not built** (the orchestrator records it in the
check-list section 6 and T13b is skipped). The measurement says "not built". T13a stops here; nothing of N4 is
implemented and T13b is not started.
