# T09b final report (Dev-Sonnet)

Entry commit (`git rev-parse HEAD`): `8080616f` (the pack amendments over the base `d8202ca9`; no production code
differs between the two). Start 2026-11-27 22:02:39 +07:00, first stop (QUESTIONs) 22:07:35, resumed 22:12:47,
end 22:40:15.

## Files changed

- `generator/js/ui/cache.js`: steps 1 to 4 (`SCHEMA_VERSION` 4 and its comment, header text, `buildKey` with
  `'g' + generatorVersion` and `'r' + RATING_VERSION`, `classificationProblem` with `generatorVersion`, `timed` and
  `config.generatorVersion`, `encodeData`/`decodeData`), plus the whitespace-only re-wrap of the `greaterThan` row of
  `COSTS` (was line 99, 111 characters; values identical) and of the comment before `markUnavailable` (was line 1271)
  (ruling Q2 (a)).
- `generator/tests/suites/cache.test.js`: `C.VERSION` and `stored(storage).version` now 4; the samurai `CASES` entry
  and the `config` of `re-applies the trace verbosity...` use `difficulty: 'veryEasy'` (ruling Q1 (a)); the nested
  `describe('schema 4 and the provenance in the key (T09b)')` with the nine cases of the Tests table.
- `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`: step 7 sentence, in both languages.
- `generator/design.md`: §13.7 (now `:1792`), §14.3 `sg.cache.v1` row, §15.2 `cache.test.js` row (ruling).
- `generator/tests/artifacts/improve-generating-v5/evidence/T09b/` (this folder).

## Gates

| Gate | Result |
|---|---|
| `QT-G cache,pipeline,history,export,worker,help,ui-contract` (`qt.txt`) | exit 0, 639 tests, 0 failed, 120 s (cache 128 passed) |
| `QUICK-G-T09b` (`qs-g.txt`, 8 invocations, final code) | all exit 0, 4846 tests, 0 failed, 476.2 s (bound 910) |
| `QUICK-P-T09b` (`qs-p.txt`) | exit 0, 3002 tests, 0 failed, 110.2 s (bound 190) |
| `E0-T09b` (6 locked runs) | all exit 0, 556.758 s of 1280; 54 requests, 0 errors |
| `E0-T09b-cmp` (`e0.txt`) | `E0 EQUAL 55 keys`, exit 0, 0.6 s |
| `WINDOW-T09b` | not run (conditional on a difference) |
| `H520-T09b` (26 locked runs) | all exit 0, 276.236 s of 750 |
| `H520-T09b-merge` (`h520.txt`) | exit 0: all 520 keys exactly once; `regression hashes: all 520 puzzles unchanged` |
| `FMT` | `format ok: 573 files` |
| `SCOPE` with the Allowlist | `scope ok: 44 paths` |
| `GUARD-HEAD` of Frozen | both outputs empty |

The quick sets were run on the final code: nothing in `cache.js`, the tests or the documents changed after
`QUICK-G-T09b`, `QUICK-P-T09b`, `E0` and `H520` (only `NORM` of the evidence text files followed). No quick run is
superseded. `runs.txt` holds every lock line. Seconds used by family (for the orchestrator's `allowance.json`):
QUICK-G 476.2, QUICK-P 110.2, E0 556.758, E0-cmp 0.6, H520 276.236, H520-merge 0.6; WINDOW 0.

## Checklist

- [x] Every step done; nothing outside the scope changed (`SCOPE` and `GUARD-HEAD` output above)
- [x] Tests added and green; the full gate green
- [x] Documents updated (each language)
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence

## Acceptance criteria

| ID | Evidence |
|---|---|
| T09b-B01 | `qt.txt`: cases `a time-limited result never enters`, `timed must be an own false`, `a result without a generator version never enters`, `the producer must match its configuration`, `a stored wire that says timed is not served`, `a stored wire whose producer was changed is not served`, `the key holds the generator and the rating version` (all pass) |
| T09b-T01 | `qt.txt`: `the key holds...` (`'\|g1\|r3'`, `'\|g2\|r3'`), `a schema-3 list is purged, not served` (version 4 after `putEntry`), and the two updated assertions (`C.VERSION`, `stored(...).version` are 4) |
| T09b-T02 | `qt.txt`: `the shared codec round-trips typed arrays and non-finite numbers`; `encode` and `decode` are exported unchanged as `encodeData` and `decodeData` |
| T09b-T03 | the diff of `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `design.md`; `help` green (`qt.txt`: 30 passed; also inside `qs-g.txt`) |
| T09b-T04 | `runs.txt`: every command inside the manifest; `e0.txt` (`E0 EQUAL 55 keys`), `h520.txt` (all 520 puzzles unchanged) |

## Questions and rulings

- Q1: two existing `cache: serialisation` cases used samurai `easy`, a hidden level whose configuration does not
  normalize outside `runAs`; the new refusal rejected them. Ruling (a): both inputs use `veryEasy`, every assertion
  stays; step 5 amended.
- Q2: `FMT` failed on two existing over-length lines of `cache.js`. Ruling (a): re-wrap them (spaces and line breaks
  only); check-list 4.2 amended.
- Ruling: `design.md` §15.2 `cache.test.js` row appended (done); §18 MS17b row stays; the entry commit is HEAD.

## Deviations

None from the amended task. The wrapping of the `DEVELOPERGUIDE.md` and `.vn.md` sentence keeps a short line
("admits only a current canonical") because the rest of the existing paragraph's line breaks were kept; every line I
wrote is at most 120 columns.

## Named items

- `QT-G` is a development check (4.3, no manifest family); the manifest evidence for the quick set is
  `QUICK-G-T09b` and `QUICK-P-T09b`, both on the final code.
- `design.md` §15.2 line numbers shifted by T09a; the task's `:1790` is `:1792` now.
- A fresh result's `config` is the pipeline's normalized configuration; a pool or imported result without a
  normalizable configuration is refused on write, as before for `putResult`.

## Honest gaps

- The cause of the two Q1 failures was read from the code (`normalizeConfig` and `isSupported`), then confirmed by
  the two cases passing with `veryEasy`; no separate request was run to prove it.
- `runs.txt` was written by hand from the lock lines printed by `Invoke-Dv3Node` (the first capture attempt of the
  E0 lines was empty because the helper writes to the host); the numbers are those it printed.
