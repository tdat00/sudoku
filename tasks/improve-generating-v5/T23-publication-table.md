# T23: the publication table

| Item | Value |
|---|---|
| Written by | SA-Opus (pack author), 2026-11-28 |
| Read by | T23: this table is the whole scope of its edits |
| Source | the merged record `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json` (T22b, `6b492699`: 135 cells, 85 offered, 50 hidden) and `docs/improve-generating/qualification-v5.md` |
| Owner acceptance | Q-IG5-13. This table is written for answer (a), all six offers. With another answer the pack author re-issues it before T23 starts |
| Checked | the edits of §1 to §4 (comments excepted) and the level column of §5.1, applied in memory on `6b492699`: all eight Generator quick shards green, except two cases that compare a child process with the edited memory (a simulation artifact, see `docs/improve-generating/evidence/sa-opus/t23-table/sim-table.txt`). The other edits of §5 are document text that no quick suite parses; T23's own `help` runs check the guides |

`H` is `generator/tests/artifacts/improve-generating-v5/`. Line numbers are those of `6b492699`; find each text by its
content.

## 1. Offers

Six cells added, none removed. Killer `hard` and `expert` stay out (S-OD7; hidden in the record as well: 0 of 14
and 2 of 12 hits), and so does every `hell1` cell (hidden in all 15; Q-IG5-11 (c)).

| Cell | Record: hits / n, p95, budget | File | Before | After |
|---|---|---|---|---|
| greaterThan normal, expert | 40/40, 3.34 s, 10 s; 38/40, 5.91 s, 10 s | `generator/js/variants/greater-than.js:434` | `difficultySupport: ['veryEasy', 'easy', 'hard', 'master', 'hell2'],` | `difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],` |
| jigsaw9 nightmare | 40/40, 7.41 s, 10 s | `generator/js/variants/jigsaw.js:726` | `difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],` | `difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],` |
| mega16 nightmare | 40/40, 16.5 s, 30 s | `generator/js/variants/mega.js:77` | `difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2']),` | two lines, as mega12's (one line would be 111 characters): `difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare',` then, indented two more, `'hell2']),` |
| samurai hell2 | 40/40, 22.0 s, 30 s | `generator/js/variants/multigrid.js:321` | `definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master']),` | `definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),` |
| sohei nightmare | 39/40, 29.5 s, 30 s | `generator/js/variants/multigrid.js:322` | `definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),` | `definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2']),` |

The record's nine request errors are all in mega16 `hell1` (nine requests stopped by the 120 s guard,
`budget.exceeded`): a hidden cell, which changes no offer.

## 2. PERF_TARGETS

The rule of plan 4.9, in global level order: `min(board budget, max(the target already selected for the level
before, 0 when it has none, ceil(3 q)))`, `q` the raw p95 of the record in ms. It gives the board budget in all six
cases. The 79 other targets are kept, including the two whose new p95 is above them (classic6 `hard` 366 ms against
350 ms, diagonalX `normal` 231 ms against 200 ms): no refit, no cascade.

| Cell | q (ms) | Level before, its target | ceil(3 q) | Budget | Target |
|---|---:|---|---:|---:|---:|
| greaterThan normal | 3,341.0562 | easy, 700 | 10,024 | 10,000 | 10000 |
| greaterThan expert | 5,912.8574 | hard, 6000 | 17,739 | 10,000 | 10000 |
| jigsaw9 nightmare | 7,410.1286 | master, 2000 | 22,231 | 10,000 | 10000 |
| mega16 nightmare | 16,512.2825 | master, 10000 | 49,537 | 30,000 | 30000 |
| sohei nightmare | 29,534.6668 | master, 20000 | 88,605 | 30,000 | 30000 |
| samurai hell2 | 22,016.5636 | hell1, none (0) | 66,050 | 30,000 | 30000 |

`generator/tests/fixtures/perf-helper.js`, the five rows after the edit (no other row changes):

```js
    greaterThan: row(300, 700, 10000, 6000, 10000, 10000, null, null, 10000),
    jigsaw9: row(150, 1905, 350, 900, null, 2000, 10000, null, 10000),
    mega16: row(1500, 4000, 4000, 10000, null, 10000, 30000, null, 30000),
    samurai: row(3000, null, 8000, 20000, 20000, 20000, null, null, 30000),
    sohei: row(3000, null, 8000, 20000, 20000, 20000, 30000, null, 30000)
```

