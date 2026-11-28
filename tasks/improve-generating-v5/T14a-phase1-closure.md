# T14a: Phase-1 closure

| Item | Value |
|---|---|
| Feature, plan | improve-generating-v5, docs/improve-generating/plan.md §6.1 B-1, §6.2 T-2, T-4, T-5, T-13, §8.1 phase 1, §4.11 (Q-IG5-1 (a)) |
| Repository, branch, base | Q:\git\sudoku, improve-generating, 372112c8 |
| Depends on | T13b, or T13a when its ruling is "not built" |
| Pack author / reviewer | SA-Opus / SA-Astra |
| Executor | Dev-Sonnet (claude-sonnet-5.5) |
| Estimate | developer 1 h, machine about 75 min (E0 and H520 inside the campaign manifest; QS-G and QS-P not locked) |

## Goal

Close phase 1 with the evidence that every equal-result kernel and the provenance together still give every puzzle,
rating and step of the frozen baseline, on the complete corpus, the complete 520 regression hashes and both complete
quick sets. The developer guide then points to the harness, so the next contributor can run it the same way.

## Authority and fixed points

- Plan §8.1 phase 1 gate (plan task T14, here T14a: both complete quick sets, the complete 520 check, the full `e0`
  corpus), §6.1 B-1, §6.2 T-2, T-4, T-5, T-13; §4.11 (the developer guides name the harness commands).
- Pack-author ruling: the guides link to `docs/improve-generating/harness.md` and show no harness command (the
  `help` suites check every command a guide shows).
- Must not change: any production file, test, fixture or manifest.

## Scope

- **Change:** `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md`, section "Running the tests" / "Chạy kiểm thử" (one
  paragraph each, step 2).
- **Create:** `H/evidence/T14a/` (`qs-g.txt`, `qs-p.txt`, `e0/`, `e0.txt`, `h520/`, `runs.txt`, `report.md`).
- **Allowlist** (`SCOPE`): `DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,generator/tests/artifacts/improve-generating-v5/evidence/T14a/`.
- **Frozen** (`GUARD-HEAD`): `core generator/js generator/tests/suites generator/tests/fixtures player generator/tests/artifacts/improve-generating-v5/manifests generator/tests/artifacts/improve-generating-v5/baseline USERGUIDE.md USERGUIDE.vn.md`
  → empty.

## Steps

1. Record the entry commit. Run `QS-G` and `QS-P` (redirect to `qs-g.txt`, `qs-p.txt`), then `E0 T14a` against
   `H/baseline/e0` (the baseline captured at `372112c8`, production-identical to `1cfc810c`), then `H520 T14a`.
2. `DEVELOPERGUIDE.md`, "Running the tests", after the paragraph on the regression hashes, add: "**The
   improve-generating harness.** `generator/tests/artifacts/improve-generating-v5/` holds the test-side harness of
   the feature improve-generating (plan version 5): a current-source differential recorder and comparator (`e0`,
   `e1`), a boundary mode for the bounded finders, ABBA timing and a full-grid census, with their manifests. It is
   not a quick suite and CI does not run it. Commands that generate puzzles use the machine's timing lock under an
   approved manifest; file-only comparison and validation commands do not use the lock. Its commands are described
   in [the harness document](docs/improve-generating/harness.md)."
   `DEVELOPERGUIDE.vn.md`, "Chạy kiểm thử", the same place: "**Bộ harness của improve-generating.**
   `generator/tests/artifacts/improve-generating-v5/` chứa bộ harness phía kiểm thử của tính năng
   improve-generating (kế hoạch phiên bản 5): bộ ghi và so sánh vi sai trên mã nguồn hiện tại (`e0`, `e1`), chế độ
   biên cho các bộ tìm có giới hạn, đo thời gian ABBA và bản thống kê lưới đầy đủ, cùng các manifest của chúng. Nó
   không phải bộ kiểm thử nhanh và CI không chạy nó. Các lệnh tạo đề dùng khóa đo thời gian của máy trong một
   manifest đã được duyệt; các lệnh chỉ đọc tệp để so sánh hoặc xác thực không dùng khóa. Các lệnh của nó được mô
   tả trong [tài liệu về harness](docs/improve-generating/harness.md)."
   If the paragraph on the regression hashes is not found in a guide, put the paragraph at the end of the section.
