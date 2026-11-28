'use strict';

// Validates the manifests of the harness: corpus, seeds, kernel table and the foundation manifest (and the
// manifest rules that T03b reuses for campaign.json). With --selftest it checks built-in damaged copies.
// Run from the repository root.

const fs = require('fs');
const path = require('path');
const derive = require('./derive-seeds.cjs');
const corpusTool = require('./build-corpus.cjs');
const campaignTool = require('./build-campaign.cjs');
const qualTool = require('./build-qualification-manifest.cjs');

const P = 'generator/tests/artifacts/improve-generating-v5/';
const MANIFESTS = derive.MANIFESTS;
const BASE_COMMIT = '372112c8';
const CEILING = 540;
const TOTAL = 10020;

const EXPECTED_KERNELS = {
  schema: 'ig5-kernels-1',
  controlMin: 0.95,
  cpuTargetMin: 1.0,
  cpuControlMin: 0.95,
  extensionMargin: 0.05,
  initialTargetSlots: 10,
  reserveTargetSlots: 20,
  controlSlots: 5,
  kernels: {
    N1: {
      task: 'T04',
      targets: [['sohei/nightmare', 1.15], ['killer/hell2', 1.15], ['mega16/nightmare', 1.15]],
      controls: ['classic9/nightmare', 'jigsaw9/nightmare', 'greaterThan/hard'],
      identity: ['samurai/easy']
    },
    N2: {
      task: 'T05',
      targets: [['jigsaw9/nightmare', 1.15]],
      controls: ['jigsaw9/normal', 'jigsaw9/expert'],
      identity: ['classic9/nightmare']
    },
    N3: {
      task: 'T08',
      targets: [['greaterThan/nightmare', 1.10], ['mega16/nightmare', 1.10]],
      controls: ['classic9/nightmare', 'jigsaw9/nightmare', 'killer/hell2', 'diagonalX/expert'],
      identity: []
    },
    N6: {
      task: 'T07',
      targets: [['greaterThan/normal', 1.15], ['greaterThan/expert', 1.15]],
      controls: ['greaterThan/hard', 'greaterThan/nightmare'],
      identity: ['killer/hard']
    },
    N4: {
      task: 'T13b',
      targets: [['killer/hell2', 1.15]],
      controls: ['greaterThan/nightmare', 'mega16/nightmare', 'classic9/nightmare'],
      identity: []
    }
  }
};

