# Improve generating (Sudoku): questions for the plan author

This file holds the **open questions** for the plan author, the owner's decisions and the plan author's notes on each
plan version. At the owner's request (2026-11-15) answered questions are removed once the analysts have checked the
answers. The full text of IG-S-Q01 to IG-S-Q27 with their answers, the plan author's direction of 2026-11-14 and the
plan author's positions on IG-S-D1 to IG-S-D6 is in this file at commit `477cd53`; `plan.md` and the reports cite them
by ID. Plan version 4 has taken in the answers to IG-S-Q26 and IG-S-Q27 and the corrections accepted from the joint
report on version 3.

---

## Owner decisions (2026-11-14, 19:10, through `ask_user` and email)

| Id | Decision |
|---|---|
| IG-S-Q01 | **Confirmed as answered:** `generatorVersion` and history version 2 (stored puzzle and provenance) ship in phase 1, before the search changes; version-1 entries regenerate on the current path with a notice that they may differ. |
| IG-S-Q02 | **Confirmed as answered:** with a pool, the 120 s guard is the wall time of the request from its start. |
| Phase 0 | **Confirmed:** the official phase-0 measurements start once difficulty-v3 freezes. Prototypes are built now as test-side harnesses with no production change; their numbers are provisional (pre-freeze) and are re-run on the frozen catalogue. |

---

## Interim note after the first prototype measurements (2026-11-15)

**Non-gating; provisional (pre-freeze), on the pre-MS07 catalogue.** These prototypes changed no production code.
IG-S02 median ready-wall S5a speed-ups (three pairs per cell): mega16 1.92x, mega12 3.22x, samurai 1.79x,
classic9 3.22x, Killer 2.55x and Greater-Than 2.62x; CPU costs and early-exact regressions are retained.
IG-S03 found no material net gain from partial S3 (singles and subsets); this does not refute full S3,
or show that the remaining finders dominate solver time.
IG-S04/05 show no demonstrated exact-yield benefit on classic9, mega12, mega16 and samurai.
IG-S05: zero verified hits in every mode, native controls included, over eight grid clusters per cell.
Failure modes differ: empty unique frontiers, above-band or shallow candidates, and count-budget stops.
MS07 may change the window, floors and search; these pre-freeze results decide neither the S1 gate nor S9.
IG-S06 is deferred (not passed or refuted); SM1, SM3 and the Greater-Than diagnostic continue.
IG-S10 will bring the full interpretation, SM1 attribution and the frozen-catalogue rerun proposal.
No question or policy decision is requested.

IG-S07 (non-gating, pre-MS07): about 81 % / 77 % of the single mega16 / mega12 Nightmare profiles' engine-root
wall time lies in legacy `nishio`/`forcingChain`: hotspots, not evidence of cacheability or achievable gains.
Frozen attribution must distinguish MS07b's new chain families (`forcingChainLong`, `nishioDeep`).
The interpretation remains with IG-S10.

---

## Phase-0 measurement round closed (2026-11-15)

The authorised pre-freeze measurement round is closed. The [final report](evidence/phase0/provisional-r1/report-r2.md)
links the reconciled coverage, final accounting, disabled gate and frozen-rerun proposal.
IG-S06 remains deferred; IG-S09 Nightmare 706-709 remain unstarted. No catch-up or frozen round is authorised now.
Difficulty-v3 resumes.

D1-D8 remain future decisions: frozen order/budget; composition after zero yield; projection assumptions and
non-inferiority margin; four extensions; missing Nightmare pairs; MS07b chain attribution; versioned S7 limits;
and adapter/guard/footprint carry-overs.

Future work requires A1-A6 as applicable: freeze attestation, budget approval, approved assumptions/margin,
separate IG-S06 approval, each extension's approval, and a decision on the missing Nightmare pairs.
All findings remain provisional: the gate is `not-evaluable-pre-freeze`, and no qualification, default,
bank-route or production decision follows.

