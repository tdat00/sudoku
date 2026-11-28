# T02c final report

Dev-Sonnet. Start 2026-11-27T12:49:26+07:00, end 2026-11-27T12:59:30+07:00 (about 10 min; machine time 40.7 s of the
admitted rows). `git rev-parse HEAD` at entry: `6006bc51`; reference commit `372112c8` (resolved
`372112c806d220918a3a9ab5853fca5a795e4536`).

## Files

- Created: `H/plain.cjs`, `H/lib/plain-child.cjs`, `H/stats.cjs`, `H/census.cjs`, `H/lib/census-child.cjs`,
  `H/evidence/T02c/` (`selftest.txt`, `smoke.jsonl`, `stats-smoke.txt`, `census-jigsaw9.json`, `census-samurai.json`,
  `runs.txt`, `fmt.txt`, `scope.txt`, `guard.txt`, `report.md`).
- Changed: `H/selftest.cjs` (part `c` and its dispatch; parts `a` and `b` untouched),
  `docs/improve-generating/harness.md` (layout rows, sections "Timing" and "Census").

## Gates

| Gate | Result |
|---|---|
| F1c `selftest.cjs --part=c` | `selftest c ok`, exit 0, 0.18 s |
| F4 `IG5-T02c-smoke` | exit 0, 20.246 s of 300 s; 8 lines, positions 1 to 4 per slot, four equal `puzzleSha` per slot |
| F4v `stats.cjs --kernel=SMOKE` | `SMOKE OK`, exit 0, 0.09 s: `slots=2 wall=0.988 cpu=0.948` |
| F5 `IG5-T02c-census-jigsaw9` | `CENSUS EQUAL 2480 forks, 310 models (jigsaw9)`, exit 0, 11.13 s; `tailForks` 0 |
| F5 `IG5-T02c-census-samurai` | `CENSUS EQUAL 576 forks, 288 models (samurai)`, exit 0, 4.673 s; `tailForks` 0 |
| `FMT` | `format ok: 129 files` (`fmt.txt`) |
| `SCOPE` | `scope ok: 17 paths` (`scope.txt`) |
| frozen guard (`GUARD-HEAD`) | both outputs empty |

Totals: F4 20.246 s of 300 s, F5 15.803 s of 1080 s. No run was repeated; no command reached its ceiling.

## Notes on the design (the reading of the task where it left room)

- `options` in a slot: the task says the same `request` and `options` in the four lines. With `--generator-version-b`
  the B arm's options legitimately differ from A's, so `stats.cjs` requires the same `request` in all four lines and
  the same `options`, source and `patchSha` within each arm. Without that option the two readings are the same.
- Reference and tree source: `stats.cjs` takes the reference as the A source (commit not `tree`) and the tree as the B
  source (commit `tree`) that the valid slots share (most frequent; first on a tie).
- A line that is not JSON cannot be attributed to a kernel or slot; it makes the result `INCOMPLETE input`.
- `census-child.cjs --tail=luby` is refused (`TAIL_SUPPORTED = false`) until T17a adds the option.
- The census parent computes the attempts per seed from the cell count of the qualification record (8, 4 or 2); an
  arm with another number of forks fails as missing or extra.
- The two arms of a census run side by side (not timed; the lock is held).
