// SA-Opus scratch check (T23 publication table, 2026-11-28): runs Generator quick suites with every edit of
// tasks/improve-generating-v5/T23-publication-table.md applied in memory (support lists, PERF_TARGETS rows, the
// population assertions of the quick suites, the published lists of two manual suites and the level table of both
// user guides), through a hook on fs.readFileSync, so the suites that read files from disk see them too. Nothing on
// disk changes. Run from Q:\git\sudoku\generator:
//   node ../docs/improve-generating/evidence/sa-opus/t23-table/sim-table.cjs [--suite=<names>]
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const G = (rel) => path.join(REPO, 'generator', ...rel.split('/'));
const R = (rel) => path.join(REPO, ...rel.split('/'));
const P = {};
function add(file, pairs) { P[path.resolve(file).toLowerCase()] = { file, pairs, used: 0 }; }
add(G('js/variants/greater-than.js'), [["difficultySupport: ['veryEasy', 'easy', 'hard', 'master', 'hell2'],",
  "difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],"]]);
add(G('js/variants/jigsaw.js'), [["difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],",
  "difficultySupport: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],"]]);
add(G('js/variants/mega.js'), [["difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2']),",
  "difficultySupport: Object.freeze(['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2']),"]]);
add(G('js/variants/multigrid.js'), [
  ["definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master']),",
    "definition('samurai', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),"],
  ["definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']),",
    "definition('sohei', ['veryEasy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2']),"]]);
add(G('tests/fixtures/perf-helper.js'), [
  ['greaterThan: row(300, 700, null, 6000, null, 10000, null, null, 10000),',
    'greaterThan: row(300, 700, 10000, 6000, 10000, 10000, null, null, 10000),'],
  ['jigsaw9: row(150, 1905, 350, 900, null, 2000, null, null, 10000),',
    'jigsaw9: row(150, 1905, 350, 900, null, 2000, 10000, null, 10000),'],
  ['mega16: row(1500, 4000, 4000, 10000, null, 10000, null, null, 30000),',
    'mega16: row(1500, 4000, 4000, 10000, null, 10000, 30000, null, 30000),'],
  ['samurai: row(3000, null, 8000, 20000, 20000, 20000, null, null, null),',
    'samurai: row(3000, null, 8000, 20000, 20000, 20000, null, null, 30000),'],
  ['sohei: row(3000, null, 8000, 20000, 20000, 20000, null, null, 30000)',
    'sohei: row(3000, null, 8000, 20000, 20000, 20000, 30000, null, 30000)']]);
add(G('tests/manual/greater-than.test.js'), [["  var PUBLISHED = ['veryEasy', 'easy', 'hard', 'master', 'hell2'];",
  "  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'];"]]);
add(G('tests/manual/jigsaw.test.js'), [["  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'];",
  "  var PUBLISHED = ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'];"]]);
add(G('tests/suites/mega.test.js'), [["    mega16: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2']",
  "    mega16: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2']"]]);
add(G('tests/suites/multigrid.test.js'), [
  ["    samurai: ['veryEasy', 'normal', 'hard', 'expert', 'master'],",
    "    samurai: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2'],"],
  ["    sohei: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2'],",
    "    sohei: ['veryEasy', 'normal', 'hard', 'expert', 'master', 'nightmare', 'hell2'],"]]);
add(G('tests/suites/controls.test.js'), [["        .toEqual(['veryEasy', 'normal', 'hard', 'expert', 'master']);",
  "        .toEqual(['veryEasy', 'normal', 'hard', 'expert', 'master', 'hell2']);"]]);
add(G('tests/suites/store.test.js'), [
  ["      // Greater-Than no longer offers Normal (MS18c): its corrected default is Easy, which the URL then names\n" +
    "      expect(S.toSearchString(gt)).toBe('?v=greaterThan&d=easy&o.futoshiki=1');",
  "      // Greater-Than offers Normal again (improve-generating-v5): the default level, which the URL does not name\n" +
    "      expect(S.toSearchString(gt)).toBe('?v=greaterThan&o.futoshiki=1');"]]);
