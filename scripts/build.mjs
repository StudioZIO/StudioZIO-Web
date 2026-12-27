import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  allCssBundles,
  allJsAssets,
  buildSearchScript,
  contentHash
} from '../src/assets.mjs';
import { notes, notesNewestFirst } from '../src/notes.mjs';
import {
  HUB_ORIGIN,
  renderCommunity,
  renderCommunityQuestions,
  renderCommunityIdeas,
  renderCommunityCompatibility,
  renderCommunityKnownIssues,
  renderCommunityRoadmap,
  renderContact,
  renderHome,
  renderProductSonavyr,
  renderProductNovyra,
  renderProductVeyra,
  renderNotFound,
  renderNote,
  renderNotes,
  renderPress,
  renderProducts,
  renderProductInflator,
  renderProductMaximizer,
  renderProductCompressor,
  renderProductDeEsser,
  renderProductEverything,
  renderSearch,
  renderPrivacy,
  renderEarlyAccess,
  EARLY_ACCESS_ENABLED,
  PRESS_KIT_FILE,
  SONAVYR_GUIDE_FILE,
} from '../src/site.mjs';
import { extract } from './search_text.mjs';
import { validateSource } from './validate.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* The feed carries note headings and standfirsts written for people, so an
   ampersand or a quotation mark in one of them would otherwise produce XML no
   reader will parse. */
function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
const outputRoot = resolve(projectRoot, 'dist');

validateSource();
await rm(outputRoot, { recursive: true, force: true });

/* One manifest, three consumers: the files written, the sitemap, and the
   canonical each page declares. Deriving the sitemap from the same list the
   build writes is what stops it drifting into advertising URLs that do not
   exist -- which is exactly what the Tempo Delay sitemap had done.
   404.html carries `indexable: false`: it is a real output but never a search
   result, so it is written and never listed. */
const routes = [
  { file: 'products/sonavyr/index.html', url: '/products/sonavyr/', render: renderProductSonavyr, indexable: true },
  { file: 'products/novyra/index.html', url: '/products/novyra/', render: renderProductNovyra, indexable: true },
  { file: 'products/veyra/index.html', url: '/products/veyra/', render: renderProductVeyra, indexable: true },
  { file: 'index.html', url: '/', render: renderHome, indexable: true },
  { file: 'products/index.html', url: '/products/', render: renderProducts, indexable: true },
  { file: 'products/everything/index.html', url: '/products/everything/', render: renderProductEverything, indexable: true },
  { file: 'products/inflator/index.html', url: '/products/inflator/', render: renderProductInflator, indexable: true },
  { file: 'products/maximizer/index.html', url: '/products/maximizer/', render: renderProductMaximizer, indexable: true },
  { file: 'products/compressor/index.html', url: '/products/compressor/', render: renderProductCompressor, indexable: true },
  { file: 'products/de-esser/index.html', url: '/products/de-esser/', render: renderProductDeEsser, indexable: true },
  { file: 'contact/index.html', url: '/contact/', render: renderContact, indexable: true },
  { file: 'notes/index.html', url: '/notes/', render: renderNotes, indexable: true },
  ...notes.map((note) => ({
    file: `notes/${note.slug}/index.html`,
    url: `/notes/${note.slug}/`,
    render: () => renderNote(note.slug),
    indexable: true
  })),
  { file: 'press/index.html', url: '/press/', render: renderPress, indexable: true },
  { file: 'community/index.html', url: '/community/', render: renderCommunity, indexable: true },
  { file: 'community/questions/index.html', url: '/community/questions/', render: renderCommunityQuestions, indexable: true },
  { file: 'community/ideas/index.html', url: '/community/ideas/', render: renderCommunityIdeas, indexable: true },
  { file: 'community/compatibility/index.html', url: '/community/compatibility/', render: renderCommunityCompatibility, indexable: true },
  { file: 'community/known-issues/index.html', url: '/community/known-issues/', render: renderCommunityKnownIssues, indexable: true },
  { file: 'community/roadmap/index.html', url: '/community/roadmap/', render: renderCommunityRoadmap, indexable: true },
  /* Indexed: false, not because the page is private, but because a search
     result whose destination is the search box helps nobody. It is a real
     page with a canonical and a sitemap entry; it just never matches. */
  { file: 'search/index.html', url: '/search/', render: renderSearch, indexable: true, searchable: false },
  { file: 'privacy/index.html', url: '/privacy/', render: renderPrivacy, indexable: true },
  ...(EARLY_ACCESS_ENABLED
    ? [{ file: 'early-access/index.html', url: '/early-access/', render: renderEarlyAccess, indexable: true }]
    : []),
  { file: '404.html', url: null, render: renderNotFound, indexable: false }
];

