# T17a final report: S7-tail, the bounded full-grid tail

Start 2026-11-28 11:05; end 2026-11-28 11:36 (with a wait for rulings 11:10 to 11:17). HEAD at entry `dd2ce3aa`;
rulings in `0c722cce`. Nothing staged or committed.

## Files changed

`generator/js/engine/full-grid.js`, `generator/js/engine/events.js`, `generator/js/ui/locale.en.js`,
`generator/js/ui/locale.vi.js`, `generator/tests/suites/full-grid.test.js`,
`generator/tests/artifacts/improve-generating-v5/lib/census-child.cjs`,
`generator/tests/artifacts/improve-generating-v5/selftest.cjs`, `generator/design.md`,
`generator/tests/artifacts/improve-generating-v5/evidence/T17a/` (new).

## Gates

| Gate | Result | Time |
|---|---|---|
| `QT-G full-grid,events,i18n,help,ui-contract` (final code) | 314 passed, 0 failed (`qt.txt`) | 9.3 s |
| `selftest.cjs --part=c` (development check) | `selftest c ok` (`selftest-c.txt`) | 0.19 s |
| `QUICK-G-T17a`, 8 shards (`qs-g.txt`) | 2444, 59, 159, 108, 1826, 75, 160, 70 passed; 0 failed; 4,901 in all | 97.9, 36.8, 35.6, 26.9, 190.1, 2.7, 39.4, 49.7 = 479.1 s |
| `QUICK-P-T17a` (`qs-p.txt`) | 3,014 passed, 0 failed | 110.6 s |
| `CENSUS-T17a`, 13 runs (`census-*.json`, `runs.txt`) | `CENSUS EQUAL` each, tailForks 0 in every one; sums 21,978 forks and 3,969 models | 4.1 to 11.0 s each, 64.9 s in all |
| `H520-T17a`, 26 runs (`h520/`, `runs.txt`) | all exit 0 | 274.3 s in all (killer/hard 111.3 s) |
| `H520-T17a-merge` (`h520.txt`) | exit 0, "all 520 puzzles unchanged" | 0.57 s |
| `FMT` | `format ok: 1050 files` | |
| `SCOPE` (allowlist of the task, with selftest.cjs) | `scope ok: 52 paths` | |
| `GUARD-HEAD` of Frozen | both outputs empty | |

Census per variant (forks, models): mega12 1316/329, mega16 628/314, classic9 2448/306, diagonalX 2632/329, hyper
2736/342, jigsaw9 2480/310, killer 1848/231, greaterThan 2416/302, samurai 576/288, sohei 594/297, butterfly 1216/304,
flower 616/308, wordoku 2472/309.

The quick sets ran on the final code (the last code edit, a comment wrap in `full-grid.js`, came before them).
No setup failure, no kill, no retry; only the manifest families of T17a ran, in order, from the manifest's argv.

## Checklist

- [x] Every step done; nothing outside the scope changed (SCOPE, GUARD-HEAD).
- [x] Tests added and green; the gates green.
- [x] Documents: `design.md` §6.2 (step 8); the texts in both languages. No guide change (the task says none).
- [x] File format checks pass.
- [x] Evidence files written: `runs.txt`, `qt.txt`, `qs-g.txt`, `qs-p.txt`, `census-*.json`, `h520/`, `h520.txt`,
  `selftest-c.txt`, `report.md`.
- [x] Every AC row has its evidence.

## Acceptance criteria

- T17a-B01: `CENSUS EQUAL` for the 13 variants, 21,978 forks and 3,969 models in sum (`census-*.json`, `runs.txt`).
- T17a-T01: the tests `luby gives the standard schedule`, `luby refuses ...`, `a small ceiling ...`,
  `the ceiling is exact ...` (limits `[1, 1, 0]`, backtracks 5), `a completed search without a grid stays
  unsatisfiable` (`qt.txt`, `qs-g.txt`).
- T17a-T02: `the tail with a trace gives the same outcome`, `the limit step is emitted before workLimit is thrown`,
  `i18n` 97 passed (`qt.txt`).
- T17a-T03: `H520` 26 x exit 0 and the merge-check exit 0 (`h520.txt`); every locked line in `runs.txt` belongs to
  `CENSUS-T17a` or `H520-T17a`.

## Questions

None open. Rulings applied: line length only on feature lines (Q1 (c)), `selftest.cjs` edit (Q2 (b)).

## Deviations (changes the task does not literally name)

1. `full-grid.js`: a named constant `MIN_WORK_CEILING = 2500000` and a helper `checkSafeInteger(option, value, min)`;
   the tail validation block sits after `stats`/`fastSeed` (after the start event, as the fixed-cells checks do);
   `ceiling` and the loop variables `maxBacktracks` and `shownLimit` (the default path computes the same values as
   before).
2. `full-grid.js`: the `Throws ...` comment lines of `generate` were re-flowed once while I wrote the comment (my own
   new lines only).
3. `full-grid.test.js`: the `the tail with a trace gives the same outcome` case checks the `fullGrid.limit` event only
   conditionally (20 seeds never reach `workLimit` at C = 5); one added test `the limit step is emitted before
   workLimit is thrown` (a mocked search, a 'summary' emitter) covers that path; the helper `outcome` and the
   `board16`/`small` fixtures are shared by the cases.
4. `census-child.cjs`: the comment above `TAIL_SUPPORTED` shortened; its "reserved for T17a" error branch is left in
   place and is now dead code (`TAIL_SUPPORTED` is always true).
5. `selftest.cjs` edited as the ruling says (`--tail=bogus`, the new assertion text); the pass message
   `... the tail option` is unchanged.
6. No existing line over 110 characters was re-wrapped (ruling Q1 (c)).

## Named items

- `census-child.cjs` keeps the unreachable "reserved for T17a" refusal; remove it when the file is next edited.
- The census shows `tailForks 0` in every variant: no MS18c fork reaches restart 50 on either arm, so the tail
  is proven unchanged by absence only; the tail's behaviour past restart 50 rests on the unit tests.
- `fullGrid.limit` is emitted whether or not `stepEvents` is false (accepted in the ruling); T17b must decide who
  shows it in the pipeline.

## Honest gaps

- The tail was not run on a real board that exceeds its 2,500,000 ceiling; the S-AV11 case is for T17b/T18a.
- The `QS-G` shard 1 count (2,444) etc. are my own sums of the shard lines; I did not compare with MS18e's per-shard figures.
