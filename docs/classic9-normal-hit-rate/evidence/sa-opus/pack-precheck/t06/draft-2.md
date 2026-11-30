# T06 pre-check, draft 2: every literal edit of T06 except those of the published qualification page

#### Edit A1 — `generator/js/variants/extra-regions.js`

```js
  /** Levels both boards offer (final qualification, docs/difficulty-rating/qualification.md). */
  const LEVELS = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

```js
  /**
   * Levels each board offers (docs/difficulty-rating/qualification.md): the final qualification's, with
   * diagonalX easy added by the requalification of generator version 3 (classic9-normal-hit-rate).
   */
  const LEVELS = Object.freeze({
    diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
    hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
  });
```

#### Edit A2 — `generator/js/variants/extra-regions.js`

```js
      difficultySupport: LEVELS.slice(),
```

```js
      difficultySupport: LEVELS[id].slice(),
```

#### Edit B1 — `generator/js/variants/jigsaw.js`

```js
    difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
```

```js
    difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
```

#### Edit C1 — `generator/js/variants/wordoku.js`

```js
      difficultySupport: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'],
```

```js
      difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'],
```

#### Edit D1 — `generator/tests/fixtures/perf-helper.js`

```js
    diagonalX: row(80, null, 200, 500, null, 1200, 10000, null, 3000),
```

```js
    diagonalX: row(80, 2185, 200, 500, null, 1200, 10000, null, 3000),
```

#### Edit D2 — `generator/tests/fixtures/perf-helper.js`

```js
    jigsaw9: row(150, 1905, 350, 900, null, 2000, 10000, null, 10000),
```

```js
    jigsaw9: row(150, 1905, 350, 900, 10000, 2000, 10000, null, 10000),
```

#### Edit D3 — `generator/tests/fixtures/perf-helper.js`

```js
    wordoku: row(100, 2921, null, 600, 600, 1500, 1500, null, null),
```

```js
    wordoku: row(100, 2921, 2921, 600, 600, 1500, 1500, null, null),
```

#### Edit D4 — `generator/tests/fixtures/perf-helper.js`

```js
   * budget in all six cases; the other 79 targets are kept, without a refit or a cascade.
   */
```

```js
   * budget in all six cases; the other 79 targets are kept, without a refit or a cascade.
   * classic9-normal-hit-rate (T06): the three cells that the requalification of generator version 3 offers
   * (diagonalX easy, jigsaw9 expert, wordoku normal) take the same rule from the raw q of
   * docs/classic9-normal-hit-rate/evidence/T04/qualification.json: 2185, 10000 (the budget) and 2921 (the target
   * of the level before); the other 85 targets are kept, without a refit or a cascade.
   */