add(G('tests/suites/manual-corpus.test.js'), [
  ["      // in order (null: never offered). Of the offered cells 62 keep these numbers; the 39 hidden ones lose theirs\n" +
    "      // (MS18c) and the 17 listed in RECALIBRATED below take a new one (MS18d).",
  "      // in order (null: never offered). Of the offered cells 62 keep these numbers; the 39 hidden ones lose theirs\n" +
    "      // (MS18c), the 17 listed in RECALIBRATED below take a new one (MS18d), and the 6 of those 39 listed in ADDED\n" +
    "      // are offered again with a new one (improve-generating-v5)."],
  ["        'wordoku/easy': 2921\n      };",
  "        'wordoku/easy': 2921\n      };\n" +
    "      // The 6 targets of the cells that improve-generating-v5 offers again (T23: the rule of design.md 9.1 applied\n" +
    "      // to the raw p95 of generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json; the\n" +
    "      // table is tasks/improve-generating-v5/T23-publication-table.md), written out here and never read from the\n" +
    "      // table under test: key -> p95 target in ms. Each key is a cell that MS18c hid and that had a target in OLD.\n" +
    "      var ADDED = {\n" +
    "        'greaterThan/normal': 10000, 'greaterThan/expert': 10000, 'jigsaw9/nightmare': 10000,\n" +
    "        'mega16/nightmare': 30000, 'sohei/nightmare': 30000, 'samurai/hell2': 30000\n" +
    "      };"],
  ["      it('has one positive target for each of the 79 offered cells of the registry, 62 unchanged and 17 ' +\n" +
    "        'recalibrated (MS18d), and none for the 56 others (39 removed, 17 never offered)', function () {",
  "      it('has one positive target for each of the 85 offered cells of the registry, 62 unchanged, 17 ' +\n" +
    "        'recalibrated (MS18d) and 6 added (improve-generating-v5), and none for the 50 others (33 removed, 17 ' +\n" +
    "        'never offered)', function () {"],
  ["        var updated = [];\n        var removed = 0;",
  "        var updated = [];\n        var added = [];\n        var removed = 0;"],
  ["              if (recalibrated) updated.push(key);\n" +
    "              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : OLD[def.id][i]]);",
  "              var again = Object.prototype.hasOwnProperty.call(ADDED, key);\n" +
    "              if (recalibrated) updated.push(key);\n" +
    "              if (again) added.push(key);\n" +
    "              expect([key, target]).toEqual([key, recalibrated ? RECALIBRATED[key] : again ? ADDED[key] :\n" +
    "                OLD[def.id][i]]);"],
  ["        expect(offered).toHaveLength(79);\n" +
    "        expect([removed, never]).toEqual([39, 17]);\n" +
    "        // The 17 updates are all used on offered cells, positive whole numbers and real changes; 62 are kept.\n" +
    "        expect(Object.keys(RECALIBRATED)).toHaveLength(17);\n" +
    "        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());\n" +
    "        expect(offered.length - updated.length).toBe(62);",
  "        expect(offered).toHaveLength(85);\n" +
    "        expect([removed, never]).toEqual([33, 17]);\n" +
    "        // The 17 updates are all used on offered cells, positive whole numbers and real changes; the 6 additions\n" +
    "        // are used on offered cells and positive whole numbers; 62 are kept.\n" +
    "        expect(Object.keys(RECALIBRATED)).toHaveLength(17);\n" +
    "        expect(updated.slice().sort()).toEqual(Object.keys(RECALIBRATED).sort());\n" +
    "        expect(Object.keys(ADDED)).toHaveLength(6);\n" +
    "        expect(added.slice().sort()).toEqual(Object.keys(ADDED).sort());\n" +
    "        expect(offered.length - updated.length - added.length).toBe(62);\n" +
    "        Object.keys(ADDED).forEach(function (key) {\n" +
    "          var value = ADDED[key];\n" +
    "          expect([key, value > 0 && Math.floor(value) === value]).toEqual([key, true]);\n" +
    "        });"],
  ["        expect(cells).toHaveLength(79);", "        expect(cells).toHaveLength(85);"],
  ["        { suite: 'jigsaw', id: 'jigsaw9', published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],\n",
  "        { suite: 'jigsaw', id: 'jigsaw9',\n" +
    "          published: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],\n"],
  ["        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'hell2'],\n" +
    "        'greater-than': ['veryEasy', 'easy', 'hard', 'master', 'hell2'],",
  "        jigsaw: ['veryEasy', 'easy', 'normal', 'hard', 'master', 'nightmare', 'hell2'],\n" +
    "        'greater-than': ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],"],
  ["          recorded(function () { return a.read(p, g, 'normal'); }, 'checked');",
  "          recorded(function () { return a.read(p, g, 'nightmare'); }, 'checked');"],
  ["        { suite: 'greater-than', id: 'greaterThan', published: ['veryEasy', 'easy', 'hard', 'master', 'hell2'],\n",
  "        { suite: 'greater-than', id: 'greaterThan',\n" +
    "          published: ['veryEasy', 'easy', 'normal', 'hard', 'expert', 'master', 'hell2'],\n"]]);
const guideRows = [
  ['| 256 | veryEasy–hard, master, hell2 |', '| 256 | veryEasy–hard, master–nightmare, hell2 |'],
  ['| 81 | veryEasy–hard, master, hell2 |', '| 81 | veryEasy–hard, master–nightmare, hell2 |'],
  ['| 81 | veryEasy–easy, hard, master, hell2 |', '| 81 | veryEasy–master, hell2 |'],
  ['| 369 | veryEasy, normal–master |', '| 369 | veryEasy, normal–master, hell2 |'],
  ['| 288 | veryEasy, normal–master, hell2 |', '| 288 | veryEasy, normal–nightmare, hell2 |']];
add(R('USERGUIDE.md'), guideRows);
add(R('USERGUIDE.vn.md'), guideRows);
const realRead = fs.readFileSync;
fs.readFileSync = function (file, options) {
  const out = realRead.apply(fs, arguments);
  if (typeof file !== 'string') return out;
  const entry = P[path.resolve(file).toLowerCase()];
  if (!entry) return out;
  const asText = typeof out === 'string' ? out : out.toString('utf8');
  const crlf = asText.indexOf('\r\n') !== -1;
  let text = crlf ? asText.replace(/\r\n/g, '\n') : asText;
  for (const [a, b] of entry.pairs) {
    const at = text.indexOf(a);
    if (at === -1 || text.indexOf(a, at + 1) !== -1) throw new Error('patch does not match once: ' + entry.file + ': ' + a.slice(0, 60));
    text = text.slice(0, at) + b + text.slice(at + a.length);
  }
  entry.used++;
  if (crlf) text = text.replace(/\n/g, '\r\n');
  return typeof out === 'string' ? text : Buffer.from(text, 'utf8');
};
process.on('exit', () => {
  console.log('[sim] files patched (reads): ' + Object.values(P).map((e) => path.relative(REPO, e.file) + ' ' + e.used).join(', '));
});
const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(realRead(runnerPath, 'utf8'), runnerPath);
