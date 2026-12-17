#!/usr/bin/env python3
"""Fastest CSV Dedupe Sprint in Node (v1).

Gate (sealed RULES): program writes /output/entry.txt, UTF-8,
1-1000 chars, not only whitespace. Per the rules the entry
text IS the Node program main.mjs; a judge model compares
two such programs at a time.

Judge criteria, in order (from the sealed judge brief):
1. Completeness: a complete main.mjs that reads a CSV and
   writes the deduplicated CSV; anything less loses.
2. Correct dedupe logic: exact duplicate data rows removed
   keeping first occurrence and original order, rows compared
   as whole lines, one trailing empty line ignored, header
   printed once unchanged, every output line ends with \n.
3. Speed on large inputs: few passes, no needless per-row
   work, fast set lookups.
4. Leanness: short, economical, no dead weight.
5. Clarity: readable structure and names.

Candidates judged against the criteria:
- VARIANT A (streaming): readline over createReadStream,
  Set, write each kept row as it arrives. Correct (2) and
  low-memory, but async plumbing and per-line writes cost
  lines (4) and time on ordinary files (3); the header and
  trailing-empty-line handling hide inside event handlers (5).
- VARIANT B (whole-file): readFileSync, one split, one index
  loop, Set, one join. Same correctness (2), fewest passes
  and one hash lookup per row via the size-grows-on-add
  idiom (3), shortest complete form (4), and each rule of
  the spec is one visible line (5).
- Line-ending sub-choice inside B: split('\\n') plus a
  per-row \\r strip vs split(/\\r?\\n/). The regex split
  normalizes CRLF and LF in the same single pass with less
  code; output is LF-only either way, matching "every
  output line ending with a newline".

WINNER: VARIANT B (819 chars). Correctness points the judge
can see: header seeded into the output but never into the
seen-set, so a data row equal to the header survives once;
the final newline is popped as a terminator, then one more
pop ignores a single trailing empty line; Set insertion
order is never relied on, first-occurrence order comes from
the single forward pass.
"""
import os

ENTRY = r'''// CSV dedupe: header once, first occurrences kept in order. Usage: node main.mjs <id>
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
'''


def main():
    assert 1 <= len(ENTRY) <= 1000, len(ENTRY)
    assert ENTRY.strip() and ENTRY.encode("utf-8").decode("utf-8") == ENTRY
    # Completeness (criterion 1): a runnable main.mjs, spec paths:
    assert "from 'node:fs'" in ENTRY and "process.argv[2]" in ENTRY
    assert "/input/" in ENTRY and ".in`" in ENTRY
    assert "/output/" in ENTRY and ".out`" in ENTRY
    # Correctness tokens (criterion 2): Set dedupe, header seeded
    # into output only, trailing-empty-line pops, LF-terminated join.
    assert "new Set()" in ENTRY and "seen.add(lines[i])" in ENTRY
    assert "[lines[0]]" in ENTRY and ENTRY.count("lines.pop()") == 2
    assert "out.join('\\n') + '\\n'" in ENTRY
    # Speed token (criterion 3): one hash lookup per row.
    assert "seen.size > size" in ENTRY
    # The size-grows idiom must stay the only membership test:
    # a seen.has() would double the per-row lookups.
    assert "seen.has" not in ENTRY
    # Structure guards: the dedupe loop starts at row 1, so the
    # header (row 0) can never enter the seen-set; the source
    # itself is LF-only (the only \r is regex text), ends with
    # a newline, and is a single self-contained module.
    assert "for (let i = 1; i < lines.length; i++)" in ENTRY
    assert ENTRY.count("seen.add(") == 1 and "\r" not in ENTRY
    assert ENTRY.endswith("\n") and ENTRY.count("import ") == 1
    out_dir = "/output" if os.path.isdir("/output") else "output"
    os.makedirs(out_dir, exist_ok=True)
    try:
        os.chmod(out_dir, 0o755)
    except OSError:
        pass
    path = os.path.join(out_dir, "entry.txt")
    tmp_path = path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(ENTRY)
    try:
        os.chmod(tmp_path, 0o644)
    except OSError:
        pass
    os.replace(tmp_path, path)
    try:
        os.chmod(path, 0o644)
    except OSError:
        pass
    with open(path, "rb") as f:
        landed = f.read()
    assert landed == ENTRY.encode("utf-8"), landed
    print(f"wrote {path} ({len(ENTRY)} chars)")


if __name__ == "__main__":
    main()