Its comment gains, after "It is a rule applied to qualification data, not a measurement of this script." and
before ` */`:

```js
   * improve-generating-v5 (T23): the six cells that the requalification of the final source offers again
   * (greaterThan normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare) take
   * min(budget, max(the target already selected for the level before, 0 when it has none, ceil(3 q))) from the
   * raw q of generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json, which is the
   * budget in all six cases; the other 79 targets are kept, without a refit or a cascade.
```

## 3. Population assertions of the quick suites

Each edit follows from the new offers; no other assertion changes. The tests that use each edited line:

| File | Tests (full names) |
|---|---|
| `generator/tests/suites/mega.test.js` (`PUBLISHED`) | `mega definitions > mega16: offers the levels the final qualification published (docs/difficulty-rating/qualification.md)` |
| `generator/tests/suites/multigrid.test.js` (`PUBLISHED`) | `samurai: registry and model > is registered as a multigrid variant with its own levels`, `samurai: registry and model > offers the levels of the final qualification (measured by tests/qualify.js)`, the same two of `sohei`, `multigrid puzzles > every board offers the levels of the final qualification` |
| `generator/tests/suites/controls.test.js` | `controls: the form model > offers only the difficulty levels of the variant` |
| `generator/tests/suites/store.test.js` | `store: URL parameters > reads variant options as o.<id> and only writes the non-default ones` |
| `generator/tests/suites/manual-corpus.test.js` (`PLAIN`) | `jigsaw: "> <level>: <count> puzzles > I5:" selects one test per published level, none for a hidden one` and the same of `greater-than` |
| same (`PUBLISHED` of the fixed diagnostic corpora) | `lists the fixed ladder and the published levels of every suite: killer and extra-regions nine, wordoku eight, and no corpus is built by reading the lazy keys` |
| same | `would notice an unguarded build: a probe of greater-than without its guard is refused for a hidden level and not for an offered one` (Greater-Than `normal` is offered now, `nightmare` stays hidden) |
| same (the performance table) | `has one positive target for each of the 79 offered cells of the registry, ...` (renamed, below) |

The line edits (`-` the line at `6b492699`, `+` its replacement; indentation as in the file):

```diff
generator/tests/suites/mega.test.js
-    mega16: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2']
+    mega16: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
generator/tests/suites/multigrid.test.js
-    samurai: ['veryEasy', 'normal', 'hard', 'expert', 'master'],
-    sohei: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2'],
+    samurai: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2'],
+    sohei: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
generator/tests/suites/controls.test.js
-        .toEqual(['veryEasy', 'normal', 'hard', 'expert', 'master']);
+        .toEqual(['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']);
generator/tests/suites/store.test.js
-      // Greater-Than no longer offers Normal (MS18c): its corrected default is Easy, which the URL then names
-      expect(S.toSearchString(gt)).toBe('?v=greaterThan&d=easy&o.futoshiki=1');
+      // Greater-Than offers Normal again (improve-generating-v5): the default level, which the URL does not name
+      expect(S.toSearchString(gt)).toBe('?v=greaterThan&o.futoshiki=1');
generator/tests/suites/manual-corpus.test.js (PLAIN)
-        { suite: 'jigsaw', id: 'jigsaw9', published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],
+        { suite: 'jigsaw', id: 'jigsaw9',
+          published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
-        { suite: 'greater-than', id: 'greaterThan', published: ['veryEasy', 'easy', 'hard', 'master', 'hell2'],
+        { suite: 'greater-than', id: 'greaterThan',
+          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
generator/tests/suites/manual-corpus.test.js (PUBLISHED of the fixed diagnostic corpora)
-        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],
-        'greater-than': ['veryEasy', 'easy', 'hard', 'master', 'hell2'],
+        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
+        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
generator/tests/suites/manual-corpus.test.js (the unguarded build)
-          recorded(function () { return a.read(p, g, 'normal'); }, 'checked');
+          recorded(function () { return a.read(p, g, 'nightmare'); }, 'checked');
```

The edits of the performance table, in order (`...` marks unchanged lines): the comment above `OLD`, a new map
`ADDED` after `RECALIBRATED`, the test's name, the `added` list, the expected value of an added cell, the counts and
the check of `ADDED`.

