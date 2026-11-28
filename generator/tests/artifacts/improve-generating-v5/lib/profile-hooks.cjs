'use strict';

/*
 * The run-time hooks of the admission profile (T14b step 2). `install(SG, stack)` defines `SG.__ig5Time`,
 * `SG.__ig5Count`, `SG.__ig5Keeper` (undefined) and `SG.__ig5Profile` (the timers and counters) before the engine
 * loads; the patches of profile-patches.cjs call them. `stack` is the array of the running finder ids, kept by
 * the child. The hooks time and count only: they return what the wrapped function returns and rethrow what it
 * throws.
 *
 *   timers   { '<name>': { ms, calls } }: only the timers that ran
 *   counters { '<name>.count': n, '<name>.cells': n }
 */

const CAP_HITS = ['work', 'nodes'];
const KEEPER_IN_BAND = 1000;
// The time of the listed inner timers is not part of the outer timer (N5.adjacency inside N5.search).
const SUBTRACTED = { 'N5.search': ['N5.adjacency'] };

function sameArray(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function limitsKey(limits) {
  const given = limits !== undefined && limits !== null;
  return JSON.stringify([given ? limits.cells : null, given ? limits.records : null]);
}

function install(SG, stack) {
  const profile = { timers: {}, counters: {} };
  const running = {};
  const frames = [];
  let predecessor = null;

  function add(name, ms) {
    const timer = profile.timers[name] || (profile.timers[name] = { ms: 0, calls: 0 });
    timer.ms += ms;
    timer.calls++;
  }

  function runningFinder() {
    return stack.length > 0 ? stack[stack.length - 1] : null;
  }

  // The entry of an enumeration: `remember` is the record of an alsXz call (completed at its exit), `subs` the
  // reuse sub-timer of a sueDeCoq call that matches the last alsXz call: complete when that predecessor ended
  // complete, else kept apart.
  function enumerateEntry(args) {
    const state = args[1];
    const ctx = args[2];
    const finder = runningFinder();
    const none = { subs: [], remember: null };
    if (finder === 'alsXz') {
      return { subs: [], remember: { ctx, limits: limitsKey(args[4]), units: ctx.completeUnits,
        candidates: state.candidates.slice(), value: state.value.slice(), complete: false } };
    }
    const p = predecessor;
    if (finder !== 'sueDeCoq' || p === null) return none;
    const same = p.ctx === ctx && p.limits === limitsKey(args[4]) &&
      (p.units === ctx.completeUnits || sameArray(p.units, ctx.completeUnits)) &&
      sameArray(p.candidates, state.candidates) && sameArray(p.value, state.value);
    return same ? { subs: [p.complete ? 'N4b.reusable' : 'N4b.afterIncomplete'], remember: null } : none;
  }

  // The sub-timers whose condition holds at the entry of the call, and the record to complete at its exit.
  function onEntry(name, args) {
    if (name === 'N8.rate') {
      const caps = args[3];
      const keeper = SG.__ig5Keeper;
      const inBand = caps && caps.local && keeper !== undefined && keeper !== null &&
        keeper.distance < KEEPER_IN_BAND;
      return { subs: inBand ? ['N8.keeperInBand'] : [], remember: null };
    }
    if (name === 'N4b.enumerate') return enumerateEntry(args);
    return { subs: [], remember: null };
  }

  // The sub-timers whose condition holds with the outcome of the call.
  function onExit(name, outcome, entry) {
    if (entry.remember !== null) {
      const value = outcome.value;
      entry.remember.complete = !outcome.threw && value !== null && typeof value === 'object' &&
        value.complete === true;
      predecessor = outcome.threw ? null : entry.remember;
    }
    if (name === 'N5.construction') {
      const hit = outcome.threw && outcome.error && CAP_HITS.indexOf(outcome.error.capHit) !== -1;
      return hit ? ['N5a.capped'] : [];
    }
    if (name === 'N1b.cover') return !outcome.threw && outcome.value === null ? ['N1b.coverEmpty'] : [];
    return [];
  }

  SG.__ig5Time = function time(name, fn, args) {
    if (running[name] > 0) return fn.apply(null, args);
    const entry = onEntry(name, args);
    const frame = { name, excluded: 0 };
    const outcome = { threw: false, value: undefined, error: undefined };
    running[name] = 1;
    frames.push(frame);
    const started = performance.now();
    try {
      outcome.value = fn.apply(null, args);
    } catch (err) {
      outcome.threw = true;
      outcome.error = err;
    }
    const elapsed = performance.now() - started;
    frames.pop();
    running[name] = 0;
    const ms = elapsed - frame.excluded;
    add(name, ms);
    entry.subs.concat(onExit(name, outcome, entry)).forEach(function (sub) { add(sub, ms); });
    for (let i = frames.length - 1; i >= 0; i--) {
      if ((SUBTRACTED[frames[i].name] || []).indexOf(name) !== -1) {
        frames[i].excluded += elapsed;
        break;
      }
    }
    if (outcome.threw) throw outcome.error;
    return outcome.value;
  };

  SG.__ig5Count = function count(name, n) {
    profile.counters[name + '.count'] = (profile.counters[name + '.count'] || 0) + 1;
    profile.counters[name + '.cells'] = (profile.counters[name + '.cells'] || 0) + n;
  };

  SG.__ig5Keeper = undefined;
  SG.__ig5Profile = profile;

  return {
    profile,
    reset() {
      profile.timers = {};
      profile.counters = {};
      predecessor = null;
      frames.length = 0;
      for (const name of Object.keys(running)) running[name] = 0;
      SG.__ig5Keeper = undefined;
    }
  };
}

module.exports = { install };
