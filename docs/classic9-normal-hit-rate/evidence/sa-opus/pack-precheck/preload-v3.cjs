'use strict';

/*
 * SA-Opus pack pre-check (break-tasks, S-AV14): a Node preload (`node -r <this file> ...`, or NODE_OPTIONS=--require)
 * that serves, in memory only, the engine sources of the planned final state to every reader of the files:
 *
 *   generator/js/engine/digger.js    the measured netSwap rule of probe.cjs (swapReplacement, mode 'swap')
 *   generator/js/engine/pipeline.js  GENERATOR_VERSION = 3, SUPPORTED_GENERATOR_VERSIONS = [3]
 *
 * Nothing is written to disk. Used to list, before the tasks are written, every quick test whose expectation the
 * planned change moves. Set PRECHECK_VERSION=keep to serve the version-2 constants (rule only).
 */
const fs = require('fs');
const path = require('path');

const probe = require('../probe.cjs');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const DIGGER = path.join(REPO, 'generator', 'js', 'engine', 'digger.js').toLowerCase();
const PIPELINE = path.join(REPO, 'generator', 'js', 'engine', 'pipeline.js').toLowerCase();
const keepVersion = process.env.PRECHECK_VERSION === 'keep';

const original = fs.readFileSync;
const cache = new Map();

function patchedText(abs, text) {
  if (abs === DIGGER) {
    return probe.textPatch('js/engine/digger.js', text, [{ name: 'netSwap', value: null }]).replace(/\n/g, '\r\n');
  }
  if (abs === PIPELINE && !keepVersion) {
    const a = 'const GENERATOR_VERSION = 2;';
    const b = 'const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([2]);';
    if (text.split(a).length !== 2 || text.split(b).length !== 2) throw new Error('preload: pipeline anchors');
    return text.replace(a, 'const GENERATOR_VERSION = 3;')
      .replace(b, 'const SUPPORTED_GENERATOR_VERSIONS = Object.freeze([3]);');
  }
  return null;
}

fs.readFileSync = function (file, options) {
  const result = original.apply(fs, arguments);
  if (typeof file !== 'string') return result;
  const abs = path.resolve(file).toLowerCase();
  if (abs !== DIGGER && abs !== PIPELINE) return result;
  let text = cache.get(abs);
  if (text === undefined) {
    const raw = typeof result === 'string' ? result : result.toString('utf8');
    text = patchedText(abs, raw.replace(/^\uFEFF/, ''));
    cache.set(abs, text);
  }
  if (text === null) return result;
  const encoding = typeof options === 'string' ? options : options && options.encoding;
  return encoding ? text : Buffer.from(text, 'utf8');
};