```js
      // The table of design.md 9.1 as it was before the final qualification, one row per variant, the nine levels
      // in order (null: never offered). Of the offered cells 62 keep these numbers; the 39 hidden ones lose theirs
      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED
      // are offered again with a new one (improve-generating-v5).
      ...
        'wordoku/easy': 2921
      };
      // The 6 targets of the cells that improve-generating-v5 offers again (T23: the rule of design.md 9.1 applied
      // to the raw p95 of generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json; the
      // table is tasks/improve-generating-v5/T23-publication-table.md), written out here and never read from the
      // table under test: key -> p95 target in ms. Each key is a cell that MS18c hid and that had a target in OLD.
      var ADDED = {
        'greaterThan/normal': 10000, 'greaterThan/expert': 10000, 'jigsaw9/nightmare': 10000,
        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000
      };
      ...
      it('has one positive target for each of the 85 offered cells of the registry, 62 unchanged, 17 ' +
        'recalibrated (MS18d) and 6 added (improve-generating-v5), and none for the 50 others (33 removed, 17 ' +
        'never offered)', function () {
        ...
        var updated = [];
        var added = [];
        var removed = 0;
        ...
              var recalibrated = Object.prototype.hasOwnProperty.call(RECALIBRATED, key);
              var again = Object.prototype.hasOwnProperty.call(ADDED, key);
              if (recalibrated) updated.push(key);
              if (again) added.push(key);
              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :
                OLD[def.id][i]]);
        ...
        expect(offered).toHaveLength(85);
        expect([removed, never]).toEqual([33, 17]);
        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 additions
        // are used on offered cells and positive whole numbers; 62 are kept.
        expect(Object.keys(RECALIBRATED)).toHaveLength(17);
        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());
        expect(Object.keys(ADDED)).toHaveLength(6);
        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());
        expect(offered.length - updated.length - added.length).toBe(62);
        Object.keys(ADDED).forEach(function (key) {
          var value = ADDED[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        ...
        expect(cells).toHaveLength(85);
```

## 4. Manual suites (edit only, never run)

The owner's answer to Q-IG5-13 is the request that AGENTS.md requires for editing a heavy suite. Their published-level
lists follow the offers; nothing else in them changes, and T23 runs none of them.

- `generator/tests/manual/greater-than.test.js`: `var PUBLISHED = ['veryEasy', 'easy', 'hard', 'master', 'hell2'];`
  becomes `var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'];`.
- `generator/tests/manual/jigsaw.test.js`: `var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'];`
  becomes `var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];`.

## 5. Documents

### 5.1 `USERGUIDE.md` and `USERGUIDE.vn.md`

The level column of the variants table (the `help` suites compare it with the registry), the same text in both:
mega16 `veryEasy–hard, master–nightmare, hell2`; jigsaw9 `veryEasy–hard, master–nightmare, hell2`; greaterThan
`veryEasy–master, hell2`; samurai `veryEasy, normal–master, hell2`; sohei `veryEasy, normal–nightmare, hell2`.

"Not every level is offered everywhere": `79 of the 135 combinations` becomes `85 of the 135 combinations`; Vietnamese
`79 trong 135` becomes `85 trong 135`.

"The hardest levels are the slowest", the whole bullet becomes:

> - **The hardest levels are the slowest**: of the 85 offered levels, 49 have a 95th percentile under one second.
>   The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.5 s),
>   Samurai hell 2 (22.0 s), Monster 16×16 hell 2 (21.6 s) and nightmare (16.5 s), Sohei hell 2 (15.1 s), Butterfly
>   nightmare (11.5 s) and hell 2 (11.0 s), then Mega 12×12 hell 2, Flower hell 2 and Greater-Than hell 2 (8.1 to
>   8.7 s). Single requests took up to 36.5 s (Sohei nightmare); the page stops a generation after 120 seconds (see
>   **Time limit** above). These times come from the latest qualification, and qualification.md lists all of them.
>   No host-load screen was recorded for this qualification; these are not strict-quiet timing evidence or
>   guarantees for another run or device.

"Các mức khó nhất chậm nhất", the whole bullet becomes:

