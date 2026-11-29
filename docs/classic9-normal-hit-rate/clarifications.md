# Clarifications: classic9 Normal hit rate (S-AV14)

Open questions for the owner, copied from `report.md` section 9 (round 1). Evidence paths `O/` and `E/` are
`evidence/sa-opus/` and `evidence/sa-astra/`.

### Q-c9n-1 (owner): activation scope of the fix

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint), 2026-11-29.
- **Decision needed:** activate the measured final-state floor check for local-search swaps in every level and variant,
  or only in classic9 Normal, as generator version 3.
- **Context:** both SAs agree on the cause (the floor is checked on a swap's removal before its addition) and on the
  predicate (net clue count and every unit's minimum on the final candidate). Generator version 3 follows the approved
  version policy: only version 3 generates, version-2 stored puzzles, exports and wires stay readable, seed-only links
  and history recipes of affected cells may give another puzzle. Rating, tiers, bands, clue floors and the 90 %
  threshold do not change.
- **Evidence:** batch 83 -> 100/100; 7100-7499 351 -> 399/400; 8000-8099 91 -> 100/100; qualification inputs
  36 -> 39/40; classic9 Easy 97 -> 100; 62 of 520 pinned puzzles change globally (18 of them in classic9/normal), +15
  exact and none lost among the paired records, single losses elsewhere (7130; Sohei Normal 3899037254); goldens'
  inputs identical; wire G09 changes 9 work counters (sections 4.1-4.3; `O/hashes/`, `O/levels/`, `O/qualification/`,
  `O/wires/`, `E/cross-check.json`, `E/cross-killer.json`).
- **Options:**
  - **(a) Every level and variant.** Fixes S-AV14 and the same defect in classic9 Easy, classic6 Hard and hidden
    cells; one code path; 62 regression keys and the G09 wire to refresh; needs the requalification chosen in
    Q-c9n-2 (full recommended).
  - **(b) classic9 Normal only**, through a variant opt-in (for example `localSearchPolicy` on classic9). Fixes S-AV14
    with 18 regression keys; the other cells keep the defect; adds a validated variant setting, its documents and a
    second code path; validation follows the answer to Q-c9n-2, normally its scoped package (d).
  - **(c) No engine change.** S-AV14 stays a recorded finding, or a separate definition or threshold decision is taken
    (clue floor, naked pair for Normal, lower threshold); neither SA recommends it.
- **Joint recommendation:** (a).
- **Blocked meanwhile:** the task pack (break-tasks) and all implementation.
- **Discord (VI):**
  > **Q-c9n-1 (phạm vi sửa):** Hai SA thống nhất: lỗi nằm ở bước tìm kiếm cục bộ, vì ngưỡng 29 gợi ý được kiểm tra
  > trước khi tính gợi ý được thêm vào khi hoán đổi. Sửa: kiểm tra trên kết quả cuối, trình sinh đề phiên bản 3, không
  > đổi định nghĩa Normal hay ngưỡng 90%. (a) Áp dụng cho mọi mức, mọi biến thể (đề nghị): Normal 83 -> 100/100, Easy
  > 97 -> 100, đổi 62/520 hash; bộ hash không mất đề exact nào, nhưng vài seed khác (như 7130) có thể từ exact thành
  > gần đúng. (b) Chỉ classic9 Normal: đổi 18/520 hash, các ô khác giữ lỗi cũ. (c) Không sửa máy. Đề đã lưu trong
  > History vẫn mở như cũ; link chỉ có seed có thể ra đề khác.
- **Answer (owner, 2026-11-29 15:12 +07:00, Discord message 1576511196423655525):** "Q-c9n-1 a, Q-c9n-2 a"

### Q-c9n-2 (owner): validation coverage and cost

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint), 2026-11-29.
- **Decision needed:** which validation, beyond the common checks, the implementation must complete before the change
  is accepted.
- **Context:** common checks for global activation (Q-c9n-1 (a)): both complete quick sets after the approved artefact
  refresh; deterministic prototype-record identity (batch, 7100-7499, 8000-8099 and the 40 qualification inputs);
  classic9 GD at its 7 offered levels and the confusion matrix; bounded selected manual `wordoku`, `extra-regions`,
  `jigsaw` and `killer` cases and manual `variants` descriptions for classic6 and the four multi-grid variants; the
  bounded 520-hash check, the approved refresh and its change report; the five full-wire and the fourteen formal
  golden-analysis checks. The quick `multigrid` suite is part of the complete quick set; no `SG_DEEP=1` campaign is
  implied. Correctness and contract failures block; numerical failures stay failed and need a ruling, the owner
  deciding any acceptance waiver or changed risk. The qualification uses its own budgets and is not GP. The 80- and
  17-minute figures below are the historical qualification payload alone, not package totals; the common checks, the
  selected variant cases and GP are priced separately in the manifest before the owner approves those runs.
- **Evidence:** v5 cell times 4,754 s for all 135 cells and 1,021 s for the 85 offered ones
  (`generator/tests/artifacts/improve-generating-v5/evidence/T22b/cells/*.json`); the merge accepts only cells of the
  current source (`generator/tests/qualify.js:640-646`); MS18e GD rows 452.7 s
  (`docs/difficulty-v3/evidence/MS18e/e2-summary.md`); GP: 50 runs from seed 7000, strict `p95 < target`
  (`generator/tests/perf.js:120, 503`), targets `perf-helper.js:67-83`; the serial screens' mean times give about
  1 min of generation for the seven GP cells [A] (`O/qualification/*-netswap.json`, `O/levels/`,
  `O/netswap-check-7000-7099.json`).
- **Options:**
  - **(a) Full requalification of the 135 cells** (about 80 min for the qualification alone, hidden large-board cells
    included) plus a **targeted GP check** of seven cells, 50 runs each against the §9.1 targets: the six offered
    cells whose pinned puzzles change and diagonalX/normal, the close cell (classic6/hard, classic9/easy, normal and
    expert, butterfly/normal, flower/normal, diagonalX/normal: 350 requests; the additional duration is priced in the
    manifest and is not part of the 80-minute reference). One merged qualification record on version 3; a hidden
    level that now qualifies is only reported, its publication is a separate owner decision.
  - **(b) The 85 offered cells only** (about 17 min for the qualification alone) plus the same targeted GP check: every
    current offer re-measured, no merged 135-cell record and no new verdict for hidden levels (a recorded gap).
  - **(c) Common checks only**, at the separately priced common-manifest cost: no fresh qualification or GP verdict.
    Offers and §9.1 status keep their historical version-2 evidence, recorded explicitly as unmeasured current-source
    gaps, not as passing gates.
  - **(d) Scoped package, available when Q-c9n-1 (b) is selected:** both quick sets, frozen Normal-record identity,
    classic9 GD, hashes, wires and goldens; the unchanged classic9/normal qualification cell (jobs 4, its original
    inputs and a possible second round); a 50-run GP check of classic9/normal only; and parity checks on the other
    cells. The other-variant manual cases and the other six GP cells are not required. Priced as its own manifest.
- **Joint recommendation:** (a) with Q-c9n-1 (a); (d) if the owner chooses Q-c9n-1 (b).
- **Blocked meanwhile:** the task-pack release and the implementation need both owner answers and a final plan
  accepted by both SAs; timed, heavy and recording runs also need the owner's approval of their priced manifest.
  Read-only analysis and file-only pricing may continue meanwhile.
- **Discord (VI):**
  > **Q-c9n-2 (mức kiểm chứng):** Nếu sửa toàn cục, mọi lựa chọn đều gồm hai bộ quick, GD classic9, các ca manual đã
  > chọn, 520 hash, wire và goldens. (a) Đề nghị: qualification đủ 135 ô (~80 phút riêng phần này) và GP 50 lần cho 7
  > ô (chi phí GP tính riêng). (b) Qualification 85 ô đang mở (~17 phút riêng phần này) và cùng GP; không có bản ghi
  > gộp 135 ô. (c) Chỉ kiểm tra chung: không có qualification/GP mới, ghi rõ là khoảng trống, không tính là đạt. (d) Nếu
  > chỉ sửa classic9 Normal: qualification và GP chỉ ô Normal, cộng kiểm tra các ô khác không đổi. Tổng chi phí sẽ
  > được chốt trong manifest để duyệt trước khi chạy.
- **Answer (owner, 2026-11-29 15:12 +07:00, Discord message 1576511196423655525):** "Q-c9n-1 a, Q-c9n-2 a"