// Render all routes except /search/ first so the search index can be fingerprinted
// and wired directly into search.js and /search/index.html.
const outputs = new Map();
for (const route of routes) {
  if (route.file === 'search/index.html') continue;
  outputs.set(route.file, route.render());
}

await mkdir(resolve(outputRoot, 'assets'), { recursive: true });

// Assemble and fingerprint the search index from the freshly rendered HTML.
const externalIndex = JSON.parse(
  await readFile(resolve(projectRoot, 'src/search-external.json'), 'utf8')
);

const hubPages = routes
  .filter((route) => route.indexable && route.searchable !== false)
  .map((route) => ({
    site: 'hub',
    siteLabel: 'Hub',
    ...extract(outputs.get(route.file), `${HUB_ORIGIN}${route.url}`)
  }));

const searchIndexJson = `${JSON.stringify({
  sites: [{ key: 'hub', label: 'Hub', origin: HUB_ORIGIN }, ...externalIndex.sites],
  externalSnapshotTakenOn: externalIndex.takenOn,
  pages: [...hubPages, ...externalIndex.pages]
})}\n`;
const searchIndexFile = `search-index-${contentHash(searchIndexJson)}.json`;
const searchIndexUrl = `/assets/${searchIndexFile}`;
const searchScript = buildSearchScript(searchIndexUrl);

outputs.set(
  'search/index.html',
  renderSearch({
    searchIndexUrl,
    searchScriptUrl: searchScript.url,
    searchScriptIntegrity: searchScript.integrity
  })
);

for (const [relativePath, content] of outputs) {
  const destination = resolve(outputRoot, relativePath);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, content, 'utf8');
}

// Write minified, content-hashed CSS bundles.
for (const bundle of allCssBundles()) {
  await writeFile(resolve(outputRoot, 'assets', bundle.file), bundle.content, 'utf8');
}

// Write minified, content-hashed JS files and syntax-check every emitted file.
const emittedJsPaths = [];
for (const [name, asset] of allJsAssets()) {
  if (name === 'search.js') continue;
  if (name === 'early-access.js' && !EARLY_ACCESS_ENABLED) continue;
  const dest = resolve(outputRoot, 'assets', asset.file);
  await writeFile(dest, asset.content, 'utf8');
  emittedJsPaths.push(dest);
}

const searchScriptDest = resolve(outputRoot, 'assets', searchScript.file);
await writeFile(searchScriptDest, searchScript.content, 'utf8');
emittedJsPaths.push(searchScriptDest);

for (const jsPath of emittedJsPaths) {
  execFileSync(process.execPath, ['--check', jsPath], { stdio: 'pipe' });
}

await writeFile(resolve(outputRoot, 'assets', searchIndexFile), searchIndexJson, 'utf8');

await cp(resolve(projectRoot, 'src/fonts'), resolve(outputRoot, 'assets/fonts'), { recursive: true });
await cp(resolve(projectRoot, 'src/favicon.svg'), resolve(outputRoot, 'assets/favicon.svg'));
await cp(resolve(projectRoot, 'src/speculation-rules.json'), resolve(outputRoot, 'assets/speculation-rules.json'));
await cp(resolve(projectRoot, 'src/og'), resolve(outputRoot, 'assets/og'), { recursive: true });
await cp(resolve(projectRoot, 'src/media'), resolve(outputRoot, 'assets/media'), { recursive: true });
await cp(resolve(projectRoot, 'src/press'), resolve(outputRoot, 'assets/press'), { recursive: true });
await cp(resolve(projectRoot, 'src/notes-figures'), resolve(outputRoot, 'assets/notes'), { recursive: true });

