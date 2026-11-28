// SA-Opus scratch check (T18 artifact list, 2026-11-28): runs the Generator quick suites that read the saved
// replay wires (replay, steps, player, replay-recorders) with SG.fixtures.replayWire changed in memory exactly as
// T18a's ARTIFACT-CHECK listed: G09-G13 in wire version 2 (`v` 2, `config.generatorVersion` 2,
// `generatorVersion` 2, `timed` false) and the five dig-log reasons of G09 (techniques to tooHard). That is the
// state T18b's refresh is expected to write. Nothing on disk changes; the runner is compiled in memory.
// Run from Q:\git\sudoku\generator: node ../docs/improve-generating/evidence/sa-opus/t18-artifacts/refresh-sim.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const REPO = 'Q:\\git\\sudoku';
const IDS = ['G09', 'G10', 'G11', 'G12', 'G13'];
const G09_REASONS = [93, 185, 201, 202, 203];

globalThis.__refreshSim = function refresh(SG) {
  const W = SG.fixtures.replayWire;
  IDS.forEach((id) => {
    const w = W[id];
    if (w.v !== 1 || 'generatorVersion' in w || 'timed' in w || 'generatorVersion' in w.config) {
      throw new Error(id + ' is not the saved version-1 wire');
    }
    w.v = 2;
    w.config.generatorVersion = 2;
    w.generatorVersion = 2;
    w.timed = false;
  });
  G09_REASONS.forEach((i) => {
    const e = W.G09.digLog[i];
    if (e.reason !== 'techniques') throw new Error('G09 digLog[' + i + '].reason is ' + e.reason);
    e.reason = 'tooHard';
  });
  console.log('replayWire changed in memory: ' + IDS.join(',') + ' to wire v2; G09 reasons at ' +
    G09_REASONS.join(','));
};

const runnerPath = path.join(REPO, 'generator', 'tests', 'node-runner.js');
const anchor = '  const quickList = listSuites(SUITES_DIRS);';
let src = fs.readFileSync(runnerPath, 'utf8');
if (src.indexOf(anchor) === -1) throw new Error('runner text changed');
src = src.replace(anchor, '  globalThis.__refreshSim(globalThis.SG);\n' + anchor);
process.argv.push('--suite=replay,steps,player,replay-recorders');
const mod = new Module(runnerPath, null);
mod.filename = runnerPath;
mod.paths = Module._nodeModulePaths(path.dirname(runnerPath));
mod._compile(src, runnerPath);
