#!/usr/bin/env node
'use strict';

/*
 * SA-Opus pack pre-check (break-tasks, S-AV14), read-only on the repository: reads the edits of task files of
 * tasks/classic9-normal-hit-rate/ (headings `#### Edit <ID> — \`<path>\`` [` (<n> occurrences)`], each followed by
 * two fenced blocks: the text to replace and its replacement), applies them in memory to the files of the tree and
 * writes the results to an overlay folder that `preload-overlay.cjs` serves to every reader of those files.
 *
 *   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-precheck/apply-edits.cjs --out=<new dir>
 *        --task=<task .md> [--task=<task .md> ...] [--only=<ID>,<ID>] [--file=<repo path>=<source file>]
 *        [--prefix=<heading word>] [--base=<dir>]
 *
 * An edit without `(<n> occurrences)` must find its text exactly once; with it, exactly n times. Every problem
 * stops the script (exit 1). --file serves the bytes of <source file> for <repo path> (an expected fixture).
 * --prefix reads the headings `#### <heading word> <ID> — \`<path>\`` instead of `#### Edit ...` (ruling T06-SP2:
 * `Amendment`). --base reads the text to edit from <dir>/<path> instead of the tree (a copy of other bytes).
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');

function parseArgs(argv) {
  const opts = { out: null, tasks: [], only: null, files: [], prefix: 'Edit', base: null };
  argv.forEach((a) => {
    let m;
    if ((m = /^--out=(.+)$/.exec(a))) opts.out = m[1];
    else if ((m = /^--task=(.+)$/.exec(a))) opts.tasks.push(m[1]);
    else if ((m = /^--only=(.+)$/.exec(a))) opts.only = m[1].split(',');
    else if ((m = /^--file=([^=]+)=(.+)$/.exec(a))) opts.files.push({ rel: m[1], src: m[2] });
    else if ((m = /^--prefix=([A-Za-z]+)$/.exec(a))) opts.prefix = m[1];
    else if ((m = /^--base=(.+)$/.exec(a))) opts.base = m[1];
    else throw new Error('unknown argument ' + a);
  });
  if (!opts.out || opts.tasks.length === 0) throw new Error('usage: --out=<dir> --task=<md>');
  return opts;
}

function editsOf(md, prefix) {
  const text = md.replace(/\r\n/g, '\n');
  const heads = [];
  const re = new RegExp('^#### ' + (prefix || 'Edit') + ' (\\S+) — `([^`]+)`(?: \\((\\d+) occurrences\\))?\\s*$', 'gm');
  let m;
  while ((m = re.exec(text)) !== null) heads.push({ id: m[1], file: m[2], count: m[3] ? Number(m[3]) : 1, at: re.lastIndex });
  return heads.map((h, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].at : text.length;
    const body = text.slice(h.at, end);
    const blocks = [];
    const fence = /```[a-z]*\n([\s\S]*?)\n```/g;
    let b;
    while ((b = fence.exec(body)) !== null && blocks.length < 2) blocks.push(b[1]);
    if (blocks.length !== 2) throw new Error('edit ' + h.id + ': expected two fenced blocks');
    return { id: h.id, file: h.file, count: h.count, from: blocks[0], to: blocks[1] };
  });
}

function main(argv) {
  const opts = parseArgs(argv);
  const out = path.resolve(REPO, opts.out);
  if (fs.existsSync(out)) throw new Error(opts.out + ': exists already');
  const texts = {};
  const applied = [];
  const from = opts.base ? path.resolve(REPO, opts.base) : REPO;
  opts.tasks.forEach((t) => {
    editsOf(fs.readFileSync(path.resolve(REPO, t), 'utf8'), opts.prefix).forEach((e) => {
      if (opts.only && opts.only.indexOf(e.id) === -1) return;
      if (!(e.file in texts)) {
        texts[e.file] = fs.readFileSync(path.join(from, e.file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
      }
      const n = texts[e.file].split(e.from).length - 1;
      if (n !== e.count) throw new Error('edit ' + e.id + ' (' + e.file + '): found ' + n + ' times, expected ' + e.count);
      texts[e.file] = texts[e.file].split(e.from).join(e.to);
      applied.push(e.id + ' ' + e.file + ' x' + n);
    });
  });
  const map = {};
  fs.mkdirSync(path.join(out, 'files'), { recursive: true });
  Object.keys(texts).forEach((rel) => {
    const dest = path.join(out, 'files', rel.replace(/[\\/]/g, '__'));
    fs.writeFileSync(dest, texts[rel].replace(/\n/g, '\r\n'), 'utf8');
    map[rel] = dest;
  });
  opts.files.forEach((f) => {
    const dest = path.join(out, 'files', f.rel.replace(/[\\/]/g, '__'));
    fs.copyFileSync(path.resolve(REPO, f.src), dest);
    map[f.rel] = dest;
    applied.push('file ' + f.rel + ' <- ' + f.src);
  });
  fs.writeFileSync(path.join(out, 'map.json'), JSON.stringify(map, null, 1).replace(/\n/g, '\r\n') + '\r\n');
  console.log(applied.join('\n'));
  console.log('OVERLAY ' + Object.keys(map).length + ' files in ' + path.relative(REPO, out));
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(String(err && err.message || err));
  process.exitCode = 1;
}
