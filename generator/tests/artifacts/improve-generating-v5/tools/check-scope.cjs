'use strict';

// SCOPE: every path changed since HEAD (and every untracked path) must be an exact allowlist entry or start with
// an allowlist directory prefix (an entry ending with "/"). Run from the repository root.

const cp = require('child_process');

function git(args) {
  const out = cp.execFileSync('git', ['-c', 'core.quotepath=off'].concat(args), {
    encoding: 'utf8', maxBuffer: 256 * 1024 * 1024
  });
  return out.split('\0').filter(Boolean);
}

function main(argv) {
  const arg = argv.find(function (a) { return a.indexOf('--allow=') === 0; });
  if (!arg) {
    console.error('usage: node check-scope.cjs --allow=<comma-separated paths>');
    return 2;
  }
  const allow = arg.slice('--allow='.length).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  const changed = Array.from(new Set(git(['diff', '--name-only', '-z', 'HEAD']).concat(
    git(['ls-files', '-z', '--others', '--exclude-standard'])))).sort();
  const outside = changed.filter(function (p) {
    return !allow.some(function (entry) {
      return entry.slice(-1) === '/' ? p.indexOf(entry) === 0 : p === entry;
    });
  });
  if (outside.length > 0) {
    console.log(outside.map(function (p) { return 'outside scope: ' + p; }).join('\n'));
    return 1;
  }
  console.log('scope ok: ' + changed.length + ' paths');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { main };