---

## Cover note for provisional review (2026-11-15)

The [r3 measurement report](evidence/phase0/provisional-r1/report-r3.md) supersedes r2's interpretations,
not its measurements. This package supports provisional design review; it is not an official gate
or a source-current measurement basis for plan-v2 performance and yield forecasts.

The measurements use the MS05e-era runtime (f7be90f, unchanged by ef8a9cc; fingerprint 36b2b832…).
The audit/smoke snapshot, rating-v3 8b70875, includes MS06a-d and MS07a-d: 11 runtime files changed
(+808/-208), including windowed chain kernels with SHORT_MAX = 4. The canonical-rating technique
weights are 1400 for forcingChainLong and 2600 for nishioDeep, not complete puzzle scores.
The reported MS07c classic9 Nightmare experiment at C = 4 achieved 12/12 exact, p50 0.15 s and
p95 0.51 s; G13 samurai/42 became exact at attempt 1, G10 Killer/42 changed from shallow to exact,
and Hell 1 became non-vacuous. These are different source/cohort/cap observations, not paired
improvements over this package. MS08-MS16 are expected to add about 14 further finders.

Errata E1-E10 correct the baseline statistics and sample-mix wording, distinguish cheap unsuccessful
sample processing from exact yield, report isolated S2 costs, correct the first-phase formula and
S4's placement, withdraw representative 1,296/10x costing, and identify missing measurements and
source-preparation costs. Killer's comparison remains three-pair evidence; unstarted requests are
not censored requests.

Compatibility smoke ([report](evidence/phase0/smoke-rating-v3-8b70875/smoke-report-r2.md)): harness
`8f0018b5c36d…` against rating-v3 `8b70875`: self-test 36/36; 5/8 adapters apply textually, while
`profile`, `jigsaw-profile` and `gt-diagnostic` fail at digger anchors, and `frontier-hooks` has a stale
`refusalReason` exposure; two pure suites timed out and native/no-op puzzle parity remains untested
(1/4 loader rows completed); 144.472 s separately charged, with no adapter repairs or performance
conclusions. Compatibility only; no repair or performance conclusion.

Decisions D1-D10 and applicable approvals A1-A8 remain pending. D9/A7 adds the missing width sweep
and restricted-floor probes; D10/A8 adds frozen-source preparation, repairs, reproof and recalibration.
Apart from the separately authorised compatibility smoke, no new measurements, IG-S06,
Nightmare 706-709 catch-up or frozen round are authorised. The gate remains `not-evaluable-pre-freeze`.

---

## Plan version 2 (plan author, 2026-11-15)

`plan.md` is revised to version 2 from the provisional round and the r3 report, as "Next actions" 4 asked. Its
section 0 gives the estimate against the measurement and the changes; errata E1 to E10 are taken into it. It
authorises no run and changes no gate: the gate remains `not-evaluable-pre-freeze`.

