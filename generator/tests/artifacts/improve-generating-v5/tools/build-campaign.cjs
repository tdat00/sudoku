'use strict';

// Writes manifests/campaign.json, the draft of the campaign manifest (T03b): every command that T04 to T23 run
// on the machine or as a file-only check, literally, invocation by invocation. The bounds are left null for the
// pack author's pricing, except those of the quick families. Also writes evidence/T03b/families.md (one row per
// family). Run from the repository root:
//   node generator/tests/artifacts/improve-generating-v5/tools/build-campaign.cjs [--force]
//   node generator/tests/artifacts/improve-generating-v5/tools/build-campaign.cjs --selftest
// An existing campaign.json that is priced or approved is never overwritten without --force.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const childProcess = require('child_process');
const derive = require('./derive-seeds.cjs');
const corpusTool = require('./build-corpus.cjs');

const ROOT = derive.ROOT;
const H = derive.H;
const P = 'generator/tests/artifacts/improve-generating-v5/';
const PG = 'tests/artifacts/improve-generating-v5/';
const CWD_ROOT = 'Q:\\git\\sudoku';
const CWD_GEN = 'Q:\\git\\sudoku\\generator';
const CWD_PLAYER = 'Q:\\git\\sudoku\\player';
const REFERENCE = '372112c8';
const CEILING = 540;
const SHARDS = 6;
const QUICK_FILE = '.github/scripts/generator-quick.json';
const BLOCK_SLOTS = 10;
const BLOCK_LIMIT_SECONDS = 450;
const PROFILE_BLOCK_MS = 150000;
const PROFILE_MAX_BLOCKS = 6;

const TASK_ORDER = ['T04', 'T05', 'T06', 'T07', 'T08', 'T09a', 'T09b', 'T10a', 'T10b', 'T10c', 'T11', 'T12', 'T13a',
  'T13b', 'T14a', 'T14b', 'T14c', 'T15', 'T16', 'T17a', 'T17b', 'T18a', 'T18b', 'T19a', 'T19b', 'T20a', 'T20b', 'T21',
  'T22a', 'T23'];
const E0_TASKS = ['T04', 'T05', 'T06', 'T07', 'T08', 'T09a', 'T09b', 'T10a', 'T10b', 'T10c', 'T11', 'T12', 'T13b',
  'T14a', 'T15'];
const H520_TASKS = E0_TASKS.concat(['T16', 'T17a', 'T17b', 'T18a', 'T19a', 'T19b']);
const QUICK_TASKS = ['T04', 'T05', 'T06', 'T07', 'T08', 'T09a', 'T09b', 'T10a', 'T10b', 'T10c', 'T11', 'T12', 'T13b',
  'T14a', 'T15', 'T16', 'T17a', 'T17b', 'T18a', 'T18b', 'T19a', 'T19b', 'T20a', 'T20b', 'T23'];
const WINDOW_TASKS = { e0: E0_TASKS.concat(['T19a', 'T19b']), e1: ['T16', 'T18a'] };
const KERNEL_TASK = { N1: 'T04', N2: 'T05', N6: 'T07', N3: 'T08', N4: 'T13b' };

// What each task runs, in the order of its gates (T03b step 2). A token with a colon carries its argument.
const TASK_SPEC = {
  T04: ['PIN', 'QUICK', 'E0', 'BND:fish', 'H520', 'KGATE:N1'],
  T05: ['QUICK', 'E0', 'BND:leftovers', 'H520', 'KGATE:N2'],
  T06: ['QUICK', 'E0', 'H520'],
  T07: ['QUICK', 'E0', 'H520', 'KGATE:N6'],
  T08: ['PIN', 'QUICK', 'E0', 'BND:als', 'H520', 'KGATE:N3'],
  T09a: ['QUICK', 'E0', 'H520'],
  T09b: ['QUICK', 'E0', 'H520'],
  T10a: ['QUICK', 'E0', 'H520'],
  T10b: ['BYTES', 'QUICK', 'E0', 'H520'],
  T10c: ['QUICK', 'E0', 'H520'],
  T11: ['QUICK', 'E0', 'H520'],
  T12: ['QUICK', 'E0', 'H520'],
  T13a: ['SELFTEST:e', 'ADMIT'],
  T13b: ['SELFTEST:f', 'ADOPTED', 'QUICK', 'E0', 'BND:chain', 'H520', 'KGATE:N4'],
  T14a: ['QUICK', 'E0', 'H520'],
  T14b: ['SELFTEST:g', 'PROFILE-LIST', 'PROFILE'],
  T14c: ['SELFTEST:h', 'REPORT'],
  T15: ['QUICK', 'E0', 'H520'],
  T16: ['SELFTEST:i', 'QUICK', 'E1', 'H520'],
  T17a: ['QUICK', 'CENSUS', 'H520'],
  T17b: ['QUICK', 'SAV11', 'H520'],
  T18a: ['QUICK', 'H520', 'E1', 'SAV11', 'REBASE', 'ARTIFACT-CHECK'],
  T18b: ['QUICK', 'REFRESH'],
  T19a: ['SELFTEST:j', 'QUICK', 'E0', 'H520'],
  T19b: ['QUICK', 'E0', 'H520'],
  T20a: ['QUICK'],
  T20b: ['QUICK'],
  T21: ['SELFTEST:k', 'DIAG'],
  T22a: ['SELFTEST:l', 'BUILD'],
  T23: ['QUICK', 'IDENTITY']
};

