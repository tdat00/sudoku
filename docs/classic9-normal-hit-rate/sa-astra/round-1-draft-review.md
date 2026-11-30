# SA-Astra review of the joint drafts, round 1

- **[verified] Date:** 2026-11-29. Reviewed `report.md` and `plan.md` against the source, both evidence folders,
  both cross-reviews and the new five-wire comparisons. No engine run was needed.
- **[verified] Reviewed identities:** report SHA-256
  `1bc4b93b1e805722a40132b5422cf7e50e8467e02363bbc3bd025f9ecf3cf14a`; plan SHA-256
  `bb7443775fc168041c7b58a150f3ccecff45dbfd45330513a390416833eaee7e`.
  HEAD remains request commit `ff78fc07`; the drafts/decisions have not been committed.
- **Labels:** **[verified]** = source/data checked; **[assumed]** = proposed wording or acceptance recommendation.
  File names below are relative to `docs\classic9-normal-hit-rate`.
- **Verdict:** **blocking changes R1-R6 below**. The algorithm and the seven-cell GP addition are accepted in
  principle. No supervisor question is necessary: the outstanding points are precise specification, sequencing,
  provenance and coverage corrections, not competing architectures.

## What is accepted

**[verified]**

- `plan.md` 4.2 now preserves the measured **netCheck-only, every-unit** predicate, including pre-existing unit
  violations. The helper's temporary net update and complete restoration are consistent with
  `generator\js\engine\digger.js:385-410,1799-1824`. This resolves CR-ASTRA-1.
- Generator version 3, rating version 3 unchanged, `[3]` generation, readable version-2 snapshots, and no new public
  option under global rollout are consistent with the existing interfaces and policy.
- The version-test locations were checked: `export.test.js:911` uses a newly generated result, so updating its
  current-version expectation is appropriate; the explicit version in `digger.test.js:953` is a pipeline request.
  Historical-provenance tests must still retain the versions their data claims.
- The new `evidence\sa-opus\wires\baseline.json` has zero differences in all five wires.
  `wires\netswap.json` has exactly the same nine G09 work differences as my independent record and none in G10-G13.
  This resolves the prior wire-evidence gap. Formal replay-analysis checks remain future acceptance work.
- The distinction between qualification, GP and retained median-time checks is now explicit.
- Q-c9n-1 and Q-c9n-2 are the right two owner questions; no separate generator-compatibility question is needed.

### Seven-cell GP addition: accepted as a targeted subset

**[verified]** Recomputing the offered/changed intersection from the 520-hash records and the published
qualification gives exactly six cells. Adding diagonalX Normal gives these seven:

| Cell | Current strict p95 target, ms |
|---|---:|
| classic6/hard | 350 |
| classic9/easy | 2342 |
| classic9/normal | 2627 |
| classic9/expert | 1323 |
| butterfly/normal | 3000 |
| flower/normal | 8000 |
| diagonalX/normal | 200 |

**[verified]** The retained serial 40-input diagonalX Normal p95 is 166 ->178 ms; the corresponding Normal and
classic6 Hard numbers in the report also recompute correctly. The targets are those of
`generator\tests\fixtures\perf-helper.js:68-81`.
**[assumed]** Seven cells x50 requests is a reasonable **350-request targeted GP check**, not proof of GP compliance
on all 85 offers. I accept this scope for global activation with Q-c9n-2(a)/(b), subject to pricing and the failure
disposition below. Its duration is not yet a measured “few minutes”. Under Normal-only activation, name the
single Normal GP cell explicitly rather than leaving the seven-cell rule ambiguous.

Evidence: `evidence\sa-astra\draft-check.json` (file-only recomputation).

## R1 — Blocking: tests and comment must describe only the new netCheck boundary

**[verified] Why:** the algorithm deliberately leaves every other move unchanged. An ordinary addition in a Killer
state can still be rated while an untouched unit is below the local search's nominal minimum. An unconditional
“no candidate below any unit minimum is ever rated” test would require a different algorithm and contradict D2/D6.
The same qualification applies to a non-crossing swap in an already deficient state.
Sources: `digger.js:1804-1826`; `killer.js:1012`; `evidence\sa-astra\cross-killer.json`.

### R1a. `plan.md`, 4.6 Tests, cases 2-3

**Current**