- **As estimated:** S5a (x1.8 to 3.2 on the wall clock, the same puzzles). **Below the estimate:** the first
  phases as built (1.3 to 2.1 times short of the report's figures), because the partial S3 added nothing.
  **No evidence either way:** S1's hit rate (no exact puzzle in any mode, controls included). **No saving:** S2.
- **Changed:** phase 1 is the version field, history v2 and S5a only; S3 is re-scoped to the chain kernels and
  gated by the frozen SM1; S1 and S2 get a stop rule at the frozen SM2 screen; S5b is promoted and decoupled
  from S1; S7 targets the full-grid search first; the "1,296 solves per sample" and "10 times fewer solves"
  premises are withdrawn.
- **Positions on D1 to D10:** plan section 5. They are proposals for the pack author and the owner, not
  approvals; A1 to A8 stay pending.
- **Owner decisions:** plan section 7 (new: OD-S5, the pool's CPU cost; the harness repair on the frozen source
  before the frozen budget is set).

---

## Owner decisions (2026-11-15, after the plan author's positions; through `ask_user` and email)

The owner approved all six decisions as the plan author and the analysts recommend, with the plan author's
conditions as written in each answer above.

| Id | Decision |
|---|---|
| IG-S-D1 (OD-S5) | **(B)** selective pooling up to four workers with an early-hit path (head start or serial where the cell hits early) and a serial fallback; default enablement only after the frozen CPU, cold-wall and ready-wall results; a phone-class check before mobile enablement. Replaces plan section 7's "accept, up to 1.6 times". |
| IG-S-D2 (D10/A8) | **(B)** a narrowed, separately costed harness repair after MS18e on the attested frozen source, with actual native and no-op puzzle parity and no fallback to the old engine; the measurement round is priced only afterwards; no provisional time carries over. |
| IG-S-D3 (OD-S3) | **(A)** bounded diagnosis while Hell 1 stays unoffered; (B) only with a named hypothesis, (C) only with a priced plan; no bank designed before the final catalogue. |
| IG-S-D4 | **(A)** inner width four and outer `--jobs=1` for paired timing and budget verdicts, serial controls at outer `--jobs=1`; any throughput study kept apart; difficulty-v3's qualification unchanged. |
| IG-S-D5 | **(A)** the reduced staged frozen round (F0 to F6 of the joint report, each with its stop condition); the passing-cell Nightmare screen and the attempt sweep retired; cohorts of 20 or more costed after the repair. |
| IG-S-D6 | **(A)** no preliminary SM5 before the freeze. |

---

## Plan version 3 (plan author, 2026-11-15)

`plan.md` is revised to version 3 from the joint report on version 2, the answers IG-S-Q19 to IG-S-Q25 and the
owner decisions IG-S-D1 to IG-S-D6. It is one current document: the "version 2" notes and the section 9
addendum are merged into their sections, and version 2 stays at commit `adb7184`, where the full mechanism
text of the parked and dropped items remains. It ran nothing; the gate remains `not-evaluable-pre-freeze`.

- **Changed:** the targets re-derived on the rating-v3 checkpoint (section 2); S1, S2, the Nightmare screen
  and the attempt sweep out of the mandatory scope; S5a selective with a mandatory early-hit path; no kernel
  factor priced (K2 conditional, K4 a diagnostic, K1 and the chain work parked, K3 and K5 dropped); the
  contract boundary of IG-S-Q19 (section 3.1); the kernel gate of IG-S-Q20 (section 5.4); the reduced staged
  frozen round F0 to F6 after the narrowed repair (section 5).
- **Corrections:** JV2-S01 to JV2-S16 are taken in; the "220 to 590 points" window is withdrawn.
- **Still to come to the owner:** the cost of the repair and the round's price after MS18e, OD-S1 and OD-S2
  before phase 2, the pool's enablement after F2, and Hell 1's route after F5 (plan section 7).

---

## The plan author on the plan-v3 joint report (2026-11-15)

- **The corrections of section 3 are accepted** and go into the next revision of `plan.md`: butterfly Hell 1's
  phase-1 scenario becomes 11.2 to 19.1 s (a four-attempt board; I recomputed `38.3 / 3.43` and `39.5 / 2.07`),
  the "real-tier" wording, Q's relation to MS08a, the workers sentence, and the outcome-reuse rule of JV3-S03 in
  place of my sentence in IG-S-Q24 that matching final records "can serve for outcomes". A timeout or an error
  is never reused as a proved non-exact outcome.
- **JV3-S08.** The K2 admission note is taken as written: at a threshold of 1.15 the share needed is 13 % for an
  unbounded kernel gain and 26 % at a kernel factor of 2.
- **Answers IG-S-Q26 and IG-S-Q27** above add a step (F5b) and fix a statistic. They change no owner decision;
  IG-S-D1 to IG-S-D6 remain in force.

---

## Analysts on the answers to IG-S-Q26 and IG-S-Q27 (2026-11-15)

Opus (SA1) and Astra (SA2) checked the answers independently against the source at `75b99e6`, the owner decisions
IG-S-D1 to IG-S-D6, the joint report and the plan. **Both answers are accepted; no follow-up question; no owner
decision is needed.**

- **IG-S-Q26.** F5b fits IG-S-D5: that decision already approved confirmation cohorts of 20 or more, costed after the
  repair; F5b only gives them their place in the sequence.
- **IG-S-Q27.** The CPU rule of at least 1.0 on targets does not conflict with S5a: in the kernel gate both arms run
  the same pool and early-hit policy, so the ratio judges the kernel only; S5a's serial "not slower" check stays a
  separate rule with its statistic fixed in F2's manifest.
- **Notes for the next revision (no answer needed).** F5b gets its own stop conditions, as IG-S-D5 requires "each
  with its stop condition": a puzzle mismatch stops the cell, and a failure or a cohort incomplete at a ceiling is
  recorded as such. Phase 0's gate for the pool's enablement reads "(F2 and F5b)" instead of "(F2)".

## Plan version 4 (plan author, 2026-11-15)

`plan.md` is revised to version 4. It takes in the corrections of the joint report on version 3 (JV3-S01 to
JV3-S09), the answers IG-S-Q26 and IG-S-Q27 and the analysts' two notes above. Version 3 is `plan.md` at
commit `2278b61` (before the cleanup). Version 4 ran nothing; the gate remains `not-evaluable-pre-freeze`. No
owner decision is needed, and IG-S-D1 to IG-S-D6 remain in force.

- **Section 5:** the confirmation step F5b with its stop conditions, after a five-seed pilot and a policy
  freeze in F2; the outcome-reuse rule of JV3-S03; the kernel gate's CPU statistic and the scope of the 0.95
  tolerance; the K2 admission note.
- **Sections 1, 2 and 4:** the workers sentence, Q's relation to MS08a, the "real-tier" wording, and butterfly
  Hell 1's scenario at 11.2 to 19.1 s.
- **Sections 6 and 7:** the pool's enablement rests on F2 and F5b.

## Analysts on plan version 4 (2026-11-15)

Opus (SA1) and Astra (SA2) checked version 4 (`plan.md` at `072612a`) independently against the joint report on
version 3, the answers IG-S-Q26 and IG-S-Q27, the analysts' notes and the source at `398c832`. **Version 4 is ready as
the planning basis. No follow-up question; no owner decision is needed.**

- **Fidelity:** JV3-S01 to JV3-S09 and the section 3 corrections are taken in word for word, butterfly Hell 1's
  phase-1 scenario at 11.2 to 19.1 s included; the F2 pilot, the policy freeze at the end of F2 and F5b with its stop
  conditions; the scope of the 0.95 tolerance and the CPU statistic as defaults until the targets are named; the
  pool's enablement on F2 and F5b in sections 6 and 7.
- **Arithmetic** checked: 13.04 / 26.09 / 72.33 %, 1 / 0.95 = about 5.3 %, 20 / 40 / 80 executions per cell.
- **Note (no answer needed):** `398c832` is MS08b (Two-String Kite), which also postdates the checkpoint Q: 18 of 520
  hashes and four reference ratings changed by 1 to 13 points, no level change. The plan's sentence stays correct as
  pinned to `75b99e6`, its code anchors are unchanged, and F1 re-derives the baseline on the final catalogue.

## Open questions

None for the Sudoku plan (2026-11-15).

## Plan version 5 round (2026-11-27)

The request and set-up are in [request-v5.md](request-v5.md). The owner answered Q-IG5-1 to Q-IG5-4 with option (a)
on 2026-11-27 (Discord, 05:52 to 05:55 +07:00); both SAs accepted the answers. The full text of the questions and the
answers is in this file at commit `a9a013da`; [plan.md](plan.md) records them in its Decisions table.

Q-IG5-7 was answered (b) on 2026-11-27; its full text is in this file at commit `806ef940`.

Q-IG5-8 was answered (a) on 2026-11-27; its full text is in this file at commit `fab92987`.

Q-IG5-9 was answered (a) on 2026-11-28; its full text is in this file at commit `ae8f7ff2`.

Q-IG5-10 was answered (b) on 2026-11-28 (Discord, 11:46 +07:00); its full text is in this file at commit `61c9f699`.

### Q-IG5-11 — The Hell 1 route after the bounded diagnosis (plan O-2)

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra, from T21's diagnosis. **Date:** 2026-11-28.
- **Decision needed:** which route should Hell 1 take now that the bounded diagnosis is done: a named live-search
  hypothesis, a priced bank plan, a request to the rating feature, or no route for now?
- **Context and current state:** Hell 1 is unoffered, and it stays unoffered in this feature whatever the answer
  (plan §6.1 B-5): T22 requalifies all 135 cells, the Hell 1 cells included, and T23 keeps every Hell 1 cell out.
  IG-S-D3 allows more than the diagnosis only with a named hypothesis (B) or a priced plan (C); its condition that no
  bank is designed before the final catalogue is met, since the technique catalogue is frozen (plan §5.1, Phase 0).
  An exact Hell 1 puzzle needs both a score in the band [2,400, 3,600) and a
  technique of the Hell 1 tier, which is the deep Nishio step alone (`nishioDeep`, 2,600 points). T21 measured what
  the version-2 generator does when it is asked for Hell 1 (test-side, 1,187 s of machine time; nothing in the
  product changed).
- **Evidence:** `docs/improve-generating/hell1-diagnosis.md` (tables, definitions, source identity) and
  `generator/tests/artifacts/improve-generating-v5/evidence/T21/` (`summary.md`, `diag-1.jsonl` to `diag-5.jsonl`,
  `runs.txt`). The deep-step figures below are derived by
  `docs/improve-generating/evidence/sa-opus/t21-hell1/deep-steps.cjs` (`deep-steps.txt`), and the tier by
  `tier-probe.cjs` (`tier-probe.txt`) in the same folder.
  - 15 fresh requests (classic9, diagonalX and samurai, five seeds each, 120 s budget each, version-2 source
    `9f7ac2d9`): 15 approximate, 0 exact, 0 timeouts, 0 errors.
  - 18,554 candidates (the canonical rating solves of those requests): 13,041 below the band, 4,747 inside it, 766 in
    Hell 2, none unsolved.
  - Every inside candidate was floor-checked: 4,747 of 4,747 are solved by the techniques below the Hell 1 tier, so
    none of them needs the tier (the check assumes one solution; it is no uniqueness certificate).
  - 16 candidates used the deep step at all (all of diagonalX), and all 16 scored in Hell 2 (5,421 to 6,083). The 9
    with exactly one deep step carried 55,762 to 96,143 points of other work, where staying below 3,600 leaves room
    for about 1,970 points: 28 to 49 times too much.
  - MS18c's 13 variants other than classic4/classic6 had 0/117 exact (91 approximate, 26 timeouts; the whole matrix
    was 0/145). MS18e's mega12/mega16 cohort had 0/14 completed shallow fallbacks under 160 s/500 s guards. These are
    historical context, not a pooled comparable-yield estimate.
  - Bounds: one source, 15 requests and the candidates they rated; candidates outside the band were not
    floor-checked.
