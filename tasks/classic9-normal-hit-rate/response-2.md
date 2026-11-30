# Response to review 2 (T06) — SA-Opus

- **Date / base:** 2026-11-30; `1d32d05c` (T05). Files changed: `T06-publish-gained-levels.md`, `check-list.md`,
  `docs/classic9-normal-hit-rate/plan.md`, `O/pr-screenshots.md` and the pre-check in `O/` (`O` is
  `docs/classic9-normal-hit-rate/evidence/sa-opus`). No production file, test, fixture or guide changed. Nothing is
  committed.
- **Summary:** every change of review 2 is applied; none is rejected. Two of them are applied with a precision, named
  below. The completeness check that T06-R1 called for found no other deterministic break. The option (a) package of
  Q-c9n-pub-1 is prepared, not applied: `O/pack-precheck/t06/option-a/`.

## 1. T06-R1 (§2): applied

| Item | Applied | Verification |
|---|---|---|
| Edit G2 (`wordoku.test.js:506-508`) | verbatim, after G1 | **Red without G2** (`O/pack-precheck/t06/manual-static.txt`): file-only evaluation with the other 54 edits in memory; the refused set `["hell1","hell2"]` against the test's `["normal","hell1","hell2"]` fails. **Green with G2**: 45 of 45 |
| 1, step 5 | verbatim | — |
| 2, Authority "Must not change" | yes, with a precision: "… and every manual test title except the Wordoku refusal title of G2 (the public per-level registrations follow the offers by themselves)" | the 17 registered titles are new tests, not renamed ones (`inventory-diff.txt`) |
| 3, Tests paragraph | yes, extended with the counts (13 per-level tests, 3 `CV3` tests of the sweep) and "No manual test runs in this task" | `inventory-diff.txt` |
| 4, Tests row | yes, with "established file-only … not by a run of the manual suite" | `manual-static.txt` |
| 5, the Wordoku hash `4449F5DD…2D52` | yes | Recomputed independently from the corrected task (apply, `NORM`, SHA-256): equal. `expected-hashes.txt` regenerated from the task's 55 edits: only this hash changes. `validate-task.txt`: 55 edits, 14 of 14 hashes |
| 6, 55 edits; evidence regenerated; run-2 historical | yes | `run-2.txt` is kept and labelled "the 54 edits before review 2; it predates G2; it did not execute the Wordoku refusal" (T06 Authority, PA-16). The G2 check is separate: `g2-check.txt` (the 55 edits through the lock, `manual-corpus` 53 of 53), `manual-static.txt` (file-only). `expected-hashes.ps1` now reads the task itself |
| 7, D14 wording | yes: plan D14, check-list D14, T06-T05 | — |

### Completeness: no other deterministic break

Every assertion of the eight manual suites that reads the offers and generates nothing was evaluated file-only by
`O/pack-precheck/t06/manual-static.cjs`, on the tree and with the 55 edits in memory: 45 of 45 both times. It covers:
- `difficulty:114` (order);
- `difficulty:300` (offers against the published page, 135 rows, on `qualification-expected.md`);
- `difficulty:540` (the floors of the 9x9 hybrids, now including diagonalX easy 34 and jigsaw9 expert 20);
- `variants` CV0 and CV7 for all 15 variants;
- `perf:51` (the table against the offers);
- the definition and refusal tests of jigsaw, wordoku (G2), extra-regions (per board), killer and greater-than.

The manual inventory (`--list-tests --manual`, file-only) goes from 1,051 to 1,067 tests: 17 added, 1 removed (the old
refusal title). The added tests are 13 per-level tests, 3 `CV3` tests of the `variants` sweep, and the renamed refusal.

## 2. Corrections pending the answer (§3): applied