```text
2. No candidate with fewer clues than the floor, or a unit below its minimum, is ever rated, offered to the keeper or
   checkpointed; a pure removal at the floor is never rated.
3. Unit minimum: a swap whose addition refills the unit its removal emptied is allowed; one that does not is refused;
   a state with a pre-existing violation in an untouched unit (the Killer case) refuses the swap (all-units rule).
```

**New**

```text
2. A floor-crossing swap selected for `netCheck` that fails the final clue count or any unit minimum is skipped before
   memoization, uniqueness checking, rating, keeper offer or checkpoint. A pure removal that crosses a floor remains
   skipped by the existing pre-check. All other moves retain their existing checks; this is not a new global
   requirement that every rated Killer state satisfy the nominal unit minimum.
3. Unit minimum: for a floor-crossing swap, an addition that repairs the removal is allowed only when every final
   unit meets the minimum. An unrepaired touched unit or a pre-existing violation in an untouched unit refuses that
   swap. Also test that an ordinary addition/non-crossing move in a deficient state retains the legacy behaviour.
```

### R1b. `plan.md`, 4.1 table, change-description cell for the `searchStrategy` comment

**Current**

```text
say that a removal is checked on its own and a swap on the candidate it produces, so a swap at the floor is allowed when its result keeps both floors in every unit; the file header (`digger.js:8-9, 27-33`) describes stage A's filters and needs no change
```

**New**

```text
describe the precise rule of 4.2: retain the removal pre-check; a floor-crossing swap draw may add a group and is then checked against the final clue floor and every unit minimum; other moves keep their existing checks. Do not claim that every local-search state already meets the nominal unit minimum. The stage-A header remains unchanged
```

## R2 — Blocking: complete quick gates currently precede the required fixture refresh

**[verified] Why:** T1 activates the changed generator and requires the complete Generator quick set, but the
classic9/normal seed-1 smoke hash is not refreshed until T3. The known changed smoke test must fail in between.
`generator\tests\suites\smoke.test.js:68-76` checks the saved hash directly; both prototypes change it.
The report also promises both quick sets while plan T10 makes Player conditional.

**[assumed] Resolution:** keep code, affected artefacts and the final complete quick gates in one coherent
implementation task/commit. Run focused tests first, identity/recorders next, complete quick sets after the authorized
refresh. Do not skip or weaken the smoke check, or silently bless a red task.

### R2a. `plan.md`, 6 Technical, T10 row

**Current**

```text
| T10 | The Generator quick set is green (the Player's if a shared file changes, none planned); the guides' tests pass | the quick shards of `recovery-quick-cost.md`; `help.test.js` |
```

**New**

```text
| T10 | Both complete quick sets are green after the authorized artefact refresh; both guide/help contracts pass | existing disjoint Generator and Player quick coverage; no skipped smoke test or omitted guide check |
```

### R2b. `plan.md`, 8 Phases, table and order paragraph

**Current**

```text
| Phase / task | Content | Gate |
|---|---|---|
| P0 | Owner answers Q-c9n-1 and Q-c9n-2; plan final; the validation manifest priced (every command under 540 s) | both SAs accept; owner approval |
| T1 Engine and tests | 4.2 rule and helper, comments, version 3 and pins, the cases of 4.6, design and guides (EN/VI), Generator quick set | T2-T5, T10 |
| T2 Record identity | the probe of T1 on the final source, compared record by record with the prototypes | T1 (acceptance), B2 |
| T3 Artefacts | bounded 520-hash check and change report, approved refresh; wire check, change report, `--write`; golden check | T6, T7 |
| T4 Heavy validation | GD classic9 (7 levels) and the confusion matrix; the heavy suites of the other changed variants; targeted GP if kept | B1, B4, B5, T8, T9 |
| T5 Requalification | the scope of Q-c9n-2; report and any publication proposal to the owner | B3 |
| T6 Closure | S-AV14 closure record, workflow comments, evidence index | all criteria |

Order: T1 -> T2 -> T3 -> T4 -> T5 -> T6; T2-T5 run only under the approved manifest, through the lock helper.
```

**New**

