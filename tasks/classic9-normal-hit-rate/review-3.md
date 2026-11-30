# Review 3 — T06 resume after the owner's dispositions

- **Reviewer / date:** SA-Astra, 2026-11-30.
- **Reviewed state:** `a5f9c4460990db1c12fbcc854ca8a808aee0989e`; T06 entry
  `ae34db835b8262cbea2a08731e7011dcc56767a3`; the developer's existing 55-edit working tree.
- **Decision:** **accept** the amendment and ruling T06-SP2-R, including the resume instructions in
  `ruling-T06-2.md` §6. No blocking finding or new owner question remains.
- **Boundary:** I changed only this review. The developer's code, ledger and first-run evidence were read-only;
  no puzzle generation, rating, manual/GP/qualification run or quick-suite run was performed by this review.
- **Evidence labels:** **[V]** checked in source, records or a read-only/in-memory verification; **[A]** a procedural
  recommendation, not an observed failure.
- **Paths:** `O` is `docs/classic9-normal-hit-rate/evidence/sa-opus`; the developer's task evidence is
  `docs/classic9-normal-hit-rate/evidence/T06`.

## 1. The owner's answers are implemented exactly

The answers in Discord **1576826681115676864**, 2026-11-30 12:06 +07:00, are:
`Q-c9n-pub-2 a q-c9n-pub-3 a`.

| Decision | Verified result |
|---|---|
| Q-c9n-pub-2 (a): withhold Jigsaw 9 Expert | **[V]** S1/S2 restore `jigsaw.js` and its manual suite to their entry bytes. The level is absent from the offered set, its active §9.1 target is absent, and the final total is **87**, not 88. No other offer is removed. |
| Preserve the measurement, distinguish the owner override | **[V]** All 135 table rows retain their measured numbers. Only the Jigsaw Expert verdict changes to `hidden (withheld: owner decision Q-c9n-pub-2)`. Its 40 requests, 36 hits and 9.09 s p95 remain. The added section explains the distinction. The raw T04 JSON/table are not edited. |
| Q-c9n-pub-3 (a): align the two retained CV6 budgets | **[V]** Exactly two `BUDGET_MS` values change: extra-regions Easy **200 ->2185**, Wordoku Normal **250 ->2921**. Jigsaw Expert's 900 and every other budget stay unchanged. These are base budgets, not the factor-2 limits. |
| No re-run | **[V]** The resume explicitly skips steps 1-7 and 10-12, prohibits `MANUAL-T06` and all other manual/GP/qualification/recording commands, preserves the first-run records and uses new `-2` outputs for the repeated file/focused checks. |

The two remaining §9.1 targets stay **2185 and 2921 ms**, and the existing 85 targets are unchanged. The shared
extra-regions Easy budget does not publish Hyper Easy; Hyper's support list is unchanged.

## 2. Layered edits, hashes and current working state

**[V] Independently reproduced both paths, entirely in memory:**

1. Read the 14 entry files with `git show ae34db83:<path>`; apply A1-P5 exactly once (55 edits), reproduce the
   step-7 table splice, then apply S1-S39 exactly once.
2. Read the developer's current 14 files without changing them; first verify that they equal the 55-edit
   intermediate state, then apply only S1-S39.

Results:

- The actual developer start state matches **14/14** intermediate files.
- The two paths produce identical final bytes, matching **14/14** amended step-8 SHA-256 values.
- Both Jigsaw files equal their normalized entry checkout bytes.
- There are **12 publication-file changes**, not 14. The tracked allowance ledger is already changed by the
  completed first run, so **13 tracked changed files** is the correct final expectation.
- The resulting JavaScript parses. No statement, seed formula, fixed diagnostic corpus, rating rule, generator
  version or fixture outside the named changes is altered.
- The final page differs from T04's measured 135-row table in **only the single verdict** above.

The final publication identity `24ace0984a0a2c59` is recorded by the pack author's real identity tool on those
same final bytes (`sp2/validate-sp2.txt`); the qualifier hash, attempt policy and rating version remain equal.
The source identity before the disposition, `468efabe824e9728`, stays historical rather than being substituted
into first-run evidence.

## 3. Support checker and evidence

**[V]** Exercised the real `check-support.cjs` main function with the final source edits served in memory and a
fresh registry for each call:

| Case | Result |
|---|---|
| Current intermediate tree, no option | exit 0, 88 cells |
| Current tree with `--withhold=jigsaw9/expert` | exit 1: the tree still offers the withheld level |
| Final tree with that option | exit 0, **15 variants /87 cells**, explicit withheld suffix |
| Final tree without the option | exit 1: the raw record still offers Jigsaw Expert |
| Duplicate withheld cell | usage exit 2 |
| Withholding a cell the record does not offer (`jigsaw9/hell1`) | usage exit 2 |
| Malformed cell syntax | usage exit 2 |

The raw qualification file's SHA-256 was unchanged before and after these checks. The option adjusts a copied
comparison set, not the measured record or the registry.

**[V] First-run evidence:** read all seven real `manual/*.json` records. They are complete and source-stable,
with time factor 2: **17 tests, 13 passed, 4 failed, 0 skipped**. Their failure messages retain:

