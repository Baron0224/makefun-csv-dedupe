// Test harness for main.mjs: writes /input/tN.in, runs node main.mjs tN, compares /output/tN.out.
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const cases = [
  ['basic dupes', 'id,name\n1,a\n2,b\n1,a\n3,c\n2,b\n', 'id,name\n1,a\n2,b\n3,c\n'],
  ['header repeated as data row kept once', 'h\nh\nh\n', 'h\nh\n'],
  ['single trailing empty line ignored', 'h\n1\n\n', 'h\n1\n'],
  ['no trailing newline', 'h\n1\n1', 'h\n1\n'],
  ['header only with newline', 'h\n', 'h\n'],
  ['header only no newline', 'h', 'h\n'],
  ['all rows identical', 'h\nx\nx\nx\n', 'h\nx\n'],
  ['CRLF input normalized to LF', 'h\r\n1\r\n1\r\n2\r\n', 'h\n1\n2\n'],
  ['empty file', '', ''],
  ['empty line mid-data kept once', 'h\n\n1\n\n', 'h\n\n1\n'],
  ['two trailing blank lines: one empty row survives', 'h\n1\n\n\n', 'h\n1\n\n'],
  ['order preserved, interleaved dupes', 'h\nb\na\nb\nc\na\n', 'h\nb\na\nc\n'],
  ['whole-line compare: trailing space matters', 'h\na \na\na \n', 'h\na \na\n'],
  ['quoted commas are just line text', 'h\n"a,b",1\n"a,b",1\n"a,b",2\n', 'h\n"a,b",1\n"a,b",2\n'],
  ['only a newline', '\n', ''],
  ['mixed LF and CRLF', 'h\n1\r\n1\n2\r\n', 'h\n1\n2\n'],
  ['two newlines: empty header survives', '\n\n', '\n'],
  ['CRLF only: empty', '\r\n', ''],
  ['lone CR at EOF kept as row text', 'h\r', 'h\r\n'],
  ['lone CR last row kept', 'h\n\r', 'h\n\r\n'],
  ['empty header plus empty row', '\n\n1\n', '\n\n1\n'],
  ['CRLF trailing empty line ignored', 'h\r\n\r\n', 'h\n'],
  ['double CR before LF: one CR is row text', 'a\r\r\nb\n', 'a\r\nb\n'],
  ['empty fields dedupe as whole lines', 'h\n,,\n,,\n,\n', 'h\n,,\n,\n'],
  ['empty header with data', '\n1\n1\n', '\n1\n'],
  ['blank runs collapse to one empty row', 'h\n\n\n1\n\n\n', 'h\n\n1\n'],
  ['very long row dedupes', 'h\n' + 'y'.repeat(5000) + '\n' + 'y'.repeat(5000) + '\n', 'h\n' + 'y'.repeat(5000) + '\n'],
  ['unicode rows', 'h\né\né\nü\n', 'h\né\nü\n'],
];

let pass = 0;
cases.forEach(([name, input, expected], i) => {
  const id = `t${i}`;
  writeFileSync(`/input/${id}.in`, input);
  execFileSync('node', ['main.mjs', id], { cwd: import.meta.dirname });
  const got = readFileSync(`/output/${id}.out`, 'utf8');
  const ok = got === expected;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) console.log(`  input:    ${JSON.stringify(input)}\n  expected: ${JSON.stringify(expected)}\n  got:      ${JSON.stringify(got)}`);
});

// Perf sanity: 200k rows, ~50% dupes, LF and CRLF.
const rows = ['h'];
for (let i = 0; i < 200000; i++) rows.push(`row${i % 100000},v${i % 100000}`);
let perfOk = true;
for (const [name, eol] of [['LF', '\n'], ['CRLF', '\r\n']]) {
  writeFileSync('/input/big.in', rows.join(eol) + eol);
  const t0 = performance.now();
  execFileSync('node', ['main.mjs', 'big'], { cwd: import.meta.dirname });
  const ms = performance.now() - t0;
  const outLines = readFileSync('/output/big.out', 'utf8').split('\n').length - 1;
  console.log(`perf ${name}: 200k rows in ${ms.toFixed(0)} ms (incl. node startup), output lines=${outLines} (expect 100001)`);
  if (outLines !== 100001) perfOk = false;
}

console.log(`\n${pass}/${cases.length} cases passed`);
process.exit(pass === cases.length && perfOk ? 0 : 1);
