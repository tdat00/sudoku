# Task-pack review 2 — T06 publication — SA-Astra

- **Date / base:** 2026-11-30; `1d32d05cddddf0e591ea44a9bc957a06d7f081ab` (T05).
- **First-pass verdict:** **not accepted yet**. T06-R1 is a deterministic test regression. Q-c9n-pub-1 is an owner decision
  about the proposed validation deferral, before T06 is dispatched.
- **Scope:** the plan amendment, check-list changes, T06, its support checker and retained pre-checks. Production,
  tests, guides and the other architect's files were read-only. This review is the only file I wrote.
- **Labels:** **[V]** verified in source, accepted records or a file-only check; **[A]** an assessment, estimate or
  proposed disposition. `O` means `docs/classic9-normal-hit-rate/evidence/sa-opus`.

## 1. Checks completed and points accepted

**[V] The publication decision is clear.** N4 authorizes the three additions and the later push/PR, not a merge.
The offered set in the accepted T04 record is 88 cells, with no lost offer: diagonalX/easy, jigsaw9/expert and
wordoku/normal are the three additions. That decision is not being reopened by this review.

**[V] The target rule and its arithmetic are correct.** They follow the publication mechanism of
`tasks/improve-generating-v5/T23-publication.md:18-25` and `T23-publication-table.md` §2, not a new GP measurement:

| Cell | Raw T04 q, ms | Previous level's target | ceil(3q) | Board budget | New target |
|---|---:|---:|---:|---:|---:|
| diagonalX/easy | 728.2621 | 80 | 2,185 | 10,000 | 2,185 |
| jigsaw9/expert | 9,088.2879 | 900 | 27,265 | 10,000 | 10,000 |
| wordoku/normal | 945.8374 | 2,921 | 2,838 | 10,000 | 2,921 |

In particular, **10,000 ms is the correct capped Jigsaw target**. It is not 27,265 ms and does not promise a
threefold measured margin. Keeping diagonalX Normal at 200 ms, below the new Easy target, also follows the explicit
no-cascade rule. The 85 existing targets remain unchanged.

**[V] The extra-regions split is correct.** The private `LEVELS` has only its declaration and its use by
`definition` (`extra-regions.js:27-28,160-181`). Both factory calls supply the existing ids. The per-id lookup
preserves Hyper's six levels and gives Diagonal X seven; model construction, options and clue-floor scales do not
change. The analogous manual `PUBLISHED` split and E3-E6 correctly update the registry/list comparisons.

**[V] Exactness of the proposed edits is established, but not their completeness.**

- Applied all **54 literal edits**, each exactly once, to strings in memory; replaced the table using the same
  boundaries as step 7; normalized those strings as the task requires.
- All **14 hashes** equal step 8's values; the published page has **352 lines**; the resulting JavaScript parses
  and changed engine text respects the 110-column rule. No source was written.
- T06's **seven PowerShell blocks** parse, set their own error policy and working directory, and have no
  unassigned non-automatic variables.
- Ran the file-only support checker against the current tree: the expected three differences, exit 1.
- Read the actual quick-set JSON, not only the console summary: both pre-check runs are complete and
  source-stable, with 4,953 Generator and 3,014 Player tests and no skips. Run 1 has the six stated failures; run 2
  has none. Those suites do **not** execute the Wordoku refusal assertion identified in T06-R1.

**[V] The EN/VI numerical updates agree with T04.** The record has 4,462 requests, 88 offered cells, 47 hidden and
zero invalid puzzles. Exactly 52 offered cells have p95 below one second. The revised slowest-level list, including
Jigsaw Expert, and its rounded times agree in both languages and with the raw record. Historical MS18c sections
are explicitly distinguished from the current offered set.

**[A] The task is otherwise a coherent publication-sized change.** Approximately two developer hours, unchanged
quick counts, no generator-version bump and no regression/replay fixture refresh are reasonable for the specified
support-only production diff. The additional validation cost, if chosen in Q-c9n-pub-1, must be priced separately.

### Traceability and acceptance

