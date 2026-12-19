// CSV dedupe: header once, first occurrences in order (node main.mjs <id>)
import { readFileSync, writeFileSync } from 'node:fs';
const id = process.argv[2], seen = new Set();
const text = readFileSync(`/input/${id}.in`, 'utf8');
let out = '', first = true, start = 0, held = false, L = text.length;
const emit = line => { // header once, then first occurrences
  if (first) { out += line + '\n'; first = false; return; }
  const s = seen.size;
  seen.add(line); // one lookup/row: grows only on first sight
  if (seen.size > s) out += line + '\n';
};
while (start < L) {
  let nl = text.indexOf('\n', start); if (nl < 0) nl = L;
  const line = text.slice(start, nl < L && text.charCodeAt(nl - 1) === 13 ? nl - 1 : nl); // CRLF to LF
  if (!line) { if (held) emit(''); held = true; } // hold empty row until proven real
  else { if (held) { emit(''); held = false; } emit(line); }
  start = nl + 1;
} // held row: trailing empty line, dropped
writeFileSync(`/output/${id}.out`, out);