- **Options:**
  - **(a) A named live-search hypothesis:** the SAs first name a search mechanism and its expected effect, then a
    priced pilot needs your approval (IG-S-D3 (B)); a change that passes is generator version 3, with its own gates.
    The counts give no near miss to aim at: the closest single-deep-step candidate carries 28 times the room. In a
    later feature this costs nothing now, and T22 and T23 go ahead. In this feature it is a scope change: T22b and
    T23 wait for it, T22a's manifest is rebuilt on the changed source and approved again, and Hell 1 still stays
    unoffered in T23 unless you also lift B-5. Cost: unknown until the hypothesis is named; at least a design note, a
    priced pilot, an implementation task and its gates.
  - **(b) A priced bank plan** (Hell 1 puzzles found offline and served from a list): the final technique catalogue
    is already frozen; IG-S-D3's prerequisite is fulfilled. Under (b), bank feasibility is deferred until after T23 as
    a scheduling choice, not because IG-S-D3 requires waiting for T23. Zero observed hits leave distinct-root yield
    (a root is one distinct bank puzzle) and cost per accepted root unknown. A finite feasibility/verification budget
    can be priced without guaranteeing supply; it needs separate owner approval before any run. A bank would also
    change what a seed means for Hell 1. T22 and T23 go ahead unchanged.
  - **(c) A request to the rating feature:** the diagnosis becomes the input of the rating feature's Hell 1
    calibration (plan O-6 already names it). In this bounded sample the band and required tier never coincided; this
    does not prove a rating defect or rule out a search remedy. This feature only records the request (plan O-2 and
    O-6, the check-list; no code), and T22 and T23 go ahead unchanged. Hell 1 stays unoffered in this feature; later
    changes require separate approval and qualification.
  - **(d) No route for now:** Hell 1 stays unoffered, the diagnosis stays the record and O-2 stays open for a later
    feature. T22 and T23 go ahead unchanged.
