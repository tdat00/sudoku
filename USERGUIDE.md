# Sudoku User Guide

<a id="top"></a>

**English** · [Tiếng Việt](USERGUIDE.vn.md) · [Developer guide](DEVELOPERGUIDE.md) · [README](README.md)

**Live apps:**
[Sudoku Generator](https://tdat00.github.io/sudoku/generator/) ·
[Sudoku Player](https://tdat00.github.io/sudoku/player/) ·
[GitHub](https://github.com/tdat00/sudoku)

How to use the two apps. To run them from your own copy, to understand the code or to contribute, read the
[developer guide](DEVELOPERGUIDE.md).

- [Overview](#overview)
  - [The two apps](#the-two-apps)
  - [Open the apps](#open-the-apps)
  - [Licence](#licence)
- [Sudoku Generator](#sudoku-generator)
  - [What it is](#what-it-is)
  - [Generator features](#generator-features)
  - [Screenshots](#screenshots)
  - [Running it](#running-it)
  - [URL parameters](#url-parameters)
  - [Play in Sudoku Player](#play-in-sudoku-player)
  - [Known limitations](#known-limitations)
- [Sudoku Player](#sudoku-player)
  - [How to get a puzzle](#how-to-get-a-puzzle)
  - [Player features](#player-features)
  - [Run the player](#run-the-player)
  - [Privacy](#privacy)

---

# Overview

## The two apps

| App | Live | What it does |
|---|---|---|
| **[Sudoku Generator](#sudoku-generator)** | [tdat00.github.io/sudoku/generator](https://tdat00.github.io/sudoku/generator/) | Generates puzzles of 15 variants at nine difficulty levels, replays how each puzzle was made, prints and exports them |
| **[Sudoku Player](#sudoku-player)** | [tdat00.github.io/sudoku/player](https://tdat00.github.io/sudoku/player/) | Plays a puzzle: notes, undo / redo, error checking, hints that name the technique, a timer, saved progress |

Both are in English and Vietnamese, with light, dark and high-contrast themes, keyboard and touch support. The
generator's **Play** button opens its puzzles in the player.

![Sudoku Generator: a classic 9×9 puzzle halfway through the replay of its generation](docs/screenshots/screenshot-classic9-light.png)

[Back to top](#top)

## Open the apps

You need only a web browser (Chrome or Edge 100+, Firefox 100+, Safari 15.4+); there is nothing to install and no
account. Open [Sudoku Generator](https://tdat00.github.io/sudoku/generator/) or
[Sudoku Player](https://tdat00.github.io/sudoku/player/). The apps also run from a copy on your own computer; how
to get and start one is in the [developer guide](DEVELOPERGUIDE.md#run-it-locally).

[Back to top](#top)

## Licence

Released under the [MIT licence](LICENSE) © 2026 Dat Le.

[Back to top](#top)

---

# Sudoku Generator

A web app that generates Sudoku puzzles in **15 variants**, **guarantees the difficulty you ask for**, and
**shows you how every puzzle is made** — step by step, in English or Vietnamese. It runs entirely in your browser:
no account, no server, nothing to install. To *solve* a puzzle it has made, use its sibling app
**[Sudoku Player](#sudoku-player)**: the "Play" button opens the puzzle there ([details](#play-in-sudoku-player)).

## What it is

Most Sudoku generators hand you a puzzle and nothing else. This one is also a way to *learn how puzzles are made*:

1. You pick a variant, a difficulty, optionally a seed, and press **Generate**.
2. The generator runs at full speed and **keeps a short log** of how it dug the puzzle out of a full
   solution: every clue it removed and every one it had to put back.
3. The board shows the finished puzzle at once. Then you **step through how it was made**, by hand, with the
   First / Previous / Next / Last step buttons or the slider in the **Generation steps** tab under the board. The
   tab first prepares a score table for every step (in the background, a moment after the puzzle appears), then
   shows a few steps chosen so that the score rises steadily and never goes down (the full solution, the cages
   or signs, the removals, the finished puzzle); tick **Show all moves** to see every recorded change, including
   those that lowered the score. The tab describes the step that is on show, with the techniques the puzzle needs
   at that point and their score (a table on every step, also when the score did not change); its **Explain**
   icon opens the Help at that step (what, why, how, and the pseudocode that runs). The **Summary** tab next to it
   shows the difficulty of the finished puzzle and how its score adds up.
4. Every puzzle you generate is kept in a list on the left, so you can open it again, or print and export
   several of them together.

The difficulty is not a guess. A puzzle's score comes only from its empty cells and the solving techniques a
person needs to finish it — the hardest technique counts in full, the rest of the work on a logarithmic scale —
and the level is the score band the score falls in ([design.md](generator/design.md) §6.6). The digger only removes a clue
while the puzzle can still be solved with the techniques that fit the band of the requested level (the
*technique-bounded oracle*, [design.md](generator/design.md) §6.8), and it only returns puzzles with a complete logical
proof. The same seed with the same options always gives the same puzzle.

**Rating version compatibility.** "The same seed gives the same puzzle" holds within one rating/generator version.
This version changes what a level means and the generation (rating v3), so a link or a history entry made by an older
version may regenerate a different puzzle, the puzzles an older version cached are dropped once, and the scores already
stored in the history are not re-rated (what
changed in the stored data is in the [developer guide](DEVELOPERGUIDE.md#cache-and-pre-generation)). This version
also changes how the generator searches (generator version 2), so a link to a seed made before it may give another
puzzle; puzzles saved in the history since the previous version keep opening as they were saved. Generator version 3
changes the search once more: when a puzzle has as few clues as its level allows, the generator may now exchange
clues (clear some and show others) as long as the puzzle keeps that minimum, so Classic 9×9 at the normal level
reaches its level far more often. A link to a seed, or a history entry that keeps only its recipe, may therefore give
another puzzle in some variants and levels; puzzles saved in the history keep opening as they were saved. The history
now keeps the puzzles themselves: an entry saved since this version opens exactly the puzzle it saved, without
generating it again; its replay shows the solution, the structure and the finished puzzle, but not the original
step-by-step generation record. An entry saved by an older version keeps only its recipe (seed and settings): it
carries the note "Made by an earlier version", because selecting it generates the puzzle again with the current
generator and rating model.

## Generator features

- **15 variants** — classic 4×4, 6×6 and 9×9; Mega 12×12 and Monster 16×16; Diagonal (X); Hyper (Windoku);
  Jigsaw; Killer; Greater-Than; Samurai, Sohei, Butterfly and Flower (overlapping grids); Wordoku.
- **Nine difficulty levels** — very easy, easy, normal, hard, expert, master, nightmare, hell 1 and
  hell 2 — scored from 40 human solving techniques (34 classic ones: singles, locked candidates, subsets, fish,
  wings, chains; 1 for Jigsaw, 3 cage and 2 inequality techniques); every variant offers the levels it reaches
  reliably.
- **Step-by-step replay** of the generation, moved by hand (first, previous, next and last step, or a slider
  with a notch for every step), in two views of the same changes: by default a few steps chosen so that the score
  rises steadily and never goes down, or, with **Show all moves**, every recorded change, including the ones
  that lowered the score (a restart of the generation shows its drop to 0). Switching view keeps you at the same
  point of the generation. The score tables are prepared after the puzzle appears, and the Help ("How it works")
  explains the step with pseudocode.
- **A score table on every step** — the techniques the puzzle needs at that step with their uses, points and
  share of the score, then the empty cells and a Total, also on a step where the score did not change; the Total
  shows its change from the step before ("551 (+507)", "992 (unchanged)"). A step with nothing to solve yet (the
  full solution, the cages or signs, a restart) says so. In **Show all moves**, a board that the generator's
  solver could not rate within its limits shows why (and the techniques the solver applied, when there are some)
  instead of a score.
- **Score jumps explained** — a step whose score is at least three times the score before it **and** at least
  100 points higher gets a "Score jump ×12.5" badge (the ratio, rounded down to one decimal) and says why: which
  technique the generator's solution now uses, its weight, and the clue (or sign) that causes the jump, framed on
  the board when exactly one does. **Why?** opens the numbers behind the score (P, W, E, V, R, the level, what the
  generator's log records about the choice, and the first deduction that uses the technique). Two more labels
  help to read the steps: **First rated puzzle** marks the first step whose board has a score, and
  **New hardest technique** marks a step whose hardest technique the step before did not use (also on that
  technique's row of the table). These explanations describe the generator's own solution and its limited check,
  not every way to solve the puzzle.
- **Difficulty score you can read** — the Summary tab lists every technique the puzzle needs with its uses,
  points and its share of the score, then the empty cells, and a Total equal to the score; the Generation steps
  tab shows the same table for every step, so at the last step its Total is the score of the Summary.
- **Generated puzzles list** — every puzzle you make is saved in the browser (up to 100, newest first) and shown
  on the left as "variant" and "level: score, seed";   click one to open it again (a puzzle saved by this version
    opens as it was saved, without being generated again; an entry saved by an older version is generated again from
    its seed and settings with the current generator and rating model, says "Made by an earlier version" and may
    give a different puzzle), remove one, or clear the list.
- **Time limit** — a puzzle request has 120 seconds, counted from the moment you press Generate (waiting
  included, also when the page runs without a worker). When the limit is reached and a fully checked puzzle was
  already found, the best one is shown with the warning "The time limit was reached, so this is the best checked
  puzzle found so far. Its seed may not give this puzzle again."; it is saved in the list with the note "Returned
  at the time limit; its seed may not give this puzzle again.", never cached, and its seed is left out of the
  text export, the Play link and the print. Without such a puzzle the request fails as before.
- **Bilingual interface** (English / Vietnamese), switched without a reload; every string, including the
  solving techniques and the variant rules, exists in both languages.
- **Guaranteed result** — exactly one solution (checked by a separate solver), the requested level (a score in its
  band and a technique of that level's tier) or, when it cannot be reached, the best puzzle with a clear notice.
- **Print / PDF** — the Print dialog prints the puzzles you tick in the saved list (the one on screen is ticked at
  first), 1, 2 or 4 to a page (4 at first),   optionally with their solutions on pages of their own; choose "Save as PDF" in the print dialog to get a PDF file (vector graphics, so the lines stay sharp). A puzzle of the saved list is printed or exported as it
  was saved; only an entry saved by an older version is generated again first.
- **Text export** — the **Export** button next to **Print** shows the puzzles you tick in the saved list as readable text (`#1,Classic Sudoku 9x9,Hard,<seed>` then one grid row per line, `.` for empty cells) with a Copy
  button, to copy into a file or another tool.
- **Play in Sudoku Player** — the **Play** button next to **Print** hands every puzzle of the saved list, with the
  one on screen first, to the separate [Sudoku Player](#sudoku-player)
  web app, where you solve them with notes, undo/redo, checking, hints that name the technique and a timer. The
  puzzles travel inside the link (after the `#`), compressed, so nothing is uploaded; see
  [Play in Sudoku Player](#play-in-sudoku-player).
- **Accessible** — keyboard navigation, ARIA grid, live announcements, light, dark and high-contrast themes,
  adjustable text size, reduced motion.
- **In-app help** — the rules of all 15 variants, the technique ladder and keyboard shortcuts.
- **Static and offline** — the generator itself never sends anything anywhere. Recently generated puzzles are
  cached in the browser, and the next one is quietly pre-generated in the background, so *Generate* is often
  instant.

The variants (`id` is the value of the URL parameter `v`):

| `id` | Variant | Digits | Cells | Levels offered |
|------|---------|-------:|------:|----------------|
| `classic4` | Classic Sudoku 4×4 | 4 | 16 | veryEasy |
| `classic6` | Classic Sudoku 6×6 | 6 | 36 | veryEasy, hard |
| `classic9` | Classic Sudoku 9×9 | 9 | 81 | veryEasy–nightmare |
| `mega12` | Mega Sudoku 12×12 | 12 | 144 | veryEasy–nightmare, hell2 |
| `mega16` | Monster Sudoku 16×16 | 16 | 256 | veryEasy–hard, master–nightmare, hell2 |
| `diagonalX` | Diagonal Sudoku (X) | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
| `hyper` | Hyper Sudoku (Windoku) | 9 | 81 | veryEasy, normal–hard, master–nightmare, hell2 |
| `jigsaw9` | Jigsaw Sudoku | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
| `killer` | Killer Sudoku | 9 | 81 | veryEasy–normal |
| `greaterThan` | Greater-Than Sudoku | 9 | 81 | veryEasy–master, hell2 |
| `samurai` | Samurai Sudoku | 9 | 369 | veryEasy, normal–master, hell2 |
| `sohei` | Sohei Sudoku | 9 | 288 | veryEasy, normal–nightmare, hell2 |
| `butterfly` | Butterfly Sudoku | 9 | 144 | veryEasy, normal–nightmare, hell2 |
| `flower` | Flower Sudoku | 9 | 189 | veryEasy, normal–hard, master, hell2 |
| `wordoku` | Wordoku | 9 | 81 | veryEasy–nightmare |

## Screenshots

Replaying the generation of a Classic 9×9 puzzle (light theme, English):

![Classic 9×9 in the light theme, halfway through the replay](docs/screenshots/screenshot-classic9-light.png)

The same page in the dark theme and in Vietnamese:

![Classic 9×9 in the dark theme, Vietnamese interface](docs/screenshots/screenshot-classic9-dark-vi.png)

A Killer puzzle with its cages:

![A Killer Sudoku with dashed cages and their sums](docs/screenshots/screenshot-killer.png)

## Running it

You need only a web browser (Chrome or Edge 100+, Firefox 100+, Safari 15.4+). The live app is at
**[tdat00.github.io/sudoku/generator](https://tdat00.github.io/sudoku/generator/)**. A copy opened straight from
your disk works too, but less smoothly (see [Known limitations](#known-limitations)); how to run a copy, or to
publish your own, is in the [developer guide](DEVELOPERGUIDE.md#running-the-generator-locally).

Open the **Help** button for the rules of every variant, the technique ladder and the keyboard shortcuts.

## URL parameters

The address bar always holds the state of the page, so a link reproduces a puzzle exactly. Only values that
differ from the defaults are written. The page has no share-link button: copy the address, and a link that
carries a seed reproduces the puzzle. Any other parameter is ignored, the `trace` and `speed` of older links
included.

| Parameter | Example | Meaning |
|-----------|---------|---------|
| `v` | `v=jigsaw9` | Variant id (the table above). Default `classic9`. |
| `d` | `d=hard` | Difficulty: `veryEasy`, `easy`, `normal`, `hard`, `expert`, `master`, `nightmare`, `hell1`, `hell2`; a level the variant does not offer becomes the nearest one it offers. Default `normal`. |
| `seed` | `seed=1734567890` | Seed. A whole number 0–4294967295 is used as it is; any other text is hashed to one. Missing = random. A link (or a reload) with a seed generates that puzzle as soon as the page loads. |
| `sym` | `sym=mirrorH` | Symmetry of the given cells: `none`, `rotational180` (default), `rotational90`, `mirrorH`, `mirrorV`, `mirrorBoth`, `diagonal`, `antiDiagonal`. |
| `mode` | `mode=letters` | Symbol set: `digits`, `letters`, `colors`, `shapes`, `word` (Wordoku only). Default: the variant's own. |
| `order` | `order=snake` | Order in which clues are tried: `random` (default), `rowByRow`, `snake`, `spiral`, `jumpOne`. |
| `attempts` | `attempts=12` | Full grids to try before settling for the closest puzzle, 1–20. Without it the number follows the board: 8 up to 81 cells, 4 up to 144 cells (Mega 12×12, Butterfly), 2 above (Flower, Sohei, Samurai, Monster 16×16). A link written with `attempts` keeps that number, also one equal to the default. |
| `sol` | `sol=1` | Show the solution next to the puzzle. |
| `o.<id>` | `o.cageSize=2` | An option of the chosen variant, for example `o.compactness=0.8` (jigsaw9), `o.futoshiki=1` (greaterThan), `o.placement=row` (wordoku). |
| `lang` | `lang=vi` | Language: `en` or `vi`. Default: the stored choice, then the browser language. |
| `auto` | `auto=1` | Generate as soon as the page loads (a link with a `seed` does so anyway). |

`?v=classic9&d=master&seed=42&lang=vi&auto=1` always gives the same puzzle. The **Maximum attempts** option
(Advanced options) is the same number as `attempts`. Until you type one it follows the board you choose; a number
you type is kept for every board, in the address bar and after a reload, and emptying the field makes it follow the
board again. A puzzle that is generated again from an older history entry (to open, print or export it) or rebuilt from a
cached copy is generated with the number it was made with, so an older puzzle of a large board made with 8 attempts is made with 8
again, and the field then shows that number as your own. Settings saved by an older version that hold 8 are read as
the default, because they cannot be told from a deliberately chosen 8; entering 8 again makes it an explicit choice,
kept for every board. Settings are also kept in the
browser's `localStorage`, never sent anywhere: `sg.prefs.v1` (language, theme, text size, reduced motion, the
colour-blind symbol), `sg.lastConfig.v1` (the last options), `sg.cache.v1` (up to 20 recently generated puzzles,
so that the same puzzle opens at once), `sg.history.v2` (the list of generated puzzles on the left, up to 100; a
list an older version kept under `sg.history.v1` is read once and left as it was). A
link that names a puzzle parameter wins over the stored options. If storage is blocked, the page keeps everything
in memory for the session.

## Play in Sudoku Player

The generator only **generates** puzzles. Solving them is the job of its sibling,
**[Sudoku Player](#sudoku-player)** (published at
[tdat00.github.io/sudoku/player](https://tdat00.github.io/sudoku/player/)): a separate app with a grid you can fill in, candidate notes,
undo/redo, error checking, hints that name the logical technique, a timer, progress saved per puzzle, all 15
variants, English / Vietnamese, themes and accessibility.

**How the puzzles get there.** Press the **Play** button next to **Print** in the main panel. The page takes
**every puzzle of the saved list** (and the puzzle on screen, if it is not in the list), writes them as the
readable text of the **Export** box, packs that text into one token and opens the player (next to the generator
on the same site) in a new tab, at `…/player/index.html#puzzle=<token>&active=<n>`. `active` is the number of the
puzzle that was on screen: the player puts exactly that one on its board and lists all the others. Puzzles that
are not at hand are taken from the history as they were saved, and only an entry saved by an older version is
generated again from its seed first (a small dialog shows the progress and ends with an
**Open the player** button). The token is in the URL **fragment** (after the `#`), which a browser never sends to
a server, so nothing is uploaded. Because it is compressed text, a hundred puzzles fit in a link of a few tens of
kB; when the link is longer than about 100 kB a toast warns that some apps and servers cut long links.

The format of the link, and how to point the button at another copy of the player, are in the
[developer guide](DEVELOPERGUIDE.md#the-exchange-format).

## Known limitations

- **Opened from a file** (`file://`), the generator is less smooth: browsers do not allow it to work in the
  background there, so it works in small slices on the page itself. The page stays responsive between slices but
  may pause for a moment on a large board (up to a few hundred milliseconds), **Cancel** takes effect at the next
  slice, and the next puzzle is not pre-generated in the background. The live site, or a copy served by a web
  server ([developer guide](DEVELOPERGUIDE.md#running-the-generator-locally)), does not have this problem.
  The score tables of the **Generation steps** tab are also calculated on the page there: the tab waits for you
  to press **Prepare score tables** (nothing is calculated before, and the replay controls stay off until the
  tables are ready), and the page may stop responding briefly while it works; the finished puzzle and the Summary
  tab are usable before that.
- **The time limit without a worker** (a page opened from a file): a long piece of work, such as one complete
  grid or one rating, cannot be cut, so the limit takes effect after 120 seconds, at the next safe boundary, when
  that piece ends.
- **No real screen-reader run.** Keyboard operation, ARIA roles and live announcements are implemented and
  checked in a headless browser, but no one has listened to them with a screen reader yet.
- **The difficulty is an estimate**: the weights of the techniques and the score bands of the levels were chosen
  from measurements of generated puzzles, not from tests with human solvers
  ([details](DEVELOPERGUIDE.md#known-technical-limitations)). A combination that is hard to reach (a strict
  symmetry with a very high level) returns the closest puzzle with a notice instead of the exact level.
- **Large boards stop sooner**: a request for a large board tries fewer grids by default (4 for Mega 12×12 and
  Butterfly, 2 for Flower, Sohei, Samurai and Monster 16×16, against 8 for the others), because one attempt on
  such a board can take from several seconds to about a minute and the page stops a generation after 120 seconds
  (see **Time limit** above). When none of those grids reaches the requested level exactly you get the closest puzzle with a notice: it is
  valid and has one solution, but its level can differ, most often on the hardest levels. Which levels a large board
  offers is decided by the qualification, not by this default; you can raise the number in the advanced options at
  the price of longer waits.
- **Not every level is offered everywhere**: only the levels in the table above, 87 of the 135 combinations of
  variant and level. Classic 4×4 offers only very easy and Classic 6×6 very easy and hard; Killer offers very easy
  to normal, and no variant offers all nine levels. A level is offered only when it passed the qualification
  ([docs/difficulty-rating/qualification.md](docs/difficulty-rating/qualification.md)); Killer hard and expert are
  also withheld on purpose (decision S-OD7) until a later calibration, whatever a new qualification says, and so is
  Jigsaw expert (decision Q-c9n-pub-2), which passed the latest qualification only at its threshold. A stored
  setting or a link that names a level its variant no longer offers is moved to the nearest one it offers (the
  easier on a tie), and the page says so.
- **The hardest levels are the slowest**: of the 87 offered levels, 52 have a 95th percentile under one second.
  The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.3 s),
  Samurai hell 2 (22.1 s), Monster 16×16 hell 2 (21.2 s) and nightmare (16.7 s), Sohei hell 2 (15.3 s), Butterfly
  nightmare (11.5 s) and hell 2 (11.0 s), then Flower hell 2, Mega 12×12 hell 2 and Greater-Than hell 2 (8.3 to
  9.4 s). Single requests took up to 36.6 s (Sohei nightmare); the page stops a generation after 120 seconds (see
  **Time limit** above). These times come from the latest qualification, and qualification.md lists all of them.
  No host-load screen was recorded for this qualification; these are not strict-quiet timing evidence or
  guarantees for another run or device.
- **Wordoku in Vietnamese**: nine-letter words with nine different letters are rare in Vietnamese, so the
  list is short; when it is too short the English list is used and a notice says so.
- **Settings**: the switch that turns background pre-generation off is not remembered between visits.
- **Not built**: a minimap or horizontal scrolling for Monster 16×16 on phones (the board scales to the
  screen width instead), and a "warm start" that digs a harder puzzle from an easier one.
- **Browsers**: developed and checked in Chromium-based Edge only; Firefox 100+ and Safari 15.4+ are the
  supported targets but have not been tried, and neither has a real phone.
- **The Play button** needs a browser that does not block pop-ups for the page, and the player next to the
  generator (as on the live site). A link longer than about 100 kB (a very long list of puzzles) may be cut by
  chat apps and servers and then does not open every puzzle in the player.

[Back to top](#top)

---

# Sudoku Player

**Sudoku Player** is a small web app that opens a Sudoku puzzle made by
[Sudoku Generator](https://tdat00.github.io/sudoku/generator/) and lets you **play** it online: notes, exact undo
and redo, error checking, hints that name the logical technique they use, a timer, and progress that is saved
for you. English and Vietnamese, light / dark / high-contrast themes, keyboard and touch, no server, no
account, nothing to install. **Open it: [tdat00.github.io/sudoku/player](https://tdat00.github.io/sudoku/player/).**

## How to get a puzzle

1. In Sudoku Generator press **Play** (at the top right of the generator's main panel): its link opens here with
   **every puzzle of the generator's list** in the address (`#puzzle=<token>&active=<n>`: their text, compressed
   and URL-safe), which is read in your browser and then removed from the address bar. All the puzzles go into
   the list on the left, and the one that was on screen in the generator opens first.
2. Or press **Import** and paste the text of Sudoku Generator's **Export** box (one or many puzzles, up to 200
   in one text, of any variant — a header line `#1,variant,level,seed`, the grid, and for Jigsaw, Killer, Greater-Than and Wordoku a
   few lines that describe the board); you can also drop a text file (up to 8 MB) anywhere on the page. Every puzzle that can
   be rebuilt goes into the list on the left and the first one opens; one that cannot (for example a text from an
   older generator without those lines) is listed as skipped. A link (`…#puzzle=<token>`) or one line of 81
   (9×9), 36 (6×6) or 16 (4×4) characters where `.`, `0`, `-` and `_` mean an empty cell also work. The
   **Share** button (before Import) gives the link of the puzzle on the board.
3. Or pick one of the **imported puzzles** on the left (a faded icon marks a solved one and one in progress; the
   list keeps its order while you play); a reload brings back the puzzle you were playing.

[Back to top](#top)

## Player features

- **All 15 variants** are playable: Classic 4×4, 6×6 and 9×9, Mega 12×12, Monster 16×16, Diagonal (X), Hyper
  (Windoku), Jigsaw, Killer, Greater-Than, Samurai, Sohei, Butterfly, Flower and Wordoku.
- Imported difficulty names cover **Very easy, Easy, Normal, Hard, Expert, Master, Nightmare, Hell 1 and
  Hell 2**, in English and Vietnamese. Puzzles from older versions of the generator still open, but their old
  level ids (`medium`, `veryHard`, `evil`, `nightmare1`, `nightmare2`) are not translated: such a puzzle opens
  with an unknown difficulty (no level in its title). A puzzle keeps its saved progress when only its rating
  changes.
- Select by mouse, touch or keyboard (arrow keys, Home / End, Page Up / Down); type a symbol or use the
  on-screen number pad; notes (`N`); erase; undo / redo (`Ctrl+Z`, `Ctrl+Y`).
- Error checking: off, rule conflicts (repeats, cage sums, signs) or every wrong entry as you type.
- **Hints** in three steps (the technique and where to look, the cells, the move) that are always correct and
  name one of 40 techniques, with a translated name and description. If a chain step represents a group of cells, it
  is written in brackets: `(R1C1=5 ∨ R1C2=5)` means that at least one of those cells holds the 5, and
  `(R1C1≠5 ∧ R1C2≠5)` that none of them does; a true group does not tell you which cell holds the digit.
- Symbol modes: digits, letters, colours (always with a shape), shapes and the Wordoku word; a solved Wordoku
  shows its key word and, when the built-in word book knows the word, its meaning.
- A timer that pauses when you leave the tab, completion detection and reveal-a-cell.
- **Saved progress** per puzzle (the last 100 puzzles) and the last 100 imported puzzles; opening the same puzzle
  again offers *Continue* or *Start over*.
- A summary above the puzzle (variant, level, seed and the description of the variant), and a status box with
  **Play / Pause / Resume** and **Reset** (it appears only while the game is paused or solved), the time and the filled cells,
  separate for every puzzle: leaving a running game pauses it.
- An **Options** frame (closed at first) with the symbols, the check mode and the notes behaviour. The play frame
  (tools and pad) expands to show the actions on the puzzle (fill in all notes, reveal a cell, which asks for a
  second press), hidden at first, right under the pad. Clicking a cell also pops up the
  keys next to it; on a small screen the tools and the pad are fixed to the bottom and the buttons are icons.
- Settings (language, theme, text size, reduced motion, colour symbol, check mode, notes behaviour,
  coordinates), and a **guide** (`help.html`, opened by the Help button in a new tab): the basics of playing, how
  the hints work, the techniques that solve harder puzzles with a real example for each of the 40, and the
  keyboard shortcuts.
- Accessible: skip link, an ARIA grid with spoken cell labels, live announcements, focus kept in dialogs,
  contrast checked from the design tokens, forced-colours and reduced-motion support.

[Back to top](#top)

## Run the player

There is nothing to install: open
**[tdat00.github.io/sudoku/player](https://tdat00.github.io/sudoku/player/)**. Add `?lang=vi` to the address for
Vietnamese (the guide too: `help.html?lang=vi`; `help.html#tech-xWing` opens one technique).

The puzzle link looks like `…/index.html#puzzle=<token>` (with `&active=<n>` for a list of puzzles). The token is
compressed and URL-safe, and the part after the `#` never leaves the browser. A text file or a pasted line works
without any token. To run the player from a copy on your computer, see the
[developer guide](DEVELOPERGUIDE.md#run-the-player-locally).

[Back to top](#top)

## Privacy

Everything runs in your browser; nothing is uploaded, there are no accounts, trackers or cookies. Only these
items are kept in the local storage of the browser (the Remove all button of the list of puzzles deletes the
puzzles and the progress):

| Key | What |
|-----|------|
| `sg.player.prefs.v1` | language, theme, text size and the other settings |
| `sg.player.progress.v1` | your progress on the last 100 puzzles |
| `sg.player.puzzles.v1` | the last 100 puzzles you imported |
| `sg.player.last.v1` | the puzzle that was on the board |

If the browser blocks storage, the player says so and keeps your game in memory until you close the tab.

[Back to top](#top)
