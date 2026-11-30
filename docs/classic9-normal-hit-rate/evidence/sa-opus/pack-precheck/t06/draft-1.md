# T06 pre-check, draft 1: the support lists and the targets only (discovery of the quick assertions)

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
