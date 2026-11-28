'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const os = require('node:os');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'docs', 'improve-generating', 'evidence', 'sa-astra');
const runner = fs.readFileSync(path.join(ROOT, 'generator', 'tests', 'node-runner.js'), 'utf8');
const match = /const SOURCE_FILES = (\[[\s\S]*?\]);/.exec(runner);
if (!match) throw new Error('SOURCE_FILES not found');
const all = vm.runInNewContext(match[1]);
const sourceFiles = all.slice(0, all.indexOf('js/worker/worker-client.js'));

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function plain(value) {
  return JSON.parse(JSON.stringify(value, (key, v) => ArrayBuffer.isView(v) ? Array.from(v) : v));
}

function canonicalResult(SG, result) {
  const wire = plain(SG.pipeline.toWire(result));
  delete wire.timings;
  return wire;
}

function identity() {
  return {
    head: cp.execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version,
    platform: process.platform,
    cpus: os.cpus().length,
    cpu: os.cpus()[0].model,
    sourceFiles: sourceFiles.map((rel) => {
      const file = path.resolve(ROOT, 'generator', rel);
      return { file: path.relative(ROOT, file),
        sha256: hash(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')) };
    })
  };
}

function load(transform, extra, direct) {
  const context = direct ? globalThis
    : vm.createContext(Object.assign({ console, performance, setTimeout, clearTimeout }, extra));
  if (direct) context.SG = {};
  for (const rel of sourceFiles) {
    const file = path.resolve(ROOT, 'generator', rel);
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (transform) text = transform(path.relative(ROOT, file), text);
    if (direct) vm.runInThisContext(text, { filename: file });
    else vm.runInContext(text, context, { filename: file });
  }
  return { SG: context.SG, context };
}

function replaceOnce(text, from, to) {
  if (!text.includes(from) || text.indexOf(from) !== text.lastIndexOf(from)) {
    throw new Error('Non-unique or missing transform anchor: ' + from.slice(0, 100));
  }
  return text.replace(from, to);
}

function wrapPrivate(text, names) {
  const insert = names.map((name) =>
    '  { const reference = ' + name + '; ' + name + ' = function () {' +
    ' return SG.__profilePrivate(' + JSON.stringify(name) + ', reference, arguments); }; }\n').join('');
  return replaceOnce(text, "})(typeof self !== 'undefined' ? self : globalThis);",
    insert + "})(typeof self !== 'undefined' ? self : globalThis);");
}

function write(name, data) {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  fs.writeFileSync(path.join(OUT, name), text.replace(/\r?\n/g, '\r\n').replace(/\s*$/, '\r\n'), 'utf8');
}

function allowLevel(SG, variant, level) {
  const def = SG.variants.get(variant);
  if (!def.difficultySupport.includes(level)) def.difficultySupport = def.difficultySupport.concat(level);
}

module.exports = {
  fs, path, vm, ROOT, OUT, load, hash, plain, canonicalResult, identity, replaceOnce, wrapPrivate,
  write, allowLevel
};