// Verify every /assets/ reference in built HTML resolves to an actual emitted file.
for (const [relativePath, html] of outputs) {
  for (const [, assetRef] of html.matchAll(/(?:href|src)="(\/assets\/[^"?#]+)"/g)) {
    const filePath = resolve(outputRoot, assetRef.slice(1));
    if (!existsSync(filePath)) {
      throw new Error(`Built page ${relativePath} references missing asset ${assetRef}`);
    }
  }
  for (const [, srcset] of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
    for (const part of srcset.split(',')) {
      const ref = part.trim().split(/\s+/)[0];
      if (!ref || !ref.startsWith('/assets/')) continue;
      const filePath = resolve(outputRoot, ref.slice(1));
      if (!existsSync(filePath)) {
        throw new Error(`Built page ${relativePath} references missing srcset asset ${ref}`);
      }
    }
  }
}

const noteDates = new Map(notes.map((note) => [`/notes/${note.slug}/`, note.published]));
const indexableRoutes = routes.filter((route) => route.indexable);
const indexableUrls = indexableRoutes.map((route) => `${HUB_ORIGIN}${route.url}`);

await writeFile(
  resolve(outputRoot, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n`
    + `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + indexableRoutes
      .map((route) => {
        const date = noteDates.get(route.url);
        return `  <url>\n    <loc>${HUB_ORIGIN}${route.url}</loc>\n`
          + (date ? `    <lastmod>${date}</lastmod>\n` : '')
          + '  </url>\n';
      })
      .join('')
    + `</urlset>\n`,
  'utf8'
);

const feedItems = notesNewestFirst()
  .map((note) => {
    const url = `${HUB_ORIGIN}/notes/${note.slug}/`;
    return `    <item>\n`
      + `      <title>${escapeXml(note.heading)}</title>\n`
      + `      <link>${url}</link>\n`
      + `      <guid isPermaLink="true">${url}</guid>\n`
      + `      <pubDate>${new Date(`${note.published}T09:00:00Z`).toUTCString()}</pubDate>\n`
      + `      <description>${escapeXml(note.standfirst)}</description>\n`
      + `    </item>\n`;
  })
  .join('');

await writeFile(
  resolve(outputRoot, 'feed.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n`
    + `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n`
    + `  <channel>\n`
    + `    <title>StudioZIO technical notes</title>\n`
    + `    <link>${HUB_ORIGIN}/notes/</link>\n`
    + `    <atom:link href="${HUB_ORIGIN}/feed.xml" rel="self" type="application/rss+xml"/>\n`
    + `    <description>Measurement and design notes from StudioZIO: what the plug-ins report, and why they behave that way.</description>\n`
    + `    <language>en</language>\n`
    + feedItems
    + `  </channel>\n`
    + `</rss>\n`,
  'utf8'
);

await writeFile(
  resolve(outputRoot, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${HUB_ORIGIN}/sitemap.xml\n`,
  'utf8'
);

// RFC 9116 vulnerability disclosure policy.
await mkdir(resolve(outputRoot, '.well-known'), { recursive: true });
await writeFile(
  resolve(outputRoot, '.well-known/security.txt'),
  `Contact: mailto:studiozioplugins@gmail.com\n`
    + `Contact: ${HUB_ORIGIN}/contact/\n`
    + `Expires: 2027-12-27T00:00:00.000Z\n`
    + `Preferred-Languages: en, tr\n`
    + `Canonical: ${HUB_ORIGIN}/.well-known/security.txt\n`,
  'utf8'
);

for (const file of [PRESS_KIT_FILE, SONAVYR_GUIDE_FILE]) {
  const pressKit = resolve(outputRoot, 'assets/press', file);
  if (!existsSync(pressKit)) {
    throw new Error(`The press page offers ${file} but the build did not write it to dist/assets/press/`);
  }
  if (statSync(pressKit).size === 0) {
    throw new Error(`${file} copied into dist/assets/press/ as an empty file`);
  }
}

console.log(`Built ${outputs.size} HTML pages, ${allCssBundles().length} CSS bundles, ${emittedJsPaths.length} scripts, and a ${indexableUrls.length}-URL sitemap into dist/`);