// The foundation manifest of T01 step 6: [id, task, locked, per-invocation s, aggregate s, output pattern, invocations],
// an invocation being [label or null, argv (after node), out, exit codes].
function expectedFoundation() {
  const rec = P + 'record.cjs';
  const bnd = P + 'boundary.cjs';
  const slf = P + 'selftest.cjs';
  const stats = P + 'stats.cjs';
  const noop = [P + 'compare.cjs', '--mode=noop', '--a=' + P + 'evidence/T02b/native', '--b=' + P + 'baseline/e0',
    '--population=' + P + 'manifests/corpus.json'];
  const pinned = [P + 'tools/check-pinned.cjs', '--in=' + P + 'baseline/e0'];
  const smokeStats = [stats, '--kernel=SMOKE', '--in=' + P + 'evidence/T02c'];
  const validate = [bnd, '--validate'];
  const f2 = [];
  const f3 = [];
  for (let k = 1; k <= 6; k++) {
    f2.push(['IG5-T02b-e0-' + k, [rec, '--mode=e0', '--source=' + BASE_COMMIT, '--shard=' + k + '/6',
      '--out=' + P + 'baseline/e0/e0-' + k + '.json'], P + 'baseline/e0/e0-' + k + '.json', [0]]);
    f3.push(['IG5-T02b-native-' + k, [rec, '--mode=e0', '--source=tree', '--instrument=native',
      '--shard=' + k + '/6', '--out=' + P + 'evidence/T02b/native/native-' + k + '.json'],
    P + 'evidence/T02b/native/native-' + k + '.json', [0]]);
  }
  const census = ['jigsaw9', 'samurai'].map(function (v) {
    return ['IG5-T02c-census-' + v, [P + 'census.cjs', '--variant=' + v, '--a=' + BASE_COMMIT, '--b=tree',
      '--out=' + P + 'evidence/T02c/census-' + v + '.json'], P + 'evidence/T02c/census-' + v + '.json', [0]];
  });
  return [
    ['F1a', 'T02a', false, 120, 120, 'selftest a ok', [[null, [slf, '--part=a'], P + 'evidence/T02a/selftest.txt', [0]]]],
    ['F1b', 'T02b', false, 120, 120, 'selftest b ok', [[null, [slf, '--part=b'], P + 'evidence/T02b/selftest.txt', [0]]]],
    ['F1c', 'T02c', false, 120, 120, 'selftest c ok', [[null, [slf, '--part=c'], P + 'evidence/T02c/selftest.txt', [0]]]],
    ['F2', 'T02b', true, 540, 2700, 'exit=0', f2],
    ['F3', 'T02b', true, 540, 2700, 'exit=0', f3],
    ['F3v', 'T02b', false, 120, 240, 'NOOP EQUAL; PINNED MATCH', [
      [null, noop, P + 'evidence/T02b/noop.txt', [0]],
      [null, pinned, P + 'evidence/T02b/pinned.txt', [0]]]],
    ['F4', 'T02c', true, 300, 300, 'exit=0', [['IG5-T02c-smoke', [P + 'plain.cjs', '--kernel=SMOKE',
      '--block=classic9/nightmare:1-2', '--reference=' + BASE_COMMIT, '--out=' + P + 'evidence/T02c/smoke.jsonl'],
    P + 'evidence/T02c/smoke.jsonl', [0]]]],
    ['F4v', 'T02c', false, 60, 60, 'SMOKE OK', [[null, smokeStats, P + 'evidence/T02c/stats-smoke.txt', [0]]]],
    ['F5', 'T02c', true, 540, 1080, 'CENSUS EQUAL', census],
    ['F6', 'T03a', true, 540, 1620, 'exit=0; BOUNDARY EQUAL; BOUNDARY DIFFER', [
      ['IG5-T03a-prepare', [bnd, '--prepare', '--reference=' + BASE_COMMIT],
        P + 'manifests/boundary-positions.json; ' + P + 'manifests/boundary-cases.json; ' +
        P + 'evidence/T03a/projection.json', [0]],
      ['IG5-T03a-bnd-self', [bnd, '--families=all', '--reference=' + BASE_COMMIT,
        '--out=' + P + 'evidence/T03a/boundary-self.json'], P + 'evidence/T03a/boundary-self.json', [0]],
      ['IG5-T03a-bnd-bad', [bnd, '--families=chain', '--reference=' + BASE_COMMIT,
        '--candidate-patch=' + P + 'known-bad/n4-count-only.cjs',
        '--out=' + P + 'evidence/T03a/boundary-known-bad.json'], P + 'evidence/T03a/boundary-known-bad.json', [1]]]],
    ['F7', 'T03a', false, 60, 120, 'cases ok; selftest d ok', [
      [null, validate, P + 'evidence/T03a/validate.txt', [0]],
      [null, [slf, '--part=d'], P + 'evidence/T03a/selftest.txt', [0]]]],
    ['FV', 'orchestrator', false, 120, 840,
      'selftest a ok; selftest b ok; selftest c ok; selftest d ok; NOOP EQUAL; PINNED MATCH; SMOKE OK; cases ok', [
        [null, [slf, '--part=a'], P + 'evidence/T02a/verify-selftest.txt', [0]],
        [null, [slf, '--part=b'], P + 'evidence/T02b/verify-selftest.txt', [0]],
        [null, [slf, '--part=c'], P + 'evidence/T02c/verify-selftest.txt', [0]],
        [null, [slf, '--part=d'], P + 'evidence/T03a/verify-selftest.txt', [0]],
        [null, noop, P + 'evidence/T02b/verify-compare.txt', [0]],
        [null, pinned, P + 'evidence/T02b/verify-check-pinned.txt', [0]],
        [null, smokeStats, P + 'evidence/T02c/verify-stats.txt', [0]],
        [null, validate, P + 'evidence/T03a/verify-boundary.txt', [0]]]]
  ];
}

