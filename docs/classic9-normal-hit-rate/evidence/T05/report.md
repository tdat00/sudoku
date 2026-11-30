# T05 report: Closure of S-AV14

- **Entry commit** (`entry.txt`): `490d00cb232053e43c1716576e04eb5143bb0260` (the T04 commit).
- **Time:** start 2026-11-29T23:31:11+07:00, end 2026-11-29T23:33+07:00.
- **Task commits** (`commits.txt`): T01 `b3bba47c`, T02a `3b2390f4`, T02b `28b4b8dd`, T03 `33dd934b`, T04 `490d00cb`
  (one each, in this order).
- **Precondition** (`precondition.txt`): `S-AV14 assertion passed` (`T03/gd/GD-normal.json`: complete, sourceStable,
  the assertion `hits the requested level in at least 90 % of the puzzles` status pass).
- **Derived** (`derived.txt`): `generator quick tests: 4953`, `player quick tests: 3014`, `GD rows: 22`, then the three
  unique lines.

## Checks

| Check | Result |
|---|---|
| `node .github/scripts/generator-quick.selftest.js` (`selftest.txt`) | `67 checks, 0 failed`, exit 0 |
| `QT-G ui-contract` (`qs-ui.txt`) | `Tests:  68 total, 68 passed, 0 failed, 0 skipped`, exit 0 |
| `QT-P ui-contract` (`qs-ui.txt`) | `Tests:  63 total, 63 passed, 0 failed, 0 skipped`, exit 0 |
| `NORM` of the five evidence files and `entry.txt` | `normalized 6 files` |
| `FMT` | `format ok: 10 files` |
| `SCOPE` with the Allowlist | `scope ok: 10 paths` |
| `GUARD-HEAD` of Frozen | both outputs empty |
| `Select-String -Path .github\workflows\*.yml -Pattern 'one assertion fails'` | no match |
| `git --no-pager diff HEAD -- .github/workflows` | only the comment lines of edits P1 and P2 (each file: 2 lines added, 1 removed) |

## git --no-pager diff --stat HEAD

```text
 .github/workflows/pages.yml        | 3 ++-
 .github/workflows/pull-request.yml | 3 ++-
 2 files changed, 4 insertions(+), 2 deletions(-)
```

New, untracked: `docs/classic9-normal-hit-rate/closure.md` and `docs/classic9-normal-hit-rate/evidence/T05/`.
