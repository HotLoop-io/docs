// HotLoop copy names no Raspberry Pi: it runs on any low-cost box next to a machine (Language Guide). The Vale rule only reads the English
// pages of hotloop.io, so a translation or a docs page could still name it. This reads the text of EVERY built page in every language
// and holds each page to a ratchet: a page's count of "Raspberry Pi" may go down and never up, and a new page starts at zero.
//
// A bare "Pi" or "Pis" counts only when no Latin letter, accented or not, touches it, so the Italian "Più" and "Piè" never count.
//
//   node scripts/raspberry-gate.mjs [dist] [--write-baseline]
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const writeBase = args.includes('--write-baseline');
const dist = resolve(ROOT, args.find((a) => !a.startsWith('--')) || 'dist');
const walk = (d, o = []) => { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const now = {};
for (const f of walk(dist).filter((f) => f.endsWith('index.html'))) {
  const route = relative(dist, dirname(f)).split(sep).join('/') || 'home';
  const root = parse(readFileSync(f, 'utf8'));
  const main = root.querySelector('main') || root;
  main.querySelectorAll('script,style,svg').forEach((e) => e.remove());
  const n = (main.text.match(/Raspberry[\s\u00a0-]*Pi|(?<![A-Za-z0-9\u00C0-\u024F])Pis?(?![A-Za-z0-9\u00C0-\u024F])|树莓派/g) || []).length;
  if (n) now[route] = n;
}
const baseFile = join(ROOT, 'sales-voice-gate/raspberry-pi-baseline.json');
if (writeBase) {
  writeFileSync(baseFile, JSON.stringify(Object.fromEntries(Object.entries(now).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n');
  console.log(`raspberry-gate: baseline written for ${Object.keys(now).length} pages`);
  process.exit(0);
}
const base = existsSync(baseFile) ? JSON.parse(readFileSync(baseFile, 'utf8')) : {};
const worse = Object.entries(now).filter(([r, n]) => n > (base[r] || 0)).map(([r, n]) => `${r}: ${base[r] || 0} -> ${n}`);
if (worse.length) {
  console.error(`raspberry-gate: ${worse.length} page(s) name a Raspberry Pi. Say it runs on any low-cost box next to a machine.`);
  for (const w of worse) console.error('  FAIL  ' + w);
  process.exit(1);
}
const left = Object.values(now).reduce((a, b) => a + b, 0);
console.log(`raspberry-gate: every page at or under its baseline (${Object.keys(now).length} pages still name it, ${left} mention(s) left to remove, in every language)`);
