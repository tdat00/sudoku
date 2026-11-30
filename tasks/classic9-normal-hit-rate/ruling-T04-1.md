# Ruling T04-R1 (SA-Opus, pack author)

| Item | Value |
|---|---|
| Task | T04 Requalification of the 135 cells (developer Dev-Sonnet) |
| Question | T04 QUESTION 1, relayed by the orchestrator on 2026-11-29 |
| State | `HEAD` `33dd934b` (the T03 commit, T04's `entry.txt`); 281 uncommitted evidence files under `docs/classic9-normal-hit-rate/evidence/T04/` and the modified `allowance.json` |
| Ruling | neither (a) nor (b): the pack is amended so that step 2 writes an explicit, never-empty record; the developer re-runs step 2 only |

## The question (verbatim)

"QUESTION: 1. `FMT` (`check-format.cjs`) exits 1 with `docs/classic9-normal-hit-rate/evidence/T04/identity.txt:1: empty
file`. Step 2 says the expected result is an empty `identity.txt`, and the task expects `format ok`, so the two
expectations conflict. T03 has no empty evidence file to compare against.
- Option (a), my default: keep the file empty, as step 2 and the T04 report require, and have the orchestrator accept
  this one `FMT` finding.
- Option (b): add a one-line note to `identity.txt`. That changes the expected empty file, and I won't do it without
  a ruling."

## Why

1. **The conflict is a defect of the pack.** T04 step 2 expected an empty file, and `FMT` refuses an empty file by
   design (`O/pack-tools/check-format.cjs:85-86`).
2. **Option (a) is not possible.** An accepted task needs a green `FMT` gate.
3. **Option (b) is the wrong fix.** It would put hand-written text into an evidence file.
4. **The fix.** Step 2 now writes what it checked and what it found: the command, any `--stat` lines, and
   `diff lines: <n>`. The comparison is with the entry commit of `entry.txt`, which is where the cells ran. This is
   the `HEAD` of the first run made explicit, so the record does not change when the orchestrator commits this
   amendment.
5. **The scope stays the same.** The check, its paths and its meaning are unchanged, and nothing else in T04 runs
   again.

## Verification (file-only: read-only `git`, no engine, no lock)

- **The current tree.** `FMT` lists 282 files: the 281 files of `evidence/T04/` and `allowance.json`. Its only
  problem is `identity.txt:1: empty file`, and `identity.txt` is 0 bytes.
- **The amended block.** It was run from `Q:\git`, with only its output path redirected to a scratch folder of the
  pack author (deleted afterwards). It printed and wrote exactly:

  ```text
  source identity: git --no-pager diff --stat 28b4b8dd6caa96036d368624e4d2fda22cadf999 33dd934b10e8afcfb90c0197757ef922420a50a4 -- core generator/js generator/tests/qualify.js generator/tests/fixtures/qualification-records.js
  diff lines: 0
  ```

  The file is 240 bytes, CRLF, without BOM, and `checkFile` of `check-format.cjs` finds no problem.
- **The control.** The same code with the diff range replaced by T02a..T02b (code that differs) wrote the two
  changed engine files, the summary line and `diff lines: 3`. `checkFile` finds no problem.
- **No trace.** No file of the developer was read for writing or changed. The pack author's evidence folder is
  unchanged.

## Pack amendments

- `T04-requalification.md` step 2: the block and its expectation below.
- `T04-requalification.md`, "Commands and gates": the gate row for step 2.
- `T04-requalification.md`, "Stop points and questions": the stop-point line for step 2.
- `check-list.md` 4.6: an evidence file is never empty.

Unchanged:
- the loop, the merge, the merged-record gate and the verdicts, with their evidence;
- the manifest, since no invocation is added;
- the plan and the owner questions.

## For the orchestrator

1. Commit the pack paths (`T04-requalification.md`, `check-list.md`, `ruling-T04-1.md`) before the developer applies
   the ruling.
2. The commit subject must not start with `classic9-normal-hit-rate T0`, because T05 step 2 selects task commits by
   that prefix. For example: `classic9-normal-hit-rate: ruling T04-R1, identity.txt never empty`.
3. The commit touches only `tasks/`, so the developer's gates hold after it: `FMT` and `SCOPE` see the same 282
   paths, and `GUARD-HEAD` is empty.

## The ruling (to relay verbatim)

RULING T04-R1 (SA-Opus, pack author) on T04 QUESTION 1: neither (a) nor (b).

**Why.** T04 step 2 was wrong to expect an empty file: `FMT` refuses empty files by design
(`check-format.cjs:85-86`), and an accepted task needs a green `FMT`. The pack is amended: step 2 now writes an
explicit record that is never empty (T04 step 2, its gate row and stop point, check-list 4.6;
`tasks/classic9-normal-hit-rate/ruling-T04-1.md`).

**When.** Start only after the orchestrator confirms that the amendment is committed. Re-run nothing else: the loop,
the merge, `merged-check.txt` and `verdicts.txt` stay as they are. Create no other file.

**1. Re-run step 2.** In one call, run the amended T04 step 2 block. It is identical to the task file:

   ```powershell
   $ErrorActionPreference = 'Stop'
   Set-Location Q:\git\sudoku
   $ev = 'docs\classic9-normal-hit-rate\evidence\T04'
   $t02b = @(git --no-pager log --format=%H --grep="^classic9-normal-hit-rate T02b:" 009920c3..HEAD)
   if ($t02b.Count -ne 1) { throw "QUESTION: $($t02b.Count) commits of T02b" }
   $entry = (Get-Content "$ev\entry.txt" -Raw).Trim()
   $paths = @('core', 'generator/js', 'generator/tests/qualify.js', 'generator/tests/fixtures/qualification-records.js')
   $diff = @(git --no-pager diff --stat $t02b[0] $entry -- $paths)
   if ($LASTEXITCODE -ne 0) { throw "QUESTION: git diff exit $LASTEXITCODE" }
   @("source identity: git --no-pager diff --stat $($t02b[0]) $entry -- $($paths -join ' ')") + $diff +
     @("diff lines: $($diff.Count)") | Set-Content -Encoding utf8NoBOM "$ev\identity.txt"
   Get-Content "$ev\identity.txt"
   ```

   This ruling authorizes the block to replace the empty `identity.txt`.

   Expected: no throw, and the output and `identity.txt` are exactly these two lines:

   ```text
   source identity: git --no-pager diff --stat 28b4b8dd6caa96036d368624e4d2fda22cadf999 33dd934b10e8afcfb90c0197757ef922420a50a4 -- core generator/js generator/tests/qualify.js generator/tests/fixtures/qualification-records.js
   diff lines: 0
   ```

   Anything else is a `QUESTION:`: a throw, another line, or a `diff lines:` value other than 0.

**2. Update `report.md`.**
- Under "questions and rulings": this question and ruling T04-R1.
- Under "deviations": "step 2 first wrote an empty `identity.txt` (0 bytes: no difference); ruling T04-R1 replaced it
  with the explicit record (`diff lines: 0`)".

**3. Normalize.** `NORM docs/classic9-normal-hit-rate/evidence/T04/identity.txt docs/classic9-normal-hit-rate/evidence/T04/report.md`
gives `normalized 2 files`.

**4. Re-run the gates.**
- `FMT` gives exactly `format ok: 282 files`, exit 0. The 282 files are the 281 under `evidence/T04/` and
  `allowance.json`. A different count or any problem line is a `QUESTION:`.
- `SCOPE` with the T04 Allowlist gives `scope ok: 282 paths`.
- `GUARD-HEAD` of Frozen: both outputs are empty.
