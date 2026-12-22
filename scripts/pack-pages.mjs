// Packs the Astro build so a site root can serve it at /docs/.
//
//   node scripts/pack-pages.mjs [dist] [pages]
//
// Astro writes files at the root of dist/ and prefixes every URL with /docs.
// GitHub Pages with a custom domain, and the hotloop.io nginx image, both serve
// from a site root, so this copies dist into pages/docs. The companion site
// drops that tree into its own root and answers https://hotloop.io/docs/.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
const pages = process.argv[3] || 'pages';
rmSync(pages, { recursive: true, force: true });
mkdirSync(join(pages, 'docs'), { recursive: true });
cpSync(dist, join(pages, 'docs'), { recursive: true });
// GitHub Pages reads CNAME from the artifact root, not from /docs.
const customDomain = existsSync(join(dist, 'CNAME'));
if (customDomain) cpSync(join(dist, 'CNAME'), join(pages, 'CNAME'));
// With no custom domain the docs are the project site, hotloop-io.github.io/docs/. The hotloop.io pod asks it for /docs/<page>, which
// Pages maps to <page> at the artifact root, so the build is also packed at the root.
if (!customDomain) cpSync(dist, pages, { recursive: true });

// Old links. Before the move every page answered at the root of docs.hotloop.io, so each old path
// /x/ gets a page that lands on /docs/x/, and the root lands on /docs/. They are generated from the
// build itself, so no page is missed. The canonical link names the hotloop.io address.
// /docs itself is the real tree, so a route that starts with docs is left to it.
function* routes(dir, rel = '') {
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) yield* routes(dir, r);
    else if (e.name === 'index.html') yield rel;
  }
}
let redirects = 0;
for (const r of customDomain ? routes(dist) : []) {
  if (r === 'docs' || r.startsWith('docs/')) continue;
  const to = r ? `/docs/${r}/` : '/docs/';
  const out = join(pages, r);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>hotloop.io${to}</title><link rel="canonical" href="https://hotloop.io${to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><a href="${to}">hotloop.io${to}</a></body></html>\n`);
  redirects++;
}
console.log(`pack-pages: ${redirects} old paths land on /docs`);
console.log(`pack-pages: ${dist} -> ${pages}/docs`);
