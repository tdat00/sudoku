# T20a: Request-wall deadline and the time-limited result

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §4.7 "Deadline", "Clock policy", §4.10, §6.1 B-4, §6.2 T-11 (Q-IG5-3 (a), IG-S-Q02 as extended) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T19b |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 3 h, machine about 10 min (quick suites only) |

## Goal

A request that reaches the 120 s guard no longer fails when a checked puzzle was already found: the page shows the
best one, says that the time limit was reached and that its seed may not give it again. Without such a puzzle the
request fails as today. The guard counts the request's real elapsed time, in the worker and the main-thread modes.

## Authority and fixed points

- Plan §4.7 "Deadline": the request starts at the accepted `generate` call (readiness and startup included); at the
  request-wall 120 s guard the coordinator latches, stops the worker and returns the best received checkpoint by the
  comparator, with `timed: true` and the warning `generation.timed`, plus `difficulty.approximate` when not exact and
  `difficulty.shallow` when in band but not required (the checkpoint's own warnings of T19a); without a checkpoint the
  request fails as today (`error.budget.exceeded`); cancellation stays a cancellation, a non-time error stays an
  error, never a timed success; nothing received after the latch replaces the answer; a non-preemptible main-thread
  piece observes the deadline at its next safe boundary (a documented limitation). "Clock policy": the request-wall
  deadline in the single-worker and main-thread modes too (Q-IG5-3 (a)). §4.10 (the text, step 5). §6.2 T-11.
- Pack-author rulings: injectable `setTimer(fn, ms)` / `clearTimer(id)` options (defaults `root.setTimeout`,
  `root.clearTimeout`) give the fake-clock tests; the guard length stays `budgetMs` (120,000 ms), now wall time from
  the accepted call; `generation.timed` is put first in `warnings`.
- Must not change: the search, cancellation, the replay jobs, the cache, the history (T20b), any other text.

## Scope

- **Change:** `generator/js/worker/worker-client.js` (header `:1-33`; `generate`; the run record; `onWorkerMessage`
  `:319-354`; the main-thread lane; the options of `create` `:189`); `generator/js/ui/locale.en.js`,
  `generator/js/ui/locale.vi.js` (one key); `generator/tests/suites/worker.test.js` (new `describe`);
  `generator/design.md` §9.3 and §13.10.
- **Create:** `H/evidence/T20a/`.
- **Do not change:** `generator/js/engine/**`, `generator/js/ui/history.js`, `cache.js`, `export.js`, `core/`,
  `player/`. Guard:
  `GUARD-HEAD generator/js/engine generator/js/ui/history.js generator/js/ui/cache.js generator/js/ui/export.js core player`
  → empty.

## Steps

1. `generate(config, onEvent)`: `startedAt = now()` at the accepted call (before readiness); `deadline = startedAt +
   budgetMs`; a timer `setTimer(onDeadline, budgetMs)` cleared when the run settles. The `'generate'` message sends
   `budgetMs: opt.budgetMs + 5000` (`worker-client.js:434`; the worker builds its budget from it, `gen.worker.js:262`,
   unchanged) and the main lane builds its budget with `ms: opt.budgetMs + 5000` (`worker-client.js:468`), so that
   the client's wall deadline decides first; a `budget.exceeded` error that still arrives first is handled as the
   deadline.
2. `onDeadline()` (also called when a slice boundary of the main lane or an incoming message finds `now() >=
   deadline`): if the run is settled, nothing; else latch (`run.latched = true`), stop the work (the existing cancel
   path: `'cancel'` message and the kill timer; in main mode the slice loop ends), then: with a checkpoint, resolve
   with `SG.pipeline.fromWire(checkpoint.wire)` (main lane: the kept result) changed to `timed: true` and
   `warnings: ['generation.timed'].concat(<its warnings>)`; without one, reject with
   `new SG.errors.GenerationError('budget.exceeded', { reason: 'time' })`. After the latch every message of the run is
   ignored.
3. A cancel before the latch rejects with `budget.cancelled` as today; an `'error'` message that is not
   `budget.exceeded` rejects with it as today, even when a checkpoint exists.
4. Header comment and design: `budgetMs` is "the request's wall time from the accepted call (improve-generating-v5;
   before: active ms)"; document the latch, the timed result and the main-mode limitation.
5. Text (exact): `locale.en.js` `'generation.timed': 'The time limit was reached, so this is the best checked puzzle
   found so far. Its seed may not give this puzzle again.'`; `locale.vi.js` `'generation.timed': 'Đã hết thời gian
   nên đây là đề tốt nhất đã được kiểm tra tìm được đến lúc này. Seed của đề có thể không tạo lại đúng đề này.'`
   (next to `difficulty.approximate`).
6. Tests of the Tests table, `describe('worker client: the request-wall deadline (T20a)', ...)`, with a fake clock
   (`now`), fake timers (`setTimer`, `clearTimer`) and the suite's fake worker factory; main mode with `forceMode:
   'main'` and a fake `yieldFn`.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| `generator/tests/suites/worker.test.js` | `worker mode: a checkpoint before the deadline is returned timed` | one valid checkpoint, then the fake clock moved to 120,000 ms | resolves; `timed` true; `warnings[0]` `'generation.timed'`; the worker gets `'cancel'` |
| same | `worker mode: no checkpoint gives the failure` | no checkpoint, deadline | rejects `budget.exceeded` |
| same | `the deadline counts waiting and startup time` | the handshake answered after 119,000 ms, a checkpoint at 119,500, deadline at 120,000 | resolves timed at 120,000 |
| same | `nothing after the latch replaces the answer` | a better checkpoint and a `'done'` after the latch | the first answer stays |
| same | `cancellation and other errors stay what they are` | cancel before the deadline with a checkpoint; an `'error'` `digger.noRatedPuzzle` with a checkpoint | rejects `budget.cancelled`; rejects `digger.noRatedPuzzle` |
| same | `the best by the comparator, not by arrival` | an equal-quality keeper checkpoint `(1, 1, 3)` received before a sample `(1, 0, 4)` | the sample is returned |
| same | `main mode observes the deadline at its next slice` | `forceMode: 'main'`, a run whose slices advance the fake clock past 120,000 after a checkpoint | resolves timed at the first boundary after the deadline |
| same | `a timed result is never the cache's` | the cache wrapper (`SG.cache.init` on a fake app) around a client that answers timed | `SG.cache.stats().count` 0 |

## Documentation

Step 4 (design §9.3 and §13.10) and the text of step 5; the guides follow in T20b.

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QT-G worker,pipeline,cache,result-view,i18n,ui-contract` | generator | `0 failed` | 20 min |
| `QS-G`, `QS-P` | generator, player | `0 failed` | 20 min, 10 min |
| `FMT`; `GUARD-HEAD` of Scope | `Q:\git\sudoku` | ok; empty | 1 min |

## Stop points and questions

- Stop and report if an existing worker test depends on the active clock in a way step 1 changes (name it; do not
  rewrite it without a ruling), or if the cache stores a timed result.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20a-B01 | At the 120 s guard a checked puzzle is returned with the warning, otherwise the request fails as today | the tests | `H/evidence/T20a/qt.txt` |
| T20a-B02 | The guard is the request's wall time in every mode | the startup and main-mode tests | `qt.txt` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T20a-T01 | One latch; no late replacement; cancellation and errors unchanged | the tests | `qt.txt` |
| T20a-T02 | Text in both languages; `i18n` green | `QT-G i18n` | `qt.txt` |
| T20a-T03 | A timed result is never cached | the cache test | `qt.txt` |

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
