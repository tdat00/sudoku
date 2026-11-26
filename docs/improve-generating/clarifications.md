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

The request and set-up are in [request-v5.md](request-v5.md). The questions below come from the joint report on plan
version 5, round 1 ([report.md](report.md), [plan.md](plan.md)), revision 2 after SA-Astra's review of the first draft
([sa-astra/round-1-draft-review.md](sa-astra/round-1-draft-review.md)). There is no question for the supervisor: the
SAs have no open disagreement. Later owner gates, not questions now: the priced validation manifests of plan 8.3 (the
foundation self-checks, the validation campaign after T03, the qualification before T22); the pool's enablement
(IG-S-D1) only if the admission profile T14 admits a pool item; and the Hell 1 route (OD-S3) after the diagnosis T21.

### Q-IG5-1 — Scope and order of plan v5 (amends IG-S-D2 and IG-S-D5)

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint report, round 1). **Date:** 2026-11-27.
- **Decision needed:** Do you approve the serial-first scope and order of plan v5 and the new realization of
  IG-S-D2/D5, retaining separate owner approval of the priced validation manifests described in plan 8.3?
- **Context and current state:** Plan v4 put a harness repair and a staged frozen round (F0 to F6) first, then the
  selective attempt pool S5a (IG-S-D1, D2, D5). On the frozen catalogue the time sits in the new finders and in the
  dig's bounded solves. Several named high-time requests, including the measured p50 examples on large boards, are
  exact on attempt one; S5a alone cannot accelerate that first attempt. These samples do not establish the attempt
  distribution of every slow cell or its p95 tail. Plan v5 builds a new current-source harness (D2's parity and
  no-fallback rules kept), then the equal-result kernels N1, N2, N3 and N6 (and N4 if admitted) with the provenance work
  (version field, history v2, wire v2), then version 2 (Q-IG5-2), the anytime result (Q-IG5-3), the bounded Hell 1
  diagnosis and one requalification (Q-IG5-4). Every F0 to F6 obligation keeps a place (plan 4.2); F2 and F5b apply only
  if a pool is admitted; the kernels start on the analyses' profiles, before the post-kernel profile, which changes
  D5's order. Each kernel must keep every output identical (harness), keep the 520 regression hashes (check-only
  `perf.js` runs inside an approved manifest) and pass a paired timing gate on fresh seeds. No campaign price is
  established yet: plan 8.3 has the foundation self-checks priced first and the validation campaign priced after T03,
  each for your approval (for scale only, on the old source: the MS18e complete quick sets took 673.839 s, the MS16
  complete 520-hash recording 380.8 s). Saved history keeps a compact result: a restored puzzle shows its solution,
  structure and final puzzle, not the original full generation replay (plan 4.5, TD-7).
- **Evidence:** [report.md](report.md) sections 3 to 8; [plan.md](plan.md) 3.4, 4.2, 4.3, 4.5 and 8.3;
  `sa-opus/round-1-analysis.md` 3.3 and 5.8; `sa-astra/round-1-analysis.md` 3.2 to 3.6;
  `sa-astra/round-1-draft-review.md` findings 1, 2 and 4; `evidence/sa-opus/logs/plain-p50-*.jsonl`,
  `plain-p95-*.jsonl`; `evidence/sa-astra/request-pair-*.json`; `docs/difficulty-v3/release-v3.md:72-84`;
  `docs/difficulty-v3/evidence/MS16/evidence.md:195-196`.
- **Options:**
  - **(a)** Approve the staged scope and the D2/D5 mapping, with the separate validation admission and price gates of
    plan 8.3. Consequences: foundation implementation can proceed after the plan is final; timed validation and heavy
    check-only commands run only within their explicitly approved manifests. This answer does not authorize an
    unpriced campaign or an automatic overrun allowance. Saved history restores the stored puzzle without its original
    full generation replay; no pool now; the old phase-0 adapters stay unrepaired unless a pool item is admitted.
  - **(b)** Plan v4's order: the repair, the frozen round F0 to F6 and the selective pool first, kernels afterwards.
    Consequences: repair and pool work is paid first; any pool benefit is limited to eligible independent work, while
    the serial finder and model-construction costs remain until the kernel tasks land.
  - **(c)** Broader early kernel-and-pool scope, but with the audit's contract errors corrected, N8, B1 and B2
    versioned where required, and separately priced proof and device gates. Consequences: more scheduler and
    verification work before delivery. This is not authorization to ship the known-bad N4 replay, call N8
    equal-result, or weaken the frozen rating contract.
