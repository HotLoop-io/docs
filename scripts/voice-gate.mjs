// The sales-voice gate on the built site. Every English docs page's copy goes through Beacon's Vale rules
// (sales-voice-gate/vale-gate, from Eric's gate) and the build fails when a page breaks one:
//
//   node scripts/voice-gate.mjs [dist] [--write-baseline]
//
// Every rule is a ratchet on the docs. sales-voice-gate/baseline.json holds each page's count per rule (hedges, dead
// CTAs, disclaimers, "aligned" on a standard, banned words, speed claims buyers argue with, grade 8, sentences of 20
// words): a page may go down and never up, and a new page starts at zero or fails. Docs stay exactly true, and a
// translated page re-translates with any English change, so a hit already on a page comes down with that page's next edit.
// Page length is printed only.
// Vale is the pinned release below, fetched once into node_modules/.cache and checked against its published sha256.
// Translated pages and the legal text are not scanned: the rules are English rules.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, rmSync, existsSync, chmodSync } from 'node:fs';
import { join, relative, sep, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const writeBase = args.includes('--write-baseline');
const dist = resolve(ROOT, args.find((a) => !a.startsWith('--')) || 'dist');
const VALE = { version: '3.27.0', sha256: 'c80d62f6bce87b81843ac5b512a26e63213927b957adba0a64fc594570da2000' };
const INFO = new Set(['SalesVoice.HeroLength', 'SalesVoice.PageLength', 'SalesVoice.GuideHeading', 'SalesVoice.GuideSupportHours', 'SalesVoice.GuideOpenSource', 'SalesVoice.GuideFailoverTime']); // warnings a human reviews
// GuideBrand (EmberNET against EmberNet) waits for Patrick's call between the guide's casing and his 2026-10-21 spelling rule; its hits are dropped.
const OFF = new Set(['SalesVoice.GuideBrand']);
const SKIP = new Set(['404', 'license', 'terms', 'es', 'fr', 'it', 'de', 'nb', 'bg', 'el', 'ko', 'ja', 'vi', 'hi', 'zh-hans', 'ar']);

async function vale() {
  if (process.env.VALE) return process.env.VALE;
  const onPath = spawnSync('vale', ['--version'], { encoding: 'utf8' });
  if (onPath.status === 0 && onPath.stdout.includes(VALE.version)) return 'vale';
  const dir = join(ROOT, 'node_modules/.cache/vale', VALE.version);
  const bin = join(dir, 'vale');
  if (existsSync(bin)) return bin;
  mkdirSync(dir, { recursive: true });
  const url = `https://github.com/vale-cli/vale/releases/download/v${VALE.version}/vale_${VALE.version}_Linux_64-bit.tar.gz`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`voice-gate: could not fetch Vale ${VALE.version}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const sum = createHash('sha256').update(buf).digest('hex');
  if (sum !== VALE.sha256) throw new Error(`voice-gate: Vale tarball sha256 ${sum} is not the pinned ${VALE.sha256}`);
  writeFileSync(join(dir, 'vale.tgz'), buf);
  const t = spawnSync('tar', ['xzf', join(dir, 'vale.tgz'), '-C', dir, 'vale'], { encoding: 'utf8' });
  if (t.status !== 0) throw new Error('voice-gate: could not unpack Vale: ' + t.stderr);
  chmodSync(bin, 0o755);
  return bin;
}

const walk = (d, o = []) => { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };

// One markdown file per page, named for its site so the site rules apply (docs.hotloop.io__<slug>.page.md).
// The prefix stays docs.hotloop.io so Vale keeps the docs rules; hotloop.io*.md would turn on the marketing Raspberry Pi rule.
const work = join(ROOT, 'node_modules/.cache/voice-gate-copy');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const pages = new Map();
for (const f of walk(dist).filter((f) => f.endsWith('index.html'))) {
  const rel = relative(dist, dirname(f));
  const route = rel === '' ? 'home' : rel;
  if (SKIP.has(route.split(sep)[0])) continue;
  const root = parse(readFileSync(f, 'utf8'));
  // Astro's redirect stubs are not a page of copy. Vale would grade "Redirecting from …".
  if (root.querySelector('meta[http-equiv="refresh"]')) continue;
  const main = root.querySelector('main .sl-markdown-content, main') || root;
  main.querySelectorAll('script,style,svg,nav,footer,header').forEach((e) => e.remove());
  const lines = [];
  for (const el of main.querySelectorAll('h1,h2,h3,p,li,button,a')) {
    if (el.tagName !== 'A' && el.querySelector('a') && el.tagName === 'LI') continue;
    const text = el.text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    lines.push((el.tagName === 'H1' ? '# ' : /^H[23]$/.test(el.tagName) ? '## ' : '') + text + '\n');
  }
  const name = `docs.hotloop.io__${route.split(sep).join('-')}.page.md`;
  writeFileSync(join(work, name), lines.join('\n'));
  pages.set(name, route);
}

const bin = await vale();
const cfg = join(ROOT, 'sales-voice-gate/vale-gate/.vale.ini');
const run = spawnSync(bin, ['--config', cfg, '--output=JSON', work], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
if (!run.stdout || (run.status !== 0 && run.status !== 1)) {
  console.error('voice-gate: Vale did not run: ' + (run.stderr || run.error || run.status));
  process.exit(2);
}
const result = JSON.parse(run.stdout);

const counts = {};
const info = {};
for (const [file, alerts] of Object.entries(result)) {
  const route = pages.get(file.split(sep).pop());
  for (const a of alerts) {
    if (OFF.has(a.Check)) continue;
    if (INFO.has(a.Check)) info[a.Check] = (info[a.Check] || 0) + 1;
    else { const k = a.Check.split('.')[1]; ((counts[route] ??= {})[k] = (counts[route][k] || 0) + 1); }
  }
}

const baseFile = join(ROOT, 'sales-voice-gate/baseline.json');
if (writeBase) {
  const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(baseFile, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`voice-gate: baseline written for ${Object.keys(sorted).length} pages`);
}
const base = existsSync(baseFile) ? JSON.parse(readFileSync(baseFile, 'utf8')) : {};
const worse = [];
let improved = 0;
for (const route of pages.values()) {
  const now = counts[route] || {};
  const was = base[route] || {};
  for (const k of new Set([...Object.keys(now), ...Object.keys(was)])) {
    if ((now[k] || 0) > (was[k] || 0)) worse.push(`${route}: ${k} ${was[k] || 0} -> ${now[k]}`);
    else if ((now[k] || 0) < (was[k] || 0)) improved++;
  }
}
if (worse.length && !writeBase) {
  console.error(`voice-gate: ${worse.length} problem(s) in the copy:`);
  for (const w of worse) console.error('  FAIL  ' + w);
  process.exit(1);
}
console.log(`voice-gate: ${pages.size} English pages at or under the baseline (${improved} count(s) below it; page-length notes ${info['SalesVoice.PageLength'] || 0}, hero-length notes ${info['SalesVoice.HeroLength'] || 0})`);