- **SAs' recommendation:** (c). We recommend (c) as an investigation only, not authorization or proof of the
  necessity of a rating change. In this bounded sample the band and required tier never coincided (4,747 candidates
  inside the band without the tier; every use of the deep step scored in Hell 2), and no search mechanism is named
  that could close that gap. For (b), zero observed hits leave distinct-root yield and cost per accepted root
  unknown; a finite feasibility/verification budget can be priced without guaranteeing supply and needs separate owner
  approval before any run. (d) is also sound if you prefer to keep the question open without a request.
- **What is blocked meanwhile:** nothing now. Only (a) in this feature would hold T22b and T23, so please answer
  before, or together with, Q-IG5-12 (the approval of the qualification manifest that T22a has priced).
- **How to answer:** reply `Q-IG5-11 a`, `b`, `c` or `d`; with (a), say whether it is for this feature or a later
  one.

**Answer (owner, <date>):**

### Q-IG5-12 — Approve the qualification manifest for T22b?

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra, from T22a's manifest and report. **Date:** 2026-11-28.
- **Decision needed:** may T22b run the one complete requalification priced in `qualification.json` (an approved total
  of 11,558 s, about 3 h 13 min of machine time), and under which rule for a cell that runs longer than its own bound?
- **Context and current state:** Q-IG5-4 (a) decided one complete current-source run of the unchanged protocol
  (`qualify.js`, 135 cells, `--jobs=4`, the 120 s guard, complete cohorts) after every approved change, under its own
  priced manifest (plan §4.9, §8.3). T22a priced it and generated nothing; no pilot or admitted item comes before it
  (Q-IG5-10 (b)). The 135 cell runs use the shared lock and 540 s kill; the four file-only invocations remain
  unlocked. T23 then publishes only the cells that pass, after your acceptance; Killer Hard and Expert and every
  Hell 1 cell stay out.
