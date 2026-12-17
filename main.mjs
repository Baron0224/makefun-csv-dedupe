// CSV dedupe: header once, first occurrences kept in order. Usage: node main.mjs <id>
import { readFileSync, writeFileSync } from 'node:fs';

const id = process.argv[2];
const lines = readFileSync(`/input/${id}.in`, 'utf8').split(/\r?\n/); // CRLF or LF in, LF out
if (lines[lines.length - 1] === '') lines.pop(); // final newline is not a row
if (lines[lines.length - 1] === '') lines.pop(); // ignore one trailing empty line

const seen = new Set();
const out = lines.length ? [lines[0]] : []; // header once, unchanged, never deduped against
for (let i = 1; i < lines.length; i++) {
  const size = seen.size;
  seen.add(lines[i]); // size grows only on a first occurrence: one lookup per row
  if (seen.size > size) out.push(lines[i]);
}
writeFileSync(`/output/${id}.out`, out.length ? out.join('\n') + '\n' : '');