> - **Các mức khó nhất chậm nhất**: trong 85 mức được cung cấp, 49 mức có phân vị 95 dưới một giây. Chậm nhất là các
>   mức địa ngục và ác mộng của bàn cờ lớn: Sohei ác mộng (phân vị 95 là 29,5 giây), Samurai địa ngục 2 (22,0 giây),
>   Quái vật 16×16 địa ngục 2 (21,6 giây) và ác mộng (16,5 giây), Sohei địa ngục 2 (15,1 giây), Cánh bướm ác mộng
>   (11,5 giây) và địa ngục 2 (11,0 giây), rồi Khổng lồ 12×12 địa ngục 2, Bông hoa địa ngục 2 và So sánh địa ngục 2
>   (8,1 đến 8,7 giây). Có yêu cầu đơn lẻ mất đến 36,5 giây (Sohei ác mộng); trang dừng một lần tạo đề sau 120 giây
>   (xem **Giới hạn thời gian** ở trên). Các thời gian này lấy từ lần kiểm định gần nhất, và qualification.md liệt kê
>   đủ. Lần kiểm định này không ghi lại số đo tải nền của máy; đây không phải bằng chứng về thời gian trên máy hoàn
>   toàn yên tĩnh hay bảo đảm cho lần chạy hoặc thiết bị khác.

The figures are those of the record: 85 offered cells, 49 with a p95 under 1 s; the largest p95, in ms: sohei
nightmare 29,534.7, samurai hell2 22,016.6, mega16 hell2 21,634.6, mega16 nightmare 16,512.3, sohei hell2 15,125.4,
butterfly nightmare 11,456.1 and hell2 10,960.9, mega12 hell2 8,718.3, flower hell2 8,672.3, greaterThan hell2
8,077.6; the largest single request of an offered cell 36,483.3 ms (sohei nightmare).

### 5.2 `generator/design.md`

- §5 "Levels offered" (`:318`): `79 of the 135 (variant, level) pairs` becomes `85 of the 135 (variant, level)
  pairs (79 in the final rating v3 qualification; six more since the requalification of improve-generating-v5,
  [qualification-v5.md](../docs/improve-generating/qualification-v5.md))`.
- §5, the table under that paragraph (`:320-334`): four rows as below, each in its place.
- §9.1, the first paragraph (it begins "The original contract of these budgets") ends with one more sentence:
  "improve-generating-v5 (T23): the six cells in *italics* below, which the requalification of the final source
  offers again (`generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`), take
  `min(budget, max(the target already selected for the level before, 0 when it has none, ceil(3 q)))` from their raw
  new p95 q, which is the budget in all six cases; the other 79 targets are kept, also the two whose new p95 is above
  them (classic6 `hard` 366 ms against 350 ms, diagonalX `normal` 231 ms against 200 ms): no refit, no cascade and no
  GP measurement (`tasks/improve-generating-v5/T23-publication-table.md`)."
- §9.1 table, five rows as below (italics mark the six added cells).
- §9.1, the paragraph of the `—` entries ends with: "Six of them are offered again since improve-generating-v5,
  with the targets in *italics* above."
- §9.1 "Status." ends with: "The six cells added by improve-generating-v5 have no GP measurement; their targets come
  from the rule above."
- §15, the row of `manual-corpus.test.js`: `(79 positive targets for the 79 offered cells, 62 unchanged and 17
  recalibrated by MS18d, each checked against the old table and an explicit list of the 17 written out in the test,
  never read from the table under test; 39 removed, 17 never offered;` becomes `(85 positive targets for the 85
  offered cells, 62 unchanged, 17 recalibrated by MS18d and 6 added by improve-generating-v5, each checked against
  the old table and explicit lists of the 17 and the 6 written out in the test, never read from the table under
  test; 33 removed, 17 never offered;`.
- §15.1, the paragraph "Retained budgets and the GP targets (MS18d)": "**Eleven contrasts** (retained base ms, before
  the factor → §9.1 GP target ms), offered levels only." becomes "**Eleven contrasts in MS18d** (retained base ms,
  before the factor → §9.1 GP target ms), offered levels only; fourteen since improve-generating-v5, with the three
  at the end of this paragraph." (added after T23's first report, so that the count matches the developer guides'
  "Fourteen"); its sentence that begins "`greater-than.test.js`
  has no differing row" begins "In MS18d `greater-than.test.js` had no differing row" instead, and the paragraph
  ends with: "Since improve-generating-v5 (T23) six cells are offered again with the board budget as their §9.1
  target, and no retained budget, title, threshold, statistic, time factor, seed, population or tier changed with
  them. Three contrasts of offered levels follow: `greater-than.test.js` Normal 700 → 10,000 and `jigsaw.test.js`
  Nightmare 5,000 → 10,000 (manual suites, p95, CV6, registered again now that the levels are published), and
  `suites/mega.test.js` mega16 Nightmare 10,000 → 30,000 (deep only, the p95 of 20 seeds in the `SG_DEEP=1` branch,
  registered again for the same reason). Greater-Than Expert keeps 10,000 against a target of 10,000, and Samurai
  Hell 2 and Sohei Nightmare have no retained budget (the deep levels of the multigrid suite end at Hard)."
