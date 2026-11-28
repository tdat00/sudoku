'use strict';

/*
 * One arm of the boundary mode (plan 4.1 E0, 4.2 `boundary`, T-1, T-3): loads the engine of one source with the
 * probes of probes.cjs, rebuilds positions (lib/positions.cjs) and runs bounded finder calls with a parent budget
 * that fails on purpose at a given check ordinal. Started by boundary.cjs, which compares the two arms.
 *
 *   node boundary-child.cjs --source=tree|<commit> --capture=<variant/level>:<seed>
 *   node boundary-child.cjs --source=<s> --free (--positions=<file> | --stdin) [--only=<ids>]
 *   node boundary-child.cjs --source=<s> (--positions=<file> --cases=<file> | --stdin) [--only=<ids>]
 *        [--families=<list>] [--patch=<module>]
 *
 * `--stdin` reads `{ positions, cases }` as JSON from standard input (the preparation holds both in memory). Every
 * mode prints JSON lines. `capture` generates the request, solves it as the canonical solve does with every find
 * wrapped, and prints one line with the first two calls per family whose unfailed run makes at least one check.
 * `free` prints, per position, its unfailed run (every check with ordinal, work position and site ID, work, cap,
 * outcome) and whether the free adapter call equals the registered finder. The cases mode prints a first line with
 * the identity of the source and then one record per case; a record never holds a site ID.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const loader = require('./load.cjs');
const instrumentation = require('./instrument.cjs');
const positionsLib = require('./positions.cjs');

const GUARD_MS = 120000;
const ENUMERATE = 'alsPatterns.enumerate';
const CHUNK = 32;
const FREE_CASE = Object.freeze({ caseId: 'free', mode: 'free', param: {} });
const PICKED = 2;
const USAGE = 'usage: node boundary-child.cjs --source=tree|<commit> (--capture=<variant/level>:<seed> | --free | ' +
  '--cases=<file>) [--positions=<file>] [--stdin] [--only=<ids>] [--families=<list>] [--patch=<module>]';

let active = null;

function sha(textOrBuffer) {
  return crypto.createHash('sha256').update(textOrBuffer).digest('hex');
}

function plain(value) {
  return JSON.parse(instrumentation.canonicalJson(value));
}

function errorOf(err) {
  const code = err && (err.code || err.name) ? String(err.code || err.name) : 'Error';
  return { code, message: err && err.message !== undefined ? String(err.message) : String(err) };
}

function exceeded(SG, n) {
  return new SG.errors.GenerationError('budget.exceeded', {
    reason: 'nodes', limitMs: Infinity, limitNodes: n - 1, nodes: n, elapsedMs: 0
  });
}

function cancelled(SG, n) {
  return new SG.errors.GenerationError('budget.cancelled', {
    reason: 'cancelled', limitMs: Infinity, limitNodes: Infinity, nodes: n, elapsedMs: 0
  });
}

// The parent budget of one case. `spec.kind`: 'none' (records only), 'sticky' (every check from ordinal k on throws
// budget.exceeded), 'transient' (only check k does), 'cancel' (every check from k on throws budget.cancelled) or
// 'error' (check k throws an unexpected error). Ordinals count from 1 after `arm()`; before it the budget passes
// every check and records nothing. The injection is placed by the ordinal alone; the site ID of a probe is kept
// only when `wantSites` is set (the preparation).
function createInjector(SG, spec, wantSites) {
  const inner = SG.budget.create({});
  const state = { armed: false, ordinal: 0, position: undefined, site: undefined };
  const transcript = [];
  const sites = wantSites ? [] : null;
  const budget = Object.create(inner);

  function inject(n) {
    if (spec.kind === 'sticky' && n >= spec.k) throw exceeded(SG, n);
    if (spec.kind === 'transient' && n === spec.k) throw exceeded(SG, n);
    if (spec.kind === 'cancel' && n >= spec.k) throw cancelled(SG, n);
    if (spec.kind === 'error' && n === spec.k) {
      const err = new Error('boundary: injected unexpected error at check ' + n);
      err.code = 'boundary.injected';
      throw err;
    }
  }

  Object.defineProperty(budget, 'check', {
    value: function check() {
      if (!state.armed) {
        state.position = undefined;
        state.site = undefined;
        return inner.check();
      }
      const n = ++state.ordinal;
      transcript.push(n + '@' + (state.position === undefined ? '-' : String(state.position)));
      if (sites !== null) {
        sites.push({
          ordinal: n,
          position: state.position === undefined ? null : state.position,
          siteId: state.site === undefined ? null : state.site
        });
      }
      state.position = undefined;
      state.site = undefined;
      inject(n);
      return inner.check();
    }
  });

  return {
    budget,
    get armed() { return state.armed; },
    arm() {
      state.armed = true;
      state.ordinal = 0;
      state.position = undefined;
      state.site = undefined;
      transcript.length = 0;
      if (sites !== null) sites.length = 0;
    },
    note(position, siteId) {
      if (!state.armed) return;
      state.position = position;
      state.site = siteId;
    },
    count() { return state.ordinal; },
    transcript() { return transcript.slice(); },
    sites() { return sites === null ? null : sites.slice(); }
  };
}

function installProbe(SG) {
  SG.__ig5Probe = function (position, siteId) {
    if (active !== null) active.note(position, siteId);
  };
}

function compactTranscript(list) {
  const chunks = [];
  for (let i = 0; i < list.length; i += CHUNK) chunks.push(sha(list.slice(i, i + CHUNK).join(' ')).slice(0, 8));
  return { count: list.length, sha: sha(list.join(' ')), chunks, head: list.slice(0, 8), tail: list.slice(-8) };
}

// The case modes: free, sticky and transient (param { k }), cancel.<site> and error.<site> (param { k }), work
// (param { w }), records (param { r }) and groups (param { g }).
function specOf(caseDef) {
  const mode = caseDef.mode;
  const p = caseDef.param;
  const want = (key) => {
    if (p === null || typeof p !== 'object' || !Number.isInteger(p[key]) || p[key] < 0) {
      throw new Error('case ' + caseDef.caseId + ': param must be { ' + key + ' } with a whole number');
    }
    return p[key];
  };
  if (mode === 'free') return { kind: 'none', k: 0, variant: {} };
  if (mode === 'sticky' || mode === 'transient') return { kind: mode, k: want('k'), variant: {} };
  if (mode.indexOf('cancel.') === 0) return { kind: 'cancel', k: want('k'), variant: {} };
  if (mode.indexOf('error.') === 0) return { kind: 'error', k: want('k'), variant: {} };
  if (mode === 'work') return { kind: 'none', k: 0, variant: { workLimit: want('w') } };
  if (mode === 'records') return { kind: 'none', k: 0, variant: { records: want('r') } };
  if (mode === 'groups') return { kind: 'none', k: 0, variant: { groupLimit: want('g') } };
  throw new Error('case ' + caseDef.caseId + ': unknown mode ' + mode);
}

function chainSpec(SG, measured, variant) {
  const spec = measured === 'forcingChain'
    ? { id: 'forcingChain', minLength: 1, maxLength: SG.chainSearch.SHORT_MAX, fallback: true }
    : { id: 'forcingChainLong', minLength: SG.chainSearch.SHORT_MAX + 1, maxLength: 12, fallback: false };
  if (variant.workLimit !== undefined) spec.workLimit = variant.workLimit;
  if (variant.groupLimit !== undefined) spec.groupLimit = variant.groupLimit;
  return spec;
}

// Every measured callable runs through exactly one adapter (T03a step 2b); `variant` holds the explicit limits.
function callAdapter(SG, measured, model, state, ctx, variant) {
  const opts = variant.workLimit === undefined ? {} : { workLimit: variant.workLimit };
  switch (measured) {
    case 'finnedXWing':
    case 'finnedSwordfish':
      return { finding: SG.fishSearch[measured](model, state, ctx, opts) };
    case 'lawOfLeftovers':
      return { finding: SG.leftoverPatterns.find(model, state, ctx, opts) };
    case 'alsXz':
      return { finding: SG.alsPatterns.findXz(model, state, ctx, opts) };
    case 'sueDeCoq':
      return { finding: SG.alsPatterns.findSueDeCoq(model, state, ctx, opts) };
    case ENUMERATE: {
      const work = variant.workLimit === undefined ? SG.alsPatterns.createWork()
        : SG.alsPatterns.createWork(variant.workLimit);
      const limits = variant.records === undefined ? undefined : { records: variant.records };
      const result = SG.alsPatterns.enumerate(model, state, ctx, work, limits);
      return { finding: null, enumeration: result, work: work.used };
    }
    case 'forcingChain':
    case 'forcingChainLong':
      return { finding: SG.chainSearch.groupedForcing(model, state, ctx, chainSpec(SG, measured, variant)) };
    default:
      throw new Error('unknown measured callable: ' + String(measured));
  }
}

// Runs one case of one position on a fresh model, state and context. Returns { record, sites, additional,
// seconds }: the record that the two arms compare, the check list with site IDs (only when `options.sites`), the
// number of additional nodes of the grouped graph that the call published (null for another call) and the time.
function runCase(SG, position, caseDef, options) {
  const wantSites = options !== undefined && options !== null && options.sites === true;
  const spec = specOf(caseDef);
  const started = performance.now();
  const built = positionsLib.build(SG, position);
  const injector = createInjector(SG, spec, wantSites);
  const observed = [];
  const ctx = SG.techniques.createContext(built.model, {
    budget: injector.budget,
    onPatternWork: function (record) {
      if (injector.armed) observed.push(plain(record));
    }
  });

  let failure = null;
  active = injector;
  try {
    if (position.primer === 'forcingChain') {
      try {
        SG.techniques.get('forcingChain').find(built.model, built.state, ctx);
      } catch (err) {
        failure = 'the primer threw ' + errorOf(err).code;
      }
    }
    injector.arm();
    let call = null;
    let error = null;
    try {
      call = callAdapter(SG, position.measured, built.model, built.state, ctx, spec.variant);
    } catch (err) {
      error = errorOf(err);
    }

    const enumerated = position.measured === ENUMERATE;
    const last = observed.length > 0 ? observed[observed.length - 1] : null;
    if (failure === null) {
      if (enumerated && observed.length > 0) failure = 'unexpected observer record';
      else if (!enumerated && error === null && observed.length !== 1) {
        failure = 'expected one observer record, got ' + observed.length;
      }
    }
    let work = null;
    let capHit = null;
    let records = null;
    let complete = null;
    let finding = null;
    let outcome;
    if (error !== null) {
      outcome = 'error:' + error.code;
    } else if (enumerated) {
      work = call.work;
      capHit = call.enumeration.capHit;
      records = call.enumeration.records.length;
      complete = call.enumeration.complete;
      outcome = complete ? 'complete' : 'incomplete';
    } else {
      if (last !== null) {
        work = last.work === undefined ? null : last.work;
        capHit = last.capHit === undefined ? null : last.capHit;
      }
      if (call.finding !== null && call.finding !== undefined) {
        const text = instrumentation.canonicalJson(call.finding);
        finding = { sha: sha(text), head: text.slice(0, 120) };
      }
      outcome = finding === null ? 'none' : 'finding';
    }
    const list = injector.transcript();
    return {
      record: {
        caseId: caseDef.caseId, outcome, finding, error, observers: observed.slice(), work, capHit, records,
        complete, transcript: compactTranscript(list), failure
      },
      sites: injector.sites(),
      additional: last !== null && last.grouped !== undefined && last.grouped !== null
        ? last.grouped.additional : null,
      seconds: (performance.now() - started) / 1000
    };
  } finally {
    active = null;
  }
}

// The registered finder of a captured position on a fresh context: { finding, observers } as the free run shows them.
function registeredRun(SG, position) {
  const built = positionsLib.build(SG, position);
  const injector = createInjector(SG, { kind: 'none', k: 0, variant: {} }, false);
  injector.arm();
  const observed = [];
  const ctx = SG.techniques.createContext(built.model, {
    budget: injector.budget,
    onPatternWork: function (record) { observed.push(plain(record)); }
  });
  active = injector;
  try {
    const found = SG.techniques.get(position.measured).find(built.model, built.state, ctx);
    return { finding: found === undefined ? null : found, observers: observed };
  } finally {
    active = null;
  }
}

function freeLine(SG, position) {
  const out = runCase(SG, position, FREE_CASE, { sites: true });
  const record = out.record;
  if (record.error !== null) {
    throw new Error('the free run of ' + position.positionId + ' threw ' + record.error.code + ': ' +
      record.error.message);
  }
  if (record.failure !== null) throw new Error('the free run of ' + position.positionId + ': ' + record.failure);
  let adapterEqual = null;
  if (position.kind === 'captured') {
    const registered = registeredRun(SG, position);
    const text = registered.finding === null ? null : instrumentation.canonicalJson(registered.finding);
    const same = (text === null ? record.finding === null
      : record.finding !== null && record.finding.sha === sha(text)) &&
      JSON.stringify(registered.observers) === JSON.stringify(record.observers);
    adapterEqual = same;
  }
  return {
    positionId: position.positionId,
    free: { checks: out.sites, work: record.work, capHit: record.capHit, outcome: record.outcome },
    additional: out.additional,
    seconds: out.seconds,
    adapterEqual
  };
}

// The canonical solve of a request with every find wrapped: the first PICKED calls per family whose unfailed run
// (a fresh context on a copy of the state) makes at least one check.
function capture(SG, request) {
  const config = { variantId: request.variant, difficulty: request.level, seed: request.seed, trace: 'off' };
  const budget = SG.budget.create({ ms: GUARD_MS });
  const done = SG.fixtures.toolRecords.withRequestedLevel(request.variant, request.level, function () {
    return SG.pipeline.run(config, null, budget);
  });
  const result = done.value;
  const wireModel = plain(SG.pipeline.toWire(result).model);
  const found = {};
  const calls = {};
  positionsLib.FAMILIES.forEach((family) => {
    found[family] = [];
    calls[family] = 0;
  });
  let call = 0;

  const defs = SG.techniques.list();
  defs.forEach((def) => SG.techniques.unregister(def.id));
  defs.forEach((def) => {
    const family = positionsLib.FAMILY_OF[def.id];
    function wrapped(model, state) {
      call++;
      if (family !== undefined) {
        calls[family]++;
        if (found[family].length < PICKED) {
          const copy = SG.model.cloneState(state);
          const injector = createInjector(SG, { kind: 'none', k: 0, variant: {} }, false);
          injector.arm();
          const probe = SG.techniques.createContext(model, { budget: injector.budget, onPatternWork: function () {} });
          def.find(model, copy, probe);
          if (injector.count() >= 1) {
            const n = found[family].length + 1;
            found[family].push({
              positionId: [request.variant, request.level, request.seed, family, n].join('.'),
              family,
              kind: 'captured',
              request: { variant: request.variant, level: request.level, seed: request.seed, call },
              recipe: null,
              model: wireModel,
              candidates: Array.from(state.candidates),
              value: Array.from(state.value),
              primer: null,
              measured: def.id,
              free: null
            });
          }
        }
      }
      return def.find.apply(this, arguments);
    }
    SG.techniques.register(Object.assign({}, def, { find: wrapped }));
  });

  SG.logicalSolver.solve(result.model, result.givens, { collectSteps: false });
  const list = [];
  positionsLib.FAMILIES.forEach((family) => found[family].forEach((p) => list.push(p)));
  return { request, overridden: done.overridden === true, calls, positions: list };
}

function usage(message) {
  return new Error(message + '\n' + USAGE);
}

function parseArgs(argv) {
  const known = ['source', 'capture', 'free', 'cases', 'positions', 'stdin', 'only', 'families', 'patch'];
  const flags = ['free', 'stdin'];
  const opts = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)(?:=(.+))?$/.exec(arg);
    if (m === null || known.indexOf(m[1]) === -1) throw usage('bad argument: ' + arg);
    if ((m[2] === undefined) !== (flags.indexOf(m[1]) !== -1)) throw usage('bad argument: ' + arg);
    if (Object.prototype.hasOwnProperty.call(opts, m[1])) throw usage('repeated argument: --' + m[1]);
    opts[m[1]] = m[2] === undefined ? true : m[2];
  }
  if (opts.source === undefined) throw usage('--source is required');
  if (opts.capture !== undefined) {
    const request = /^([A-Za-z0-9]+)\/([A-Za-z0-9]+):(\d+)$/.exec(opts.capture);
    if (request === null) throw usage('--capture must be <variant/level>:<seed>');
    opts.request = { variant: request[1], level: request[2], seed: Number(request[3]) };
    if (['free', 'cases', 'stdin', 'positions', 'only', 'families'].some((name) => opts[name] !== undefined)) {
      throw usage('--capture takes no other mode or input option');
    }
  } else if (opts.free === true) {
    if (opts.cases !== undefined) throw usage('--free takes no --cases');
    if ((opts.stdin === true) === (opts.positions !== undefined)) throw usage('give --stdin or --positions');
  } else if (opts.stdin === true) {
    if (opts.positions !== undefined || opts.cases !== undefined) throw usage('--stdin replaces --positions and --cases');
  } else if (opts.positions === undefined || opts.cases === undefined) {
    throw usage('give --stdin or both --positions and --cases');
  }
  return opts;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function readStdin(callback) {
  const chunks = [];
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => chunks.push(chunk));
  process.stdin.on('end', () => callback(chunks.join('')));
}

function selected(opts, input) {
  let list = input.positions;
  if (opts.families !== undefined) {
    const wanted = opts.families.split(',');
    list = list.filter((p) => wanted.indexOf(p.family) !== -1);
  }
  if (opts.only !== undefined) {
    const wanted = opts.only.split(',');
    list = list.filter((p) => wanted.indexOf(p.positionId) !== -1);
  }
  return list;
}

function run(opts, input) {
  loader.checkFileList();
  const patches = opts.patch === undefined ? null : require(path.resolve(opts.patch));
  const loaded = loader.loadEngine({ source: opts.source, patches, probes: opts.capture === undefined });
  const SG = loaded.SG;
  const lines = [];
  if (opts.capture !== undefined) {
    lines.push(JSON.stringify(capture(SG, opts.request)));
  } else {
    installProbe(SG);
    positionsLib.loadFixtures(opts.source);
    const list = selected(opts, input);
    if (opts.free === true) {
      for (const position of list) lines.push(JSON.stringify(freeLine(SG, position)));
    } else {
      const identity = loaded.identity;
      lines.push(JSON.stringify({
        identity: {
          source: identity.source, commit: identity.commit, combined: identity.combined,
          patchSha: identity.patchSha, probeSha: identity.probeSha
        }
      }));
      const byId = new Map(list.map((p) => [p.positionId, p]));
      for (const caseDef of input.cases) {
        const position = byId.get(caseDef.positionId);
        if (position === undefined) continue;
        lines.push(JSON.stringify(runCase(SG, position, caseDef, null).record));
      }
    }
  }
  process.stdout.write(lines.join('\n') + '\n');
}

function main(argv) {
  const opts = parseArgs(argv);
  const finish = (input) => {
    try {
      run(opts, input);
    } catch (err) {
      process.stderr.write('boundary-child failed: ' + (err && err.stack ? err.stack : String(err)) + '\n');
      process.exitCode = 1;
    }
  };
  if (opts.capture !== undefined) {
    finish(null);
  } else if (opts.stdin === true) {
    readStdin((body) => {
      let input;
      try {
        input = JSON.parse(body);
      } catch (err) {
        process.stderr.write('boundary-child failed: standard input is not JSON\n');
        process.exitCode = 1;
        return;
      }
      finish(input);
    });
  } else {
    finish({
      positions: readJson(opts.positions).positions,
      cases: opts.cases === undefined ? null : readJson(opts.cases).cases
    });
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('boundary-child failed: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  }
}

module.exports = {
  createInjector, installProbe, specOf, callAdapter, runCase, compactTranscript, parseArgs, FREE_CASE, ENUMERATE
};
