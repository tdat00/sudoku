#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check for T06 option (a), review 2 second pass (A1): a fake result gate for the controller
 * simulation t06-loop-sim.ps1. It takes the arguments of check-heavy-result.cjs and runs the real gate, except for the
 * invocation named by the environment variable C9N_FAKE_GATE = '<mode>@<index>', where it produces the fault of <mode>:
 *   exit3       the real gate runs (its record is written and readable, without an integrity problem), then the
 *               process exits 3;
 *   usage2      no record; a usage error, exit 2;
 *   mismatch    the real gate runs, then the record's `exit` is changed (0 becomes 10, any other value 0) and the process
 *               exits with the real gate's exit;
 *   unreadable  the real gate does not run; the record is written as invalid JSON and the process exits 0.
 * File-only: it generates, rates and times nothing.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const REAL = path.join(REPO, 'docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-heavy-result.cjs');
const args = process.argv.slice(2);
function get(name) {
  const a = args.find((x) => x.indexOf('--' + name + '=') === 0);
  return a ? a.slice(name.length + 3) : null;
}
const index = Number(get('index'));
const out = path.resolve(REPO, get('out') || '');
const m = /^(exit3|usage2|mismatch|unreadable)@(\d+)$/.exec(process.env.C9N_FAKE_GATE || '');
const fault = m && Number(m[2]) === index ? m[1] : null;

function realGate() {
  const r = spawnSync(process.execPath, [REAL].concat(args), { cwd: REPO, encoding: 'utf8' });
  process.stdout.write(r.stdout || '');
  process.stderr.write(r.stderr || '');
  return r.status;
}

if (fault === 'usage2') {
  console.error('fake gate: a usage error (simulated)');
  process.exit(2);
}
if (fault === 'unreadable') {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, '{ not json');
  console.log('HEAVY fake: an unreadable validation record (simulated)');
  process.exit(0);
}
const status = realGate();
if (fault === 'exit3') process.exit(3);
if (fault === 'mismatch') {
  const v = JSON.parse(fs.readFileSync(out, 'utf8'));
  v.exit = v.exit === 0 ? 10 : 0;
  fs.writeFileSync(out, JSON.stringify(v, null, 1).replace(/\n/g, '\r\n') + '\r\n');
}
process.exit(status);