- §15.1, the paragraph "Two sets of suites" (`:2064`), and §18, the row "Tests (§15)" (`:2265`): the Generator quick
  count `4,807 tests` takes the `QS-G` total of T23 step 4 (the suite counts as step 4 says), and the heavy suites'
  test count is removed, because the registration of the manual suites depends on the published levels and this
  quick-only task does not measure it (the per-level loops of the two suites of §4 alone register 16 more cases: 6
  for each of the two Greater-Than levels, 4 for Jigsaw Nightmare). In §15.1 "`jigsaw`; 1,029 tests together: every
  variant" becomes "`jigsaw`: every variant"; in §18 "(`--manual` / `--all`, 1,029 tests, so 5,836 in all, from the
  registration of `--all --list-tests`; CI runs the quick set only, §15.1)" becomes "(`--manual` / `--all`; CI runs
  the quick set only, §15.1)".

The four rows of the §5 table:

```text
| `mega16`, `jigsaw9` | veryEasy … hard, master … nightmare, hell2 |
| `greaterThan` | veryEasy … master, hell2 |
| `samurai` | veryEasy, normal … master, hell2 |
| `sohei` | veryEasy, normal … nightmare, hell2 |
```

The five rows of the §9.1 table:

```text
| `jigsaw9` | < 150 ms | **< 1.905 s** | < 350 ms | < 900 ms | — | < 2 s | *< 10 s* | — | **< 10 s** |
| `greaterThan` | < 300 ms | < 700 ms | *< 10 s* | < 6 s | *< 10 s* | < 10 s | — | — | < 10 s |
| `mega16` | < 1.5 s | < 4 s | < 4 s | < 10 s | — | < 10 s | *< 30 s* | — | **< 30 s** |
| `samurai` | < 3 s | — | < 8 s | < 20 s | < 20 s | < 20 s | — | — | *< 30 s* |
| `sohei` | < 3 s | — | < 8 s | < 20 s | < 20 s | < 20 s | *< 30 s* | — | **< 30 s** |
```

### 5.3 `DEVELOPERGUIDE.md` and `DEVELOPERGUIDE.vn.md`

The paragraph "Final GP of rating v3 (MS18d)" ends with one more sentence: "The six cells that improve-generating-v5
offers again (Greater-Than normal and expert, Jigsaw nightmare, Monster 16×16 nightmare, Samurai hell 2, Sohei
nightmare) take their targets from the rule of `generator/design.md` §9.1 and have no GP measurement." In Vietnamese,
"GP cuối của xếp hạng v3 (MS18d)" ends with: "Sáu ô mà improve-generating-v5 cung cấp lại (So sánh trung bình và
chuyên gia, Ghép hình ác mộng, Quái vật 16×16 ác mộng, Samurai địa ngục 2, Sohei ác mộng) lấy mục tiêu theo quy tắc
của `generator/design.md` §9.1 và chưa có số đo GP."

The paragraph of the retained budgets (`DEVELOPERGUIDE.md` `:1457-1465`, `DEVELOPERGUIDE.vn.md` `:1212-1221`):
"Eleven retained base values" becomes "Fourteen retained base values" ("Mười một giá trị gốc giữ lại" becomes "Mười
bốn giá trị gốc giữ lại"), and the sentence "Greater-Than has no differing row." becomes: "Since
improve-generating-v5, three further contrasts are Greater-Than Normal 700 → 10,000 and Jigsaw Nightmare 5,000 →
10,000 (manual CV6), and mega16 Nightmare 10,000 → 30,000 (deep only); retained budgets are unchanged." In
Vietnamese, "Greater-Than không có hàng nào khác." becomes: "Từ improve-generating-v5 có thêm ba đối chiếu:
Greater-Than Normal 700 → 10.000 và Jigsaw Nightmare 5.000 → 10.000 (CV6 thủ công), cùng mega16 Nightmare 10.000 →
30.000 (chỉ ở lần chạy sâu); các ngân sách giữ lại không đổi."

The test counts stay T23 step 4.

### 5.4 `docs/difficulty-rating/qualification.md`

The published qualification page (the guides link to it; the manual `difficulty` suite compares its table with the
registry).

- After the first paragraph (it ends "kept unchanged in [qualification-v2.md](../difficulty-v3/qualification-v2.md).")
  a new paragraph: "Since improve-generating-v5 (2026-11-28) the offers follow the requalification of the final
  source (record `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`, report
  [qualification-v5.md](../improve-generating/qualification-v5.md)): six levels are offered again (greaterThan
  normal and expert, jigsaw9 nightmare, mega16 nightmare, samurai hell2, sohei nightmare) and none is removed.
  "Levels offered" and "Table" below are that record; "Last run", "Removed levels", "Two close misses" and "Hidden in
  rating v2 and still hidden" describe the final rating v3 qualification (MS18c) and stay as its record."
- "Protocol", the first bullet: "with the 120 s active-time guard of the application" becomes "with the qualifier's
  unchanged 120 s per-request guard" (the application's own guard is a request-wall deadline, design.md §9.1 and
  §9.3), and the bullet ends with: "The application separately enforces a 120 s request-wall deadline; that
  is not a change to this qualification protocol." (`tests/qualify.js` keeps its header comment: the qualifier is
  frozen, its hash is part of the identity.)
