import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogProducts as products } from '../src/catalog.mjs';
import { notes } from '../src/notes.mjs';

const origin = 'https://www.studiozio.tech';
const paths = ['index.html', 'products/index.html', 'products/sonavyr/index.html', 'products/novyra/index.html', 'products/veyra/index.html', 'contact/index.html', 'notes/index.html', 'notes/expected-true-peak/index.html', 'press/index.html', '404.html', 'sitemap.xml', 'feed.xml'];
const baseline = {
  files: Object.fromEntries(paths.map(path => [path, readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8')])),
  hosting: JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
};

function verify({ files, hosting }) {
  const page = files['products/index.html'];
  assert.ok(page, 'Built catalogue page missing');
  assert.ok(page.includes(`<link rel="canonical" href="${origin}/products/">`), 'Catalogue canonical drift');
  assert.equal(hosting.trailingSlash, true);
  assert.ok(!hosting.redirects.some(({ source }) => ['/products', '/products/'].includes(source)), 'Catalogue redirected');
  const urls = [...files['sitemap.xml'].matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  /* Built from the same note list the routes are, so adding a note does not
     need this line edited -- but the surrounding order is still asserted
     literally, because a note silently dropping out of the sitemap is exactly
     the regression this file exists to catch. */
  const expectedUrls = [
    '/products/sonavyr/',
    '/products/novyra/',
    '/products/veyra/',
    '/',
    '/products/',
    '/products/everything/',
    '/products/inflator/',
    '/products/maximizer/',
    '/products/compressor/',
    '/products/de-esser/',
    '/contact/',
    '/notes/',
    ...notes.map(note => `/notes/${note.slug}/`),
    '/press/',
    '/community/',
    '/community/questions/',
    '/community/ideas/',
    '/community/compatibility/',
    '/community/known-issues/',
    '/community/roadmap/',
    '/search/',
    '/privacy/',
    '/early-access/'
  ];
  assert.deepEqual(urls, expectedUrls.map(path => origin + path));
  /* The feed is a published artifact like the sitemap, and it goes stale the
     same silent way: one note per item, each dated from the note's own field,
     newest first. A feed that has drifted from the library is worse than no
     feed, because a subscriber believes it. */
  const feed = files['feed.xml'];
  const feedItems = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
  assert.equal(feedItems.length, notes.length, 'Feed item count drift');
  for (const note of notes) {
    const item = feedItems.find(entry => entry.includes(`${origin}/notes/${note.slug}/`));
    assert.ok(item, `Feed is missing ${note.slug}`);
    assert.ok(item.includes('<pubDate>'), `Feed item ${note.slug} carries no date`);
  }
  assert.ok(feed.includes(`<atom:link href="${origin}/feed.xml"`), 'Feed does not declare itself');

  /* Every note dates its own sitemap entry. A crawler with no date has to
     guess, and it guesses badly. */
  const dated = [...files['sitemap.xml'].matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)];
  assert.equal(dated.length, notes.length, 'Sitemap lastmod count drift');
  for (const [, loc, date] of dated) {
    const note = notes.find(candidate => loc === `${origin}/notes/${candidate.slug}/`);
    assert.ok(note, `Sitemap dates a URL that is not a note: ${loc}`);
    assert.equal(date, note.published, `Sitemap date drift for ${note.slug}`);
  }

  const blocks = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const collection = JSON.parse(blocks[0][1])['@graph'].find(node => node['@type'] === 'CollectionPage');
  assert.equal(collection.url, origin + '/products/');
  const list = collection.mainEntity;
  const cards = [...page.matchAll(/<article class="panel product-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
  const home = files['index.html'];
  const homeCards = [...home.matchAll(/<article class="panel product-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
  assert.deepEqual(homeCards, cards, 'Hub instruments must use the same cards as Products');
  assert.doesNotMatch(home, /sonavyr-spotlight|id="chroma-preview"|id="sonavyr-title"/, 'Standalone Sonavyr spotlight must stay removed');
  const sonavyrPage = files['products/sonavyr/index.html'];
  assert.doesNotMatch(sonavyrPage, /I[’']d consider buying|id="interest-(?:button|count|status|note)"|\/assets\/sonavyr-interest\.js/, 'Removed interest UI must not load or render');
  assert.match(sonavyrPage, /id="sales-note"[^>]*>Coming soon\. No checkout, payment collection or license issuance\./, 'Sonavyr must remain unavailable for sale');
  assert.equal(cards.length, products.length, 'Visible product count drift');
  assert.equal(list.numberOfItems, cards.length);
  assert.equal(list.itemListElement.length, cards.length);
  products.forEach((product, index) => {
    const entry = list.itemListElement[index];
    assert.equal(entry.position, index + 1);
    assert.equal(entry.item.name, product.name);
    assert.equal(entry.item.url, new URL(product.detailsUrl, origin).href);
    assert.equal(entry.item.softwareVersion, product.version);
    assert.equal(entry.item.description, `${product.description} ${product.availability}.`);
    assert.ok(cards[index].includes(`<h3>${product.name}</h3>`));
    assert.ok(cards[index].includes(product.description));
    assert.ok(cards[index].includes(product.availability));
    assert.ok(cards[index].includes(`href="${product.detailsUrl}"`));
    if (product.version) assert.ok(cards[index].includes(`v${product.version}`));
    if (product.slug === 'sonavyr') {
      assert.ok(cards[index].includes('$99 · 14-day free trial'));
      assert.ok(cards[index].includes('AU · VST3 · AAX'));
      assert.ok(cards[index].includes('Coming soon'));
      assert.doesNotMatch(cards[index], /Standalone|Notarized|v1\.0\.0/, 'Sonavyr is announced, not released: no version, notarization or Standalone label');
      assert.ok(cards[index].includes('Universal'));
      assert.equal((cards[index].match(/class="lens-note"/g)||[]).length,12);
      assert.ok(!cards[index].includes('Free download'));
      assert.match(cards[index], /class="mock-head"[\s\S]*Sonavyr[\s\S]*class="mock-body sonavyr-card-visual"/);
      assert.ok(cards[index].indexOf('mock-head') < cards[index].indexOf('chroma-panel'));
    }
    if (product.slug === 'novyra') {
      assert.ok(cards[index].includes('AU · VST3 · AAX · Standalone'));
      assert.ok(cards[index].includes('Universal'));
      assert.ok(cards[index].includes('Available now'));
      assert.ok(cards[index].includes('v1.0.0'));
      assert.match(cards[index], /class="mock-head"[\s\S]*Novyra[\s\S]*Notarized[\s\S]*class="mock-body novyra-card-visual"/);
      assert.ok(cards[index].includes('data-novyra-icon="card"'));
    }
    if (['mixrack','sonavyr','novyra','veyra'].includes(product.slug)) {
      for (const invented of ['offers', 'downloadUrl', 'datePublished']) assert.equal(entry.item[invented], undefined);
    }
  });
  for (const path of paths.filter(path => path.endsWith('.html'))) {
    const html = files[path];
    for (const section of [html.split('</header>')[0], html.split('<footer')[1]]) {
      assert.match(section, /href="\/products\/"[^>]*>Products<\/a>/, `${path}: catalogue navigation missing`);
    }
    if (['index.html', 'contact/index.html'].includes(path)) {
      assert.ok(html.split('<main id="main-content">')[1].split('</main>')[0].includes('href="/products/"'), `${path}: contextual link missing`);
    }
  }
}

verify(baseline);
const mutations = [
  ['missing output', data => delete data.files['products/index.html']],
  ['missing sitemap URL', data => data.files['sitemap.xml'] = data.files['sitemap.xml'].replace(`<loc>${origin}/products/</loc>`, '')],
  ['root canonical', data => data.files['products/index.html'] = data.files['products/index.html'].replace(`rel="canonical" href="${origin}/products/"`, `rel="canonical" href="${origin}/"`)],
  ['retired redirect', data => data.hosting.redirects.push({ source: '/products/', destination: '/', permanent: true })],
  ['hidden card', data => data.files['products/index.html'] = data.files['products/index.html'].replace(/<article class="panel product-card">[\s\S]*?<\/article>/, '')],
  ['missing hub card', data => data.files['index.html'] = data.files['index.html'].replace(/<article class="panel product-card">[\s\S]*?<\/article>/, '')],
  ['restored spotlight', data => data.files['index.html'] += '<section class="sonavyr-spotlight"></section>'],
  ['restored interest control', data => data.files['products/sonavyr/index.html'] += '<button id="interest-button">Interest</button>'],
  ['restored interest listener', data => data.files['products/sonavyr/index.html'] += '<script src="/assets/sonavyr-interest.js"></script>'],
  ['structured name drift', data => data.files['products/index.html'] = data.files['products/index.html'].replace('"name": "StudioZIO MixRack"', '"name": "Unknown"')],
  ['missing contextual link', data => data.files['contact/index.html'] = data.files['contact/index.html'].replace('href="/products/">product catalogue', 'href="/">product catalogue')]
];
for (const [label, mutate] of mutations) {
  const data = structuredClone(baseline);
  mutate(data);
  assert.throws(() => verify(data), undefined, `${label}: regression was accepted`);
}
const sitemapCount = [...baseline.files['sitemap.xml'].matchAll(/<loc>/g)].length;
console.log(`Products artifact contract PASS: 1 positive, ${mutations.length} negative cases; ${products.length} cards, ${sitemapCount} sitemap URLs.`);
