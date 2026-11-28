# T13b: N4: journal replay

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.1, §4.3, §4.4 N4 items 2 and 3, §6.2 T-3, T-7 (Q-IG5-1 (a); TD-2, TD-4) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T13a and the pack author's ruling "admitted"; skipped and recorded when the ruling is "not built" |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 60 min (inside the campaign manifest) |

## Goal

Inside one logical solve, the second grouped chain search on the same position (forcingChainLong after
forcingChain) reuses the graph the first one built, replaying every budget check and work position it made, so the
result, the work and the check sequence stay exactly the same while Killer Hell 2 gets faster. It is built only
because T13a admitted it.

## Authority and fixed points

- Plan §4.4 N4 item 2 (the design) and item 3 (gate: boundary mode at every check ordinal of a reused construction,
  including SA-Astra's `classic4` counterexample, local caps, cancellation; E0; the kernel gate), §6.2 T-3, T-7 (an
  N4 entry never survives a state change or its solve).
- The pack author's ruling on T13a ("admitted") and the candidate `H/candidates/n4-journal.cjs` that was measured:
  the production code is exactly that candidate's three replacements, nothing more.
- Must not change: every result, Finding, observer record, work unit, cap and check of `forcingChain` and
  `forcingChainLong`; `SG.chainGraph.build` (`buildGraph`, kept for its other callers); the other finders.

## Scope

- **Change:** `core/js/engine/tech-chain.js` (the three replacements of `H/candidates/n4-journal.cjs`, applied to the
  file; and the four comment lines of step 2 in the header of the grouped forcing search, `:1289-1308`);
  `core/tests/suites/tech-chain.test.js` (new `describe`); `generator/design.md` §9.4 (one bullet);
  `H/lib/probes.cjs` (the two entries of step 3); `H/selftest.cjs` (part `f`).
- **Create:** `H/evidence/T13b/adopted.cjs` (step 1), `H/evidence/T13b/`.
- **Allowlist** (`SCOPE`): `core/js/engine/tech-chain.js,core/tests/suites/tech-chain.test.js,generator/design.md,generator/tests/artifacts/improve-generating-v5/lib/probes.cjs,generator/tests/artifacts/improve-generating-v5/selftest.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T13b/`.
- **Frozen** (`GUARD-HEAD`): `generator/tests/artifacts/improve-generating-v5/candidates generator/tests/artifacts/improve-generating-v5/evidence/T13a generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline core/tests/fixtures generator/tests/fixtures`
  → empty (the candidate and the T13a evidence stay as measured).

## Steps

1. Apply the three `[search, replacement]` pairs of `H/candidates/n4-journal.cjs` to `core/js/engine/tech-chain.js`
   (CRLF kept), then add the comment lines of step 2. Write `H/evidence/T13b/adopted.cjs` (file-only): it reads the
   commit of `H/evidence/T13a/entry.txt`, takes `git show <commit>:core/js/engine/tech-chain.js` (LF, no BOM),
   applies each pair exactly once (a search found zero or two times is an error), inserts the four lines of step 2
   after the line `  // construction has already spent its share.`, and compares the result with the working file
   (CRLF converted to LF). It prints `ADOPTED <sha256 of the expected LF text>` and exits 0 when they are equal,
   else the first differing line number and both lines, exit 1. It does not test that a search text disappeared:
   the first pair inserts code before its anchor, which stays. Save its output with `NORM` as
   `H/evidence/T13b/adopted.txt`; the digest it prints is the frozen digest of the adopted source.
2. Header of the grouped forcing search (`:1289-1308`), after `  // construction has already spent its share.`,
   insert exactly these four lines:

   ```text
     // Within one solve (the solver's `ctx`) a complete graph and its adjacency are kept for the position
     // they were built on and replayed for the next grouped call on the same position, model, complete-unit
     // table and limits: the replay makes every parent check the construction made, at the same work
     // positions, so a stop at any check gives the result the construction would have given there.
   ```

3. `H/lib/probes.cjs` gains two entries (the replay checks; `optional: true`, so the table still applies to the
   sources before this task): `{ id: 'chain.reuse.graph', file: 'core/js/engine/tech-chain.js', fn: 'function
   reusableGraph(model, state, ctx, spec) {', near: 'for (let j = 0; j < entry.journal.length; j++) {', expr:
   'entry.journal[j]', optional: true }` and `{ id: 'chain.reuse.adjacency', file: same, fn: 'function
   reusableAdjacency(model, state, ctx, graph) {', near: 'for (let k = 0; k < entry.adjacencyChecks; k++) {', expr:
   "'a' + WORK_CHECK_UNITS * (k + 1)", optional: true }`. The replayed checks then carry the positions that the
   construction (`run.work`) and the adjacency search (`'a' + ticks`, a check every `WORK_CHECK_UNITS` = 256 ticks)
   recorded. `H/selftest.cjs --part=f` (file-only): both entries apply exactly once to the tree and are skipped at
   `372112c8`; it prints `selftest f ok`.
