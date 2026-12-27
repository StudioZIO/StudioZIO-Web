import {sonavyrContent} from './sonavyr.mjs';
import {chromaLens} from './chroma-lens.mjs';
import {novyraContent} from './novyra.mjs';
import { veyraContent } from './veyra.mjs';
import { VEYRA_HERO_SIZES } from './veyra-skins.mjs';
import { veyraEngineIcon } from './veyra-icon.mjs';
import { novyraCollapseIcon } from './novyra-icon.mjs';
import { cssBundle, jsAsset, minifyHtml } from './assets.mjs';
import {
  getProduct,
  products,
  catalogProducts,
  MASTERING_SUITE_WEBSITE,
  MIXRACK_WEBSITE,
  RELEASE_REPOSITORY_URL,
  TEMPO_DELAY_WEBSITE,
  ZIO_WEBSITE
} from './catalog.mjs';
import { windowsDownloadButton } from './windows-download.mjs';
import { mediaSeconds } from './media.mjs';
import { notes, notesNewestFirst, getNote } from './notes.mjs';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/* All stylesheets and scripts ship under content-addressed names and are
   minified at build time so markup and assets always deploy as one unit and
   can be cached immutably for a year. */
const stylesheetTag = (name) => {
  const bundle = cssBundle(name);
  return `<link rel="stylesheet" href="${bundle.url}" integrity="${bundle.integrity}">`;
};
const scriptTag = (name, mode = 'defer') => {
  const asset = jsAsset(name);
  if (mode === 'sync') return `<script src="${asset.url}" integrity="${asset.integrity}"></script>`;
  if (mode === 'module') return `<script type="module" src="${asset.url}" integrity="${asset.integrity}"></script>`;
  return `<script src="${asset.url}" integrity="${asset.integrity}" defer></script>`;
};
export const STYLESHEET_FILE = cssBundle('styles').file;
const stylesheet = stylesheetTag('styles');
/* Headline and body faces only. Preloads share the first round trips with the
   stylesheet, so each extra one delays the first text: on throttled mobile,
   two gave a first paint near 0.62 s, three 0.71 s and five 0.86 s, while the
   last font finished at about 1.1 s in every case. */
const FONT_PRELOADS = ['space-grotesk-700', 'inter-tight-400']
  .map((name) => `<link rel="preload" href="/assets/fonts/${name}.core.woff2" as="font" type="font/woff2" crossorigin>`)
  .join('\n  ');
export const HUB_ORIGIN = 'https://www.studiozio.tech';
const INSTAGRAM_URL = 'https://www.instagram.com/studio_zio_plugin/';
const YOUTUBE_URL = 'https://www.youtube.com/@StudioZIO-plugins';
const PATREON_URL = 'https://patreon.com/StudioZIO';
const KVR_MASTERING_URL =
  'https://www.kvraudio.com/product/studiozio-mastering-suite-by-studiozio';
const KVR_TEMPO_URL =
  'https://www.kvraudio.com/product/studiozio-tempo-delay-by-studiozio';
const HOMEBREW_URL = 'https://brew.sh/';
const HOMEBREW_CASKS = Object.freeze({
  'mastering-suite': 'studiozio-mastering-suite',
  'tempo-delay': 'studiozio-tempo-delay'
});

function homebrewInstall(product) {
  const cask = HOMEBREW_CASKS[product.slug];
  if (!cask) return '';
  return `<p class="form-hint">Alternative: <a href="${HOMEBREW_URL}">Homebrew</a> · <code>brew tap StudioZIO/studiozio &amp;&amp; brew install --cask ${cask}</code></p>`;
}

/* Google tag for the "Hub" data stream of the StudioZIO Analytics property.
   Two files, in this order, because the site is served under
   `default-src 'self'` with no 'unsafe-inline':
     1. gtag.js - Google's inline half, moved to a same-origin file. It runs
                  synchronously, so the Consent Mode defaults are established
                  before anything can be sent, and it requests Google's own
                  loader once the page has been painted.
     2. consent.js - the banner, deferred so the footer it hangs the withdraw
                  control on already exists.
   scripts/validate.mjs asserts both on every page, and the loader inside
   gtag.js, so a page that ever stops carrying the tag fails the build instead
   of shipping untracked. */

/* StudioZIO Early Access -- the pre-registration mailing list.

   The username is the owner's own free Buttondown account (buttondown.com/
   studiozio); the embed form posts to a URL that names it. Empty turns the
   whole feature off: the page is not built, the footer does not link to it
   and the privacy policy does not describe it, so nothing is promised that is
   not running.

   Buttondown's embed endpoint must be the action of a native <form> (its docs
   rule out fetch). The form sits on /early-access/ and directly under every
   product download box, so vercel.json's single header rule sets form-action
   https://buttondown.com site-wide; scripts/validate.mjs ties that value to
   this switch (form-action 'none' when it is off).
   The consent wording is versioned: change the text, change the date. */
export const EARLY_ACCESS_BUTTONDOWN_USERNAME = 'studiozio';
export const EARLY_ACCESS_ENABLED = EARLY_ACCESS_BUTTONDOWN_USERNAME !== '';
export const EARLY_ACCESS_ENDPOINT = `https://buttondown.com/api/emails/embed-subscribe/${EARLY_ACCESS_BUTTONDOWN_USERNAME}`;
export const EARLY_ACCESS_CONSENT_VERSION = '2026-09-21';
const EARLY_ACCESS_CONSENT_TEXT =
  'I want to receive StudioZIO Early Access emails about product updates, release news and testing opportunities. I can unsubscribe at any time.';

export const PRIVACY_POLICY_DATE = '2026-12-27';
const PRIVACY_CONTACT_EMAIL = 'studiozioplugins@gmail.com';
const analytics = `${scriptTag('gtag.js', 'sync')}
  ${scriptTag('consent.js')}
  ${scriptTag('events.js')}
  ${scriptTag('header-search.js')}
  ${scriptTag('prefetch.js')}`;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatList(items) {
  return items.map((item) => escapeHtml(item)).join(' · ');
}

/* ---------- shared primitives ------------------------------------------ */

// The single StudioZIO lockup: waveform mark on an overlay tile, "Studio" in
// the foreground colour, "ZIO" in the accent, optional mono product suffix.
function logo({ href = '/', suffix = '', link = true } = {}) {
  // The accessible name has to contain the visible text. The wordmark and the
  // suffix are separate elements, so the label is built from the same pieces
  // and the markup carries a real space between them.
  const label = `StudioZIO${suffix ? ` ${suffix}` : ''}`;
  const open = link
    ? `<a class="logo" href="${escapeHtml(href)}" aria-label="${escapeHtml(label)}">`
    : '<span class="logo">';
  const close = link ? '</a>' : '</span>';
  return `${open}
      <span class="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M2 12h3l2.6-7.2L11 19l3-9 2.4 4.4H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
      <span class="logo-word">Studio<b>ZIO</b></span>
      ${suffix ? ` <span class="logo-suffix">${escapeHtml(suffix)}</span>` : ''}
    ${close}`;
}

/* The artist site and this one are two entities: ZIO is a Person, StudioZIO
   an Organization, and the graphs on both properties model them that way,
   linked only by founder. Until now that relationship existed solely in
   structured data with no crawlable link either way, and the two copies of
   the shared Organization @id did not even agree — the artist site's copy
   named a founder, this one's did not. A claim asserted in JSON-LD and
   corroborated by nothing is the weakest form of it.
   The link is appended to the footer list rather than added to NAVIGATION,
   because NAVIGATION renders the header too and ZIO is not a StudioZIO
   product. Inside the existing <ul> it inherits the footer nav's styling and
   adds no new flex child to .inner, so nothing about the layout moves. */
function instagramLink() {
  return `<a class="social-link" href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer" aria-label="Instagram — studio_zio_plugin">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="1.8"/>
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8"/>
          <circle cx="17.4" cy="6.7" r="1.1" fill="currentColor"/>
        </svg>
      </a>`;
}

function youtubeLink() {
  return `<a class="social-link" href="${YOUTUBE_URL}" target="_blank" rel="noopener noreferrer" aria-label="YouTube — @StudioZIO-plugins">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" stroke="currentColor" stroke-width="1.8"/>
          <path d="M10.5 9.3v5.4l4.7-2.7-4.7-2.7z" fill="currentColor"/>
        </svg>
      </a>`;
}

function kvrLink(url, label) {
  const short = label.includes('Mastering') ? 'KVR·MS' : label.includes('Tempo') ? 'KVR·TD' : 'KVR';
  const width = short.length > 3 ? 62 : 42;
  return `<a class="kvr-link" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${label} — KVR Audio" title="${label} — KVR Audio">
        <svg viewBox="0 0 ${width} 22" aria-hidden="true">
          <text x="2" y="16" fill="currentColor" font-family="monospace" font-size="12" font-weight="700" letter-spacing="0.5">${short}</text>
        </svg>
      </a>`;
}

const NAVIGATION = [
  ['Hub', '/', 'hub'],
  ['Products', '/products/', 'products'],
  ['Notes', '/notes/', 'notes'],
  ['Contact', '/contact/', 'contact']
];

/* The three product sites left this row. Eight destinations and the search
   box did not fit on one line -- the labels folded onto a second row and the
   header grew by a third -- and the owner's call was that the products belong
   behind Products, where the catalogue describes them, rather than repeated
   in every header. Anyone who knows the product name types it in the box.
   The same five entries ship on all four StudioZIO sites. */
const HEADER_NAVIGATION = [
  ['Hub', '/', 'hub'],
  ['Products', '/products/', 'products'],
  ['Notes', '/notes/', 'notes'],
  ['Community', '/community/', 'community'],
  ['Contact', '/contact/', 'contact']
];

/* The header carries the search box itself rather than a link to it: the
   index covers all four properties, so the useful thing to put in front of a
   visitor is the box, not another word to click. Two copies ship -- one in
   the row, one inside the compact menu -- because the row is hidden on a
   phone and the box should not be. Enter is handled by header-search.js;
   there is no <form> because form-action is 'none'. */
function headerSearch(variant) {
  return `<div class="header-search${variant ? ` header-search--${variant}` : ''}">
          <input class="field header-search-field" type="search" name="q" aria-label="Search StudioZIO" placeholder="Search" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>`;
}

/* The three product sites live in the header, one row up, and the footer
   carries none of them: with MixRack added the footer would have listed the
   same three destinations twice on one screen. The owner asked for the
   shorter list, and the same two lists now ship on every StudioZIO site, so
   any menu is still reachable from any surface.
   The press kit and the artist site sit here rather than in the header:
   journalists go looking for the first and customers never do, and ZIO is a
   Person the Organization graph names as founder, not a product. A footer
   entry still puts a link on every page of the site, which is the part the
   crawler needs. */
const FOOTER_LINKS = [
  ...NAVIGATION,
  ['Press kit', '/press/', 'press'],
  ...(EARLY_ACCESS_ENABLED ? [['Early Access', '/early-access/', 'early-access']] : []),
  ['Privacy', '/privacy/', 'privacy'],
  ['Patreon', PATREON_URL, 'patreon'],
  ['ZIO', ZIO_WEBSITE, 'zio']
];

function navList(current, entries = NAVIGATION) {
  return entries.map(
    ([label, href, id]) =>
      `<li><a href="${escapeHtml(href)}"${
        current === id ? ' aria-current="page"' : ''
      }>${escapeHtml(label)}</a></li>`
  ).join('');
}

function chip(label, tone = '') {
  return `<span class="chip${tone ? ` chip--${tone}` : ''}">${
    tone === 'flag' || tone === 'destructive' || tone === 'closed'
      ? '<span class="dot" aria-hidden="true"></span>'
      : ''
  }${escapeHtml(label)}</span>`;
}

const DEFAULT_SOCIAL_IMAGE = '/assets/og/og-studiozio.png';

/* Rendered only under a free product (price === 'Free'), and worded as a
   property of that free download rather than of StudioZIO as a whole. */
const FREE_PROMISE = 'Free download: no account, no iLok, no email registration. Signed and notarised.';

export const ORGANIZATION_ID = `${HUB_ORIGIN}/#organization`;

/* Structured data ships as a data island, not executable code. The site's CSP
   has no 'unsafe-inline' for scripts, which is why every other script here is
   a separate file -- but script-src governs execution, and a ld+json block is
   never executed. Verified against this site's own production CSP: the block
   loads with zero violations and parses in the DOM. */
function jsonLdBlock(graph) {
  const serialised = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
  if (serialised.includes('</')) throw new Error('JSON-LD payload would break out of its script element');
  return `<script type="application/ld+json">\n${serialised}\n  </script>`;
}

const organizationNode = {
  '@type': 'Organization',
  '@id': `${HUB_ORIGIN}/#organization`,
  name: 'StudioZIO',
  url: `${HUB_ORIGIN}/`,
  description:
    'Independent audio software company building native Audio Unit, VST3, AAX and Standalone plug-ins for macOS.',
  logo: `${HUB_ORIGIN}/assets/og/og-studiozio.png`,
  /* The artist site's copy of this same @id already named this founder. Both
     copies now say it, so the two properties describe one Organization
     consistently instead of one of them making a claim the other omits. The
     @id is a reference, not a definition: ZIO the Person is defined on the
     artist site, and the footer link above is what makes the reference
     crawlable. */
  founder: { '@id': 'https://zio-audio.vercel.app/#person' }
};

const homeJsonLd = () =>
  jsonLdBlock([
    organizationNode,
    {
      '@type': 'WebSite',
      '@id': `${HUB_ORIGIN}/#website`,
      url: `${HUB_ORIGIN}/`,
      name: 'StudioZIO',
      inLanguage: 'en',
      publisher: { '@id': `${HUB_ORIGIN}/#organization` }
    }
  ]);

const productsJsonLd = () => jsonLdBlock([
  organizationNode,
  {
    '@type': 'CollectionPage',
    '@id': `${HUB_ORIGIN}/products/#page`,
    url: `${HUB_ORIGIN}/products/`,
    name: 'StudioZIO products',
    publisher: { '@id': ORGANIZATION_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: catalogProducts.length,
      itemListElement: catalogProducts.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'SoftwareApplication',
          name: product.name,
          url: new URL(product.detailsUrl, HUB_ORIGIN).href,
          description: `${product.description} ${product.availability}.`,
          operatingSystem: product.platform,
          applicationCategory: 'MultimediaApplication',
          ...(product.version ? { softwareVersion: product.version } : {}),
          publisher: { '@id': ORGANIZATION_ID }
        }
      }))
    }
  }
]);