| Amendment | Route | Review |
|---|---|---|
| §2 publication, §5.1 N4 | T06 steps 2, 6, 7, 9; push/PR afterwards by the orchestrator | complete |
| D11 | edits D1-D4, E7-E13, J4-J9; T06-T01 | correct arithmetic and independent target pins |
| D12 | unchanged budgets, J10/K1/L1, N13 | preserve the budgets; disposition needs Q-c9n-pub-1 |
| D13/D14 | file-only/quick package; edits F1/G1/H1/H2 | incomplete refusal contract (R1); deferral needs the owner |
| B6 | before/after support check, help suites, EN/VI guides; PR screenshots outside T06 | verifiable; distinguish task and orchestrator evidence |
| T11 | 14-file hashes, scope/frozen guards, both quick sets, separate identities | concrete commands and expected values |
| P5 | T05 -> accepted/committed amendment -> T06 -> push/PR, no merge | correct order, after the two blockers below are resolved |
| N13/N14 | named items and guide contrasts; frozen manual perf smoke selection | N14 is explicitly deferred; N13's new validation risk needs a decision |

The AC rows have identifiable commands or observations. However, the current T06-T05 and the promise of unchanged
manual contracts cannot be accepted while G1 leaves a contradictory assertion in the same file.

## 2. T06-R1 — Publishing Wordoku Normal breaks its existing refusal test

**[V]** At `generator/tests/manual/wordoku.test.js:506-508`:

```js
    it('refuses every level that the final qualification does not offer: normal, hell1 and hell2', function () {
      var refused = SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; });
      expect(refused).toEqual(['normal', 'hell1', 'hell2']);
```

T06 G1 adds `normal` to `PUBLISHED`, but does not update this assertion. The actual complement becomes
`['hell1', 'hell2']`; the expected array still contains `normal`. This fails deterministically **before** the
pipeline calls, independent of seeds, timing or N13.

The file-only comparison of the task's resulting text confirmed:

```text
actual after G1: ["hell1","hell2"]
unchanged assertion: ["normal","hell1","hell2"]
matches: false
```

The current hash pin faithfully pins that broken test. Green quick suites cannot waive it.

### Exact addition to T06

After G1, add **Edit G2 — `generator/tests/manual/wordoku.test.js`**, replacing the three lines above exactly once
with:

```js
    it('refuses every level that the final qualification does not offer: hell1 and hell2', function () {
      var refused = SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; });
      expect(refused).toEqual(['hell1', 'hell2']);
```

Keep the following loop and its `difficulty.unsupportedLevel` assertions unchanged. This corrects the expected
refused set to the approved publication; it does not weaken a threshold or remove a test.

### Exact associated task/plan corrections

1. **T06 step 5:** replace `G1 (wordoku.test.js)` with `G1 and G2 (wordoku.test.js: the published list and the
   directly coupled refusal assertion/title)`.
2. **T06 Authority, fixed manual contents:** replace

   > every `BUDGET_MS`, title, threshold, seed or population of a manual suite

   with:

   > every `BUDGET_MS`, threshold, seed formula and fixed diagnostic corpus of a manual suite, and every manual
   > test title except the explicitly named Wordoku refusal title in G2

   The public per-level registrations intentionally expand with the offers; the fixed diagnostic ladders, indexes,
   seed formulas and per-level counts do not.
3. **T06 Tests, opening paragraph:** replace

   > No test is added or removed; one test is renamed (the performance table of `manual-corpus.test.js`), so the
   > quick counts stay 4,953 and 3,014.

   with:

   > No quick test is added or removed; the performance-table test is renamed, so the quick counts stay 4,953 and
   > 3,014. Existing manual per-level templates register the three newly offered levels. The Wordoku refusal test
   > is renamed and its expected refused set becomes `hell1, hell2` (G2); its rejection checks remain.

4. **T06 Tests table:** add:

   | Test file | Case name | Input | Expected |
   |---|---|---|---|
   | `generator/tests/manual/wordoku.test.js` | `refuses every level that the final qualification does not offer: hell1 and hell2` | global ladder minus the new `PUBLISHED` | exactly `['hell1', 'hell2']`; the existing loop checks `difficulty.unsupportedLevel` for both |

   A file-only check can establish this set equality without running a manual corpus. Do not claim that such a
   check executes the whole manual suite.
5. **T06 step 8, Wordoku manual hash:** replace
   `B32B242B14279224E1494A4E914A48D231B77D2C6FA3E5635C45F15F29F36586`
   with **`4449F5DD81DD2FA761D7D1910563830FD8E4888A78AEB7048DF855B96A752D52`**.
   **[V]** This is the normalized hash after exactly G2 above; the other 13 hashes and the engine publication
   fingerprint are unaffected.
