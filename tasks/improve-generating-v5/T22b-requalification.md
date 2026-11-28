# T22b: Requalification run and merge

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.9, §6.1 B-5, B-6, §6.2 T-14 (Q-IG5-4 (a); IG-S-D4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T22a and the owner's approval of `H/manifests/qualification.json` |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1.5 h, machine per the approved manifest (historically about 3 h) |

## Goal

Run the complete, unchanged qualification on the final source, cell by cell inside its approved price, and merge it
into one record, so the owner can see which hidden cells now pass their budgets and settle the offers on measured
evidence.

## Authority and fixed points

- Plan §4.9 (the protocol and the merger unchanged; the record of the current source identity), §6.1 B-5 (offers
  change only through this record and the owner's acceptance), B-6 (for each of the nine cells of §3.1: hits and
  p95 against budget; the projection is not a promise), §6.2 T-14.
- Must not change: `qualify.js`, its seeds, the protocol, any production file, any offer (T23 does that).

## Scope

- **Create:** `H/tools/check-identity.cjs`, `H/evidence/T22b/` (`cells/`, `qualification.json`, `qualification.md`,
  `identity.txt`, `identity-merge.txt`, `runs.txt`, `report.md`), `docs/improve-generating/qualification-v5.md`.
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T22b/,docs/improve-generating/qualification-v5.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures generator/tests/qualify.js player generator/tests/artifacts/improve-generating-v5/manifests`
  → empty.

## Steps

1. `H/tools/check-identity.cjs --manifest=generator/tests/artifacts/improve-generating-v5/manifests/qualification.json`
   (file-only) computes `engine.sources`, `qualifierHash`, `attemptPolicy` and `ratingVersion` of the tree by the
   rules of T22a step 1 and compares them with the approved manifest's `identity`; it prints `IDENTITY MATCH
   sources=<16 hex> commit=<short HEAD>` (exit 0) or every field that differs (exit 1). Run it as the two invocations
   of the manifest family `Q-identity`, saved with `NORM` as `identity.txt` (before the first cell) and
   `identity-merge.txt` (before the merge). Commits made after `identity.sourceBaseCommit` (the manifest, its
   approval, documents) are allowed when the identity matches; they are
   listed in `report.md` (`git --no-pager log --oneline <sourceBaseCommit>..HEAD`). A mismatch (an engine, tool or
   policy change) stops the run.
2. For each cell family of the manifest, in its order, from `generator/`: its invocation, `Invoke-Dv3Node -Task
   'IG5-T22b-<variant>-<level>' -NodeArgs @('tests/qualify.js', '--variant=<variant>', '--level=<level>', '--jobs=4',
   '--quiet', '--json=tests/artifacts/improve-generating-v5/evidence/T22b/cells/<variant>-<level>.json')`. Before each,
   apply the qualification gate (Q-IG5-12; for this manifest only, in place of the per-family remainder of check-list
   4.5): unused allowances are pooled within the approved total; the remainder (the approved total minus every second
   already used, file-only invocations included) must cover the cell's full 540 s ceiling plus the bounds of the
   file-only invocations still to come (the second `Q-identity` run 60 s, `Q-merge` 300 s, `Q-verify` 60 s); if it
   does not, stop for an owner amendment. Every actual second is charged in `H/evidence/allowance.json` (a cell: the
   seconds of its lock line; a file-only invocation: its measured wall time); nothing is borrowed from another
   manifest. Every file-only invocation of the manifest runs with its bound as a deadline, from its `cwd` (its `argv`
   contain no spaces, which `Start-Process` would split): start it
   with `$p = Start-Process -FilePath node -ArgumentList <its argv> -NoNewWindow -PassThru -RedirectStandardOutput
   <out.txt> -RedirectStandardError <err.txt>` (then `$null = $p.Handle`, so that its exit code stays readable) and a
   `Stopwatch`, then `$p.WaitForExit(<bound> * 1000)`. On timeout, stop the owned descendant PIDs deepest-first and
   then `$p.Id` using `Stop-Process -Id … -Force` (the same owned-tree cleanup as `Invoke-Dv3Node`, the `finally` block
   of `generator/tests/artifacts/difficulty-v3/MS18c/invoke-dv3node.ps1`: `Get-CimInstance Win32_Process`, the tree by
   `ParentProcessId` from `$p.Id`, then `Stop-Process` from the last found to the first), record elapsed time and
   throw. On normal exit, require `$p.ExitCode -eq 0`; otherwise stop. Never rely on `$LASTEXITCODE` from
   `Start-Process`.
3. The merge family `Q-merge` (file-only): its `argv` exactly as listed, from `generator/`; the merged record's
   `engine.sources` must equal the manifest's `identity.engine.sources`, else stop. The measured ledgers are merged
   once, as they are: no re-merge against changed support lists, no rewrite of their identity.
4. `report.md`: every lock line, the merged summary per cell (hits, n, p95, budget, verdict), the identity of the
   merge (`engine.sources`, `engine.commits`, `ratingVersion`); `docs/improve-generating/qualification-v5.md`
   (English): the identity, the table of the nine cells of plan §3.1 (hits, p95 against budget, before in MS18c and
   now), the full verdict list, and the cells that changed verdict, with no publication claim.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| — | no new test | — | the merged record is the evidence |

## Documentation

`docs/improve-generating/qualification-v5.md` (step 4). No guide change (offers change only in T23).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --manifest=generator/tests/artifacts/improve-generating-v5/manifests/qualification.json` (family `Q-identity`, file-only; before the first cell and before the merge) | `Q:\git\sudoku` | `IDENTITY MATCH`, exit 0 | 1 min |
| the merge | generator | exit 0; 135 cells merged | 5 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before the first command if the manifest is not approved or `check-identity.cjs` does not print `IDENTITY MATCH`.
- Stop and report on any cell that fails (an exit other than 0) or reaches the 540 s kill (a killed invocation supplies
  no accepted complete result; any file it left behind is not merged), before any cell that the gate of step 2 does not
  cover (for an owner amendment), and on a file-only invocation past its deadline: no retry, no shortening, no
  relabelling. A cell that runs past its own bound but ends before 540 s: with the owner's answer Q-IG5-12 (a), it
  keeps its result, its whole time is charged and `report.md` lists it with its seconds and bound; with answer (b),
  stop and report at it.
- Stop at the end: the pack author derives `tasks/improve-generating-v5/T23-publication-table.md` and the owner
  accepts the offers before T23.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T22b-B01 | Each of the nine cells of §3.1 has measured hits and p95 against its budget | `qualification-v5.md` | `docs/improve-generating/qualification-v5.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T22b-T01 | One complete record of the unchanged protocol, merged once, with the identity the owner approved | `IDENTITY MATCH`; the merge output | `H/evidence/T22b/identity.txt`, `identity-merge.txt`, `qualification.json` |
| T22b-T02 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T22b/runs.txt` |

## Checklist

The developer confirms every item in the final report:

- [ ] Every step done; nothing outside the scope changed (guard command output)
- [ ] Tests added and green; the full gate green
- [ ] Documents updated (each language)
- [ ] File format checks pass
- [ ] Evidence files written
- [ ] Every AC row has its evidence

## Final report

The developer's reply: start and end times; files changed; gate results with numbers; each AC row with its
evidence; questions and rulings; deviations; named items for later.

## Execution log

Filled by the orchestrator, not by the developer.

| Field | Value |
|---|---|
| Start, end, duration | 2026-11-28 17:48 +07:00 → 19:25 +07:00, 1 h 37 min (developer reported 17:46:47–19:16:36; cells 17:48:47–about 19:12) |
| Waiting for rulings | none |
| Agent id, model | `b37f24ac-0c2a-4a2d-a560-d6cfc2fadcaa`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 76 calls; 7,627,751 input, 48,736 output, 7,466,413 cache-read |
| AI credits | 163.73 |
| Questions and rulings | none |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `Q-verify` (orchestrator, deadline 60 s, Start-Process wrapper) `IDENTITY MATCH sources=4400c6feff29f8f7 commit=709fe3f9`, exit 0, 0.585 s; merged totals 135 cells, 4,425 requests, 85 offered, 50 hidden, 49 stopped (9 request errors counted by the qualifier); SCOPE: only allowance.json outside the allowlist (charged per step 2); FMT ok |
| Commit | the commit "improve-generating-v5 T22b: Requalification run and merge" |
| Issues and named items | Allowance: 4,770.1 s of 11,558 (cells 4,768.1; identity 1.1; merge 0.3; verify 0.6); gate never refused (smallest remainder 6,789 s). Overruns kept under Q-IG5-12 a: mega16/expert 378 s of 210, flower/nightmare 326 s of 285. Six cells hidden to offered (mega16 N, sohei N 29.5/30 s, jigsaw9 N, samurai H2, greaterThan Normal, greaterThan Expert 38/40); none offered to hidden; Hell 1 hidden in all 15. Plan 3.1 cells still missing: greaterThan Nightmare 39.2 s of 10, Killer Hell 2 17.4 of 10, diagonalX Expert 11.5 of 10. Offers go to T23 (owner) |
