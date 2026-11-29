#!/usr/bin/env node
'use strict';

/*
 * Fake command of the runner self-test (task pack classic9-normal-hit-rate, SA-Opus): appends one line to a marker
 * file when it starts, sleeps, and exits with the given code. It generates, rates and times nothing.
 *
 *   node fake-child.cjs --marker=<file> [--sleep=<ms>] [--exit=<code>] [--tag=<text>] [--copy=<file> (--to=<file> | --results=<file> | --json=<file>)]
 *
 * --copy/--to copies a prepared record into place, as a heavy run writes its --results record or a qualification
 * cell its --json shard (the loops of tasks T03 and T04 are simulated with it); --variant, --level, --jobs and --quiet
 * are accepted and ignored.
 */
const fs = require('fs');
const path = require('path');

const opts = { marker: null, sleep: 0, exit: 0, tag: '', copy: null, to: null };
process.argv.slice(2).forEach((arg) => {
  let m;
  if ((m = /^--marker=(.+)$/.exec(arg))) opts.marker = m[1];
  else if ((m = /^--sleep=(\d+)$/.exec(arg))) opts.sleep = Number(m[1]);
  else if ((m = /^--exit=(\d+)$/.exec(arg))) opts.exit = Number(m[1]);
  else if ((m = /^--tag=(.*)$/.exec(arg))) opts.tag = m[1];
  else if ((m = /^--copy=(.+)$/.exec(arg))) opts.copy = m[1];
  else if ((m = /^--to=(.+)$/.exec(arg))) opts.to = m[1];
  else if ((m = /^--(?:results|json)=(.+)$/.exec(arg))) opts.to = m[1];
  else if (/^--(?:variant|level|jobs)=/.test(arg) || arg === '--quiet') return;
  else {
    console.error('fake-child: unknown argument ' + arg);
    process.exit(2);
  }
});
if (!opts.marker) {
  console.error('fake-child: --marker is required');
  process.exit(2);
}
fs.mkdirSync(path.dirname(path.resolve(opts.marker)), { recursive: true });
fs.appendFileSync(opts.marker, 'started ' + opts.tag + ' pid ' + process.pid + '\r\n');
if (opts.copy && opts.to) {
  fs.mkdirSync(path.dirname(path.resolve(opts.to)), { recursive: true });
  fs.copyFileSync(opts.copy, opts.to);
}
console.log('fake-child ' + opts.tag + ': sleeping ' + opts.sleep + ' ms, then exit ' + opts.exit);
setTimeout(() => process.exit(opts.exit), opts.sleep);