```text
| Phase / task | Content | Gate |
|---|---|---|
| P0 | Both owner questions answered; both SAs accept the final plan; task pack and priced run manifest approved, each invocation below 540 s | no implementation before the final-plan boundary |
| T1 Implementation, identity and artefacts | In order within one task: 4.2 rule/helper, version/pins, focused tests and EN/VI documents; frozen-record comparison; bounded hash/wire checks and per-key reports; authorized recorder refresh; formal golden/wire verification; then both complete quick sets | acceptance T1-T7 and T10, B2; one coherent green implementation/artefact commit |
| T2 Heavy validation | GD classic9 (7 levels) and confusion matrix; the selected manual cases of acceptance T9; targeted GP if selected | B1, B4, B5, T8, T9 |
| T3 Requalification | The owner-selected qualification scope; current-source report and any publication proposal | B3 when measured; otherwise an explicit owner-selected gap, never a pass |
| T4 Closure | Dated S-AV14 closure, workflow comments, evidence index and all dispositions | all applicable criteria met; selected coverage gaps recorded; no unresolved blocking failure |

Order: P0 -> T1 -> T2 -> T3 -> T4. The code and affected fixtures stay in the same implementation task: the complete
quick gate follows the approved fixture refresh, not the known stale smoke hash. Every priced timed/recording
invocation runs through the lock helper under its approved manifest; no broad unpriced run is implied.
```

## R3 — Blocking: the referenced 40-input record cannot prove the promised identity

**[verified] Why:** `O/qualification/classic9-normal-netswap.json` contains no givens/digest and no work.
My matching `E/net-swap-qualification40.json` contains both. The two already agree on all recorded common fields.
Metadata, timing and expected generator-version changes also must not be mistaken for deterministic-result drift.
Evidence: `evidence\sa-astra\draft-check.json`, `qualificationReferenceShape`.

### `plan.md`, 6 Technical, T1 row

**Current**

```text
| T1 | Record identity (D3) on 7000-7099, 7100-7499, 8000-8099 and the 40 qualification inputs | a probe on the final source compared with `O/netswap-check-7000-7099.json`, `O/pop-netswap-7100-7499.json`, `E/net-swap-8000-8099.json`, `O/qualification/classic9-normal-netswap.json` |
```

**New**

```text
| T1 | Record identity (D3) on 7000-7099, 7100-7499, 8000-8099 and the 40 qualification inputs | compare with `O/netswap-check-7000-7099.json`, `O/pop-netswap-7100-7499.json`, `E/net-swap-8000-8099.json` and `E/net-swap-qualification40.json` (givens and work present). Use the deterministic field/work projections of `E/cross-check.cjs`, with targets at their recorded precision; exclude timings, source/tool metadata and expected generator-version changes. The Opus qualification screen is supplemental, not a puzzle/work identity record |
```

## R4 — Blocking: validation inventory, optional gaps and failure dispositions

**[verified] Why:** there is no manual `multi-grid` suite. `multigrid` is a quick suite; its expanded mode is
`SG_DEEP=1`, a separate tier. The manual `variants` suite has selectable multi-grid descriptions.
Also, excluding hidden large-board levels literally conflicts with a complete 135-cell qualifier. Finally, a
failed correctness test cannot be accepted merely because its cause was reported, and a deliberately unmeasured
gate cannot be marked passed.
Sources: `AGENTS.md:5-35`; `generator\tests\suites\multigrid.test.js:1-16`;
`generator\tests\manual\variants.test.js:33-37,435-456`; `draft-check.json`, `testInventory`.

### R4a. `plan.md`, 2 Out of scope

**Current**

```text
- A full §9.1 GP campaign (N2); hidden large-board levels (N9).
```

**New**

```text
- A full §9.1 GP campaign (N2), and dedicated fixes or extra exploratory campaigns for hidden large-board levels.
  Hidden large-board cells remain in the unchanged 135-cell qualification when Q-c9n-2(a) is selected (N9);
  they are not silently omitted from that manifest.
```

### R4b. `plan.md`, 6 Technical, T9 row

**Current**

```text
| T9 | The heavy suites of the other variants whose puzzles change pass, or each failure is reported with its cause | per-suite heavy shards (Wordoku, extra regions, multi-grid, Jigsaw, Killer) |
```

**New**

