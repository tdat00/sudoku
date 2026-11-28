# T09a: `generatorVersion` and result wire v2: final report

Developer: Dev-Sonnet. Base `a5f41b98` (T09a step 7 amended by the pack author's ruling; production code of
`ba1aeed5`). Working tree not staged or committed.

## Times

Start 2026-11-27 21:08 (first read), end 2026-11-27 21:49 (H520 merge check; the report written after).
One stop for a `QUESTION:` at 21:13 (two configuration assertions), ruling received 21:18.

## Files changed

- `generator/js/engine/pipeline.js`: steps 1 to 6 (constants, `isGeneratorVersion`, `normalizeConfig`,
  result fields, `toWire` legacy/v2, `fromWire` strict v2 and legacy v1, exports).
- `generator/tests/suites/pipeline.test.js`: new `describe('pipeline: generator version and wire v2 (T09a)')`
  (9 cases); updated: the field list (`has exactly the fields of the contract`), `wire.v` 1 to 2 in the
  `exact flag` helper, and the two `pipeline: configuration` assertions of the ruling.
- `generator/tests/suites/cache.test.js`: the four lines at `:702-705`, as step 7 says.
- `generator/tests/suites/worker.test.js`: three `wire.v`/legacy-wire edits of `MS05a-T01` and `MS06c1-T01`.
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md`: step 8.
- `generator/tests/artifacts/improve-generating-v5/evidence/T09a/` (created).

## Gates

| Gate | Result |
|---|---|
| `QT-G pipeline,cache,worker,replay,steps,player,history,export,help,ui-contract` | 918 passed, 0 failed, exit 0, 251.5 s (`qt.txt`) |
| `QUICK-G-T09a` (8 shards, final code) | 2439 + 59 + 159 + 108 + 1767 + 75 + 160 + 70 = 4837 passed, 0 failed; 99.1, 36.7, 35.4, 26.9, 188.1, 2.2, 39.6, 50.1 s = 478.1 s (`qs-g.txt`) |
| `QUICK-P-T09a` | 3002 passed, 0 failed, exit 0, 110.9 s (`qs-p.txt`) |
| `E0 T09a` (6 locked slots) | 120.973, 108.914, 128.459, 96.904, 53.803, 54.31 = 563.363 s, all exit 0 |
| `E0-T09a-cmp` | `E0 EQUAL 55 keys`, exit 0, 0.6 s (`e0.txt`, `difference-e0.json`); `WINDOW-T09a` not run (no difference) |
| `H520 T09a` (26 locked slots) | all exit 0, 274.271 s in sum (`runs.txt`) |
| `H520-T09a-merge` | exit 0, `regression hashes: all 520 puzzles unchanged`, 0.61 s (`h520.txt`) |
| `FMT` | `format ok` (see below for the final count) |
| `SCOPE` with the Allowlist | `scope ok: 7 paths` before the evidence files were added; re-run at the end |
| `GUARD-HEAD` of Frozen | both outputs empty |

The quick sets ran on the final code (no code change after them), so none is superseded. Locked seconds used:
E0 563.363, H520 274.271, total 837.634 s; no 540 s kill, no setup failure, no retry. Allowance used per family
as in `runs.txt`; the orchestrator updates `allowance.json`.

## Checklist

- [x] Every step done; nothing outside the scope changed (guard output empty)
- [x] Tests added and green; the full gate green
- [x] Documents updated (each language)
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T09a-B01 | `E0 EQUAL 55 keys` (`e0.txt`); all 520 hashes unchanged (`h520.txt`); `steps` 59, `player` 70, `replay` 159 and the whole quick sets green (`qs-g.txt`, `qs-p.txt`), which read the v1 fixtures |
| T09a-T01 | the new cases `wire v2 carries the provenance and reads it back`, `wire v2 refuses a missing or mistyped field` (8 mutations), `a version-1 wire is read by the legacy branch`, `a legacy result is written back as its version-1 wire`, `another wire version is refused` (`qt.txt`) |
| T09a-T02 | `the configuration carries the current generator version by default`, `tests may ask for version 2`, `an unsupported version is refused` (0, 3, '1', 1.5, null), `a result carries its generator version and is not timed` (`qt.txt`) |
| T09a-T03 | the diff of both developer guides and `design.md`; `help` green (`qt.txt`, 30 tests) |
| T09a-T04 | `runs.txt`: only the 6 E0 and 26 H520 lock lines of the approved manifest, in its order |

## Questions and rulings

1. QUESTION: two `pipeline: configuration` assertions pin the keys of a normalized configuration. Ruling
   (SA-Opus): option (a), with `P.GENERATOR_VERSION` instead of a literal 1; done as ruled (`:786-791` literal gains
   `generatorVersion: P.GENERATOR_VERSION`; `:803` `toEqual(Object.assign({}, before, { generatorVersion:
   P.GENERATOR_VERSION }))`; `:807` unchanged).
2. Deviation accepted: the new tests' classic4 inputs use `difficulty: 'veryEasy'`.

## Deviations

- `generator/design.md` and `DEVELOPERGUIDE.md` / `.vn.md`: besides the edits of step 8, I removed or rewrote four
  statements that the change made false and that step 8 does not list: in `design.md` §13.9 the sentences "the wire
  version stays 1" (after the `exact`, the `work` and the `target` paragraphs; the first now describes v1/v2), in the
  §6 paragraph on the target (`the wire version stays 1`), and in the `sg.cache.v1` row of the storage table "(that
  function still reads an absent flag as false for the worker wire, version 1)". The row of the decisions table
  "Rating and cache version 3 (MS17b)" that says the worker wire is `v: 1` is a historical record of that task and
  was left as it is.
- The new test file regions use a small `base(extra)` helper for the classic4 configuration (no change of outcome).

## Named items

- `design.md` decisions table (MS17b row) still says "the worker wire (`v: 1`)" as history; the pack author may
  want a note there in T09b or T18a.
- The default-version test (`toBe(1)`) and `P.GENERATOR_VERSION` literal 1 in my new `describe` are the cases T18a
  step 5 updates.

## Honest gaps

- The final `FMT` is `format ok: 529 files` and the final `SCOPE` is `scope ok` with the evidence folder included
  (both run after `NORM` of the seven captured evidence files).
- `allowance.json` is not edited by me (orchestrator-kept).
