// SA-Opus scratch check (T20a ruling, 2026-11-28): runs the three cases of T20b step 5, taken verbatim from the js
// blocks of tasks/improve-generating-v5/T20b-timed-results-storage.md, on the current working tree (T19b
// committed plus the uncommitted T20a code of agent 361019fa). In memory only: patched copies of the three suites
// are written next to this file under other names, run through the runner compiled from its own text with this
// folder added, and deleted on exit. Run from Q:\git\sudoku\generator:
//   node ../docs/improve-generating/evidence/sa-opus/t20-timed/run-t20b-cases.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const SUITES = path.join(REPO, 'generator', 'tests', 'suites');
const task = fs.readFileSync(path.join(REPO, 'tasks', 'improve-generating-v5', 'T20b-timed-results-storage.md'),
  'utf8');
const blocks = [];
const re = /```js\r?\n([\s\S]*?)\r?\n {3}```/g;
let m;
while ((m = re.exec(task)) !== null) blocks.push(m[1].split(/\r?\n/).map((l) => l.replace(/^ {3}/, '')));
if (blocks.length !== 3) throw new Error('expected 3 js blocks in T20b, found ' + blocks.length);
const made = [];

function copyWith(name, anchor, insert) {
  const lines = fs.readFileSync(path.join(SUITES, name + '.test.js'), 'utf8').split(/\r?\n/);
  const at = anchor === null ? lines.lastIndexOf('})();') : lines.findIndex((l) => l.indexOf(anchor) !== -1);
  if (at < 0) throw new Error(name + ': insertion point not found');
  const out = path.join(__dirname, name + '-sa.test.js');
  fs.writeFileSync(out, lines.slice(0, at).concat(insert, lines.slice(at)).join('\n'));
  made.push(out);
  console.log(name + ': ' + insert.length + ' lines inserted before line ' + (at + 1) + '; longest ' +
    Math.max.apply(null, insert.map((l) => l.length)) + ' characters');
}

copyWith('worker', "it('cancel through the client in worker mode", blocks[0]);
copyWith('result-view', null, blocks[1]);
copyWith('export', null, blocks[2]);
process.on('exit', () => { made.forEach((f) => fs.rmSync(f, { force: true })); });
const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const rel = path.relative(path.join(REPO, 'generator'), __dirname).split(path.sep).join('/');
const anchorDirs = "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites'];";
let src = fs.readFileSync(runnerPath, 'utf8');
if (src.indexOf(anchorDirs) === -1) throw new Error('runner text changed');
src = src.replace(anchorDirs, "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites', '" + rel + "'];");
process.argv.push('--suite=worker-sa,result-view-sa,export-sa', '--filter=T20b', '--verbose');
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(src, runnerPath);