6. **Current pre-check claims / PA-16:** the task now has **55 edits in 14 files**. Regenerate the current
   expected-hash/validation evidence from the corrected task. Preserve the existing run-2 record as historical;
   distinguish its 54-edit quick result from the additional G2 check instead of claiming it executed the amended
   refusal body.
7. **Plan D14, check-list D14 and T06-T05:** wherever they describe only the manual suites' “published lists”,
   include **“published lists and the directly coupled Wordoku refusal assertion/title (G2)”**. Execution of those
   suites is governed by Q-c9n-pub-1, not decided by this correction.

## 3. Q-c9n-pub-1 — Owner: validate the new CV6 checks now, or explicitly defer them?

**Addressee:** owner, through the orchestrator.
**Raised by:** SA-Astra, 2026-11-30.
**Decision needed:** before dispatching T06, choose whether to check the three newly active CV6 contracts before
acceptance, or knowingly accept the proposed N13 deferral.

### Why ask before T06?

**[V]** N4 settles **which offers to publish**. The amendment additionally makes a validation/risk decision:
D12-D14 and P5 say the newly active manual checks are never run in this feature, despite the evidence below.

**[V]** The prior owner decision recorded by `2b5bc354` and `DEVELOPERGUIDE.md:1454-1473` was specific: seven
checks had actually failed, and the owner approved their budget updates. The guide forbids silently aligning,
skipping, renaming or calling a failed numerical result a pass. It supports **keeping the budgets unchanged**;
it is not a blanket advance acceptance of new failures or a requirement to postpone this risk question until an
unscheduled later campaign.

**[A]** The publication scope should remain approved, but the new validation deferral should not be recorded as
an already-settled SA-only decision. Ask about that deferral now. A PR without merging is not itself a disposition
of the test risk.

### Evidence and limits of the prediction

| Cell | T04 p95 (4 workers), ms | Retained CV6 base, ms | Effective limit at default factor 2, ms | Other retained serial evidence |
|---|---:|---:|---:|---|
| diagonalX/easy | 728.2621 | 200 | 400 | H520 p95 713 ms, 20 pinned inputs |
| jigsaw9/expert | 9,088.2879 | 900 | 1,800 | not in the H520 pin list |
| wordoku/normal | 945.8374 | 250 | 500 | H520 p95 779 ms, 20 pinned inputs |

**[V]** Sources:

- T04's accepted `qualification.json`, the three cells' `summary`, `budget`, `requests` and `machine.jobs`.
- `generator/tests/manual/extra-regions.test.js:27-29,184-208,580-583`;
  `jigsaw.test.js:22-24,803-819,900-904`; `wordoku.test.js:25-33,115-134,820-824`.
- `core/tests/harness.js:28-42,689`: factor 2 by default, 3 with `CI`, or the explicit `SG_TIME_FACTOR`.
- `evidence/T02b/h520/diagonalX-easy.json` and `wordoku-normal.json`: nearest-rank p95 of their twenty `ms`
  values. Their seeds are
  `1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765,10946`.

**[A] These are strong risk indicators, not three measured CV6 failures.** The actual manual populations are
different: diagonalX Easy seeds 10100-10119, Jigsaw Expert 1100-1119, Wordoku Normal 300-319, twenty each.
Extra-regions and Wordoku use summary traces; Wordoku cycles diagonal/row/column placements. Qualification uses
four workers and its own inputs. The H520 population is serial but also not the manual population. Neither those
records nor the new GP targets replace an execution of the named CV6 assertions.

### Options and consequences

- **(a) Targeted validation before T06 acceptance — recommended.** Keep all three offers and all current budgets.
  The pack author prices three existing CV6 selectors (one per cell, twenty requests each), with file-only
  selector preflight and one bounded locked invocation each, after the publication edits and before acceptance.
  The owner approves the manifest amendment before those runs. Preserve every outcome; an actual failure returns
  for its required disposition, never an automatic budget increase. No full heavy suite or GP campaign is implied.
  **Cost [A]:** the T04 per-request means times twenty sum to approximately **70 s** of generation as a rough
  reference, plus loading/checks/waits; different inputs, options and scheduling mean this is not a forecast or
  guarantee. The author must supply the actual priced bounds, each below 540 s. This adds work and may delay T06
  if a check fails.