4. Tests of the Tests table in `core/tests/suites/tech-chain.test.js`,
   `describe('grouped forcing: the graph of one solve is replayed exactly (N4)', ...)`. "A counting budget" is
   `SG.budget.create({})` wrapped as in `H/lib/instrument.cjs` (`Object.create(inner)` and
   `Object.defineProperty(b, 'check', ...)`) to count checks and, when told, throw
   `new SG.errors.GenerationError('budget.exceeded', {})` at ordinal k.
5. `generator/design.md` §9.4 ("Leak prevention & memory pressure"), append: "The grouped chain search keeps one
   graph and adjacency per solve, keyed weakly by the solver's context and replaced when the position changes."
6. Gates in the order of the table; the kernel gate is `KGATE T13b N4` (check-list 4.6), run as the approved family
   `KGATE-N4` with `--reference=HEAD` (the entry commit of this task).

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `core/tests/suites/tech-chain.test.js` | `the second search of a solve replays the first one's checks` | classic4 blank (`SG.classicModel.build(4)`, `SG.model.initState`), one `ctx` with a counting budget; `forcingChain` then `forcingChainLong` | results, observer records and check counts equal those of the same two calls with a fresh `ctx` each |
| same | `a stop at any check of the replay gives the construction's result` | the same, `forcingChainLong`'s budget throwing at ordinal k for every k from 1 to its check count (sticky) | each observer record and result equals the fresh-`ctx` reference at the same k (the reference: construction 256, graph `'incomplete'` at k = 3) |
| same | `a changed position is never served from the entry` | after `forcingChain`, one candidate of cell 0 removed from the state, then `forcingChainLong` on the same `ctx` | equals `forcingChainLong` on a fresh `ctx` and the changed state |
| same | `a capped construction is not kept` | `SG.chainSearch.groupedForcing` with `{ id: 'forcingChainLong', workLimit: 10 }` twice on one `ctx` | the second call makes as many checks as the first |
| same | `cancellation propagates from the replay` | the second call with `budget.cancelled` thrown at its first check | throws `budget.cancelled`; no observer record of that call |

## Documentation

The header sentence of step 2 and the bullet of step 4. No guide change.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `node generator/tests/artifacts/improve-generating-v5/evidence/T13b/adopted.cjs` (file-only) | `Q:\git\sudoku` | `ADOPTED <sha256>`, exit 0 | 1 min |
| `node generator/tests/artifacts/improve-generating-v5/selftest.cjs --part=f` (`SELFTEST-T13b`, file-only) | `Q:\git\sudoku` | `selftest f ok` | 2 min |
| `QT-G tech-chain,techniques,logical-solver,solver` | generator | `0 failed` | 15 min |
| `QT-P tech-chain` | player | `0 failed` | 10 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `E0 T13b`; `BND T13b chain` | `Q:\git\sudoku` | `E0 EQUAL`; `BOUNDARY EQUAL` (the classic4 blank position included) | 6 x 540 s; 540 s |
| `H520 T13b` | generator | merge-check exit 0 | 26 x 540 s |
| `KGATE T13b N4` | `Q:\git\sudoku` | `PASS` | 540 s per block |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Do not start without the pack author's ruling "admitted" on T13a.
- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report if a test of the Tests table, `E0` (with `WINDOW T13b` when it names a differing chunk), `BND`,
  `H520` differs or `STATS` is `FAIL` or `INCOMPLETE`; never change the candidate's design to pass (that would be
  another, unadmitted candidate).

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T13b-B01 | No puzzle, rating, hint or step changes | `E0`, `H520`, quick sets | `H/evidence/T13b/e0.txt`, `h520/` |
| T13b-B02 | Killer Hell 2 gets faster by the frozen rule | `KGATE T13b N4` `PASS` | `H/evidence/T13b/stats.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T13b-T01 | Prefix parity at every check ordinal, caps and cancellation (the classic4 counterexample included) | `BND T13b chain`; the tests | `H/evidence/T13b/boundary.json` |
| T13b-T02 | No entry survives a state change; capped constructions are never kept | the tests | `H/evidence/T13b/qt.txt` |
| T13b-T03 | The production code is the measured candidate plus the four comment lines | `adopted.cjs` | `H/evidence/T13b/adopted.txt` |
| T13b-T04 | Every command inside the approved manifest | `runs.txt` | `H/evidence/T13b/runs.txt` |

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
| Start, end, duration | |
| Waiting for rulings | |
| Agent id, model | |
| Calls; input, output and cache-read tokens | |
| AI credits | |
| Questions and rulings | |
| Fix rounds | |
| Gates re-run by the orchestrator | |
| Commit | |
| Issues and named items | |