| Item | Applied |
|---|---|
| 1, "Amendment status" | Yes, with a precision. The line says dispatch is blocked by Q-c9n-pub-1 and by SA-Astra's re-review of T06-R1 (repaired by G2, this response). The review's text said "blocked by T06-R1": the repair exists now, and the re-review is what remains |
| 2, "No owner question is open" | replaced verbatim (plus where Q-c9n-pub-1 was raised and posted) |
| 3, D12 (plan and check-list) | verbatim, with the three budgets named |
| 4, D13 | verbatim, plus a pointer to the prepared option (a) |
| 5, D14, §2, P5, N13 and their copies | Verbatim; N14 and the three-offer scope kept. **N13 is broadened** to all 17 tests that the publication registers: besides CV6, the per-level hit rates of Jigsaw and Wordoku (at least 18 of 20 exact) are unverified too |
| 6, the entry stop | T06 header "Depends on", its first stop point and the check-list index: the owner's answer to Q-c9n-pub-1 and the re-review of the concrete package. T06 now describes exactly one package, that of answer (b), until the answer. Option (a) is prepared separately, not as a conditional task |

## 3. Precision notes (§4): applied

- **Goal:** your sentence, plus an example: Wordoku now keeps Normal, the form's default level (`store.js:37`), instead
  of correcting it to Easy.
- **`page.txt`:** removed from Scope/Create.
- **Screenshots** (`O/pr-screenshots.md`):
  - Captures without a puzzle by default. A page without `seed` and without `auto=1` generates nothing
    (`app.js:1247-1250`), and the pool arms only after a generation (`cache.js:1464-1470`).
  - The seeded captures (S1, and the optional generated puzzles) run as one Node capture script per
    `Invoke-Dv3Node` call. The browser is a child of the script, inside the slot. This is stated as the orchestrator's
    work, outside D13 and the manifest. "No lock file" is not taking a slot.

## 4. Q-c9n-pub-1, option (a): prepared, not applied

The prepared package is in `O/pack-precheck/t06/option-a/`, with the exact changes to T06, the plan and the check-list
in `T06-option-a.md`.

**The family `MANUAL-T06`** of a separate amendment of `M`:
- It is built by `O/pack-tools/build-amendment-t06.cjs` with the rules of `build-manifest.cjs`. That file now
  exports them as `rules`; the approved manifest's families and totals rebuild unchanged (`main-unchanged.txt`).
- It has 7 locked invocations with a bound of 365 s. Their references add up to 101.3 s, from C = 1.252 (the largest
  ratio of the MANUAL-T03 seconds to the T04 means, rounded to three decimals; `calibration.txt` keeps the full
  precision) times the T04 means. Each bound covers C times the bootstrap p99.9.
- It selects the 17 registered tests. The per-level cases reuse the same 20 generated puzzles, so adding them does
  not add generation requests (69 in all; 60 for CV6 alone); they do add uniqueness solves, re-ratings and, for Jigsaw,
  collected-step soundness checks, which the calibrated references estimate (corrected in the second pass of review
  2). The narrower CV6-only variant is described (bound 222 s); it is not the selected package.

**Checks:**
- File-only preflight: 3, 4, 6, 1, 1, 1, 1 tests with the edits, none without them.
- The runner's dry run, and its refusal while `approval` is null.
- The gate on synthetic records: pass 0, `timing` 10, the Jigsaw hit rate `contract` 1 without an integrity problem,
  `availability` 10, an incomplete record integrity 1.
- Its three PowerShell blocks pass the block scan.

**Conditional empirical-resampling assessment** (`outcome-assessment.txt`; wording corrected in the second pass of
review 2). The fractions of surrogate resamples of the T04 requests that fail the CV6 statistic are about 0.89
(diagonalX easy), 1.00 (jigsaw9 expert) and 0.99 (wordoku normal); the binomial share holding the Jigsaw per-level rate
at the T04 rate is about 0.68. These fractions describe resampling the T04 requests under the script's assumptions,
not calibrated failure probabilities for the fixed manual seeds, trace/options and host conditions. They support
investigating the risk; they do not prove a future outcome or a bound, and 40 of 40 Wordoku hits does not establish a
probability of 1 for the distinct manual population. The actual tests decide their own results. Every failure then
gets its required disposition before acceptance: a correctness problem blocks, and a verified numerical failure gets
the owner's disposition (keep it failed, align the budget, or withdraw the level).

