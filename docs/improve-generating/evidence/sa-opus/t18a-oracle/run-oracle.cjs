// SA-Opus scratch check (T18a ruling, 2026-11-28): runs the Generator's digger-target suite with the reference
// oracle `boundedOf` (lines 30-44) replaced by the js block of T18a step 5, on the current working tree, and
// counts the B1 stops that the block solves again without the hooks. In memory only: the runner is compiled
// from its own text with one more suite folder; the patched suite copy is deleted on exit.
// Run from Q:\git\sudoku\generator: node ../docs/improve-generating/evidence/sa-opus/t18a-oracle/run-oracle.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const NAME = 'digger-target-b1';
const copy = path.join(__dirname, NAME + '.test.js');
const test = fs.readFileSync(path.join(REPO, 'generator', 'tests', 'suites', 'digger-target.test.js'), 'utf8');
const task = fs.readFileSync(path.join(REPO, 'tasks', 'improve-generating-v5', 'T18a-version2-activation.md'),
  'utf8');
const m = /```js\r?\n([\s\S]*?)\r?\n {5}```/.exec(task);
if (!m) throw new Error('no js block in T18a');
const block = m[1].split(/\r?\n/).map((l) => l.replace(/^ {5}/, ''));
const lines = test.split(/\r?\n/);
if (!/^  \/\*\*$/.test(lines[29]) || !/function boundedOf/.test(lines[34]) || !/^  }$/.test(lines[43])) {
  throw new Error('lines 30-44 are not the oracle');
}
const counted = block.map((l) => l.replace('var plain = solve(false);',
  'var plain = solve(false); root.__b1Stops = (root.__b1Stops || 0) + 1;'));
fs.writeFileSync(copy, lines.slice(0, 29).concat(counted, lines.slice(44)).join('\n'));
console.log('block lines ' + block.length + ', over 110 characters: ' + block.filter((l) => l.length > 110).length);
process.on('exit', () => {
  fs.rmSync(copy, { force: true });
  console.log('B1 stops solved again without the hooks: ' + globalThis.__b1Stops);
});
const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const rel = path.relative(path.join(REPO, 'generator'), __dirname).split(path.sep).join('/');
const before = "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites'];";
let src = fs.readFileSync(runnerPath, 'utf8');
if (src.indexOf(before) === -1) throw new Error('runner text changed');
src = src.replace(before, "const SUITES_DIRS = ['../core/tests/suites', 'tests/suites', '" + rel + "'];");
process.argv.push('--suite=' + NAME);
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(src, runnerPath);