```

#### Edit E1 — `generator/tests/suites/manual-corpus.test.js`

```js
        { suite: 'jigsaw', id: 'jigsaw9',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
```

```js
        { suite: 'jigsaw', id: 'jigsaw9',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
```

#### Edit E2 — `generator/tests/suites/manual-corpus.test.js`

```js
        { suite: 'wordoku', id: 'wordoku', published: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'],
```

```js
        { suite: 'wordoku', id: 'wordoku',
          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'],
```

#### Edit E3 — `generator/tests/suites/manual-corpus.test.js`

```js
        var published = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
        ['diagonalX', 'hyper'].forEach(function (id) {
          expect(levelsOf(b, id)).toEqual(published);
```

```js
        var published = {
          diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
          hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
        };
        ['diagonalX', 'hyper'].forEach(function (id) {
          expect(levelsOf(b, id)).toEqual(published[id]);
```

#### Edit E4 — `generator/tests/suites/manual-corpus.test.js`

```js
              if (published.indexOf(level) !== -1) expectOne('extra-regions', filter, name);
```

```js
              if (published[id].indexOf(level) !== -1) expectOne('extra-regions', filter, name);
```

#### Edit E5 — `generator/tests/suites/manual-corpus.test.js`

```js
        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
        'extra-regions': ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
        wordoku: ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare']
```

```js
        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],
        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],
        'extra-regions': {
          diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
          hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
        },
        wordoku: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare']
```

#### Edit E6 — `generator/tests/suites/manual-corpus.test.js`

```js
          expect(p.PUBLISHED).toEqual(PUBLISHED[a.name]);
          expect(levelsOf(b, a.groups(b)[0].id)).toEqual(PUBLISHED[a.name]);
```

```js
          expect(p.PUBLISHED).toEqual(PUBLISHED[a.name]);
          a.groups(b).forEach(function (g) {
            var published = a.name === 'extra-regions' ? PUBLISHED[a.name][g.id] : PUBLISHED[a.name];
            expect(levelsOf(b, g.id)).toEqual(published);
          });
```

#### Edit E7 — `generator/tests/suites/manual-corpus.test.js`

```js
      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED
      // are offered again with a new one (improve-generating-v5).
```

```js
      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED
      // (improve-generating-v5) and the 3 listed in ADDED_C9N (classic9-normal-hit-rate) are offered again with a
      // new one.
```

#### Edit E8 — `generator/tests/suites/manual-corpus.test.js`

```js
        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000
      };
```

```js
        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000
      };
      // The 3 targets of the cells that classic9-normal-hit-rate offers again (T06: the rule of design.md 9.1 applied
      // to the raw p95 of docs/classic9-normal-hit-rate/evidence/T04/qualification.json, the requalification of
      // generator version 3; the task is tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md), written out
      // here and never read from the table under test: key -> p95 target in ms. Each key is a cell that MS18c hid
      // and that had a target in OLD.
      var ADDED_C9N = { 'diagonalX/easy': 2185, 'jigsaw9/expert': 10000, 'wordoku/normal': 2921 };
```

#### Edit E9 — `generator/tests/suites/manual-corpus.test.js`

```js
      it('has one positive target for each of the 85 offered cells of the registry, 62 unchanged, 17 ' +
        'recalibrated (MS18d) and 6 added (improve-generating-v5), and none for the 50 others (33 removed, 17 ' +
        'never offered)', function () {
```

```js
      it('has one positive target for each of the 88 offered cells of the registry, 62 unchanged, 17 ' +
        'recalibrated (MS18d), 6 added (improve-generating-v5) and 3 added (classic9-normal-hit-rate), and none ' +
        'for the 47 others (30 removed, 17 never offered)', function () {
```

#### Edit E10 — `generator/tests/suites/manual-corpus.test.js`

```js
        var added = [];
        var removed = 0;
```

```js
        var added = [];
        var addedC9n = [];
        var removed = 0;
```

#### Edit E11 — `generator/tests/suites/manual-corpus.test.js`

```js
              var again = Object.prototype.hasOwnProperty.call(ADDED, key);
              if (recalibrated) updated.push(key);
              if (again) added.push(key);
              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :
                OLD[def.id][i]]);
```

```js
              var again = Object.prototype.hasOwnProperty.call(ADDED, key);
              var gained = Object.prototype.hasOwnProperty.call(ADDED_C9N, key);
              if (recalibrated) updated.push(key);
              if (again) added.push(key);
              if (gained) addedC9n.push(key);
              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :
                gained ? ADDED_C9N[key] : OLD[def.id][i]]);
```

#### Edit E12 — `generator/tests/suites/manual-corpus.test.js`

```js
        expect(offered).toHaveLength(85);
        expect([removed, never]).toEqual([33, 17]);
        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 additions
        // are used on offered cells and positive whole numbers; 62 are kept.
        expect(Object.keys(RECALIBRATED)).toHaveLength(17);
        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());
        expect(Object.keys(ADDED)).toHaveLength(6);
        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());
        expect(offered.length - updated.length - added.length).toBe(62);
```

```js
        expect(offered).toHaveLength(88);
        expect([removed, never]).toEqual([30, 17]);
        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 and the 3
        // additions are used on offered cells and positive whole numbers; 62 are kept.
        expect(Object.keys(RECALIBRATED)).toHaveLength(17);
        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());
        expect(Object.keys(ADDED)).toHaveLength(6);
        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());
        expect(Object.keys(ADDED_C9N)).toHaveLength(3);
        expect(addedC9n.slice().sort()).toEqual(Object.keys(ADDED_C9N).sort());
        expect(offered.length - updated.length - added.length - addedC9n.length).toBe(62);