- **(b) Publish now with explicit N13 deferral.** Keep the proposed quick/file-only package, the three old CV6
  budgets and their truthful contrast documentation. The owner explicitly accepts proceeding without those three
  checks, with the possible future failures tracked in N13. No new generation allowance is needed for T06.
  This does not make an unrun test pass, authorize retuning, or waive any later actual failure.
- **(c) Defer T06 pending separate performance work.** No new exposure or measurement now; the publication/PR
  sequence waits for that work and its approval. This changes the timing/priority of the already-approved N4 scope,
  so only the owner can select it.

**What is blocked:** T06 dispatch and final acceptance of its amendment's validation package. T01-T05 and their
completed results are unaffected. T06-R1 must be repaired under every option. Push/PR remain the orchestrator's
work; none of these options authorizes a merge.

**Recommendation:** (a), given the retained serial evidence as well as the qualification figures. If the owner
chooses (b), the explicit decision is sufficient to settle this review's risk objection; do not infer it from N4.

**Vietnamese message (six lines):**

> Q-c9n-pub-1: N4 đã duyệt mở ba mức; còn cách kiểm tra CV6 trước khi chấp nhận T06.
> Ngưỡng thực tế mặc định là 400 / 1.800 / 500 ms (Diagonal X Dễ / Jigsaw Chuyên gia / Wordoku Trung bình). Dữ liệu hiện có cho thấy rủi ro FAIL, nhưng chưa chạy đúng ba bài này.
> (a, khuyến nghị) Chạy riêng ba bài CV6 theo manifest bổ sung được duyệt trước; tham chiếu thô khoảng 70 giây tạo đề, chưa tính tải/chờ và không phải cam kết. Giữ nguyên ngưỡng, có lỗi thì xin quyết định.
> (b) Mở ngay, giữ ngưỡng và ghi rõ N13 chưa đo; chủ sở hữu chấp nhận hoãn kiểm tra, không coi bài chưa chạy là đạt.
> (c) Hoãn T06 để xử lý hiệu năng riêng.
> Nhánh/PR vẫn không merge; lỗi test chắc chắn T06-R1 phải sửa dù chọn phương án nào.

**Answer (owner, date):**

### Exact amendment/dispatch corrections while the answer is pending

1. In `plan.md`, after the dated amendment paragraph, add:

   > **Amendment status:** Draft for T06 validation; dispatch is blocked by T06-R1 and Q-c9n-pub-1 in
   > `tasks/classic9-normal-hit-rate/review-2.md`. The completed T01-T05 plan remains Final.

2. Replace the amendment's `No owner question is open.` with:

   > N4's offered-set decision is settled. Q-c9n-pub-1, concerning T06's validation package, is open.

3. Replace the decision text of **D12** (and its check-list copy) with:

   > Retained manual budgets stay unchanged unless the owner later authorizes a change on evidence. N13 is an
   > unverified CV6 risk, not a measured failure. Whether to validate it before T06 acceptance or defer it is the
   > owner's Q-c9n-pub-1 decision; the 2026-11-29 decision is a precedent, not an advance waiver.

4. Replace the unconditional **D13** decision with:

   > No recorder refresh is required by the support-only production diff. T06's timing-validation package and any
   > corresponding manifest amendment are pending Q-c9n-pub-1. Validation limited to quick suites and file-only
   > checks is option (b), not yet the recorded decision.

5. In **D14**, §2 publication, **P5**, **N13** and their check-list copies, replace the unconditional
   “edit only / never run / after the next heavy run” disposition with:

   > Manual execution and the N13 disposition are pending Q-c9n-pub-1; no new run is authorized meanwhile.

   Preserve N14's unchanged smoke substitution and the approved three-offer scope.
6. Add `the owner's Q-c9n-pub-1 ruling and the re-reviewed concrete validation package` to T06's dependency/entry
   stop. After the answer, the author issues one concrete task, updates its estimate/allowlist/commands/AC rows
   where necessary, and records the decision. Do not dispatch a conditional task that leaves the developer to
   choose the validation package.

## 4. Precision notes, not additional T06 blockers

- **Generation wording:** in T06 Goal, replace `Nothing that the generator produces changes` with
  `The generation algorithm for an already accepted explicit variant/level/seed/options request does not change;
  the accepted levels and the UI's corrections/defaults change as intended by publication`. Newly accepted
  requests and previously corrected URLs are user-visible changes; the unchanged-fixture statement can remain.