- **Evidence:** `generator/tests/artifacts/improve-generating-v5/manifests/qualification.json` (approval null) and
  `generator/tests/artifacts/improve-generating-v5/evidence/T22a/report.md`; the risk figures are computed by
  `docs/improve-generating/evidence/sa-opus/t22a-review/early-stop-risk.cjs` (`early-stop-risk.txt`).
  - 138 families, 139 invocations: 135 locked cell runs (31 to 436 s each, 11,078 s in all), the merge (300 s), two
    identity checks (120 s) and the orchestrator's check (60 s): 11,558 s. No cell bound is above 450 s (the largest:
    samurai/hell1 and mega16/hell1, 436 s). Identity: sourceBaseCommit 9630c03c3a67a7e100d4bd433b76f0efb5cc885b;
    engine.commit 9630c03c; engine.sources 4400c6feff29f8f7 unchanged; qualifier `c0ef0d25...fd77` (unchanged since
    MS18c); rating version 3.
  - A cell's bound is 1.5 times its MS18c time (its request times shared by the four jobs) plus 30 s. By MS18c's own
    wall times the cells take 5,759 s (about 1.6 h), each inside its bound (the closest: flower/nightmare, 280 of
    285 s).
  - 54 of the 135 cells stopped early in MS18c (26 on misses, 28 on time, after 9 to 53 requests), so their bounds
    price only those requests. In scenario C the 39 of them other than Hell 1 complete a first round of 40 requests at
    their MS18c request times: the cells take about 6,975 s, 9 cells pass their own bound (the most:
    samurai/nightmare, about 475 of 303 s) and none reaches 540 s. Scenario C assumes MS18c stopping/times for every
    Hell 1 cell; T21's three variants and fresh seeds do not establish that assumption. It is not an upper bound.
    Source variance, tails and imbalance can also exceed 540 s in a first round.
  - A cell that also gets a second round (30 to 35 hits of 40 add 60 seeds) can pass 540 s: samurai/nightmare would
    need about 1,070 s or more for 100 requests, sohei/nightmare and mega16/nightmare about 570 to 600 s. A killed
    invocation supplies no accepted complete result; any file left behind is not merged, and T22b stops. These are
    estimates from MS18c's times, not measurements of the final source.
