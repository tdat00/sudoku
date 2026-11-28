# Improve generating (Sudoku): request for plan version 5

## The owner's request (verbatim, 2026-11-27 00:16 +07:00)

> SA-Nenon (model Gemini Neon) đã audit plan v4 của docs/improve-generating/plan.md và lưu kết luận vào
> docs/improve-generating/plan-audit-neon.md, hãy phân tích audit report của SA-Neon, thống nhất plan, break task
> và implement

**Translation.** SA-Neon (model Gemini Neon) has audited plan v4 (`docs/improve-generating/plan.md`) and saved its
conclusions in `docs/improve-generating/plan-audit-neon.md`. Analyse SA-Neon's audit report, agree the plan, break
it into tasks and implement them.

## Set-up (owner answer to Q-IG5-0 = a, Discord, 2026-11-27 00:18 +07:00)

| Item | Value |
|---|---|
| Repository | `tdat00/sudoku` (this repository only) |
| Branch | `improve-generating` |
| Base commit | `7761da17` ("audit by Neon"); it contains `main` at `1cfc810c` (PR #2, rating-v3, post-MS18e) |
| Documents | this folder, `docs/improve-generating/`; analysts' folders `sa-opus/` and `sa-astra/` (`round-<n>-...`) |
| Plan | `plan.md` is replaced by version 5; version 4 stays in git at `7761da17` |
| Task pack | `tasks/improve-generating-v5/` (the existing `tasks/improve-generating/` is the closed phase-0 round and stays) |

## Inputs

- Plan version 4: [plan.md](plan.md) at `7761da17`, with [plan-v3-joint-report.md](plan-v3-joint-report.md) and
  [speed-main-v3-v4.md](speed-main-v3-v4.md).
- The audit: [plan-audit-neon.md](plan-audit-neon.md) (auditor Neon, Gemini 4 Neon, 2026-11-26).
- The frozen difficulty-v3 references the audit cites: `docs/difficulty-rating/qualification.md`,
  `docs/difficulty-v3/limits-v3.md`, `performance-v3.md`, `release-v3.md` and
  `docs/difficulty-v3/evidence/MS18e/e4a-summary.md`.
