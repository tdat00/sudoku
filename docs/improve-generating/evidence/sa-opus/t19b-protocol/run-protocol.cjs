// SA-Opus scratch check (T19b ruling, 2026-11-28): runs the worker suite's protocol case with the assertion of
// T19b step 6 (the js block of the task) in place of the old line `:2664`, on the current working tree (the
// developer's uncommitted T19b code). In memory only: the runner is compiled from its own text with one more
// suite folder; the patched suite copy is deleted on exit.
// Run from Q:\git\sudoku\generator: node ../docs/improve-generating/evidence/sa-opus/t19b-protocol/run-protocol.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const NAME = 'worker-t19b';
const copy = path.join(__dirname, NAME + '.test.js');
const OLD = "      expect(types.slice(0, -1).every(function (t) { return t === 'events'; })).toBe(true);";
const suite = fs.readFileSync(path.join(REPO, 'generator', 'tests', 'suites', 'worker.test.js'), 'utf8');
const task = fs.readFileSync(path.join(REPO, 'tasks', 'improve-generating-v5', 'T19b-checkpoints-worker-client.md'),
  'utf8');
const m = /```js\r?\n([\s\S]*?)\r?\n {3}```/.exec(task);
if (!m) throw new Error('no js block in T19b');
const block = m[1].split(/\r?\n/).map((l) => l.replace(/^ {3}/, ''));
const lines = suite.split(/\r?\n/);
const at = lines.indexOf(OLD);
if (at !== 2663 || lines.indexOf(OLD, at + 1) !== -1) throw new Error('the old line is not line 2664 alone: ' + at);
fs.writeFileSync(copy, lines.slice(0, at).concat(block, lines.slice(at + 1)).join('\n'));
console.log('replaced line ' + (at + 1) + ' by ' + block.length + ' lines; longest ' +
  Math.max.apply(null, block.map((l) => l.length)) + ' characters');
process.on('exit', () => { fs.rmSync(copy, { force: true }); });
const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const rel = path.relative(path.join(REPO, 'generator'), __dirname).split(path.sep).join('/');
const before = "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites'];";
let src = fs.readFileSync(runnerPath, 'utf8');
if (src.indexOf(before) === -1) throw new Error('runner text changed');
// the copy repeats every suite name of worker.test.js under another file name; only the protocol case runs
src = src.replace(before, "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites', '" + rel + "'];");
process.argv.push('--suite=' + NAME, '--filter=speaks the protocol', '--verbose');
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(src, runnerPath);
