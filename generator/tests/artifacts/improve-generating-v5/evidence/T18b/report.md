# T18b report: artifact refresh as listed

Developer: Dev-Sonnet. Base commit `c8440984` (T18a). Start 2026-11-28 13:22:24 +07:00. Scope: the list of
2026-11-28 (`T18-artifact-list.md`): only `generator/tests/fixtures/replay-wire.js` (G09 to G13).

## Artifact L1: `generator/tests/fixtures/replay-wire.js`

| Step | Command (from `generator/`) | Exit | Seconds |
|---|---|---|---|
| `REFRESH-T18b` 1 | `Invoke-Dv3Node IG5-T18b-wire-G09` (`tests/replay-fixtures.js --ids=G09 --record=.../T18b/wire/G09.json`) | 0 | 28.178 |
| `REFRESH-T18b` 2 | `IG5-T18b-wire-G10` | 0 | 10.286 |
| `REFRESH-T18b` 3 | `IG5-T18b-wire-G11` | 0 | 7.749 |
| `REFRESH-T18b` 4 | `IG5-T18b-wire-G12` | 0 | 0.876 |
| `REFRESH-T18b` 5 | `IG5-T18b-wire-G13` | 0 | 12.175 |
| development check before the write | `node tests/replay-fixtures.js --merge=tests/artifacts/improve-generating-v5/evidence/T18b/wire --check` | 1 (as the list expects) | 0.53 |
| `REFRESH-T18b-merge` 1 | `node tests/replay-fixtures.js --merge=.../T18b/wire --write` | 0 | 0.51 |
| development check after the write | the same `--check` | 0 | 0.52 |
| `REFRESH-T18b-merge` 4 (step 2) | `node tests/perf.js --hash-merge=tests/artifacts/improve-generating-v5/evidence/T18a/h520 --check-hashes` | 0 | 0.58 |

Locked family total: 59.264 s of the 560 s bound (every invocation below its 150 s bound). `runs.txt` holds the five
lock lines.

Not run, as the list says: `REFRESH-T18b` invocations 6 to 19 (goldens), `REFRESH-T18b-merge` invocations 2
(goldens merge) and 3 (`--update-hashes`).

### Development check before the write (`check-before.txt`, exit 1)

```
merged 5 ledgers: all 5 keys exactly once, recorded from the current sources
G09: 9 fields differ from replay-wire.js
  v: saved 1, fresh 2
  config.generatorVersion: saved undefined, fresh 2
  digLog[93].reason: saved "techniques", fresh "tooHard"
  digLog[185].reason: saved "techniques", fresh "tooHard"
  digLog[201].reason: saved "techniques", fresh "tooHard"
  digLog[202].reason: saved "techniques", fresh "tooHard"
  digLog[203].reason: saved "techniques", fresh "tooHard"
  generatorVersion: saved undefined, fresh 2
  timed: saved undefined, fresh false
G10 to G13: 4 fields differ each (v 1 to 2; config.generatorVersion undefined to 2; generatorVersion undefined to 2;
  timed undefined to false)
replay-wire.js differs; regenerate it with node tests/replay-fixtures.js --write only if the generator changed on purpose
```

The field lines are exactly those of L1.

### Write and development check after the write

`wrote generator/tests/fixtures/replay-wire.js (21 lines) from the merged ledgers`; then `check-after.txt`: G09 to G13
`matches replay-wire.js`, ending `replay-wire.js is up to date`, exit 0.

### Diff

`git --no-pager diff --numstat` from `Q:\git\sudoku`: exactly one line:

```
5	5	generator/tests/fixtures/replay-wire.js
```

## Hash check (T18b-T02)

`hash-check.txt`: `merged 26 ledgers: all 520 keys exactly once, recorded from the current sources`,
`regression hashes: all 520 puzzles unchanged (merged ledgers, nothing generated)`, exit 0. `regression.js` is not
changed.

## Quick sets (T18b-B01)

`QS-G` (the eight shards of `.github/scripts/generator-quick.json`, every shard exit 0, `0 failed`):

| Shard | Passed | Seconds |
|---|---|---|
| core-shared | 2444 | 98.4 |
| steps | 59 | 33.4 |
| replay | 159 | 31.1 |
| mega | 108 | 21.2 |
| own-fast | 1833 | 217.7 |
| digger-target | 75 | 2.3 |
| pipeline | 160 | 39.9 |
| player | 70 | 44.2 |

Sum 488.3 s (limit 20 min). `QS-P`: 3,014 passed, 0 failed, exit 0, 111.1 s (limit 10 min). Outputs: `qs-g-<shard>.txt`,
`qs-p.txt`.

## Scope and guards

- `help-examples.js` is unchanged (`GUARD-HEAD` on `player/js/ui/help-examples.js` and the whole Frozen list, plus
  `regression.js` and `replay-goldens.js`: both outputs empty).
- `SCOPE` with the Allowlist `generator/tests/fixtures/replay-wire.js,generator/tests/artifacts/improve-generating-v5/evidence/T18b/`:
  `scope ok: 20 paths`.
- `FMT`: `format ok: 1191 files`.

## Deviations

None.