## 5. Disclosures

- My first bootstrap scripts used a linear congruential generator in floating point, whose products exceed 2^53 and
  lose bits. I replaced it with mulberry32 before using any number. Only the bootstrap lines changed (for example,
  the Wordoku CV6 probability is 0.986, the analytic value); the bounds and C did not.
- New lock runs: one, `S-AV14-opus-t06-g2-manual-corpus` (5.2 s, in `O/runs.txt`). Everything else in this round is
  file-only: the static check, the inventories, the preflight, the dry run, the gate simulation, the builders and the
  hashes.

## 6. Estimates and questions

- **T06 as in the pack (answer (b)):** 2 h of developer time; 0 min of machine time in `M`.
- **With answer (a):** 2.5 h of developer time; about 2 min in the amendment (bound 365 s).
- **Questions:** no new owner or supervisor question. When relaying Q-c9n-pub-1, the orchestrator may state the
  priced numbers of (a): 7 invocations, 365 s, with the CV6-only variant at 222 s. An answer (a) that names them can
  serve as the approval of the amendment (`T06-option-a.md` 1.2).

## 7. After the owner's answer (a), 2026-11-30 09:57 +07:00

The owner answered "Q-c9n-pub-1 a" (Discord message 1576794152044208269). The question message included the priced
package (7 invocations, bound 365 s; the orchestrator's addendum, message 1576791177578029100), so the answer also
approves the amendment. Applied:

- **`MA`:** built at `docs/classic9-normal-hit-rate/manifest/amendment-t06/` by `O/pack-tools/build-amendment-t06.cjs`
  (`json sha256 ef33933b…`, byte-equal to the draft, `approval: null`). The orchestrator records the approval with
  `O/pack-precheck/t06/option-a/record-approval.ps1`, tested on a copy with the runner's own rule
  (`approval-check.txt`).
- **T06:** section 1.3 of `T06-option-a.md`.
  - New steps 10 to 12: the preflight, the locked loop of `MANUAL-T06` and the outcomes with SP-2. Old steps 10 to 14
    become 13 to 17.
  - New rows: Scope, Tests, Commands, Stop points, T06-T06.
  - Estimate: 2.5 h of developer time; about 2 min in `MA`, bound 365 s.
  - Additions found while applying (`T06-option-a.md` 1.8): step 15 expects the ledger as a 15th changed file;
    T06-T02 names the ledger and `MA`; the Authority notes that the gate classes the per-level hit-rate assertion as
    `contract`.
- **Plan:**
  - the 5.1 row Q-c9n-pub-1 and the "Owner answers" line;
  - the "Amendment status" line;
  - D13 and D14, §2, P5 and N13 with the (a) text;
  - the new acceptance criterion T12;
  - the references.
- **Check-list:**
  - the header, `MA` and the index;
  - the traceability rows, including T12 and the T11 step numbers;
  - 4.3 (record the approval, commit `MA`) and 4.4 (`MA` allowed);
  - 4.7 (`MA`, the option-(a) folder);
  - the register row Q-c9n-pub-1, D13 and D14;
  - PA-16 (steps 1, 9 and 14) and the new PA-17 (the loop policy of `MANUAL-T06`);
  - N13.
- **Checks:**
  - `validate-task.txt`: 55 edits, 14 of 14 hashes; its step markers follow the renumbering.
  - `option-a/t06-loop-sim.txt`: `LOOP SIMULATION PASS`. Step 10 is real and file-only; steps 11 and 12 use the real
    runner and gate with fake commands. Scenarios: pass; mixed, where the loop goes on after a `contract` result;
    stop, on an integrity problem.
  - The block scan: 0 problems.
  - `FMT`.

No production file changed; no new lock run in this step.

## 8. Review 2, second pass: A1 applied, A2 resolved, precision notes applied

Nothing is rejected.

**A1, the controller of `MANUAL-T06` (T06 step 11).** Applied verbatim:
- the opening paragraph;
- the loop guard:
  - only the gate exits 0, 1 and 10 continue;
  - the validation record must be readable and its `exit` must equal the process exit;
  - an integrity problem stops;
  - any other exit, an unreadable or mismatched record, or a runner stop is SP-1; no retry;
- the note that `MANUAL LOOP COMPLETE` means collection, not a pass, with the continuation rule after SP-1 (unused
  invocations only, never from invocation 1, no overwrite);
- the acceptance rule in the dispositions of step 12 and in T06-T06: correctness, soundness, uniqueness, skipped-case
  and integrity problems block acceptance; an ambiguous I5 failure first needs the pack author's classification
  ruling; only a verified numerical failure may get the owner's disposition, never a correctness violation as an N13
  item.

The same rule is applied to:
- the SP-1 bullet;
- check-list PA-17, T12 and the register and traceability rows;
- plan 5.1 (Q-c9n-pub-1), §2, D14, T12, P5 and N13.

There, "every failure gets the owner's disposition" becomes "every failure returns for its required disposition".
Step 12 now runs only after `MANUAL LOOP COMPLETE`. The prepared reference `T06-option-a.md` 1.3 carries the applied
text of steps 11 and 12 (1.8 records the change).

**The controller test** (`O/pack-precheck/t06/option-a/t06-loop-sim.txt`, `LOOP SIMULATION PASS`): T06's own blocks
of steps 10, 11 and 12, each run in a fresh process from `Q:\git`. Step 10 is real and file-only (3, 4, 6, 1, 1, 1,
1). Steps 11 and 12 use the real runner and the real gate, the fake child and the fake lock helper. Ten scenarios:
- **Collected over all seven, then SP-2:**
  - pass: gates 0 x 7, `not passed: 0`;
  - timing: 10, 10, 10, 0, 0, 0, 0; 3;
  - a genuine I1 failure (not unique): 0, 1, 0, 0, 0, 0, 0; 1;
  - a skipped case: 0, 0, 1, 0, 0, 0, 0; 1;
  - mixed: 10, 1, 10, 0, 10, 0, 0; 5.
- **Stopped at SP-1, the next invocation never started:**
  - an incomplete record: integrity, at invocation 3;
  - a mismatched receipt: at 2;
  - the gate exit 3 with a readable record: at 2;
  - an unreadable record: at 2;
  - the gate exit 2: at 2.

The exit and record faults come from `option-a/fake-gate.cjs`, which wraps the real gate. No puzzle, no timing, no
lock.

**A2.** It was resolved in the applied task. Its remaining wording note is applied: plan T11 names the Wordoku refusal
assertion and title (G2). The T06 Tests paragraph and the Wordoku refusal row take the review's wording; the row names
its run evidence, `manual/wordoku-refusal.json` and its validation record.

**Pricing and interpretation notes.**
1. "Cost nothing more than CV6 alone" is replaced everywhere (`T06-option-a.md` 1.1 and 1.6, PA-17, §4 above) by
   the review's text: the same 20 puzzles, no extra generation request, but extra solves, re-ratings and soundness
   checks. There are 69 generation requests in all, 60 for CV6 alone.
2. The assessment is renamed "conditional empirical-resampling assessment", with "fraction of surrogate resamples
   failing the statistic". The conclusion is replaced by the review's text in `T06-option-a.md` 1.7, §4 above and
   check-list 4.7. `outcome-assessment.cjs` prints that wording; its numbers are unchanged.
3. C is described as the ratio rounded to three decimals, which explains the Jigsaw reference 73.168 s against
   73.157 s: in `T06-option-a.md` 1.1, PA-17, 4.7 and the builder's header comment. A rebuild after that comment is
   byte-equal to `MA` (`ef33933b…`).
4. No substitution: the narrower variant is marked "not selected" and is never substituted; no selector is added.

**Checks:**
- `validate-task.txt`: 55 edits, 14 of 14 hashes.
- The block scan: 0 problems.
- `FMT`.

No production file, manifest price, selector or approval changed; no lock run.
