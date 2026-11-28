'use strict';

// FMT: file-format check of every changed or new file (run from the repository root).
// Files: git diff --name-only 372112c8 plus the untracked files, existing ones, of the known text extensions.
// The 110-character limit of `core/js` and `generator/js` applies to the lines the feature added or changed
// (git diff -U0 against 372112c8) and to every line of a file that is new since then; a line that predates the
// feature is not length-checked (pack author's ruling on T17a: the locale tables hold long literals).

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const BASE = '372112c8';
const EXTENSIONS = ['.js', '.cjs', '.json', '.jsonl', '.md', '.html', '.css', '.txt', '.ps1'];
const MAX_LINE = 110;

function git(args) {
  const out = cp.execFileSync('git', ['-c', 'core.quotepath=off'].concat(args), {
    encoding: 'utf8', maxBuffer: 256 * 1024 * 1024
  });
  return out.split('\0').filter(Boolean);
}

function fileList() {
  const set = new Set(git(['diff', '--name-only', '-z', BASE]).concat(
    git(['ls-files', '-z', '--others', '--exclude-standard'])));
  return Array.from(set).sort().filter(function (p) {
    return EXTENSIONS.indexOf(path.extname(p).toLowerCase()) >= 0 && fs.existsSync(p) && fs.statSync(p).isFile();
  });
}

// The line numbers of `rel` that the feature added or changed, or null when `rel` did not exist at BASE.
function changedLines(rel) {
  if (cp.spawnSync('git', ['cat-file', '-e', BASE + ':' + rel], { stdio: 'ignore' }).status !== 0) return null;
  const diff = cp.execFileSync('git', ['-c', 'core.quotepath=off', 'diff', '-U0', '--no-color', BASE, '--', rel], {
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

function checkFile(rel) {
  const problems = [];
  const buf = fs.readFileSync(rel);
  const add = function (line, text) { problems.push(rel + ':' + line + ': ' + text); };
  if ((buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) ||
      (buf.length >= 2 && ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff)))) {
    add(1, 'byte order mark');
  }
  const text = buf.toString('utf8');
  const isEngine = /\.js$/i.test(rel) && (rel.indexOf('core/js/') === 0 || rel.indexOf('generator/js/') === 0);
  const changed = isEngine ? changedLines(rel) : null;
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

function main() {
  const files = fileList();
  let problems = [];
  for (const f of files) problems = problems.concat(checkFile(f));
  if (problems.length > 0) {
    console.log(problems.join('\n'));
    return 1;
  }
  console.log('format ok: ' + files.length + ' files');
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { checkFile, fileList };