- **Unused evidence name:** remove `page.txt` from Scope/Create. No supplied command writes it; the report already
  retains the table-block line and `hashes.txt` verifies the published page bytes.
- **Orchestrator boundary:** screenshots are outside T06. `O/pr-screenshots.md` says its seeded pages auto-generate
  about twelve puzzles. D13's T06 file-only exception is not authorization for that work, and checking for absent
  lock files is not acquiring a slot. The orchestrator must arrange the applicable bounded admission/lock before
  seeded captures, or use non-generating form/help captures where suitable. No screenshot was taken in this review.

## 5. Evidence index and review method

- Base and provenance: `git rev-parse --short HEAD`; `git diff --unified=1 -- docs/classic9-normal-hit-rate/plan.md`;
  `git diff --unified=0 -- tasks/classic9-normal-hit-rate/check-list.md`; `git show --format=fuller --stat 2b5bc354`.
- File-only support check, from `Q:\git\sudoku`:
  `node docs\classic9-normal-hit-rate\evidence\sa-opus\pack-tools\check-support.cjs --record=docs\classic9-normal-hit-rate\evidence\T04\qualification.json`.
  Result: the three differences above, exit 1.
- Current pre-checks: `O/pack-precheck/t06/run-1/`, `run-2/` (all nine JSON records per run),
  `validate-task.txt`, `expected-hashes.txt`, `qualification-expected.md`.
- Independent static verification used `node -` on an inline script: read T06's edit pairs, apply to strings,
  splice the accepted table rows, normalize, hash, and compile JavaScript without executing it; compare the
  Wordoku arrays and compute the proposed G2 hash. PowerShell's parser checked the seven task blocks without
  executing them.
- Qualification and retained serial data were read directly; no new puzzle, rating, heavy test, GP, qualifier,
  recorder or timing campaign was run. No production, test, guide, plan or tool file was modified.

## Second pass

**2026-11-30, SA-Astra.** The owner has now selected **(a)** and approved the seven invocations / 365-second
amendment: Discord **1576794152044208269**, 09:57 +07:00, `Q-c9n-pub-1 a`, replying to the message that explicitly
named those numbers. **The answer is accepted; no follow-up owner question is needed for that approval.**

The repaired **(b)** candidate was technically acceptable, subject to the deferral decision; it is no longer the
selected package. **Final recheck: (a) is accepted.** A1 is resolved by the correction recorded in `response-2.md`
§8 and verified below. The integration issue A2 was resolved in the applied task received with §7. No blocking
finding remains; the earlier findings and their exact corrections are retained below.

### Verified repairs and prepared scope

- **[V] T06-R1 resolved.** All **55 edits** apply once; all **14 normalized hashes** match the repaired task.
  Wordoku's refused set is now exactly `hell1, hell2`, with hash `4449F5DD…2D52`. JavaScript parses.
  The retained G2 quick run is 53/53; the static check records 45/45, and reproduces the failure without G2.
- **[V]** The changed-default wording, removal of `page.txt`, pending-answer authority and explicit distinction
  between the historical 54-edit run and the G2 verification address the first pass.
- **[V]** The inventory expansion is correctly identified: **16 additional tests plus the renamed refusal**
  (17 added names, one removed name; 1,051 ->1,067). Including the three newly registered `variants` CV3 cases is
  useful, and the per-level hit-rate checks must not be described as already verified by qualification.
- **[V]** Rebuilt the amendment object without invoking its writer. Its bytes equal the prepared draft:
  SHA-256 `ef33933ba6ff4b2e0a12956184bc6bc7eefaadf43f451464394c894ef6589fce`.
  The approved main manifest remains unchanged and matches `amends.sha256`.
- **[V]** The seven inventories are complete, use time factor 2, match their literal selectors, have no duplicate
  full names and contain exactly **3,4,6,1,1,1,1 =17 tests**. Source inspection confirms 20 puzzles per per-level
  group, three seeds (1-3) per CV3 case and no puzzle in the refusal: **69 generation requests**, not 60.
- **[V]** Bounds are exactly `ceil(1.5 × reference +30)`: **40,140,42,32,47,32,32 s**, total **365 s**, each
  below 540. References total 101.3 s rounded. The only shared-builder change exports its existing rules.
  **[A]** Transferring the calibrated ratio to new populations remains an estimate, not proof of their runtime.
