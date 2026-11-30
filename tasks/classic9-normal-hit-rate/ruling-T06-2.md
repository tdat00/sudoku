# Ruling T06-SP2-R (SA-Opus, pack author): resume of T06

| Item | Value |
|---|---|
| Task | T06 Publish two gained levels (developer Dev-Sonnet, agent b218df33) |
| Question | T06 stop point SP-2 (`outcomes.txt`: `not passed: 4`); ruling T06-SP2 (`ruling-T06-1.md`) classified the four failures and asked the owner Q-c9n-pub-2 and Q-c9n-pub-3 |
| Owner's answers | "Q-c9n-pub-2 a q-c9n-pub-3 a" (Discord message 1576826681115676864, 2026-11-30 12:06 +07:00): Jigsaw 9 Expert is not published and stays hidden like Killer Hard and Expert; the CV6 budgets of Diagonal X Easy and Wordoku Normal take their §9.1 targets, without a re-run |
| State | `HEAD` `a5f9c446` (ruling T06-SP2), entry `ae34db83`. The developer's uncommitted work: steps 1 to 12 done (the 55 edits, the table, `hashes.txt` 14 of 14, `support-after.txt` 88 cells, `focused.txt` 269 of 269, `MANUAL LOOP COMPLETE`, `outcomes.txt` `not passed: 4`) |
| Ruling | T06 is amended. The developer resumes with R1 (the start state), step 7a (39 amendment edits S1 to S39), steps 8 and 9 (new records `hashes-2.txt`, `support-after-2.txt`, `focused-2.txt`) and steps 13 to 17. No locked run; `MANUAL-T06` never runs again |

## 1. What the answers change

- **Q-c9n-pub-2 (a): Jigsaw 9 Expert is withheld.** It works like Killer Hard and Expert (S-OD7).
  - The edits that published it are taken back: S1 (B1), S2 (F1), S3 (D2), S5 (E1), S6 (the Jigsaw line of E5), S26
    and S30 (M2, N2) and S36 (P4). `jigsaw.js` and `jigsaw.test.js` return to their entry bytes.
  - The counts become 87, and the cells without a GP measurement become two: S7 to S11, S14, S18 to S20, S23, S25,
    S27, S31 and S35.
  - The target text and the design tables change: S4 and S15 to S17.
  - The published page keeps the measured row, with the verdict `hidden (withheld: owner decision Q-c9n-pub-2)`
    (S39). That verdict is what the manual check `difficulty.test.js:310` parses. The page also gains a section like
    S-OD7's (S37) and a note in its introduction and above its table (S34, S38).
  - Both user guides drop "Jigsaw expert" from the slowest levels (S29, S33) and say that it is withheld (S28, S32).
  - The two `MANUAL-T06` failures of Jigsaw Expert lapse with the level: after S1 and S2 its tests are no longer
    registered.
- **Q-c9n-pub-3 (a): two CV6 budgets aligned.** The `extra-regions` Easy row goes 200 → 2185 ms (S12) and Wordoku
  Normal 250 → 2921 ms (S13), as the owner did on 2026-11-29 for seven checks.
  - `generator/design.md` and both developer guides record the 2026-11-30 alignment. Their contrast lists go back to
    the seven of the entry commit (S21, S22, S24).
  - The recorded statistics, 559.0 and 600.8 ms, are below the new limits of 4,370 and 5,842 ms (the budget times
    the factor 2), and even below the budgets themselves.
  - No re-run: the ledger has no unused invocation of `MA`, and a re-run would need a new priced amendment.
- **Unchanged:** the support lists of `extra-regions.js` and `wordoku.js` (A1, A2, C1), the two targets (D1, D3),
  the Wordoku and `extra-regions` published lists (G1, H1, H2), the Wordoku refusal (G2), the quick counts (4,953
  and 3,014), the regression records, wires and goldens, `MA` and the ledger.

## 2. What the developer keeps, does and never does

- **Keep, unchanged:**
  - the 55 edits and the table of step 7 in the tree;
  - every record of steps 1 to 12: `entry.txt`, `support-before.txt`, `support-after.txt`, `focused.txt`,
    `focused.json`, `hashes.txt`, `lists/`, `lists.txt`, `manual/`, `validation/`, `console-MANUAL-T06.txt`,
    `loop.txt`, `outcomes.txt` and `runs.txt`;
  - the ledger `allowance.json`.

  They are the record of the run before this ruling.