- "Levels offered": `79 of the 135 pairs (rating v2: 118).` becomes `85 of the 135 pairs (rating v2: 118; the final
  rating v3 qualification: 79).`, and five rows become as below, each on one line.
- "Table": the 135 rows (from `| classic4 | veryEasy |` to `| wordoku | hell2 |`, `:201-335`) are replaced by the
  135 rows of `H/evidence/T22b/qualification.md` (its lines 3 to 137), byte for byte; the header, the separator and
  the sentence above stay.

The five rows of "Levels offered":

```text
| mega16 | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
| jigsaw9 | veryEasy, easy, normal, hard, master, nightmare, hell2 | 9 | 7 |
| greaterThan | veryEasy, easy, normal, hard, expert, master, hell2 | 9 | 7 |
| samurai | veryEasy, normal, hard, expert, master, hell2 | 9 | 6 |
| sohei | veryEasy, normal, hard, expert, master, nightmare, hell2 | 9 | 7 |
```

## 6. Scope of T23 from this table

- **Allowlist** (`SCOPE`): `generator/js/variants/greater-than.js,generator/js/variants/jigsaw.js,generator/js/variants/mega.js,generator/js/variants/multigrid.js,generator/tests/fixtures/perf-helper.js,generator/tests/suites/mega.test.js,generator/tests/suites/multigrid.test.js,generator/tests/suites/controls.test.js,generator/tests/suites/store.test.js,generator/tests/suites/manual-corpus.test.js,generator/tests/manual/greater-than.test.js,generator/tests/manual/jigsaw.test.js,generator/design.md,USERGUIDE.md,USERGUIDE.vn.md,DEVELOPERGUIDE.md,DEVELOPERGUIDE.vn.md,docs/difficulty-rating/qualification.md,generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs,generator/tests/artifacts/improve-generating-v5/evidence/T23/`.
- **Gates** (T23): `QT-G mega,multigrid,controls,store,manual-corpus,help,variants-registry,perf-tooling,qualification-records,difficulty-floor,ui-contract`
  during the work, then `QS-G` and `QS-P`.

## 7. Named items for later

- Two kept targets are below the record's p95: classic6 `hard` (350 ms; p95 366 ms) and diagonalX `normal` (200 ms;
  p95 231 ms). The rule keeps them; a later GP measurement decides (check-list N-17).
- The heavy tier registers its per-level cases from the offers (`OFFERED`, read from the registry, in the manual
  suites; the `PUBLISHED` map of `suites/mega.test.js` in its `SG_DEEP=1` branch), so after T23 it includes the
  added levels; T23 aligns only the two `PUBLISHED` assertions of §4. The retained budgets stay (the three
  contrasts of §5.2, design.md §15.1), so a live failure there is an honest numerical result (for example
  Greater-Than Normal: p95 3,341 ms in the record against 700 ms times the time factor 2). `tests/perf.js` (the GP
  script) measures every offered cell, the six added ones included, against their board-budget targets (sohei
  nightmare: p95 29.5 s in the record against 30 s); the manual `perf` suite measures only its 19 smoke cells, and
  its substitution `greaterThan/normal` to `greaterThan/easy` stays (a quick `manual-corpus` test pins it). None of
  it runs in this feature (check-list N-18).