- **SAs' recommendation:** (a).
- **What is blocked meanwhile:** the final plan, the task pack and every implementation task. With (a), foundation
  implementation can proceed once the plan is final; timed validation and heavy check-only commands also wait for their
  approved manifests (plan 8.3).

**Answer (owner, 2026-11-27 05:52 +07:00, Discord ai-ws-2):** "Q-ig5-1 a" — option (a).

### Q-IG5-2 — OD-S1: generator version 2 = B1 and S7-tail

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint report, round 1). **Date:** 2026-11-27.
- **Decision needed:** Do you approve a generator version 2 made of B1 (predictive refusal in the ordinary bounded
  oracles) and S7-tail (a bounded full-grid tail with a total ceiling), activated once after the provenance work, with
  the artifact refresh its activation task lists?
- **Context and current state:** The full-grid search runs without limit from its 50th restart: S-AV11 (jigsaw9 Expert
  seed 1111) took 342.092 s in MS18e, including 335.179 s summed across five full-grid calls, and later per-fork probes
  identify grid 4's unbounded continuation as the exceptional path (they do not measure its exact fraction of that
  sum). The guided dig spends much of its time in bounded solves that end as refusals (about 70 % of the measured
  mega16 Nightmare request). B1 stops such a solve once the score bound proves the refusal; S7-tail bounds only the
  tail after restart 50. Both change the generator's internal path, so IG-S-Q04 and IG-S-Q07 put them under a version,
  and IG-S-Q01 requires the version field and history v2 first (plan T09 to T12). What users would see: with B1 the
  puzzle, rating, exact flag and attempts were equal on 13 of 13 measured requests, some Generation Steps lines say
  "too hard" instead of "the solver did not finish", and a request bound by an inherited budget can finish where it
  failed; with S7-tail a puzzle changes only when its grid search reaches restart 50 (none of 21,978 MS18c grid forks
  and none of the 160 regression-seed grids), and S-AV11 returns its archived puzzle in about 6.4 s.
- **Evidence:** [report.md](report.md) 3.3 (B1, B2), 6.1 and 6.7; [plan.md](plan.md) 4.6;
  `evidence/sa-opus/logs/b1-profile.json`, `ab-b1-compare-puzzle.txt`, `ab-b1-compare-log.txt`,
  `fullgrid-compare-jigsaw9.json`, `fullgrid-regression-seeds.json`; `evidence/sa-astra/cross-census.json`,
  `cross-tail.json`, `cross-tail-archive.json`, `cross-contracts.json`.
- **Options:**
  - **(a)** Version 2 = B1 and S7-tail. Consequences: in the exploratory measurement (the phase-1 kernels with the
    known-incomplete N4 replay, plus B1) the measured mega16 Nightmare request ran 3.96x faster; S-AV11 is bounded; no
    regression hash is expected to change (A); a few pinned Generation Steps texts may be refreshed in T18's listed
    artifact refresh.
  - **(b)** No version 2, equal-result work only. Consequences: mega16 Nightmare stays projected near 37 s against its
    30 s budget; the S-AV11 tail stays unbounded up to the 120 s guard; B1's saving (13 to 56 % of the measured
    Nightmare requests) is lost.
  - **(c)** Version 2 with Neon's B2 as written (Luby or a threshold of 200 from the first restart for Jigsaw) and B1.
    Consequences: the 200-based schedules change about one fifth of the measured Jigsaw generation grids. Six
    regression seeds have a changed first grid, putting twelve normal/master recipes at risk; the number of changed
    selected-puzzle hashes is not measured. The ordinary-grid saving is about 1.3 ms per grid in that experiment, not a
    whole-request speed factor. The Jigsaw cells would need requalification.
- **SAs' recommendation:** (a).
- **What is blocked meanwhile:** T15 to T18, which exist only if version 2 is approved. Phases 0 and 1, the anytime
  result (if Q-IG5-3 is approved) and the Hell 1 diagnosis are not blocked.

**Answer (owner, 2026-11-27 05:54 +07:00, Discord ai-ws-2):** "Q-ig5-2 a" — option (a).

### Q-IG5-3 — OD-S2: the anytime (time-limited) result at the 120 s guard

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint report, round 1). **Date:** 2026-11-27.
- **Decision needed:** When a request reaches its 120 s guard, should the generator return the best puzzle it has
  already fully checked, marked as time-limited, instead of failing, with that guard counted as request wall time in
  every mode?