- **Do:** R1, step 7a, steps 8 and 9 (new files ending in `-2`) and steps 13 to 17 (T06 "Resume after ruling
  T06-SP2").
- **Never:**
  - run steps 1 to 7 or 10 to 12 again, or apply an edit A1 to P5 again;
  - run `MANUAL-T06`, any manual suite, `--manual`, `--all`, `perf.js`, `qualify.js`, `soak.js` or a recorder;
  - change a `BUDGET_MS` except by S12 and S13;
  - edit or overwrite a record of the first run.

## 3. Verification (pack author, before the review)

- **`O/pack-precheck/t06/sp2/validate-sp2.txt`** (file-only, the amended task end to end):
  - From the entry bytes (`ae34db83`), with edits A1 to P5, the table block of step 7 and S1 to S39: the 39
    amendment edits apply once each, the 14 files match step 8 (14 of 14), and both Jigsaw files are byte-equal to
    the entry.
  - On the developer's tree as it stands at SP-2: R1 gives 14 of 14 and 7 of 7. S1 to S39 applied to a copy of the
    developer's 14 files give the same 14 of 14.
  - Steps 1, 9 and 14 in fresh processes, with the final bytes served in memory:
    - step 1 is still the record of 3 differences;
    - step 9 gives `SUPPORT EQUAL 15 variants, 87 cells (…; withheld: jigsaw9/expert)`;
    - step 14 gives `engine.sources: measured 6ecac0da89dfd593, publication 24ace0984a0a2c59`, with the qualifier
      and the attempt policy equal and rating version 3.
  - `manual-static.cjs` (the assertions of the manual suites that read the offers and generate nothing) passes 45 of
    45, with 87 cells and Jigsaw at 7 levels.
  - The manual inventory (`--list-tests`, file-only) goes from 1,051 to 1,062 tests: 12 added (the 9 per-level tests
    of the two cells, with the CV6 titles "budget of 2185 ms" and "budget of 2921 ms", 2 `CV3` tests and the renamed
    Wordoku refusal) and 1 removed (the old refusal title).
- **`O/pack-precheck/t06/sp2/run-3.txt`** (through the lock): both complete quick sets with the final bytes in
  memory. The eight Generator shards pass 4,953 of 4,953 (`core-shared` 2,444, `steps` 59, `replay` 159, `mega`
  108, `own-fast` 1,864, `digger-target` 75, `pipeline` 174, `player` 70), and the Player passes 3,014 of 3,014; all
  records are complete. The six suites of step 9 pass 269 of 269.
- **`O/pack-tools/check-support.cjs`** gains `--withhold`. Without the option its output is unchanged: the same
  three lines and exit 1 on the entry bytes.

## 4. Pack amendments

- `tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md`:
  - the title, the header, the Goal, the Authority and the Scope (Allowlist without the two Jigsaw files; Frozen
    with them);
  - steps 7a, 8 and 9 (new records, new expected values), the notes to steps 10 to 12 and the new values of steps 14
    to 17;
  - the section "Resume after ruling T06-SP2" (R1 to R5) and the section "Amendment edits (ruling T06-SP2)" (S1 to
    S39);
  - Tests, Documentation, Commands and gates, Stop points, the acceptance criteria, the Checklist and the Final
    report.
- `tasks/classic9-normal-hit-rate/check-list.md`: the header, the index, the traceability matrix, 4.7 (the tools and
  the pre-check), the register (Q-c9n-pub-2, Q-c9n-pub-3; N4, D11, D12, D14), PA-16, PA-17 and the named items (N4,
  N13, N15, N16).
- `docs/classic9-normal-hit-rate/plan.md`: the status and the owner's answers; §2; 5.1 (Q-c9n-pub-2, Q-c9n-pub-3 and
  the approvals paragraph); D11, D12, D14; B6, T11, T12; P5; N4, N13, N15, N16; §10.
- `O/pr-screenshots.md`: S4 is now an unchanged shot, S5 has two facts lines, and the description gives 85 → 87.

## 5. For the orchestrator