// Scripts that a task creates (repository paths), so that its family may name them before they exist.
const CREATED = {};
CREATED[P + 'evidence/T04/pin.cjs'] = 'T04';
CREATED[P + 'evidence/T08/pin.cjs'] = 'T08';
CREATED[P + 'evidence/T10b/bytes.cjs'] = 'T10b';
CREATED[P + 'tools/admission.cjs'] = 'T13a';
CREATED[P + 'evidence/T13b/adopted.cjs'] = 'T13b';
CREATED[P + 'tools/build-profile-list.cjs'] = 'T14b';
CREATED[P + 'profile.cjs'] = 'T14b';
CREATED[P + 'tools/admission-report.cjs'] = 'T14c';
CREATED[P + 'tools/soundness.cjs'] = 'T16';
CREATED[P + 'sav11.cjs'] = 'T17b';
CREATED[P + 'tools/rebaseline.cjs'] = 'T18a';
CREATED[P + 'hell1-diag.cjs'] = 'T21';
CREATED[P + 'tools/hell1-summary.cjs'] = 'T21';
CREATED[P + 'tools/build-qualification-manifest.cjs'] = 'T22a';
CREATED[P + 'tools/check-identity.cjs'] = 'T22b';

// The writer invocations that a verification family leaves out: the whole family, or the listed indexes.
const WRITERS = {
  'PROFILE-LIST-T14b': 'all',
  'REPORT-T14c': 'all',
  'DIAG-T21-summary': 'all',
  'REFRESH-T18b-merge': 'all',
  'REBASE-T18a': [0],
  'BUILD-T22a': [0]
};

const CENSUS_VARIANTS = ['mega12', 'mega16', 'classic9', 'diagonalX', 'hyper', 'jigsaw9', 'killer', 'greaterThan',
  'samurai', 'sohei', 'butterfly', 'flower', 'wordoku'];
const WIRE_IDS = ['G09', 'G10', 'G11', 'G12', 'G13'];
const GOLDEN_IDS = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G08', 'G09', 'G10', 'G11', 'G12', 'G13', 'G14'];
const PROFILE_CELLS = ['mega16/nightmare', 'sohei/nightmare', 'jigsaw9/nightmare', 'greaterThan/nightmare',
  'killer/hell2', 'samurai/hell2', 'greaterThan/normal', 'greaterThan/expert', 'diagonalX/expert', 'killer/master',
  'killer/nightmare', 'classic9/hell1'];