3. `report.md`: the entry commit, the four gate results with their numbers (tests passed per shard, keys compared,
   520 of 520), the list of phase-1 commits (`git --no-pager log --oneline 372112c8..HEAD`), and whether T13b was
   built or skipped.

## Tests

| Test file | Case name | Input | Expected |
|---|---|---|---|
| — | no new test | — | the complete quick sets, `E0` and `H520` are the evidence |

## Documentation

Step 2 (both developer guides).

## Commands and gates

| Command | Where | Expected | Time limit |
|---|---|---|---|
| `QS-G` | generator | every shard `0 failed` | 20 min |
| `QS-P` | player | `0 failed` | 10 min |
| `E0 T14a` | `Q:\git\sudoku` | `E0 EQUAL <corpus.count> keys` | 6 x 540 s |
| `H520 T14a` | generator | 26 `exit=0`, merge-check exit 0 | 26 x 540 s |
| `QT-G help`; `QT-P help` | generator; player | `0 failed` | 10 min each |
| `FMT`; `SCOPE` with the Allowlist; `GUARD-HEAD` of Frozen | `Q:\git\sudoku` | ok; `scope ok`; empty | 1 min |

## Stop points and questions

- Stop before any locked command outside the approved campaign manifest or its remaining allowance.
- Stop and report on any failure or difference: phase 1 is not closed and nothing is fixed in this task.

Send `QUESTION:` to the pack author through the orchestrator when: the task looks wrong or contradicts the code;
an ambiguity changes behaviour or a contract; a gate fails for a reason not covered here; a change is needed
outside the scope; a recorded decision would change. Never decide such a point yourself.

## Acceptance criteria

### Business

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14a-B01 | Phase 1 changed no puzzle, rating, hint or Generation Steps line (plan B-1) | `E0`, `H520`, both quick sets | `H/evidence/T14a/report.md` |

### Technical

| ID | Criterion | How it is verified | Evidence |
|---|---|---|---|
| T14a-T01 | The complete corpus is E0-equal to the frozen baseline | `E0 T14a` | `H/evidence/T14a/e0.txt` |
| T14a-T02 | 520 of 520 regression hashes unchanged | `H520 T14a` | `H/evidence/T14a/h520/` |
| T14a-T03 | Both complete quick sets green | `QS-G`, `QS-P` | `qs-g.txt`, `qs-p.txt` |
| T14a-T04 | The developer guides in both languages point to the harness; `help` green | `QT-G help`, `QT-P help` | the diff |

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
| Start, end, duration | 2026-11-28 08:09 to 08:47 +07:00, 38 min (developer's own: 08:08:27 to 08:34) |
| Waiting for rulings | none |
| Agent id, model | `aa352a52-ccad-487c-a41c-1b7b2202f9ef`, claude-sonnet-5.5 |
| Calls; input, output and cache-read tokens | 33 calls; 2,712,713 input, 18,415 output, 2,600,283 cache-read |
| AI credits | 72.52 |
| Questions and rulings | none. Deviations: QS-G ran shard by shard into one file with header lines; the developer's quick sets ran before the guide edit (help suites re-run afterwards as development checks; the orchestrator's VERIFY runs on the final tree are the evidence) |
| Fix rounds | 0 |
| Gates re-run by the orchestrator | `SCOPE` `scope ok: 42 paths`; `VERIFY-T14a-E0-T14a-cmp` `E0 EQUAL 55 keys`; `VERIFY-T14a-H520-T14a-merge` all 520 unchanged; `VERIFY-G-T14a` 8 shards 0 failed (2439, 59, 159, 108, 1808, 75, 160, 70), 478.4 s; `VERIFY-P-T14a` 3009 passed, 110.6 s; FMT ok |
| Commit | the commit "improve-generating-v5 T14a: Phase-1 closure" |
| Issues and named items | None new (N-12 guide counts for T23; N-13 N4). Phase 1: N1 (exception Q-IG5-7), N2, N6a, N6b merged; N3 not merged (Q-IG5-8); N4 not built (T13a). Allowance: E0-T14a 555.8 s of 1,280; H520-T14a 272.8 of 750 |
