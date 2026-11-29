'use strict';

/*
 * SA-Opus pack pre-check (break-tasks, S-AV14): a Node preload (NODE_OPTIONS=--require <this file>) that serves the
 * overlay folder named by the environment variable C9N_OVERLAY (written by apply-edits.cjs: map.json maps repository
 * paths to overlay files) to every reader of those files, in memory only. Nothing is written to the tree.
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const dir = process.env.C9N_OVERLAY;
const original = fs.readFileSync;
const table = new Map();
if (dir) {
  const map = JSON.parse(original.call(fs, path.join(dir, 'map.json'), 'utf8'));
  Object.keys(map).forEach((rel) => {
    table.set(path.join(REPO, rel).toLowerCase(), original.call(fs, map[rel]));
  });
}

fs.readFileSync = function (file, options) {
  if (typeof file === 'string' && table.size > 0) {
    const bytes = table.get(path.resolve(file).toLowerCase());
    if (bytes !== undefined) {
      const encoding = typeof options === 'string' ? options : options && options.encoding;
      return encoding ? bytes.toString(encoding) : Buffer.from(bytes);
    }
  }
  return original.apply(fs, arguments);
};