function sha256Lf(text) {
  return crypto.createHash('sha256').update(text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')).digest('hex');
}

function git(args) {
  return childProcess.execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

// The largest observed seconds of each kind of command in the runs.txt of T02b, T02c and T03a.
function readMeasured() {
  const kinds = {};
  const note = function (kind, seconds) {
    if (kind !== null && (kinds[kind] === undefined || seconds > kinds[kind])) kinds[kind] = seconds;
  };
  ['T02b', 'T02c', 'T03a'].forEach(function (task) {
    const text = fs.readFileSync(path.join(H, 'evidence', task, 'runs.txt'), 'utf8');
    text.split(/\r?\n/).forEach(function (line) {
      let m = /^(IG5-\S+) exit=\d+ seconds=([0-9.]+)/.exec(line);
      if (m !== null) {
        let kind = null;
        if (/-(e0|native)-\d+$/.test(m[1])) kind = 'record';
        else if (/-smoke$/.test(m[1])) kind = 'plain';
        else if (/-census-/.test(m[1])) kind = 'census';
        else if (/-bnd-(self|bad)$/.test(m[1])) kind = 'boundary';
        note(kind, Number(m[2]));
        return;
      }
      m = /\(not locked\): (.+?)\s+exit=\d+ seconds=([0-9.]+)/.exec(line);
      if (m !== null) {
        let kind = null;
        if (/selftest\.cjs/.test(m[1])) kind = 'selftest';
        else if (/compare\.cjs/.test(m[1])) kind = 'compare';
        else if (/stats\.cjs/.test(m[1])) kind = 'stats';
        note(kind, Number(m[2]));
      }
    });
  });
  return kinds;
}

function loadInput() {
  const quickText = git(['show', 'HEAD:' + QUICK_FILE]);
  return {
    qualification: derive.readQualification(),
    kernels: derive.readKernels(),
    quick: JSON.parse(quickText.replace(/^\uFEFF/, '')),
    quickSha: sha256Lf(quickText),
    measured: readMeasured()
  };
}

// The rank request time of a cell of the MS18c record, in ms (the rule of T01 step 3): fraction 0.5 is the p50,
// 0.95 the p95.
function rankRequests(qualification, key) {
  const cell = qualification.cells.find(function (c) { return c.variant + '/' + c.level === key; });
  if (cell === undefined) throw new Error('the MS18c record has no cell ' + key);
  return cell.requests.slice().sort(function (a, b) { return a.ms - b.ms || a.index - b.index; });
}

function rankMs(qualification, key, fraction) {
  const sorted = rankRequests(qualification, key);
  return sorted[Math.ceil(fraction * sorted.length) - 1].ms;
}

// Blocks of at most 10 slots of one cell whose projection (4 executions per slot at the p95 `ms`, plus 10 s per
// slot for its four process starts and the reference's load from git) is at most 450 s: [{ from, to, seconds }],
// greedy in slot order.
function slotBlocks(p95Ms, from, to) {
  const perSlot = 4 * (p95Ms / 1000) + 10;
  if (perSlot > BLOCK_LIMIT_SECONDS) throw new Error('one slot exceeds ' + BLOCK_LIMIT_SECONDS + ' s');
  const blocks = [];
  let start = from;
  while (start <= to) {
    let end = start;
    while (end < to && end - start + 1 < BLOCK_SLOTS && (end - start + 2) * perSlot <= BLOCK_LIMIT_SECONDS) end++;
    blocks.push({ from: start, to: end, seconds: Math.round((end - start + 1) * perSlot * 10) / 10 });
    start = end + 1;
  }
  return blocks;
}

// The 24 requests of the admission profile (T14b step 1) as [{ cell, rank, ms }] in the order of the task, and
// its blocks of consecutive requests whose summed ms is at most 150,000 (greedy, at most six).
function profileRequests(qualification) {
  const list = [];
  PROFILE_CELLS.forEach(function (key) {
    [['p50', 0.5], ['p95', 0.95]].forEach(function (rank) {
      list.push({ cell: key, rank: rank[0], ms: rankMs(qualification, key, rank[1]) });
    });
  });
  return list;
}

function profileBlocks(qualification) {
  const list = profileRequests(qualification);
  const blocks = [];
  let cur = null;
  list.forEach(function (r, i) {
    if (cur !== null && cur.ms + r.ms > PROFILE_BLOCK_MS) {
      blocks.push(cur);
      cur = null;
    }
    if (cur === null) cur = { from: i + 1, to: i + 1, ms: 0 };
    cur.to = i + 1;
    cur.ms += r.ms;
  });
  blocks.push(cur);
  if (blocks.length > PROFILE_MAX_BLOCKS) throw new Error('the profile needs more than six blocks');
  return blocks;
}

function lockedInv(label, argv, out, codes) {
  return { label: label, argv: argv, allowExit1: codes.indexOf(1) >= 0, out: out, exitCodes: codes };
}

function plainInv(argv, out, codes) {
  return { argv: argv, out: out, exitCodes: codes };
}

// Output patterns of a family with several invocations are joined by "; " in invocation order (N-1); one text
// when every invocation has the same.
function joinPatterns(list) {
  return list.every(function (p) { return p === list[0]; }) ? list[0] : list.join('; ');
}

function makeFamily(id, task, kind, what, cwd, conditional, invocations, patterns, measured) {
  return {
    id: id, task: task, what: what, locked: kind === 'L', cwd: cwd, conditional: conditional,
    invocations: invocations, outputPattern: typeof patterns === 'string' ? patterns : joinPatterns(patterns),
    measuredUnitSeconds: measured === undefined ? null : measured,
    boundSecondsPerInvocation: null, aggregateBoundSeconds: null, kind: kind
  };
}

function seq(n) {
  const out = [];
  for (let i = 1; i <= n; i++) out.push(i);
  return out;
}

function conditionOf(task, text) {
  if (task !== 'T13b') return text === undefined ? null : text;
  return 'only when the T13a ruling is admitted' + (text === undefined ? '' : ', and ' + text);
}

function slug(key) {
  return key.replace(/\//g, '-');
}

function e0Families(t, ctx) {
  const v2 = t === 'T19a' || t === 'T19b';
  const baseline = v2 ? 'baseline/e0-v2' : 'baseline/e0';
  const dir = P + 'evidence/' + t + '/';
  const records = seq(SHARDS).map(function (k) {
    const argv = [P + 'record.cjs', '--mode=e0', '--source=tree'];
    if (t === 'T19a') argv.push('--checkpoints');
    const out = dir + 'e0/e0-' + k + '.json';
    argv.push('--shard=' + k + '/' + SHARDS, '--out=' + out);
    return lockedInv('IG5-' + t + '-e0-' + k, argv, out, [0]);
  });
  const cmp = plainInv([P + 'compare.cjs', '--mode=e0', '--a=' + P + baseline, '--b=' + dir + 'e0',
    '--population=' + P + 'manifests/corpus.json', '--difference=' + dir + 'difference-e0.json'], dir + 'e0.txt',
  [0, 1]);
  const what = 'The E0 records of ' + t + ': the six shards of the corpus on the tree arm' +
    (t === 'T19a' ? ' with checkpoint listeners' : '') + ', one locked command each';
  const out = [
    makeFamily('E0-' + t, t, 'L', what, CWD_ROOT, conditionOf(t), records, 'exit=0', ctx.measured.record),
    makeFamily('E0-' + t + '-cmp', t, 'F', 'The E0 comparison of ' + t + ' against ' + baseline + ' (file-only; exit 1 ' +
      'is E0 DIFFER, a stop of the task) and its difference descriptor', CWD_ROOT, conditionOf(t), [cmp], 'E0 EQUAL',
    ctx.measured.compare)
  ];
  return out;
}

function e1Families(t, ctx) {
  const dir = P + 'evidence/' + t + '/';
  const records = seq(SHARDS).map(function (k) {
    const argv = [P + 'record.cjs', '--mode=e1', '--source=tree'];
    if (t === 'T16') argv.push('--generator-version=2', '--soundness');
    const out = dir + 'e1/e1-' + k + '.json';
    argv.push('--shard=' + k + '/' + SHARDS, '--out=' + out);
    return lockedInv('IG5-' + t + '-e1-' + k, argv, out, [0]);
  });
  const cmp = plainInv([P + 'compare.cjs', '--mode=e1', '--a=' + P + 'baseline/e0', '--b=' + dir + 'e1',
    '--population=' + P + 'manifests/corpus.json', '--version-a=1', '--version-b=2',
    '--difference=' + dir + 'difference-e1.json'], dir + 'e1.txt', [0, 1]);
  const out = [
    makeFamily('E1-' + t, t, 'L', 'The E1 records of ' + t + ': the six shards on the tree arm' + (t === 'T16' ?
      ' with --generator-version=2 and the soundness re-solves inside the runs' : ' (version 2 is the default)') +
      ', one locked command each', CWD_ROOT, null, records, 'exit=0'),
    makeFamily('E1-' + t + '-cmp', t, 'F', 'The E1 comparison of ' + t + ' against the version-1 baseline ' +
      '(file-only; exit 1 is a difference, a stop of the task) and its difference descriptor', CWD_ROOT, null,
    [cmp], 'E1 EQUAL')
  ];
  if (t === 'T16') {
    out.push(makeFamily('E1-T16-soundness', t, 'F', 'The B1 soundness check of the E1 records of T16 (file-only)',
      CWD_ROOT, null, [plainInv([P + 'tools/soundness.cjs', '--in=' + dir + 'e1',
        '--population=' + P + 'manifests/corpus.json'], dir + 'soundness.txt', [0])], 'B1 SOUNDNESS PASS'));
  }
  return out;
}

function windowFamily(t, mode) {
  const dir = P + 'evidence/' + t + '/';
  const invocations = ['a', 'b'].map(function (arm) {
    const out = dir + 'window-' + arm + '.json';
    return lockedInv('IG5-' + t + '-window-' + arm, [P + 'record.cjs',
      '--window-from=' + dir + 'difference-' + mode + '.json', '--arm=' + arm, '--out=' + out], out, [0]);
  });
  return makeFamily('WINDOW-' + t, t, 'L', 'The two window runs of ' + t + ' for a differing chunk (diagnostic)',
    CWD_ROOT, conditionOf(t, 'only when the descriptor difference-' + mode + '.json of ' + t +
      ' has eligible: true'), invocations, 'exit=0');
}

function h520Families(t) {
  const dir = PG + 'evidence/' + t + '/h520';
  const keys = corpusTool.REGRESSION_KEYS;
  const invocations = keys.map(function (key) {
    const file = dir + '/' + slug(key) + '.json';
    return lockedInv('IG5-' + t + '-h520-' + slug(key), ['tests/perf.js', '--hash-key=' + key, '--hash-record=' + file],
      'generator/' + file, [0]);
  });
  const merge = plainInv(['tests/perf.js', '--hash-merge=' + dir, '--check-hashes'], P + 'evidence/' + t + '/h520.txt',
    t === 'T18a' ? [0, 1] : [0]);
  return [
    makeFamily('H520-' + t, t, 'L', 'The 26 hash ledgers of ' + t + ' (check-only, from generator/), one locked command ' +
      'each', CWD_GEN, conditionOf(t), invocations, 'exit=0'),
    makeFamily('H520-' + t + '-merge', t, 'F', 'The check-only merge of the 26 ledgers of ' + t + ' (file-only, ' +
      'from generator/; exit 0 when all 520 records match' + (t === 'T18a' ? ', exit 1 with the changed keys, ' +
        'recorded for the change report' : '') + ')', CWD_GEN, conditionOf(t), [merge],
    'regression hashes: all 520 puzzles unchanged')
  ];
}

function kgateFamilies(t, k, ctx) {
  const entry = ctx.kernels.kernels[k];
  const dir = P + 'evidence/' + t + '/';
  const cells = entry.targets.map(function (x) { return { cell: x[0], target: true }; })
    .concat(entry.controls.map(function (c) { return { cell: c, target: false }; }));
  const invocationOf = function (cell, from, to, n) {
    const out = dir + 'plain-' + n + '.jsonl';
    return lockedInv('IG5-' + t + '-plain-' + n, [P + 'plain.cjs', '--kernel=' + k, '--block=' + cell + ':' + from + '-' + to,
      '--reference=HEAD', '--out=' + out], out, [0]);
  };
  let n = 0;
  const initial = [];
  cells.forEach(function (c) {
    slotBlocks(rankMs(ctx.qualification, c.cell, 0.95), 1, c.target ? 10 : 5).forEach(function (b) {
      initial.push(invocationOf(c.cell, b.from, b.to, ++n));
    });
  });
  const extension = [];
  cells.filter(function (c) { return c.target; }).forEach(function (c) {
    slotBlocks(rankMs(ctx.qualification, c.cell, 0.95), 11, 20).forEach(function (b) {
      extension.push(invocationOf(c.cell, b.from, b.to, ++n));
    });
  });
  const stat = function (name) {
    return plainInv([P + 'stats.cjs', '--kernel=' + k, '--in=' + dir.slice(0, -1)], dir + name, [0, 1, 2]);
  };
  return [
    makeFamily('KGATE-' + k, t, 'L', 'The initial blocks of the kernel gate ' + k + ' of ' + t + ': targets slots 1 to 10, ' +
      'controls slots 1 to 5, blocks of at most 10 slots projected at or below 450 s at the p95 ms of the cell', CWD_ROOT, conditionOf(t),
    initial, 'exit=0', ctx.measured.plain),
    makeFamily('KGATE-' + k + '-ext', t, 'L', 'The extension blocks of the kernel gate ' + k + ' of ' + t + ': target ' +
      'cells, slots 11 to 20, blocks as the initial ones', CWD_ROOT, conditionOf(t, 'only when STATS of ' + t + ' ' + k +
      ' gives EXTEND, and only for the target cells it names'), extension, 'exit=0', ctx.measured.plain),
    makeFamily('KGATE-' + k + '-stats', t, 'F', 'The statistics of the kernel gate ' + k + ' of ' + t + ' (file-only; exit ' +
      '2 is EXTEND, exit 1 is INCOMPLETE or FAIL, a stop)', CWD_ROOT, conditionOf(t, 'the second invocation only ' +
      'after the invocations of KGATE-' + k + '-ext, which run only when the first gives EXTEND'),
    [stat('stats.txt'), stat('stats-ext.txt')], 'PASS', ctx.measured.stats)
  ];
}

function selftestFamily(t, part, ctx) {
  return makeFamily('SELFTEST-' + t, t, 'F', 'The self-test of ' + t + ' (part ' + part + ', file-only)', CWD_ROOT,
    conditionOf(t), [plainInv([P + 'selftest.cjs', '--part=' + part], P + 'evidence/' + t + '/selftest.txt', [0])],
    'selftest ' + part + ' ok', ctx.measured.selftest);
}

function quickFamilies(t, ctx) {
  const groups = ctx.quick.groups;
  const shards = [];
  groups.forEach(function (g) { g.shards.forEach(function (s) { shards.push(s); }); });
  const outG = P + 'evidence/' + t + '/qs-g.txt';
  const invG = shards.map(function (s) {
    return plainInv(['tests/node-runner.js', '--suite=' + s.suites.join(',')], outG, [0]);
  });
  const g = makeFamily('QUICK-G-' + t, t, 'Q', 'The Generator quick set by its ' + shards.length + ' shards of ' +
    QUICK_FILE + ' at HEAD (SHA-256 ' + ctx.quickSha + ', text with LF line ends), in file order, groups then ' +
    'shards; the output of all shards goes to one file', CWD_GEN, conditionOf(t), invG, '0 failed',
  Math.max.apply(null, shards.map(function (s) { return s.measuredSeconds; })));
  g.boundSecondsPerInvocation = Math.max.apply(null, shards.map(function (s) { return s.projectionSeconds; }));
  g.aggregateBoundSeconds = shards.reduce(function (a, s) { return a + s.projectionSeconds; }, 0);
  const p = makeFamily('QUICK-P-' + t, t, 'Q', 'The complete Player quick set (the player entry of ' + QUICK_FILE + ')',
    CWD_PLAYER, conditionOf(t), [plainInv(['tests/node-runner.js'], P + 'evidence/' + t + '/qs-p.txt', [0])],
    '0 failed', ctx.quick.player.measuredSeconds);
  p.boundSecondsPerInvocation = ctx.quick.player.projectionSeconds;
  p.aggregateBoundSeconds = ctx.quick.player.projectionSeconds;
  return [g, p];
}

function expandToken(t, token, ctx) {
  const parts = token.split(':');
  const name = parts[0];
  const arg = parts[1];
  const dir = P + 'evidence/' + t + '/';
  switch (name) {
    case 'PIN':
      return [makeFamily('PIN-' + t, t, 'L', 'The pinning script of ' + t + ' on the entry commit, before any edit',
        CWD_ROOT, null, [lockedInv('IG5-' + t + '-pin', [dir + 'pin.cjs', '--source=HEAD', '--out=' + dir + 'pinned.json'],
          dir + 'pinned.json', [0])], 'exit=0')];
    case 'BYTES':
      return [makeFamily('BYTES-T10b', t, 'L', 'The byte measurement of 100 stored puzzles', CWD_ROOT, null,
        [lockedInv('IG5-T10b-bytes', [dir + 'bytes.cjs'], dir + 'bytes.txt', [0])], 'exit=0')];
    case 'QUICK':
      return quickFamilies(t, ctx);
    case 'E0': {
      const fams = e0Families(t, ctx);
      if (WINDOW_TASKS.e0.indexOf(t) >= 0) fams.push(windowFamily(t, 'e0'));
      return fams;
    }
    case 'E1': {
      const fams = e1Families(t, ctx);
      if (WINDOW_TASKS.e1.indexOf(t) >= 0) fams.push(windowFamily(t, 'e1'));
      return fams;
    }
    case 'BND':
      return [makeFamily('BND-' + t, t, 'L', 'The boundary comparison of ' + t + ' (families ' + arg + ') against ' +
        REFERENCE, CWD_ROOT, conditionOf(t), [lockedInv('IG5-' + t + '-bnd', [P + 'boundary.cjs', '--families=' + arg,
          '--reference=' + REFERENCE, '--out=' + dir + 'boundary.json'], dir + 'boundary.json', [0])],
      'BOUNDARY EQUAL', ctx.measured.boundary)];
    case 'H520':
      return h520Families(t);
    case 'KGATE':
      return kgateFamilies(t, arg, ctx);
    case 'SELFTEST':
      return [selftestFamily(t, arg, ctx)];
    case 'ADMIT': {
      const stat = plainInv([P + 'tools/admission.cjs', '--in=' + dir.slice(0, -1)], dir + 'admission.txt', [0]);
      const blocks = slotBlocks(rankMs(ctx.qualification, 'killer/hell2', 0.95), 1, 5);
      const invocations = blocks.map(function (b, i) {
        const file = dir + 'admit-' + (i + 1) + '.jsonl';
        return lockedInv('IG5-T13a-admit-' + (i + 1), [P + 'plain.cjs', '--kernel=N4', '--pilot',
          '--block=killer/hell2:' + b.from + '-' + b.to, '--reference=HEAD', '--patch-b=' + P + 'candidates/n4-journal.cjs',
          '--out=' + file], file, [0]);
      });
      return [
        makeFamily('ADMIT-T13a', t, 'L', 'The admission pilot of N4: the five pilot:killer/hell2 slots, the candidate on ' +
          'the B arm', CWD_ROOT, null, invocations, 'exit=0', ctx.measured.plain),
        makeFamily('ADMIT-T13a-stat', t, 'F', 'The admission statistic of N4 (file-only)', CWD_ROOT, null, [stat],
          'ADMITTED or NOT BUILT')
      ];
    }
    case 'ADOPTED':
      return [makeFamily('ADOPTED-T13b', t, 'F', 'The check that the production code is the measured candidate ' +
        '(file-only)', CWD_ROOT, conditionOf(t), [plainInv([dir + 'adopted.cjs'], dir + 'adopted.txt', [0])], 'ADOPTED')];
    case 'PROFILE-LIST':
      return [makeFamily('PROFILE-LIST-T14b', t, 'F', 'The list of the 24 profile requests (file-only; writes ' +
        'profile.json)', CWD_ROOT, null, [plainInv([P + 'tools/build-profile-list.cjs'], P + 'manifests/profile.json', [0])],
      'profile.json written, 24 requests')];
    case 'PROFILE': {
      const blocks = profileBlocks(ctx.qualification);
      const invocations = blocks.map(function (b, i) {
        const file = dir + 'profile-' + (i + 1) + '.jsonl';
        return lockedInv('IG5-T14b-profile-' + (i + 1), [P + 'profile.cjs', '--block=' + b.from + '-' + b.to,
          '--out=' + file], file, [0]);
      });
      return [makeFamily('PROFILE-T14b', t, 'L', 'The admission profile: ' + blocks.length + ' blocks of consecutive ' +
        'requests whose summed MS18c ms is at most 150,000 (at most six blocks)', CWD_ROOT, null, invocations, 'exit=0')];
    }
    case 'REPORT':
      return [makeFamily('REPORT-T14c', t, 'F', 'The admission report (file-only; writes report.md and report.json)',
        CWD_ROOT, null, [plainInv([P + 'tools/admission-report.cjs', '--in=' + P + 'evidence/T14b', '--out=' + P +
          'evidence/T14c'], P + 'evidence/T14c/report.json', [0])], 'report.md and report.json written')];
    case 'CENSUS': {
      const invocations = CENSUS_VARIANTS.map(function (v) {
        const file = dir + 'census-' + v + '.json';
        return lockedInv('IG5-T17a-census-' + v, [P + 'census.cjs', '--variant=' + v, '--a=' + REFERENCE, '--b=tree',
          '--tail-b=luby', '--out=' + file], file, [0]);
      });
      return [makeFamily('CENSUS-T17a', t, 'L', 'The census of the 13 MS18c variants, the tail on the B arm ' +
        '(expected 21,978 fork pairs and 3,969 model pairs in sum)', CWD_ROOT, null, invocations, 'CENSUS EQUAL',
      ctx.measured.census)];
    }
    case 'SAV11': {
      const argv = [P + 'sav11.cjs'];
      if (t === 'T17b') argv.push('--generator-version=2');
      argv.push('--out=' + dir + 'sav11.json');
      return [makeFamily('SAV11-' + t, t, 'L', 'The S-AV11 request on the tree (analysis only)', CWD_ROOT, null,
        [lockedInv('IG5-' + t + '-sav11', argv, dir + 'sav11.json', [0])], 'SAV11 MATCH')];
    }
    case 'REBASE': {
      const compare = plainInv([P + 'compare.cjs', '--mode=e0', '--a=' + P + 'baseline/e0-v2', '--b=' + P + 'baseline/e0-v2',
        '--population=' + P + 'manifests/corpus.json'], dir + 'rebase-compare.txt', [0]);
      const rebase = plainInv([P + 'tools/rebaseline.cjs', '--in=' + dir + 'e1', '--out=' + P + 'baseline/e0-v2',
        '--population=' + P + 'manifests/corpus.json'], dir + 'rebase.txt', [0]);
      return [makeFamily('REBASE-T18a', t, 'F', 'The version-2 baseline from the E1 records, then its E0 ' +
        'self-comparison (file-only)', CWD_ROOT, null, [rebase, compare], 'REBASED; E0 EQUAL')];
    }
    case 'ARTIFACT-CHECK': {
      const invocations = [];
      WIRE_IDS.forEach(function (id) {
        invocations.push(lockedInv('IG5-T18a-wire-' + id, ['tests/replay-fixtures.js', '--ids=' + id, '--check'],
          dir + 'artifact-check/wire-' + id + '.txt', [0, 1]));
      });
      GOLDEN_IDS.forEach(function (id) {
        invocations.push(lockedInv('IG5-T18a-golden-' + id, ['tests/replay-goldens.js', '--ids=' + id, '--check'],
          dir + 'artifact-check/golden-' + id + '.txt', [0, 1]));
      });
      return [makeFamily('ARTIFACT-CHECK-T18a', t, 'L', 'The 19 artifact checks (5 wire fixtures G09 to G13, 14 ' +
        'goldens G01 to G14) from generator/; exit 1 lists differences, recorded for the change report', CWD_GEN, null,
      invocations, 'exit=0 or exit=1')];
    }
    case 'REFRESH': {
      const cond = 'only the artifacts named in tasks/improve-generating-v5/T18-artifact-list.md';
      const evid = PG + 'evidence/T18b/';
      const recorders = [];
      WIRE_IDS.forEach(function (id) {
        const file = evid + 'wire/' + id + '.json';
        recorders.push(lockedInv('IG5-T18b-wire-' + id, ['tests/replay-fixtures.js', '--ids=' + id, '--record=' + file],
          'generator/' + file, [0]));
      });
      GOLDEN_IDS.forEach(function (id) {
        const file = evid + 'goldens/' + id + '.json';
        recorders.push(lockedInv('IG5-T18b-golden-' + id, ['tests/replay-goldens.js', '--ids=' + id, '--record=' + file],
          'generator/' + file, [0]));
      });
      const h520 = PG + 'evidence/T18a/h520';
      const merges = [
        plainInv(['tests/replay-fixtures.js', '--merge=' + evid + 'wire', '--write'],
          'generator/tests/fixtures/replay-wire.js', [0]),
        plainInv(['tests/replay-goldens.js', '--merge=' + evid + 'goldens', '--write'],
          'generator/tests/fixtures/replay-goldens.js', [0]),
        plainInv(['tests/perf.js', '--hash-merge=' + h520, '--update-hashes'], 'generator/tests/fixtures/regression.js', [0]),
        plainInv(['tests/perf.js', '--hash-merge=' + h520, '--check-hashes'], P + 'evidence/T18b/hash-check.txt', [0])
      ];
      return [
        makeFamily('REFRESH-T18b', t, 'L', 'The bounded recorders of the artifacts listed by the pack author (5 wire ' +
          'fixtures, 14 goldens), from generator/', CWD_GEN, cond, recorders, 'exit=0'),
        makeFamily('REFRESH-T18b-merge', t, 'F', 'The merges that write the listed fixtures, the hash update when the ' +
          'list names the hashes, and the hash check (file-only, from generator/)', CWD_GEN, cond, merges,
        'exit 0; exit 0; wrote; regression hashes: all 520 puzzles unchanged')
      ];
    }
    case 'DIAG': {
      const invocations = [];
      for (let n = 1; n <= 5; n++) {
        const file = dir + 'diag-' + n + '.jsonl';
        invocations.push(lockedInv('IG5-T21-diag-' + n, [P + 'hell1-diag.cjs', '--slots=' + (3 * n - 2) + '-' + 3 * n,
          '--analysis-ms=140000', '--floor-ms=10000', '--out=' + file], file, [0]));
      }
      return [
        makeFamily('DIAG-T21', t, 'L', 'The Hell 1 diagnosis: 5 blocks of three slots, 140,000 ms of analysis per block ' +
          'and 10,000 ms per floor check', CWD_ROOT, null, invocations, 'exit=0'),
        makeFamily('DIAG-T21-summary', t, 'F', 'The summary of the diagnosis (file-only; writes summary.md)', CWD_ROOT, null,
          [plainInv([P + 'tools/hell1-summary.cjs', '--in=' + dir.slice(0, -1), '--out=' + dir + 'summary.md'],
            dir + 'summary.md', [0])], 'summary.md written')
      ];
    }
    case 'BUILD':
      return [makeFamily('BUILD-T22a', t, 'F', 'The qualification manifest and its validation (file-only; the first ' +
        'invocation writes qualification.json)', CWD_ROOT, null, [
        plainInv([P + 'tools/build-qualification-manifest.cjs'], P + 'manifests/qualification.json', [0]),
        plainInv([P + 'tools/validate-manifests.cjs'], dir + 'validate.txt', [0])
      ], 'qualification.json written; manifests ok')];
    case 'IDENTITY':
      return [makeFamily('IDENTITY-T23', t, 'F', 'The identity of the tree (file-only)', CWD_ROOT, null,
        [plainInv([P + 'tools/check-identity.cjs', '--print'], dir + 'identity.txt', [0])], 'one JSON line')];
    default:
      throw new Error('unknown token ' + token);
  }
}

function verifyName(out) {
  const at = out.lastIndexOf('/');
  return out.slice(0, at + 1) + 'verify-' + out.slice(at + 1);
}

function retained(family) {
  const w = WRITERS[family.id];
  if (w === 'all') return [];
  return family.invocations.filter(function (inv, i) { return !(Array.isArray(w) && w.indexOf(i) >= 0); });
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function verificationFamilies(t, own) {
  const out = [];
  own.forEach(function (f) {
    if (f.kind !== 'F') return;
    const kept = retained(f);
    if (kept.length === 0) return;
    const copy = makeFamily('VERIFY-' + t + '-' + f.id, 'orchestrator', 'F', 'The orchestrator\'s file-only ' +
      'verification of ' + f.id + ' (the invocations that write nothing)', f.cwd, f.conditional,
    kept.map(function (inv) { const c = clone(inv); c.out = verifyName(c.out); return c; }), f.outputPattern,
    f.measuredUnitSeconds);
    out.push(copy);
  });
  own.filter(function (f) { return f.kind === 'Q'; }).forEach(function (f) {
    const copy = makeFamily('VERIFY-' + (f.id.indexOf('QUICK-G') === 0 ? 'G' : 'P') + '-' + t, 'orchestrator', 'Q',
      'The orchestrator\'s verification: a copy of ' + f.id, f.cwd, f.conditional,
      f.invocations.map(function (inv) { const c = clone(inv); c.out = verifyName(c.out); return c; }),
      f.outputPattern, f.measuredUnitSeconds);
    copy.boundSecondsPerInvocation = f.boundSecondsPerInvocation;
    copy.aggregateBoundSeconds = f.aggregateBoundSeconds;
    out.push(copy);
  });
  return out;
}

// The families of the campaign (kind: L locked, F file-only, Q quick set); opts.tasks limits the tasks.
function buildFamilies(ctx, opts) {
  const only = opts && opts.tasks ? opts.tasks : TASK_ORDER;
  const families = [];
  TASK_ORDER.filter(function (t) { return only.indexOf(t) >= 0; }).forEach(function (t) {
    const own = [];
    TASK_SPEC[t].forEach(function (token) {
      if (token === 'QUICK' && QUICK_TASKS.indexOf(t) < 0) throw new Error(t + ' is not a quick task');
      expandToken(t, token, ctx).forEach(function (f) { own.push(f); });
    });
    own.forEach(function (f) { families.push(f); });
    verificationFamilies(t, own).forEach(function (f) { families.push(f); });
  });
  return families;
}

function stripKind(f) {
  const copy = clone(f);
  delete copy.kind;
  return copy;
}

function buildCampaign(ctx, base) {
  return {
    schema: 'ig5-manifest-2', kind: 'campaign', base: base, commandCeilingSeconds: CEILING,
    families: buildFamilies(ctx).map(stripKind), totalBoundSeconds: null, approval: null
  };
}

function isQuickBound(id) {
  return /^(QUICK-[GP]|VERIFY-[GP])-/.test(id);
}

function pricedAlready(file) {
  if (!fs.existsSync(file)) return false;
  const old = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (old.approval !== null || old.totalBoundSeconds !== null) return true;
  return old.families.some(function (f) {
    return !isQuickBound(f.id) && (f.boundSecondsPerInvocation !== null || f.aggregateBoundSeconds !== null);
  });
}

function familiesTable(campaign, kinds) {
  const rows = ['# Campaign families (generated by tools/build-campaign.cjs)', '',
    'Base `' + campaign.base + '`. `L` locked, `F` file-only, `Q` quick set. `meas.` is the largest observed seconds of ' +
    'that kind of command (T02b, T02c, T03a); `bound` and `aggregate` are null until the pack author prices them. ' +
    '`n x meas.` is the invocation count times the measured seconds, for orientation only.', '',
    '| id | task | kind | invocations | meas. s | n x meas. s | bound s | aggregate s | conditional |',
    '|---|---|---|---|---|---|---|---|---|'];
  campaign.families.forEach(function (f) {
    const n = f.invocations.length;
    rows.push('| ' + f.id + ' | ' + f.task + ' | ' + kinds[f.id] + ' | ' + n + ' | ' +
      (f.measuredUnitSeconds === null ? 'null' : f.measuredUnitSeconds) + ' | ' +
      (f.measuredUnitSeconds === null ? 'null' : Math.round(n * f.measuredUnitSeconds * 10) / 10) + ' | ' +
      (f.boundSecondsPerInvocation === null ? 'null' : f.boundSecondsPerInvocation) + ' | ' +
      (f.aggregateBoundSeconds === null ? 'null' : f.aggregateBoundSeconds) + ' | ' +
      (f.conditional === null ? '' : 'yes') + ' |');
  });
  return rows.join('\r\n') + '\r\n';
}

function selftest() {
  const ctx = loadInput();
  const fams = buildFamilies(ctx, { tasks: ['T04', 'T20a'] });
  const byId = new Map(fams.map(function (f) { return [f.id, f]; }));
  let bad = 0;
  const check = function (name, ok) {
    console.log((ok ? 'ok: ' : 'FAILED: ') + name);
    if (!ok) bad++;
  };
  const same = function (a, b) {
    return JSON.stringify(a.invocations.map(function (i) { return i.argv; })) ===
      JSON.stringify(b.invocations.map(function (i) { return i.argv; }));
  };
  const pairs = [['VERIFY-T04-E0-T04-cmp', 'E0-T04-cmp', CWD_ROOT],
    ['VERIFY-T04-H520-T04-merge', 'H520-T04-merge', CWD_GEN], ['VERIFY-T04-KGATE-N1-stats', 'KGATE-N1-stats', CWD_ROOT]];
  check('two working folders', pairs.every(function (p) {
    const v = byId.get(p[0]);
    const s = byId.get(p[1]);
    return v !== undefined && s !== undefined && v.cwd === p[2] && s.cwd === p[2] && same(v, s) &&
      v.invocations.every(function (inv) { return inv.label === undefined; });
  }));
  const noFile = !fams.some(function (f) { return f.id.indexOf('VERIFY-T20a-') === 0; });
  const quickOnly = byId.has('VERIFY-G-T20a') && byId.has('VERIFY-P-T20a') &&
    same(byId.get('VERIFY-G-T20a'), byId.get('QUICK-G-T20a')) && same(byId.get('VERIFY-P-T20a'), byId.get('QUICK-P-T20a'));
  check('quick-only task', noFile && quickOnly);
  if (bad > 0) return 1;
  console.log('campaign selftest ok');
  return 0;
}

function main(argv) {
  if (argv.indexOf('--selftest') >= 0) return selftest();
  const file = path.join(H, 'manifests', 'campaign.json');
  if (pricedAlready(file) && argv.indexOf('--force') < 0) {
    console.log('campaign.json is priced or approved already: not overwritten (use --force)');
    return 2;
  }
  const ctx = loadInput();
  const base = git(['rev-parse', 'HEAD']).trim();
  const campaign = buildCampaign(ctx, base);
  fs.writeFileSync(file, derive.toJson(campaign));
  const kinds = {};
  buildFamilies(ctx).forEach(function (f) { kinds[f.id] = f.kind; });
  const dir = path.join(H, 'evidence', 'T03b');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'families.md'), familiesTable(campaign, kinds));
  let invocations = 0;
  let locked = 0;
  campaign.families.forEach(function (f) {
    invocations += f.invocations.length;
    if (f.locked) locked += f.invocations.length;
  });
  console.log('campaign.json written: ' + campaign.families.length + ' families, ' + invocations + ' invocations (' +
    locked + ' locked)');
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.log('build-campaign failed: ' + (err && err.message ? err.message : String(err)));
    process.exitCode = 2;
  }
}

module.exports = {
  P, CEILING, CWD_ROOT, CWD_GEN, CWD_PLAYER, TASK_ORDER, TASK_SPEC, CREATED, WRITERS, QUICK_TASKS,
  loadInput, buildFamilies, buildCampaign, retained, stripKind, isQuickBound, sha256Lf, profileBlocks, slotBlocks,
  rankMs, QUICK_FILE
};