- **Context and current state:** Today a timed-out request returns nothing, although the keeper or a completed sample
  may already hold a unique, canonically rated puzzle; the worker posts no checkpoint. A desktop requalification does not
  measure slow devices or exceptional seeds. Plan 4.7: checkpoints only for fully validated candidates, compared by one
  declared rule (quality, then attempt, source rank and ordinal); at the request-wall guard the best one is returned
  with `timed: true` and the warning "The time limit was reached, so this is the best checked puzzle found so far. Its
  seed may not give this puzzle again." (Vietnamese in plan 4.10); it is stored in history as time-limited, never cached
  and never exported as its seed's result; without a checkpoint the request fails as today; cancellation stays a
  cancellation. The current single-worker and main-thread clients charge 120 s of active execution, excluding time
  handed back between slices. Option (a) also authorizes the proposed request-wall deadline in these modes, counting
  elapsed waiting time; the prior IG-S-Q02 decision expressly covered the pool. Background and slow-device outcomes can
  therefore change even if the puzzle-search algorithm is unchanged. The request starts at the accepted `generate`
  call, readiness and startup waiting included; a busy main-thread piece observes the deadline at its next safe
  boundary. A future pool would consider every validated checkpoint it received.
- **Evidence:** [plan.md](plan.md) 4.7 and 4.10; [report.md](report.md) 3.3 (B3) and 6.8;
  `generator/js/worker/gen.worker.js:13-16, 194-230`; `generator/js/worker/worker-client.js:23-31`;
  `generator/js/engine/digger.js:1461-1511, 2148-2187`; `sa-astra/round-1-analysis.md` 5.4;
  `sa-astra/round-1-draft-review.md` finding 5.
- **Options:**
  - **(a)** Yes, in phase 2 (T19, T20), independent of any pool, with the request-wall deadline in the single-worker and
    main-thread modes as well. Consequences: two new shown texts and a history note in both languages; a time-limited
    result depends on the device and says so; requests on slow or background devices count waiting time against the
    guard; two medium tasks.
  - **(b)** Defer to a later feature. Consequences: timeouts keep returning nothing; no checkpoint work now; the guard
    keeps counting active time.
  - **(c)** No: keep the timeout failure and the active-time guard.
- **SAs' recommendation:** (a).
- **What is blocked meanwhile:** T19 and T20 only; they follow T18, or T14 if version 2 is not approved.

**Answer (owner, 2026-11-27 05:54 +07:00, Discord ai-ws-2):** "Q-ig5-3 a" — option (a).

### Q-IG5-4 — Requalification and publication

- **Addressee:** owner. **Raised by:** SA-Opus and SA-Astra (joint report, round 1). **Date:** 2026-11-27.
- **Decision needed:** Do you authorize one complete requalification under the unchanged protocol after the approved
  changes, and the publication of the levels that pass once you accept them?
- **Context and current state:** Offers come only from a complete record: the merger requires the full 15 x 9 matrix,
  jobs four and the current source identity, so a partial run cannot be merged as an unchanged-protocol final record.
  Phase 1 changes no puzzle and version 2 only named paths, so mostly times move; nine cells are hidden only for time
  today (plan 3.1). `PERF_TARGETS` holds targets for the offered cells only, so publishing a new offer also needs its
  target under the documented new-cell rule. S-OD7 and Hell 1's status are kept whatever the results.
- **Evidence:** [plan.md](plan.md) 3.1, 3.3, 3.4 and 4.9; [report.md](report.md) section 5, item 11;
  `generator/tests/fixtures/qualification-records.js:427-432, 483-492, 535-544`;
  `generator/tests/fixtures/perf-helper.js:57-98`; `docs/difficulty-rating/qualification.md`.
- **Options:**
  - **(a)** One complete run after the closure of every approved change (T18 and/or T20), then publication of the
    passing cells after your acceptance. Consequences: one complete qualification under a separately priced and
    approved manifest; offers change once after acceptance. MS18c's approximately 2.8 hours is historical context, not
    this run's bound or its authorization price. Accepted publication includes the explicitly listed target-data and
    document alignment under the existing new-cell rule; it does not authorize recalibrating retained targets or
    claiming an unrun GP result.
  - **(b)** Diagnostic runs of the nine cells only, no new offers. Consequences: cheaper; nothing is offered again; a
    complete run is still needed later.
  - **(c)** A new partial-publication protocol. Consequences: a change to difficulty-v3's qualification protocol, to be
    designed and approved separately.
  - **(d)** A complete run after phase 1 and another after the later changes. Consequences: twice the qualification
    work; earlier offers for the cells phase 1 alone brings inside.
- **SAs' recommendation:** (a).
- **What is blocked meanwhile:** T22 and T23 only.

**Answer (owner, 2026-11-27 05:55 +07:00, Discord ai-ws-2):** "Q-ig5-4 a" — option (a).
