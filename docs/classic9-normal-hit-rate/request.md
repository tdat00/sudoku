# Request: classic9 Normal hit rate (S-AV14)

- **Date:** 2026-11-29 12:44 +07:00
- **Owner:** tdat00
- **Repository:** `Q:\git\sudoku` (GitHub `tdat00/sudoku`)
- **Working branch:** `fix/classic9-normal-hit-rate`, made from `main` at `78153fcb` (Merge pull request #5, heavy tier)
- **Progress reports:** Discord channel `ai-ws-1` (server LeeVox Homelab)

## Request (verbatim)

> phân tích và tìm hướng sửa classic9 Normal 83/100 (S-AV14), dùng skill progress-report báo cáo tiến độ cho tôi
> qua discord channel ai-ws-1

## Translation

> Analyse and find a way to fix classic9 Normal 83/100 (S-AV14); use the progress-report skill to report progress
> to me through the Discord channel ai-ws-1.

## Context

S-AV14 is the retained finding that the heavy (manual) test
`generator/tests/manual/difficulty.test.js` > "digger.generate: classic9 puzzles per level (hit rate, invariants
I1-I7, time)" > `normal` > "hits the requested level in at least 90 % of the puzzles" reports 83 exact of 100
(seeds 7000-7099) against the required 90. Commit `2b5bc354` (heavy-tier repairs, 2026-11-29) kept it as a
recorded finding.