- **[V]** The gate simulation and the draft's null-approval refusal are retained. The simulation tests the checker,
  not the complete controller; it therefore does not detect A1.

### A1 — Reject unknown gate exits and distinguish diagnostic collection from acceptance — resolved

**[V, before the final correction]** Prepared `option-a/T06-option-a.md` §1.3 and the then-applied
**T06 step 11 (`:253-254`)** stopped only on a runner error, gate exit 2 or a nonempty `integrity` array.
They deliberately continued after exit 1 if that array was empty. Exit 1 also means genuine
correctness/contract failures and skipped tests, not only the conservatively classified Jigsaw hit-rate assertion.
An unexpected exit such as 3 was likewise allowed when an output file with no integrity problems existed.

I checked synthetic records through the **real** `check-heavy-result.cjs`, with in-memory reads, and evaluated
the prepared PowerShell guard without launching a process or writing a file:

| Case | Gate | Integrity problems | Blocking failure | Prepared loop |
|---|---:|---:|---|---|
| I1: `puzzle 0: not unique` | 1 | 0 | `contract`, true | continues |
| I1: unexpected `TypeError` | 1 | 0 | `contract`, true | continues |
| skipped selected case | 1 | 0 | `skipped`, true | continues |
| ordinary numerical CV6 failure | 10 | 0 | `timing`, false | continues, correctly |
| unexpected gate-process exit 3, readable record | 3 | 0 | not adjudicated | continues |

**[A]** I accept the expressly declared collection of complete diagnostic records from the seven independent,
already-priced invocations for the known exits 0, 1 and 10. That differs from T03's immediate-stop controller, so
state its meaning clearly: exit 1 still blocks **acceptance**, and does not mean merely a numerical failure.
Approval of diagnostic collection is not a waiver of plan B4's correctness requirements.

The unknown-exit case is a real control gap, not that deliberate policy. A crash or another unrecognized checker
exit must not be interpreted as permission to continue merely because an output file exists.

#### Exact correction

Apply this to the actual T06 step 11 and the corresponding PA-17 / SP-1 wording, as well as the prepared reference.

Replace step 11's opening execution/disposition paragraph with:

> Run one invocation at a time and validate its result before the next. Only the known gate exits 0, 1 and 10,
> with a readable, matching validation record and no integrity problem, permit diagnostic collection to continue
> within these seven approved invocations. Exit 1 retains its blocking meaning for acceptance; it is not treated
> as numerical-only. A runner stop, any other gate exit (including 2 or 3), an unreadable/mismatched validation
> record or an integrity problem stops the sequence at SP-1. No invocation is retried.

In its loop, replace:

```powershell
      elseif ($gate -eq 2) { $stop = "gate usage error at $fam $k ($label): $line" }
      elseif (@((Get-Content $out -Raw | ConvertFrom-Json).integrity).Count -gt 0) { $stop = "integrity at $fam $k ($label): $line" }
```

with:

```powershell
      elseif ($gate -notin @(0, 1, 10)) { $stop = "gate exit $gate at $fam $k ($label): $line" }
      else {
        try {
          $v = Get-Content $out -Raw | ConvertFrom-Json
          if ($null -eq $v -or $v.exit -ne $gate) { $stop = "gate receipt mismatch at $fam $k ($label)" }
          elseif (@($v.integrity).Count -gt 0) { $stop = "integrity at $fam $k ($label): $line" }
        } catch { $stop = "unreadable validation at $fam $k ($label): $_" }
      }
```

Keep the runner check. Clarify the expected `gate=1` allowance with:

> `MANUAL LOOP COMPLETE` describes collection, not a passing gate. Seven complete records can still contain
> blocking failures. SP-2 applies to every failed or skipped case. After SP-1, a pack-author ruling may provide an
> explicit continuation range of **unused** invocations under the approved allowance; never restart at invocation 1
> after a partial run and never overwrite an outcome.

In the dispositions and T06-T06, add:

> Correctness, soundness, uniqueness, skipped-case and integrity problems block acceptance. An ambiguous I5
> failure first needs the pack author's classification ruling. A verified numerical availability/timing failure
> may receive the owner's disposition under the existing plan; an actual violation of the fixed correctness
> criteria is not accepted merely as an N13 named item under this approval.

