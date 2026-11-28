'use strict';

// T22b: compares the identity of the tree (the rules of T22a step 1, the builder's own functions) with the
// `identity` of the approved qualification manifest. File-only: it reads sources and the manifest, generates
// nothing. Run from the repository root:
//   node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --manifest=<path>
// Prints `IDENTITY MATCH sources=<16 hex> commit=<short HEAD>` (exit 0), or every differing field (exit 1);
// exit 2 for a command-level failure. With `--print` (T23) it compares nothing: it prints the identity of the
// tree as one JSON line and exits 0.

const fs = require('fs');
const path = require('path');
const builder = require('./build-qualification-manifest.cjs');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');

function flatten(value, prefix, out) {
  if (value !== null && typeof value === 'object') {
    Object.keys(value).sort().forEach(function (key) {
      flatten(value[key], prefix ? prefix + '.' + key : key, out);
    });
  } else {
    out[prefix] = value;
  }
  return out;
}

// The fields compared: engine.sources, qualifierHash, attemptPolicy and ratingVersion. The commit, the dirty flag
// and sourceBaseCommit move with the documents committed after the manifest and are not compared.
function differences(approved, actual) {
  const pairs = [
    ['engine.sources', approved.engine && approved.engine.sources, actual.engine.sources],
    ['qualifierHash', approved.qualifierHash, actual.qualifierHash],
    ['ratingVersion', approved.ratingVersion, actual.ratingVersion]
  ];
  const a = flatten(approved.attemptPolicy, 'attemptPolicy', {});
  const b = flatten(actual.attemptPolicy, 'attemptPolicy', {});
  Object.keys(Object.assign({}, a, b)).sort().forEach(function (key) { pairs.push([key, a[key], b[key]]); });
  return pairs.filter(function (p) { return p[1] !== p[2]; }).map(function (p) {
    return 'DIFFERS ' + p[0] + ': manifest=' + JSON.stringify(p[1]) + ' tree=' + JSON.stringify(p[2]);
  });
}

function main(argv) {
  if (argv.indexOf('--print') !== -1) {
    console.log(JSON.stringify(builder.identityOfTree()));
    return 0;
  }
  const arg = argv.find(function (a) { return a.indexOf('--manifest=') === 0; });
  if (!arg) {
    console.error('usage: node check-identity.cjs --manifest=<path of qualification.json> | --print');
    return 2;
  }
  const file = path.resolve(ROOT, arg.slice('--manifest='.length));
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (!manifest.identity) {
    console.error('the manifest has no identity');
    return 2;
  }
  const actual = builder.identityOfTree();
  const diff = differences(manifest.identity, actual);
  if (diff.length > 0) {
    console.log(diff.join('\n'));
    return 1;
  }
  console.log('IDENTITY MATCH sources=' + actual.engine.sources + ' commit=' + actual.engine.commit);
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error && error.stack ? error.stack : String(error));
    process.exitCode = 2;
  }
}

module.exports = { differences, main };
