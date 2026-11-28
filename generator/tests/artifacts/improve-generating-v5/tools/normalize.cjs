'use strict';

// NORM: normalizes exactly the files named on the command line (never another one) to UTF-8 without BOM,
// CRLF line ends, no trailing spaces or tabs and exactly one final CRLF.

const fs = require('fs');

function decode(buf) {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.slice(2).toString('utf16le');
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    const swapped = Buffer.from(buf.slice(2));
    swapped.swap16();
    return swapped.toString('utf16le');
  }
  let text = buf.toString('utf8');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text;
}

function normalizeText(text) {
  const lines = text.replace(/\r\n|\r|\n/g, '\n').split('\n').map(function (line) {
    return line.replace(/[ \t]+$/, '');
  });
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.length === 0 ? '' : lines.join('\r\n') + '\r\n';
}

function main(files) {
  if (files.length === 0) {
    console.error('usage: node normalize.cjs <file>...');
    return 2;
  }
  for (const file of files) {
    fs.writeFileSync(file, Buffer.from(normalizeText(decode(fs.readFileSync(file))), 'utf8'));
  }
  console.log('normalized ' + files.length + ' files');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { decode, normalizeText };