```text
| T9 | Every selected manual case has a complete retained outcome. Correctness/contract failures block; numerical availability/timing failures stay failed with their cause and require a pack-author ruling, with any waiver or changed risk decided by the owner | bounded selections of manual `wordoku`, `extra-regions`, `jigsaw`, `killer`, and manual `variants` descriptions for classic6 and the four multi-grid variants. The quick `multigrid` suite is already in T10; no `SG_DEEP=1` run is authorized by this wording. Exact selectors, counts and bounds are frozen in the manifest |
```

### R4c. `plan.md`, 6 Business, B3 and B5 rows

**Current B3**

```text
| B3 | No offered level loses its offer under the unchanged qualification protocol, in the scope of Q-c9n-2 | the qualification record |
```

**New B3**

```text
| B3 | Every remeasured currently offered cell retains its offer under the unchanged qualification protocol; a lost verdict blocks acceptance pending an owner decision. Under Q-c9n-2(c), this is explicitly not measured (owner-selected gap), not a current-source pass | the owner-selected qualification records and their scope; no stale-cell retagging or implied full merge |
```

**Current B5**

```text
| B5 | The targeted GP cells meet `p95 < target`, or a miss is reported as a finding with no target change | the GP records (if Q-c9n-2 keeps GP) |
```

**New B5**

```text
| B5 | Every selected GP cell has a complete 50-run record against strict `p95 < target`. A miss remains a failed measurement and requires a pack-author ruling; the owner decides any acceptance waiver or changed risk. Targets stay unchanged. If GP is not selected, record an owner-selected gap, not a pass | the explicitly selected GP records and dispositions; no all-offer GP claim |
```

### R4d. `report.md`, Q-c9n-2, Context paragraph

**Current**

```text
- **Context:** common checks in every option: both quick sets; the frozen prototype records reproduced by the final
  code (batch, 7100-7499, 8000-8099, the 40 qualification inputs); the classic9 GD batches of the 7 offered levels and
  the confusion matrix (about 7.5 min at MS18e); the heavy suites of the other variants whose puzzles change (Wordoku,
  extra regions, multi-grid, Jigsaw, Killer; to be priced in the manifest from their last runs); the bounded 520-hash
  check, the approved refresh and its change report (about 5 min); the five wire and 14 golden checks (about 2.5 min).
  The qualification decides offers with its own budgets; it does not measure the §9.1 GP targets, so GP is a separate,
  priced item.
```

**New**

```text
- **Context:** common checks for global activation: both complete quick sets after the approved artefact refresh;
  deterministic prototype-record identity (batch, 7100-7499, 8000-8099 and the 40 qualification inputs); classic9 GD
  at its 7 offered levels and the confusion matrix; bounded selected manual `wordoku`, `extra-regions`, `jigsaw`,
  `killer` cases and manual `variants` descriptions for classic6 and the four multi-grid variants; the bounded
  520-hash check/approved refresh/change report; all five full-wire and fourteen formal golden-analysis checks.
  The quick `multigrid` suite is included in the complete quick set; no `SG_DEEP=1` campaign is implied.
  Correctness/contract failures block. Numerical failures stay failed and require a ruling, with any acceptance
  waiver or changed risk decided by the owner. Qualification uses its own budgets and is not GP.
  The 80/17-minute figures below are historical additional qualification payload, not package totals. Common checks,
  selected variant cases and GP are separately priced in the manifest before owner approval of those runs.
```

## R5 — Blocking: decision provenance is currently assigned to the wrong commit

**[verified] Why:** `78153fcb` predates the request and contains no decisions on this feature. It is the inspected
code base, not the record of ten new jointly dated decisions. HEAD `ff78fc07` contains the request; the decisions are
still in working-tree drafts. The inherited version policy does have a historical source.

### R5a. `plan.md`, 5 Decisions, introductory paragraph

**Current**

```text
Technical decisions of the SAs (authority: the role rules). Owner questions are listed after the table and are **not**
decided here.
```

**New**

```text
Proposed joint technical decisions, subject to both SAs' sign-off on the revised draft. The inspected code base
`78153fcb` is not the decision-record commit. New decisions below are recorded by this plan and the two round-1
cross-reviews; the orchestrator fills their actual recorded commit after committing them and before marking the
plan Final. D5 inherits the earlier approved version policy; activation still depends on Q-c9n-1.
Owner questions are listed after the table and are **not** decided here.
```

### R5b. `plan.md`, 5 Decisions, Source commit cells