function sameJson(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function isPosInt(v) {
  return typeof v === 'number' && Number.isInteger(v) && v > 0;
}

const FAMILY_FIELDS = ['id', 'task', 'what', 'locked', 'cwd', 'conditional', 'invocations', 'outputPattern',
  'measuredUnitSeconds', 'boundSecondsPerInvocation', 'aggregateBoundSeconds'];

// The manifest rules (also used by T03b for campaign.json). Returns a list of { code, text }.
function checkManifest(m, opts) {
  const errors = [];
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  if (!m || typeof m !== 'object') return [{ code: 'manifest-shape', text: 'not an object' }];
  if (m.schema !== 'ig5-manifest-2') err('manifest-shape', 'schema is not ig5-manifest-2');
  if (opts.kind && m.kind !== opts.kind) err('manifest-shape', 'kind is not ' + opts.kind);
  if (!Array.isArray(m.families) || m.families.length === 0) {
    err('manifest-shape', 'no families');
    return errors;
  }
  const bounded = m.approval !== null || m.kind === 'foundation';
  if (m.approval !== null) {
    const a = m.approval;
    if (!a || typeof a !== 'object' || !a.by || !a.date || !a.source) err('manifest-approval', 'approval incomplete');
  }
  let sum = 0;
  let unpriced = false;
  if (bounded && !isPosInt(m.commandCeilingSeconds)) err('bound', 'commandCeilingSeconds is not a positive integer');
  if (bounded && !isPosInt(m.commandCeilingSeconds))   err('bound', 'commandCeilingSeconds is not a positive integer');
  m.families.forEach(function (f) {
    const id = (f && f.id) || '?';
    FAMILY_FIELDS.forEach(function (name) {
      if (!f || !Object.prototype.hasOwnProperty.call(f, name)) err('family-field', id + ': missing field ' + name);
    });
    if (!f || !Array.isArray(f.invocations) || f.invocations.length === 0) {
      err('family-field', id + ': no invocation');
      return;
    }
    f.invocations.forEach(function (inv, n) {
      const at = id + ' #' + (n + 1);
      if (!Array.isArray(inv.argv) || inv.argv.length === 0) err('argv', at + ': argv is not a list');
      const texts = (Array.isArray(inv.argv) ? inv.argv : []).concat([inv.label || '', inv.out || '']);
      texts.forEach(function (t) {
        if (typeof t !== 'string' || /[<>]|\.\.\./.test(t)) err('argv-placeholder', at + ': not literal: ' + t);
      });
      if (typeof inv.out !== 'string' || inv.out === '') err('invocation-field', at + ': out is empty');
      const codes = inv.exitCodes;
      const okCodes = Array.isArray(codes) && codes.length > 0 &&
        codes.every(function (c) { return c === 0 || c === 1 || c === 2; });
      if (!okCodes) err('exit-codes', at + ': exitCodes is not a non-empty subset of [0, 1, 2]');
      if (f.locked) {
        if (typeof inv.label !== 'string' || inv.label.indexOf('IG5-') !== 0) err('label', at + ': label must start with IG5-');
        if (okCodes && inv.allowExit1 !== codes.includes(1)) err('allow-exit1', at + ': allowExit1 must match exitCodes');
      } else if (inv.label !== undefined || inv.allowExit1 !== undefined) {
        err('label', at + ': label or allowExit1 on an unlocked invocation');
      }
    });
    if (bounded) {
      const per = f.boundSecondsPerInvocation;
      const agg = f.aggregateBoundSeconds;
      if (!isPosInt(per) || !isPosInt(agg)) err('bound', id + ': bounds are not positive integers');
      else {
        if (isPosInt(m.commandCeilingSeconds) && per > m.commandCeilingSeconds) err('bound', id + ': per-invocation bound above the ceiling');
        if (agg > f.invocations.length * per) err('bound', id + ': aggregate above invocations times bound');
        sum += agg;
      }
    } else {
      const per = f.boundSecondsPerInvocation;
      const agg = f.aggregateBoundSeconds;
      const okNum = function (v) { return v === null || isPosInt(v); };
      if (!okNum(per) || !okNum(agg)) err('bound', id + ': a bound is neither null nor a positive integer');
      else {
        if (per !== null && per > CEILING) err('bound', id + ': per-invocation bound above the ceiling');
        if (agg !== null && per === null) err('bound', id + ': aggregate bound without a per-invocation bound');
        if (agg !== null && per !== null && agg > f.invocations.length * per) {
          err('bound', id + ': aggregate above invocations times bound');
        }
      }
      if (isPosInt(agg)) sum += agg;
      else unpriced = true;
    }
  });
  if (bounded && m.totalBoundSeconds !== sum) err('bound', 'totalBoundSeconds ' + m.totalBoundSeconds + ' is not ' + sum);
  if (!bounded && m.totalBoundSeconds !== null && (unpriced || m.totalBoundSeconds !== sum)) {
    err('bound', 'totalBoundSeconds ' + m.totalBoundSeconds + ' is not the sum of fully priced aggregates');
  }
  return errors;
}

function checkFoundation(m) {
  const errors = checkManifest(m, { kind: 'foundation' });
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  if (!m || !Array.isArray(m.families)) return errors;
  if (m.base !== BASE_COMMIT) err('foundation-mismatch', 'base is not ' + BASE_COMMIT);
  if (m.commandCeilingSeconds !== CEILING) err('foundation-mismatch', 'commandCeilingSeconds is not ' + CEILING);
  if (m.totalBoundSeconds !== TOTAL) err('foundation-mismatch', 'totalBoundSeconds is not ' + TOTAL);
  const want = expectedFoundation();
  if (m.families.length !== want.length) err('foundation-mismatch', 'family count is not ' + want.length);
  want.forEach(function (w, i) {
    const f = m.families[i];
    if (!f) return;
    const same = f.id === w[0] && f.task === w[1] && f.locked === w[2] && f.cwd === 'Q:\\git\\sudoku' &&
      f.conditional === null && f.measuredUnitSeconds === null && f.boundSecondsPerInvocation === w[3] &&
      f.aggregateBoundSeconds === w[4] && f.outputPattern === w[5] && typeof f.what === 'string' && f.what !== '' &&
      Array.isArray(f.invocations) && f.invocations.length === w[6].length &&
      w[6].every(function (inv, n) {
        const g = f.invocations[n];
        return sameJson(g.argv, inv[1]) && g.out === inv[2] && sameJson(g.exitCodes, inv[3]) &&
          (w[2] ? g.label === inv[0] && g.allowExit1 === inv[3].includes(1) : true);
      });
    if (!same) err('foundation-mismatch', 'family ' + w[0] + ' differs from step 6');
  });
  return errors;
}

const CWD_DIRS = {};
CWD_DIRS[campaignTool.CWD_ROOT] = '';
CWD_DIRS[campaignTool.CWD_GEN] = 'generator/';
CWD_DIRS[campaignTool.CWD_PLAYER] = 'player/';

function invKey(inv) {
  return JSON.stringify([inv.argv, inv.exitCodes]);
}

// campaign.json (T03b step 3): the manifest rules, and the families of T03b step 2 as the builder derives them;
// the bounds are free (the pack author prices them) except those of the quick families and the verification copies.
function checkCampaign(m, input) {
  const errors = checkManifest(m, { kind: 'campaign' });
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  if (!m || !Array.isArray(m.families)) return errors;
  if (!/^[0-9a-f]{40}$/.test(String(m.base))) err('campaign-mismatch', 'base is not a 40-hex commit');
  if (m.commandCeilingSeconds !== campaignTool.CEILING) err('campaign-mismatch', 'commandCeilingSeconds is not 540');
  const expected = campaignTool.buildFamilies(input).map(campaignTool.stripKind);
  const byId = new Map();
  m.families.forEach(function (f) {
    if (byId.has(f.id)) err('family-duplicate', 'family ' + f.id + ' twice');
    byId.set(f.id, f);
  });
  const wanted = new Set(expected.map(function (w) { return w.id; }));
  expected.forEach(function (w) {
    if (!byId.has(w.id)) err('family-missing', 'family ' + w.id + ' is missing');
  });
  m.families.forEach(function (f) {
    if (!wanted.has(f.id)) err('family-extra', 'family ' + f.id + ' is not in T03b step 2');
  });
  if (expected.every(function (w) { return byId.has(w.id); }) && m.families.length === expected.length &&
      !expected.every(function (w, i) { return m.families[i].id === w.id; })) {
    err('family-order', 'the families are not in task order');
  }
  const lockedArgv = new Set();
  m.families.forEach(function (f) {
    if (f.locked === true && Array.isArray(f.invocations)) {
      f.invocations.forEach(function (inv) { lockedArgv.add(JSON.stringify(inv.argv)); });
    }
  });

  m.families.forEach(function (f) {
    if (!Array.isArray(f.invocations)) return;
    if (typeof f.what !== 'string' || f.what.trim() === '') err('what-missing', f.id + ': what is empty');
    f.invocations.forEach(function (inv, n) {
      const sub = CWD_DIRS[f.cwd];
      const script = Array.isArray(inv.argv) && typeof inv.argv[0] === 'string' ? inv.argv[0] : '';
      if (sub === undefined) err('cwd', f.id + ': cwd is none of the three working folders');
      else if (!fs.existsSync(path.join(derive.ROOT, sub + script)) && campaignTool.CREATED[sub + script] === undefined) {
        err('script-missing', f.id + ' #' + (n + 1) + ': ' + script + ' does not exist and no task creates it');
      }
    });
  });

  expected.forEach(function (w) {
    const f = byId.get(w.id);
    if (f === undefined || !Array.isArray(f.invocations)) return;
    if (f.task !== w.task || f.locked !== w.locked) err('family-mismatch', w.id + ': task or locked differs');
    if (f.cwd !== w.cwd) err('family-mismatch', w.id + ': cwd differs');
    if (w.conditional !== null && (typeof f.conditional !== 'string' || f.conditional.trim() === '')) {
      err('conditional-missing', w.id + ': a conditional family without its condition');
    }
    if (w.conditional === null && f.conditional !== null) err('family-mismatch', w.id + ': conditional differs');
    if (f.outputPattern !== w.outputPattern) err('family-mismatch', w.id + ': outputPattern differs');
    if (f.measuredUnitSeconds !== w.measuredUnitSeconds) err('family-mismatch', w.id + ': measuredUnitSeconds differs');
    if (w.id.indexOf('QUICK-G-') === 0 && f.invocations.length !== w.invocations.length) {
      err('quick-shards', w.id + ': ' + f.invocations.length + ' invocations, ' + w.invocations.length + ' shards');
    }
    if (w.id.indexOf('WINDOW-') === 0 && f.invocations.length !== 2) {
      err('window-shape', w.id + ': ' + f.invocations.length + ' invocations, not the two of step 2');
    }
    if (!sameJson(f.invocations, w.invocations)) err('family-mismatch', w.id + ': invocations differ from step 2');
    if (campaignTool.isQuickBound(w.id) && (f.boundSecondsPerInvocation !== w.boundSecondsPerInvocation ||
        f.aggregateBoundSeconds !== w.aggregateBoundSeconds)) {
      err('family-mismatch', w.id + ': bounds differ from step 2');
    }
    if (w.id.indexOf('QUICK-G-') === 0 && (typeof f.what !== 'string' || f.what.indexOf(input.quickSha) < 0)) {
      err('quick-sha', w.id + ': what does not carry the SHA-256 of generator-quick.json');
    }
  });

  m.families.forEach(function (f) {
    if (f.id.indexOf('VERIFY-') !== 0 || !Array.isArray(f.invocations)) return;
    if (f.locked !== false || f.invocations.some(function (inv) {
      return inv.label !== undefined || inv.allowExit1 !== undefined || lockedArgv.has(JSON.stringify(inv.argv));
    })) {
      err('verify-locked', f.id + ': a verification family holds a locked invocation');
    }
    if (f.invocations.length === 0) err('verify-empty', f.id + ': a verification family is empty');
    const quick = /^VERIFY-([GP])-(T\d{2}[a-c]?)$/.exec(f.id);
    const file = /^VERIFY-(T\d{2}[a-c]?)-(.+)$/.exec(f.id);
    if (quick !== null) {
      const src = byId.get('QUICK-' + quick[1] + '-' + quick[2]);
      if (src === undefined) err('verify-source', f.id + ': the quick family is missing');
      else if (src.cwd !== f.cwd || !sameJson(src.invocations.map(invKey), f.invocations.map(invKey)) ||
          src.conditional !== f.conditional || src.outputPattern !== f.outputPattern ||
          src.boundSecondsPerInvocation !== f.boundSecondsPerInvocation ||
          src.aggregateBoundSeconds !== f.aggregateBoundSeconds) {
        err('verify-copy', f.id + ': not an exact copy of ' + src.id);
      }
      return;
    }
    if (file === null) {
      err('verify-source', f.id + ': not a verification family name');
      return;
    }
    const src = byId.get(file[2]);
    if (src === undefined || src.locked !== false || src.task !== file[1] || /^(QUICK|VERIFY)-/.test(src.id)) {
      err('verify-source', f.id + ': ' + file[2] + ' is not a file-only family of ' + file[1]);
      return;
    }
    if (src.cwd !== f.cwd) err('verify-cwd', f.id + ': cwd differs from ' + src.id);
    if (src.conditional !== f.conditional) err('verify-conditional', f.id + ': conditional differs from ' + src.id);
    if (src.boundSecondsPerInvocation !== f.boundSecondsPerInvocation) {
      err('verify-bound', f.id + ': per-invocation bound differs from ' + src.id);
    }
    const kept = campaignTool.retained(src);
    if (f.invocations.length !== kept.length || !sameJson(kept.map(invKey), f.invocations.map(invKey))) {
      err('verify-copy', f.id + ': not the non-writer invocations of ' + src.id);
    }
  });

  m.families.forEach(function (f) {
    if (f.locked !== false || /^(QUICK|VERIFY)-/.test(f.id) || f.task === 'orchestrator' || !Array.isArray(f.invocations)) return;
    if (campaignTool.retained(f).length > 0 && !byId.has('VERIFY-' + f.task + '-' + f.id)) {
      err('verify-missing', f.id + ': no VERIFY-' + f.task + '-' + f.id);
    }
  });
  return errors;
}

const QUALIFY_OPTIONS = /^--(variant|level|jobs|json|markdown|quiet|merge)(=.*)?$/;
const HEX = function (n) { return new RegExp('^[0-9a-f]{' + n + '}$'); };

// The identity of qualification.json (T22a step 1): the fields and their shapes; the values are compared with
// the tree by check-identity.cjs (T22b), not here.
function checkQualificationIdentity(id) {
  const errors = [];
  const err = function (text) { errors.push({ code: 'qual-identity', text: text }); };
  if (!id || typeof id !== 'object') {
    err('identity is not an object');
    return errors;
  }
  if (!HEX(40).test(String(id.sourceBaseCommit))) err('sourceBaseCommit is not a 40-hex commit');
  const e = id.engine;
  if (!e || !HEX(16).test(String(e.sources)) || typeof e.commit !== 'string' || e.commit === '' ||
      typeof e.dirty !== 'boolean') {
    err('engine is not { sources (16 hex), commit, dirty }');
  }
  if (!HEX(64).test(String(id.qualifierHash))) err('qualifierHash is not 64 hex');
  const p = id.attemptPolicy;
  const sourceKeys = p && p.sources ? Object.keys(p.sources) : [];
  if (!p || p.function !== 'SG.digger.defaultMaxAttempts' || p.explicitMaxAttempts !== false ||
      !sameJson(sourceKeys, qualTool.POLICY_FILES) ||
      !sourceKeys.every(function (k) { return HEX(64).test(String(p.sources[k])); })) {
    err('attemptPolicy is not the size-default rule with the hashes of ' + qualTool.POLICY_FILES.join(', '));
  }
  if (!Number.isInteger(id.ratingVersion)) err('ratingVersion is not an integer');
  if (!sameJson(id.protocol, qualTool.PROTOCOL)) err('protocol is not { jobs: 4, earlyStop: true, quiet: true }');
  return errors;
}

// qualification.json (T22a): the manifest rules, the identity, the 135 cell families, Q-merge, Q-identity and
// Q-verify as the builder derives them from the MS18c record (so the bound rule is checked on every cell), the
// total, and the options of every tests/qualify.js invocation (the header of qualify.js).
function checkQualification(m, record) {
  const errors = checkManifest(m, { kind: 'qualification' });
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  if (!m || !Array.isArray(m.families)) return errors;
  checkQualificationIdentity(m.identity).forEach(function (e) { errors.push(e); });
  if (m.commandCeilingSeconds !== qualTool.CEILING) err('qual-mismatch', 'commandCeilingSeconds is not 540');
  const expected = qualTool.buildFamilies(record);
  if (expected.length !== qualTool.CELL_COUNT + 3) {
    err('qual-families', 'the record has ' + (expected.length - 3) + ' cells, not ' + qualTool.CELL_COUNT);
  }
  const ids = m.families.map(function (f) { return f && f.id; });
  if (m.families.length !== expected.length || !sameJson(ids, expected.map(function (w) { return w.id; }))) {
    err('qual-families', m.families.length + ' families, not the ' + expected.length + ' of the record, the merge, ' +
      'the identity check and the verification, in that order');
  } else {
    expected.forEach(function (w, i) {
      if (!sameJson(m.families[i], w)) err('qual-mismatch', w.id + ' differs from the builder\'s family');
    });
  }
  let total = 0;
  m.families.forEach(function (f) { if (f && isPosInt(f.aggregateBoundSeconds)) total += f.aggregateBoundSeconds; });
  if (m.totalBoundSeconds !== total) err('qual-mismatch', 'totalBoundSeconds ' + m.totalBoundSeconds + ' is not ' + total);
  m.families.forEach(function (f) {
    (f && Array.isArray(f.invocations) ? f.invocations : []).forEach(function (inv) {
      if (!Array.isArray(inv.argv) || inv.argv[0] !== 'tests/qualify.js') return;
      inv.argv.slice(1).forEach(function (a) {
        if (!QUALIFY_OPTIONS.test(a)) err('qual-option', f.id + ': ' + a + ' is not an option of the header of qualify.js');
      });
    });
  });
  return errors;
}

function seedLists(confirm, diagnostic) {
  const lists = [];
  Object.keys((confirm && confirm.kernels) || {}).forEach(function (k) {
    Object.keys(confirm.kernels[k]).forEach(function (c) { lists.push(['confirm ' + k + ' ' + c, confirm.kernels[k][c]]); });
  });
  Object.keys((diagnostic && diagnostic.cells) || {}).forEach(function (c) { lists.push(['diagnostic ' + c, diagnostic.cells[c]]); });
  return lists;
}

function checkSeeds(ctx) {
  const errors = [];
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  const rejected = derive.rejectionSet(ctx.qualification);
  const seen = new Map();
  seedLists(ctx.confirm, ctx.diagnostic).forEach(function (entry) {
    entry[1].forEach(function (s) {
      if (seen.has(s.seed)) err('seed-duplicate', 'seed ' + s.seed + ' in ' + entry[0] + ' and ' + seen.get(s.seed));
      else seen.set(s.seed, entry[0]);
      if (rejected.has(s.seed)) err('seed-in-R', 'seed ' + s.seed + ' in ' + entry[0] + ' is in the rejection set');
      if (s.seed === derive.ANALYSIS_ONLY_SEED) err('seed-1111', entry[0] + ' uses the analysis-only seed 1111');
    });
  });
  const again = derive.deriveAll(ctx.kernels, ctx.qualification);
  if (derive.toJson(ctx.confirm) !== derive.toJson(again.confirm)) err('seed-derivation', 'confirm-seeds differ from the derivation');
  if (derive.toJson(ctx.diagnostic) !== derive.toJson(again.diagnostic)) {
    err('seed-derivation', 'diagnostic-seeds differ from the derivation');
  }
  if (ctx.confirmText !== undefined && ctx.confirmText !== derive.toJson(again.confirm)) {
    err('seed-derivation', 'confirm-seeds.json is not byte-identical to the derivation');
  }
  if (ctx.diagnosticText !== undefined && ctx.diagnosticText !== derive.toJson(again.diagnostic)) {
    err('seed-derivation', 'diagnostic-seeds.json is not byte-identical to the derivation');
  }
  return errors;
}

function checkCorpus(ctx) {
  const errors = [];
  const err = function (code, text) { errors.push({ code: code, text: text }); };
  const c = ctx.corpus;
  const known = new Set(corpusTool.REGRESSION_KEYS);
  const inRecord = new Set();
  const seedsOf = new Set();
  ctx.qualification.cells.forEach(function (cell) {
    known.add(cell.variant + '/' + cell.level);
    inRecord.add(cell.variant + '/' + cell.level);
    cell.requests.forEach(function (r) { seedsOf.add(cell.variant + '/' + cell.level + ':' + r.seed); });
  });
  if (c.schema !== 'ig5-corpus-1' || c.shards !== corpusTool.SHARDS) err('corpus-shape', 'schema or shard count');
  if (c.count !== c.requests.length) err('corpus-count', 'count ' + c.count + ' is not ' + c.requests.length);
  const keys = new Set();
  c.requests.forEach(function (r) {
    if (keys.has(r.key)) err('corpus-duplicate', 'duplicate key ' + r.key);
    keys.add(r.key);
    if (r.key !== r.variant + '/' + r.level + ':' + r.seed) err('corpus-key', r.key + ' does not match its fields');
    if (!known.has(r.variant + '/' + r.level)) err('corpus-cell', r.key + ': cell not in the record or the regression keys');
    const claims = r.sources.some(function (s) { return ['p50', 'p95', 'hell1', 'analysis'].indexOf(s) >= 0; });
    if (claims && !(r.seed >= 1 && r.seed <= 21) && !seedsOf.has(r.key)) err('corpus-record', r.key + ' is not in the MS18c record');
    if (!Number.isInteger(r.shard) || r.shard < 1 || r.shard > corpusTool.SHARDS) err('corpus-shard', r.key + ': shard out of range');
  });
  for (let s = 1; s <= corpusTool.SHARDS; s++) {
    if (!c.requests.some(function (r) { return r.shard === s; })) err('shard-empty', 'shard ' + s + ' is empty');
  }
  if (derive.toJson(c) !== derive.toJson(corpusTool.build(ctx.qualification))) err('corpus-rebuild', 'corpus differs from its rebuild');
  if (ctx.corpusText !== undefined && ctx.corpusText !== derive.toJson(corpusTool.build(ctx.qualification))) {
    err('corpus-rebuild', 'corpus.json is not byte-identical to its rebuild');
  }
  return errors;
}

function checkAll(ctx) {
  const errors = [];
  if (!sameJson(ctx.kernels, EXPECTED_KERNELS)) errors.push({ code: 'kernels-mismatch', text: 'kernels.json differs from step 4' });
  const found = errors.concat(checkCorpus(ctx), checkSeeds(ctx), checkFoundation(ctx.foundation),
    checkCampaign(ctx.campaign, ctx.campaignInput));
  return ctx.qualificationManifest === undefined ? found : found.concat(checkQualification(ctx.qualificationManifest,
    ctx.qualification));
}

function readJson(file) {
  const text = fs.readFileSync(file, 'utf8');
  return { text: text, value: JSON.parse(text.replace(/^\uFEFF/, '')) };
}

function loadContext() {
  const confirm = readJson(path.join(MANIFESTS, 'confirm-seeds.json'));
  const diagnostic = readJson(path.join(MANIFESTS, 'diagnostic-seeds.json'));
  const corpus = readJson(path.join(MANIFESTS, 'corpus.json'));
  const qualFile = path.join(MANIFESTS, 'qualification.json');
  return {
    qualificationManifest: fs.existsSync(qualFile) ? readJson(qualFile).value : undefined,
    qualification: derive.readQualification(),
    kernels: readJson(path.join(MANIFESTS, 'kernels.json')).value,
    corpus: corpus.value, corpusText: corpus.text,
    confirm: confirm.value, confirmText: confirm.text,
    diagnostic: diagnostic.value, diagnosticText: diagnostic.text,
    foundation: readJson(path.join(MANIFESTS, 'foundation.json')).value,
    campaign: readJson(path.join(MANIFESTS, 'campaign.json')).value,
    campaignInput: campaignTool.loadInput()
  };
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function findFamily(m, id) {
  return m.families.find(function (f) { return f.id === id; });
}

function selftest() {
  const ctx = loadContext();
  const clean = checkAll(ctx);
  if (clean.length > 0) {
    console.log('selftest: the undamaged manifests are not clean');
    clean.forEach(function (e) { console.log('  ' + e.code + ': ' + e.text); });
    return 1;
  }
  const cases = [
    ['duplicate seed', 'seed-duplicate', function (c) {
      const cell = c.confirm.kernels.N1['sohei/nightmare'];
      cell[1].seed = cell[0].seed;
    }],
    ['seed from R', 'seed-in-R', function (c) { c.confirm.kernels.N2['jigsaw9/nightmare'][0].seed = 1597; }],
    ['confirmation seed 1111', 'seed-1111', function (c) { c.confirm.kernels.N1['sohei/nightmare'][0].seed = 1111; }],
    ['missing shard', 'shard-empty', function (c) {
      c.corpus.requests = c.corpus.requests.filter(function (r) { return r.shard !== 4; });
      c.corpus.count = c.corpus.requests.length;
    }],
    ['wrong threshold', 'kernels-mismatch', function (c) { c.kernels.kernels.N3.targets[0][1] = 1.15; }],
    ['placeholder', 'argv-placeholder', function (c) {
      const inv = c.foundation.families.find(function (f) { return f.id === 'F2'; }).invocations[0];
      inv.argv = inv.argv.map(function (a) { return a.indexOf('--shard=') === 0 ? '--shard=<k>/6' : a; });
    }],
    ['campaign placeholder', 'argv-placeholder', function (c) {
      const inv = findFamily(c.campaign, 'E0-T04').invocations[0];
      inv.argv = inv.argv.map(function (a) { return a.indexOf('--shard=') === 0 ? '--shard=<k>/6' : a; });
    }],
    ['campaign missing family', 'family-missing', function (c) {
      c.campaign.families = c.campaign.families.filter(function (f) { return f.id !== 'PIN-T04'; });
    }],
    ['conditional family without its condition', 'conditional-missing', function (c) {
      findFamily(c.campaign, 'KGATE-N1-ext').conditional = null;
    }],
    ['QUICK-G family with seven shards', 'quick-shards', function (c) { findFamily(c.campaign, 'QUICK-G-T04').invocations.pop(); }],
    ['WINDOW family with a third invocation', 'window-shape', function (c) {
      const f = findFamily(c.campaign, 'WINDOW-T04');
      f.invocations.push(clone(f.invocations[0]));
    }],
    ['verification family holding a locked invocation', 'verify-locked', function (c) {
      findFamily(c.campaign, 'VERIFY-T04-E0-T04-cmp').invocations.push(clone(findFamily(c.campaign, 'E0-T04').invocations[0]));
    }],
    ['empty verification family', 'verify-empty', function (c) { findFamily(c.campaign, 'VERIFY-T04-E0-T04-cmp').invocations = []; }],
    ['verification family with another cwd', 'verify-cwd', function (c) {
      findFamily(c.campaign, 'VERIFY-T04-H520-T04-merge').cwd = campaignTool.CWD_ROOT;
    }],
    ['locked argv naming no script', 'script-missing', function (c) {
      findFamily(c.campaign, 'E0-T04').invocations[0].argv[0] = campaignTool.P + 'record-missing.cjs';
    }]
  ];
  if (ctx.qualificationManifest !== undefined) {
    cases.push(['qualification without a cell family', 'qual-families', function (c) {
      c.qualificationManifest.families.splice(3, 1);
    }], ['qualification with a changed bound', 'qual-mismatch', function (c) {
      const f = findFamily(c.qualificationManifest, 'Q-classic9-nightmare');
      f.boundSecondsPerInvocation += 1;
      f.aggregateBoundSeconds += 1;
    }], ['qualification with an option outside the header', 'qual-option', function (c) {
      findFamily(c.qualificationManifest, 'Q-classic9-nightmare').invocations[0].argv.push('--no-early-stop');
    }], ['qualification without its identity', 'qual-identity', function (c) {
      delete c.qualificationManifest.identity.qualifierHash;
    }]);
  }
  let bad = 0;
  cases.forEach(function (entry) {
    const copy = clone(ctx);
    delete copy.corpusText;
    delete copy.confirmText;
    delete copy.diagnosticText;
    entry[2](copy);
    const found = checkAll(copy);
    const rejected = found.some(function (e) { return e.code === entry[1]; });
    console.log((rejected ? 'rejected: ' : 'NOT REJECTED: ') + entry[0]);
    if (!rejected) bad++;
  });
  if (bad > 0) return 1;
  console.log('selftest ok');
  return 0;
}

function main(argv) {
  if (argv.indexOf('--selftest') >= 0) return selftest();
  const errors = checkAll(loadContext());
  if (errors.length > 0) {
    errors.forEach(function (e) { console.log(e.code + ': ' + e.text); });
    return 1;
  }
  console.log('manifests ok');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { checkManifest, checkFoundation, checkCampaign, checkQualification, checkAll, expectedFoundation, EXPECTED_KERNELS };
