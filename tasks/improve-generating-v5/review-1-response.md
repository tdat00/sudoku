# improve-generating-v5: response to cross-review 1

Pack author: SA-Opus. Reviewer: SA-Astra. Review: `review-1.md` (23 blocking, 3 non-blocking findings).
Base of the pack: `372112c8`. Verdict of this response: **every finding taken**; seven of them taken with a change
of form, explained below. No disagreement remains, so no supervisor question is raised.

## 1. Structural changes

To keep every task within about three developer hours after the fixes, six tasks were split. The IDs keep the
plan's numbering; the check-list index, traceability, summary and every cross-reference follow.

| Before | After |
|---|---|
| T02a, T02b (harness core, timing) | T02a loader, probes, instrumentation and recorder; T02b comparator, pinned check and the frozen baseline; T02c timing and census |
| T03 (boundary and campaign) | T03a boundary mode; T03b campaign manifest draft |
| T10a (history storage) | T10a the version-2 store and its one-time migration; T10b stored snapshots, validation and restore |
| T10b (history restore) | renamed T10c (IDs renamed; the scope rule of finding 22; a test panel starts with `saved` or `stored`, never both) |
| T14b (profile and report) | T14b admission profile: instrumentation and runs; T14c admission report |
| T17 (S7-tail) | T17a the bounded full-grid tail; T17b grid retries and skipped attempts on the version-2 path |
| T19 (checkpoints) | T19a the producer; T19b worker and client |

The pack now has 37 tasks. The test-side self-test parts are `a` (T02a), `b` (T02b), `c` (T02c), `d` (T03a), `e`
(T13a), `f` (T13b), `g` (T14b), `h` (T14c), `i` (T16), `j` (T19a), `k` (T21), `l` (T22a).

## 2. Per finding

