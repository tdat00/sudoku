# T16 report: B1 on the version-2 path

Executor: Dev-Sonnet. Base commit `d627d465` (branch `improve-generating`, `git rev-parse HEAD` before any edit).
Start 2026-11-28 10:15 (+07:00), end 2026-11-28 10:52.

## Files changed

- `generator/js/engine/pipeline.js`: `generatorVersion: cfg.generatorVersion` in the options of
  `SG.digger.generateSteps` (step 1).
- `generator/js/engine/digger.js`: `b1Guard` (new, exported), `techniqueOracle(allowed, maxScore, b1)`, `digSteps`
  (`options.b1`), `removalObjective(model, spec, proposal, b1)`, `digGuidedSteps`, `digStageSteps` (its two calls),
  `digLevelSteps` (the `generatorVersion` key of `resolved`, see Deviations), the option comments; one re-wrapped
  line (old line 1987, the comment `// Options: those of `digLevel`, and maxAttempts ...`, now 2065 to 2071; only
  line breaks changed).
- `generator/tests/suites/digger.test.js` (7 new cases), `generator/tests/suites/technique-weights.test.js` (2).
- `H/lib/instrument.cjs` (option `soundness`, `diagnostics.soundness` schema), `H/record.cjs` (`--soundness`), new
  `H/tools/soundness.cjs`, `H/selftest.cjs` (part `i`).
- `generator/design.md` (section 6.8, one paragraph), `DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md` (step 9).
- `H/evidence/T16/` (this folder).

## Gates

| Gate | Result |
|---|---|
| `SELFTEST-T16` (`selftest.cjs --part=i`) | `selftest i ok`, 0.1 s (`selftest.txt`) |
| `QT-G digger,difficulty-floor,technique-weights,logical-solver,pipeline,help` (development check) | 434 passed, 0 failed, 59.9 s (`qt.txt`) |
| `QUICK-G-T16` (8 shards, final code) | 0 failed in every shard: 2,444 + 59 + 159 + 108 + 1,817 + 75 + 160 + 70 = 4,892 tests; 97.7 + 36.6 + 35.3 + 27.4 + 189.7 + 2.2 + 39.3 + 49.9 = 478.1 s (`qs-g.txt`) |
| `QUICK-P-T16` | 3,014 passed, 0 failed, 111.1 s (`qs-p.txt`) |
| `E1-T16` (6 shards, `--generator-version=2 --soundness`) | 6 x `exit=0`; 129.558 + 113.767 + 129.269 + 96.307 + 56.670 + 55.626 = 581.197 s of 1,710 s; 55 requests, 0 errors (`runs.txt`, `e1/`) |
| `E1-T16-cmp` | `E1 EQUAL 55 keys (255 refusal-reason changes)`, exit 0, 0.6 s (`e1.txt`, `difference-e1.json`) |
| `E1-T16-soundness` | `B1 SOUNDNESS PASS keys=55 stops=4903 inBand=0 unfinished=0`, exit 0 (`soundness.txt`); the verification solves took 87.5 s of the 581 s (19.3, 38.7, 10.6, 1.2, 9.2, 8.5 s per shard) |
| `WINDOW-T16` | not run: its condition (a `DIFFER` with an eligible descriptor) did not occur |
| `H520-T16` (26 locked runs) | 26 x `exit=0`, 272.5 s of 750 s (`runs.txt`, `h520/`) |
| `H520-T16-merge` | exit 0: `all 520 keys exactly once`, `regression hashes: all 520 puzzles unchanged` (`h520.txt`) |
| `FMT` | `format ok: 994 files` |
| `SCOPE` (the allowlist) | `scope ok: 52 paths` |
| `GUARD-HEAD` (Frozen) | both outputs empty |

`runs.txt` holds 32 lock lines (6 + 26), none a setup failure, none near 540 s. No `E0` family belongs to T16: the
version-1 evidence is the 520 hashes, the quick sets and the tests `version 1 never passes the hooks` and
`version 2 refuses as too hard ...`. `NORM` was run on exactly the captured evidence files before `FMT`.