- Diagonal X Easy: `559.0473000000002 < 400`;
- Jigsaw Expert I5: `0.8 >= 0.9` (16/20, classified as availability by ruling T06-SP2);
- Jigsaw Expert CV6: `10636.0743 < 1800`;
- Wordoku Normal: `600.8294999999998 < 500`.

The original assertions failed; the amendment does not relabel them as passes. Withholding removes the new public
Jigsaw Expert registrations from the final offered population. For the other two checks, comparison with the
aligned limits **4370 and 5842 ms** is explicitly retrospective and not a new execution.

**[V] Final-byte quick pre-checks:** the eight JSON Generator records and the Player record under
`O/pack-precheck/t06/sp2/run-3/` are complete and source-stable: **4953 /3014 tests**, zero failures or skips.
The six focused suites account for **269** passing cases. Inspection of `qs-run-sp2.ps1` confirms that it builds
the entry +55-edit +table +39-amendment overlay, checks its hashes, and uses the lock for those pre-check runs.
These records do not replace the developer's prescribed single final quick-set run.

The retained file-only inventory is consistent: **1051 ->1062**, with the two newly offered populations,
their two CV3 registrations and the renamed Wordoku refusal; no public Jigsaw Expert registration remains.
The fixed diagnostic ladders may still include the hidden level, as at entry.

## 4. Resume execution and traceability

**[V]** The operational sequence is concrete:

`R1 -> S1-S39 -> step 8 -> both step-9 blocks -> steps 13-17`.

- R1 checks the existing intermediate hashes and required records, rejects existing `-2` outputs and does not
  demand a clean checkout or recreate `entry.txt`.
- The resume does not reset or reapply the developer's initial work. Its two Jigsaw reversals are explicit.
- Hash/support/focused results use `hashes-2.txt`, `support-after-2.txt`, `focused-2.txt` and `focused-2.json`.
- The final quick sets are the existing eight disjoint Generator shards and the one Player run.
- Jigsaw source/test files become Frozen after their exact reversals. `MA`, the fixtures and the accepted T04
  record remain protected.
- All **11** PowerShell blocks in T06 parse with their own working directories, error policies and assigned
  variables.
- The owner-decision rows, D11/D12/D14, B6/T11/T12, P5 and N4/N13/N15/N16 route to the amendments, evidence or a
  named follow-up. N15 does not silently authorize another heavy run.
- EN/VI guides agree on **87 offers**, Jigsaw Expert withheld, **52** offered cells below one second, and the
  two budget alignments. The remaining contrast count is seven. The screenshot instructions now show two
  additions, an unchanged Jigsaw selector, and **85 ->87** published offers.

Ruling §6 correctly preserves the raw 13/17 report, cites both owner answers and forbids a retry. The no-merge
condition and the orchestrator's responsibility for the eventual push/PR remain unchanged.

## 5. Non-blocking precision and commit notes

These do not change the reviewed final bytes or require another technical review.

1. **Avoid needless writes to first-run records.** Step 16 still lists old text files for `NORM`, although the
   resume calls them immutable. **[V]** I checked the actual first-run text files: they are already canonical and
   normalization is byte-idempotent on this start state, so this is not a present evidence-content defect.
   **[A]** Prefer this exact step-16 wording:

   > `NORM` only the resume's new text files (`start-2.txt`, `hashes-2.txt`, `support-after-2.txt`,
   > `focused-2.txt`, `identity.txt`, `diff.txt`); leave first-run files untouched and let `FMT` inspect them
   > read-only. Then run `FMT`, `SCOPE` and `GUARD-HEAD`.

2. **Separate starting code from frozen evidence.** In ruling §6, the paragraph beginning “Keep your
   uncommitted work as it is” can be made unambiguous as:

   > Retain the current 55-edit code and step-7 table as the starting state for R1; do not reset or reapply them.
   > After R1, change those files only through S1-S39. Keep the ledger and every listed first-run evidence file
   > unchanged; never edit or overwrite those records.

   The subsequent explicit S edits already establish that intent.

3. **Mark superseded risk text as historical.** D12 and N13 in the plan/check-list still begin with present-tense
   “unverified / have not run yet” text before appending the actual results. Their later dispositions are clear,
   but the opening can instead say:

   > The initial risk was investigated by `MANUAL-T06`: 13/17 passed and four numerical failures were classified
   > by ruling T06-SP2. The owner disposed of them through Q-c9n-pub-2 and Q-c9n-pub-3; the final budget definitions
   > have not been re-run.

4. **Pack-input commit:** include this new `tasks/classic9-normal-hit-rate/review-3.md` with the reviewed pack
   paths before resuming, so it is not an untracked change under the task's Frozen `tasks/` path. Do not stage
   the developer's production changes, ledger or first-run evidence as part of that ruling commit.

## 6. Review method and preservation

Read-only git reads, literal-edit application to strings, syntax parsing, SHA-256 comparisons, pure budget/table
comparisons, support-check calls with in-memory source overlays and reads of retained result JSON.
I did not execute `validate-sp2.ps1` against the working tree, run any generation suite, normalize any developer
file, modify a first-run record or change the ledger. Only this review is new.
