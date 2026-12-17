// CSV dedupe in one pass. Usage: node main.mjs <id>
// Header once, unchanged; duplicate data rows dropped, first
// occurrence kept in order; rows compared as whole lines;
// one trailing empty line ignored; output lines end in \n.
import { readFileSync, writeFileSync } from 'node:fs';

const id = process.argv[2];
const lines = readFileSync(`/input/${id}.in`, 'utf8').split(/\r?\n/); // CRLF or LF in, LF out
if (lines.at(-1) === '') lines.pop(); // final newline is not a row
if (lines.at(-1) === '') lines.pop(); // ignore one trailing empty line

const seen = new Set();
const out = lines.length ? [lines[0]] : []; // header seeded, never deduped against
for (let i = 1; i < lines.length; i++) {
  const before = seen.size;
  if (seen.add(lines[i]).size > before) out.push(lines[i]); // one hash lookup per row
}
writeFileSync(`/output/${id}.out`, out.length ? out.join('\n') + '\n' : '');