**[assumed] Exact scoped cell replacements; do not globally replace the base commit elsewhere.**

| Rows | Current Source commit cell | New Source commit cell |
|---|---|---|
| D1, D2, D3, D4, D6, D7, D8, D9, D10 | `` `78153fcb` `` | `pending — this plan §5 and both round-1 cross-reviews; fill the actual decision-record commit before Final` |
| D5 | `` `78153fcb` `` | `` `21821238`, `docs/improve-generating/plan.md` §4.6 (inherited policy); activation pending Q-c9n-1 `` |

## R6 — Blocking: align the owner-question release boundary and conditional GP scope

**[verified] Why:** report Q-c9n-2 permits implementation after only Q-c9n-1, but plan P0 requires both answers and a
final plan. The analysis workflow does not release a task pack/implementation with this important validation decision
still open. The Normal-only branch also needs an explicit GP disposition instead of silently inheriting seven cells
or omitting GP.

### R6a. `report.md`, Q-c9n-2, Blocked meanwhile

**Current**

```text
- **Blocked meanwhile:** the validation manifest of the task pack and the acceptance of the implementation; the
  implementation of the engine change itself can start once Q-c9n-1 is answered.
```

**New**

```text
- **Blocked meanwhile:** task-pack release and implementation require both owner answers and a final plan accepted
  by both SAs. Timed/heavy/recording runs additionally require their priced manifest's owner approval.
  Read-only analysis and file-only pricing may continue meanwhile.
```

### R6b. `report.md`, Q-c9n-2, Normal-only conditional option

**Current**

```text
  - **If Q-c9n-1 is (b):** the common checks, the unchanged classic9/normal qualification cell (jobs 4, its original
    inputs and second round) and parity checks that the other cells are unchanged.
```

**New**

```text
  - **(d) Scoped package, available when Q-c9n-1(b) is selected:** both quick sets, frozen Normal-record identity,
    classic9 GD, hashes, wires and goldens;
    the unchanged classic9/normal qualification cell (jobs 4, original inputs and possible second round); a
    50-run GP check of classic9/normal only; and non-target parity checks. The global other-variant manual campaign
    and the other six GP cells are not required for this scoped option. Price this scoped manifest separately.
```

### R6c. `plan.md`, 9 Named open items, N10 row

**Current**

```text
| N10 | Under Q-c9n-1 (b): a variant opt-in (`localSearchPolicy` on classic9), its registry checks and documents, 18 regression keys, version fields only in the wires, the single classic9/normal qualification cell and parity checks on the other cells replace the corresponding parts of sections 4-8 | applies only if the owner chooses (b) |
```

**New**

```text
| N10 | Under Q-c9n-1(b), rewrite sections 2 and 4-8 for a validated classic9 Normal opt-in, 18 Normal hash changes and version fields only in all five wires. Validation follows the explicit Q-c9n-2 answer: scoped package (d) includes both quick sets, frozen Normal identity, classic9 GD, hashes/wires/goldens, the single unchanged Normal qualification cell, 50-run GP of Normal only and non-target parity; it excludes the global other-variant manual campaign and the other six GP cells. If the owner selects a broader package, retain that package's stated coverage | conditional proposal; resolve both answers into the actual plan, not an ambiguous exception left for the developer |
```

### R6d. `report.md`, Q-c9n-2, GP cost phrase in option (a) and option (c)

**Current GP phrase**

```text
    (classic6/hard, classic9/easy, normal and expert, butterfly/normal, flower/normal, diagonalX/normal; a few minutes).
```

**New GP phrase**

```text
    (classic6/hard, classic9/easy, normal and expert, butterfly/normal, flower/normal, diagonalX/normal: 350 requests;
    additional duration to be priced, not a measured few minutes or part of the 80-minute qualification reference).
```

**Current option (c)**

```text
  - **(c) Common checks only** (about 25 min plus the variant suites): offers and §9.1 status rest on the version-2
    measurements (named gaps).
```

**New option (c)**

```text
  - **(c) Common checks only**, at the separately priced common-manifest cost: no fresh qualification or GP verdict.
    Offers and §9.1 status retain their historical version-2 evidence, explicitly recorded as unmeasured
    current-source gaps, not passing gates.
```

### R6e. `report.md`, Q-c9n-2, Vietnamese text