| # | Disposition | Where | Notes |
|---|---|---|---|
| 1 | Taken | check-list 4.4, 4.5; T01 step 6; T03b; T04, T08, T10b, T16, T18a | Enumeration rule copied into check-list 4.5. Foundation re-enumerated as F1a, F1b, F1c, F2, F3, F3v, F4, F4v, F5, F6 (three invocations), F7 and FV (file-only orchestrator verification); the total is recomputed: 10,020 s. The campaign lists PIN-T04, PIN-T08, BYTES-T10b (locked), E1-T16 with `--soundness`, the 25 QUICK tasks by ID, VERIFY, the conditional families with their conditions, and `-AllowExit1` on ARTIFACT-CHECK-T18a. |
| 2 | Taken with change | T02a, T02b, T13b, T16, T18a, check-list 4.6 | Record schema `ig5-record-2` with outcome, options, effective version and separate diagnostics; key with canonical options; full population; E1 needs both arms complete. Work positions at every check come from a finite, verified anchor table of 26 probe sites (in memory, exact-once), extended by T13b for the replay loops. Chunk digests and `record.cjs --window`. Change of form: T16 does not change `compare.cjs`, because the soundness data live in `diagnostics`, which the comparator never compares; T16 freezes both comparator files and says why. The version-2 baseline is written by the validated `tools/rebaseline.cjs`. |
| 3 | Taken | T02c | 120,000 ms request budget, 125,000 ms parent watchdog, at most 10 slots per block, rows written at once, timeout and abnormal outcomes, no retry; strict slot validity; SMOKE has no performance verdict; the five self-tests named. |
| 4 | Taken | T02c, T17a | The census hashes the canonical JSON of the whole enumerable model and checks the complete seed and fork population; T17a uses `--a=372112c8 --b=tree --tail-b=luby` with the totals 21,978 and 3,969; the self-tests change `layout.cellRegion`, `unitMeta.partial`, a symbol, a peer and a model key. |
| 5 | Taken | T03a | Fixed positions `als.m16-all3` (work 49,999 to 50,001), `als.m16-two` (records 4,095 to 4,097), `als.sdc-base`, `als.samurai-blank`, `chain.c4-blank` fresh and primed; phase-site offsets; sticky and transient failures at every ordinal; cancellation and errors at the phase sites; the validator rejects empty families, absent case IDs and unreachable boundaries; the known-bad case; a projection frozen before any comparison. |
| 6 | Taken with change | T04, T05, T08 | T04 and T08 embed only plain data, rebuild with `SG.classicModel.build(9)` (the pin script asserts that the captured model is that board) and the state rules; the pin scripts run through the lock, record their source identity and require positive work. T05 uses the Jigsaw fixtures (`SG.fixtures.jigsawTechniques`, `modelOf`, `stateOf`, every positive, negative and supplement) instead of embedded captured positions; the captured positions stay covered by `BND T05` and `E0 T05`. |
| 7 | Taken | T05 | Plain frozen arrays; the complete-unit copy private and not frozen; the one call form `leftoverConclusion(frame, event.cellsA.slice(), event.cellsB.slice())`. |
| 8 | Taken | T09a, T18a, T20a | The three named migrations, written out; also found and authorised now: `worker.test.js:624`, `:633-635` and `:731` (wire version 2 in T09a), and the T16, T17b and T10b expectations that T18a changes, by test name; the historical-snapshot test keeps its literals. The protocol assertion `:955` stays (no grace is added). |
| 9 | Taken | T09b | Own positive `generatorVersion`, own `timed === false`, normalized configuration version equal to the producer's, on write and read; the four tests named. |
| 10 | Taken | T10b | Canonical-JSON digest over the givens, the solution and the complete plain model; per-entry `snapshotProblem` that catches everything and cross-checks the recipe and shown fields; `restore` validates first and never regenerates, rates or counts; owned copies in and out, memory mode included; the five tests named. |
| 11 | Taken | T13a, T13b | `./candidates/n4-journal.cjs`; the candidate test runs in a child at the T13a entry commit with a pinned SHA-256; T13b verifies adoption by applying the pairs once to the entry source plus the four exact comment lines, never by absent anchors, and freezes the digest. |
| 12 | Taken with change | T14b, T14c | Mechanism-level anchors per item (N5 three phases, N5a capped constructions, N7 pool evaluations, N8 ratings after the first shallow state, N1b empty cover enumerations, N4b reusable enumerations, K2 copy counts with a micro-benchmark estimate, S5a per-attempt time); finder shares are context only. Change of form: the work is split into T14b (measurement) and T14c (report); the proposed verdicts are `not built: insufficient admission evidence`, `not built: cannot reach the gate` and `pilot needed`; `admitted` needs a pilot and is never proposed by the profile. |
| 13 | Taken | T16 | `B1 SOUNDNESS PASS` needs the complete population, at least one stop, zero in-band and zero unfinished; verification solves on owned copies, without hooks, budget or recorder, with their own 30 s budget; the public `SG.digger.dig` test on classic4; the reversed-order and lower-then-higher edge cases with computed and pinned values (190 and 440). |
| 14 | Taken with change | T17b, check-list 3 | `fullGrid.retry` and `fullGrid.skipped` with the given texts, `scope.endKey` in both stage runners, the vocabulary entries, the event-sequence tests, the clipped restart limit (T17a). Change of form: plan 4.10 is not edited (outside this round's write scope); the two texts are recorded in the pack (T17b and the traceability row of check-list section 3) as the pack's additions. |
| 15 | Taken | T17a, T17b | Luby with numeric powers, validated, exported as `SG.fullGrid.luby`, pinned for 1 to 15 and `2 ** 32 - 1`; the exact retry stub (classic4, veryEasy, root seed 1, two attempts, four forks); the Jigsaw spy test; `.value` unwrapped and the three MATCH conditions in `sav11.cjs`; the `k4-two-digits` fixture described as having no fixed cells. |
| 16 | Taken | T19b | Request identity without a random draw; the complete validator `checkpointProblem` (request, versions, wire, origin bounds, quality, guarded decode, inner version, timed, exact, rating, identity, lengths, solution, givens); the same validator and comparator in the main lane; the tests named. |
| 17 | Taken | T19a | `model: puzzle.model`; everything mutable copied; warnings by the digger's final rule; every offer counted; `record.cjs --checkpoints` priced as `E0-T19a`; the structure-keeper, refused-offer and ownership tests; the client selection test with the comparator spy and a worse sentinel (T19b). |
| 18 | Taken | T20a | `opt.budgetMs` unchanged as the secondary active budget; conversion only of a time `budget.exceeded` after the deadline; the message order; explicit iterator closure; cancel plus kill timer; timers cleared on every settlement, replacement and dispose; no dispatch after a deadline during readiness; the acknowledgement frees the worker; the tests named, the handshake case with `readyTimeoutMs` 200,000. |
| 19 | Taken | T21 | Owned captures per call including failed calls; one aggregate analysis budget per block (140,000 ms) and per floor check (10,000 ms), fixed in `DIAG-T21`; `not-run:analysis-budget` and `error:<code>`; the uniqueness premise; E, V, P, W, `otherWeight` and the strict X bound (checked: 2,033 fits, 2,034 does not at V = 40); the rounded lower and strict unrounded upper edges; denominators. |
| 20 | Taken | T22a, T22b, T23 | The manifest records `sourceBaseCommit` and the qualifier's own identities (`engine.sources`, `qualifierHash`, `attemptPolicy`, rating version, protocol); T22b checks them with `check-identity.cjs` instead of HEAD equality; T23 reads the measured identity, prints the publication fingerprint and leaves the publication commit to the orchestrator; the closure record before freezing is an orchestrator step of T22a. |
| 21 | Taken with change | T10b, T11, T12, T20a | The historical snapshot (generator 1, rating 2) persisted and restored while generation and rating throw, kept literal through T18a; the Player persistence test in `progress.test.js` with `fakeBackend`; the deadline cases over both modes with `exact` true and false; timed and canonical print and export with a pinned `generatedAt`. Change of form: a timed puzzle cannot be produced on demand in a browser (it needs the 120 s guard), so the timed print is covered by the automated tests of T11 (the print reads the seed through `E.summarize`), not by the manual check. |
| 22 | Taken | T01, every task, check-list 4.3 | `check-scope.cjs` and `normalize.cjs` (T01); every task has a literal Allowlist (with its evidence folder) and a Frozen list; `H/selftest.cjs` is in the scope of every task that adds a part; `harness.md` in T22a; the comparator and recorder changes named (T16, T19a); no `.../` left in a command; CLI and line schemas for `hell1-diag.cjs`, `admission.cjs`, `profile.cjs`, `admission-report.cjs`, `rebaseline.cjs`, `check-identity.cjs`. |
| 23 | Taken | T20a, T20b, T12 | The guide paragraphs moved to T20a (both guides, both languages, with the main-thread limitation in "Known limitations"); T20b adds only the note's wording; the design §9.1 sentence as given; `player/design.md` §5 in T12. |
| 24 | Taken | T01 | 1111 in R, checked by name, and a damaged confirmation manifest with 1111 in the self-test. |
| 25 | Taken | check-list 4.9, T18a | The activation and refresh transaction, with the stop in T18a. |
| 26 | Taken | T12, T14a, T17a, T17b, T19a, check-list 5 | The exact wordings; `generator/design.md` §6.2 paragraph reference; the S-AV11 sentence; the unbroken path; the lock sentence of T14a in both languages; TD-1 to TD-10 and the plan-author readings copied into check-list section 5, plan §§5.2 and 5.3 named as mandatory inputs. |

## 3. Verified for this response

- The 26 probe anchors of T02a resolve exactly once at `372112c8` by the rule of T02a step 2 (declaration, body,
  `near`, first `.check();` and its receiver): `docs/improve-generating/evidence/sa-opus/pack-tools/check-probes.cjs`,
  output `check-probes.txt` (`rows 26 bad 0`). The anchors of T13a, T13b and T14b occur exactly once at `372112c8`
  (checked with `git show` and `Select-String`); the replay loops of T13a are written so that the T13b probe entries
  name them.
- `Object.keys` assertions on `SG.leftoverPatterns`, `SG.model`, `SG.pipeline`, `SG.fullGrid` and `STATUS_NAMES`: none
  exists, so T05, T06, T08, T15 and T17a need no migration. The `wire.v` assertions are the three that T09a lists
  (`pipeline.test.js:1208`, `worker.test.js:624` and `:731`); the two legacy-wire constructions
  (`cache.test.js:702-705`, `worker.test.js:633-635`) are rewritten as T09a step 7 states.
- `serialize` of `perf-helper.js` reads givens, solution and model fields only, so the new result fields of T09a do
  not change the regression hashes.
- The Luby loop, the B1 edge values (190, 440) and the Hell 1 X bound (2,033.36 at V = 40) were recomputed.

No generation, suite, hash campaign, qualification or timed run was made for this response.

## 4. Corrections found by the pack author's own final check

- The index of the check-list lacked the lines of T14c, T17b and T19b (their files, headers and summary rows
  existed); the three lines are added, so the index has 37 entries in execution order.
- T03a froze the whole `H/lib/` folder while creating `H/lib/boundary-child.cjs` (the `git status` part of
  `GUARD-HEAD` would have failed); it now freezes the six `H/lib/` files of T02a to T02c by name.
- Two table cells with `'|g1|r3'` and `'|g2|r3'` (T09b, T18a) split the table on GitHub; their pipes are escaped.
- Every file-only command now belongs to a manifest family: `BUILD-T22a` and `IDENTITY-T23` in the campaign (T03b),
  and `Q-identity` (the two `check-identity.cjs` runs of T22b) and `Q-verify` (the orchestrator's verification) in
  the qualification manifest (T22a: 138 families; T22b names `Q-identity`; check-list 4.5 states both).
- Bare plan task numbers where the pack has split tasks now name the pack task (for example "until T18a" in T09a,
  "T20a, T20b" in T09b, the guide sentences of T16 and T18a).
- Four descriptive sentences (T14b, T21, T22b, check-list 4.3) are reworded, so that the vague-word check reports no
  word of the task rules outside the standard `QUESTION:` paragraph.

## 5. Format and template check

`node docs/improve-generating/evidence/sa-opus/pack-tools/expand.cjs` (expands the placeholders, never rewrites the
reviewer's `review-<n>.md`; `review-1.md` SHA-256 `0362E9C9...794C7A` before and after), then
`node docs/improve-generating/evidence/sa-opus/pack-tools/validate.cjs`: `files 40, tasks 37, index 37`,
`no problems` (encoding, CRLF, final newline, trailing whitespace, placeholders, section order of the template,
header rows, the standard `QUESTION:` paragraph after a blank line, AC row IDs and four columns, table column counts
as GitHub splits them, vague words, Allowlist and Frozen blocks, no elided path, index titles, links and
dependencies equal to the task headers, every dependency earlier in the index, one summary row per task), and
`node docs/improve-generating/evidence/sa-opus/pack-tools/scope-conflicts.cjs`: no Allowlist path under a Frozen
path in any task.

## 6. Re-check R1 to R8 (appended to `review-1.md` on 2026-11-27)

Every re-check item is taken; three with a change of form, explained below. No disagreement remains and no
supervisor question is raised.

| Item | Disposition | Where | Notes |
|---|---|---|---|
| R1 | Taken with change | T02a, T02b, T03b, T16, T19a, check-list 4.4 to 4.6 | `compare.cjs --difference=<file>` always writes the descriptor `ig5-difference-1` (eligible, or `equal` / `no-chunk-difference`; first failing key in population order, finders in code-point order, first differing chunk); `record.cjs --window-from=<descriptor> --arm=a\|b --out=<file>` runs one request and one 64-call window. Change of form: the descriptor and window schemas, `windowPlan`, `windowSource` and `--window-from` belong to T02b (which creates `lib/compare.cjs` and now changes `record.cjs`), so T02a stays within three hours; T02a reserves the flag. Added: every record carries its execution options (`recorder`) and per-file blob ids, so that a window can reproduce an arm recorded from an earlier task's tree, such as T18a's rebased baseline. `WINDOW-<t>` has two literal invocations with the fixed descriptor path and the condition `eligible: true`. The quick pair is now `QUICK-G-<t>` (the eight shards of `generator-quick.json`, `cwd` `generator`, bounds 350 per shard and 910 in sum from the file's `projectionSeconds`) and `QUICK-P-<t>` (`cwd` `player`, 190); `VERIFY-<t>`, `VERIFY-G-<t>` and `VERIFY-P-<t>` are literal copies (the writers excluded by name). Check-list 4.4 now says that `perf.js --hash-merge` never generates. |
| R2 | Taken | T02a, T02b, T18a, T03b, check-list 4.6 | `rebasedFrom: { mode: 'e1', file, sha256 }` reserved in the T02a schema with its conditions and five malformed forms in the self-test; T02b only refers to it; T18a validates every output with `validateRecordFile` and adds the `E0` self-comparison as the second invocation of `REBASE-T18a` (priced in T03b, copied into `VERIFY-T18a`). The window file has its own validator, `validateWindowFile`. |
| R3 | Taken | T02a, T03a | Probes call `SG.__ig5Probe(position, siteId)`; the site ID is never compared. T03a: preparation records ordinal, position and site per check; phase cases are placed by the reference's ordinal; each cap case is validated by a reference run with its explicit limit; the six required cases (49,999 to 50,001 and 4,095 to 4,097) can only fail preparation (`required case not reached`); `chain.c4-blank.fresh` and `chain.c4-blank.primed` (measured `forcingChainLong`, primer `forcingChain` outside the measured interval, ordinal reset); three output files with schemas and digests (`boundary-positions.json`, `boundary-cases.json`, `H/evidence/T03a/projection.json`). |
| R4 | Taken | T09b, T10b, T17a, T18a | Mismatch cases derive `other = made.generatorVersion === 1 ? 2 : 1` and change one side only; the history damaged-producer case uses `e.generatorVersion + 1`; every mutation case starts from a fresh copy (`runOnce` and `classic4Wire` keep shared results); T18a names the three tests as unchanged. T17a uses `SG.fixtures.models.boxGrid('tail16', 4, 4)` with `fastSeed: false` (`SG.classicModel.build(16)` throws `model.invalidSpec`, `classic-model.js:15-30`) and adds the `SG.dfs.searchFrom` stub case (limits `[1, 1, 0]`, 5 backtracks, `fullGrid.workLimit`), recomputed by hand from T17a step 2. While checking, the `full-grid.js` line references of T17a were corrected (`generate` `:191-294`, its comment `:184-190`, `SG.fullGrid` `:296`). |
| R5 | Taken | T19a | `checkpointAttempt` and `offers` beside the keeper, set at the start of each iteration; `executeSteps(config, em, owned, budget, stage, startedAt, clock, coop, onCheckpoint)` (the parameter names of `pipeline.js:173`); the listener is validated inside `runSteps`'s `try`, so an invalid one takes the usual error path; the configuration copy is `JSON.parse(JSON.stringify(cfg))`; new tests for a nested variant option and the invalid listener. Also: the sample checkpoint is made after the sample's `unsound` flag is counted, and T19a exports `SG.digger.digTriesFor` (equal result) for R6. |
| R6 | Taken with change | T19b | `readCheckpoint(m, s) -> { problem, checkpoint }`, wholly caught, one decode; the complete expected configuration (seed-0 normalization) and `seedSupplied` kept per run; the seed compared after normalization; every configuration field, the three versions, the rating version, own `exact` and `timed`, `Int32Array` classes, lengths, model, solution and givens checked; `requestIdentity` never throws, so no metadata computation adds a synchronous throw in the client or the worker. Change of form: the sample-ordinal bound reads `SG.digger.digTriesFor(result.model, expected.symmetry)` instead of repeating 12 and 30. The new tests are named in the table. |
| R7 | Taken with change | T14b, T14c | Change of form: every real construction is counted on `constructGraph`, which both build paths call (`buildGraph` and the miss path of `reusableGraph`, T13a step 2a), and `N5a.capped` is fed when it throws `WORK_CAP` or `GROUP_CAP`; the optional `reusableGraph` wrap gives context only. N4b needs a complete predecessor (`N4b.afterIncomplete` kept apart); N8 is measured by the stated predicate (`SG.__ig5Keeper.distance < 1000` at entry, the keeper exposed by one inline patch at `digger.js:2049`). T14c validates the 24 requests and their identity (`PROFILE INVALID`), treats unknown cells and unmeasured timers as insufficient evidence, labels K2's estimate, and adds the verdict `not built: no cell still fails`; the self-tests of R7 are in T14b part g and T14c part h. |
| R8 | Taken | T21 | Band edges from `SG.difficulty.spec('hell1', null)`; owned givens and a per-call cap collector at entry; failed calls handled first (`call-failed`, `not-run:call-failed`); `not-run:out-of-band`; null-excluding distributions with their counts; the self-tests `failed call` and `hidden level`. Checked in memory (`pack-tools/check-t21.cjs`, output `check-t21.txt`): the fabricated report gives E = 40 and score 3,290, `spec('hell1', null)` gives 2,400 to 3,600, and `spec('hell1', <classic9 model>)` throws `difficulty.unsupportedLevel`. |
| Finding 14 | Taken | `docs/improve-generating/plan.md` §4.10, T17b, check-list 3 | Two rows added to the plan's text table (task `T17 (pack T17b)`) with the note "added during break-tasks (finding 14 of `tasks/improve-generating-v5/review-1.md`) as a technical detail within the SAs' authority; no owner decision" (the orchestrator's wording); T17b and the traceability row now point to the plan table. |
| Cleanups | Taken | T02c, T20a, T23 | `const def = SG.variants.get(variant)` bound once per variant; the limitation reads "after 120 seconds, at the next safe boundary" (and in Vietnamese); `PERF_TARGETS` takes exactly the table's additions and removals, and the publication fingerprint differs only if a support list changed. |

Format and template check of this round (same tools as section 5; the expander never rewrites `review-<n>.md`):
`validate.cjs` gives `files 40, tasks 37, index 37` and `no problems`; `scope-conflicts.cjs` reports no conflict;
`check-probes.cjs` still gives `rows 26 bad 0`. The only tracked file changed is `docs/improve-generating/plan.md`
(§4.10, five lines). No generation, suite, hash campaign, qualification or timed run was made.

## 7. Re-check 2: remaining R1 and R3

Both are taken as written; no disagreement remains and no supervisor question is raised.

| Item | Disposition | Where | Notes |
|---|---|---|---|
| R1 | Taken | T03b steps 2 to 4, check-list 4.5 | One verification family per eligible file-only source family, `VERIFY-<t>-<F>`, with `<F>`'s `cwd`, condition, `argv`, exit codes and per-invocation bound, the writers left out first and the aggregate priced for the retained invocations only; no family when nothing remains (T20a and the other quick-only tasks get only `VERIFY-G-<t>` and `VERIFY-P-<t>`). The validator enumerates them and rejects an empty one or one with another `cwd`; `build-campaign.cjs --selftest` checks T04's three families in two working folders and T20a. This replaces the single `VERIFY-<t>` of section 6 (for example `VERIFY-T18a` there is now `VERIFY-T18a-REBASE-T18a` and its siblings). |
| R3 | Taken | T03a steps 2 to 6, T04 and T08 step 1 | The position field is `value` (singular) everywhere; the new shared `H/lib/positions.cjs` (`validatePositionsFile`, `modelOf`, `stateOf`) is used by the preparation, the validator, the child and both pin scripts, and the validator rejects `values`, missing or extra keys and wrong lengths; the self-test `handoff` writes and rebuilds a classic4 position. `als.samurai-blank` measures `sueDeCoq` (its geometry cadence, `tech-als.test.js:3291-3379`). The adapters are stated per measured callable: the enumerator uses its own `createWork(w)` object, reports `work.used` and the result's `capHit` and must publish no observer record (`tech-als.test.js:435-449`); the chain adapter also carries the registered finders' windows and fallback (`tech-chain.js:833-856`), and preparation checks every captured position's free adapter call against the registered finder. |

Format and template check of this round: `validate.cjs` gives `files 40, tasks 37, index 37` and `no problems`;
`scope-conflicts.cjs` reports no conflict; `check-probes.cjs` gives `rows 26 bad 0`. No tracked file other than
`docs/improve-generating/plan.md` (unchanged since section 6) is modified; nothing was run beyond these file-only
checks.