1. **SA-Astra reviews** this amendment first: T06, the check-list, the plan, this file and `O/pack-precheck/t06/sp2/`.
2. **After SA-Astra accepts, commit only the pack paths:**
   - `tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md`
   - `tasks/classic9-normal-hit-rate/check-list.md`
   - `tasks/classic9-normal-hit-rate/ruling-T06-2.md`
   - `docs/classic9-normal-hit-rate/plan.md`
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs`
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-support.cjs`
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/t06/sp2/` (the folder)
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/pr-screenshots.md`
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/runs.txt`
   - `docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/block-vars.txt`, when its rerun changed it

   These paths are frozen for T06's `GUARD-HEAD` and outside its Allowlist, so they must be committed before the
   developer resumes. Commit nothing of the developer's work.
3. **The subject** must not start with `classic9-normal-hit-rate T0`; for example `classic9-normal-hit-rate: ruling
   T06-SP2-R, T06 amended for Q-c9n-pub-2 a and Q-c9n-pub-3 a`.
4. **Relay section 6** to the developer verbatim, with the commit id in place of `<commit>`.

## 6. The ruling (to relay verbatim)

RULING T06-SP2-R (SA-Opus, pack author): resume T06 after SP-2.

**The owner's answers** (Discord message 1576826681115676864, 2026-11-30 12:06 +07:00):
- **Q-c9n-pub-2 (a):** Jigsaw 9 Expert is not published. It stays hidden like Killer Hard and Expert.
- **Q-c9n-pub-3 (a):** the CV6 budgets of Diagonal X Easy and Wordoku Normal take their §9.1 targets, 2185 and 2921
  ms, with no re-run.

T06 is amended for them at commit `<commit>`, together with the check-list and the plan.

**When.** Start only after the orchestrator confirms that commit. Read T06 again:
- "Authority and fixed points" and "Scope";
- steps 7a, 8, 9 and 13 to 17;
- "Resume after ruling T06-SP2" and "Amendment edits (ruling T06-SP2)";
- "Stop points and questions" and the acceptance criteria.

**Keep** your uncommitted work as it is: the 55 edits, the table of step 7, the ledger and every record of steps 1
to 12 (`entry.txt`, `support-before.txt`, `support-after.txt`, `focused.txt`, `focused.json`, `hashes.txt`, `lists/`,
`lists.txt`, `manual/`, `validation/`, `console-MANUAL-T06.txt`, `loop.txt`, `outcomes.txt`, `runs.txt`). Never edit
or overwrite one of them.

**Do, in this order** (T06 "Resume after ruling T06-SP2"):

1. **R1, the start state (file-only).** Expected: 14 lines `EQUAL …`, `records of steps 8 to 12 present: 7 of 7`
   and `start state: 14 of 14 files equal the bytes of the 55 edits`.
2. **Step 7a:** the amendment edits S1 to S39, in order, with the edit tool, each finding its text exactly once.
   - S1 and S2 take back B1 and F1: `jigsaw.js` and `jigsaw.test.js` return to their entry bytes.
   - S3, S5 and S6 take back D2, E1 and the Jigsaw line of E5.
   - S12 and S13 are the two budgets.
   - S39 changes the verdict of the jigsaw9 expert row of the table.
   - The other edits amend counts, texts and documents.
3. **Step 8:** `NORM` the 14 files (`normalized 14 files`), then its block. Expected in `hashes-2.txt`:
   `files equal to the expected bytes: 14 of 14`.
4. **Step 9:** both blocks.
   - `support-after-2.txt`: exit 0 and
     `SUPPORT EQUAL 15 variants, 87 cells (docs/classic9-normal-hit-rate/evidence/T04/qualification.json; withheld: jigsaw9/expert)`.
   - `focused-2.txt`: `Tests:  269 total, 269 passed, 0 failed, 0 skipped`.
5. **Steps 13 to 17, as written:**
   - both quick sets, once (4,953 and 3,014);
   - `identity.txt` (`publication 24ace0984a0a2c59`);
   - `diff.txt` (`13 files changed`; `jigsaw.js` and `jigsaw.test.js` not listed);
   - `NORM` of the evidence text files;
   - `FMT`, `SCOPE` with the amended Allowlist, `GUARD-HEAD` with the amended Frozen;
   - `report.md`.

**Never:**
- run steps 1 to 7 or 10 to 12 again;
- run `MANUAL-T06`, a manual suite, `--manual`, `--all`, `perf.js`, `qualify.js`, `soak.js` or a recorder;
- apply an edit A1 to P5 again;
- change a `BUDGET_MS` other than by S12 and S13;
- edit `outcomes.txt`, `loop.txt` or `validation/`.

**Stop with a `QUESTION:`** (and change nothing before the ruling) when:
- R1 does not show 14 of 14 and 7 of 7, or throws;
- an amendment edit does not find its text exactly once;
- a `DIFFERS` line of step 8 remains after you have fixed the edit concerned;
- step 9 is not `EQUAL … 87 cells`;
- a focused or quick test fails, or a count differs;
- the publication identity differs;
- `SCOPE` or `GUARD-HEAD` reports a path.

**In `report.md`:**
- under "questions and rulings": your SP-2 QUESTION, ruling T06-SP2, the owner's answers and this ruling T06-SP2-R;
- under the `MANUAL-T06` outcomes, exactly: "`MANUAL-T06`: 17 tests, 13 passed, 4 failed (numerical: 1
  availability, Jigsaw 9 Expert I5 16 of 20; 3 timing, CV6 of Diagonal X Easy 559.0 ms, Jigsaw 9 Expert 10,636.1 ms
  and Wordoku Normal 600.8 ms); ruling T06-SP2; dispositions: Q-c9n-pub-2 (a), Jigsaw 9 Expert withheld, its two
  failures lapse with the level; Q-c9n-pub-3 (a), the CV6 budgets of Diagonal X Easy and Wordoku Normal aligned to
  2185 and 2921 ms (559.0 < 4,370 ms and 600.8 < 5,842 ms), not run again";
- under "deviations": "after SP-2 the pack was amended (ruling T06-SP2-R): edits B1, D2, E1 and F1 were taken back
  and the other results amended by S1 to S39; the records of the first run stay";
- under "named items": N13 (disposed of), N14, N15 and N16.