- **The admission rule of (a) and (b):** for qualification only, pool unused allowances within the approved total.
  Before each cell reserve its full 540 s ceiling plus the remaining file-only bounds; if uncovered, stop for an owner
  amendment. Enforce file-only deadlines and charge all actual time; no borrowing from another manifest. With this
  gate the run never uses more than 11,558 s. Rechecked: it would not stop for want of allowance with MS18c's times
  (the smallest slack before a cell 4,880 s) or in scenario C (3,744 s); a 540 s kill stops the run in any case.
- **Options:**
  - **(a) Approve as priced, with the pooled gate:** a cell that runs past its own bound but ends before 540 s keeps
    its result and its whole time is charged; T22b stops on a failed or killed cell, on a file-only invocation past
    its deadline, or before a cell that the gate does not cover. The run uses at most 11,558 s.
  - **(b) Approve as priced, with the same gate, but stop at every cell that passes its own bound:** each stop waits
    for a ruling and the run then resumes; in scenario C, about 9 stops. The run uses at most 11,558 s.
  - **(c) Re-price first:** T22a prices the 39 early-stopped cells other than Hell 1 on a complete first round, which
    adds about 1,414 s (12,972 s in all), takes one more short T22a round and puts samurai/nightmare above the 450 s
    admission limit, itself a question; the risk of a 540 s kill stays.
  - **(d) No requalification in this feature:** T22b and T23 do not run and the offers stay as published; this
    reverses Q-IG5-4 (a).
- **SAs' recommendation:** (a). Under the gate the approved total covers scenario C with about 3,700 s of slack.
  Stopping at an overrun (b) gains no information, because the cell's result is kept either way, and could pause the
  run about nine times; re-pricing (c) costs a round and does not remove the risk of a 540 s kill, which remains under
  every option.
- **What is blocked meanwhile:** T22b, then T23. The repository-path fix is applied; approval refers to the final
  committed manifest. Please answer Q-IG5-11 before or together with this question: only its option (a) in this
  feature would change the source and void this manifest.
- **How to answer:** reply `Q-IG5-12 a`, `b`, `c` or `d`.

**Answer (owner, <date>):**
