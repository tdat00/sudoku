# T02a final report (Dev-Sonnet)

Start 2026-11-27T11:53:24+07:00, end 2026-11-27T12:03+07:00 (about 10 min). Base: HEAD 02c1e98b, probe table
anchored at 372112c8 (production code unchanged since).

## Files

Created: `H/lib/load.cjs`, `H/lib/probes.cjs`, `H/lib/instrument.cjs`, `H/record.cjs`, `H/selftest.cjs`,
`H/evidence/T02a/` (`selftest.txt`, `runs.txt`, `fmt.txt`, `scope.txt`, `guard.txt`, `report.md`).
Changed: `docs/improve-generating/harness.md` (Layout rows; sections Loader, Probes, Recorder).

## Gates

| Command | Result |
|---|---|
| F1a `node H/selftest.cjs --part=a` (not locked) | `selftest a ok`, exit 0, 1.12 s (limit 120 s), 11 cases; re-run after the ruling of SA-Opus (first run 0.93 s) |
| `FMT` | `format ok: 90 files`, exit 0 |
| `SCOPE` (allowlist of the task) | `scope ok: 12 paths`, exit 0 |
| `GUARD-HEAD` `H/manifests` | both outputs empty |

No locked command was needed or run.

## Ruling of SA-Opus (2026-11-27 12:07)

Accepted: items 1, 3, 5, 6. Applied: item 2 (`lib/instrument.cjs`: an error request without a requested version takes
`SG.pipeline.GENERATOR_VERSION` when the loaded engine defines it, else 1; self-test cases in `request records`) and
item 4 (`lib/load.cjs`: the flag is set before the first file runs; the case `patch ... no fallback` loads a patched
`ns.js` that throws in a child process and checks that a second load throws `one engine per process`).

## Acceptance

- T02a-B01: `selftest.txt` (probe table 26 sites, moved check, observer-only change).
- T02a-T01: `selftest.txt` cases `file list`, `patch exactly once / not applied / no fallback`, `sources agree`, `engine`.
- T02a-T02: case `moved check`.
- T02a-T03: cases `observer-only change`, `record schema`, `request records`.
- T02a-T04: cases `rebased form` and `recorder`.
