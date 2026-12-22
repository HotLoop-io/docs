// Prefixes every root-relative URL in the built site with /docs.
//
//   node scripts/prefix-base.mjs [dist]
//
// Astro's `base` covers Starlight chrome, hashed assets and the sitemap. Markdown
// links, raw HTML in pages, hero buttons and Pagefind result URLs still come out
// as /install/ or /embernet-install/..., which would leave the docs and land on
// hotloop.io. This pass runs after `astro build` and before the SEO audit.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const dist = process.argv[2] || 'dist';
const BASE = '/docs';

const walk = (dir, out = []) => {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
};

const prefixPath = (path) => {
  if (!path.startsWith('/') || path.startsWith('//') || path === BASE || path.startsWith(`${BASE}/`)) return path;
  return path === '/' ? `${BASE}/` : `${BASE}${path}`;
};

const rewrite = (text) =>
  text
    .replace(/\b(href|src|poster|action)=("|')\/(?!\/|docs(?:\/|$))/g, `$1=$2${BASE}/`)
    .replace(/\b(href|src|poster|action)=("|')\/("|')/g, `$1=$2${BASE}/$3`)
    .replace(/url\(\s*(['"]?)\/(?!\/|docs(?:\/|$))/g, `url($1${BASE}/`)
    .replace(/"url"\s*:\s*"\/(?!\/|docs(?:\/|$))/g, `"url":"${BASE}/`)
    .replace(/"url"\s*:\s*"\/"/g, `"url":"${BASE}/"`);

let files = 0;
for (const file of walk(dist)) {
  const raw = readFileSync(file);
  const gz = raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b;
  let text;
  try {
    text = (gz ? gunzipSync(raw) : raw).toString('utf8');
  } catch {
    continue;
  }
  if (!/\.(html|css|js|mjs|json|xml|txt|svg|webmanifest|pf_fragment|pf_meta)$/i.test(file) && !text.startsWith('pagefind_')) continue;
  const next = rewrite(text);
  if (next !== text) {
    writeFileSync(file, gz ? gzipSync(Buffer.from(next)) : next);
    files++;
  }
}
console.log(`prefix-base: rewrote ${files} file(s) under ${BASE}/`);