**Current**

```text
  > **Q-c9n-2 (mức kiểm chứng):** Mọi lựa chọn đều chạy bộ test nhanh, GD classic9, các bộ test nặng của biến thể bị ảnh
  > hưởng, 520 hash, wire và goldens. (a) Đề nghị: chạy lại toàn bộ qualification 135 ô (~80 phút máy) và đo GP 50 lần
  > cho 7 ô (6 ô có đề thay đổi và diagonalX Normal vốn sát mục tiêu; vài phút). (b) Chỉ 85 ô đang cung cấp (~17 phút)
  > và GP như (a), không có bản ghi gộp. (c) Chỉ các kiểm tra chung (~25 phút cộng bộ biến thể), danh sách mức và GP giữ
  > số đo phiên bản 2. Qualification không đo mục tiêu GP nên GP được tính riêng.
```

**New**

```text
  > **Q-c9n-2:** Với sửa toàn cục, mọi lựa chọn đều có hai bộ quick, GD, các ca manual đã chọn, 520 hash, wire và goldens.
  > (a) Đề nghị: qualification đủ 135 ô (~80 phút riêng phần này), cộng GP 50 lần cho 7 ô; chi phí GP tính riêng.
  > (b) Qualification 85 ô đang mở (~17 phút riêng phần này), cộng cùng GP; không có bản ghi gộp đủ 135 ô.
  > (c) Chỉ kiểm tra chung: không có qualification/GP mới; phải ghi rõ khoảng trống, không gọi là đạt.
  > Nếu chỉ sửa classic9 Normal, có gói (d): qualification và GP chỉ ô Normal, cộng kiểm tra các ô khác không đổi.
  > Tổng chi phí kiểm tra chung, manual và GP sẽ được chốt trong manifest để anh duyệt trước khi chạy.
```

## Minor requested precision edits (not additional blocking issues)

### M1. `report.md`, 2.1 naked-pair bound

**[verified] Reason:** a lower bound of 180 alone does not establish the upper edge of the Normal band.

**Current**

```text
a naked pair scores at least 180: rated Normal, but not exact. All 16 shallow misses are of this kind. (The bound is
```

**New**

```text
a naked pair scores at least 180. When its score is also below 400, it is in Normal's band but not exact Normal.
All 16 measured shallow misses satisfy both bounds. (The bound is
```

### M2. `report.md`, 3.1 final bullet

**[verified] Reason:** the code branches on inequalities in the entry model, not the variant name.

**Current**

```text
- Every other move is unchanged. Greater-Than models have no additions (`digger.js:1765`), so their path is unchanged.
```

**New**

```text
- Every other move is unchanged. Sign moves and searches whose entry model has inequalities retain their existing
  no-addition path (`additions === false`, `digger.js:1765`); this is a model condition, not a variant-ID exception.
```

### M3. `report.md`, Q-c9n-1, Vietnamese evidence/risk sentence

**[assumed] Reason:** make the same concrete single-seed risk visible in the Discord question as in its English
context; the no-loss statement applies to the paired hash corpus, not all seeds.

**Current**

```text
  > 97 -> 100, 62/520 đề mẫu đổi, không đề mẫu nào kém chính xác hơn. (b) Chỉ classic9 Normal: đổi 18/520 đề mẫu, các ô
```

**New**

```text
  > 97 -> 100, đổi 62/520 hash. Bộ hash không mất hit, nhưng seed khác như 7130 có thể từ exact thành gần đúng.
  > (b) Chỉ classic9 Normal: đổi 18/520 đề mẫu, các ô
```

## Evidence and completion

**[verified]** The draft review used direct source reads and this file-only command:

```powershell
Set-Location Q:\git\sudoku
node docs\classic9-normal-hit-rate\evidence\sa-astra\draft-check.cjs
```

`draft-check.json` records both draft fingerprints, the seven selected GP cells/targets, indicative serial p95s,
all five wire comparison counts, equality of G09's paths with the independent run, the missing fields in the
Opus 40-input reference, the actual manual-suite inventory and the conflicting draft statements.
No new timing, generation, rating, test, recorder or qualification run was launched; no other architect's file
was edited. After R1-R6 are applied, I can confirm the revised drafts; no new owner or supervisor question is
requested by this review.
