// Fails the build when a page lost its structure: a bullet list collapsed onto one line, or a translation whose
// headings, list items, table rows, code fences or links do not match its English page.
//   node scripts/structure-check.mjs [--lang xx ...] [root]
// Each language is independent, so the build can run them side by side.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const args = process.argv.slice(2);
const only = [];
let root = 'src/content/docs';
for (let i = 0; i < args.length; i++) { if (args[i] === '--lang') only.push(args[++i]); else root = args[i]; }
const LANGS = ['ar', 'bg', 'de', 'el', 'es', 'fr', 'hi', 'it', 'ja', 'ko', 'nb', 'vi', 'zh-hans'];
const langs = only.length ? only : LANGS;

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []; });
const body = (t) => t.replace(/^---\n[\s\S]*?\n---\n/, '');
const structure = (t) => {
  const lines = body(t).split('\n');
  let fence = false, head = 0, item = 0, row = 0, fences = 0, links = 0;
  for (const l of lines) {
    if (/^\s*```/.test(l)) { fence = !fence; fences++; continue; }
    if (fence) continue;
    if (/^#{1,6}\s/.test(l)) head++;
    else if (/^\s*([-*+]|\d+\.)\s+\S/.test(l)) item++;
    else if (/^\s*\|/.test(l)) row++;
    links += (l.match(/\]\(/g) || []).length;
  }
  return { head, item, row, fences, links };
};
// "- A. - B." on one line is a list that lost its line breaks (the text outside code spans is checked).
const COLLAPSED = /^\s*([-*]) .*[.;:!?)。！？）`।：；] \1 \S/;
const PARA_INTO_LIST = /^(?!\s*([-*]|\d+\.) )(?!\s*[|#>]).*\S[.;:!?)。！？）`।：；] - (\*\*|`|\S)/;
const collapsed = (t) => {
  let fence = false; const hits = [];
  body(t).split('\n').forEach((l, i) => {
    if (/^\s*```/.test(l)) { fence = !fence; return; }
    const x = l.replace(/`[^`]*`/g, '`x`'); if (!fence && (COLLAPSED.test(x) || PARA_INTO_LIST.test(x))) hits.push(i + 1);
  });
  return hits;
};

// A fence that opens and closes on one line ("```json { ... } ```") swallows every paragraph after it into a code block, and an odd count of fences does the same.
const fenceProblems = (t) => {
  const out = []; const lines = body(t).split('\n'); let n = 0;
  lines.forEach((l, i) => { if (/^\s*```/.test(l)) { n++; if (/^\s*```.*\S.*```\s*$/.test(l)) out.push(`${i + 1}: a code fence opens and closes on one line`); } });
  if (n % 2) out.push('an odd number of code fences, so one never closes');
  return out;
};
const problems = [];
const enFiles = walk(root).filter((f) => !LANGS.includes(relative(root, f).split('/')[0]));
for (const f of enFiles) {
  const rel = relative(root, f);
  const en = readFileSync(f, 'utf8');
  if (!only.length) for (const n of collapsed(en)) problems.push(`${rel}:${n}: list collapsed onto one line`);
  for (const m of fenceProblems(en)) problems.push(`${rel}:${m}`);
  const se = structure(en);
  for (const l of langs) {
    const p = join(root, l, rel);
    if (!existsSync(p)) continue;
    const t = readFileSync(p, 'utf8');
    for (const n of collapsed(t)) problems.push(`${l}/${rel}:${n}: list collapsed onto one line`);
    for (const m of fenceProblems(t)) problems.push(`${l}/${rel}:${m}`);
    const st = structure(t);
    for (const k of Object.keys(se)) if (se[k] !== st[k]) problems.push(`${l}/${rel}: ${k} ${st[k]}, English has ${se[k]}`);
  }
}
if (problems.length) {
  console.error(`structure-check: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 200)) console.error('  ' + p);
  process.exit(1);
}
console.log(`structure-check: ${enFiles.length} English pages, ${langs.length} language(s), lists and structure match`);
