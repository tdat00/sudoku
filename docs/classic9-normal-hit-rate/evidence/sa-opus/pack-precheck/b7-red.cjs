'use strict';

// SA-Opus pack pre-check, review 1 second pass (finding B7): the new self-test cases against the checkers as they
// were before the correction (red), file-only. It rebuilds the earlier checkers from the current ones by reversing
// the corrections (each replacement must match exactly once), runs them on the case files that the pass-2 self-tests
// wrote (heavy-selftest-pass2/, qual-selftest-pass2/), prints each exit and status line, then deletes the rebuilt
// copies and their outputs. It generates, rates and times nothing. From Q:\git\sudoku:
//
//   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/b7-red.cjs
//     > docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/b7-red.txt
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const PC = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck';
const TOOLS = 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools';

function reverse(source, pairs) {
  return pairs.reduce((text, [now, before]) => {
    const n = text.split(now).length - 1;
    if (n !== 1) throw new Error('expected one match, found ' + n + ': ' + now.slice(0, 60));
    return text.replace(now, before);
  }, source);
}

const heavyNow = fs.readFileSync(TOOLS + '/check-heavy-result.cjs', 'utf8');
const heavyBefore = reverse(heavyNow, [
  ["  else list = readObject(listPath, 'the inventory', integrity);\r\n",
    "  else {\r\n    try { list = readJson(listPath); } catch (err) { integrity.push('the inventory does not parse: ' +" +
    " err.message); }\r\n  }\r\n"],
  ["  else record = readObject(resultsPath, 'the results record', integrity);\r\n",
    "  else {\r\n    try { record = readJson(resultsPath); } catch (err) { integrity.push('the results record does not" +
    " parse: ' + err.message); }\r\n  }\r\n"],
  ["    if (!Array.isArray(list.tests) || list.tests.length === 0) integrity.push('the inventory lists no tests');\r\n",
    ''],
  ['(Array.isArray(list.tests) ? list.tests : []).forEach', '(list.tests || []).forEach']
]);
const qualNow = fs.readFileSync(TOOLS + '/check-qualification-cell.cjs', 'utf8');
const qualBefore = reverse(qualNow, [
  ["  else shard = readObject(shardPath, 'the shard', integrity);\r\n",
    "  else {\r\n    try { shard = readJson(shardPath); } catch (err) { integrity.push('the shard does not parse: ' +" +
    " err.message); }\r\n  }\r\n"]
]);
const heavyFile = PC + '/b7-red-heavy.cjs';
const qualFile = PC + '/b7-red-qual.cjs';
const outDir = PC + '/b7-red-out';
if (fs.existsSync(heavyFile) || fs.existsSync(qualFile) || fs.existsSync(outDir)) throw new Error('scratch exists');
fs.writeFileSync(heavyFile, heavyBefore);
fs.writeFileSync(qualFile, qualBefore);
fs.mkdirSync(outDir);

function run(tool, args) {
  const r = cp.spawnSync(process.execPath, [tool].concat(args), { encoding: 'utf8' });
  return { status: r.status, out: ((r.stdout || '') + (r.stderr || '')).trim() };
}

try {
  const hm = JSON.parse(fs.readFileSync(PC + '/heavy-selftest-pass2/manifest.json', 'utf8'));
  hm.families[0].invocations.forEach((inv, i) => {
    if (!/^(ROOT-|EMPTY-)/.test(inv.label)) return;
    const args = ['--manifest=' + PC + '/heavy-selftest-pass2/manifest.json', '--family=SELF', '--index=' + (i + 1),
      '--out=' + outDir + '/heavy-' + (i + 1) + '.json', '--lists=' + PC + '/heavy-selftest-pass2/lists'];
    const before = run(heavyFile, args);
    const now = run(TOOLS + '/check-heavy-result.cjs', args.map((a) => a.replace('/heavy-' + (i + 1) + '.json',
      '/heavy-now-' + (i + 1) + '.json')));
    console.log('heavy case ' + (i + 1) + ' ' + inv.label + ': before exit ' + before.status + ' | ' + before.out);
    console.log('heavy case ' + (i + 1) + ' ' + inv.label + ': now    exit ' + now.status + ' | ' + now.out);
  });
  const qm = JSON.parse(fs.readFileSync(PC + '/qual-selftest-pass2/manifest.json', 'utf8'));
  qm.families[0].invocations.forEach((inv, i) => {
    const file = inv.argv.filter((a) => a.indexOf('--json=') === 0)[0].slice('--json='.length);
    const shard = path.resolve('generator', file);
    if (!fs.existsSync(shard)) return;
    const text = fs.readFileSync(shard, 'utf8').trim();
    if (['null', 'false', '0', '""'].indexOf(text) === -1) return;
    const args = ['--manifest=' + PC + '/qual-selftest-pass2/manifest.json', '--index=' + (i + 1)];
    const before = run(qualFile, args.concat('--out=' + outDir + '/qual-' + (i + 1) + '.json'));
    const now = run(TOOLS + '/check-qualification-cell.cjs', args.concat('--out=' + outDir + '/qual-now-' + (i + 1) +
      '.json'));
    console.log('qual case ' + (i + 1) + ' shard ' + text + ': before exit ' + before.status + ' | ' + before.out);
    console.log('qual case ' + (i + 1) + ' shard ' + text + ': now    exit ' + now.status + ' | ' + now.out);
  });
} finally {
  fs.unlinkSync(heavyFile);
  fs.unlinkSync(qualFile);
  fs.rmSync(outDir, { recursive: true, force: true });
}
