# T02b final report (Dev-Sonnet)

Start 2026-11-27T12:10:29+07:00, end 2026-11-27T12:41+07:00. HEAD at entry 50213b22. Frozen reference: 372112c8.

## Files

Created: `H/lib/compare.cjs`, `H/compare.cjs`, `H/tools/check-pinned.cjs`, `H/baseline/e0/e0-1.json` to `e0-6.json`,
`H/evidence/T02b/` (`selftest.txt`, `runs.txt`, `noop.txt`, `pinned.txt`, `fmt.txt`, `scope.txt`, `guard.txt`,
`native/native-1.json` to `native-6.json`, `report.md`).
Changed: `H/record.cjs` (the `--window-from` mode only), `H/selftest.cjs` (part `b` added, part `a` unchanged),
`docs/improve-generating/harness.md` (Layout rows; sections Comparator, Windows, Baseline).

## Gates

| Command | Result |
|---|---|
| F1b `selftest.cjs --part=b` (not locked) | `selftest b ok`, exit 0, 0.14 s (limit 120 s), 16 cases; re-run after the ruling of SA-Opus (first run 0.14 s, 15 cases) |
| F2 six locked commands | exit=0 each, 166.8 / 134.4 / 148.3 / 129.4 / 70.2 / 76.8 s, 726.0 s of 2700 s (limit 540 s each) |
| F3 six locked commands | exit=0 each, 111.6 / 85.9 / 89.1 / 76.3 / 48.2 / 47.4 s, 458.5 s of 2700 s (limit 540 s each) |
| F3v `compare.cjs --mode=noop` | `NOOP EQUAL 55 keys`, exit 0, 0.37 s |
| F3v `check-pinned.cjs` | `PINNED MATCH 32 of 32`, exit 0, 0.29 s |
| `FMT` | `format ok: 112 files`, exit 0 |
| `SCOPE` (allowlist of the task) | `scope ok: 26 paths`, exit 0 |
| `GUARD-HEAD` frozen paths | both outputs empty |

No quick set (no app file changed).

## Acceptance

- T02b-B01: `H/baseline/e0/` (55 requests, 0 errors), `pinned.txt` (32 pairs).
- T02b-T01: `selftest.txt`, cases 1 to 11 and 15.
- T02b-T02: `noop.txt`.
- T02b-T03: `runs.txt`.
- T02b-T04: `selftest.txt`, cases `descriptor written`, `descriptor schema`, `windowPlan`, `window schema`,
  `window source`, `window capture`, `window not reproduced`.

## Ruling of SA-Opus (2026-11-27 12:46)

Accepted: file digests are raw bytes (manifest texts only are LF-normalized), base names, no descriptor on an invalid
input, `PINNED` failing on an error row, the two extra self-tests, no `probeSha` check, the accidental `--part=c` call
and the part-a re-run as development checks. Applied (point 3): each descriptor arm gains `chunkDigest` (that arm's
recorded digest of the named finder chunk, null when only the other arm has it; checked by `validateDifferenceFile`);
`--window-from` compares it with the re-run request's `result.chunks[finder][chunk]` (`reproducedOf` in
`lib/compare.cjs`) and writes `reproduced: true | false | null` into the window file (accepted by
`validateWindowFile`; exit 0 either way); new self-test case `window not reproduced` (stub engine). F1b re-run, `FMT`
and `SCOPE` re-run; F2 and F3 not re-run. `allowance.json` was not created.
