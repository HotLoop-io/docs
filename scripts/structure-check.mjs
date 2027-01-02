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
// split2.mjs: one splitter for every collapse shape, used on English lines and on translated lines alike
// A: "- a - b - c" / "* a * b"; B: "1. a 2. b 3. c"; C: a paragraph that runs into "k. x k+1. y".
function maskSpans(s) {
  // mask code spans, link targets and quoted runs so a " - " or " 2. " inside them is never a split point
  let out = s.replace(/`[^`]*`/g, (m) => 'x'.repeat(m.length));
  out = out.replace(/\]\([^)]*\)/g, (m) => 'x'.repeat(m.length));
  out = out.replace(/"[^"\n]*"/g, (m) => 'x'.repeat(m.length)).replace(/“[^”\n]*”/g, (m) => 'x'.repeat(m.length)).replace(/„[^“\n]*“/g, (m) => 'x'.repeat(m.length)).replace(/«[^»\n]*»/g, (m) => 'x'.repeat(m.length)).replace(/「[^」\n]*」/g, (m) => 'x'.repeat(m.length));
  return out;
}
function splitLine(line) {
  const ind = /^\s*/.exec(line)[0]; const body = line.slice(ind.length);
  const mk = maskSpans(body);
  let m = /^([-*]) \S/.exec(body);
  if (m) {
    const mark = m[1]; const cuts = [];
    for (let i = 1; i < body.length - 3; i++) if (mk[i] === ' ' && mk[i + 1] === mark && mk[i + 2] === ' ' && mk[i + 3] !== ' ') cuts.push(i);
    if (!cuts.length) return [line];
    const out = []; let p = 0; for (const c of cuts) { out.push(body.slice(p, c)); p = c + 1; } out.push(body.slice(p));
    return out.map((x, k) => (k === 0 ? ind + x : ind + x));
  }
  // numbered: find the longest sequential run of " k. " starting at the line start (B) or anywhere (C)
  const start = /^(\d+)\. \S/.exec(body);
  const tryRun = (from, first) => {
    const cuts = []; let k = first; let pos = from;
    for (;;) {
      const re = new RegExp(`\\s${k + 1}\\. (?=\\S)`, 'g'); re.lastIndex = pos; const mm = re.exec(mk);
      if (!mm) break; cuts.push(mm.index); pos = mm.index + mm[0].length; k++;
    }
    return cuts;
  };
  if (start) {
    const cuts = tryRun(0, Number(start[1]));
    if (!cuts.length) return [line];
    const out = []; let p = 0; for (const c of cuts) { out.push(body.slice(p, c)); p = c + 1; } out.push(body.slice(p));
    return out.map((x) => ind + x);
  }
  // C: a paragraph holding a run of two or more sequential numbers ("3. x 4. y")
  for (const mm of mk.matchAll(/(?<=[.;:!?)*`"”»」』。！？）।؟：；\]])\s(\d+)\. (?=\S)/g)) {
    const first = Number(mm[1]); const cuts = tryRun(mm.index + 1, first);
    if (cuts.length) {
      const parts = [body.slice(0, mm.index)]; let p = mm.index + 1; for (const c of cuts) { parts.push(body.slice(p, c)); p = c + 1; } parts.push(body.slice(p));
      return parts.map((x, k) => (k === 0 ? ind + x : x));
    }
  }
  return [line];
}

// allow-list for true prose that looks like a collapsed list: "page|start of the line" (none needed today)
const ALLOW = existsSync('scripts/structure-allow.json') ? JSON.parse(readFileSync('scripts/structure-allow.json', 'utf8')) : [];
const allowed = (rel, line) => ALLOW.some((a) => a.page === rel && line.trim().startsWith(a.line));
const runs = (t, rel) => {
  // outside fences and tables: a list item or a numbered step that holds the next one on the same line
  let fence = false; const hits = [];
  body(t).split('\n').forEach((l, i) => {
    if (/^\s*```/.test(l)) { fence = !fence; return; }
    if (fence || /^\s*\|/.test(l)) return;
    if (splitLine(l).length > 1 && !allowed(rel, l)) hits.push(i + 1);
  });
  return hits;
};
const problems = [];
const enFiles = walk(root).filter((f) => !LANGS.includes(relative(root, f).split('/')[0]));
for (const f of enFiles) {
  const rel = relative(root, f);
  const en = readFileSync(f, 'utf8');
  if (!only.length) for (const n of collapsed(en)) problems.push(`${rel}:${n}: list collapsed onto one line`);
  for (const m of fenceProblems(en)) problems.push(`${rel}:${m}`);
  if (!only.length) for (const n of runs(en, rel)) problems.push(`${rel}:${n}: items or numbered steps on one line`);
  const se = structure(en);
  for (const l of langs) {
    const p = join(root, l, rel);
    if (!existsSync(p)) continue;
    const t = readFileSync(p, 'utf8');
    for (const n of collapsed(t)) problems.push(`${l}/${rel}:${n}: list collapsed onto one line`);
    for (const m of fenceProblems(t)) problems.push(`${l}/${rel}:${m}`);
    for (const n of runs(t, rel)) problems.push(`${l}/${rel}:${n}: items or numbered steps on one line`);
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
