// Packs the Astro build so a site root can serve it at /docs/.
//
//   node scripts/pack-pages.mjs [dist] [pages]
//
// Astro writes files at the root of dist/ and prefixes every URL with /docs.
// GitHub Pages with a custom domain, and the hotloop.io nginx image, both serve
// from a site root, so this copies dist into pages/docs. The companion site
// drops that tree into its own root and answers https://hotloop.io/docs/.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
const pages = process.argv[3] || 'pages';
rmSync(pages, { recursive: true, force: true });
mkdirSync(join(pages, 'docs'), { recursive: true });
cpSync(dist, join(pages, 'docs'), { recursive: true });
// GitHub Pages reads CNAME from the artifact root, not from /docs.
if (existsSync(join(dist, 'CNAME'))) cpSync(join(dist, 'CNAME'), join(pages, 'CNAME'));
console.log(`pack-pages: ${dist} -> ${pages}/docs`);
