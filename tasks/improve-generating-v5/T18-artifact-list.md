# T18: the artifact list of the version-2 activation

| Item | Value |
|---|---|
| Written by | SA-Opus (pack author), 2026-11-28 |
| Read by | T18b: this list is its whole scope; an artifact it does not name is not touched |
| Authority | plan §4.6 "Activation and artifacts", §8.4; Q-IG5-2 (a); check-list 4.9; the campaign families `REFRESH-T18b` and `REFRESH-T18b-merge` (both conditional on this list) |
| Source | T18a's `H/evidence/T18a/change-report.md` and its gate outputs: `h520.txt` and `verify-h520.txt` (`H520-T18a-merge`), `e1-cmp.txt`, `runs.txt`, `artifact-check/wire-G09.txt` to `wire-G13.txt` and `golden-G01.txt` to `golden-G14.txt` |
| Sequence | T18a then T18b (check-list 4.9): every quick gate of T18a stayed green with the old artifacts |

`H` is `generator/tests/artifacts/improve-generating-v5/`.

## 1. The list

| # | Artifact | Records | Cause | Expected change (and nothing else) |
|---|---|---|---|---|
| L1 | `generator/tests/fixtures/replay-wire.js` | G09, G10, G11, G12, G13: lines 15 to 19, one record per line | Provenance format: the saved records are wire version 1 (saved before T09a); the generator writes wire version 2, which carries `generatorVersion` (2 since T18a) and `timed`. G09 also has the B1 reason (T16, current since T18a): five removals are refused as too hard where version 1 said techniques | Every record: `v` 1 to 2; `config.generatorVersion` absent to 2; `generatorVersion` absent to 2; `timed` absent to `false`. G09 also: `digLog[93]`, `[185]`, `[201]`, `[202]` and `[203]` `.reason` `"techniques"` to `"tooHard"`. That is 9 fields in G09 and 4 in each other record (`artifact-check/wire-<id>.txt`). The puzzle, solution, rating, `exact`, `attempts` and every other dig-log entry stay equal |

## 2. Not on the list

| Artifact | Why it stays as it is | Evidence |
|---|---|---|
| `generator/tests/fixtures/regression.js` (520 hashes) | Every regression puzzle is unchanged on the version-2 tree, so no `--update-hashes` | `H520-T18a-merge` exit 0, "all 520 puzzles unchanged" (`h520.txt`, `verify-h520.txt`) |
| `generator/tests/fixtures/replay-goldens.js` (G01 to G14) | Every golden equals the projection of the fresh version-2 result; G09's five changed reasons are not part of its golden | `ARTIFACT-CHECK-T18a`: 14 x exit 0, "matches" (`artifact-check/golden-*.txt`) |
| `player/js/ui/help-examples.js` | Its snapshots are the Player's hints (`core/`, `player/`) on fixed puzzle texts. T18a changed neither folder, and `player/tests/suites/help.test.js:161-189` replays every snapshot in the Player quick set | `qs-p.txt` (3,014 passed); `VERIFY-P-T18a` |
| `player/tests/fixtures/puzzles`, `exports`; `H/baseline/e0/` | Not generator output that the activation rewrites; `e0` stays the version-1 baseline | T18a's frozen paths |
| `H/baseline/e0-v2/` | Written and validated by T18a itself | `rebase.txt` (`REBASED 55 keys`), `rebase-compare.txt` (`E0 EQUAL 55 keys`) |

The archived scripts that read `SG.fixtures.replayWire` (`generator/tests/artifacts/difficulty-v3/MS05e/` to `MS16/`,
`H/evidence/T10b/bytes.cjs`) are records of their time. No tier runs them, and nobody re-runs them after the refresh.

## 3. Commands for T18b

From `Q:\git\sudoku\generator`, in this order:

