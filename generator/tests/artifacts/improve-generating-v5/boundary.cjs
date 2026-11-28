'use strict';

/*
 * Boundary mode of the improve-generating harness (plan 4.1 E0, 4.2 `boundary`, T-1, T-3, TD-2): proves that the
 * published record of a changed bounded finder equals the reference's when the parent budget fails at a check
 * ordinal, and at the local caps, for a finite, frozen list of cases. One arm is a set of child processes
 * (lib/boundary-child.cjs); the arms run side by side. It takes real time: run it only through the lock helper and
 * an approved manifest family (`--validate` reads files only).
 *
 *   node boundary.cjs --prepare --reference=<commit>
 *   node boundary.cjs --validate
 *   node boundary.cjs --families=<fish,leftovers,als,chain|all> --reference=<commit> [--candidate-patch=<module>]
 *        --out=<file.json> [--shards=<n>]
 *
 * `--prepare` writes manifests/boundary-positions.json, manifests/boundary-cases.json and
 * evidence/T03a/projection.json. The comparison checks the digests of the two frozen files, runs the cases on the
 * reference and on the working tree (with the patch module applied in memory when given), compares every record
 * (never a site ID) and prints `BOUNDARY EQUAL <cases> cases` (exit 0) or the differing cases and `BOUNDARY DIFFER
 * <d> of <cases> cases` (exit 1). Any other failure of the command itself exits 2, except the two preparation
 * stops (exit 1).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const childProcess = require('child_process');
const positionsLib = require('./lib/positions.cjs');
const instrumentation = require('./lib/instrument.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const CHILD = path.join(__dirname, 'lib', 'boundary-child.cjs');
const POSITIONS_FILE = path.join(__dirname, 'manifests', 'boundary-positions.json');
const CASES_FILE = path.join(__dirname, 'manifests', 'boundary-cases.json');
const PROJECTION_FILE = path.join(__dirname, 'evidence', 'T03a', 'projection.json');
const CASES_SCHEMA = 'ig5-boundary-cases-1';
const PROJECTION_SCHEMA = 'ig5-boundary-projection-1';
const RESULT_SCHEMA = 'ig5-boundary-result-1';
const REQUESTS = ['classic9/nightmare:1', 'diagonalX/nightmare:2', 'jigsaw9/master:21', 'killer/hard:3',
  'greaterThan/hard:13', 'samurai/easy:5'];
const FIXED = [
  { positionId: 'als.m16-all3', family: 'als', measured: 'alsXz', primer: null },
  { positionId: 'als.m16-two', family: 'als', measured: 'alsPatterns.enumerate', primer: null },
  { positionId: 'als.sdc-base', family: 'als', measured: 'sueDeCoq', primer: null },
  { positionId: 'als.samurai-blank', family: 'als', measured: 'sueDeCoq', primer: null },
  { positionId: 'chain.c4-blank.fresh', family: 'chain', measured: 'forcingChainLong', primer: null },
  { positionId: 'chain.c4-blank.primed', family: 'chain', measured: 'forcingChainLong', primer: 'forcingChain' }
];
const CALL_SITES = ['chain.construct.entry', 'chain.adjacency.units', 'chain.grouped.root', 'als.enum',
  'als.xz.pre', 'als.checkpoint', 'fish.entry', 'left.entry'];
const PHASE_SITES = ['als.checkpoint', 'als.xz.pre', 'als.xz.post', 'als.sdc.post', 'chain.construct.geometry',
  'chain.grouped.entry', 'chain.fallback'];
const CADENCE_LIMITS = [255, 256, 257];
const REQUIRED_CASES = [
  { caseId: 'als.m16-all3.work.49999', capHit: 'work' },
  { caseId: 'als.m16-all3.work.50000', capHit: 'work' },
  { caseId: 'als.m16-all3.work.50001', capHit: 'work' },
  { caseId: 'als.m16-two.records.4095', capHit: 'records' },
  { caseId: 'als.m16-two.records.4096', capHit: 'records' },
  { caseId: 'als.m16-two.records.4097', capHit: 'records' }
];
const KNOWN_BAD_CASE = 'chain.c4-blank.primed.sticky.k3';
const CAP_MODES = ['work', 'records', 'groups'];
const CAP_KEY = { work: 'w', records: 'r', groups: 'g' };
const FIELDS = ['outcome', 'finding', 'error', 'observers', 'work', 'capHit', 'records', 'complete', 'transcript'];
const PROJECTION_MARGIN = 1.1;
const SHARDS = 6;
const SHOWN_DIFFERENCES = 60;
const CHUNK = 32;
const USAGE = 'usage: node boundary.cjs --prepare --reference=<commit> | --validate | ' +
  '--families=<fish,leftovers,als,chain|all> --reference=<commit> [--candidate-patch=<module>] ' +
  '--out=<file.json> [--shards=<n>]';

function sha(textOrBuffer) {
  return crypto.createHash('sha256').update(textOrBuffer).digest('hex');
}

// ---- writer ----

function isScalar(value) {
  return value === null || typeof value !== 'object';
}

function wrapScalars(list, pad) {
  const items = list.map((x) => JSON.stringify(x));
  const one = '[' + items.join(', ') + ']';
  if (one.length + pad.length <= 100) return one;
  const inner = pad + '  ';
  const lines = [];
  let line = '';
  for (const item of items) {
    if (line !== '' && inner.length + line.length + item.length + 2 > 100) {
      lines.push(line);
      line = item;
    } else {
      line = line === '' ? item : line + ', ' + item;
    }
  }
  lines.push(line);
  return '[\n' + lines.map((l, i) => inner + l + (i < lines.length - 1 ? ',' : '')).join('\n') + '\n' + pad + ']';
}

function inlineOf(value) {
  if (isScalar(value)) return JSON.stringify(value);
  if (Array.isArray(value)) {
    if (!value.every(isScalar) || value.length > 16) return null;
    return '[' + value.map((x) => JSON.stringify(x)).join(', ') + ']';
  }
  const parts = [];
  for (const key of Object.keys(value)) {
    const inner = inlineOf(value[key]);
    if (inner === null) return null;
    parts.push(JSON.stringify(key) + ': ' + inner);
  }
  return parts.length === 0 ? '{}' : '{ ' + parts.join(', ') + ' }';
}

// JSON text (LF) with arrays of scalars wrapped at 100 columns and short objects (at most 240 columns) on one line,
// so that large files stay readable and no line grows without bound.
function formatJson(value, pad) {
  const outer = pad === undefined ? '' : pad;
  const inner = outer + '  ';
  if (isScalar(value)) return JSON.stringify(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    if (value.every(isScalar)) return wrapScalars(value, outer);
    return '[\n' + value.map((v) => inner + formatJson(v, inner)).join(',\n') + '\n' + outer + ']';
  }
  const keys = Object.keys(value);
  if (keys.length === 0) return '{}';
  const flat = inlineOf(value);
  if (flat !== null && flat.length + outer.length <= 240) return flat;
  return '{\n' + keys.map((k) => inner + JSON.stringify(k) + ': ' + formatJson(value[k], inner)).join(',\n') +
    '\n' + outer + '}';
}

// The bytes of a harness JSON file: UTF-8 without BOM, CRLF line ends, one final CRLF.
function jsonBytes(value) {
  return Buffer.from(formatJson(value).replace(/\n/g, '\r\n') + '\r\n', 'utf8');
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const bytes = jsonBytes(value);
  fs.writeFileSync(file, bytes);
  return bytes;
}

// ---- cases ----

function paramText(mode, param) {
  if (mode === 'free') return null;
  const key = Object.keys(param)[0];
  return key === 'k' ? 'k' + param.k : String(param[key]);
}

function caseIdOf(positionId, mode, param) {
  const t = paramText(mode, param);
  return t === null ? positionId + '.' + mode : positionId + '.' + mode + '.' + t;
}

function makeCase(positionId, mode, param, required) {
  return {
    caseId: caseIdOf(positionId, mode, param), positionId, mode, param, required: required === true,
    reference: { outcome: null, capHit: null, work: null }
  };
}

function isCapCase(c) {
  return CAP_MODES.indexOf(c.mode) !== -1;
}

function capLimit(c) {
  return c.param[CAP_KEY[c.mode]];
}

// The finite list of cases of positions with their `free` runs (T03a step 2). `additionals[positionId]` is the
// number of additional nodes of the grouped graph that the free run of a chain position published. Every injection
// is placed by the reference's check ordinal; the reference field of a case is filled by the preparation only for
// the free and the cap cases.
function buildCases(list, additionals) {
  const required = new Set(REQUIRED_CASES.map((r) => r.caseId));
  const out = [];
  for (const position of list) {
    const id = position.positionId;
    const checks = position.free.checks;
    const K = checks.length;
    const W = position.free.work;
    const add = (mode, param) => {
      const made = makeCase(id, mode, param, false);
      made.required = required.has(made.caseId);
      out.push(made);
    };
    add('free', {});
    for (let k = 1; k <= K; k++) add('sticky', { k });
    for (let k = 1; k <= K; k++) add('transient', { k });
    for (const site of CALL_SITES) {
      const first = checks.find((c) => c.siteId === site);
      if (first === undefined) continue;
      add('cancel.' + site, { k: first.ordinal });
      add('error.' + site, { k: first.ordinal });
    }
    const mid = Math.ceil(K / 2);
    add('cancel.mid', { k: mid });
    add('error.mid', { k: mid });

    const limits = new Set(CADENCE_LIMITS);
    if (typeof W === 'number') [W - 1, W, W + 1].forEach((w) => limits.add(w));
    for (const c of checks) {
      if (PHASE_SITES.indexOf(c.siteId) !== -1 && typeof c.position === 'number') {
        [c.position - 1, c.position, c.position + 1].forEach((w) => limits.add(w));
      }
    }
    if (id === 'als.m16-all3') [49999, 50000, 50001].forEach((w) => limits.add(w));
    Array.from(limits).filter((w) => Number.isInteger(w) && w >= 0).sort((a, b) => a - b)
      .forEach((w) => add('work', { w }));
    if (id === 'als.m16-two') [4095, 4096, 4097].forEach((r) => add('records', { r }));
    const G = additionals === undefined || additionals === null ? null : additionals[id];
    if (position.family === 'chain' && Number.isInteger(G) && G >= 1) {
      [G - 1, G, G + 1].forEach((g) => add('groups', { g }));
    }
  }
  return out;
}

// ---- validation ----

function isHex(value, length) {
  return typeof value === 'string' && new RegExp('^[0-9a-f]{' + length + '}$').test(value);
}

function keysProblem(value, where, keys) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return where + ': must be an object';
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) return where + '.' + key + ': is missing';
  }
  for (const key of Object.keys(value)) {
    if (keys.indexOf(key) === -1) return where + '.' + key + ': is not a field of the schema';
  }
  return null;
}

function paramProblem(c, where) {
  const mode = c.mode;
  let key = null;
  if (c.param === null || typeof c.param !== 'object' || Array.isArray(c.param)) {
    return where + '.param: must be an object';
  }
  if (mode === 'free') return Object.keys(c.param).length === 0 ? null : where + '.param: must be {} for free';
  if (mode === 'sticky' || mode === 'transient' || /^(cancel|error)\.[a-z.]+$/.test(mode)) key = 'k';
  else if (CAP_MODES.indexOf(mode) !== -1) key = CAP_KEY[mode];
  else return where + '.mode: unknown mode ' + String(mode);
  const problem = keysProblem(c.param, where + '.param', [key]);
  if (problem !== null) return problem;
  const min = key === 'k' ? 1 : 0;
  if (!Number.isInteger(c.param[key]) || c.param[key] < min) {
    return where + '.param.' + key + ': must be an integer of at least ' + min;
  }
  return null;
}

// The problems (an array of texts, empty when the set is valid) of a frozen set: the parsed positions file, cases
// file and projection, and, when given, the bytes of the two files (`positionsBytes`, `casesBytes`) whose SHA-256
// values the other files must hold.
function validateBoundary(set) {
  const problems = [];
  try {
    positionsLib.validatePositionsFile(set.positions);
  } catch (err) {
    return ['positions: ' + err.message];
  }
  const list = set.positions.positions;
  const casesFile = set.cases;
  let problem = keysProblem(casesFile, 'cases file', ['schema', 'reference', 'positionsSha256', 'cases']);
  if (problem !== null) return problems.concat([problem]);
  if (casesFile.schema !== CASES_SCHEMA) problems.push('cases file.schema: must be ' + CASES_SCHEMA);
  if (casesFile.reference !== set.positions.reference) {
    problems.push('cases file.reference: must equal the reference of the positions');
  }
  if (!isHex(casesFile.positionsSha256, 64)) problems.push('cases file.positionsSha256: must be lowercase hex');
  if (!Array.isArray(casesFile.cases)) return problems.concat(['cases file.cases: must be an array']);

  const byId = new Map(list.map((p) => [p.positionId, p]));
  const seen = new Set();
  const byPosition = new Map();
  casesFile.cases.forEach((c, i) => {
    const where = 'cases[' + i + ']';
    const bad = keysProblem(c, where, ['caseId', 'positionId', 'mode', 'param', 'required', 'reference']);
    if (bad !== null) {
      problems.push(bad);
      return;
    }
    if (!byId.has(c.positionId)) problems.push(where + '.positionId: no such position ' + String(c.positionId));
    const paramBad = typeof c.mode !== 'string' ? where + '.mode: must be a string' : paramProblem(c, where);
    if (paramBad !== null) {
      problems.push(paramBad);
      return;
    }
    if (c.caseId !== caseIdOf(c.positionId, c.mode, c.param)) {
      problems.push(where + '.caseId: must be ' + caseIdOf(c.positionId, c.mode, c.param));
    }
    if (seen.has(c.caseId)) problems.push(where + '.caseId: is a duplicate');
    seen.add(c.caseId);
    if (typeof c.required !== 'boolean') problems.push(where + '.required: must be a boolean');
    const refBad = keysProblem(c.reference, where + '.reference', ['outcome', 'capHit', 'work']);
    if (refBad !== null) {
      problems.push(refBad);
    } else {
      const r = c.reference;
      if (r.outcome !== null && typeof r.outcome !== 'string') problems.push(where + '.reference.outcome: bad');
      if ([null, 'work', 'records', 'nodes'].indexOf(r.capHit) === -1) problems.push(where + '.reference.capHit: bad');
      if (r.work !== null && !Number.isInteger(r.work)) problems.push(where + '.reference.work: bad');
    }
    if (!byPosition.has(c.positionId)) byPosition.set(c.positionId, []);
    byPosition.get(c.positionId).push(c);
  });

  for (const family of positionsLib.FAMILIES) {
    if (!list.some((p) => p.family === family && p.kind === 'captured')) {
      problems.push('no captured position of the family ' + family);
    }
    if (!list.some((p) => p.family === family && byPosition.has(p.positionId))) {
      problems.push('no case of the family ' + family);
    }
  }
  for (const id of positionsLib.RECIPES) {
    if (!list.some((p) => p.positionId === id && p.kind === 'fixed' && p.recipe === id)) {
      problems.push('the fixed position ' + id + ' is missing');
    }
  }
  const ids = new Map(casesFile.cases.map((c) => [c.caseId, c]));
  for (const need of REQUIRED_CASES) {
    const c = ids.get(need.caseId);
    if (c === undefined) problems.push('the required case ' + need.caseId + ' is missing');
    else if (c.required !== true) problems.push('the case ' + need.caseId + ' must be required');
    else if (c.reference === null || c.reference.capHit !== need.capHit) {
      problems.push('the required case ' + need.caseId + ' must have capHit ' + need.capHit);
    }
  }
  if (!ids.has(KNOWN_BAD_CASE)) problems.push('the known-bad case ' + KNOWN_BAD_CASE + ' is missing');
  for (const p of list) {
    const mine = byPosition.get(p.positionId) || [];
    for (const mode of ['sticky', 'transient']) {
      const ks = mine.filter((c) => c.mode === mode).map((c) => c.param.k).sort((a, b) => a - b);
      const complete = ks.length === p.free.checks.length && ks.every((k, i) => k === i + 1);
      if (!complete) problems.push('the ' + mode + ' cases of ' + p.positionId + ' must be k = 1 to ' + p.free.checks.length);
    }
    if (!mine.some((c) => c.mode === 'free')) problems.push('the free case of ' + p.positionId + ' is missing');
  }

  const projection = set.projection;
  problem = keysProblem(projection, 'projection', ['schema', 'reference', 'positionsSha256', 'casesSha256', 'cases',
    'required', 'unreachable', 'projectedSeconds']);
  if (problem !== null) return problems.concat([problem]);
  if (projection.schema !== PROJECTION_SCHEMA) problems.push('projection.schema: must be ' + PROJECTION_SCHEMA);
  if (projection.reference !== set.positions.reference) problems.push('projection.reference: must equal the positions');
  if (projection.cases !== casesFile.cases.length) problems.push('projection.cases: must be ' + casesFile.cases.length);
  const requiredCount = casesFile.cases.filter((c) => c.required === true).length;
  if (projection.required !== requiredCount) problems.push('projection.required: must be ' + requiredCount);
  if (!Array.isArray(projection.unreachable) || !projection.unreachable.every((x) => typeof x === 'string')) {
    problems.push('projection.unreachable: must be an array of case ids');
  }
  if (typeof projection.projectedSeconds !== 'number' || !(projection.projectedSeconds >= 0)) {
    problems.push('projection.projectedSeconds: must be a number of at least 0');
  }
  if (projection.positionsSha256 !== casesFile.positionsSha256) {
    problems.push('projection.positionsSha256: must equal the one of the cases file');
  }
  if (set.positionsBytes !== undefined && sha(set.positionsBytes) !== projection.positionsSha256) {
    problems.push('positionsSha256 differs from the SHA-256 of the positions file');
  }
  if (set.casesBytes !== undefined && sha(set.casesBytes) !== projection.casesSha256) {
    problems.push('casesSha256 differs from the SHA-256 of the cases file');
  }
  if (!isHex(projection.casesSha256, 64)) problems.push('projection.casesSha256: must be lowercase hex');
  return problems;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function readFrozen() {
  const positionsBytes = fs.readFileSync(POSITIONS_FILE);
  const casesBytes = fs.readFileSync(CASES_FILE);
  return {
    positionsBytes, casesBytes,
    positions: readJson(POSITIONS_FILE), cases: readJson(CASES_FILE), projection: readJson(PROJECTION_FILE)
  };
}

// ---- records ----

function clip(text) {
  return text.length > 150 ? text.slice(0, 147) + '...' : text;
}

function transcriptDifference(a, b) {
  if (a.count === b.count && a.sha === b.sha) return null;
  const heads = Math.min(a.head.length, b.head.length);
  for (let i = 0; i < heads; i++) {
    if (a.head[i] !== b.head[i]) {
      return 'transcript: check ' + (i + 1) + ' is ' + a.head[i] + ' in the reference, ' + b.head[i] + ' in the candidate';
    }
  }
  const chunks = Math.min(a.chunks.length, b.chunks.length);
  for (let i = 0; i < chunks; i++) {
    if (a.chunks[i] !== b.chunks[i]) {
      return 'transcript: checks ' + (i * CHUNK + 1) + ' to ' + (i + 1) * CHUNK + ' differ (reference ' + a.count +
        ' checks, candidate ' + b.count + ')';
    }
  }
  return 'transcript: reference ' + a.count + ' checks ending ' + a.tail.join(' ') + ', candidate ' + b.count +
    ' checks ending ' + b.tail.join(' ');
}

// The first difference between the records of one case of the two arms, or null. Site IDs are not in a record.
function recordDifference(a, b) {
  if (a.failure !== null && a.failure !== undefined) return 'case failure in the reference arm: ' + a.failure;
  if (b.failure !== null && b.failure !== undefined) return 'case failure in the candidate arm: ' + b.failure;
  for (const field of FIELDS) {
    if (field === 'transcript') {
      const d = transcriptDifference(a.transcript, b.transcript);
      if (d !== null) return d;
      continue;
    }
    const x = instrumentation.canonicalJson(a[field]);
    const y = instrumentation.canonicalJson(b[field]);
    if (x !== y) return field + ': reference ' + clip(x) + ', candidate ' + clip(y);
  }
  return null;
}

// ---- children ----

function runChild(args, input) {
  return new Promise((resolve, reject) => {
    const child = childProcess.spawn(process.execPath, [CHILD].concat(args), {
      cwd: REPO, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe']
    });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code !== 0) {
        reject(new Error('a boundary child ended with ' + (signal !== null ? 'signal ' + signal : 'exit ' + code) +
          ': ' + Buffer.concat(err).toString('utf8').trim()));
      } else {
        resolve(Buffer.concat(out).toString('utf8'));
      }
    });
    if (input !== undefined) {
      child.stdin.on('error', () => {});
      child.stdin.end(input);
    }
  });
}

function jsonLines(text) {
  return text.split('\n').filter((row) => row.trim() !== '').map((row) => JSON.parse(row));
}

// Splits the positions that have cases into at most `n` groups of near equal weight (cases times checks).
function shardsOf(list, cases, n) {
  const count = new Map();
  for (const c of cases) count.set(c.positionId, (count.get(c.positionId) || 0) + 1);
  const items = list.filter((p) => count.has(p.positionId)).map((p) => ({
    id: p.positionId, weight: count.get(p.positionId) * Math.max(1, p.free.checks.length)
  }));
  items.sort((a, b) => b.weight - a.weight || (a.id < b.id ? -1 : 1));
  const shards = [];
  for (let i = 0; i < Math.min(n, items.length); i++) shards.push({ ids: [], weight: 0 });
  for (const item of items) {
    let lightest = shards[0];
    for (const s of shards) if (s.weight < lightest.weight) lightest = s;
    lightest.ids.push(item.id);
    lightest.weight += item.weight;
  }
  return shards.filter((s) => s.ids.length > 0).map((s) => s.ids);
}

// Runs `cases` of `list` on `source` in shards (one child each, side by side); the records by case id and the
// identity of the source. The shards pass their positions and cases on standard input.
async function runArm(source, list, cases, patch, shards) {
  const groups = shardsOf(list, cases, shards);
  const texts = await Promise.all(groups.map((ids) => {
    const wanted = new Set(ids);
    const input = JSON.stringify({
      positions: list.filter((p) => wanted.has(p.positionId)),
      cases: cases.filter((c) => wanted.has(c.positionId))
    });
    const args = ['--source=' + source, '--stdin'];
    if (patch !== null) args.push('--patch=' + patch);
    return runChild(args, input);
  }));
  const records = new Map();
  let identity = null;
  for (const text of texts) {
    for (const line of jsonLines(text)) {
      if (line.identity !== undefined) {
        if (identity !== null && identity.combined !== line.identity.combined) {
          throw new Error('the shards of one arm loaded different sources');
        }
        identity = line.identity;
      } else {
        records.set(line.caseId, line);
      }
    }
  }
  return { identity, records };
}

function resolveReference(ref) {
  if (typeof ref !== 'string' || ref === '' || ref[0] === '-' || !/^[0-9A-Za-z._\/~^@{}:-]+$/.test(ref)) {
    throw new Error('bad reference: ' + String(ref));
  }
  const full = childProcess.execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], {
    cwd: REPO, encoding: 'utf8'
  }).trim();
  if (!/^[0-9a-f]{40}$/.test(full)) throw new Error('the reference does not resolve to a commit: ' + ref);
  return full;
}

function say(text) {
  process.stdout.write(text + '\n');
}

// ---- preparation ----

async function prepare(opts) {
  const full = resolveReference(opts.reference);
  const captures = await Promise.all(REQUESTS.map(async (request) => {
    const lines = jsonLines(await runChild(['--source=' + full, '--capture=' + request]));
    if (lines.length !== 1) throw new Error('the capture of ' + request + ' printed ' + lines.length + ' lines');
    return lines[0];
  }));
  const draft = [];
  for (const captured of captures) {
    const names = positionsLib.FAMILIES.map((f) => f + ' ' + captured.positions.filter((p) => p.family === f).length);
    say('captured ' + captured.request.variant + '/' + captured.request.level + ':' + captured.request.seed + ': ' +
      names.join(', ') + (captured.overridden ? ' (level enabled in memory)' : ''));
    captured.positions.forEach((p) => draft.push(p));
  }
  for (const def of FIXED) {
    draft.push({
      positionId: def.positionId, family: def.family, kind: 'fixed', request: null, recipe: def.positionId,
      model: null, candidates: null, value: null, primer: def.primer, measured: def.measured, free: null
    });
  }
  positionsLib.validatePositionsFile({ schema: positionsLib.SCHEMA, reference: full, positions: draft },
    { draft: true });
  for (const family of positionsLib.FAMILIES) {
    if (!draft.some((p) => p.family === family && p.kind === 'captured')) {
      say('no captured position of the family ' + family);
      return 1;
    }
  }

  const freeLines = jsonLines(await runChild(['--source=' + full, '--free', '--stdin'],
    JSON.stringify({ positions: draft })));
  const freeOf = new Map(freeLines.map((line) => [line.positionId, line]));
  if (freeOf.size !== draft.length) throw new Error('the free runs gave ' + freeOf.size + ' of ' + draft.length +
    ' positions');
  const differing = draft.filter((p) => freeOf.get(p.positionId).adapterEqual === false);
  if (differing.length > 0) {
    differing.forEach((p) => say('adapter differs from the finder: ' + p.positionId));
    return 1;
  }
  const additionals = {};
  const seconds = {};
  for (const p of draft) {
    const line = freeOf.get(p.positionId);
    p.free = line.free;
    additionals[p.positionId] = line.additional;
    seconds[p.positionId] = line.seconds;
    say('free ' + p.positionId + ': ' + p.free.checks.length + ' checks, work ' + p.free.work + ', ' + p.free.outcome +
      ', ' + line.seconds.toFixed(3) + ' s');
  }
  const list = draft;

  let cases = buildCases(list, additionals);
  const capCases = cases.filter(isCapCase);
  const capArm = await runArm(full, list, capCases, null, SHARDS);
  const free = new Map(list.map((p) => [p.positionId, p.free]));
  const unreachable = [];
  const kept = [];
  for (const c of cases) {
    if (c.mode === 'free') {
      const f = free.get(c.positionId);
      c.reference = { outcome: f.outcome, capHit: f.capHit, work: f.work };
      kept.push(c);
      continue;
    }
    if (!isCapCase(c)) {
      kept.push(c);
      continue;
    }
    const record = capArm.records.get(c.caseId);
    if (record === undefined) throw new Error('the reference gave no record of ' + c.caseId);
    if (record.failure !== null || record.error !== null) {
      throw new Error('the reference run of ' + c.caseId + ' failed: ' +
        (record.failure !== null ? record.failure : record.error.code + ' ' + record.error.message));
    }
    c.reference = { outcome: record.outcome, capHit: record.capHit, work: record.work };
    kept.push(c);
  }
  for (const need of REQUIRED_CASES) {
    const c = kept.find((x) => x.caseId === need.caseId);
    if (c === undefined || c.reference.capHit !== need.capHit) {
      say('required case not reached: ' + need.caseId);
      return 1;
    }
  }
  cases = kept.filter((c) => {
    if (c.required || !isCapCase(c) || c.reference.capHit !== null) return true;
    const W = free.get(c.positionId).work;
    if (typeof W === 'number' && capLimit(c) > W + 1) {
      unreachable.push(c.caseId);
      return false;
    }
    return true;
  });

  let projected = 0;
  for (const p of list) projected += seconds[p.positionId] * cases.filter((c) => c.positionId === p.positionId).length;
  projected = Math.round(projected * 2 * PROJECTION_MARGIN * 1000) / 1000;

  const positionsBytes = writeJson(POSITIONS_FILE, { schema: positionsLib.SCHEMA, reference: full, positions: list });
  const positionsSha256 = sha(positionsBytes);
  const casesBytes = writeJson(CASES_FILE, {
    schema: CASES_SCHEMA, reference: full, positionsSha256, cases
  });
  const casesSha256 = sha(casesBytes);
  writeJson(PROJECTION_FILE, {
    schema: PROJECTION_SCHEMA, reference: full, positionsSha256, casesSha256, cases: cases.length,
    required: cases.filter((c) => c.required).length, unreachable, projectedSeconds: projected
  });
  say('prepared ' + list.length + ' positions, ' + cases.length + ' cases (' + REQUIRED_CASES.length +
    ' required, ' + unreachable.length + ' unreachable dropped), projected ' + projected + ' s');
  say('positionsSha256 ' + positionsSha256);
  say('casesSha256 ' + casesSha256);
  return 0;
}

// ---- validation command ----

function validateCommand() {
  const set = readFrozen();
  const problems = validateBoundary(set);
  if (problems.length > 0) {
    problems.forEach((p) => say(p));
    return 1;
  }
  say('cases ok ' + set.cases.cases.length);
  return 0;
}

// ---- comparison ----

function parseArgs(argv) {
  const known = ['reference', 'families', 'candidate-patch', 'out', 'shards'];
  const opts = { prepare: false, validate: false };
  for (const arg of argv) {
    if (arg === '--prepare' || arg === '--validate') {
      opts[arg.slice(2)] = true;
      continue;
    }
    const m = /^--([a-z-]+)=(.+)$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw new Error('bad argument: ' + arg + '\n' + USAGE);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw new Error('repeated argument: --' + m[1]);
    opts[m[1]] = m[2];
  }
  if (opts.prepare && opts.validate) throw new Error('give --prepare or --validate, not both\n' + USAGE);
  if (opts.validate) {
    if (Object.keys(opts).length !== 2) throw new Error('--validate takes no other argument\n' + USAGE);
    return opts;
  }
  if (opts.prepare) {
    if (opts.reference === undefined || Object.keys(opts).length !== 3) {
      throw new Error('--prepare takes only --reference\n' + USAGE);
    }
    return opts;
  }
  for (const name of ['families', 'reference', 'out']) {
    if (opts[name] === undefined) throw new Error('--' + name + ' is required\n' + USAGE);
  }
  const families = opts.families === 'all' ? positionsLib.FAMILIES.slice() : opts.families.split(',');
  for (const f of families) {
    if (positionsLib.FAMILIES.indexOf(f) === -1) throw new Error('unknown family: ' + f + '\n' + USAGE);
  }
  if (new Set(families).size !== families.length) throw new Error('repeated family\n' + USAGE);
  opts.familyList = families;
  opts.shardCount = SHARDS;
  if (opts.shards !== undefined) {
    if (!/^[1-9]\d*$/.test(opts.shards)) throw new Error('--shards must be a whole number\n' + USAGE);
    opts.shardCount = Number(opts.shards);
  }
  if (fs.existsSync(path.resolve(opts.out))) throw new Error('--out exists: ' + opts.out);
  return opts;
}

async function compare(opts) {
  const set = readFrozen();
  const problems = validateBoundary(set);
  if (problems.length > 0) throw new Error('the frozen list is not valid: ' + problems[0]);
  const full = resolveReference(opts.reference);
  if (full !== set.positions.reference) {
    throw new Error('the frozen list was prepared at ' + set.positions.reference + ', not at ' + full);
  }
  const list = set.positions.positions.filter((p) => opts.familyList.indexOf(p.family) !== -1);
  const wanted = new Set(list.map((p) => p.positionId));
  const cases = set.cases.cases.filter((c) => wanted.has(c.positionId));
  const patch = opts['candidate-patch'] === undefined ? null : path.resolve(opts['candidate-patch']);
  const [a, b] = await Promise.all([
    runArm(full, list, cases, null, opts.shardCount),
    runArm('tree', list, cases, patch, opts.shardCount)
  ]);

  const differences = [];
  const digestA = crypto.createHash('sha256');
  const digestB = crypto.createHash('sha256');
  for (const c of cases) {
    const ra = a.records.get(c.caseId);
    const rb = b.records.get(c.caseId);
    if (ra === undefined || rb === undefined) {
      differences.push({ caseId: c.caseId, difference: 'no record in the ' + (ra === undefined ? 'reference' : 'candidate') +
        ' arm' });
      continue;
    }
    digestA.update(instrumentation.canonicalJson(ra) + '\n');
    digestB.update(instrumentation.canonicalJson(rb) + '\n');
    const d = recordDifference(ra, rb);
    if (d !== null) differences.push({ caseId: c.caseId, difference: d });
  }
  const result = {
    schema: RESULT_SCHEMA,
    reference: full,
    candidate: { source: 'tree', patch: opts['candidate-patch'] === undefined ? null : opts['candidate-patch'] },
    families: opts.familyList,
    positionsSha256: set.projection.positionsSha256,
    casesSha256: set.projection.casesSha256,
    cases: cases.length,
    differing: differences.length,
    equal: differences.length === 0,
    identities: { reference: a.identity, candidate: b.identity },
    digests: { reference: digestA.digest('hex'), candidate: digestB.digest('hex') },
    differences
  };
  writeJson(path.resolve(opts.out), result);

  if (differences.length === 0) {
    say('BOUNDARY EQUAL ' + cases.length + ' cases');
    return 0;
  }
  const ordered = differences.slice().sort((x, y) => (y.caseId === KNOWN_BAD_CASE) - (x.caseId === KNOWN_BAD_CASE));
  ordered.slice(0, SHOWN_DIFFERENCES).forEach((d) => say(d.caseId + ': ' + d.difference));
  if (differences.length > SHOWN_DIFFERENCES) {
    say('... ' + (differences.length - SHOWN_DIFFERENCES) + ' more (all in ' + opts.out + ')');
  }
  say('BOUNDARY DIFFER ' + differences.length + ' of ' + cases.length + ' cases');
  return 1;
}

async function main(argv) {
  const opts = parseArgs(argv);
  if (opts.validate) return validateCommand();
  if (opts.prepare) return prepare(opts);
  return compare(opts);
}

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }, (err) => {
    process.stderr.write('boundary failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 2;
  });
}

module.exports = {
  buildCases, validateBoundary, formatJson, jsonBytes, writeJson, caseIdOf, recordDifference, shardsOf, parseArgs,
  REQUIRED_CASES, KNOWN_BAD_CASE, FIXED, CASES_SCHEMA, PROJECTION_SCHEMA
};
