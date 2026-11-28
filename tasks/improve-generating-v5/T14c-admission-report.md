# T14c: Admission report

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.3 (admission profile), §2.2 (by admission only), §5.3 TD-3 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T14b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 2 h, machine none (file-only; ends with a stop for the SAs' admission rulings) |

## Goal

Turn the profile of T14b into one table per conditional item: its measured eligible share on every cell that still
fails its budget, the screening bound that share allows, and a proposed verdict, so that the SAs rule on numbers.
Nothing is built and nothing in either app changes.

## Authority and fixed points

- Plan §4.3 "Admission profile (T14)": a conditional item is admitted only if `1 / (1 - f + f/s + u)` can reach its
  threshold on a cell that still fails its budget; the report names each item and its numbers. TD-3.
- Pack-author rulings (review 1, finding 12, and its re-check R7): `f` is the share of the item's own mechanism
  (T14b step 2), never a whole finder or stage share (those are context); `s = Infinity` and `u = 0.02` are
  **screening assumptions**: the bound `1 / (1 - f + 0.02)` can nominate a separately priced pilot, never establish
  an achieved gain. Cells: the twelve cells of `profile.json`; a cell **fails** when its p95-rank request's `wallMs`
  in the profile exceeds the cell's `budget`, **passes** when it does not, and is **unknown** when that request is
  missing or not `ok`. An item is **unmeasured** on a request when its timer is absent from the line (an absent
  timer, an optional anchor that was not present, an error row), never zero. The proposed verdicts are exactly:
  `pilot needed` (the bound reaches 1.15 on at least one failing cell where the item is measured);
  `not built: insufficient admission evidence` (no reaching cell, and some cell is unknown or the item is
  unmeasured on some failing cell); `not built: cannot reach the gate` (every cell known, at least one failing, the
  item measured on every failing cell and the bound below 1.15 on each; for K2, whose `f` is a micro-benchmark
  estimate and not a certified upper bound, the verdict reads `not built: cannot reach the gate (estimate only)`);
  `not built: no cell still fails` (every cell known and none failing). `admitted` needs a pilot's measured gain and
  overhead and is never proposed here. Later work, a pool after B1 in particular, rechecks admission on its own
  source.
- Must not change: any production file, test or fixture, the manifests, the T14b evidence.

## Scope

- **Create:** `H/tools/admission-report.cjs`, `H/evidence/T14c/` (`report.md`, `report.json`).
- **Change:** `H/selftest.cjs` (part `h`), `docs/improve-generating/harness.md` (section "Admission report").
- **Allowlist** (`SCOPE`): `generator/tests/artifacts/improve-generating-v5/tools/admission-report.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T14c/,docs/improve-generating/harness.md`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/evidence/T14b generator/tests/artifacts/improve-generating-v5/lib`
  → empty.

## Steps

1. `H/tools/admission-report.cjs --in=<dir> --out=<dir>` (file-only): reads every `profile-*.jsonl` of `--in` and
   `H/manifests/profile.json`. Before reporting it validates the lines: one `identity` (`commit`, `combined`,
   `patchSha`) shared by every line, `patchSha` equal to the SHA-256 of `JSON.stringify(PATCHES)` of
   `H/lib/profile-patches.cjs`, no request key twice and none outside `profile.json`; a failure prints `PROFILE
   INVALID <reason>` and exits 1 (no report). A request of `profile.json` without a line, or with `outcome` other
   than `'ok'`, is listed with its error and gives no share. Per request, the shares (fractions of `wallMs`):
   `N5.construction`, `N5.adjacency`, `N5.searchOnly` = (`N5.search` - `N5.adjacency`); `N5a.capped`; `N7.pool`;
   `N8.keeperInBand`; `N1b.coverEmpty`; `N4b.reusable` (and `N4b.afterIncomplete` and `N4.reuse` as context);
   `K2` = 2 x (`K2.dfsCopy.cells` + `K2.clone.cells`) x `k2UnitMs` / 100,000 / `cellCount` / `wallMs` (two arrays
   per copy; the micro-benchmark estimate, labelled so); `S5a` = the milliseconds from the first `attemptStarts.t`
   to the start of attempt `attempts` divided by `wallMs`, for an exact result only (else unmeasured). A share
   whose timer is absent is unmeasured, not 0. The broad finder and step shares follow as context (the ten largest
   finders by `ms`).
2. Per item (N5 with its three parts and their sum, N5a, N7, S5a, N8, K2, N1b, N4b): the status of each of the
   twelve cells (fails, passes, unknown), and for each failing cell `f` = the item's share on the cell's p95-rank
   request (or unmeasured), `bound = 1 / (1 - f + 0.02)` (three decimals) and `reaches = bound >= 1.15`; then the
   proposed verdict of the Authority rule, with the cells and requests that make the evidence insufficient.
3. `report.md`: a section per item (cells, `f`, `bound`, `reaches`, the proposed verdict, the anchor that measured
   it, the missing data), the context table, the failing and unknown cells with `wallMs` and `budget`, the statement
   that a bound nominates a pilot and is no measured gain, and the closing request "SAs: rule each item `not built`,
   `pilot needed` or `admitted` (with the pilot's evidence)". `report.json`: the same numbers.
4. `H/selftest.cjs --part=h` (file-only): `bound` (`f` 0.5 gives 1.923; `f` 0.1 gives 1.087 and `reaches` false);
   `verdict classes` (built-in lines: bound 1.923 on one measured failing cell gives `pilot needed`; bound 1.087 on
   every failing cell with all cells known gives `not built: cannot reach the gate`, and the same for K2 gives `not
   built: cannot reach the gate (estimate only)`; all cells passing gives `not built: no cell still fails`; no line
   ever gives `admitted`); `missing p95 row` (one cell's p95 request absent: that cell is unknown and an item
   without a reaching cell gets `not built: insufficient admission evidence`, never `cannot reach` or `no cell still
   fails`); `unmeasured timer` (a failing cell whose line lacks the item's timer: `insufficient admission
   evidence`, and the share is never 0); `invalid profile` (two lines with different `combined`, and a duplicate
   key: `PROFILE INVALID`, exit 1); `failing cell` (a p95 request at `wallMs` equal to its budget does not fail,
   one above does). It prints `selftest h ok`.
5. Run: `node generator/tests/artifacts/improve-generating-v5/tools/admission-report.cjs
   --in=generator/tests/artifacts/improve-generating-v5/evidence/T14b
   --out=generator/tests/artifacts/improve-generating-v5/evidence/T14c` (family `REPORT-T14c`, file-only).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `H/selftest.cjs --part=h` | `bound` | `f` 0.5 and 0.1 | 1.923 and 1.087 (`reaches` false) |
| same | `verdict classes` | built-in lines | `pilot needed`; `not built: cannot reach the gate` (and its K2 form); `not built: no cell still fails`; never `admitted` |
| same | `missing p95 row` | one cell's p95 request absent | that cell unknown; `not built: insufficient admission evidence` |
| same | `unmeasured timer` | a failing cell whose line lacks the item's timer | `not built: insufficient admission evidence`; no share of 0 |
| same | `invalid profile` | two identities; a duplicate key | `PROFILE INVALID`, exit 1 |
| same | `failing cell` | `wallMs` equal to and above the budget | does not fail; fails |

## Documentation

`docs/improve-generating/harness.md`, section "Admission report": the shares, the screening bound and its
assumptions, the verdict classes. No guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=h` (`SELFTEST-T14c`, file-only) | `Q:\git\sudoku` | `selftest h ok` | 2 min |
| the command of step 5 | `Q:\git\sudoku` | `report.md` and `report.json` written (`PROFILE INVALID`: stop) | 2 min |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop if the report tool prints `PROFILE INVALID` (report the reason; never edit the T14b evidence).
- **Stop at the end** with `report.md` for the SAs' rulings; an item ruled `pilot needed` or `admitted` becomes its
  own costed task outside this pack (plan §8.1 phase 4), a pool item also needs the owner's gates (plan O-1).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14c-B01 | Every conditional item has a proposed verdict on its own measured mechanism, or is marked as lacking evidence; no verdict rests on missing data | `report.md` lists the eight items | `H/evidence/T14c/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14c-T01 | The bound, the cell statuses, the evidence rules (unknown cells and unmeasured timers are insufficient evidence, never zero) and the four verdict classes follow the Authority rulings; the profile is validated before any report | `selftest --part=h` | `H/evidence/T14c/selftest.txt` |
| T14c-T02 | No locked command; nothing outside the scope changed | `SCOPE`, the frozen guard | `H/evidence/T14c/scope.txt` |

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
| Start, end, duration | 2026-11-28 09:07 to 09:30 +07:00, 23 min (developer's own: 09:05:45 to 09:13) |
| Waiting for rulings | about 15 min (joint SA rulings: draft, review, revision, accept) |
| Agent id, model | `38fd4ee3-39da-469a-9840-a2927f6fa2a8`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 37 calls; 4,638,853 input, 59,622 output, 4,490,516 cache-read |
| AI credits | 141.61 |
| Questions and rulings | No `QUESTION:`; five open points for the SAs. Joint SA rulings in `T14c-admission-rulings.md` (`61c9f699`; SA-Opus draft, SA-Astra review with six findings, all taken, accept): none admitted; pilot needed for N5, N1b, N8 (versioned), N7, S5a; not built N5a, K2, N4b; O-1 not triggered; phase 2 proceeds; owner question Q-IG5-10 (pilots in this feature or later; SAs recommend (b)), needed before T22 |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 8 paths`; `VERIFY-T14c-SELFTEST-T14c` `selftest h ok`; no locked command; FMT ok |
| Commit | the commit "improve-generating-v5 T14c: Admission report" |
| Issues and named items | Q-IG5-10 open (blocks T22 only). Report tool run three times (two development runs while fixing its layout); `report.md` has the final report appended by hand |