```

#### Edit E13 — `generator/tests/suites/manual-corpus.test.js`

```js
        Object.keys(ADDED).forEach(function (key) {
          var value = ADDED[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        var cells = tools.cells().map(function (c) { return c.key; });
        expect(cells).toHaveLength(85);
```

```js
        Object.keys(ADDED).forEach(function (key) {
          var value = ADDED[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        Object.keys(ADDED_C9N).forEach(function (key) {
          var value = ADDED_C9N[key];
          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);
        });
        var cells = tools.cells().map(function (c) { return c.key; });
        expect(cells).toHaveLength(88);
```

#### Edit F1 — `generator/tests/manual/jigsaw.test.js`

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'];
```

#### Edit G1 — `generator/tests/manual/wordoku.test.js`

```js
  var PUBLISHED = ['veryEasy', 'easy', 'hard', 'expert', 'master', 'nightmare'];
```

```js
  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'nightmare'];
```

#### Edit H1 — `generator/tests/manual/extra-regions.test.js`

```js
  /** The levels of the final qualification (docs/difficulty-rating/qualification.md), the same for both variants. */
  var PUBLISHED = ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];
```

```js
  /**
   * The levels of the final qualification (docs/difficulty-rating/qualification.md), per variant: diagonalX also
   * offers easy since the requalification of generator version 3 (classic9-normal-hit-rate).
   */
  var PUBLISHED = {
    diagonalX: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],
    hyper: ['veryEasy', 'normal', 'hard', 'master', 'nightmare', 'hell2']
  };
```

#### Edit H2 — `generator/tests/manual/extra-regions.test.js`

```js
          expect(SG.variants.get(id).difficultySupport).toEqual(PUBLISHED);
          SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED.indexOf(level) === -1; })
```

```js
          expect(SG.variants.get(id).difficultySupport).toEqual(PUBLISHED[id]);
          SG.difficulty.LEVELS.filter(function (level) { return PUBLISHED[id].indexOf(level) === -1; })
```

#### Edit J1 — `generator/design.md`

```text
85 of the 135 (variant, level) pairs (79 in the final rating v3 qualification; six more since the requalification of improve-generating-v5, [qualification-v5.md](../docs/improve-generating/qualification-v5.md))
```

```text
88 of the 135 (variant, level) pairs (79 in the final rating v3 qualification; six more since the requalification of improve-generating-v5, [qualification-v5.md](../docs/improve-generating/qualification-v5.md); three more since the requalification of generator version 3, [closure.md](../docs/classic9-normal-hit-rate/closure.md))
```

#### Edit J2 — `generator/design.md`

```text
| `mega16`, `jigsaw9` | veryEasy … hard, master … nightmare, hell2 |
| `diagonalX`, `hyper` | veryEasy, normal … hard, master … nightmare, hell2 |
```

```text
| `mega16` | veryEasy … hard, master … nightmare, hell2 |
| `jigsaw9` | veryEasy … nightmare, hell2 |
| `diagonalX` | veryEasy … hard, master … nightmare, hell2 |
| `hyper` | veryEasy, normal … hard, master … nightmare, hell2 |
```

#### Edit J3 — `generator/design.md`

```text
| `wordoku` | veryEasy … easy, hard … nightmare |
```

```text
| `wordoku` | veryEasy … nightmare |
```

#### Edit J4 — `generator/design.md`

```text
no refit, no cascade and no GP measurement (`tasks/improve-generating-v5/T23-publication-table.md`).
```

```text
no refit, no cascade and no GP measurement (`tasks/improve-generating-v5/T23-publication-table.md`). classic9-normal-hit-rate (T06): the three cells in *italics* below that the requalification of generator version 3 offers (`docs/classic9-normal-hit-rate/evidence/T04/qualification.json`) take the same rule from their raw p95 q: diagonalX `easy` max(80, ceil(3 × 728.2621) = 2,185) = 2,185 ms; jigsaw9 `expert` min(10,000, max(900, ceil(3 × 9,088.2879) = 27,265)) = 10,000 ms, the budget; wordoku `normal` max(2,921, ceil(3 × 945.8374) = 2,838) = 2,921 ms, the target of `easy`; the other 85 targets are kept, also diagonalX `normal` (200 ms), now below the new `easy` (2,185 ms): no refit, no cascade and no GP measurement (`tasks/classic9-normal-hit-rate/T06-publish-gained-levels.md`).
```

#### Edit J5 — `generator/design.md`

```text
| `diagonalX` | < 80 ms | — | < 200 ms | < 500 ms | — | < 1.2 s | **< 10 s** | — | < 3 s |
```

```text
| `diagonalX` | < 80 ms | *< 2.185 s* | < 200 ms | < 500 ms | — | < 1.2 s | **< 10 s** | — | < 3 s |
```

#### Edit J6 — `generator/design.md`

```text
| `jigsaw9` | < 150 ms | **< 1.905 s** | < 350 ms | < 900 ms | — | < 2 s | *< 10 s* | — | **< 10 s** |
| `wordoku` | < 100 ms | **< 2.921 s** | — | < 600 ms | < 600 ms | < 1.5 s | < 1.5 s | — | — |
```

```text
| `jigsaw9` | < 150 ms | **< 1.905 s** | < 350 ms | < 900 ms | *< 10 s* | < 2 s | *< 10 s* | — | **< 10 s** |
| `wordoku` | < 100 ms | **< 2.921 s** | *< 2.921 s* | < 600 ms | < 600 ms | < 1.5 s | < 1.5 s | — | — |
```

#### Edit J7 — `generator/design.md`

```text
Six of them are offered again since improve-generating-v5, with the targets in *italics* above.
```

```text
Nine of them are offered again, with the targets in *italics* above: six since improve-generating-v5 and three since classic9-normal-hit-rate (diagonalX `easy`, jigsaw9 `expert`, wordoku `normal`).
```

#### Edit J8 — `generator/design.md`

```text
The six cells added by improve-generating-v5 have no GP measurement; their targets come from the rule above.
```

```text
The six cells added by improve-generating-v5 and the three added by classic9-normal-hit-rate have no GP measurement; their targets come from the rule above.
```

#### Edit J9 — `generator/design.md`

```text
the performance table (85 positive targets for the 85 offered cells, 62 unchanged, 17 recalibrated by MS18d and 6 added by improve-generating-v5, each checked against the old table and explicit lists of the 17 and the 6 written out in the test, never read from the table under test; 33 removed, 17 never offered;
```

```text
the performance table (88 positive targets for the 88 offered cells, 62 unchanged, 17 recalibrated by MS18d, 6 added by improve-generating-v5 and 3 added by classic9-normal-hit-rate, each checked against the old table and explicit lists of the 17, the 6 and the 3 written out in the test, never read from the table under test; 30 removed, 17 never offered;
```

#### Edit J10 — `generator/design.md`

```text
**Seven contrasts remain** (retained base ms, before the factor → §9.1 GP target ms), offered levels only: **manual suite, p95 (CV6):** `jigsaw.test.js` Hell 2 5,000 → 10,000;
```

```text
**Ten contrasts remain** (retained base ms, before the factor → §9.1 GP target ms), offered levels only: **manual suite, p95 (CV6):** `jigsaw.test.js` Hell 2 5,000 → 10,000, and three since classic9-normal-hit-rate (T06) publishes their levels: `jigsaw.test.js` Expert 900 → 10,000, `wordoku.test.js` Normal 250 → 2,921 and `extra-regions.test.js` Easy 200 → 2,185 (its one table for both boards; Diagonal X only, Hyper does not offer Easy);
```

#### Edit K1 — `DEVELOPERGUIDE.md`

```text
Nightmare 3,000 → 10,000. Seven retained base values (ms, before the factor) still differ from the §9.1 target of an
offered level: Jigsaw 9 Hell 2 5,000 → 10,000 (manual CV6); `difficulty.test.js` classic9 medians (not a p95) Easy
```

```text
Nightmare 3,000 → 10,000. Ten retained base values (ms, before the factor) still differ from the §9.1 target of an
offered level: Jigsaw 9 Hell 2 5,000 → 10,000 and, since classic9-normal-hit-rate publishes their levels, Jigsaw 9
Expert 900 → 10,000, Wordoku Normal 250 → 2,921 and Diagonal X Easy 200 → 2,185 (`extra-regions`, one table for both
boards; Hyper does not offer Easy) (manual CV6); `difficulty.test.js` classic9 medians (not a p95) Easy
```

#### Edit K2 — `DEVELOPERGUIDE.md`

```text
  Samurai hell 2, Sohei nightmare) take their targets from the rule of `generator/design.md` §9.1 and have no GP
  measurement.
```

```text
  Samurai hell 2, Sohei nightmare) take their targets from the rule of `generator/design.md` §9.1 and have no GP
  measurement. The same holds for the three cells that classic9-normal-hit-rate offers (Diagonal X easy, Jigsaw
  expert, Wordoku normal).
```

#### Edit L1 — `DEVELOPERGUIDE.vn.md`

```text
10.000. Còn bảy giá trị gốc giữ lại (ms, trước khi nhân hệ số) khác mục tiêu §9.1 của một mức được cung cấp: Jigsaw 9
Hell 2 5.000 → 10.000 (CV6 thủ công); trung vị (không phải p95) classic9 của `difficulty.test.js` Easy 150 → 2.342,
```

```text
10.000. Còn mười giá trị gốc giữ lại (ms, trước khi nhân hệ số) khác mục tiêu §9.1 của một mức được cung cấp: Jigsaw 9
Hell 2 5.000 → 10.000 và, từ khi classic9-normal-hit-rate cung cấp các mức đó, Jigsaw 9 Expert 900 → 10.000, Wordoku
Normal 250 → 2.921 và Diagonal X Easy 200 → 2.185 (`extra-regions`, một bảng chung cho hai bàn; Hyper không có mức
Easy) (CV6 thủ công); trung vị (không phải p95) classic9 của `difficulty.test.js` Easy 150 → 2.342,
```

#### Edit L2 — `DEVELOPERGUIDE.vn.md`

```text
  mộng) lấy mục tiêu theo quy tắc của `generator/design.md` §9.1 và chưa có số đo GP.
```

```text
  mộng) lấy mục tiêu theo quy tắc của `generator/design.md` §9.1 và chưa có số đo GP. Ba ô mà
  classic9-normal-hit-rate cung cấp (Đường chéo (X) dễ, Ghép hình chuyên gia, Chữ (Wordoku) trung bình) cũng vậy.
```

#### Edit M1 — `USERGUIDE.md`

```text
| `diagonalX` | Diagonal Sudoku (X) | 9 | 81 | veryEasy, normal–hard, master–nightmare, hell2 |
```

```text
| `diagonalX` | Diagonal Sudoku (X) | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

#### Edit M2 — `USERGUIDE.md`

```text
| `jigsaw9` | Jigsaw Sudoku | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

```text
| `jigsaw9` | Jigsaw Sudoku | 9 | 81 | veryEasy–nightmare, hell2 |
```

#### Edit M3 — `USERGUIDE.md`

```text
| `wordoku` | Wordoku | 9 | 81 | veryEasy–easy, hard–nightmare |
```

```text
| `wordoku` | Wordoku | 9 | 81 | veryEasy–nightmare |
```

#### Edit M4 — `USERGUIDE.md`

```text
only the levels in the table above, 85 of the 135 combinations of
```

```text
only the levels in the table above, 88 of the 135 combinations of
```

#### Edit M5 — `USERGUIDE.md`

```text
- **The hardest levels are the slowest**: of the 85 offered levels, 49 have a 95th percentile under one second.
  The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.5 s),
  Samurai hell 2 (22.0 s), Monster 16×16 hell 2 (21.6 s) and nightmare (16.5 s), Sohei hell 2 (15.1 s), Butterfly
  nightmare (11.5 s) and hell 2 (11.0 s), then Mega 12×12 hell 2, Flower hell 2 and Greater-Than hell 2 (8.1 to
  8.7 s). Single requests took up to 36.5 s (Sohei nightmare); the page stops a generation after 120 seconds (see
  **Time limit** above). These times come from the latest qualification, and qualification.md lists all of them.
  No host-load screen was recorded for this qualification; these are not strict-quiet timing evidence or
  guarantees for another run or device.
```

```text
- **The hardest levels are the slowest**: of the 88 offered levels, 52 have a 95th percentile under one second.
  The slowest are the hell levels and nightmare of the large boards: Sohei nightmare (95th percentile 29.3 s),
  Samurai hell 2 (22.1 s), Monster 16×16 hell 2 (21.2 s) and nightmare (16.7 s), Sohei hell 2 (15.3 s), Butterfly
  nightmare (11.5 s) and hell 2 (11.0 s), then Flower hell 2, Jigsaw expert, Mega 12×12 hell 2 and Greater-Than
  hell 2 (8.3 to 9.4 s). Single requests took up to 36.6 s (Sohei nightmare); the page stops a generation after
  120 seconds (see **Time limit** above). These times come from the latest qualification, and qualification.md
  lists all of them. No host-load screen was recorded for this qualification; these are not strict-quiet timing
  evidence or guarantees for another run or device.
```

#### Edit N1 — `USERGUIDE.vn.md`

```text
| `diagonalX` | Sudoku Đường chéo (X) | 9 | 81 | veryEasy, normal–hard, master–nightmare, hell2 |
```

```text
| `diagonalX` | Sudoku Đường chéo (X) | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

#### Edit N2 — `USERGUIDE.vn.md`

```text
| `jigsaw9` | Sudoku Ghép hình | 9 | 81 | veryEasy–hard, master–nightmare, hell2 |
```

```text
| `jigsaw9` | Sudoku Ghép hình | 9 | 81 | veryEasy–nightmare, hell2 |
```

#### Edit N3 — `USERGUIDE.vn.md`

```text
| `wordoku` | Sudoku Chữ (Wordoku) | 9 | 81 | veryEasy–easy, hard–nightmare |
```

```text
| `wordoku` | Sudoku Chữ (Wordoku) | 9 | 81 | veryEasy–nightmare |
```

#### Edit N4 — `USERGUIDE.vn.md`

```text
chỉ có các mức trong bảng trên, 85 trong 135 tổ hợp biến thể và mức.
```

```text
chỉ có các mức trong bảng trên, 88 trong 135 tổ hợp biến thể và mức.
```

#### Edit N5 — `USERGUIDE.vn.md`

```text
- **Các mức khó nhất chậm nhất**: trong 85 mức được cung cấp, 49 mức có phân vị 95 dưới một giây. Chậm nhất là các
  mức địa ngục và ác mộng của bàn cờ lớn: Sohei ác mộng (phân vị 95 là 29,5 giây), Samurai địa ngục 2 (22,0 giây),
  Quái vật 16×16 địa ngục 2 (21,6 giây) và ác mộng (16,5 giây), Sohei địa ngục 2 (15,1 giây), Cánh bướm ác mộng
  (11,5 giây) và địa ngục 2 (11,0 giây), rồi Khổng lồ 12×12 địa ngục 2, Bông hoa địa ngục 2 và So sánh địa ngục 2
  (8,1 đến 8,7 giây). Có yêu cầu đơn lẻ mất đến 36,5 giây (Sohei ác mộng); trang dừng một lần tạo đề sau 120 giây
  (xem **Giới hạn thời gian** ở trên). Các thời gian này lấy từ lần kiểm định gần nhất, và qualification.md liệt kê
  đủ. Lần kiểm định này không ghi lại số đo tải nền của máy; đây không phải bằng chứng về thời gian trên máy hoàn
  toàn yên tĩnh hay bảo đảm cho lần chạy hoặc thiết bị khác.
```

```text
- **Các mức khó nhất chậm nhất**: trong 88 mức được cung cấp, 52 mức có phân vị 95 dưới một giây. Chậm nhất là các
  mức địa ngục và ác mộng của bàn cờ lớn: Sohei ác mộng (phân vị 95 là 29,3 giây), Samurai địa ngục 2 (22,1 giây),
  Quái vật 16×16 địa ngục 2 (21,2 giây) và ác mộng (16,7 giây), Sohei địa ngục 2 (15,3 giây), Cánh bướm ác mộng
  (11,5 giây) và địa ngục 2 (11,0 giây), rồi Bông hoa địa ngục 2, Ghép hình chuyên gia, Khổng lồ 12×12 địa ngục 2 và
  So sánh địa ngục 2 (8,3 đến 9,4 giây). Có yêu cầu đơn lẻ mất đến 36,6 giây (Sohei ác mộng); trang dừng một lần tạo
  đề sau 120 giây (xem **Giới hạn thời gian** ở trên). Các thời gian này lấy từ lần kiểm định gần nhất, và
  qualification.md liệt kê đủ. Lần kiểm định này không ghi lại số đo tải nền của máy; đây không phải bằng chứng về
  thời gian trên máy hoàn toàn yên tĩnh hay bảo đảm cho lần chạy hoặc thiết bị khác.
```