Test the **controller**, file-only, with pass, timing, genuine I1 failure, skip, incomplete record, mismatched
receipt and unexpected gate exit 3. Known complete failures may be collected but must lead to SP-2; no following
invocation starts after an integrity, receipt or unexpected-exit error. The amendment's selectors and 365-second
price do not need to change.

### A2 — Finish converting the (b) task, including its ledger-aware gates — resolved

**[V]** The prepared §1.3 edits the first Authority bullet, step 5, T06-T05 and the checklist, but leaves other
literal (b)-only prohibitions and expectations. Also, the allowance ledger is already tracked:
`git ls-files -- docs/classic9-normal-hit-rate/evidence/allowance.json` returns that file. Running the new family
changes it, so the final diff is **15 tracked files**, not just the 14 publication files.

Apply these exact associated changes to the final (a) task:

| Location | Current (b) text / instruction | Replacement for (a) |
|---|---|---|
| Authority second bullet | validation package/amendment `pending Q-c9n-pub-1` | `the owner-approved MANUAL-T06 amendment and the validation package of Q-c9n-pub-1 (a)` |
| Tests opening paragraph | `No manual test runs in this task.` | `Exactly the 17 selected manual tests run in MANUAL-T06, subject to SP-1 and SP-2; no other manual test is authorized.` |
| Wordoku refusal Tests row | `(manual, not run here)` and the statement that only the static check establishes it | `(manual, MANUAL-T06 invocation 7)`; `The earlier static check is retained; the current run's evidence is manual/wordoku-refusal.json and its validation record.` |
| Stop points, blanket prohibition | `Never run a manual suite, perf.js, qualify.js, soak.js or a recorder … this version … runs no manual suite` | `Only the seven MANUAL-T06 invocations are authorized. Do not run any other manual selection, --manual, --all, perf.js, qualify.js, soak.js or recorder. Budgets, thresholds and fixtures remain frozen unless a separately recorded ruling changes this task.` |
| Scope / Change | only the 14 publication files | `The 14 publication files and the shared allowance ledger, written only by run-family.ps1.` |
| New step 15 (old 12), expected diff | `14 files changed`; only those 14 modifications and the evidence folder | `15 tracked files changed: the 14 publication files and docs/classic9-normal-hit-rate/evidence/allowance.json; the task's evidence directory is untracked. No other path may change.` |
| Commands and gates, diff row | the 14 files and evidence only | the same 15-tracked-file expectation |
| T06-T02 | `Only the 14 allowlisted files change` | `Only the 14 publication files, T06 evidence and the shared allowance ledger change` |
| Final report / new step 17 | existing publication-only enumeration | additionally name `MA`, `lists.txt`, `loop.txt`, `outcomes.txt`, `validation/`, `runs.txt`, charged seconds and every ruling |

Keep the step-8 **hash count at 14**: the ledger is not a publication-byte pin.

Complete the renumbering of references, not only the numbered headings:

- quick sets: step 13;
- identities: step 14 (Commands row and T06-T04);
- diff: step 15;
- final format/scope checks: step 16;
- report: step 17;
- check-list traceability for plan T11: T06 steps **8,13,14,15**, with the manual-package route separately at
  steps 10-12.

Remove pending-answer text in the finalized header/decision summaries and record the actual owner answer already
given. In plan T11, include the directly coupled Wordoku refusal assertion/title beside the manual published lists,
as D14 and P5 already do. None of these corrections changes the 55 production/test/document edits or their hashes.

**[V] Applied-state check after `response-2.md` §7:** the task now removes the old no-manual prohibitions, names the
ledger in Scope/Allowlist/T06-T02, expects 15 tracked changes at step 15, freezes `MA`, renumbers the steps and
cross-references, and includes the manual evidence/dispositions in its report and final reply. Plan T12 and
check-list PA-17 route the selected package explicitly. The amendment remains Draft until this re-review is
accepted. The small plan-T11 shorthand can still explicitly name G2, but D14/P5 and the task already authorize it;
that wording is not an additional blocker.

### Pricing and interpretation notes

These are precision corrections, not a demand for more generation or a different priced family.

