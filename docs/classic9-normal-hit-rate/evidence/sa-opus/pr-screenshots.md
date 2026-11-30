# Screenshots for the pull request (classic9-normal-hit-rate)

SA-Opus, 2026-11-30, for the orchestrator. The orchestrator pushes the branch and opens the pull request after T06
(plan P5); it is not merged. Every code fact below was checked in the code at `1d32d05c` and in the T06 edits
(**verified**). Where the Generator is expected to show a recorded result, that is marked **assumed**.

**After ruling T06-SP2 (owner's answers Q-c9n-pub-2 (a) and Q-c9n-pub-3 (a), 2026-11-30).** T06 publishes two
levels, Diagonal X Easy and Wordoku Normal (87 offered). Jigsaw 9 Expert stays withheld, like Killer Hard and Expert.
For the shots this means:
- S4 has the same "before" and "after" state (Hard selected, with the note). Leave it out of the pull request, or
  show it once, captioned "Jigsaw Expert stays withheld (Q-c9n-pub-2)".
- In S5, only the Wordoku and Diagonal X facts lines change; Jigsaw's stays as it was.
- The description gives the offers as 85 → 87. The record gained 3 (`evidence/T04/verdicts.txt`), and the owner
  withholds Jigsaw 9 Expert.
- The description also names the two aligned CV6 budgets of the manual suites: Diagonal X Easy 200 → 2,185 ms and
  Wordoku Normal 250 → 2,921 ms (Q-c9n-pub-3).
- It also names the run of `MANUAL-T06`: 17 tests, 13 passed, 4 numerical failures, ruling T06-SP2.

## 1. Serving and opening the pages

- **After.** Run `cd Q:\git\sudoku; python -m http.server 8080` after T06 is committed, then open
  `http://localhost:8080/generator/index.html?<parameters>`. This is the repository's own way: DEVELOPERGUIDE and the
  checks of improve-generating-v5 T10c and T11. Over `http` the generation runs in a worker. A `file://` page runs on
  the main thread and shows the "Main thread" badge.
- **Before.** Serve `main` (`78153fcb`) from a temporary worktree on another port:
  - `git worktree add Q:\git\sudoku-main 78153fcb`, then `cd Q:\git\sudoku-main; python -m http.server 8081`;
  - remove it afterwards with `git worktree remove Q:\git\sudoku-main`.

  For shots S2-S5 alone, the current HEAD `1d32d05c` (before T06) shows the same "before" state as `main`. Shot S1
  needs `main`, because version 3 is already active on the branch.
- **Parameters** (verified, `generator/js/ui/store.js:331-361`):
  - `v`, the variant id; `d`, the level id;
  - `seed`, a number from 0 to 4294967295 (a seed in the address generates the puzzle at once, `app.js:1247-1250`);
  - `lang`, `en` or `vi`; `auto=1` generates without a seed.

  A link parameter outranks the stored values (`store.js:732-760`). Even so, use a fresh browser context for every
  capture.
- **Ready condition.** With a puzzle, wait until `document.querySelector('#btn-export').disabled === false`: the button
  is enabled once a result is shown and the page is not busy (`app.js:656`). Without a puzzle, wait for the form:
  `#ctl-difficulty` exists. On a "before" page whose level was corrected, wait also for the note `#ctl-note-0`
  (`controls.js:860, 366-376`). Use a desktop viewport, for example 1440 × 1000.
- **The level list in one image.** A closed `<select>` shows only its value. Before the capture, render it as a list
  box, a change to the captured page only:

  ```js
  page.evaluate(() => {
    const s = document.querySelector('#ctl-difficulty');
    s.size = s.options.length;
  })
  ```

  `#ctl-difficulty` is `ID_PREFIX` `ctl-` plus the field id `difficulty` (`controls.js:25, 146, 319-320`). It lists
  only the levels the variant offers (`controls.js:148-152`).
- **The machine: generating or not.** Seeded pages generate puzzles; the other shots need none.
  - **Without a puzzle (no lock).** A page without `seed` and without `auto=1` generates nothing (`app.js:1247-1250`).
    The pool pre-generator arms only after a generation has ended (`cache.js:1464-1470`). So the selector, the note,
    the list box and the help dialog (S2 to S7) are taken from such URLs; this is the default below.
  - **With a puzzle (S1, and the optional generated puzzles of S2 to S4): through the machine's lock.** Each seeded
    page generates one puzzle at load. After 1 s of quiet the pool may generate up to two more puzzles of the same
    configuration, but not for configurations dearer than 3 s (`cache.js:15-20, 937-938`).
    - Run the capture as a Node script through the lock helper, one batch per call, from `Q:\git\sudoku`:

      ```powershell
      . Q:\git\sudoku\generator\tests\artifacts\difficulty-v3\MS18c\invoke-dv3node.ps1
      Set-Location Q:\git\sudoku
      Invoke-Dv3Node -Task 'C9N-PR-shots-seeded' -NodeArgs @('<capture script>.cjs', '<args>') 6>&1
      ```

    - The script launches the headless browser as its own child, so the browser runs inside the slot and the
      helper's 540 s kill covers it. The script takes the seeded shots and closes the browser before it exits.
    - Start the static servers before; they only serve files.
    - Keep each batch well under 540 s. S1 before and after is two classic9 Normal puzzles below 1 s each, plus up
      to four pool puzzles and the browser start: about 30 s.
    - Checking that no lock file exists is not taking the slot. This is the orchestrator's work outside T06: it is
      neither T06's file-only package (D13) nor a family of the run manifest.

## 2. The shots

| # | Shows | URL (same on both ports) | Before (`main`) | After (branch, after T06) |
|---|---|---|---|---|
| S1 (generates: lock) | The fix itself: classic9 Normal | `?v=classic9&d=normal&seed=1046395910` | A Normal puzzle with the yellow "approximate" alert and a Retry button. Its texts: "The generator could not hit the requested level exactly, so this is the closest puzzle it found." and "The puzzle is in the requested score band but does not need a technique from the Normal tier." (score 214, 8 attempts) | An exact Normal puzzle, no alert (score 283, 30 clues, 1 attempt) |
| S2 | Wordoku Normal is offered | `?v=wordoku&d=normal` (no puzzle); optionally `&seed=778389444` (generates: lock) | Easy selected, the note "Wordoku does not offer “Normal”, so the difficulty was changed to “Easy”." List box: Very easy, Easy, Hard, Expert, Master, Nightmare | Normal selected, no note. List box: Very easy, Easy, Normal, Hard, Expert, Master, Nightmare. With the seed, a Normal puzzle (record: exact, score 300) |
| S3 | Diagonal X Easy is offered | `?v=diagonalX&d=easy`; optionally `&seed=1953569238` (lock) | Very easy selected and the note "Diagonal Sudoku (X) does not offer “Easy”, so the difficulty was changed to “Very easy”." List box: Very easy, Normal, Hard, Master, Nightmare, Hell 2 | Easy selected, no note. List box: Very easy, Easy, Normal, Hard, Master, Nightmare, Hell 2. With the seed, record: exact, score 127 |
| S4 (after ruling T06-SP2: unchanged) | Jigsaw Expert stays withheld | `?v=jigsaw9&d=expert` (no puzzle) | Hard selected and the note "Jigsaw Sudoku does not offer “Expert”, so the difficulty was changed to “Hard”." List box: Very easy, Easy, Normal, Hard, Master, Nightmare, Hell 2 | The same (owner decision Q-c9n-pub-2) |
| S5 | The help dialog lists the levels | `?v=wordoku` (no puzzle); then `page.evaluate(() => SG.help.open({ tab: 'variants', variantId: 'wordoku' }))`, and the same with `diagonalX`; capture `#help-variant-<id>` | The facts line "· Levels: …" without the gained level | The facts line with it: Wordoku "Very easy, Easy, Normal, Hard, Expert, Master, Nightmare"; Diagonal X as in the S3 list box (Jigsaw's line does not change) |
| S6 | Vietnamese | S2 and S5 with `&lang=vi` (no puzzle) | The note "Sudoku Chữ không có mức “Trung bình”, nên độ khó đã chuyển sang “Dễ”." | Trung bình selected; the facts line "Mức độ khó: Rất dễ, Dễ, Trung bình, Khó, Chuyên gia, Bậc thầy, Ác mộng" |
| S7 (optional) | No other offer changed | `?v=hyper&d=easy` (no puzzle) | Very easy selected and the note "Hyper Sudoku (Windoku) does not offer “Easy”, …" | The same: Hyper Sudoku keeps its list (T06 edits A1/A2 split the shared list by board) |

The form's default level is Normal (`store.js:37`). On a page of Wordoku without `d` (`?v=wordoku`), the form
selects Easy without a note before T06, because the link did not name the level (`store.js:748-757`). After T06 it
keeps Normal.

Alternative seeds:

| Cell | Seeds |
|---|---|
| S1 | 3562788497 (before score 243, after 274, 3 attempts); 1130431100 (239 → 309, 1 attempt) |
| Wordoku Normal | 2640307795, 2690640652 |
| Diagonal X Easy | 1970052667, 2104714904 |
| Jigsaw Expert | 1513522208, 999980081 |

A seed with a before/after contrast inside the record also exists for the gained cells: Wordoku 1322419500 gave Easy
in the earlier record (T22b) and exact Normal in T04. But on `main` the Generator does not offer that level at all, so
S2-S4 show the selector instead.

An optional steps shot for S1: the tab `#tab-steps`, the log's last entries. Before: eight "Attempt k of 8: filling
the whole grid." entries and the closest puzzle. After: one attempt and "Level reached: "Normal" (score 283, …)"
(`locale.en.js:649, 706-713`; **assumed**, not opened in a browser). Nothing else in the steps view changes in this
feature.

## 3. Sources of the numbers

| Claim | Status | Source |
|---|---|---|
| S1 before: approximate and shallow, score 214, 8 attempts | verified, base engine, pipeline route | `O/qualification/classic9-normal-baseline.json`, index 20; the same in T22b's record |
| S1 after: exact, score 283, 1 attempt | verified, version 3 | `docs/classic9-normal-hit-rate/evidence/T02b/identity-qualification40.json`; `evidence/T04/qualification.json` index 20 |
| Gained-cell seeds | verified | `evidence/T04/qualification.json` (wordoku normal index 15; diagonalX easy index 34; jigsaw9 expert index 14: exact hits) |
| Corrections to the closest offered level (easier when tied) | verified | `store.js:185-224`; ladder `difficulty.js:59-60` |
| A page without `seed` or `auto=1` generates nothing; the pool arms only after a generation | verified | `app.js:1247-1250`; `cache.js:15-20, 1464-1470` |
| The form's default level is Normal; a level the link did not name is corrected without a note | verified | `store.js:37, 748-757`, `controls.js:248-268` |
| Note texts | verified | `controls.js:1010-1011` (EN), `controls.js:1048` (VI) |
| Variant names | verified | `extra-regions.js:200, 205, 211`, `wordoku.js:433, 473`, `jigsaw.js:755` |
| Alert texts | verified | `locale.en.js:737-742`, `locale.vi.js:718-723`, `result-view.js:26-33` |
| Facts line | verified | `help.js:454-456, 513-517, 1009-1010, 1282-1283` |
| The Generator reproduces a record's puzzle for the same seed | **assumed** | The Generator sends its form defaults: symmetry `rotational180`, dig order `random`, `SG.digger.defaultMaxAttempts`. These look equal to the engine defaults that `qualify.js` relies on (`store.js:162-182, 287-301`, `qualify.js:217-219`, `difficulty.js:143`). If a shot shows another level, use an alternative seed; the "after" state of S2-S5 does not depend on the seed |

The pull request's description can take its facts from:
- `docs/classic9-normal-hit-rate/report.md` (summary);
- `closure.md`;
- `evidence/T04/verdicts.txt` (offered 85 → 88 in the record, lost 0, gained 3; classic9/normal 36/40 → 39/40; the
  published offers are 87 after Q-c9n-pub-2 (a));
- the T06 report, after T06.
