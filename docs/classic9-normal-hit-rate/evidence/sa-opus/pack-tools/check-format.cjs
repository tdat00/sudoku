'use strict';

// FMT of the task pack classic9-normal-hit-rate (written by SA-Opus, pack author; adapted from
// generator/tests/artifacts/improve-generating-v5/tools/check-format.cjs). Run from the repository root:
//
//   node docs/classic9-normal-hit-rate/evidence/sa-opus/pack-tools/check-format.cjs [--base=<commit>]
//
// Files: `git diff --name-only <base>` (default HEAD, the commit at the task's entry) plus the untracked files,
// existing ones, of the known text extensions. Each must be UTF-8 without a byte order mark, with CRLF line ends,
// no trailing space or tab and exactly one final CRLF. The 110-character limit of `core/js` and `generator/js`
// applies to the lines added or changed since <base> (git diff -U0) and to every line of a file that is new since
// then. Prints `format ok: <n> files` (exit 0) or one line per problem (exit 1).

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const EXTENSIONS = ['.js', '.cjs', '.json', '.jsonl', '.md', '.html', '.css', '.txt', '.ps1', '.yml'];
const MAX_LINE = 110;

function git(args) {
  const out = cp.execFileSync('git', ['-c', 'core.quotepath=off'].concat(args), {
    encoding: 'utf8', maxBuffer: 256 * 1024 * 1024
  });
  return out.split('\0').filter(Boolean);
}

function fileList(base) {
  const set = new Set(git(['diff', '--name-only', '-z', base]).concat(
    git(['ls-files', '-z', '--others', '--exclude-standard'])));
  return Array.from(set).sort().filter(function (p) {
    return EXTENSIONS.indexOf(path.extname(p).toLowerCase()) >= 0 && fs.existsSync(p) && fs.statSync(p).isFile();
  });
}

function changedLines(base, rel) {
  if (cp.spawnSync('git', ['cat-file', '-e', base + ':' + rel], { stdio: 'ignore' }).status !== 0) return null;
  const diff = cp.execFileSync('git', ['-c', 'core.quotepath=off', 'diff', '-U0', '--no-color', base, '--', rel], {
    encoding: 'utf8', maxBuffer: 256 * 1024 * 1024
  });
  const lines = new Set();
  diff.split('\n').forEach(function (l) {
    const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l);
    if (m === null) return;
    const count = m[2] === undefined ? 1 : Number(m[2]);
    for (let k = 0; k < count; k++) lines.add(Number(m[1]) + k);
  });
  return lines;
}

function checkFile(base, rel) {
  const problems = [];
  const buf = fs.readFileSync(rel);
  const add = function (line, text) { problems.push(rel + ':' + line + ': ' + text); };
  if ((buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) ||
      (buf.length >= 2 && ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff)))) {
    add(1, 'byte order mark');
  }
  const text = buf.toString('utf8');
  const isEngine = /\.js$/i.test(rel) && (rel.indexOf('core/js/') === 0 || rel.indexOf('generator/js/') === 0);
  const changed = isEngine ? changedLines(base, rel) : null;
  const tooLong = function (n, body) {
    return isEngine && body.length > MAX_LINE && (changed === null || changed.has(n));
  };
  let line = 1;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c !== 10 && c !== 13) continue;
    const crlf = c === 13 && text.charCodeAt(i + 1) === 10;
    if (c === 10) add(line, 'lone LF');
    else if (!crlf) add(line, 'lone CR');
    const body = text.slice(start, i);
    if (/[ \t]$/.test(body)) add(line, 'trailing whitespace');
    if (tooLong(line, body)) add(line, 'line longer than ' + MAX_LINE + ' characters');
    if (crlf) i++;
    start = i + 1;
    line++;
  }
  if (start < text.length) {
    const body = text.slice(start);
    if (/[ \t]$/.test(body)) add(line, 'trailing whitespace');
    if (tooLong(line, body)) add(line, 'line longer than ' + MAX_LINE + ' characters');
    add(line, 'missing final CRLF');
  } else if (text.length === 0) {
    add(1, 'empty file');
  } else if (/\r\n\r\n$/.test(text)) {
    add(line - 1, 'more than one final CRLF');
  }
  return problems;
}

function main(argv) {
  const arg = argv.find(function (a) { return a.indexOf('--base=') === 0; });
  if (argv.length > (arg ? 1 : 0)) {
    console.error('usage: node check-format.cjs [--base=<commit>]');
    return 2;
  }
  const base = arg ? arg.slice('--base='.length) : 'HEAD';
  const files = fileList(base);
  let problems = [];
  for (const f of files) problems = problems.concat(checkFile(base, f));
  if (problems.length > 0) {
    console.log(problems.join('\n'));
    return 1;
  }
  console.log('format ok: ' + files.length + ' files');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { checkFile: checkFile, fileList: fileList };