1. **Not zero extra work.** In option-a §1.1 and §1.6, replace the claim that I1-I7 “cost nothing more than CV6
   alone” with:

   > The per-level cases reuse the same 20 generated puzzles, so adding them does not add generation requests.
   > They do add uniqueness solves, re-ratings and, for Jigsaw, collected-step soundness checks. The references
   > use a transfer factor calibrated on whole per-level groups; they are estimates of that work. CV6-only keeps
   > the same conservative forecasts, not an assertion of identical total runtime.

   Source: Jigsaw `:837-897`, Wordoku `:735-816`. The full package has 69 generation requests; the narrower
   CV6-only variant has 60 and is **not the owner's selected seven-invocation package**.
2. **Bootstrap is a proxy, not a probability of these fixed tests failing.** Replace option-a §1.7's heading and
   probability-column description with `Conditional empirical-resampling assessment` and
   `Fraction of surrogate resamples failing the statistic`. Replace its “will most likely end” conclusion with:

   > These fractions describe resampling the T04 requests under the script's assumptions, not calibrated failure
   > probabilities for the fixed manual seeds, trace/options and host conditions. They support investigating the
   > risk; they do not prove a future outcome or a bound. The actual tests decide their own results.

   Use that qualification when relaying the numbers in `response-2.md`. In particular, 40/40 observed Wordoku
   hits does not establish a probability of 1 for the distinct manual population.
3. **Calibration rounding.** The builder rounds the largest ratio to C =1.252 before calculating references;
   `calibration.cjs` retains its full precision. This explains its Jigsaw reference 73.168 versus the manifest's
   73.157; all resulting integer bounds agree. Describe C as the ratio rounded to three decimals.
4. **No silent narrower/wider substitution.** The confirmed owner answer approves the seven-invocation package
   and its 365-second amendment. Do not substitute the three-invocation alternative or add another selector.
   After A1/A2, the applied-task check can be confined to these control/integration changes and the already
   verified manifest/edits; another full generation or quick-set pre-check is not required for this review.

**Method:** in-memory edit/hash verification; direct reads of inventories and retained evidence; reconstruction of
the amendment object without its writer; synthetic result records through the real checker and evaluation of the
prepared PowerShell guard with mocked reads. No new puzzle, rating or timed run was performed. No source, task
other than this review, plan, manifest, ledger or tool was modified.

### Applied-state check before `response-2.md` §8

- **[V]** Read the applied T06, plan/check-list changes, the real `manifest/amendment-t06/run-manifest.json`,
  `record-approval.ps1`, and the actual `t06-loop-sim.txt`. The selected seven-call / 365-second package matches the
  reviewed draft. Its `approval: null` is the declared remaining **orchestrator** step, not a missing owner decision;
  I did not run the approval writer.
- **[V]** The simulation covers passing, mixed known failures and incomplete records. It does not cover an
  unexpected gate exit or a mismatch between the process exit and the output record.
- **[V]** Checked the proposed A1 guard with eight file-only cases: pass, diagnostic contract and numerical failure
  continue; exit 3, usage exit 2, mismatched receipt, integrity error and unreadable record stop. All eight behaved
  as required. No child process or file was created by this check.
- **[V]** The applied task/check-list blocks parse with their own working directories, error settings and variables.
  The publication source files remained unchanged. At that point only A1 still required correction and its
  focused controller check; no new owner approval or change to the manifest's price was required.

### Final acceptance after `response-2.md` §8 — 2026-11-30

**Accept, selected option (a).** The actual T06 step 11 now uses the closed exit set, checks the record's `exit`,
and stops on an unreadable, mismatched or integrity-failing record. Step 12 runs only after collection completes.
T06, plan/check-list acceptance language and PA-17 distinguish diagnostic collection from acceptance; correctness
and missing coverage remain blocking.

**[V]** Read the updated controller, `fake-gate.cjs` and the real loop-simulation results: all ten scenarios pass.
Pass, timing, I1, skip and mixed scenarios collect seven records with the expected failure counts; incomplete data
stops at invocation 3, and mismatch, exit 3, unreadable JSON and exit 2 stop at invocation 2 with nothing launched
afterward. The pricing/interpretation notes are applied without changing the amendment.

**[V]** The amendment still has seven invocations, a 365-second bound and its exact pre-approval SHA-256
`ef33933ba6ff4b2e0a12956184bc6bc7eefaadf43f451464394c894ef6589fce`. Format checks pass; no production change or
new generation run was made by this review. Recording the already-given owner approval in `MA` and committing
the accepted pack remain the orchestrator's declared prerequisites, not unresolved design questions.