const inflatorJsonLd = () => {
  const product = getProduct('inflator');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/inflator/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

function shell({ title, description, canonical, current, content, styles = '', preloads = '', scripts = '', socialImage = DEFAULT_SOCIAL_IMAGE, socialImageAlt = 'StudioZIO — audio plug-ins for macOS', jsonLd = '' }) {
  const image = `${HUB_ORIGIN}${socialImage}`;
  return minifyHtml(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b1013">
  <!-- Google Search Console ownership. Removing this un-verifies the
       property and silently stops the indexing and canonical reports. -->
  <meta name="google-site-verification" content="aXMQpgJhgbtlNAKPjP751z9uU3gJMCb8X_LJwqav5Oc">
  <meta name="description" content="${escapeHtml(description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="StudioZIO">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  ${canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">` : ''}
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(socialImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  <meta name="twitter:image:alt" content="${escapeHtml(socialImageAlt)}">
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="alternate" type="application/rss+xml" title="StudioZIO technical notes" href="/feed.xml">
  <link rel="dns-prefetch" href="https://www.googletagmanager.com">
  ${FONT_PRELOADS}
  ${preloads}
  ${stylesheet}${styles}
  ${analytics}
  ${jsonLd}
  ${scripts}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="site-header">
    <div class="shell bar">
      ${logo()}
      <nav class="nav-links" aria-label="Primary">
        <ul>${navList(current, HEADER_NAVIGATION)}</ul>
      </nav>
      ${headerSearch('bar')}
      <details class="nav-compact">
        <summary aria-label="Menu" aria-controls="compact-menu"><span class="open" aria-hidden="true">≡</span><span class="shut" aria-hidden="true">×</span></summary>
        <nav class="panel" id="compact-menu" aria-label="Primary">
          ${headerSearch('panel')}
          <ul>${navList(current, HEADER_NAVIGATION)}</ul>
        </nav>
      </details>
    </div>
  </header>
  <main id="main-content">${content}</main>
  <footer class="site-footer">
    <div class="shell inner">
      <div class="footer-brand">
        ${logo()}
        <div class="footer-tools">
          ${youtubeLink()}
          ${instagramLink()}
          ${kvrLink(KVR_MASTERING_URL, 'Mastering Suite')}
          ${kvrLink(KVR_TEMPO_URL, 'Tempo Delay')}
        </div>
      </div>
      <nav aria-label="Footer">
        <ul>${navList(current, FOOTER_LINKS)}</ul>
      </nav>
      <p class="copy">© 2026</p>
    </div>
  </footer>
</body>
</html>`);
}

/* ---------- live plugin mocks ------------------------------------------
   Each mock is the plug-in's own organising idea, not a drawing of knobs the
   product does not have: a signal-path rail whose stages light in the order
   the audio takes them, exactly as the real window presents itself. Values
   are the shipped defaults, so the rail and the screenshot further down the
   page agree. Marked decorative: every load-bearing fact is in the card body. */

/** One rail. `stages` is [label, value] in signal order; the arming sweep is
    driven by nth-child delays in the stylesheet, keyed off the stage count. */
/* What formats a mock advertises comes from the catalogue, not from a string
   typed into each of these functions. Every product ships a Standalone and not
   one of these chips said so: the string was written once, when three formats
   was the whole story, and then copied four times. Reading the product means a
   format can only be wrong here if it is wrong in the catalogue, where the
   validator is already looking. */
const formatChip = (slug) => chip(getProduct(slug).compactFormats.replaceAll(' / ', ' · '));

function signalRail(stages) {
  const cells = stages
    .map(
      ([label, value]) => `<span class="st">
          <span class="k">${escapeHtml(label)}</span>
          <span class="v">${escapeHtml(value)}</span>
        </span>`
    )
    .join('');
  return `<div class="rail-head"><span>Signal path</span><span>in the order the audio takes</span></div>
      <div class="rail rail--${stages.length}">${cells}</div>`;
}

function masteringSuiteMock() {
  /* The nine APVTS stages, in the plug-in's own order. */
  const stages = [
    ['M/S', '0 %'],
    ['Sat', 'Off'],
    ['Pink', '60 %'],
    ['Glue', '-0.4'],
    ['Max', '0 %'],
    ['EQ', '0.0'],
    ['Clip', '-3.0'],
    ['Limit', '-0.30'],
    ['Out', '-14.3']
  ];
  /* Ten bars, one per band the learned correction reports. */
  const bands = ['31', '63', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Mastering Suite</span>
        <span class="chip-row">${formatChip('mastering-suite')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="bands">
          <span class="bands-head"><span>Learned correction · per band</span><span>target -14 LUFS</span></span>
          <span class="bands-row">${bands.map(() => '<i></i>').join('')}</span>
          <span class="bands-scale">${bands
            .map((b) => `<span>${b}</span>`)
            .join('')}</span>
        </div>
      </div>
    </div>`;
}

function tempoDelayMock() {
  /* The eight stages the window puts across the top, left to right. Values
     are the plug-in's APVTS defaults, which is what its own parameter guide
     publishes; the shipped screenshot is captured on the "Default Stereo
     Delay" preset and differs on feedback, mix and delay times. */
  const stages = [
    ['Tempo', '120.0'],
    ['Left', '1/8D'],
    ['Right', '1/8'],
    ['Tone', '80-8k'],
    ['Fdbk', '40 %'],
    ['Char', 'Digital'],
    ['Width', '100 %'],
    ['Mix', '35 %']
  ];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Tempo Delay</span>
        <span class="chip-row">${formatChip('tempo-delay')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="echo">
          <span class="echo-corr">
            <span class="echo-label"><span>Stereo echo field</span><span>correlation +1.00</span></span>
            <span class="echo-bar"><i></i></span>
          </span>
          <span class="echo-big">100<small>ms L / R</small></span>
        </div>
      </div>
    </div>`;
}

/* MixRack is unreleased, so this mock draws only what its own preview film
   already shows: the eight modules, in slot order, and the window's output
   meters. The film names them on screen -- module 01 of 08, Utility, "Gain" --
   so no name here was invented.

   It is the one mock a visitor can touch, because reordering is the thing the
   plug-in is: "drag a slot to move it" is the film's own line. Dragging works
   with a mouse or a finger, and the arrow keys do the same job for anyone not
   using either. The slot numbers went with the interaction -- a number
   printed beside a module that can be moved is a label that lies as soon as
   it is moved.

   Because it is interactive, this mock is not aria-hidden the way the other
   two are: the decorative parts are hidden one by one instead, so nothing
   focusable is ever inside a hidden subtree. */
const MIXRACK_MODULES = Object.freeze([
  'Gain',
  'Three-Band EQ',
  'Channel Mixer',
  'Compressor',
  'Gate',
  'Transient Shaper',
  'Clipper',
  'Limiter'
]);

function mixRackMock() {
  const slots = MIXRACK_MODULES.map(
    (name) => `<button class="slot" type="button">${escapeHtml(name)}</button>`
  ).join('');

  /* The availability is read from the catalogue rather than written here.
     This mock renders on the home page, on /products/ and on the bundle page,
     so a literal string would keep saying "Coming soon" beside the product on
     three pages on the day the card next to it starts saying otherwise. */
  return `<div class="mock mock--live">
      <div class="mock-head" aria-hidden="true">
        <span class="mock-title"><span class="dot"></span>MixRack</span>
        <span class="chip-row">${formatChip('mixrack')}${chip(getProduct('mixrack').availability, 'flag')}</span>
      </div>
      <div class="mock-body">
        <div class="rail-head" aria-hidden="true"><span>The rack</span><span>eight modules in four groups</span></div>
        <div class="rack rack--8" role="group" aria-label="MixRack signal chain, in order from input to output">
          <span class="rack-node" aria-hidden="true">IN</span>
          ${slots}
          <span class="rack-node" aria-hidden="true">OUT</span>
        </div>
        <p class="rack-hint">Drag a module to move it, or focus one and use the arrow keys.</p>
        <p class="rack-status sr-only" role="status" aria-live="polite"></p>
        <div class="meters" aria-hidden="true">
          <span class="meters-head"><span>Output meters</span><span>L / R</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
      </div>
    </div>`;
}

/* Inflator's own organising idea is the same rail the other two use, just
   four stages instead of eight or nine: Amount, then the gain trims on either
   side of it, then the switch that takes the whole stage out of circuit. The
   values are the shipped defaults, the same ones the screenshot further down
   the product page shows. Two meter rows rather than one, because Inflator's
   window reports level on both sides of the stage, not only on the way out. */
function inflatorMock() {
  const stages = [
    ['Amount', '0 %'],
    ['In', '0.0 dB'],
    ['Out', '0.0 dB'],
    ['Engaged', 'On']
  ];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Inflator</span>
        <span class="chip-row">${formatChip('inflator')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="meters">
          <span class="meters-head"><span>Input</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters">
          <span class="meters-head"><span>Output</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
      </div>
    </div>`;
}

const maximizerJsonLd = () => {
  const product = getProduct('maximizer');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/maximizer/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

/* The same rail the other products use, three stages instead of Inflator's
   four, because that is the whole public surface. The values are the shipped
   defaults. Three meter rows rather than two: this product reports the level
   going in, the true peak coming out, and the reduction between them, and the
   third reading is the one the other products do not have. */
function maximizerMock() {
  const stages = [
    ['Input Gain', '0.0 dB'],
    ['Ceiling', '-0.3 dBTP'],
    ['Engaged', 'On']
  ];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Maximizer</span>
        <span class="chip-row">${formatChip('maximizer')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="meters">
          <span class="meters-head"><span>Input</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters">
          <span class="meters-head"><span>Output</span><span>dBTP</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters meters--gr">
          <span class="meters-head"><span>Gain reduction</span><span>dB</span></span>
          <span class="meters-row"><i></i></span>
        </div>
      </div>
    </div>`;
}

const everythingJsonLd = () => {
  const product = getProduct('everything');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/everything/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

const deEsserJsonLd = () => {
  const product = getProduct('de-esser');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/de-esser/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

const compressorJsonLd = () => {
  const product = getProduct('compressor');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/compressor/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

/* Three stages again, because three is the whole public surface: the mode, the
   one control that mode interprets, and the bypass. The values are the state in
   the capture on the product page and in the A/B below it -- Glue, rather than
   a default this file cannot check -- so the card, the screenshot and the
   processed take all describe the same thing.

   Plain hyphens in the values on purpose: signalRail escapes what it is given,
   so an &minus; entity here reaches the page as six literal characters. That
   shipped once on the Maximizer card. */
function deEsserMock() {
  const stages = [
    ['Mode', 'Control'],
    ['Amount', '100%'],
    ['Engaged', 'On']
  ];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>De-Esser</span>
        <span class="chip-row">${formatChip('de-esser')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="meters">
          <span class="meters-head"><span>Input</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters">
          <span class="meters-head"><span>Output</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters meters--gr">
          <span class="meters-head"><span>Gain reduction</span><span>dB</span></span>
          <span class="meters-row"><i></i></span>
        </div>
      </div>
    </div>`;
}

function compressorMock() {
  const stages = [
    ['Mode', 'Glue'],
    ['Compression', '0.56'],
    ['Engaged', 'On']
  ];
  return `<div class="mock" aria-hidden="true">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Compressor</span>
        <span class="chip-row">${formatChip('compressor')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body">
        ${signalRail(stages)}
        <div class="meters">
          <span class="meters-head"><span>Input</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters">
          <span class="meters-head"><span>Output</span><span>dBFS</span></span>
          <span class="meters-row"><i></i><i></i></span>
        </div>
        <div class="meters meters--gr">
          <span class="meters-head"><span>Gain reduction</span><span>dB</span></span>
          <span class="meters-row"><i></i></span>
        </div>
      </div>
    </div>`;
}

function sonavyrMock() {
  return `<div class="mock">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Sonavyr</span>
        <span class="chip-row">${formatChip('sonavyr')}</span>
      </div>
      <div class="mock-body sonavyr-card-visual">
        ${chromaLens()}
      </div>
    </div>`;
}

function novyraMock() {
  return `<div class="mock">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Novyra</span>
        <span class="chip-row">${formatChip('novyra')}${chip('Notarized', 'flag')}</span>
      </div>
      <div class="mock-body novyra-card-visual">
        ${novyraCollapseIcon({ variant: 'card', idPrefix: 'nvc' })}
      </div>
    </div>`;
}

function veyraMock() {
  return `<div class="mock">
      <div class="mock-head">
        <span class="mock-title"><span class="dot"></span>Veyra</span>
        <span class="chip-row">${formatChip('veyra')}${chip('Coming soon', 'flag')}</span>
      </div>
      <div class="mock-body veyra-card-visual">
        ${veyraEngineIcon()}
      </div>
    </div>`;
}

const MOCKS = {
  veyra: veyraMock,
  sonavyr: sonavyrMock,
  novyra: novyraMock,
  'mastering-suite': masteringSuiteMock,
  'tempo-delay': tempoDelayMock,
  mixrack: mixRackMock,
  inflator: inflatorMock,
  maximizer: maximizerMock,
  compressor: compressorMock,
  'de-esser': deEsserMock
};

/* ---------- A/B listening -----------------------------------------------
   Two renders of one passage — unprocessed, and through the plug-in — each
   normalised to -12.0 LUFS integrated with peaks at or below -1 dBTP,
   measured on the encodes the browser actually plays rather than on the
   masters. At different levels the louder take always wins and the
   comparison says nothing, so the matching is the feature.

   Each card also carries a capture of the plug-in that made the render,
   cropped to the plug-in's own window, so the sound and the surface arrive
   together. Two sources per take: Opus for the browsers that have it, AAC
   for the Safari releases that do not.

   The behaviour lives in src/ab.js; the markup here only supplies the hooks
   that file reads. */

const AB_DEMOS = Object.freeze({
  'mastering-suite': Object.freeze({
    title: 'Mastering Suite · unmastered vs mastered',
    group: 'Compare the unmastered and mastered renders',
    processedLabel: 'Mastered',
    dry: '/assets/media/master-dry',
    wet: '/assets/media/master-wet',
    shot: 'mastering-suite-ui',
    shotWidth: 1440,
    shotHeight: 760,
    shotWidths: Object.freeze([640, 1024, 1440]),
    shotAlt:
      'The StudioZIO Mastering Suite window: a signal-path rail across the top running M/S engine, saturation, pink match, glue, maximizer, tone EQ, clipper and limiter, with the Pink Match stage open at 60 per cent against a Hip-Hop target, and a meter column on the right reading -14.3 LUFS integrated against a -14 target, with true-peak bars and stereo correlation.',
    note:
      '“Güvercinler”, a StudioZIO production, rendered through Mastering Suite 2.0.0. Judge tone, depth and stability.'
  }),
  'tempo-delay': Object.freeze({
    title: 'Tempo Delay · dry vs delayed',
    group: 'Compare the dry and delayed renders',
    processedLabel: 'Delayed',
    dry: '/assets/media/delay-dry',
    wet: '/assets/media/delay-wet',
    shot: 'tempo-delay-ui',
    shotWidth: 1440,
    shotHeight: 760,
    shotWidths: Object.freeze([640, 1024, 1440]),
    shotAlt:
      'The StudioZIO Tempo Delay window: a signal-path rail across the top running tempo, left, right, tone, feedback, character, width and mix, with the primary delay engine open at 100 ms on each side, 45 per cent feedback, 100 per cent width and 50 per cent mix, a stereo echo field on the right, and the tone and filters tab showing an 80 Hz high-pass and an 8 kHz low-pass.',
    note:
      'Rendered through Tempo Delay 4.0.3 at 44.1 kHz. Judge placement, tail and stereo spread.'
  }),
  /* The one pair that cannot be matched at -12 LUFS, and the reason is the
     product. An unlimited drum take with 14 dB of crest reaches -1 dBTP long
     before it reaches -12 LUFS; pushing it there would clip it, which is the
     job this plug-in exists to do properly. So the pair is matched at -16.0
     instead, and the flag says so rather than repeating the -12 the other two
     carry. Both takes are the same passage from the same render session, the
     processed one through Maximizer at 6.1 dB of gain reduction, aligned to
     the sample and then level-matched to each other. */
  maximizer: Object.freeze({
    title: 'Maximizer · raw vs limited',
    group: 'Compare the raw and limited renders',
    processedLabel: 'Limited',
    flag: 'Real render · matched −16 LUFS',
    dry: '/assets/media/maximizer-dry',
    wet: '/assets/media/maximizer-wet',
    /* No shot: this card sits on the product page, directly under the window
       it would otherwise repeat. The other two live on the home page, where
       the capture is the only sight of the plug-in. */
    note:
      'One drum passage, rendered twice through Maximizer 1.0.2 at 44.1 kHz: untouched, and at 6.1 dB of gain reduction. Judge weight, transient and what the ceiling costs.'
  }),
  /* Matched lower than any other pair on the site, and the reason is worth
     stating rather than hiding behind a rounder number. Glue leaves the hit
     alone and pulls the body down, so the processed take comes back 5.4 LU
     quieter than the dry one while its peak has only dropped 2.1 dB -- the
     crest goes UP, from 14.8 dB to 18.6 dB. Bringing that take to -16 LUFS
     would need +7.4 dB and put it 1.9 dB over full scale. The ceiling on the
     pair is therefore set by the processed take, not the raw one: -18.9 LUFS
     is the most it can carry at -1 dBTP, so both are matched at -20.0 with the
     margin spent on the encoders instead. Measured on the .opus and .m4a the
     browser actually plays: -20.00/-20.01 LUFS, peaks -5.3 and -2.0 dBTP.

     The source is two bars at 152 BPM, laid end to end four times. The join is
     the loop point of the render, not a crossfade -- the step across it is
     0.005, against a 99.9th-percentile sample step of 0.18 in the same file,
     so there is nothing there to hear. */
  'de-esser': Object.freeze({
    title: 'De-Esser \u00b7 dry vs de-essed',
    group: 'Compare the dry and de-essed renders',
    processedLabel: 'De-essed',
    flag: 'Real render \u00b7 matched \u221218 LUFS',
    dry: '/assets/media/de-esser-dry',
    wet: '/assets/media/de-esser-wet',
    /* No shot: this card sits directly under the window it would repeat. */
    note:
      'One passage rendered twice through De-Esser 1.0.0 at 44.1 kHz, untouched and in Control mode. Below 2 kHz the two are identical; the reduction is centred on 6-8 kHz. Judge the sibilants, not the level.'
  }),
  compressor: Object.freeze({
    title: 'Compressor · dry vs compressed',
    group: 'Compare the dry and compressed renders',
    processedLabel: 'Compressed',
    flag: 'Real render · matched −20 LUFS',
    dry: '/assets/media/compressor-dry',
    wet: '/assets/media/compressor-wet',
    /* No shot, for the same reason the Maximizer pair carries none: this card
       sits directly under the window it would otherwise repeat. */
    note:
      'A two-bar drum loop at 152 BPM, laid end to end four times and rendered twice through Compressor 1.0.0 at 44.1 kHz: untouched, and through Glue. Judge how the body sits under the hit.'
  })
});

/* The capture is rendered about 545 CSS px wide inside a two-column grid, and
   full width below the 900px breakpoint where that grid collapses. Serving the
   1440px master to a 545px slot was most of a megapixel thrown away on every
   visit; the browser now picks from the variants and takes the master only on a
   wide, high-density screen.

   The master keeps its plain filename so its <src> stays a working fallback for
   anything that ignores srcset, and so the social-card and JSON-LD references
   to it do not have to move. */
/* The press facts table has to be right for a journalist checking it, and this
   row was written when two products shipped: "Mastering Suite is Universal.
   Tempo Delay is Apple Silicon only." Three products later it was not wrong so
   much as incomplete, which on a facts page is the same thing.

   Grouping the catalogue by architecture keeps the sentence short when most
   products agree and lengthens it honestly when they do not. Products that
   declare no architecture -- MixRack, until it ships -- are left out rather
   than guessed at. */
function architectureSentence() {
  const groups = new Map();
  for (const product of products) {
    if (!product.architecture) continue;
    const arch = product.architecture.split(' —')[0];
    if (!groups.has(arch)) groups.set(arch, []);
    groups.get(arch).push(product.shortName);
  }
  const phrase = (names) => names.length === 1
    ? `${escapeHtml(names[0])} is`
    : `${names.slice(0, -1).map(escapeHtml).join(', ')} and ${escapeHtml(names[names.length - 1])} are`;
  const detail = { 'Universal': 'Universal (Apple Silicon and Intel)', 'Apple Silicon (arm64) only': 'Apple Silicon only' };
  return [...groups.entries()]
    .map(([arch, names]) => `${phrase(names)} ${detail[arch] ?? escapeHtml(arch)}`)
    .join('. ') + '.';
}

function shotSrcset(demo) {
  return demo.shotWidths
    .map((width) => {
      const file = width === demo.shotWidth ? demo.shot : `${demo.shot}-${width}`;
      return `/assets/media/${file}.webp ${width}w`;
    })
    .join(', ');
}

function abCard(key) {
  const demo = AB_DEMOS[key];
  const sources = (base) =>
    `<source src="${base}.opus" type="audio/ogg; codecs=opus">
        <source src="${base}.m4a" type="audio/mp4; codecs=mp4a.40.2">`;

  // The length comes from the file, not from the browser: see src/media.mjs.
  const seconds = mediaSeconds(demo.wet.split('/').pop());

  return `<article class="panel-float ab-card" data-ab="card" data-length="${seconds.toFixed(3)}">
      <audio data-take="dry" preload="none" loop crossorigin="anonymous">
        ${sources(demo.dry)}
      </audio>
      <audio data-take="wet" preload="none" loop crossorigin="anonymous">
        ${sources(demo.wet)}
      </audio>
      <div class="ab-head">
        <span class="ab-title">${escapeHtml(demo.title)}</span>
        <span class="ab-flag">${escapeHtml(demo.flag || 'Real render · matched −12 LUFS')}</span>
      </div>
      ${demo.shot
        ? `<img class="ab-shot" src="/assets/media/${demo.shot}.webp"
        srcset="${shotSrcset(demo)}"
        sizes="(min-width: 900px) 545px, calc(100vw - 3rem)"
        width="${demo.shotWidth}" height="${demo.shotHeight}" decoding="async" loading="lazy"
        alt="${escapeHtml(demo.shotAlt)}">`
        : ''}
      <div class="ab-transport">
        <button type="button" class="btn btn-primary ab-play" data-ab="play" aria-pressed="false"><span data-ab="play-label">Hear it</span></button>
        <div class="ab-takes" role="group" aria-label="${escapeHtml(demo.group)}">
          <button type="button" data-ab="take" aria-pressed="false"
            data-event="ab_toggle" data-ev-take="dry" data-ev-product="${key}">Dry</button>
          <button type="button" data-ab="take" aria-pressed="true"
            data-event="ab_toggle" data-ev-take="processed" data-ev-product="${key}">${escapeHtml(
            demo.processedLabel
          )}</button>
        </div>
        <div class="ab-readout">
          <div class="ab-meter" data-ab="meter"><span class="ab-meter-fill" data-ab="meter-fill"></span></div>
          <div class="ab-scale">
            <span class="ab-key">Output</span>
            <span class="ab-progress" data-ab="progress" role="progressbar" aria-label="Position in the passage" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="ab-progress-fill" data-ab="progress-bar"></span></span>
          </div>
        </div>
      </div>
      <p class="ab-foot">${escapeHtml(demo.note)}</p>
    </article>`;
}

function hearItFirst() {
  return `<section class="section" id="listen" aria-labelledby="listen-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Hear it first</p>
          <h2 id="listen-title">Dry and processed, side by side</h2>
          <p class="lede">Real renders from the plug-ins, switched instantly so the playhead never moves. Both takes in each pair are matched to −12.0 LUFS integrated with peaks at or below −1 dBTP, because at different levels the louder one always wins and the comparison tells you nothing.</p>
        </div>
        <div class="card-grid card-grid--2">${abCard('mastering-suite')}${abCard(
          'tempo-delay'
        )}</div>
      </div>
    </section>`;
}

const AB_SCRIPT = scriptTag('ab.js');
/* The rack is on both catalogue surfaces and nowhere else, so it loads on
   both and nowhere else. */
const RACK_SCRIPT = scriptTag('rack.js');
const COUNTER_SCRIPT = scriptTag('counter.js');
/* The level meters on the mocks, wherever the mocks are: both catalogue
   surfaces and the Everything page. */
const METERS_SCRIPT = scriptTag('meters.js');
const CATALOG_ICON_STYLES = stylesheetTag('catalog-icons');
const CATALOG_ICON_SCRIPTS = `${scriptTag('chroma-lens.js', 'module')}${scriptTag('novyra-icon.js', 'module')}${scriptTag('veyra-icon.js', 'module')}`;

/* ---------- cards ------------------------------------------------------- */

function productCard(product) {
  /* A release flag is any status that is not simply shipping -- "Coming
     soon" and "Release candidate" alike. It is marked by the chip's dot, not
     by a second accent hue: the plug-in windows themselves are single-accent,
     so the sites are too. */
  const isShipping = product.availability === 'Available now';
  const mock = MOCKS[product.slug];
  const detailsLabel = product.externalDetails ? 'Open product site' : 'Open product page';
  const chips = [
    product.version ? chip(`v${product.version}`) : '',
    product.price ? chip(product.price) : '',
    chip(product.compactFormats.replaceAll(' / ', ' · ')),
    product.architecture ? chip(product.architecture.split(' —')[0]) : '',
    isShipping ? chip(product.availability) : chip(product.availability, 'flag')
  ].join('');

  return `<article class="panel product-card">
      ${mock ? mock() : ''}
      <div class="card-body">
        <div class="card-title-row">
          <h3>${escapeHtml(product.name)}</h3>
        </div>
        <p>${escapeHtml(product.description)}</p>
        <div class="chip-row">${chips}</div>
        <a class="btn" href="${escapeHtml(product.detailsUrl)}">${detailsLabel}</a>
        ${isShipping ? homebrewInstall(product) : ''}
        ${product.price === 'Free' ? `<p class="form-hint">${escapeHtml(FREE_PROMISE)}</p>` : ''}
      </div>
    </article>`;
}

/* The shared behaviour both plugins are built on. Each product site carries
   its own four claims; these are the ones that are true of both, so the hub is
   the only place they are stated. Every claim is paired with a value the
   plugin reports, because a claim without its number is the thing these tools
   exist not to do. */
const claims = [
  {
    title: 'You never have to trust your ears alone',
    body: 'Momentary, short-term and integrated loudness, loudness range, crest factor, sample peak, true peak and stereo correlation update while you work. No second plug-in, no bouncing to check.',
    key: 'Live readouts',
    value: 'LUFS M · S · I · LRA · CREST · TP · CORR'
  },
  {
    title: 'Louder is not allowed to win',
    body: 'Gain match levels the bypassed and processed paths before you compare, and delta monitoring plays only what the chain added. Both exist because an unmatched A/B always flatters the louder side, whatever it actually did to the sound.',
    key: 'Controls',
    value: 'GAIN MATCH · DELTA · RESET LUFS'
  },
  {
    title: 'Automation is a first-class surface',
    body: 'Every control is a parameter with a stable identifier, so automation lanes, macro mappings and saved sessions survive updates instead of silently re-binding.',
    key: 'Tempo Delay',
    value: '32 automatable parameters'
  },
  {
    title: 'Nothing allocates on the audio thread',
    body: 'Bypass is crossfaded rather than switched, so engaging it produces no transient. Filter cutoffs cannot cross and destabilise the loop. These are the parts nobody demos and everybody notices.',
    key: 'Engine',
    value: 'REALTIME SAFE · CROSSFADED BYPASS'
  }
];

function claim({ title, body, key, value }) {
  return `<div class="claim">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(body)}</p>
        <dl class="claim-readout">
          <dt>${escapeHtml(key)}</dt>
          <dd>${escapeHtml(value)}</dd>
        </dl>
      </div>`;
}

/* ---------- pages ------------------------------------------------------- */

export function renderHome() {
  return shell({
    title: 'StudioZIO — Audio Plugins Built on Visible Signal Flow',
    description:
      'StudioZIO makes free macOS audio plug-ins in AU, VST3, AAX and Standalone. Each free plug-in is signed and notarized and needs no account and no registration.',
    canonical: `${HUB_ORIGIN}/`,
    current: 'hub',
    jsonLd: homeJsonLd(),
    styles: CATALOG_ICON_STYLES,
    scripts: `${RACK_SCRIPT}${METERS_SCRIPT}${CATALOG_ICON_SCRIPTS}`,
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="hero-grid hero--stacked">
          <div class="rise">
            <p class="eyebrow">Plug-ins for macOS &amp; Windows</p>
            <h1>Tools that behave like <span class="accent">hardware you trust.</span></h1>
            <p class="lede">Every plug-in speaks the same interface language. Everything you touch moves, meters and reports the value it is actually applying.</p>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="catalog-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Catalog</p>
          <h2 id="catalog-title">The instruments</h2>
          <p class="lede">Each free plug-in here ships as a signed, notarized macOS installer (with signed Windows installers available on select products) — no account and no registration. The cards say what is available now and what is still coming.</p>
          <p><a href="/products/">Explore all StudioZIO products</a></p>
        </div>
        <div class="card-grid card-grid--2">${catalogProducts.map(productCard).join('')}</div>
      </div>
    </section>
    <section class="section" aria-labelledby="through-line-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">The through-line</p>
          <h2 id="through-line-title">Measurement is not a separate product</h2>
          <p class="lede">The industry sells you a processor, then sells you a meter to find out what the processor did. StudioZIO puts both on one surface, and makes the honest comparison the default one.</p>
        </div>
        <div class="claims">${claims.map(claim).join('')}</div>
      </div>
    </section>`
  });
}

export function renderProducts() {
  return shell({
    title: 'Audio plugins for macOS & Windows — StudioZIO Products',
    description: 'Every StudioZIO plug-in in one catalogue: macOS and Windows formats, compatibility, release status and available downloads.',
    canonical: `${HUB_ORIGIN}/products/`,
    current: 'products',
    jsonLd: productsJsonLd(),
    styles: CATALOG_ICON_STYLES,
    scripts: `${RACK_SCRIPT}${METERS_SCRIPT}${CATALOG_ICON_SCRIPTS}`,
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>Audio plugins for macOS &amp; Windows</h1>
          <p class="lede">Each product's formats, platform compatibility and release state. Available now or still coming, the card says which.</p>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="catalog-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Products</p>
          <h2 id="catalog-title">Choose your instrument</h2>
          <p class="lede">Open a product for its installer, documentation and release details.</p>
        </div>
        <div class="card-grid card-grid--2">${catalogProducts.map(productCard).join('')}</div>
        <p class="mt-lg">Hear the plug-ins on the <a href="/">Hub</a>, or <a href="/contact/">contact StudioZIO</a> for help choosing a product.</p>
      </div>
    </section>`
  });
}

/* The first hub-native product page. Mastering Suite, Tempo Delay and MixRack
   each own a full site of their own and hand off to it from the catalogue;
   Inflator (and, later, Clipper and Limiter) is a single-module product that
   does not warrant one, so its detail page is rendered here instead. The
   surface it describes is deliberately small -- Amount, Input Gain, Output
   Gain and Engaged -- and that is stated as the product's shape, not as a
   list of things it is still missing. */
export function renderProductInflator() {
  const product = getProduct('inflator');
  return shell({
    title: 'StudioZIO Inflator — free plug-in for macOS & Windows',
    description:
      'Free harmonic enhancement plug-in, one focused stage. macOS: Audio Unit, VST3, AAX, Standalone. Windows: VST3, AAX, Standalone. Signed installers.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    scripts: EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : '',
    jsonLd: inflatorJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>StudioZIO Inflator</h1>
          <p class="lede">${escapeHtml(product.description)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
            ${chip(product.price)}
            <span class="chip chip--bare chip--flag"><span class="dot" aria-hidden="true"></span>Notarized build</span>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="shot-title">
      <div class="shell">
        <h2 id="shot-title" class="sr-only">The Inflator window</h2>
        <img class="product-shot" src="/assets/media/inflator-ui.webp" width="480" height="384"
          decoding="async" fetchpriority="high"
          alt="The StudioZIO Inflator window: an Amount slider, Input and Output gain fields, the Engaged switch, and input/output level meters.">
      </div>
    </section>
    <section class="section" aria-labelledby="controls-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Surface</p>
          <h2 id="controls-title">Deliberately simple</h2>
          <p class="lede">Inflator does one job, so its window asks one thing of you at a time.</p>
          <p class="lede">Inflator is StudioZIO&rsquo;s own design &mdash; not a port or an emulation of another plug-in. One fixed curve rounds peaks off smoothly rather than cutting them, so the sound thickens and gains apparent loudness without the edge a clipper leaves behind.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Amount</dt><dd>The harmonic enhancement control.</dd></div>
          <div><dt>Input Gain</dt><dd>Trims level going into the stage.</dd></div>
          <div><dt>Output Gain</dt><dd>Trims level coming back out.</dd></div>
          <div><dt>Engaged</dt><dd>Crossfaded bypass, switched without a click.</dd></div>
          <div><dt>Metering</dt><dd>Input and output levels, live.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="download-title">
      <div class="shell">
        <div class="panel-float download-row">
          <div>
            <p class="eyebrow">${product.windows ? 'Official installers' : 'Official macOS installer'}</p>
            <h2 id="download-title">Inflator ${escapeHtml(product.version)}</h2>
            <p class="lede">Version ${escapeHtml(product.version)} · ${formatList(product.formats)}</p>
            <div class="chip-row mt-sm">
              ${chip(product.signing)}${chip(product.notarization, 'flag')}${chip(product.architecture.split(' —')[0])}
            </div>
          </div>
          <div class="actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
          </div>
        </div>${earlyAccessSignup(product.slug)}
        <dl class="spec-grid mt-md">
          <div><dt>Installer</dt><dd><code>${escapeHtml(product.filename)}</code></dd></div>
          <div><dt>Platform</dt><dd>${product.windows ? `${escapeHtml(product.platform)} &amp; Windows` : escapeHtml(product.platform)}</dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${escapeHtml(product.sha256)}</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="support-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Help</p>
          <h2 id="support-title">Support</h2>
          <p class="lede">Bug reports and technical questions reach the person who writes the code, through the <a href="/contact/">contact form</a>.</p>
        </div>
      </div>
    </section>`
  });
}

/* The second hub-native product page, on the same sections Inflator uses. Two
   differences, both because the product is different rather than because the
   pattern changed: the surface section is split in two, since what this plug-in
   controls and what it reports are separate ideas, and the installer
   specification carries a latency figure, which is a number a mastering
   engineer checks before installing anything.

   The ceiling is described as what the output is held to, and the meters as
   readings rather than guarantees, because that is what each of them is.

   The hero carries a line of its own above the catalogue description. The
   description is written for the card and for the structured data, where it has
   to say what the product is to someone who has not asked; on the page itself
   the reader has already arrived, and what they want first is the division of
   labour -- you drive it, it holds. The technical sentence stays directly
   underneath rather than moving, so the first screen still says what the
   plug-in actually does. */
export function renderProductMaximizer() {
  const product = getProduct('maximizer');
  return shell({
    title: 'StudioZIO Maximizer — true-peak limiting for macOS',
    description:
      'StudioZIO Maximizer is an adaptive mastering limiter for macOS with a strict true-peak ceiling, in Audio Unit, VST3, AAX and Standalone, signed and notarized.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    scripts: AB_SCRIPT + (EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''),
    jsonLd: maximizerJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>StudioZIO Maximizer</h1>
          <p class="lede">Drive it. The ceiling does the rest.</p>
          <p>${escapeHtml(product.description)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
            ${chip(product.price)}
            <span class="chip chip--bare chip--flag"><span class="dot" aria-hidden="true"></span>Notarized build</span>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="shot-title">
      <div class="shell">
        <h2 id="shot-title" class="sr-only">The Maximizer window</h2>
        <img class="product-shot" src="/assets/media/maximizer-ui.webp" width="480" height="533"
          decoding="async" fetchpriority="high"
          alt="The StudioZIO Maximizer window: Input Gain and Ceiling controls, the Engaged switch, and input sample peak, output true peak and gain-reduction meters.">
      </div>
    </section>
    <section class="section" id="listen" aria-labelledby="listen-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Hear it</p>
          <h2 id="listen-title">The same drums, twice</h2>
          <p class="lede">One passage rendered twice and switched instantly, so the playhead never moves. Both takes are matched to &minus;16.0 LUFS integrated with peaks at or below &minus;1 dBTP: at different levels the louder one always wins and the comparison tells you nothing.</p>
        </div>
        ${abCard('maximizer')}
      </div>
    </section>
    <section class="section" aria-labelledby="controls-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Surface</p>
          <h2 id="controls-title">Three controls</h2>
          <p class="lede">Loudness is set by how hard you drive it and where you put the ceiling. There is no threshold, no release-mode list and no output trim to reconcile with either of them.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Input Gain</dt><dd>How hard the limiter is driven.</dd></div>
          <div><dt>Ceiling</dt><dd>The true-peak level the output is held to. Default &minus;0.3 dBTP.</dd></div>
          <div><dt>Engaged</dt><dd>Takes the stage out of circuit for comparison.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="metering-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Metering</p>
          <h2 id="metering-title">Three readings</h2>
          <p class="lede">The level going in, the true peak coming out, and the reduction between them. The ceiling is the setting; the output meter is what actually left.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Input</dt><dd>Sample peak, dBFS.</dd></div>
          <div><dt>Output</dt><dd>True peak, dBTP.</dd></div>
          <div><dt>Gain reduction</dt><dd>dB.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="download-title">
      <div class="shell">
        <div class="panel-float download-row">
          <div>
            <p class="eyebrow">Official macOS installer</p>
            <h2 id="download-title">Maximizer ${escapeHtml(product.version)}</h2>
            <p class="lede">Version ${escapeHtml(product.version)} · ${formatList(product.formats)}</p>
            <div class="chip-row mt-sm">
              ${chip(product.signing)}${chip(product.notarization, 'flag')}${chip(product.architecture.split(' —')[0])}
            </div>
          </div>
          <div class="actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
          </div>
        </div>${earlyAccessSignup(product.slug)}
        <dl class="spec-grid mt-md">
          <div><dt>Installer</dt><dd><code>${escapeHtml(product.filename)}</code></dd></div>
          <div><dt>Platform</dt><dd>${escapeHtml(product.platform)} 11.0 (Big Sur) or newer</dd></div>
          <div><dt>Latency</dt><dd>323 samples at 44.1 kHz, 328 at 48 kHz.</dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${escapeHtml(product.sha256)}</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="support-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Help</p>
          <h2 id="support-title">Support</h2>
          <p class="lede">Bug reports and technical questions reach the person who writes the code, through the <a href="/contact/">contact form</a>.</p>
        </div>
      </div>
    </section>`
  });
}

export function renderProductCompressor() {
  const product = getProduct('compressor');
  return shell({
    title: 'StudioZIO Compressor — free plug-in for macOS & Windows',
    description:
      'Free two-mode compressor plug-in, Adaptive and Glue. macOS: Audio Unit, VST3, AAX, Standalone. Windows: VST3, AAX, Standalone. Signed installers.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    scripts: AB_SCRIPT + (EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''),
    jsonLd: compressorJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>StudioZIO Compressor</h1>
          <p class="lede">Pick the behaviour. Move one slider.</p>
          <p>${escapeHtml(product.description)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
            ${chip(product.price)}
            <span class="chip chip--bare chip--flag"><span class="dot" aria-hidden="true"></span>Notarized build</span>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="shot-title">
      <div class="shell">
        <h2 id="shot-title" class="sr-only">The Compressor window</h2>
        <img class="product-shot" src="/assets/media/compressor-ui.webp" width="558" height="419"
          decoding="async" fetchpriority="high"
          alt="The StudioZIO Compressor window: the Mode selector set to Glue, a single Compression control, the Engaged switch, and input, output and gain-reduction meters in dBFS and dB.">
      </div>
    </section>
    <section class="section" id="listen" aria-labelledby="listen-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Hear it</p>
          <h2 id="listen-title">The same loop, twice</h2>
          <p class="lede">One loop rendered twice and switched instantly, so the playhead never moves. Both takes are matched to &minus;20.0 LUFS integrated with peaks at or below &minus;1 dBTP: at different levels the louder one always wins and the comparison tells you nothing.</p>
        </div>
        ${abCard('compressor')}
      </div>
    </section>
    <section class="section" aria-labelledby="modes-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Modes</p>
          <h2 id="modes-title">Two behaviours</h2>
          <p class="lede">The mode decides how the stage moves. The Compression control decides how much of that movement you get. Nothing else changes between them.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Adaptive</dt><dd>Fast and transparent, for general-purpose work: it follows the material and stays out of the way.</dd></div>
          <div><dt>Glue</dt><dd>Slower, with a natural release, for drums, buses and mixes, where cohesion matters more than speed.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="controls-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Surface</p>
          <h2 id="controls-title">Three controls</h2>
          <p class="lede">There is no threshold, no ratio, no attack or release to set, and no output trim to put back what the stage took. The mode carries those decisions.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Mode</dt><dd>Adaptive or Glue.</dd></div>
          <div><dt>Compression</dt><dd>How much of that mode's behaviour is applied.</dd></div>
          <div><dt>Engaged</dt><dd>Takes the stage out of circuit for comparison.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="metering-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Metering</p>
          <h2 id="metering-title">Three readings</h2>
          <p class="lede">The level going in, the level coming out, and the reduction between them, readable while the material plays.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Input</dt><dd>dBFS.</dd></div>
          <div><dt>Output</dt><dd>dBFS.</dd></div>
          <div><dt>Gain reduction</dt><dd>dB.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="download-title">
      <div class="shell">
        <div class="panel-float download-row">
          <div>
            <p class="eyebrow">${product.windows ? 'Official installers' : 'Official macOS installer'}</p>
            <h2 id="download-title">Compressor ${escapeHtml(product.version)}</h2>
            <p class="lede">Version ${escapeHtml(product.version)} · ${formatList(product.formats)}</p>
            <div class="chip-row mt-sm">
              ${chip(product.signing)}${chip(product.notarization, 'flag')}${chip(product.architecture.split(' —')[0])}
            </div>
          </div>
          <div class="actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
          </div>
        </div>${earlyAccessSignup(product.slug)}
        <dl class="spec-grid mt-md">
          <div><dt>Installer</dt><dd><code>${escapeHtml(product.filename)}</code></dd></div>
          <div><dt>Platform</dt><dd>${product.windows ? `${escapeHtml(product.platform)} &amp; Windows` : escapeHtml(product.platform)}</dd></div>
          <div><dt>Latency</dt><dd>64 samples, in either mode.</dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${escapeHtml(product.sha256)}</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="support-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Help</p>
          <h2 id="support-title">Support</h2>
          <p class="lede">Bug reports and technical questions reach the person who writes the code, through the <a href="/contact/">contact form</a>.</p>
        </div>
      </div>
    </section>`
  });
}

/* The one page on the hub that takes input rather than giving it. The form
   posts through src/contact.js; the CSP allows that single endpoint and
   nothing else, and blocks a native POST entirely, so there is no quiet path
   for a message to leave this page by. */

/* The bundle page. Its contents list is the catalogue rendered through the
   same card component the catalogue itself uses, filtered to everything but
   the bundle -- so a product added to catalog.mjs appears here without this
   function being touched, and the two surfaces can never disagree about what
   ships. It is also the one page that names the catalogue product by product,
   which is what a bundle page is: the catalogue describing itself. */
export function renderProductEverything() {
  const product = getProduct('everything');
  const contents = products.filter((entry) => entry.slug !== 'everything');
  return shell({
    title: 'StudioZIO Everything — seven plug-ins in one installer',
    description:
      'StudioZIO Everything puts seven StudioZIO plug-ins on macOS from a single signed and notarized installer, in Audio Unit, VST3, AAX and Standalone.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    scripts: `${COUNTER_SCRIPT}${METERS_SCRIPT}` + (EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''),
    jsonLd: everythingJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>StudioZIO Everything</h1>
          <p class="lede">Seven plug-ins. One installer.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
            ${chip(product.price)}
            <span class="chip chip--bare chip--flag"><span class="dot" aria-hidden="true"></span>Notarized build</span>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="count-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Why one package</p>
          <h2 id="count-title">Seven downloads become one</h2>
          <p class="lede">Every plug-in here is already free on its own. What the bundle changes is the number of steps between you and a working install.</p>
        </div>
        <div class="panel count-figure">
          <div class="count-row">
            <span class="count-cell">
              <span class="count-num" data-count-from="0" data-count-to="7">7</span>
              <span class="count-label">separate downloads</span>
            </span>
            <span class="count-arrow" aria-hidden="true">&rarr;</span>
            <span class="count-cell count-cell--to">
              <span class="count-num">1</span>
              <span class="count-label">installer</span>
            </span>
          </div>
          <div class="count-row">
            <span class="count-cell">
              <span class="count-num" data-count-from="0" data-count-to="7">7</span>
              <span class="count-label">checksums to verify</span>
            </span>
            <span class="count-arrow" aria-hidden="true">&rarr;</span>
            <span class="count-cell count-cell--to">
              <span class="count-num">1</span>
              <span class="count-label">checksum</span>
            </span>
          </div>
          <p class="count-note">${escapeHtml(FREE_PROMISE)}</p>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="included-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Contents</p>
          <h2 id="included-title">What&rsquo;s included in StudioZIO Everything</h2>
          <p class="lede">Every one of these installs from the single package, and every one of them is also a free download on its own. Open any of them for its controls, its documentation and its own installer.</p>
        </div>
        <div class="card-grid">${contents.map(productCard).join('')}</div>
      </div>
    </section>
    <section class="section" aria-labelledby="install-title">
      <div class="shell">
        <div class="panel-float download-row">
          <div>
            <p class="eyebrow">Official macOS installer</p>
            <h2 id="install-title">Everything ${escapeHtml(product.version)}</h2>
            <p class="lede">${formatList(product.formats)}, in one package.</p>
            <div class="chip-row mt-sm">
              ${chip(product.signing)}${chip(product.notarization, 'flag')}${chip(product.architecture.split(' —')[0])}
            </div>
          </div>
          <div class="actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
          </div>
        </div>${earlyAccessSignup(product.slug)}
        <dl class="spec-grid mt-lg">
          <div><dt>Installer</dt><dd><code>${escapeHtml(product.filename)}</code></dd></div>
          <div><dt>Requires</dt><dd>macOS 11 or later.</dd></div>
          <div><dt>Architecture</dt><dd>Universal. Six of the seven run on Apple Silicon and on Intel.</dd></div>
          <div><dt>On an Intel Mac or macOS 11</dt><dd>StudioZIO Tempo Delay needs Apple Silicon and macOS 12 or later. On any other Mac the installer leaves it unselected and switched off; everything else installs and runs.</dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${escapeHtml(product.sha256)}</dd></div>
        </dl>
      </div>
    </section>`
  });
}

export function renderProductDeEsser() {
  const product = getProduct('de-esser');
  return shell({
    title: 'StudioZIO De-Esser — free plug-in for macOS & Windows',
    description:
      'Free two-mode de-esser plug-in, Natural and Control. macOS: Audio Unit, VST3, AAX, Standalone. Windows: VST3, AAX, Standalone. Signed installers.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    scripts: AB_SCRIPT + (EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''),
    jsonLd: deEsserJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO software</p>
          <h1>StudioZIO De-Esser</h1>
          <p class="lede">A dynamic bell, or a split band.</p>
          <p>${escapeHtml(product.description)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
            ${chip(product.price)}
            <span class="chip chip--bare chip--flag"><span class="dot" aria-hidden="true"></span>Notarized build</span>
          </div>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="shot-title">
      <div class="shell">
        <h2 id="shot-title" class="sr-only">The De-Esser window</h2>
        <img class="product-shot" src="/assets/media/de-esser-ui.webp" width="500" height="380"
          decoding="async" fetchpriority="high"
          alt="The StudioZIO De-Esser window: the Mode selector offering Natural and Control, a single Amount slider, the Engaged switch, and input, output and gain-reduction meters in dBFS and dB.">
      </div>
    </section>
    <section class="section" id="listen" aria-labelledby="listen-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Hear it</p>
          <h2 id="listen-title">The same passage, twice</h2>
          <p class="lede">One passage rendered twice and switched instantly, so the playhead never moves. Both takes are matched to &minus;18.0 LUFS integrated: at different levels the louder one always wins and the comparison tells you nothing. The peaks are left alone, because the difference between them is the work.</p>
        </div>
        ${abCard('de-esser')}
      </div>
    </section>
    <section class="section" aria-labelledby="modes-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Modes</p>
          <h2 id="modes-title">Two ways to take the edge off</h2>
          <p class="lede">Both work on the sibilance and leave the body alone. They differ in how narrowly they reach for it.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Natural</dt><dd>A dynamic bell around 7 kHz, narrow enough to leave the rest of the top end where it is.</dd></div>
          <div><dt>Control</dt><dd>A split band above 5 kHz, held down as a whole for firmer, steadier reduction.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="controls-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Surface</p>
          <h2 id="controls-title">Deliberately simple</h2>
          <p class="lede">De-Esser does one job, so its window asks one thing of you at a time.</p>
        </div>
        <dl class="spec-grid">
          <div><dt>Mode</dt><dd>Natural or Control.</dd></div>
          <div><dt>Amount</dt><dd>How much of the chosen mode you get.</dd></div>
          <div><dt>Engaged</dt><dd>Crossfaded bypass, switched without a click.</dd></div>
          <div><dt>Metering</dt><dd>Input, output and gain reduction, live.</dd></div>
          <div><dt>Latency</dt><dd>0 samples, in either mode.</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="install-title">
      <div class="shell">
        <div class="panel-float download-row">
          <div>
            <p class="eyebrow">${product.windows ? 'Official installers' : 'Official macOS installer'}</p>
            <h2 id="install-title">De-Esser ${escapeHtml(product.version)}</h2>
            <p class="lede">Version ${escapeHtml(product.version)} &middot; ${formatList(product.formats)}</p>
            <div class="chip-row mt-sm">
              ${chip(product.signing)}${chip(product.notarization, 'flag')}${chip(product.architecture.split(' —')[0])}
            </div>
          </div>
          <div class="actions">
            <a class="btn btn-primary" href="${escapeHtml(product.downloadUrl)}"
              data-event="download_click" data-ev-product="${product.slug}" data-ev-version="${escapeHtml(product.version)}">Download for macOS</a>
            ${windowsDownloadButton(product)}
          </div>
        </div>${earlyAccessSignup(product.slug)}
        <dl class="spec-grid mt-md">
          <div><dt>Installer</dt><dd><code>${escapeHtml(product.filename)}</code></dd></div>
          <div><dt>Platform</dt><dd>${product.windows ? `${escapeHtml(product.platform)} &amp; Windows` : escapeHtml(product.platform)}</dd></div>
          <div><dt>Latency</dt><dd>0 samples, in either mode.</dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${escapeHtml(product.sha256)}</dd></div>
        </dl>
      </div>
    </section>
    <section class="section" aria-labelledby="support-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Help</p>
          <h2 id="support-title">Support</h2>
          <p class="lede">Bug reports and technical questions reach the person who writes the code, through the <a href="/contact/">contact form</a>.</p>
        </div>
      </div>
    </section>`
  });
}

export function renderContact() {
  return shell({
    title: 'Contact and support — StudioZIO',
    description:
      'Reach the person who writes the code behind the StudioZIO plug-ins: bug reports, host compatibility and setup questions, answered directly.',
    canonical: `${HUB_ORIGIN}/contact/`,
    current: 'contact',
    scripts: scriptTag('contact.js'),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Support</p>
          <h1>Talk to the people who build it</h1>
          <p class="lede">Bug reports, host compatibility and setup questions all reach the same desk. Most answers go out within 24&ndash;48 business hours.</p>
          <p>For installers and product documentation, start with the <a href="/products/">product catalogue</a>.</p>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="shell">
        <form class="panel-float support-form" novalidate="false">
          <div class="form-hp" aria-hidden="true">
            <label for="company">Company</label>
            <input id="company" name="company" type="text" tabindex="-1" autocomplete="off">
          </div>

          <div class="form-grid form-grid--2">
            <div class="form-row">
              <label class="form-label" for="name">Name <span class="req">required</span></label>
              <input id="name" name="name" class="field" type="text" required autocomplete="name">
            </div>
            <div class="form-row">
              <label class="form-label" for="email">Email <span class="req">required</span></label>
              <input id="email" name="email" class="field" type="email" required autocomplete="email">
              <p class="form-hint">The only address the reply can reach.</p>
            </div>
          </div>

          <div class="form-grid form-grid--3">
            <div class="form-row">
              <label class="form-label" for="category">Category</label>
              <select id="category" name="category" class="field">
                <option value="Technical support">Technical support</option>
                <option value="Novyra">Novyra</option>
                <option value="DAW compatibility">DAW compatibility</option>
                <option value="Bug report">Bug report</option>
                <option value="Feature inquiry">Feature inquiry</option>
                <option value="Licence and download">Licence and download</option>
                <option value="Privacy request">Privacy request</option>
              </select>
            </div>
            <div class="form-row">
              <label class="form-label" for="os">Operating system</label>
              <input id="os" name="os" class="field field-mono" type="text" placeholder="macOS 14">
            </div>
            <div class="form-row">
              <label class="form-label" for="daw">Host DAW</label>
              <input id="daw" name="daw" class="field field-mono" type="text" placeholder="Logic Pro">
            </div>
          </div>

          <div class="form-row">
            <label class="form-label" for="message">Message <span class="req">required</span></label>
            <textarea id="message" name="message" class="field field-area" rows="7" required></textarea>
            <p class="form-hint">For a bug, the host, its version and what you did before it happened get to an answer fastest.</p>
          </div>

          <p class="form-status" role="status" aria-live="polite"></p>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Send message</button>
          </div>
          <p class="form-hint" id="contact-privacy">What you send here is used only to answer you. Formspree, a US-based form service, delivers it to StudioZIO's inbox. The <a href="/privacy/">privacy policy</a> says how long it is kept and how to have it deleted.</p>
        </form>

        <noscript>
          <p class="form-note">This form needs JavaScript to send. With it switched off nothing is submitted, so please enable it for this page rather than assuming a message went through.</p>
        </noscript>
      </div>
    </section>`
  });
}

/* ---------- search ------------------------------------------------------
   One box for four properties. The estate is small enough that a visitor can
   reach any page from the header, and too spread out to answer a question
   like "where does it say what EXPECTED TP means" without opening three
   sites. So the index covers all four and the page lives here, on the hub,
   which is the only property that already speaks for the others.

   It runs entirely in the browser: search.js downloads one JSON file from
   this origin and matches against it locally. Nothing typed here is sent
   anywhere, there is no search backend, and the CSP's connect-src stays
   'self'. There is deliberately no <form>: the CSP's form-action allows only
   Buttondown, and a form that cannot submit is a promise the page could not
   keep. */

export function renderSearch({
  searchIndexUrl = '/assets/search-index.json',
  searchScriptUrl = jsAsset('search.js').url,
  searchScriptIntegrity = jsAsset('search.js').integrity
} = {}) {
  return shell({
    title: 'Search every StudioZIO page — StudioZIO',
    description:
      'Search every StudioZIO page at once: the hub, the Mastering Suite site, Tempo Delay and MixRack. It runs in your browser, with no query sent anywhere.',
    canonical: `${HUB_ORIGIN}/search/`,
    current: 'search',
    preloads: `<link rel="preload" href="${escapeHtml(searchIndexUrl)}" as="fetch" crossorigin="anonymous">`,
    scripts: `<script src="${escapeHtml(searchScriptUrl)}" integrity="${escapeHtml(searchScriptIntegrity)}" defer></script>`,
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Search</p>
          <h1>One box, every StudioZIO page</h1>
          <p class="lede">The hub, the Mastering Suite site, Tempo Delay and MixRack are indexed together. The search runs in your browser: what you type stays on your machine.</p>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="shell">
        <div class="panel-float search-form">
          <div class="form-row">
            <label class="form-label" for="search-query">Search StudioZIO</label>
            <input id="search-query" class="field" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="oversampling, AAX, latency, install&hellip;">
            <p class="form-hint">Results appear as you type. Two letters are enough to start.</p>
          </div>
          <p class="result-status" id="search-status" role="status" aria-live="polite"></p>
        </div>
        <div class="card-grid card-grid--2 mt-lg" id="search-results"></div>
        <noscript>
          <p class="mt-lg">Search needs JavaScript, because the index is matched in your browser rather than on a server. Without it, the <a href="/notes/">technical notes</a>, the <a href="/products/">product catalogue</a> and the <a href="/community/">community pages</a> are the places to look, and <a href="/contact/">support</a> will answer a question directly.</p>
        </noscript>
      </div>
    </section>`
  });
}

/* ---------- privacy ------------------------------------------------------
   What this site collects today, stated flow by flow, in English and -- for
   the operator's home jurisdiction -- as a KVKK aydınlatma metni in Turkish.

   Published before StudioZIO is a registered business, by owner decision of
   2026-09-21, because the site already collects data (Google Analytics,
   Formspree) and a visitor is owed the notice now, not after registration.
   So the controller is the person who operates the site today, named as the
   press page already names him, and the page says plainly that the business
   is not registered yet. Nothing here claims a compliance status.

   Clauses still awaiting professional review (the draft marked them ⚖) are
   written as narrow statements of fact and listed here rather than on the
   page. Tracked in the commercialisation workspace:
   commercial/website/PRIVACY_KVKK_LEGAL_REVIEW_ITEMS.md
     LEGAL_REVIEW_REQUIRED  controller postal address (KVKK md. 10) -- added at
                            registration (virtual office), not a home address
     LEGAL_REVIEW_REQUIRED  VERBİS registration obligation
     LEGAL_REVIEW_REQUIRED  legal basis per flow (KVKK md. 5; GDPR Art. 6)
     LEGAL_REVIEW_REQUIRED  cross-border transfer mechanism (KVKK md. 9 as
                            amended by Law 7499; GDPR Chapter V)
     LEGAL_REVIEW_REQUIRED  whether the GDPR applies (Art. 3(2))
     LEGAL_REVIEW_REQUIRED  KVKK application channels (Başvuru Tebliği md. 5)
     LEGAL_REVIEW_REQUIRED  Early Access emails under Law 6563 / İYS
     LEGAL_REVIEW_REQUIRED  contact-message retention period (draft: 12 months) */

function privacyFlow({ title, rows }) {
  return `<div><dt>${escapeHtml(title)}</dt><dd><ul class="actionable-list">${rows
    .map(([label, text]) => `<li><strong>${escapeHtml(label)}:</strong> ${text}</li>`)
    .join('')}</ul></dd></div>`;
}

export function renderPrivacy() {
  const flows = [
    {
      title: 'Every visit: hosting',
      rows: [
        ['Data', 'IP address, browser and device details, the page requested and the time.'],
        ['Purpose', 'Deliver the site and protect it from abuse.'],
        ['Processor', 'Vercel Inc., United States.'],
        ['Kept', 'By Vercel under its own log retention. StudioZIO does not use this data to identify visitors.']
      ]
    },
    {
      title: 'Google Analytics',
      rows: [
        ['Data', 'A pseudonymous cookie identifier, pages viewed, clicks on download, listening and sign-up controls, whether a contact message was sent, words typed into the site search, device and browser type, and approximate location. Google Analytics does not store IP addresses.'],
        ['Purpose', 'Count visits, see which pages and downloads are used, and measure which ads bring visitors here.'],
        ['When', 'In the EU, EEA, UK, Switzerland and Türkiye, analytics and advertising cookies are set only after you choose Accept. Until then the Google tag still loads but sets no cookies and sends only cookieless signals. Elsewhere, measurement is on until you choose Decline. Ad personalisation is always off.'],
        ['Processor', 'Google Ireland Limited and Google LLC (United States).'],
        ['Kept', 'For the retention period set in this site&rsquo;s Google Analytics property, at most 14 months for event-level data.']
      ]
    },
    {
      title: 'Contact form',
      rows: [
        ['Data', 'Name, email address, category, operating system, host DAW and your message.'],
        ['Purpose', 'Answer you. It is not added to any mailing list.'],
        ['Processor', 'Formspree (United States) delivers the message to StudioZIO&rsquo;s Gmail inbox (Google).'],
        ['Kept', 'Deleted from the inbox and from Formspree within 12 months after the conversation ends, sooner if you ask.']
      ]
    },
    ...(EARLY_ACCESS_ENABLED
      ? [{
          title: 'StudioZIO Early Access',
          rows: [
            ['Data', 'Your email address, the page you signed up on, the date and wording of the consent you gave, your confirmation, and the technical data Buttondown records when you sign up and open emails.'],
            ['Purpose', 'Send StudioZIO Early Access emails: product updates, release news and testing opportunities. Only after you tick the consent box and confirm your address from the email Buttondown sends.'],
            ['Processor', 'Buttondown (United States) stores the list and sends the emails.'],
            ['Kept', 'Until you unsubscribe (a link is in every email) or ask for deletion. An address that is never confirmed receives no Early Access emails.']
          ]
        }]
      : []),
    {
      title: 'Downloads',
      rows: [
        ['Data', 'Installers are served by GitHub (United States), which receives your IP address when you download.'],
        ['Purpose', 'Deliver the installer. StudioZIO receives no personal data from the download itself.']
      ]
    }
  ];

  return shell({
    title: 'Privacy policy — StudioZIO',
    description:
      'What the StudioZIO website collects today, why, who processes it and how to ask for a copy or deletion. Includes the KVKK aydınlatma metni in Turkish.',
    canonical: `${HUB_ORIGIN}/privacy/`,
    current: 'privacy',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Privacy</p>
          <h1>Privacy policy</h1>
          <p class="lede">What this site collects today, why, who processes it, and how to ask for a copy or deletion. Last updated <time datetime="${PRIVACY_POLICY_DATE}">27 December 2026</time>.</p>
          <p><a href="#kvkk" lang="tr">KVKK Aydınlatma Metni (Türkçe)</a></p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-controller">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-controller">Who is responsible</h2>
        </div>
        <p class="lede">StudioZIO is not a registered company. It is the name under which Mert Erkan, an individual resident in Türkiye, publishes software. Mert Erkan is the data controller for the personal data described on this page. When StudioZIO is registered as a business, this page will name the registered business and its address.</p>
        <p class="lede">Contact for anything on this page: the <a href="/contact/">contact form</a> (choose &ldquo;Privacy request&rdquo;) or <a href="mailto:${PRIVACY_CONTACT_EMAIL}">${PRIVACY_CONTACT_EMAIL}</a>.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-flows">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-flows">What is collected, and by whom</h2>
        </div>
        <dl class="spec-grid">${flows.map(privacyFlow).join('')}</dl>
        <p class="lede mt-lg">Nothing else is collected. There are no customer accounts, no payments and no crash reporting on this site, and StudioZIO does not sell personal data.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-cookies">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-cookies">Cookies and browser storage</h2>
        </div>
        <ul class="actionable-list">
          <li>Google Analytics cookies (<code>_ga</code>, <code>_ga_*</code>), only under the consent rules above.</li>
          <li>Sonavyr interest uses a first-party <code>__Host-sz-interest</code> cookie for up to one year to prevent repeat counting for the same offer. Only a hashed anonymous browser token and aggregate interest are stored in Upstash Redis (United States). No email, IP address or device fingerprint is stored by the counter. Clearing cookies or changing browser can count again. This is an expression of interest, not a purchase or preorder.</li>
          <li>Your cookie choice, stored in your browser&rsquo;s local storage under <code>studiozio-consent</code>, so the banner does not ask again.</li>
          <li>A session-only flag (<code>studiozio-debug</code>), set only when a tester adds <code>?_dbg=1</code> to an address.</li>
          <li>A flag in local storage (<code>studiozio-internal</code>), set only when the site owner adds <code>?_int=1</code> to an address, so that the owner&rsquo;s own visits are left out of the statistics.</li>
        </ul>
        <p class="lede mt-md">To change your choice at any time, use the <strong>Cookies</strong> control in the footer of every page.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-transfers">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-transfers">Outside Türkiye</h2>
        </div>
        <p class="lede">Every service named above is based outside Türkiye, mainly in the United States, so using this site means your data is processed there.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-rights">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-rights">Your rights</h2>
        </div>
        <p class="lede">You can ask whether your data is processed, get a copy, have it corrected or deleted, object to processing, and withdraw consent at any time; under Turkish law these are the rights in Article 11 of the KVKK (Law No. 6698). If the EU or UK GDPR applies to you, you also have the rights it gives. Send requests through the contact routes above; they are answered within 30 days. You can also complain to the Personal Data Protection Authority (KVKK) or, in the EU or UK, to your data-protection authority.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="privacy-changes">
      <div class="shell">
        <div class="section-head">
          <h2 id="privacy-changes">Changes</h2>
        </div>
        <p class="lede">This page changes when the site changes. Each version carries its date at the top.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="kvkk" lang="tr">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Türkçe</p>
          <h2 id="kvkk">KVKK Aydınlatma Metni</h2>
        </div>
        <p class="lede"><strong>Veri sorumlusu:</strong> StudioZIO henüz tescilli bir işletme değildir. Bu internet sitesini Türkiye&rsquo;de yerleşik gerçek kişi Mert Erkan işletmektedir ve 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusudur. İşletme tescil edildiğinde bu metin tescilli işletmenin unvanı ve adresiyle güncellenecektir.</p>
        <p class="lede"><strong>İşlenen veriler ve amaçlar:</strong> Siteyi ziyaret ettiğinizde IP adresi, tarayıcı ve cihaz bilgisi siteyi sunmak ve kötüye kullanıma karşı korumak için; Google Analytics çerezleri ve kullanım verileri, ziyaretleri saymak ve hangi reklamların ziyaretçi getirdiğini ölçmek için (Türkiye&rsquo;de yalnızca &ldquo;Accept&rdquo; seçeneğini seçmenizden sonra); iletişim formunda verdiğiniz ad, e-posta adresi, konu, işletim sistemi, DAW bilgisi ve mesajınız size yanıt vermek için işlenir.${EARLY_ACCESS_ENABLED ? ' StudioZIO Early Access listesine verdiğiniz e-posta adresi, yalnızca onay kutusunu işaretleyip adresinizi onayladıktan sonra, ürün güncellemeleri, sürüm haberleri ve test fırsatları hakkında e-posta göndermek için işlenir.' : ''}</p>
        <p class="lede"><strong>Toplama yöntemi ve hukuki sebep:</strong> Veriler elektronik ortamda, site formları ve çerezler aracılığıyla toplanır. Analitik çerezler${EARLY_ACCESS_ENABLED ? ' ve Early Access e-postaları' : ''} açık rızanıza, iletişim formu ve teknik barındırma verileri veri sorumlusunun meşru menfaatine ve talebinize yanıt verilmesine dayanır.</p>
        <p class="lede"><strong>Aktarım:</strong> Veriler, hizmet aldığımız ve Türkiye dışında (ağırlıklı olarak ABD&rsquo;de) bulunan Vercel (barındırma), Google (analitik ve e-posta), Formspree (iletişim formu)${EARLY_ACCESS_ENABLED ? ', Buttondown (Early Access e-posta listesi)' : ''} ve GitHub (indirmeler) tarafından işlenir. Kişisel veriler satılmaz.</p>
        <p class="lede"><strong>Haklarınız:</strong> KVKK md. 11 uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.</p>
        <p class="lede"><strong>Başvuru:</strong> Taleplerinizi <a href="/contact/">iletişim formu</a> (&ldquo;Privacy request&rdquo;) veya <a href="mailto:${PRIVACY_CONTACT_EMAIL}">${PRIVACY_CONTACT_EMAIL}</a> adresi üzerinden iletebilirsiniz; ayrıca Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ&rsquo;de sayılan yöntemleri de kullanabilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır.</p>
      </div>
    </section>`
  });
}

/* ---------- StudioZIO Early Access ---------------------------------------
   A mailing list, nothing more: no product, date, price, discount, beta place
   or purchase priority is promised, and the page says so. The product in
   development is not named, because its name has not cleared trademark search.

   Consent is a separate, unticked, required checkbox. It posts
   metadata__consent=True, the value Buttondown's own required "consent"
   checkbox field expects (Settings > Subscribing), and consent_version names
   the wording agreed to, so the record sits next to the address it was
   given for. The hosted page buttondown.com/studiozio carries the same
   required box with the same sentence. Buttondown
   then sends its own confirmation email (double opt-in cannot be switched off
   on Buttondown), and nothing else is sent until the address is confirmed.

   A native POST, because Buttondown's embed endpoint requires one; the page
   is served with form-action https://buttondown.com and nothing wider. */
/* The Early Access sign-up, repeated directly under the download box on each
   product page, with the same wording as /early-access/ (owner's call,
   1 October 2026).

   After the download, never in front of it: the download itself still needs
   no email, which is the promise FREE_PROMISE makes. Same list, same consent
   wording and version; only metadata__source differs, so the list records
   which page a sign-up came from. One form per page, so the ids stay fixed. */
const EARLY_ACCESS_SCRIPT = scriptTag('early-access.js');

function earlyAccessSignup(slug, introduction = 'Join StudioZIO Early Access for product updates, release news and future testing opportunities.') {
  if (!EARLY_ACCESS_ENABLED) return '';
  return `
        <form class="panel-float early-access-form mt-md" action="${escapeHtml(EARLY_ACCESS_ENDPOINT)}" method="post" aria-labelledby="ea-title">
          <input type="hidden" name="metadata__consent_version" value="${EARLY_ACCESS_CONSENT_VERSION}">
          <input type="hidden" name="metadata__source" value="studiozio.tech/products/${escapeHtml(slug)}">

          <p class="eyebrow">Early Access</p>
          <h3 id="ea-title">StudioZIO Early Access</h3>
          <p class="lede">${escapeHtml(introduction)}</p>
          <p class="lede">It is an email list and nothing more: it costs nothing, and signing up does not reserve a product, a price, a discount, a release date or a place in any test.</p>

          <div class="form-row">
            <label class="form-label" for="ea-email">Email <span class="req">required</span></label>
            <input id="ea-email" name="email" class="field" type="email" required autocomplete="email" aria-describedby="ea-email-hint">
            <p class="form-hint" id="ea-email-hint">Used only for StudioZIO Early Access emails.</p>
          </div>

          <div class="form-check">
            <input id="ea-consent" name="metadata__consent" type="checkbox" value="True" required>
            <label for="ea-consent">${escapeHtml(EARLY_ACCESS_CONSENT_TEXT)} <span class="req">required</span></label>
          </div>

          <p class="form-hint">After you join, Buttondown sends an email asking you to confirm your address; nothing else arrives until you do. Every email has an unsubscribe link. Buttondown, a US-based newsletter service, stores the list and sends the emails. See the <a href="/privacy/">privacy policy</a>.</p>

          <p class="form-status" role="status" aria-live="polite"></p>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Join Early Access</button>
          </div>
        </form>`;
}

export function renderEarlyAccess() {
  return shell({
    title: 'StudioZIO Early Access — product news and testing opportunities',
    description:
      'Join StudioZIO Early Access for product updates, release news and future testing opportunities. Free, no commitment, unsubscribe at any time.',
    canonical: `${HUB_ORIGIN}/early-access/`,
    current: 'early-access',
    scripts: EARLY_ACCESS_SCRIPT,
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Early Access</p>
          <h1>StudioZIO Early Access</h1>
          <p class="lede">Join StudioZIO Early Access for product updates, release news and future testing opportunities.</p>
          <p class="lede">It is an email list and nothing more: it costs nothing, and signing up does not reserve a product, a price, a discount, a release date or a place in any test.</p>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="shell">
        <form class="panel-float early-access-form" action="${escapeHtml(EARLY_ACCESS_ENDPOINT)}" method="post">
          <input type="hidden" name="metadata__consent_version" value="${EARLY_ACCESS_CONSENT_VERSION}">
          <input type="hidden" name="metadata__source" value="studiozio.tech/early-access">

          <div class="form-row">
            <label class="form-label" for="ea-email">Email <span class="req">required</span></label>
            <input id="ea-email" name="email" class="field" type="email" required autocomplete="email" aria-describedby="ea-email-hint">
            <p class="form-hint" id="ea-email-hint">Used only for StudioZIO Early Access emails.</p>
          </div>

          <div class="form-check">
            <input id="ea-consent" name="metadata__consent" type="checkbox" value="True" required>
            <label for="ea-consent">${escapeHtml(EARLY_ACCESS_CONSENT_TEXT)} <span class="req">required</span></label>
          </div>

          <p class="form-hint">After you join, Buttondown sends an email asking you to confirm your address; nothing else arrives until you do. Every email has an unsubscribe link. Buttondown, a US-based newsletter service, stores the list and sends the emails. See the <a href="/privacy/">privacy policy</a>.</p>

          <p class="form-status" role="status" aria-live="polite"></p>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Join Early Access</button>
          </div>
        </form>
      </div>
    </section>`
  });
}

export function renderNotFound() {
  return shell({
    title: 'Page not found — StudioZIO',
    description: 'The requested StudioZIO page could not be found.',
    current: '',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <p class="eyebrow">404</p>
        <h1>Page not found</h1>
        <p class="lede">The requested page is not available.</p>
        <div class="hero-actions"><a class="btn btn-primary" href="/">Return to the hub</a></div>
      </div>
    </section>`
  });
}


/* ---------- technical notes ---------------------------------------------
   Things the plug-ins assert on their own surface -- that EXPECTED TP is a
   ceiling-derived reference, that oversampling is set per stage, that
   AAX support and Pro Tools validation -- explained somewhere that is not a product
   page. The list lives in notes.mjs and the routes, the sitemap and the
   validator are all derived from it, so they cannot disagree about which
   notes exist. */

function noteCard(note) {
  return `<article class="panel module-card">
          <h3><a href="/notes/${escapeHtml(note.slug)}/">${escapeHtml(note.heading)}</a></h3>
          <p>${escapeHtml(note.standfirst)}</p>
        </article>`;
}

export function renderNotes() {
  return shell({
    title: 'Technical notes — StudioZIO',
    description:
      'Technical notes from StudioZIO on true-peak limiting, oversampling, delay design and AAX support: what the plug-ins report, and why they behave that way.',
    canonical: `${HUB_ORIGIN}/notes/`,
    current: 'notes',
    jsonLd: notesJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">StudioZIO</p>
          <h1>Technical notes</h1>
          <p class="lede">The plug-ins report a few things that look odd until you know why. These are the explanations, written out rather than left on a product page.</p>
        </div>
      </div>
    </section>
    <section class="section" aria-labelledby="notes-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Notes</p>
          <h2 id="notes-title">Measurement and design, explained</h2>
        </div>
        <div class="card-grid card-grid--2">${notesNewestFirst().map(noteCard).join('')}</div>
        <p class="mt-lg">More about the plug-ins on the <a href="/products/">products page</a>, or <a href="${HOMEBREW_URL}">install via Homebrew</a> with the cask commands shown there. For help, <a href="/contact/">get in touch</a>.</p>
      </div>
    </section>`
  });
}

/* Note prose is escaped, then a small allow-list is let back through: links,
   and -- for the notes that quote commands and field names -- inline code and
   emphasis, with no attributes. Nothing else a note writes can become markup. */
function formatNoteParagraph(line) {
  return escapeHtml(line)
    .replace(/&lt;a href=&quot;([^&"]+)&quot;&gt;(.*?)&lt;\/a&gt;/g, '<a href="$1">$2</a>')
    .replace(/&lt;(code|em|strong)&gt;(.*?)&lt;\/\1&gt;/g, '<$1>$2</$1>');
}

/* ---------- note article parts ------------------------------------------
   The first twelve notes are headings and paragraphs, and they render exactly
   as before. A note that needs more -- a byline, a command, a table, a static
   figure, the evidence behind it -- opts in per field, so nothing here changes
   a note that does not ask for it.

   A section either carries `p` (paragraphs, the original shape) or `content`:
   an ordered list of blocks, each one of p, ul, code, table, svg, img or
   evidence. An unknown block stops the build rather than rendering nothing. */

const NOTE_FIGURE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), 'notes-figures');
const NOTE_FIGURE_FILE = /^[a-z0-9][a-z0-9.-]*\.(svg|png|webp|jpg)$/;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* Written out rather than left to Intl, so the build prints the same date on
   every machine regardless of locale. */
function formatNoteDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/* The byline is shown only for notes that name an author; the library's
   unsigned notes keep their unsigned header. */
function noteMeta(note) {
  if (!note.author) return '';
  const updated = note.updated
    ? ` · Updated <time datetime="${escapeHtml(note.updated)}">${formatNoteDate(note.updated)}</time>`
    : '';
  return `<p class="note-meta">By ${escapeHtml(note.author.name)} · <time datetime="${escapeHtml(note.published)}">${formatNoteDate(note.published)}</time>${updated}</p>`;
}

function noteFigureFile(file) {
  if (!NOTE_FIGURE_FILE.test(file)) throw new Error(`Note figure file name not allowed: ${file}`);
  return resolve(NOTE_FIGURE_ROOT, file);
}

/* A static SVG figure is inlined rather than linked, so it draws with the
   site's own tokens (see .nf-* in styles.css) instead of carrying colours of
   its own, and needs no request of its own. */
function noteInlineSvg(file) {
  const svg = readFileSync(noteFigureFile(file), 'utf8').trim();
  if (!svg.startsWith('<svg') || /<script|\son\w+=/i.test(svg)) {
    throw new Error(`Note figure ${file} is not a plain static SVG`);
  }
  return svg;
}

function noteCaption(caption) {
  return caption ? `<figcaption>${formatNoteParagraph(caption)}</figcaption>` : '';
}

function noteEvidence(evidence) {
  return `<aside class="note-evidence" aria-label="Evidence">
          <p class="eyebrow">Evidence</p>
          <p>${formatNoteParagraph(evidence.summary)}</p>
          <ul class="note-list">${evidence.items.map((item) => `<li>${formatNoteParagraph(item)}</li>`).join('')}</ul>
          <p class="note-evidence-link"><a href="${escapeHtml(evidence.href)}" rel="noopener">${escapeHtml(evidence.label)}</a></p>
        </aside>`;
}

function noteBlock(block, note) {
  if ('p' in block) return `<p class="lede">${formatNoteParagraph(block.p)}</p>`;
  if ('ul' in block) {
    return `<ul class="note-list">${block.ul.map((item) => `<li>${formatNoteParagraph(item)}</li>`).join('')}</ul>`;
  }
  if ('code' in block) {
    const label = block.label ? `<figcaption class="note-code-label">${escapeHtml(block.label)}</figcaption>` : '';
    return `<figure class="note-code">${label}<pre tabindex="0"><code>${escapeHtml(block.code)}</code></pre></figure>`;
  }
  if ('table' in block) {
    const { head, rows, caption } = block.table;
    const thead = `<thead><tr>${head.map((cell) => `<th scope="col">${formatNoteParagraph(cell)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${rows
      .map(([first, ...rest]) => `<tr><th scope="row">${formatNoteParagraph(first)}</th>${rest.map((cell) => `<td>${formatNoteParagraph(cell)}</td>`).join('')}</tr>`)
      .join('')}</tbody>`;
    return `<figure class="note-table"><div class="note-table-scroll" tabindex="0"><table>${thead}${tbody}</table></div>${noteCaption(caption)}</figure>`;
  }
  if ('svg' in block) return `<figure class="note-figure">${noteInlineSvg(block.svg)}${noteCaption(block.caption)}</figure>`;
  if ('img' in block) {
    noteFigureFile(block.img);
    return `<figure class="note-figure"><img src="/assets/notes/${escapeHtml(block.img)}" alt="${escapeHtml(block.alt)}" width="${Number(block.width)}" height="${Number(block.height)}" loading="lazy" decoding="async">${noteCaption(block.caption)}</figure>`;
  }
  if ('evidence' in block) {
    if (!note.evidence) throw new Error(`Note ${note.slug} places evidence but declares none`);
    return noteEvidence(note.evidence);
  }
  throw new Error(`Note ${note.slug} has an unknown block: ${Object.keys(block).join(', ')}`);
}

function noteSectionBody(part, note) {
  if (part.content) return part.content.map((block) => noteBlock(block, note)).join('');
  return part.p.map((line) => `<p class="lede">${formatNoteParagraph(line)}</p>`).join('');
}

/* ---------- note figures ------------------------------------------------
   A note may attach a figure to one of its sections. There is one here, and
   it is not an illustration of the text: it is the text's argument, handed to
   the reader to try. The note says a single global oversampling switch has to
   be wrong for at least one stage; the figure lets someone pick that switch
   and watch which stages it is wrong for.

   The four stages and their rates are the ones the note names and the ones
   the plug-in ships. Nothing here is a guess: below its rate a stage aliases,
   above it the stage spends processor on margin it will never use, and at it
   the stage is what shipped.

   It renders in its shipped state -- every stage at its own rate -- so a
   visitor with no JavaScript reads the true picture and simply cannot move
   it. os-figure.js adds the moving part. */

const OVERSAMPLING_STAGES = Object.freeze([
  Object.freeze({ key: 'saturation', label: 'Saturation', rate: 4, detail: 'antiderivative anti-aliasing' }),
  Object.freeze({ key: 'soft-clip', label: 'Soft clipping', rate: 16, detail: 'widest harmonic spread' }),
  Object.freeze({ key: 'hard-clip', label: 'Hard clipping', rate: 8, detail: 'polyBLAMP transition correction' }),
  Object.freeze({ key: 'true-peak', label: 'True-peak detection', rate: 16, detail: '512 taps per phase' })
]);

const OVERSAMPLING_CHOICES = Object.freeze([1, 2, 4, 8, 16]);

function oversamplingFigure() {
  const dial = OVERSAMPLING_CHOICES.map(
    (factor) => `<button class="osfig-pick" type="button" data-os="${factor}" aria-pressed="false">${factor}&times;</button>`
  ).join('');

  const stages = OVERSAMPLING_STAGES.map(
    (stage) => `<li class="osfig-stage" data-stage="${stage.key}" data-rate="${stage.rate}" data-state="ok">
            <span class="osfig-k">${escapeHtml(stage.label)}</span>
            <span class="osfig-lane osfig-lane--${stage.rate}" aria-hidden="true"></span>
            <span class="osfig-rate">${stage.rate}&times;</span>
            <span class="osfig-verdict">as shipped</span>
            <span class="osfig-detail">${escapeHtml(stage.detail)}</span>
          </li>`
  ).join('');

  return `<figure class="osfig" aria-labelledby="osfig-title">
        <figcaption id="osfig-title" class="osfig-head">
          Most plug-ins offer one oversampling factor for everything inside. Choose one and see which
          stages it is wrong for, or take the per-stage answer the plug-in ships.
        </figcaption>
        <div class="osfig-dial" role="group" aria-label="Oversampling factor for the whole plug-in">
          ${dial}
          <button class="osfig-pick osfig-pick--shipped" type="button" data-os="stage" aria-pressed="true">Per stage</button>
        </div>
        <ol class="osfig-stages">${stages}</ol>
        <p class="osfig-summary" role="status">Every stage at the rate it needs &mdash; the one the plug-in ships.</p>
      </figure>`;
}

/* ---------- what EXPECTED TP is derived from ----------------------------
   The note's subject is a distinction, not a number: EXPECTED TP is
   calculated from the ceiling with a fixed 0.01 dB allowance, and it does not
   inspect the audio. A paragraph can say that. Two dials show it: move the
   ceiling and the readout moves with it; change the programme and nothing
   moves at all, because the programme was never in the sum.

   The allowance and the arithmetic are the plug-in's own. The programme
   choices carry no numbers, because none could be known from here -- which is
   the point the figure is making. */

const TP_CEILINGS = Object.freeze(['-3.0', '-2.0', '-1.0', '-0.5', '-0.1']);

const TP_PROGRAMME = Object.freeze([
  Object.freeze({ key: 'quiet', label: 'A quiet mix' }),
  Object.freeze({ key: 'loud', label: 'A loud master' }),
  Object.freeze({ key: 'limited', label: 'Heavily limited' })
]);

function expectedTpFigure() {
  const ceilings = TP_CEILINGS.map(
    (value) => `<button class="figdial-pick" type="button" data-ceiling="${value}" aria-pressed="${
      value === '-1.0' ? 'true' : 'false'
    }">${value}</button>`
  ).join('');

  const programme = TP_PROGRAMME.map(
    (item) => `<button class="figdial-pick" type="button" data-programme="${item.key}" aria-pressed="${
      item.key === 'quiet' ? 'true' : 'false'
    }">${escapeHtml(item.label)}</button>`
  ).join('');

  return `<figure class="tpfig" aria-labelledby="tpfig-title">
        <figcaption id="tpfig-title" class="osfig-head">
          EXPECTED TP is calculated from the ceiling with a fixed 0.01&nbsp;dB allowance. Move the ceiling
          and watch the readout follow it. Then change the programme, and watch it not.
        </figcaption>
        <div class="tpfig-dials">
          <div class="tpfig-dial">
            <span class="tpfig-legend">Ceiling &mdash; the setting you turn</span>
            <div class="figdial" role="group" aria-label="Ceiling">${ceilings}</div>
          </div>
          <div class="tpfig-dial">
            <span class="tpfig-legend">Programme &mdash; the audio passing through</span>
            <div class="figdial" role="group" aria-label="Programme">${programme}</div>
          </div>
        </div>
        <dl class="tpfig-sum">
          <div class="tpfig-row"><dt>Ceiling</dt><dd class="tpfig-ceiling">-1.0 dB</dd></div>
          <div class="tpfig-row"><dt>Fixed allowance</dt><dd>0.01 dB</dd></div>
          <div class="tpfig-row tpfig-row--out"><dt>EXPECTED TP</dt><dd class="tpfig-expected">-1.01 dB</dd></div>
          <div class="tpfig-row tpfig-row--unknown"><dt>True peak of your rendered file</dt><dd>not known from here</dd></div>
        </dl>
        <p class="osfig-summary" role="status">The readout is the ceiling, less the allowance. Nothing else is in the sum.</p>
      </figure>`;
}

/* ---------- what a reported latency makes the host do -------------------
   The note's claim is narrow: the number is about what the host has to move,
   not about what you hear. So the figure is the host. Suppose a plug-in on a
   parallel send reports n samples; every other track shifts by n to stay
   aligned. At zero, nothing shifts -- which is why the plug-in can sit on a
   send without the question arising.

   The sample counts on the dial are hypotheticals, offered as "suppose", and
   the figure says so. The only product number here is Tempo Delay's own, and
   it is the one the note states: zero. */

const LATENCY_CHOICES = Object.freeze([0, 64, 512, 2048]);

function latencyFigure() {
  const dial = LATENCY_CHOICES.map(
    (samples) => `<button class="figdial-pick" type="button" data-latency="${samples}" aria-pressed="${
      samples === 0 ? 'true' : 'false'
    }">${samples} samples</button>`
  ).join('');

  return `<figure class="latfig" aria-labelledby="latfig-title">
        <figcaption id="latfig-title" class="osfig-head">
          Suppose the plug-in on the send reports this many samples. The host delays every other track by
          the same amount so nothing drifts. Tempo Delay reports the first of them.
        </figcaption>
        <div class="figdial" role="group" aria-label="Reported latency">${dial}</div>
        <div class="latfig-tracks">
          <div class="latfig-track">
            <span class="latfig-name">Dry track</span>
            <span class="latfig-lane"><span class="latfig-block latfig-block--shifted"></span></span>
            <span class="latfig-shift">not moved</span>
          </div>
          <div class="latfig-track">
            <span class="latfig-name">Send &mdash; plug-in here</span>
            <span class="latfig-lane"><span class="latfig-block latfig-block--fixed"></span></span>
            <span class="latfig-shift">reports 0 samples</span>
          </div>
        </div>
        <p class="osfig-summary" role="status">At zero the host has nothing to compensate for, so nothing moves.</p>
      </figure>`;
}

/* ---------- two delay lines, not one with a spread ----------------------
   The note's claim is that two independent times make a pattern, and one time
   with an offset cannot. That is arithmetic, so the figure does the
   arithmetic: pick a division for each side and it says when the two lines
   meet again and how many taps each lays down before they do.

   Seven of the plug-in's sixteen divisions per channel are on the dial --
   enough to put a quarter against a dotted eighth, which is the example the
   note gives. The spread mode locks both sides to one division, because that
   is exactly what a single-time delay does.

   Without JavaScript the figure states the same facts in words and the
   drawing simply does not appear: the numbers are the point, the plot is the
   picture of them. */

const DELAY_DIVISIONS = Object.freeze([
  Object.freeze({ key: '1/4', label: '1/4', beats: '1' }),
  Object.freeze({ key: '1/4.', label: '1/4.', beats: '3/2' }),
  Object.freeze({ key: '1/4T', label: '1/4T', beats: '2/3' }),
  Object.freeze({ key: '1/8', label: '1/8', beats: '1/2' }),
  Object.freeze({ key: '1/8.', label: '1/8.', beats: '3/4' }),
  Object.freeze({ key: '1/8T', label: '1/8T', beats: '1/3' }),
  Object.freeze({ key: '1/16', label: '1/16', beats: '1/4' })
]);

function delayDial(side, current) {
  return DELAY_DIVISIONS.map(
    (division) => `<button class="figdial-pick" type="button" data-${side}="${division.key}" data-beats="${division.beats}" aria-pressed="${
      division.key === current ? 'true' : 'false'
    }">${escapeHtml(division.label)}</button>`
  ).join('');
}

function delayLinesFigure() {
  return `<figure class="dlfig" aria-labelledby="dlfig-title" data-mode="two">
        <figcaption id="dlfig-title" class="osfig-head">
          Give each side its own division and the two lines make a figure that drifts apart and comes back.
          Lock them to one time, the way a single delay with a spread control does, and they cannot.
          Seven of the sixteen divisions per channel are on the dials.
        </figcaption>
        <div class="figdial" role="group" aria-label="Delay design">
          <button class="figdial-pick" type="button" data-mode="one" aria-pressed="false">One time + spread</button>
          <button class="figdial-pick" type="button" data-mode="two" aria-pressed="true">Two lines</button>
        </div>
        <div class="dlfig-dials">
          <div class="tpfig-dial">
            <span class="tpfig-legend">Left</span>
            <div class="figdial" role="group" aria-label="Left division">${delayDial('left', '1/4')}</div>
          </div>
          <div class="tpfig-dial">
            <span class="tpfig-legend">Right</span>
            <div class="figdial" role="group" aria-label="Right division">${delayDial('right', '1/8.')}</div>
          </div>
        </div>
        <div class="dlfig-plot" aria-hidden="true">
          <span class="dlfig-lane dlfig-lane--left"></span>
          <span class="dlfig-lane dlfig-lane--right"></span>
        </div>
        <p class="dlfig-readout">Left 1/4, right 1/8. &mdash; three taps against four.</p>
        <p class="osfig-summary" role="status">The two lines meet again every 3 beats.</p>
      </figure>`;
}

/* ---------- what is inside the binary ----------------------------------
   The note answers one question a visitor actually has: will this run on my
   Mac. So the figure asks them which Mac, and answers it from the slices each
   product ships -- Mastering Suite Universal, Tempo Delay arm64 only, which
   is the note's subject and the catalogue's own metadata. */

function architectureFigure() {
  const machines = [
    ['apple', 'Apple Silicon Mac'],
    ['intel', 'Intel Mac']
  ]
    .map(
      ([key, label]) => `<button class="figdial-pick" type="button" data-machine="${key}" aria-pressed="${
        key === 'apple' ? 'true' : 'false'
      }">${escapeHtml(label)}</button>`
    )
    .join('');

  return `<figure class="archfig" aria-labelledby="archfig-title" data-machine="apple">
        <figcaption id="archfig-title" class="osfig-head">
          The architecture is in the binary, not in the installer's name. Choose the Mac you are on.
        </figcaption>
        <div class="figdial" role="group" aria-label="Your Mac">${machines}</div>
        <ul class="archfig-products">
          <li class="archfig-product" data-slices="arm64 x86_64" data-verdict="runs">
            <span class="archfig-name">Mastering Suite 2.1.1</span>
            <span class="archfig-slices"><span class="archfig-slice">arm64</span><span class="archfig-slice">x86_64</span></span>
            <span class="archfig-kind">Universal &middot; macOS 11+</span>
            <span class="archfig-verdict">runs natively</span>
          </li>
          <li class="archfig-product" data-slices="arm64" data-verdict="runs">
            <span class="archfig-name">Tempo Delay 4.0.3</span>
            <span class="archfig-slices"><span class="archfig-slice">arm64</span></span>
            <span class="archfig-kind">Apple Silicon only &middot; macOS 12+</span>
            <span class="archfig-verdict">runs natively</span>
          </li>
        </ul>
        <p class="osfig-summary" role="status">Both run natively on Apple Silicon.</p>
      </figure>`;
}

/* ---------- what lives inside the feedback loop -------------------------
   The note's claim is about repetition, not about a curve: a filter after the
   delay touches every repeat once, a filter inside the loop touches repeat n
   n times. So the figure counts, and counts only. There is no dB figure here
   and there could not honestly be one -- how dark the eighth repeat gets
   depends on the setting, and the point is the compounding, not a number. */

const LOOP_REPEATS = Object.freeze([4, 6, 8]);

function feedbackLoopFigure() {
  const places = [
    ['after', 'After the delay'],
    ['inside', 'Inside the loop']
  ]
    .map(
      ([key, label]) => `<button class="figdial-pick" type="button" data-place="${key}" aria-pressed="${
        key === 'inside' ? 'true' : 'false'
      }">${escapeHtml(label)}</button>`
    )
    .join('');

  const counts = LOOP_REPEATS.map(
    (count) => `<button class="figdial-pick" type="button" data-repeats="${count}" aria-pressed="${
      count === 6 ? 'true' : 'false'
    }">${count} repeats</button>`
  ).join('');

  return `<figure class="loopfig" aria-labelledby="loopfig-title" data-place="inside">
        <figcaption id="loopfig-title" class="osfig-head">
          The same filter, in two places. After the delay it touches every repeat once. Inside the loop,
          repeat six has been through it six times.
        </figcaption>
        <div class="loopfig-dials">
          <div class="figdial" role="group" aria-label="Where the filter sits">${places}</div>
          <div class="figdial" role="group" aria-label="How many repeats">${counts}</div>
        </div>
        <ol class="loopfig-repeats"></ol>
        <p class="dlfig-readout">Inside the loop &mdash; every pass goes through the filter again.</p>
        <p class="osfig-summary" role="status">By the sixth repeat the filter has been applied six times.</p>
      </figure>`;
}

/* Each figure names the one script that moves it, so a note ships the moving
   part it needs and nothing else. */
const NOTE_FIGURES = Object.freeze({
  'per-stage-oversampling': { render: oversamplingFigure, script: 'os-figure.js' },
  'expected-tp-derivation': { render: expectedTpFigure, script: 'tp-figure.js' },
  'reported-latency': { render: latencyFigure, script: 'latency-figure.js' },
  'two-delay-lines': { render: delayLinesFigure, script: 'delay-lines-figure.js' },
  'binary-architecture': { render: architectureFigure, script: 'architecture-figure.js' },
  'feedback-loop': { render: feedbackLoopFigure, script: 'loop-figure.js' }
});

function noteFigure(name) {
  if (!name) return '';
  const figure = NOTE_FIGURES[name];
  if (!figure) throw new Error(`Note figure "${name}" has no renderer`);
  return figure.render();
}

function noteFigureScripts(note) {
  const wanted = new Set(
    note.body
      .map((part) => part.figure)
      .filter(Boolean)
      .map((name) => {
        const figure = NOTE_FIGURES[name];
        if (!figure) throw new Error(`Note figure "${name}" has no renderer`);
        return figure.script;
      })
  );
  return [...wanted].map((file) => scriptTag(file)).join('');
}

/* A note is an article, and until now it did not say so: the catalogue and the
   press page carried structured data and the library carried none, so a search
   engine saw twelve pages with no author, no date and no relation to the site
   that published them.

   TechArticle rather than Article, because that is what they are, and every
   field here is already on the page: the heading, the standfirst, the day it
   went up, the card it shares with. Nothing is asserted that a reader cannot
   also see. */
function noteJsonLd(note) {
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'TechArticle',
      '@id': `${HUB_ORIGIN}/notes/${note.slug}/#article`,
      headline: note.heading,
      name: note.title,
      description: note.description,
      abstract: note.standfirst,
      datePublished: note.published,
      dateModified: note.updated || note.published,
      inLanguage: 'en',
      image: `${HUB_ORIGIN}/assets/og/og-note-${note.slug}.png`,
      /* A signed note names its author as the page does; the library's
         unsigned notes stay attributed to StudioZIO, as before. */
      author: note.author
        ? { '@type': 'Person', name: note.author.name, ...(note.author.url ? { url: note.author.url } : {}) }
        : { '@id': ORGANIZATION_ID },
      ...(note.evidence ? { isBasedOn: note.evidence.href } : {}),
      publisher: { '@id': ORGANIZATION_ID },
      isPartOf: { '@id': `${HUB_ORIGIN}/notes/#library` },
      mainEntityOfPage: `${HUB_ORIGIN}/notes/${note.slug}/`
    }
  ]);
}

/* The library itself, so the twelve articles are a collection rather than
   twelve unrelated pages. */
function notesJsonLd() {
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'CollectionPage',
      '@id': `${HUB_ORIGIN}/notes/#library`,
      name: 'StudioZIO technical notes',
      url: `${HUB_ORIGIN}/notes/`,
      publisher: { '@id': ORGANIZATION_ID },
      hasPart: notesNewestFirst().map((note) => ({
        '@type': 'TechArticle',
        '@id': `${HUB_ORIGIN}/notes/${note.slug}/#article`,
        headline: note.heading,
        datePublished: note.published,
        url: `${HUB_ORIGIN}/notes/${note.slug}/`
      }))
    }
  ]);
}

export function renderNote(slug) {
  const note = getNote(slug);
  const sections = note.body
    .map(
      (part, index) => `<section class="section" aria-labelledby="note-h-${index}">
      <div class="shell">
        <div class="section-head">
          <h2 id="note-h-${index}">${escapeHtml(part.h)}</h2>
        </div>
        ${noteSectionBody(part, note)}
        ${noteFigure(part.figure)}
      </div>
    </section>`
    )
    .join('');

  return shell({
    title: `${note.title} — StudioZIO`,
    description: note.description,
    canonical: `${HUB_ORIGIN}/notes/${note.slug}/`,
    current: '',
    /* Each note carries its own share card rather than the site's. Twelve
       notes sharing one image meant a link to the true-peak note and a link
       to the AAX note arrived looking like the same thing; the card now says
       which note it is before anyone clicks. Generated from the heading, so
       there is no second copy of the title to keep in step -- see
       src/og/README.md. */
    /* Only the notes that carry a figure load its script, and only the one
       they carry: a note with no figure ships no extra byte. */
    scripts: noteFigureScripts(note),
    jsonLd: noteJsonLd(note),
    socialImage: `/assets/og/og-note-${note.slug}.png`,
    socialImageAlt: `${note.heading} — a StudioZIO technical note`,
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Technical note</p>
          <h1>${escapeHtml(note.heading)}</h1>${noteMeta(note)}
          <p><a href="/notes/">All technical notes</a></p>
          <p class="lede">${escapeHtml(note.standfirst)}</p>
        </div>
      </div>
    </section>
    ${sections}`
  });
}

/* ---------- press kit ---------------------------------------------------
   Writers who decide to cover a free plug-in need four things in one place:
   a description they can quote without rewriting, the facts that are easy to
   get wrong, images they are allowed to use, and a name to contact. Sending
   them to a product page instead means the piece gets written from whatever
   the product page happens to say, including the parts that are marketing.
   Every figure here is read from the catalogue, so a version bump cannot
   leave a stale number on the one page the press reads. */

const pressJsonLd = () =>
  jsonLdBlock([
    organizationNode,
    {
      '@type': 'AboutPage',
      '@id': `${HUB_ORIGIN}/press/#page`,
      url: `${HUB_ORIGIN}/press/`,
      name: 'StudioZIO press kit',
      inLanguage: 'en',
      publisher: { '@id': ORGANIZATION_ID },
      about: { '@id': ORGANIZATION_ID }
    }
  ]);

/* The press kit is a file the build copies, not a page it renders, so its name
   lives here and the page, the build and the check all read it from one place.
   A rename cannot leave the download button pointing at nothing. */
export const PRESS_KIT_FILE = 'StudioZIO-MixRack-1.0.0-Press-Kit.zip';
export const PRESS_KIT_HREF = `/assets/press/${PRESS_KIT_FILE}`;
export const SONAVYR_GUIDE_FILE = 'Sonavyr-Guide-from-Zero.pdf';
export const SONAVYR_GUIDE_HREF = `/assets/press/${SONAVYR_GUIDE_FILE}`;

const PRESS_ASSETS = Object.freeze([
  Object.freeze({
    href: '/assets/favicon.svg',
    label: 'StudioZIO mark',
    detail: 'SVG, scalable, cyan on near-black'
  }),
  Object.freeze({
    href: '/assets/og/og-studiozio.png',
    label: 'StudioZIO share card',
    detail: 'PNG, 1200 x 630'
  }),
  Object.freeze({
    href: '/assets/og/og-sonavyr.png',
    label: 'Sonavyr Coming Soon share card',
    detail: 'PNG, 1200 x 630'
  })
]);

function pressAsset({ href, label, detail }) {
  return `<div><dt>${escapeHtml(label)}</dt><dd><a href="${escapeHtml(href)}">${escapeHtml(
    detail
  )}</a></dd></div>`;
}

export function renderPress() {
  const mixRack = getProduct('mixrack');

  return shell({
    title: 'Press kit and brand assets — StudioZIO',
    description:
      'Quotable descriptions, product facts, logo and share cards for the StudioZIO plug-ins. Free to use in reviews, roundups and articles.',
    canonical: `${HUB_ORIGIN}/press/`,
    current: 'press',
    jsonLd: pressJsonLd(),
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Press</p>
          <h1>Press kit</h1>
          <p class="lede">Everything needed to write about, review or feature StudioZIO plug-ins. The assets on this page may be used in reviews, roundups, videos and articles without asking first.</p>
          <p>Press enquiries: <a href="mailto:studiozioplugins@gmail.com">studiozioplugins@gmail.com</a>. For a bug or a support question, use the <a href="/contact/">contact form</a> instead.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="press-copy">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Descriptions</p>
          <h2 id="press-copy">Written to be quoted directly</h2>
        </div>
        <div class="panel module-card">
          <p class="eyebrow eyebrow--muted">One line</p>
          <p class="lede">StudioZIO makes audio tools for macOS, with clear controls and practical workflows for recording, mixing and mastering.</p>
        </div>
        <div class="panel module-card mt-md">
          <p class="eyebrow eyebrow--muted">Short description</p>
          <p class="lede">StudioZIO is an independent audio software project by Mert Erkan. Its macOS tools cover mixing, mastering and vocal processing, with an emphasis on readable interfaces, direct controls and useful metering. The released plug-ins are free, with no account or registration required.</p>
        </div>
        <div class="panel module-card mt-md">
          <p class="eyebrow eyebrow--muted">Full description</p>
          <p class="lede">StudioZIO develops audio software for musicians, producers and engineers working on macOS. The catalogue spans dynamics, tone shaping, time-based effects, vocal processing and complete mixing and mastering workflows. Across these tools, the design puts controls and feedback close together so users can understand what they are changing while listening. The released plug-ins are free and require no account or registration. Compatibility and format support are documented on each product page, alongside installation details and release information. StudioZIO is an independent project created by Mert Erkan.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="press-products">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Products</p>
          <h2 id="press-products">Tools for the whole session</h2>
        </div>
        <p class="lede">From individual processors to integrated workflows, StudioZIO tools support recording, mixing and mastering. Explore the <a href="/products/">product catalogue</a> for current versions, availability, compatibility and downloads.</p>
        <p>For technical context and design decisions, visit the <a href="/notes/">technical notes</a>.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="press-facts">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Accuracy</p>
          <h2 id="press-facts">Facts worth getting right</h2>
        </div>
        <dl class="spec-grid">
          <div><dt>Developer</dt><dd>One person, not a company. Credit: Mert Erkan.</dd></div>
          <div><dt>Price</dt><dd>The released plug-ins are free permanently. Not a trial, not time-limited, not feature-locked, not a reduced version of a paid tier.</dd></div>
          <div><dt>Signing</dt><dd>macOS installers are Developer ID signed and Apple notarised, so there is no Gatekeeper warning. Windows installers are Authenticode signed.</dd></div>
          <div><dt>Registration</dt><dd>The free plug-ins need no account, no iLok and no email registration at any point.</dd></div>
          <div><dt>Platform</dt><dd>Every released product runs on macOS. Some products already have a signed Windows installer; Windows versions of the rest are planned for 2027. No Linux build is planned.</dd></div>
          <div><dt>Compatibility</dt><dd>Mac architecture and minimum macOS requirements vary by product. Check the <a href="/products/">product catalogue</a> before downloading.</dd></div>
          <div><dt>Pro Tools</dt><dd>Every released product ships an AAX build, validated in Pro Tools. The history of this development path is available in <a href="/notes/where-aax-support-stands/">a technical note</a>.</dd></div>
        </dl>
      </div>
    </section>

    <section class="section" aria-labelledby="press-assets">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Assets</p>
          <h2 id="press-assets">Images</h2>
        </div>
        <p class="lede">StudioZIO brand assets and share cards for reviews, roundups and articles.</p>
        <dl class="spec-grid mt-sm">${PRESS_ASSETS.map(pressAsset).join('')}</dl>
        <p class="mt-md">Videos and product walkthroughs are available on the <a href="https://www.youtube.com/@StudioZIO-plugins">StudioZIO channel</a>.</p>
        <p>Elsewhere: the <a href="https://www.kvraudio.com/developer/studiozio">KVR developer page</a> carries release notes and development posts, and <a href="${escapeHtml(
          INSTAGRAM_URL
        )}">Instagram</a> carries the shorter material.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="press-sonavyr-guide">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Product guide</p>
          <h2 id="press-sonavyr-guide">Sonavyr Guide from Zero</h2>
        </div>
        <p class="lede">Explore Sonavyr’s Natural and Synthetic engines, controls, workflow and technical specifications in the illustrated English guide.</p>
        <dl class="spec-grid mt-sm">
          <div><dt>Version</dt><dd>Sonavyr 1.0.0</dd></div>
          <div><dt>Status</dt><dd>Coming soon</dd></div>
          <div><dt>Language</dt><dd>English</dd></div>
          <div><dt>Format</dt><dd>PDF, 9 pages</dd></div>
        </dl>
        <p class="mt-md"><a class="btn btn-primary" href="${SONAVYR_GUIDE_HREF}" download>Download Sonavyr Guide from Zero (.pdf)</a></p>
      </div>
    </section>

    <section class="section" aria-labelledby="press-mixrack-kit">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Press kit</p>
          <h2 id="press-mixrack-kit">All You Need to Know About ${escapeHtml(mixRack.name)}</h2>
        </div>
        <p class="lede">Download the ${escapeHtml(
          mixRack.name
        )} 1.0.0 press kit: verified technical specifications, approved product screenshots, cleared brand assets, and ready-to-use 50, 100 and 150-word descriptions.</p>
        <dl class="spec-grid mt-sm">
          <div><dt>Version</dt><dd>MixRack 1.0.0</dd></div>
          <div><dt>Release date</dt><dd>29 September 2026</dd></div>
          <div><dt>Platform</dt><dd>macOS 11+</dd></div>
          <div class="spec-span"><dt>Formats</dt><dd>AU &middot; VST3 &middot; AAX &middot; Standalone &mdash; Universal, arm64 + x86_64</dd></div>
        </dl>
        <p class="mt-md"><a class="btn btn-primary" href="${PRESS_KIT_HREF}" download>Download MixRack Press Kit (.zip)</a></p>
      </div>
    </section>`
  });
}

const COMMUNITY_NAVIGATION = [
  ['Community', '/community/', 'community'],
  ['Questions', '/community/questions/', 'questions'],
  ['Ideas', '/community/ideas/', 'ideas'],
  ['Compatibility Lab', '/community/compatibility/', 'compatibility'],
  ['Known Issues', '/community/known-issues/', 'known-issues'],
  ['Roadmap', '/community/roadmap/', 'roadmap']
];

function communityNav(currentSubpage) {
  return `<nav class="community-nav" aria-label="Community navigation">
    ${COMMUNITY_NAVIGATION.map(
      ([label, href, id]) =>
        `<a href="${href}"${id === currentSubpage ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`
    ).join('')}
  </nav>`;
}

export function renderCommunity() {
  return shell({
    title: 'StudioZIO Community — Questions, Ideas & Status',
    description:
      'Questions, ideas, compatibility reports and public product status — connected to the StudioZIO development process.',
    canonical: `${HUB_ORIGIN}/community/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community</p>
          <h1>StudioZIO Community</h1>
          <p class="lede">Questions, ideas, compatibility reports and public product status &mdash; connected to the StudioZIO development process.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="community-topics-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">Community</p>
          <h2 id="community-topics-title">Questions, ideas and product status</h2>
        </div>
        <div class="card-grid card-grid--2">
          <a class="panel module-card" href="/community/questions/">
            <h3>Questions</h3>
            <p>Public questions and answers about using StudioZIO products.</p>
          </a>
          <a class="panel module-card" href="/community/ideas/">
            <h3>Ideas</h3>
            <p>A public place to share and discuss product ideas.</p>
          </a>
          <a class="panel module-card" href="/community/compatibility/">
            <h3>Compatibility Lab</h3>
            <p>Public compatibility information for hosts, macOS versions, formats and hardware.</p>
          </a>
          <a class="panel module-card" href="/community/known-issues/">
            <h3>Known Issues</h3>
            <p>Current public product-status information and documented limitations.</p>
          </a>
          <a class="panel module-card" href="/community/roadmap/">
            <h3>Roadmap</h3>
            <p>Public direction and status for StudioZIO products.</p>
          </a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="community-resources-title">
      <div class="shell">
        <div class="section-head">
          <p class="eyebrow">StudioZIO</p>
          <h2 id="community-resources-title">Existing resources</h2>
        </div>
        <dl class="spec-grid">
          <div>
            <dt><a href="/notes/">Technical Notes</a></dt>
            <dd>Existing explanations of StudioZIO measurement, design and platform behavior.</dd>
          </div>
          <div>
            <dt><a href="/contact/">Contact / Support</a></dt>
            <dd>Private support, bug reports, licensing/download matters and direct feature inquiries.</dd>
          </div>
          <div>
            <dt><a href="/products/">Products</a></dt>
            <dd>Current StudioZIO product catalog and authoritative product destinations.</dd>
          </div>
          <div>
            <dt><a href="${PATREON_URL}">Support on Patreon</a></dt>
            <dd>Support the development of free macOS audio plug-ins.</dd>
          </div>
        </dl>
      </div>
    </section>`
  });
}

export function renderCommunityQuestions() {
  return shell({
    title: 'Where and how to ask — StudioZIO Community',
    description:
      'Bug reports and technical questions reach the person who writes the code. Asking about the free plug-ins needs no ticket system and no account.',
    canonical: `${HUB_ORIGIN}/community/questions/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community &middot; Support</p>
          <h1>Where and how to ask</h1>
          <p class="lede">Bug reports and technical questions reach the person who writes the code. Asking about the free plug-ins needs no ticket system and no account.</p>
          ${communityNav('questions')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="channels-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="channels-title">Choosing the right channel</h2>
        </div>
        <p>Public technical questions and bug reports belong on the official StudioZIO Support issue tracker on GitHub.</p>
        <p class="mt-sm">If your matter involves private details, sensitive project information or a direct inquiry, use the StudioZIO contact form.</p>
        <div class="hero-actions mt-md">
          <a class="btn btn-primary" href="https://github.com/StudioZIO/Support/issues/new?template=question.md">Open a public issue</a>
          <a class="btn" href="/contact/">Contact privately</a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="actionable-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="actionable-title">What makes a report actionable</h2>
        </div>
        <ul class="actionable-list">
          <li>Plug-in and version</li>
          <li>Host DAW and exact version</li>
          <li>macOS version and Mac model</li>
          <li>Apple Silicon or Intel where relevant</li>
          <li>Plug-in format: AU, VST3, AAX or Standalone</li>
          <li>Shortest sequence that reproduces the issue</li>
          <li>Crash report from Console.app if a crash occurred</li>
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="discovery-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="discovery-title">Before reporting that a plug-in does not appear</h2>
        </div>
        <pre class="code-block"><code>auval -a | grep -i studiozio</code></pre>
        <pre class="code-block"><code>killall -9 AudioComponentRegistrar</code></pre>
        <p class="mono-note mt-md">Tempo Delay is Apple Silicon only and will not appear on an Intel Mac.</p>
      </div>
    </section>`
  });
}

export function renderCommunityIdeas() {
  return shell({
    title: 'Share an idea — StudioZIO Community',
    description:
      'StudioZIO accepts feature requests and workflow observations through the public Support tracker on GitHub.',
    canonical: `${HUB_ORIGIN}/community/ideas/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community &middot; Product Feedback</p>
          <h1>Share an idea</h1>
          <p class="lede">StudioZIO accepts feature requests and workflow observations through the public Support tracker.</p>
          ${communityNav('ideas')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="useful-request-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="useful-request-title">What makes a useful request</h2>
        </div>
        <p>Describe the musical or technical problem you are trying to solve rather than prescribing a particular control.</p>
        <p class="mt-sm">The underlying problem may have a signal-flow or architectural solution that the proposed control does not anticipate.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="what-next-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="what-next-title">What happens next</h2>
        </div>
        <p>Feature requests are reviewed through the public Support tracker.</p>
        <p class="mt-sm">Submission does not guarantee implementation or a delivery date.</p>
        <p class="mt-sm">StudioZIO does not operate a public voting queue.</p>
        <p class="mt-sm">Crashes and incorrect audio-processing behavior take priority over workflow enhancements.</p>
        <div class="hero-actions mt-md">
          <a class="btn btn-primary" href="https://github.com/StudioZIO/Support/issues/new?template=feature_request.md">Share an idea on GitHub</a>
          <a class="btn" href="/contact/">Submit private feedback</a>
        </div>
      </div>
    </section>`
  });
}

export function renderCommunityCompatibility() {
  const mastering = getProduct('mastering-suite');
  const tempo = getProduct('tempo-delay');

  return shell({
    title: 'Compatibility Lab — StudioZIO Community',
    description:
      'Verified platform, format and host information for current StudioZIO products on macOS.',
    canonical: `${HUB_ORIGIN}/community/compatibility/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community &middot; System Verification</p>
          <h1>Compatibility Lab</h1>
          <p class="lede">Verified platform, format and host information for current StudioZIO products.</p>
          ${communityNav('compatibility')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="specs-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="specs-title">Current product specifications</h2>
        </div>
        <div class="card-grid card-grid--2">
          <article class="panel product-spec-card">
            <div class="product-spec-head">
              <h3>Mastering Suite</h3>
              <span class="chip">v${mastering.version}</span>
            </div>
            <dl class="spec-grid">
              <div>
                <dt>Minimum OS</dt>
                <dd>macOS 11+</dd>
              </div>
              <div>
                <dt>Architecture</dt>
                <dd>Universal — Apple Silicon and Intel</dd>
              </div>
              <div>
                <dt>Formats</dt>
                <dd>AUv2 &middot; VST3 &middot; AAX &middot; Standalone</dd>
              </div>
              <div class="spec-span">
                <dt>AAX / Pro Tools</dt>
                <dd>AAX validated in Pro Tools</dd>
              </div>
            </dl>
          </article>
          <article class="panel product-spec-card">
            <div class="product-spec-head">
              <h3>Tempo Delay</h3>
              <span class="chip">v${tempo.version}</span>
            </div>
            <dl class="spec-grid">
              <div>
                <dt>Minimum OS</dt>
                <dd>macOS 12+</dd>
              </div>
              <div>
                <dt>Architecture</dt>
                <dd>Apple Silicon (arm64) only</dd>
              </div>
              <div>
                <dt>Formats</dt>
                <dd>AUv2 &middot; VST3 &middot; AAX &middot; Standalone</dd>
              </div>
              <div class="spec-span">
                <dt>AAX / Pro Tools</dt>
                <dd>AAX validated in Pro Tools</dd>
              </div>
            </dl>
          </article>
          <article class="panel product-spec-card">
            <div class="product-spec-head">
              <h3>MixRack</h3>
              <span class="chip">v1.0.0</span>
            </div>
            <dl class="spec-grid">
              <div>
                <dt>Status</dt>
                <dd>Available now</dd>
              </div>
              <div>
                <dt>Platform</dt>
                <dd>macOS (Universal)</dd>
              </div>
              <div>
                <dt>Formats</dt>
                <dd>AU &middot; VST3 &middot; AAX &middot; Standalone</dd>
              </div>
              <div class="spec-span">
                <dt>Compatibility matrix</dt>
                <dd>Not yet published</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="hosts-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="hosts-title">Host verification</h2>
        </div>
        <p>StudioZIO distinguishes between configurations with direct test evidence and hosts that have not yet received formal verification.</p>
        <div class="card-grid card-grid--2 mt-md">
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>REAPER</h3>
              ${chip('StudioZIO Verified', 'flag')}
            </div>
            <p>AU and VST3 host testing exists for current StudioZIO products.</p>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Logic Pro</h3>
              ${chip('StudioZIO Verified', 'flag')}
            </div>
            <p>AU validation and host smoke testing exist.</p>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Pro Tools</h3>
              ${chip('StudioZIO Verified', 'flag')}
            </div>
            <p>AAX formats are validated in Pro Tools.</p>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Ableton Live</h3>
              ${chip('Not yet StudioZIO verified')}
            </div>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Cubase</h3>
              ${chip('Not yet StudioZIO verified')}
            </div>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Studio One</h3>
              ${chip('Not yet StudioZIO verified')}
            </div>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>FL Studio</h3>
              ${chip('Not yet StudioZIO verified')}
            </div>
          </article>
          <article class="panel host-card">
            <div class="host-card-head">
              <h3>Bitwig</h3>
              ${chip('Not yet StudioZIO verified')}
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="community-verification-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="community-verification-title">Community verification</h2>
        </div>
        <p>Independent host reports can help expand the compatibility record without being presented as StudioZIO laboratory verification.</p>
        <div class="hero-actions mt-md">
          <a class="btn btn-primary" href="https://github.com/StudioZIO/Support/issues/new?template=independent-use-feedback.md">Submit host feedback</a>
        </div>
      </div>
    </section>`
  });
}

export function renderCommunityKnownIssues() {
  return shell({
    title: 'Known issues and platform limits — StudioZIO Community',
    description:
      'Documented platform boundaries and host-specific behavior for current StudioZIO releases.',
    canonical: `${HUB_ORIGIN}/community/known-issues/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community &middot; Transparency</p>
          <h1>Known issues and platform limits</h1>
          <p class="lede">Documented platform boundaries and host-specific behavior for current StudioZIO releases.</p>
          ${communityNav('known-issues')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="defect-status-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="defect-status-title">Published defect status</h2>
        </div>
        <p>One active host-specific UI defect is currently known in Logic Pro: vertical plug-in resizing can oscillate up and down instead of settling cleanly.</p>
        <p class="mt-sm">One defect is closed: the Mastering Suite installer published on 10 September 2026 installed nothing, and was replaced on 11 September 2026.</p>
        <p class="mt-sm">Other current entries on this page are platform limits or host-specific behaviors rather than open defects.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="known-limits-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="known-limits-title">Known limits and active defects</h2>
        </div>
        <div class="card-grid">
          <article class="panel issue-card">
            <div class="issue-card-head">
              <h3>Logic Pro vertical resize oscillation</h3>
              <div class="chip-row">
                ${chip('Active Defect', 'destructive')}
                <span class="chip chip--destructive">Open</span>
              </div>
            </div>
            <p>In Logic Pro, vertical plug-in resizing can sometimes oscillate up and down rather than settling cleanly at the requested height.</p>
            <div class="issue-workaround">
              <span class="issue-label">Workaround</span>
              <p>Not yet publicly established.</p>
            </div>
          </article>

          <article class="panel issue-card">
            <div class="issue-card-head">
              <h3>Mastering Suite installer published 10 September 2026 installed nothing</h3>
              <div class="chip-row">
                ${chip('Defect — Closed', 'closed')}
                <span class="chip chip--bare">Reported 10 September 2026</span>
                <span class="chip chip--bare">Fixed 11 September 2026</span>
              </div>
            </div>
            <p>The Mastering Suite 2.1.1 installer published on 10 September 2026 &mdash; the release that added the AAX format &mdash; installed only its AAX component. Inside that package the Audio Unit, VST3 and Standalone payloads were stored as folders rather than archives, so the macOS Installer had nothing to unpack and skipped all three while still showing its success screen. Running it repeatedly changed nothing, and it wrote nothing to the system that needed cleaning up afterwards.</p>
            <p class="mt-sm">The plug-in code was never affected. The packaging was corrected and republished the next day as <a class="accent-text" href="${RELEASE_REPOSITORY_URL}/releases/tag/mastering-suite-v2.1.1-install-fix-2026.09.11">mastering-suite-v2.1.1-install-fix-2026.09.11</a>, same version, signed and notarized, with all four formats installing. The 10 September release remains published as historical evidence and should not be installed.</p>
            <div class="issue-workaround">
              <span class="issue-label">Resolution</span>
              <p>Download the current installer again from the <a class="accent-text" href="${MASTERING_SUITE_WEBSITE}">Mastering Suite site</a>. Nothing needs uninstalling first.</p>
            </div>
          </article>


          <article class="panel issue-card">
            <div class="issue-card-head">
              <h3>Architecture support</h3>
              <div class="chip-row">
                ${chip('Unsupported Configuration')}
              </div>
            </div>
            <p>Mastering Suite is Universal for Apple Silicon and Intel. Tempo Delay is built for arm64 Apple Silicon Macs only.</p>
            <div class="issue-workaround">
              <span class="issue-label">Workaround</span>
              <p>Mastering Suite runs on Intel Macs; its build is Universal. Tempo Delay does not, and there is no Intel build of it.</p>
            </div>
          </article>

          <article class="panel issue-card">
            <div class="issue-card-head">
              <h3>Platform support</h3>
              <div class="chip-row">
                ${chip('Unsupported Configuration')}
              </div>
            </div>
            <p>Every released StudioZIO product runs on macOS. Some products already have a signed Windows installer; Windows versions of the rest are planned for 2027. Each product page shows what is available. Linux builds are not currently planned.</p>
          </article>

          <article class="panel issue-card">
            <div class="issue-card-head">
              <h3>Logic Pro transport-stop delay tails</h3>
              <div class="chip-row">
                ${chip('Host-Specific Behavior')}
              </div>
            </div>
            <p>When playback stops on some direct-track insert scenarios with short source regions, Logic Pro may stop processing the plug-in, interrupting long Tempo Delay tails.</p>
            <div class="issue-workaround">
              <span class="issue-label">Workaround</span>
              <p>Use Tempo Delay on an Aux/Bus return with 100% Wet when uninterrupted post-transport delay tails are required.</p>
            </div>
          </article>
        </div>
        <div class="hero-actions mt-lg">
          <a class="btn btn-primary" href="https://github.com/StudioZIO/Support/issues/new?template=bug_report.md">Report an undocumented issue</a>
        </div>
      </div>
    </section>`
  });
}

export function renderCommunityRoadmap() {
  return shell({
    title: 'Public roadmap — StudioZIO Community',
    description:
      'Public status for released software and work that has already been announced at StudioZIO.',
    canonical: `${HUB_ORIGIN}/community/roadmap/`,
    current: 'community',
    content: `<section class="hero tech-grid">
      <div class="shell">
        <div class="rise">
          <p class="eyebrow">Community &middot; Product Direction</p>
          <h1>Public roadmap</h1>
          <p class="lede">Public status for released software and work that has already been announced.</p>
          ${communityNav('roadmap')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="shipped-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="shipped-title">Shipped</h2>
        </div>
        <div class="card-grid card-grid--2">
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Mastering Suite 2.1.1</h3>
              ${chip('Shipped')}
            </div>
            <p>Current production release. Universal macOS binary (Apple Silicon and Intel). AUv2, VST3, AAX and Standalone.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Tempo Delay 4.0.3</h3>
              ${chip('Shipped')}
            </div>
            <p>Current production release for Apple Silicon Macs running macOS 12+. AUv2, VST3, AAX and Standalone.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>AAX release</h3>
              ${chip('Shipped')}
            </div>
            <p>AAX formats are now publicly available and validated in Pro Tools.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO MixRack 1.0.0</h3>
              ${chip('Shipped')}
            </div>
            <p>Modular mixing environment for macOS (Universal) in AU, VST3, AAX and Standalone formats.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Everything 1.0.3</h3>
              ${chip('Shipped')}
            </div>
            <p>Single installer bundle shipping seven StudioZIO macOS plug-ins together with one checksum.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>Single-module processors</h3>
              ${chip('Shipped')}
            </div>
            <p>Inflator 1.0.0, Maximizer 1.0.3, Compressor 1.0.0 and De-Esser 1.0.0 for macOS (Universal), with signed Windows installers available for Inflator, Compressor and De-Esser.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Novyra 1.0.0</h3>
              ${chip('Shipped')}
            </div>
            <p>Dual-cycle collapse wavetable synthesizer for macOS 11+ (Universal) in AU, VST3, AAX and Standalone.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="development-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="development-title">In development</h2>
        </div>
        <div class="card-grid card-grid--2">
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Sonavyr</h3>
              ${chip('In Development')}
            </div>
            <p>Dual-engine vocal pitch correction (Natural and Synthetic) for macOS in AU, VST3 and AAX.</p>
          </article>
          <article class="panel roadmap-card">
            <div class="roadmap-card-head">
              <h3>StudioZIO Veyra</h3>
              ${chip('In Development')}
            </div>
            <p>Wavetable, granular and sample synthesizer with three main oscillators and a ten-module effects rack for macOS 11+ Universal.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="scope-title">
      <div class="shell">
        <div class="section-head">
          <h2 id="scope-title">Current platform scope</h2>
        </div>
        <p>Every released StudioZIO product runs on macOS.</p>
        <p class="mt-sm">Tempo Delay is Apple Silicon only.</p>
        <p class="mt-sm">Some products already have a signed Windows installer; Windows versions of the rest are planned for 2027.</p>
        <p class="mt-sm">Linux builds are not currently planned.</p>
        <div class="hero-actions mt-md">
          <a class="btn btn-primary" href="https://github.com/StudioZIO/StudioZIO-Releases">Track releases on GitHub</a>
        </div>
      </div>
    </section>`
  });
}

export function renderProductSonavyr() {
  return shell({
    title: 'Sonavyr — Vocal Tuning · Coming Soon | StudioZIO',
    description: 'Two vocal tuning engines: expressive Natural correction and low-latency Synthetic hard tune. Hear the demos. Sonavyr is coming soon for macOS.',
    canonical: `${HUB_ORIGIN}/products/sonavyr/`,
    current: 'products',
    socialImage: '/assets/og/og-sonavyr.png',
    socialImageAlt: 'StudioZIO Sonavyr — vocal pitch correction for macOS, coming soon',
    styles: stylesheetTag('sonavyr'),
    scripts: `${scriptTag('sonavyr-demo.js', 'module')}${scriptTag('sonavyr-video.js')}${EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''}`,
    content: sonavyrContent(earlyAccessSignup('sonavyr', 'Sign up for our newsletter so you don’t miss this release.'))
  });
}

const novyraJsonLd = () => {
  const product = getProduct('novyra');
  return jsonLdBlock([
    organizationNode,
    {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}/products/novyra/#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      softwareVersion: product.version,
      publisher: { '@id': ORGANIZATION_ID }
    }
  ]);
};

export function renderProductNovyra() {
  return shell({
    title: 'Novyra 1.0.0 — Dual-Cycle Collapse Synth | StudioZIO',
    description:
      'Dual-cycle collapse wavetable synthesizer for macOS 11+ Universal in AU, VST3, AAX and Standalone. Version 1.0.0 with spectral collapse and studio FX.',
    canonical: `${HUB_ORIGIN}/products/novyra/`,
    current: 'products',
    socialImage: '/assets/og/og-novyra.png',
    socialImageAlt: 'StudioZIO Novyra — dual-cycle collapse wavetable synthesizer for macOS',
    jsonLd: novyraJsonLd(),
    preloads: '<link rel="preload" as="image" imagesrcset="/assets/media/novyra-ui-640.webp 640w, /assets/media/novyra-ui-1024.webp 1024w, /assets/media/novyra-ui.webp 1440w" imagesizes="(min-width: 900px) 680px, calc(100vw - 3rem)" fetchpriority="high">',
    styles: stylesheetTag('novyra'),
    scripts: `${scriptTag('novyra-icon.js', 'module')}${EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''}`,
    content: novyraContent(
      earlyAccessSignup(
        'novyra',
        'Join StudioZIO Early Access for Novyra updates, new builds and release announcements.'
      )
    )
  });
}

export function renderProductVeyra() {
  const product = getProduct('veyra');
  return shell({
    title: 'Veyra — Hybrid Synth · Coming Soon | StudioZIO',
    description: 'StudioZIO Veyra is coming soon for macOS: wavetable, granular and sample synthesis in AU, VST3, AAX and Standalone. Planned price $99.',
    canonical: `${HUB_ORIGIN}${product.detailsUrl}`,
    current: 'products',
    socialImage: '/assets/og/og-veyra.png',
    socialImageAlt: 'StudioZIO Veyra — hybrid synthesizer for macOS, coming soon',
    jsonLd: jsonLdBlock([organizationNode, {
      '@type': 'SoftwareApplication',
      '@id': `${HUB_ORIGIN}${product.detailsUrl}#software`,
      name: product.name,
      url: `${HUB_ORIGIN}${product.detailsUrl}`,
      description: product.description,
      operatingSystem: product.platform,
      applicationCategory: 'MultimediaApplication',
      publisher: { '@id': ORGANIZATION_ID }
    }]),
    preloads: `<link rel="preload" as="image" imagesrcset="/assets/media/veyra-ui-graphite-640.webp 640w, /assets/media/veyra-ui-graphite-1024.webp 1024w, /assets/media/veyra-ui-graphite.webp 1600w" imagesizes="${VEYRA_HERO_SIZES}" fetchpriority="high">`,
    styles: stylesheetTag('veyra'),
    scripts: `${scriptTag('veyra-skins.js', 'module')}${EARLY_ACCESS_ENABLED ? EARLY_ACCESS_SCRIPT : ''}`,
    content: veyraContent(earlyAccessSignup('veyra', 'Join StudioZIO Early Access for Veyra release announcements.'))
  });
}
