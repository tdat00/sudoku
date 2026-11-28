# T05 report (Dev-Sonnet): N2, Law of Leftovers geometry plan

Entry commit: `94470fd2561975a23165cb990389110462765fbe` (production code unchanged at the later `e2f3cfb0`, which
only amended `tasks/improve-generating-v5/check-list.md`; `--reference=HEAD` of the kernel gate resolved to it).
Start 2026-11-27T16:19:34+07:00; end 2026-11-27T17:04:32+07:00 (includes the wait for the rulings).

## Files changed

- `core/js/engine/tech-subset.js`: `buildLeftoverPlan`, `leftoverPlans` (WeakMap), `leftoverPlanOf`,
  `scanLeftoversPlanned`; `findLeftovers` calls the planned scan; `findReferenceLeftovers` (copy of the body over
  `scanLeftovers`); `SG.leftoverPatterns = { find, findReference, LIMITS }`; comment paragraph.
- `core/tests/suites/tech-subset.test.js`: `describe('law of leftovers: the planned walk equals the reference (N2)')`
  with the 5 cases of the Tests table.
- `generator/design.md` §9.4: one bullet.
- `generator/tests/artifacts/improve-generating-v5/evidence/T05/`: the evidence below.

## Gates (commands in `runs.txt`)

| Gate | Result | Seconds |
|---|---|---|
| `QT-G tech-subset,techniques,logical-solver,solver` (final code, development check) | 606 passed, 0 failed | 16.3 |
| `QT-P tech-subset` (final code, development check) | 172 passed, 0 failed | 7.9 |
| `QUICK-G-T05` (8 shards) and `QUICK-P-T05` | 4817 and 2991 tests, 0 failed; run on the earlier helper layout, **superseded** (not final evidence; the orchestrator's `VERIFY-G-T05` and `VERIFY-P-T05` on the final code are, per the ruling) | 499.5, 111.4 |
| `E0-T05` e0-1 first attempt | setup failure, exit 1, nothing written (cause below) | 0.098 |
| `E0-T05` e0-1 to e0-6 | all exit 0, 55 requests, 0 errors | 125.321, 119.11, 139.32, 100.026, 54.172, 56.04 (594.087 with the failed line) |
| `E0-T05-cmp` | `E0 EQUAL 55 keys`, exit 0 (`e0.txt`, `difference-e0.json`) | file-only |
| `BND-T05` | `BOUNDARY EQUAL 39 cases` (`boundary.json`) | 4.158 |
| `H520-T05` | 26 ledgers exit 0 (312.22 s in all); merge-check exit 0: `all 520 puzzles unchanged` (`h520.txt`) | 312.22 |
| `KGATE-N2` plain-1 to plain-4 | exit 0 | 137.393, 198.127, 42.37, 86.114 (464.004) |
| `KGATE-N2-stats` | `PASS`: jigsaw9/nightmare target wall 1.586, cpu 1.433; jigsaw9/normal control wall 1.241, cpu 1.153; jigsaw9/expert control wall 2.106, cpu 1.694 (no extension needed; `KGATE-N2-ext` and `WINDOW-T05` not run) | file-only |
| `FMT` | `format ok: 292 files` | |
| `SCOPE` with the Allowlist | `scope ok: 48 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

Locked seconds used in this task: 0.098 + 593.989 + 4.158 + 312.22 + 464.004 = 1374.469 (the QUICK families are
unlocked: 499.5 and 111.4).

## The setup failure (ruling Q1)

The first `IG5-T05-e0-1` stopped at 0.098 s with `record failed: probe site not found: left.entry`: my first layout
put the body of `findLeftovers` behind a helper, and the frozen probe anchor
`function findLeftovers(model, state, ctx, opts) {` (`lib/probes.cjs:31`) then found no `ctx.check()` in its body. I
restored the declaration and its `ctx.check()` as the task writes them (the planned scan replaces only the
`scanLeftovers` line), checked the anchors on the text only (`left.spend,left.entry` apply), and re-ran e0-1 once, as
the ruling allows. The failed line stays in `runs.txt`.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` ok, `GUARD-HEAD` empty)
- [x] Tests added and green (5 cases); the full gate: the E0, BND, H520 and kernel gates pass; the quick sets pass
  (the orchestrator's `VERIFY-G-T05` and `VERIFY-P-T05` are the quick-set evidence on the final code)
- [x] Documents updated: the comment block and the `design.md` bullet (`design.md` has no Vietnamese twin; no guide
  change, as the task states)
- [x] File format checks pass (`FMT`; `NORM` run on the evidence files)
- [x] Evidence files written: `runs.txt`, `e0/`, `e0.txt`, `difference-e0.json`, `boundary.json`, `h520/`,
  `h520.txt`, `plain-1..4.jsonl`, `stats.txt`, `qs-g.txt`, `qs-p.txt`, `report.md`
- [x] Every AC row has its evidence (below)

## Acceptance criteria

| ID | Evidence |
|---|---|
| T05-B01 | `e0.txt`: `E0 EQUAL 55 keys`; `h520.txt`: all 520 puzzles unchanged; quick sets green |
| T05-B02 | `stats.txt`: `STATS T05 N2` `PASS` (nightmare target wall 1.586 and cpu 1.433, controls inside their bounds) |
| T05-T01 | `boundary.json`: `BOUNDARY EQUAL 39 cases`; the tests `planned and reference agree on every Jigsaw fixture` (14 fixtures: result, observer record and check count) and `the same at every work limit around the end` (limits 0, 1, W-1, W, W+1, with the `work` cap) |
| T05-T02 | Code: one entry per model in a WeakMap, replaced when the table of complete units differs (test `a changed complete-unit table gets its own plan`); plan arrays are plain arrays frozen with `Object.freeze`; the table copy is a private `Uint8Array.from` copy never returned; test `a Finding never shares plan data`; test `out of scope costs nothing` |
| T05-T03 | `runs.txt`: every locked command is a listed argv of the approved manifest; one setup failure re-run once under the ruling |

## Questions and rulings

1. Re-run of the setup-failed `IG5-T05-e0-1`: ruled (a), re-run once, new rule in check-list 4.4.
2. Quick-set evidence predating the final code: ruled (a); reported above as superseded; no amendment.
Named item accepted by the ruling: the duplicated option and observer code in `findReferenceLeftovers`.

## Deviations

None from the task text. The one layout error described above was mine and is fixed.

## Named items for later

None new (the duplicate in `findReferenceLeftovers` is accepted as designed).

## Honest gaps

- `qs-g.txt` and `qs-p.txt` are from the earlier layout; the final-code quick-set evidence is the orchestrator's
  verification.
- The performance verdict is the harness's `PASS`; this task does not re-derive the statistic.