1. `REFRESH-T18b` invocations 1 to 5 only, locked, with the capture rule of check-list 4.4: for each `<id>` of G09
   to G13, `Invoke-Dv3Node -Task 'IG5-T18b-wire-<id>' -NodeArgs @('tests/replay-fixtures.js', '--ids=<id>',
   '--record=tests/artifacts/improve-generating-v5/evidence/T18b/wire/<id>.json')`, each `exit=0`. Bound 150 s each
   and 560 s for the family; T18a's checks of the same requests took 27.6, 10.0, 7.3, 0.5 and 11.7 s. Invocations
   6 to 19 (the goldens) are not run.
2. Development check (file-only, check-list 4.4; not gate evidence, but a stop condition):
   `node tests/replay-fixtures.js --merge=tests/artifacts/improve-generating-v5/evidence/T18b/wire --check`.
   Expected: `merged 5 ledgers: all 5 keys exactly once, recorded from the current sources`, then exit 1 with
   `G09: 9 fields differ from replay-wire.js` and `G10` to `G13`: `4 fields differ`, each with exactly the field
   lines of L1. Any other field, count or refusal is a `QUESTION:` before anything is written.
3. `REFRESH-T18b-merge` invocation 1: `node tests/replay-fixtures.js
   --merge=tests/artifacts/improve-generating-v5/evidence/T18b/wire --write`, exit 0,
   `wrote generator/tests/fixtures/replay-wire.js (21 lines) from the merged ledgers`.
4. The development check of step 2 again: exit 0, ending with `replay-wire.js is up to date`.
5. `REFRESH-T18b-merge` invocation 4 (T18b step 2): `node tests/perf.js
   --hash-merge=tests/artifacts/improve-generating-v5/evidence/T18a/h520 --check-hashes`, exit 0. Invocations 2
   (the goldens merge) and 3 (`--update-hashes`) are not run.
6. `QUICK-G-T18b` and `QUICK-P-T18b`: `0 failed`.
7. `git --no-pager diff --numstat` from `Q:\git\sudoku`: exactly one line, `5`, `5`,
   `generator/tests/fixtures/replay-wire.js` (lines 15 to 19); nothing else changes outside `H/evidence/T18b/`.

## 4. Scope for T18b

- **Allowlist** (`SCOPE`): `generator/tests/fixtures/replay-wire.js,generator/tests/artifacts/improve-generating-v5/evidence/T18b/`.
- **Frozen** (`GUARD-HEAD`): T18b's Frozen paths plus
  `generator/tests/fixtures/regression.js generator/tests/fixtures/replay-goldens.js` → empty.

## 5. Pre-check of the refreshed data

`docs/improve-generating/evidence/sa-opus/t18-artifacts/refresh-sim.cjs` applies exactly L1's changes in memory to
`SG.fixtures.replayWire` and runs the Generator quick suites that read it, on the final T18a tree (untimed, not gate
evidence; `refresh-sim.txt`). Results: `player` 70, `replay` 159 and `steps` 59 passed; `replay-recorders` 38 of
39. Its one failure, `rebuilds the saved wire file byte for byte from its five records (wire)`, comes from the
simulation itself: that case runs the tool in a child process (`replay-recorders.test.js:779-781`), which loads the
unrefreshed file from disk. After the real refresh the file and the records are the same data again, as they are
today. The legacy reading of a version-1 wire keeps its own tests (`pipeline.test.js:1307`, `:1316`;
`cache.test.js:702-707`), so refreshing the five records does not remove that coverage.

## 6. T18a's named items

| Item | How it is settled |
|---|---|
| `help-examples.js` is not checked by a T18a command | The Player quick set checks it (§2); T18b keeps `player` frozen |
| No complete green `QS-G` on the final T18a tree | The orchestrator's `VERIFY-G-T18a` (check-list 4.5) |
| The S7 tail is shown unchanged only by inference | No artifact shows an S7 effect: the 520 hashes, the 14 goldens, the puzzles of the five wires and the 55 E1 keys are equal. The tail's own behaviour is the evidence of T17a and T17b; nothing to list |

## 7. Owner

Nothing to ask: the refresh is inside Q-IG5-2 (a) and the approved campaign families (5 of the 19 recorder
invocations of `REFRESH-T18b`; invocations 1 and 4 of the 4 invocations of `REFRESH-T18b-merge`).