Soundness per shard (stops, in band, unfinished): 1,072 / 0 / 0; 1,037 / 0 / 0; 373 / 0 / 0; 761 / 0 / 0;
246 / 0 / 0; 1,414 / 0 / 0. Requests with 0 stops: every Greater-Than request, Killer Hell 2, Samurai Hell 2 and
`killer/easy`, and `classic4`, `classic6` and `classic9` Very Easy (reason not investigated).

## Checklist (confirmed)

- [x] Every step done (1 to 9); nothing outside the scope changed (`SCOPE`, `GUARD-HEAD` above)
- [x] Tests added and green (digger 71 passed, technique-weights 20 passed); the full gate green
- [x] Documents updated (design 6.8, both developer guides)
- [x] File format checks pass
- [x] Evidence files written
- [x] Every AC row has its evidence (below)

## Acceptance criteria

| ID | Evidence |
|---|---|
| T16-B01 | `e1.txt`: `E1 EQUAL 55 keys (255 refusal-reason changes)`; no other difference |
| T16-B02 | `h520.txt` (all 520 unchanged), `qs-g.txt` (4,892 passed), `qs-p.txt` (3,014 passed) |
| T16-T01 | `soundness.txt`: `B1 SOUNDNESS PASS keys=55 stops=4903 inBand=0 unfinished=0` |
| T16-T02 | `qt.txt`; the cases `b1Guard stops exactly at the rounding edge`, `the order of the allowed ids does not matter`, `after a lower step, the next weights stop at their rounded edge`, `the stop weight follows the applied steps`, `no hook without a finite upper edge`, `version 1 never passes the hooks`, `version 2 refuses as too hard where version 1 said techniques, nothing else` (digger) and the two invariants (technique-weights) |
| T16-T03 | `runs.txt`: only the manifest's `E1-T16` (6) and `H520-T16` (26) invocations were locked |

## Questions

None.

## Deviations

1. `digLevelSteps` (digger.js) builds the `resolved` options that `digStage` receives from a fixed list that did not
   carry `generatorVersion`, so step 4's `options.generatorVersion === 2` in `digStageSteps` could never be true.
   I added `generatorVersion: options.generatorVersion` to `resolved` (one line). It is `undefined` for every caller
   that is not the pipeline, so version 1 is unchanged (the 520 hashes confirm it). Killer's strategy forwards its
   options, so Killer also runs B1 under version 2.
2. The test `no hook without a finite upper edge` uses the file's `model4` (`classic4`) where the task writes
   `SG.classicModel.build(4)`, which does not exist. `the stop weight follows the applied steps` finds the first
   `k` itself and does not hard-code it.
3. `validateRecordFile` also rejects `diagnostics.soundness` when `recorder.soundness` is not true; `record.cjs`
   refuses `--soundness` with `--instrument=native` and prints the stop counts on its console lines; part `i` has
   one more case (a stub solver exercising the wrapper: counts, no hook, no observer, own budget, recorder paused),
   besides the soundness-check cases of the task.
4. `generator/js/engine/digger.js` line 2065 (old 1987) was 111 characters and is re-wrapped as `FMT` requires.

## Named items for later

- `generator/design.md` section 13.13 (the list of internal seams of `SG.digger`, `:1915`) does not name `b1Guard`;
  it is outside this task's document list.
- The probe table (`lib/probes.cjs`) needed no change: `digger.js` is not a probed file, and `applyProbesTo` still
  applies the 26 sites to the tree; `lib/profile-patches.cjs` still finds its anchors once each in the new
  `digger.js`.
- The soundness verification costs about 15 % of the E1 time (87.5 of 581 s).

## Honest gaps

- The soundness counter is a test-side wrapper: it proves that no B1 stop of the 55 recorded requests hid an
  in-band completion, not that none can on another seed.
- `E1-T16` ran with the 30 s verification budget never reached; an `unfinished` verification would have been a stop.
- Allowance: I did not edit `allowance.json`; by my sums T16 used 581.2 s of `E1-T16` (1,710 s) and 272.5 s of
  `H520-T16` (750 s); the file-only and quick families ran once each.
