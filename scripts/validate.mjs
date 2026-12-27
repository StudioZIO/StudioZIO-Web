import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mediaSeconds } from '../src/media.mjs';
import { jsAsset } from '../src/assets.mjs';
import {
  getProduct,
  products,
  catalogProducts,
  MASTERING_SUITE_WEBSITE,
  MIXRACK_WEBSITE,
  RELEASE_REPOSITORY_URL,
  TEMPO_DELAY_WEBSITE
} from '../src/catalog.mjs';
import { notes } from '../src/notes.mjs';
import {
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
  EARLY_ACCESS_ENDPOINT,
  HUB_ORIGIN,
} from '../src/site.mjs';

const INSTAGRAM_URL = 'https://www.instagram.com/studio_zio_plugin/';
const KVR_URLS = [
  'https://www.kvraudio.com/product/studiozio-tempo-delay-by-studiozio',
  'https://www.kvraudio.com/product/studiozio-mastering-suite-by-studiozio'
];
/* Only named public repositories may be linked; anything else under the
   organization is treated as a leak. stream-metadata-vs-content is the public
   evidence repository for the stream-start-time note, matched exactly (no
   suffix can ride on it) so the guard still catches every other repository. */
const forbidden = [
  /github\.com\/StudioZIO\/(?!(StudioZIO-Releases|Support|stream-metadata-vs-content(?![\w.-])))/i,
  /\/Users\/mert\//i,
  /StudioZIO-Master-Plugin-Suite/i,
  /\bCodex\b/i,
  /\bLEVEL_4\b/i,
  /\bP[0-3]\b/,
  /localhost/i,
  /tempo-delay\.vercel\.app/i
];

function mainContent(page) {
  return page.split('<main id="main-content">')[1].split('</main>')[0];
}

function isSemanticPatch(version) {
  return /^\d+\.\d+\.\d+$/.test(version);
}

export function validateSource() {
  if (products.length !== 8) throw new Error('Unexpected public product count');
  const expectedOrder = ['everything', 'mastering-suite', 'tempo-delay', 'mixrack', 'inflator', 'maximizer', 'compressor', 'de-esser'];
  if (products.some((product, index) => product.slug !== expectedOrder[index])) {
    throw new Error('Public product order drift');
  }

  const product = getProduct('mastering-suite');
  if (!isSemanticPatch(product.version) || product.platform !== 'macOS') {
    throw new Error('Public release metadata drift');
  }
  // The installer is named by the release pipeline, which emits
  // StudioZIO-Mastering-Suite-<version>.pkg. The earlier
  // -v<version>-macOS-arm64 name came from a hand-run build and was
  // misleading besides: every format in the package is Universal, not arm64.
  if (product.filename !== `StudioZIO-Mastering-Suite-${product.version}.pkg`) {
    throw new Error('Filename drift');
  }
  if (!product.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Download URL repository drift');
  }
  if (!product.downloadUrl.endsWith(`/${product.filename}`)) {
    throw new Error('Download URL filename drift');
  }
  const downloadTag = product.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const releaseTag = product.releaseUrl.split('/releases/tag/')[1];
  if (!downloadTag || downloadTag !== releaseTag) {
    throw new Error('Release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(product.sha256)) {
    throw new Error('Invalid checksum format');
  }
  if (RELEASE_REPOSITORY_URL !== 'https://github.com/StudioZIO/StudioZIO-Releases') {
    throw new Error('Release repository drift');
  }
  if (MASTERING_SUITE_WEBSITE !== 'https://studioziomasteringsuite.vercel.app/') {
    throw new Error('Mastering Suite website drift');
  }

  const tempoDelay = getProduct('tempo-delay');
  if (!/^[a-f0-9]{64}$/i.test(tempoDelay.sha256)) {
    throw new Error('Invalid checksum format for Tempo Delay');
  }
  /* The filename, the download URL and the release URL used to be derived
     here from tempoDelay.version, on the assumption that the version a
     plug-in reports and the number in its release tag are always the same one.
     The clean-packaging release of 2026-09-16 broke that assumption for a
     while (plug-ins at 4.0.1, tag and installer at 4.1.0). From 4.0.3 the
     plug-ins, the tag and the installer carry one number again, but the
     check stays shape-based: a build gate that constructs an answer is worse
     than one that checks the given answer. So Tempo Delay is checked the way
     the hub-native products are: the shape, and whether the catalogue agrees
     with itself. */
  if (
    tempoDelay.name !== 'StudioZIO Tempo Delay' ||
    tempoDelay.price !== 'Free' ||
    tempoDelay.availability !== 'Available now' ||
    !isSemanticPatch(tempoDelay.version) ||
    tempoDelay.platform !== 'macOS' ||
    tempoDelay.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    tempoDelay.detailsUrl !== TEMPO_DELAY_WEBSITE ||
    TEMPO_DELAY_WEBSITE !== 'https://www.tempodelay.tech/'
  ) {
    throw new Error('Tempo Delay public metadata drift');
  }
  if (!tempoDelay.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Tempo Delay download URL repository drift');
  }
  if (!tempoDelay.downloadUrl.endsWith(`/${tempoDelay.filename}`)) {
    throw new Error('Tempo Delay download URL filename drift');
  }
  const tempoDelayDownloadTag = tempoDelay.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const tempoDelayReleaseTag = tempoDelay.releaseUrl.split('/releases/tag/')[1];
  if (!tempoDelayDownloadTag || tempoDelayDownloadTag !== tempoDelayReleaseTag) {
    throw new Error('Tempo Delay release tag mismatch between download and release URLs');
  }
  /* The hub states versions and availability; it does not host downloads. A
     download URL, release URL or release date here would be a second copy of
     something the product site owns, free to drift and with no gate to catch
     it. The version is the one figure both properties must agree on, so it is
     asserted above rather than banned. */
  for (const unsupportedField of ['releaseDate']) {
    if (tempoDelay[unsupportedField] !== undefined) {
      throw new Error(`Unsupported Tempo Delay field: ${unsupportedField}`);
    }
  }

  const mixRack = getProduct('mixrack');
  if (
    mixRack.name !== 'StudioZIO MixRack' ||
    mixRack.manufacturer !== 'StudioZIO' ||
    mixRack.availability !== 'Available now' ||
    mixRack.platform !== 'macOS' ||
    mixRack.compactFormats !== 'AU / VST3 / AAX / Standalone'
  ) {
    throw new Error('MixRack public metadata drift');
  }
  if (!isSemanticPatch(mixRack.version)) {
    throw new Error('MixRack version drift');
  }
  /* The download stays on the MixRack site, which gates it on its own release
     endpoint. A copy of the URL here would be a second source for the same
     artefact, free to drift, with no gate behind it -- so the hub states the
     version and the availability and links out for the file itself. */
  for (const unsupportedField of ['downloadUrl', 'releaseUrl', 'releaseDate']) {
    if (mixRack[unsupportedField] !== undefined) {
      throw new Error(`Unsupported MixRack field: ${unsupportedField}`);
    }
  }

  /* Inflator is the first product whose detailsUrl is a hub route rather than
     another origin. Commercial policy (Free) was an explicit owner decision,
     asserted here the same way Tempo Delay's is, rather than left to default
     to whatever a future edit happens to add. */
  const inflator = getProduct('inflator');
  if (
    inflator.name !== 'StudioZIO Inflator' ||
    inflator.price !== 'Free' ||
    inflator.availability !== 'Available now' ||
    !isSemanticPatch(inflator.version) ||
    inflator.platform !== 'macOS' ||
    inflator.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    inflator.detailsUrl !== '/products/inflator/' ||
    inflator.externalDetails
  ) {
    throw new Error('Inflator public metadata drift');
  }
  if (inflator.filename !== `StudioZIO-Inflator-${inflator.version}.pkg`) {
    throw new Error('Inflator filename drift');
  }
  if (!inflator.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Inflator download URL repository drift');
  }
  if (!inflator.downloadUrl.endsWith(`/${inflator.filename}`)) {
    throw new Error('Inflator download URL filename drift');
  }
  const inflatorDownloadTag = inflator.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const inflatorReleaseTag = inflator.releaseUrl.split('/releases/tag/')[1];
  if (!inflatorDownloadTag || inflatorDownloadTag !== inflatorReleaseTag) {
    throw new Error('Inflator release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(inflator.sha256)) {
    throw new Error('Invalid checksum format for Inflator');
  }

  /* The second hub-native product, asserted separately rather than folded into
     a loop with Inflator. The point of these checks is that each product's
     commercial policy and release artifact were decided for that product, not
     inherited from whichever entry happens to sit above it in the array. */
  const maximizer = getProduct('maximizer');
  if (
    maximizer.name !== 'StudioZIO Maximizer' ||
    maximizer.price !== 'Free' ||
    maximizer.availability !== 'Available now' ||
    !isSemanticPatch(maximizer.version) ||
    maximizer.platform !== 'macOS' ||
    maximizer.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    maximizer.detailsUrl !== '/products/maximizer/' ||
    maximizer.externalDetails
  ) {
    throw new Error('Maximizer public metadata drift');
  }
  if (maximizer.filename !== `StudioZIO-Maximizer-${maximizer.version}.pkg`) {
    throw new Error('Maximizer filename drift');
  }
  if (!maximizer.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Maximizer download URL repository drift');
  }
  if (!maximizer.downloadUrl.endsWith(`/${maximizer.filename}`)) {
    throw new Error('Maximizer download URL filename drift');
  }
  const maximizerDownloadTag = maximizer.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const maximizerReleaseTag = maximizer.releaseUrl.split('/releases/tag/')[1];
  if (!maximizerDownloadTag || maximizerDownloadTag !== maximizerReleaseTag) {
    throw new Error('Maximizer release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(maximizer.sha256)) {
    throw new Error('Invalid checksum format for Maximizer');
  }

  /* Third hub-native product, asserted on its own for the same reason: the
     price, the release tag and the artifact name are decisions about this
     product, and a loop over the array would let a wrong one pass by looking
     like its neighbour. */
  const compressor = getProduct('compressor');
  if (
    compressor.name !== 'StudioZIO Compressor' ||
    compressor.price !== 'Free' ||
    compressor.availability !== 'Available now' ||
    !isSemanticPatch(compressor.version) ||
    compressor.platform !== 'macOS' ||
    compressor.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    compressor.detailsUrl !== '/products/compressor/' ||
    compressor.externalDetails
  ) {
    throw new Error('Compressor public metadata drift');
  }
  if (compressor.filename !== `StudioZIO-Compressor-${compressor.version}.pkg`) {
    throw new Error('Compressor filename drift');
  }
  if (!compressor.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Compressor download URL repository drift');
  }
  if (!compressor.downloadUrl.endsWith(`/${compressor.filename}`)) {
    throw new Error('Compressor download URL filename drift');
  }
  const compressorDownloadTag = compressor.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const compressorReleaseTag = compressor.releaseUrl.split('/releases/tag/')[1];
  if (!compressorDownloadTag || compressorDownloadTag !== compressorReleaseTag) {
    throw new Error('Compressor release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(compressor.sha256)) {
    throw new Error('Invalid checksum format for Compressor');
  }

  /* The fourth hub-native product. Same reasoning as the three above: its
     price, its release tag and its artifact name are decisions about De-Esser,
     not inherited from whichever entry sits next to it. */
  const deEsser = getProduct('de-esser');
  if (
    deEsser.name !== 'StudioZIO De-Esser' ||
    deEsser.price !== 'Free' ||
    deEsser.availability !== 'Available now' ||
    !isSemanticPatch(deEsser.version) ||
    deEsser.platform !== 'macOS' ||
    deEsser.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    deEsser.detailsUrl !== '/products/de-esser/' ||
    deEsser.externalDetails
  ) {
    throw new Error('De-Esser public metadata drift');
  }
  if (!deEsser.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('De-Esser download URL repository drift');
  }
  if (!deEsser.downloadUrl.endsWith(`/${deEsser.filename}`)) {
    throw new Error('De-Esser download URL filename drift');
  }
  const deEsserDownloadTag = deEsser.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const deEsserReleaseTag = deEsser.releaseUrl.split('/releases/tag/')[1];
  if (!deEsserDownloadTag || deEsserDownloadTag !== deEsserReleaseTag) {
    throw new Error('De-Esser release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(deEsser.sha256)) {
    throw new Error('Invalid checksum format for De-Esser');
  }

  /* The bundle, and the one hub-native page whose installer is the whole
     catalogue at once. It is held here to the same download checks the single
     products carry -- filename derived from the version, download URL inside
     the releases repository, download tag equal to the release tag, checksum
     well formed -- so a version bump that forgets one of the four cannot ship
     a page that offers the previous package under the new number. */
  const everything = getProduct('everything');
  if (
    everything.name !== 'StudioZIO Everything' ||
    everything.price !== 'Free' ||
    everything.availability !== 'Available now' ||
    !isSemanticPatch(everything.version) ||
    everything.platform !== 'macOS' ||
    everything.compactFormats !== 'AU / VST3 / AAX / Standalone' ||
    everything.detailsUrl !== '/products/everything/' ||
    everything.externalDetails
  ) {
    throw new Error('Everything public metadata drift');
  }
  if (everything.filename !== `StudioZIO-Everything-${everything.version}.pkg`) {
    throw new Error('Everything filename drift');
  }
  if (!everything.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
    throw new Error('Everything download URL repository drift');
  }
  if (!everything.downloadUrl.endsWith(`/${everything.filename}`)) {
    throw new Error('Everything download URL filename drift');
  }
  const everythingDownloadTag = everything.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
  const everythingReleaseTag = everything.releaseUrl.split('/releases/tag/')[1];
  if (!everythingDownloadTag || everythingDownloadTag !== everythingReleaseTag) {
    throw new Error('Everything release tag mismatch between download and release URLs');
  }
  if (!/^[a-f0-9]{64}$/i.test(everything.sha256)) {
    throw new Error('Invalid checksum format for Everything');
  }
  const home = renderHome();
  const catalog = renderProducts();
  const inflatorPage = renderProductInflator();
  const contact = renderContact();
  const notFound = renderNotFound();
  const notesIndex = renderNotes();
  // Every note in notes.mjs, not a list repeated here: the build derives its
  // routes the same way, so a note can never be published unvalidated.
  const notePages = notes.map((note) => renderNote(note.slug));
  const press = renderPress();
  const community = renderCommunity();
  const communityQuestions = renderCommunityQuestions();
  const communityIdeas = renderCommunityIdeas();
  const communityCompatibility = renderCommunityCompatibility();
  const communityKnownIssues = renderCommunityKnownIssues();
  const communityRoadmap = renderCommunityRoadmap();
  const search = renderSearch();
  const communityPages = [
    communityQuestions,
    communityIdeas,
    communityCompatibility,
    communityKnownIssues,
    communityRoadmap
  ];
  const maximizerPage = renderProductMaximizer();
  const compressorPage = renderProductCompressor();
  const everythingPage = renderProductEverything();
  const deEsserPage = renderProductDeEsser();
  const privacy = renderPrivacy();
  const earlyAccess = EARLY_ACCESS_ENABLED ? renderEarlyAccess() : null;
  const policyPages = [privacy, ...(earlyAccess ? [earlyAccess] : [])];
  const novyraPage = renderProductNovyra();
  const pages = [renderProductSonavyr(), renderProductVeyra(), novyraPage, home, catalog, everythingPage, inflatorPage, maximizerPage, compressorPage, deEsserPage, contact, notesIndex, ...notePages, press, community, ...communityPages, search, ...policyPages, notFound];
  const indexablePages = [renderProductSonavyr(), renderProductVeyra(), novyraPage, home, catalog, everythingPage, inflatorPage, maximizerPage, compressorPage, deEsserPage, contact, notesIndex, ...notePages, press, community, ...communityPages, search, ...policyPages];

  /* Every surface that collects data points at the privacy policy: the
     footer of every page, the contact form, the consent banner and the Early
     Access form. A collection point without the notice is the gap this page
     exists to close, so its absence fails the build. */
  for (const [index, page] of pages.entries()) {
    const footerMarkup = page.split('<footer')[1] ?? '';
    if (!footerMarkup.includes('href="/privacy/"')) throw new Error(`Page ${index} has no Privacy link in its footer`);
  }
  if (!mainContent(contact).includes('href="/privacy/"')) throw new Error('The contact form must link the privacy policy');
  if (!readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/consent.js'), 'utf8').includes("policy.href = '/privacy/'")) {
    throw new Error('The consent banner must link the privacy policy');
  }
  for (const required of ['Formspree', 'Google Analytics', 'Vercel', 'GitHub', 'lang="tr"', 'KVKK Aydınlatma Metni']) {
    if (!privacy.includes(required)) throw new Error(`Privacy policy does not mention ${required}`);
  }
  if (EARLY_ACCESS_ENABLED !== privacy.includes('Buttondown')) {
    throw new Error('The privacy policy must describe Buttondown exactly when Early Access is switched on');
  }
  /* Nothing a sign-up could be read as buying. The list is a list. */
  if (earlyAccess) {
    const main = mainContent(earlyAccess);
    if (!main.includes('href="/privacy/"')) throw new Error('Early Access form must link the privacy policy');
    if (/<input[^>]*type="checkbox"[^>]*\bchecked\b/.test(main)) throw new Error('Early Access consent must not be pre-ticked');
    if (!/<input[^>]*id="ea-consent"[^>]*\brequired\b/.test(main)) throw new Error('Early Access consent must be required');
    if (/sonavyr/i.test(earlyAccess)) throw new Error('Early Access must not name the product before trademark clearance');
    if (/\$\d|€\d|\bpre-?order|\bdeposit\b|\bbuy\b/i.test(main)) throw new Error('Early Access page must not carry a price or a purchase');
  }
  /* The sign-up box under every product download: present exactly once when
     Early Access is on and absent when it is off, after the download button
     rather than in front of it (the download needs no email), tagged with
     the page it came from, never pre-ticked, never naming the unreleased
     product. */
  for (const [slug, page] of [['inflator', inflatorPage], ['maximizer', maximizerPage], ['compressor', compressorPage], ['everything', everythingPage], ['de-esser', deEsserPage]]) {
    const main = mainContent(page);
    const forms = (main.match(/<form class="panel-float early-access-form/g) || []).length;
    if (forms !== (EARLY_ACCESS_ENABLED ? 1 : 0)) throw new Error(`Product page ${slug} has ${forms} Early Access form(s)`);
    if (!EARLY_ACCESS_ENABLED) continue;
    const box = main.slice(main.indexOf('<form class="panel-float early-access-form'));
    if (main.lastIndexOf('data-event="download_click"') > main.indexOf('<form class="panel-float early-access-form')) {
      throw new Error(`Product page ${slug}: the Early Access box must sit under the download button, not above it`);
    }
    if (!box.includes(`name="metadata__source" value="studiozio.tech/products/${slug}"`)) throw new Error(`Product page ${slug}: Early Access box must record its source`);
    if (!box.includes('href="/privacy/"')) throw new Error(`Product page ${slug}: Early Access box must link the privacy policy`);
    if (/<input[^>]*type="checkbox"[^>]*\bchecked\b/.test(box)) throw new Error(`Product page ${slug}: Early Access consent must not be pre-ticked`);
    if (!/<input[^>]*id="ea-consent"[^>]*\brequired\b/.test(box)) throw new Error(`Product page ${slug}: Early Access consent must be required`);
    if (/sonavyr/i.test(page)) throw new Error(`Product page ${slug} must not name the unreleased product`);
    if (!page.includes(`src="${jsAsset('early-access.js').url}"`)) throw new Error(`Product page ${slug} has the Early Access form but not its script`);
  }
  for (const page of pages) {
    if (!page.includes('<meta name="viewport"')) throw new Error('Viewport metadata missing');
    if (!page.includes('Skip to content')) throw new Error('Skip link missing');
    if (!page.includes('<main id="main-content">')) throw new Error('Main landmark missing');
    if (!/\/assets\/styles-[0-9a-f]{10}\.css/.test(page)) {
      throw new Error('Stylesheet missing, or not the fingerprinted name the build writes');
    }
    for (const pattern of forbidden) {
      if (pattern.test(page)) throw new Error(`Forbidden public content: ${pattern}`);
    }
  }

  /* The hub used to render its own mastering-suite page whose canonical
     already pointed at the product site — two addresses for one product, and
     the hub conceding which one was real. MixRack has now moved the same way,
     onto studioziomixrack.vercel.app. The product sites own those pages; what
     has to hold here is that nothing links to either retired path, and that
     the card and the header entry point at the real site instead. */
  for (const [index, page] of pages.entries()) {
    for (const retired of ['/products/mastering-suite', '/products/mixrack']) {
      if (page.includes(retired)) {
        throw new Error(`Page ${index} still links the retired local page ${retired}`);
      }
    }
  }

  /* The product sites are no longer in the header, so they are not on every
     page any more: the catalogue surfaces are where they have to be reachable
     from, and that is what is checked. */
  /* A figure a note declares is a figure the build can draw, and the script
     that moves it ships with exactly the notes that carry one. A figure whose
     renderer went missing would otherwise fail at request time, on a page
     nobody was looking at. */
  /* Every note is an article and says so, with a date that is the note's own.
     Structured data that disagrees with the page is worse than none: it is
     the version a search engine believes. */
  for (const [index, note] of notes.entries()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(note.published || '')) {
      throw new Error(`Note ${note.slug} has no published date`);
    }
    const page = notePages[index];
    const blocks = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (blocks.length !== 1) throw new Error(`Note ${note.slug} carries ${blocks.length} structured-data blocks, wanted 1`);
    const graph = JSON.parse(blocks[0][1])['@graph'];
    const article = graph.find((node) => node['@type'] === 'TechArticle');
    if (!article) throw new Error(`Note ${note.slug} declares no TechArticle`);
    if (article.headline !== note.heading) throw new Error(`Note ${note.slug}: structured headline drift`);
    if (article.datePublished !== note.published) throw new Error(`Note ${note.slug}: structured date drift`);
    if (!article.image.endsWith(`og-note-${note.slug}.png`)) throw new Error(`Note ${note.slug}: structured image drift`);

    /* The opt-in article parts. A signed note shows the same author the
       structured data names, and an unsigned one shows no byline at all; an
       update is never dated before the note; cited evidence is linked on the
       page that cites it; every static figure a note declares is drawn. */
    if (note.updated !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(note.updated)) throw new Error(`Note ${note.slug}: malformed updated date`);
      if (note.updated < note.published) throw new Error(`Note ${note.slug}: updated before published`);
    }
    if (article.dateModified !== (note.updated || note.published)) throw new Error(`Note ${note.slug}: structured modified-date drift`);
    if (note.author) {
      if (!page.includes(`<p class="note-meta">By ${note.author.name} · <time datetime="${note.published}">`)) {
        throw new Error(`Note ${note.slug}: byline or date missing from the page`);
      }
      if (article.author?.['@type'] !== 'Person' || article.author.name !== note.author.name) {
        throw new Error(`Note ${note.slug}: structured author drift`);
      }
    } else if (page.includes('class="note-meta"')) {
      throw new Error(`Note ${note.slug}: unsigned note shows a byline`);
    }
    if (note.evidence) {
      if (!/^https:\/\//.test(note.evidence.href)) throw new Error(`Note ${note.slug}: evidence must be an https link`);
      if (!page.includes(`href="${note.evidence.href}"`)) throw new Error(`Note ${note.slug}: evidence is declared but not linked`);
      if (article.isBasedOn !== note.evidence.href) throw new Error(`Note ${note.slug}: structured evidence drift`);
    }
    const staticFigures = note.body.flatMap((part) => part.content || []).filter((block) => 'svg' in block || 'img' in block).length;
    const drawn = (page.match(/<figure class="note-figure">/g) || []).length;
    if (drawn !== staticFigures) throw new Error(`Note ${note.slug}: ${staticFigures} static figures declared, ${drawn} drawn`);
  }

  /* Each figure names the script that moves it and the markup that proves it
     rendered. A note carries exactly the scripts its figures need: no figure,
     no script; one figure, one script. */
  const FIGURE_CONTRACT = {
    'per-stage-oversampling': {
      script: 'os-figure.js',
      /* The four rates are the plug-in's, and the note's own prose states
         them a paragraph above; if the two ever drift, the one a reader plays
         with is the one they will believe. */
      markup: ['class="osfig"', 'data-os="stage"', 'data-rate="4"', 'data-rate="8"', 'data-rate="16"']
    },
    'expected-tp-derivation': {
      script: 'tp-figure.js',
      markup: ['class="tpfig"', 'data-ceiling="-1.0"', 'tpfig-expected', 'Fixed allowance', 'not known from here']
    },
    'two-delay-lines': {
      script: 'delay-lines-figure.js',
      markup: ['class="dlfig"', 'data-left="1/4"', 'data-right="1/8."', 'dlfig-readout']
    },
    'binary-architecture': {
      script: 'architecture-figure.js',
      /* The slices are the note's subject and the catalogue's metadata; a
         figure that lost one would answer the reader's question wrongly. */
      markup: ['class="archfig"', 'data-slices="arm64 x86_64"', 'data-slices="arm64"', 'data-machine="intel"']
    },
    'feedback-loop': {
      script: 'loop-figure.js',
      markup: ['class="loopfig"', 'data-place="after"', 'data-repeats="8"', 'loopfig-repeats']
    },
    'reported-latency': {
      script: 'latency-figure.js',
      /* Zero is the figure's default and the note's claim; a dial that opened
         anywhere else would be stating something the note does not. */
      markup: ['class="latfig"', 'data-latency="0"', 'latfig-block--shifted']
    }
  };
  const FIGURE_SCRIPTS = Object.values(FIGURE_CONTRACT).map((figure) => figure.script);

  for (const [index, note] of notes.entries()) {
    const page = notePages[index];
    const declared = note.body.map((part) => part.figure).filter(Boolean);
    for (const name of declared) {
      const contract = FIGURE_CONTRACT[name];
      if (!contract) throw new Error(`Note ${note.slug} declares an unknown figure: ${name}`);
      for (const required of contract.markup) {
        if (!page.includes(required)) throw new Error(`Note ${note.slug}: the ${name} figure is missing ${required}`);
      }
    }
    const wanted = new Set(declared.map((name) => FIGURE_CONTRACT[name].script));
    for (const script of FIGURE_SCRIPTS) {
      const loaded = page.includes(jsAsset(script).url);
      if (loaded !== wanted.has(script)) {
        throw new Error(`Note ${note.slug} ${loaded ? 'loads' : 'does not load'} ${script}, which is ${wanted.has(script) ? 'required' : 'not used'} here`);
      }
    }
  }

  /* One card per note, named after the note. Sharing a single card across the
     library is what this replaced: twelve notes arrived in a timeline looking
     like the same link. */
  const noteCards = new Set();
  for (const [index, note] of notes.entries()) {
    const page = notePages[index];
    const wanted = `${HUB_ORIGIN}/assets/og/og-note-${note.slug}.png`;
    if (!page.includes(`<meta property="og:image" content="${wanted}">`)) {
      throw new Error(`Note ${note.slug} does not declare its own share card`);
    }
    if (noteCards.has(wanted)) throw new Error(`Two notes share the card ${wanted}`);
    noteCards.add(wanted);
  }

  for (const catalogPage of [home, catalog]) {
    if (!catalogPage.includes(`href="${MIXRACK_WEBSITE}"`)) {
      throw new Error('A catalogue surface has no link to the MixRack site');
    }
  }

  /* The availability labels are taken from the catalogue rather than listed
     here. What this asserts is that both catalogue surfaces actually render
     the state each product declares -- not that some particular state exists,
     which stops being true the moment the last "Coming soon" ships. */
  const availabilityLabels = [...new Set(products.map((entry) => entry.availability))];
  for (const catalogPage of [home, catalog]) {
    for (const required of [
      'StudioZIO Mastering Suite',
      'StudioZIO Tempo Delay',
      'StudioZIO MixRack',
      ...availabilityLabels,
      TEMPO_DELAY_WEBSITE
    ]) {
      if (!catalogPage.includes(required)) {
        throw new Error(`Catalog fact missing: ${required}`);
      }
    }
  }

  // The Tempo Delay site left the header with the other two products, so it
  // is reached from the catalogue rather than from every page. What must hold
  // is that both catalogue surfaces carry it on the product card itself.
  for (const catalogPage of [home, catalog]) {
    if (!catalogPage.includes(TEMPO_DELAY_WEBSITE)) {
      throw new Error('Catalog surfaces must link Tempo Delay from its product card');
    }
  }

  // One logo lockup in the header and one in the footer of every page.
  // (The system page also renders lockup variants inside its content, so the
  // count is asserted per-landmark rather than per-page.)
  for (const page of pages) {
    const headerMarkup = page.split('</header>')[0];
    const footerMarkup = page.split('<footer')[1] ?? '';
    if (headerMarkup.split('class="logo"').length - 1 !== 1) {
      throw new Error('Expected exactly one logo lockup in the header');
    }
    if (footerMarkup.split('class="logo"').length - 1 !== 1) {
      throw new Error('Expected exactly one logo lockup in the footer');
    }
    /* The five entries every StudioZIO header carries. The product names left
       this list with the product links; they are checked on the catalogue
       surfaces instead. */
    for (const label of ['>Hub<', '>Products<', '>Notes<', '>Community<', '>Contact<']) {
      if (!page.includes(label)) throw new Error(`Navigation label missing: ${label}`);
    }
    if (!page.includes(`href="${INSTAGRAM_URL}"`)) throw new Error('Instagram footer link missing');
    for (const url of KVR_URLS) {
      if (!page.includes(`href="${url}"`)) throw new Error(`KVR link missing: ${url}`);
    }
  }

  for (const forbiddenClaim of ['testimonial', 'award-winning', 'benchmark']) {
    if (pages.some((page) => page.includes(forbiddenClaim))) {
      throw new Error(`Unsupported public claim: ${forbiddenClaim}`);
    }
  }
  /* Windows is a claim the site may make only where it is backed by a
     published, signed installer: the only new wording is the "Download for
     Windows" button itself, working for a catalogued Windows asset and
     disabled ("Planned for 2027") for every other product. */
  const APPROVED_WINDOWS_STATEMENTS = [
    'Some products already have a signed Windows installer; Windows versions of the rest are planned for 2027.',
    'Windows installers are Authenticode signed.',
    'Plug-ins for macOS &amp; Windows',
    'Audio plugins for macOS &amp; Windows',
    'Every StudioZIO plug-in in one catalogue: macOS and Windows formats, compatibility, release status and available downloads.',
    'Each free plug-in here ships as a signed, notarized macOS installer (with signed Windows installers available on select products) — no account and no registration. The cards say what is available now and what is still coming.',
    'macOS &amp; Windows',
    'Inflator 1.0.0, Maximizer 1.0.3, Compressor 1.0.0 and De-Esser 1.0.0 for macOS (Universal), with signed Windows installers available for Inflator, Compressor and De-Esser.',
  ];
  const windowsProducts = catalogProducts.filter((product) => product.windows);
  if (windowsProducts.length === 0) {
    throw new Error('Expected at least one catalogued Windows installer');
  }
  for (const product of windowsProducts) {
    const win = product.windows;
    const stem = product.filename.replace(/\.pkg$/, '');
    if (win.filename !== `${stem}-Windows-x64.exe`) {
      throw new Error(`${product.name} Windows filename drift: ${win.filename}`);
    }
    if (!win.downloadUrl.startsWith(`${RELEASE_REPOSITORY_URL}/releases/download/`)) {
      throw new Error(`${product.name} Windows download URL repository drift`);
    }
    if (!win.downloadUrl.endsWith(`/${win.filename}`)) {
      throw new Error(`${product.name} Windows download URL filename drift`);
    }
    const downloadTag = win.downloadUrl.split('/releases/download/')[1]?.split('/')[0];
    const releaseTag = win.releaseUrl.split('/releases/tag/')[1];
    if (!downloadTag || downloadTag !== releaseTag || !downloadTag.endsWith('-windows')) {
      throw new Error(`${product.name} Windows release tag mismatch`);
    }
    if (!/^[a-f0-9]{64}$/i.test(win.sha256)) {
      throw new Error(`Invalid Windows checksum format for ${product.name}`);
    }
    if (win.signing !== 'Authenticode signed') {
      throw new Error(`${product.name} Windows installer must be signed`);
    }
  }
  const windowsDownloadUrls = windowsProducts.map((product) => product.windows.downloadUrl);

  /* Every disabled Windows button must carry its planned year, and a working
     one may only point at a catalogued Windows asset. */
  for (const page of pages) {
    const disabled = (page.match(/<span class="btn btn-disabled" aria-disabled="true">Download for Windows<\/span><span class="form-hint">Planned for 2027<\/span>/g) || []).length;
    const allDisabled = (page.match(/btn-disabled/g) || []).length;
    if (disabled !== allDisabled) {
      throw new Error('A disabled Windows button is missing its "Planned for 2027" note');
    }
    for (const href of page.match(/href="[^"]*Windows[^"]*"/g) || []) {
      if (!windowsDownloadUrls.some((url) => href === `href="${url}"`)) {
        throw new Error(`Windows link is not a catalogued installer: ${href}`);
      }
    }
    let sanitizedPage = page;
    for (const url of windowsDownloadUrls) sanitizedPage = sanitizedPage.replaceAll(url, '');
    sanitizedPage = sanitizedPage.replaceAll('>Download for Windows<', '');
    /* A search description may list Windows formats only on the page of a
       product with a catalogued Windows installer, and only its real ones. */
    const ownWindows = windowsProducts.find((product) =>
      page.includes(`rel="canonical" href="${HUB_ORIGIN}${product.detailsUrl}"`)
    );
    if (ownWindows) {
      const title = `<title>${ownWindows.name} — free plug-in for macOS &amp; Windows</title>`;
      const formats = `Windows: ${ownWindows.windows.formats.join(', ')}.`;
      if (!page.includes(title) || !page.includes(formats)) {
        throw new Error(`${ownWindows.name} title or description does not state its free Windows build`);
      }
      sanitizedPage = sanitizedPage.replaceAll(formats, '');
    }
    for (const statement of APPROVED_WINDOWS_STATEMENTS) {
      sanitizedPage = sanitizedPage.replaceAll(statement, '');
    }
    if (sanitizedPage.includes('Windows')) {
      throw new Error('Unsupported public claim: Windows');
    }
  }

  // vercel.json serves the site under `style-src 'self'` with no
  // 'unsafe-inline', so a browser drops every style="" attribute. That failure
  // is silent — the page still renders, just with the layout the attribute was
  // carrying, which is how the mastering-suite mock ended up collapsing on top
  // of its own heading in production while every local check passed. Keep the
  // header strict and keep the markup free of inline styles instead.
  for (const [index, page] of pages.entries()) {
    const inlineStyles = page.match(/<[^>]+\sstyle="[^"]*"/g);
    if (inlineStyles) {
      throw new Error(
        `Inline style attribute on page ${index} is dropped by the site's own `
        + `Content-Security-Policy; move it into styles.css: ${inlineStyles[0]}`
      );
    }
    if (/<style[\s>]/.test(page)) {
      throw new Error(`Inline <style> element on page ${index} is blocked by the CSP`);
    }
    // The same header has no 'unsafe-inline' for scripts either, so an inline
    // <script> body would be dropped just as silently. Every script the site
    // ships has to be a src= reference to a file the build actually emits.
    const inlineScripts = (page.match(/<script(?![^>]*\ssrc=)[^>]*>/g) ?? [])
      .filter((tag) => !/\stype="application\/ld\+json"/.test(tag));
    if (inlineScripts.length) {
      throw new Error(
        `Inline <script> on page ${index} is blocked by the site's own `
        + `Content-Security-Policy; move it into a file under src/: ${inlineScripts[0]}`
      );
    }
  }

  // The Google tag has to be on every page, or the pages that lost it go
  // uncounted while the reports still look healthy. Assert all three parts:
  // the same-origin init, Google's loader with this property's measurement
  // ID inside it, and the consent banner that gates it in the opt-in regions.
  // The loader is requested by gtag.js after the first paint, so a literal
  // loader tag in a page would bring back the race and count the visit twice.
  const googleLoader = 'https://www.googletagmanager.com/gtag/js?id=G-VL8Z542XMP';
  if (jsAsset('gtag.js').content.split(googleLoader).length !== 2) {
    throw new Error(`gtag.js must request Google's loader exactly once: ${googleLoader}`);
  }
  for (const [index, page] of pages.entries()) {
    for (const required of [
      `<script src="${jsAsset('gtag.js').url}" integrity="${jsAsset('gtag.js').integrity}"></script>`,
      `<script src="${jsAsset('consent.js').url}" integrity="${jsAsset('consent.js').integrity}" defer></script>`,
      `<script src="${jsAsset('prefetch.js').url}" integrity="${jsAsset('prefetch.js').integrity}" defer></script>`
    ]) {
      if (!page.includes(required)) {
        throw new Error(`Google tag or core script missing on page ${index}: ${required}`);
      }
    }
    if (page.includes('googletagmanager.com/gtag/js')) {
      throw new Error(`Page ${index} loads Google's script itself; gtag.js already does`);
    }
    // Every first-party stylesheet and script must carry a SHA-384 SRI hash.
    for (const tag of page.match(/<link\b[^>]*rel="stylesheet"[^>]*>/g) ?? []) {
      if (!/\bintegrity="sha384-[A-Za-z0-9+/=]+"/.test(tag)) {
        throw new Error(`Page ${index} stylesheet missing SRI integrity hash: ${tag}`);
      }
    }
    for (const tag of page.match(/<script\b[^>]*src="\/assets\/[^"]+"[^>]*>/g) ?? []) {
      if (!/\bintegrity="sha384-[A-Za-z0-9+/=]+"/.test(tag)) {
        throw new Error(`Page ${index} first-party script missing SRI integrity hash: ${tag}`);
      }
    }
  }

  /* DebugView is opt-in, and both halves of that matter. Without the opt-in
     the screen stays empty however many events arrive, which reads as broken
     measurement and is not — that is exactly how this was found. With the flag
     left on unconditionally the opposite happens: every real visitor is
     reported as debug traffic, which GA4 treats differently, and the loss is
     silent. Assert the wiring exists AND that it is still conditional. */
  const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
  const gtagSource = readFileSync(resolve(sourceRoot, 'gtag.js'), 'utf8');
  for (const required of ['_dbg', 'debug_mode']) {
    if (!gtagSource.includes(required)) {
      throw new Error(`gtag.js no longer wires up DebugView: ${required} is missing`);
    }
  }
  /* Every line that switches debug_mode on must be the guarded one. Matching
     the value instead of the shape was not enough: `debug_mode: true` inside
     the config literal and `CONFIG.debug_mode = true` after it are both ways
     to leave it on, and a check written for the first form let the second
     through when it was tried. */
  for (const line of gtagSource.split('\n')) {
    if (!/debug_mode/.test(line) || !/\btrue\b/.test(line)) continue;
    if (line.includes('if (studioZioDebug)')) continue;
    throw new Error(`debug_mode is switched on outside the opt-in guard, so every real visitor would be reported as debug traffic: ${line.trim()}`);
  }

  /* The banner and the privacy policy both say ad personalisation is always
     off, so no consent call may set it to anything but 'denied'. And
     traffic_type marks a visit as the owner's, which the property's data
     filter then drops for good: set outside its guard, it would delete real
     visitors from the reports. */
  for (const [name, source] of [
    ['gtag.js', gtagSource],
    ['gtag.js (minified)', jsAsset('gtag.js').content],
    ['consent.js', readFileSync(resolve(sourceRoot, 'consent.js'), 'utf8')],
    ['consent.js (minified)', jsAsset('consent.js').content]
  ]) {
    const lines = source.split('\n');
    if (!lines.some((line) => line.includes('ad_personalization:'))) throw new Error(`${name}: no longer states ad_personalization`);
    for (const line of lines) {
      if (line.includes('ad_personalization:') && !line.includes("ad_personalization: 'denied'")) {
        throw new Error(`${name}: ad personalisation must stay off: ${line.trim()}`);
      }
      if (/traffic_type\s*[:=]/.test(line) && !line.includes('if (studioZioInternal)')) {
        throw new Error(`${name}: traffic_type is set outside the opt-in guard, so real visitors would be filtered out: ${line.trim()}`);
      }
    }
  }

  // A support form that renders but cannot submit loses messages quietly, so
  // the three parts that carry a submission are asserted, not assumed: the
  // form itself, every required field, and the script that posts it.
  for (const required of [
    'class="panel-float support-form"',
    `<script src="${jsAsset('contact.js').url}" integrity="${jsAsset('contact.js').integrity}" defer></script>`,
    'name="name"',
    'name="email"',
    'name="message"',
    'class="form-status"'
  ]) {
    if (!contact.includes(required)) {
      throw new Error(`Contact page is missing a submission-critical part: ${required}`);
    }
  }

  // Only the contact page carries the form script; loading it elsewhere would
  // be dead weight, and its absence here is the failure that matters.
  for (const [index, page] of pages.entries()) {
    if (page !== contact && page.includes(jsAsset('contact.js').url)) {
      throw new Error(`Page ${index} loads the contact script but has no form`);
    }
  }

  /* The release-notice and tester-interest forms moved to the MixRack site
     with the page they belong to. Nothing here may still load their scripts:
     a script with no form is dead weight, and a form with no script is worse.
     Same rule as the contact form above, in the other direction. */
  for (const [index, page] of pages.entries()) {
    for (const gone of ['/assets/notify.js', '/assets/tester.js', '/assets/video.js']) {
      if (page.includes(gone)) throw new Error(`Page ${index} still loads ${gone}, which moved to the MixRack site`);
    }
  }

  /* The trap this site is built to fall into: the CSP's form-action (only
     Buttondown, or 'none' with Early Access off) means a native form
     submission anywhere else is refused by the browser, and
     refused silently -- the form renders, validates, submits, and the message
     goes nowhere. Both forms therefore post by fetch and neither may carry an
     action attribute, because an action attribute is the thing that makes a
     form look submittable when it is not. Asserted rather than trusted: this
     is invisible in a browser until someone reports a message that never
     arrived. */
  for (const [index, page] of pages.entries()) {
    for (const [, attrs] of page.matchAll(/<form([^>]*)>/g)) {
      /* The one exception: Buttondown's embed endpoint accepts only a native
         POST, so the Early Access forms (the /early-access/ page and the box
         under each product download) carry an action -- and the CSP's
         form-action names exactly that host (verifyEarlyAccessPolicy below).
         Any other action still fails. */
      if (EARLY_ACCESS_ENABLED && attrs.includes(`action="${EARLY_ACCESS_ENDPOINT}"`) && /\bmethod="post"/.test(attrs)) continue;
      if (/\baction=/.test(attrs)) {
        throw new Error(
          `Page ${index} has a <form action=...>, which the CSP's form-action refuses `
            + `silently; post it by fetch instead: <form${attrs}>`
        );
      }
    }
    // A form with no status element cannot tell the visitor either outcome.
    const formCount = (page.match(/<form\b/g) || []).length;
    const statusCount = (page.match(/class="form-status"/g) || []).length;
    if (formCount !== statusCount) {
      throw new Error(`Page ${index} has ${formCount} form(s) but ${statusCount} status element(s)`);
    }
  }

  /* The contact form posts to Formspree, and connect-src is the only reason
     that is allowed to leave the page. If the endpoint host ever changes
     without the policy changing with it, the form breaks in production and
     nowhere else. (The MixRack forms moved to studioziomixrack.vercel.app and
     that site's own validator holds the same rule for them.) */
  const endpoints = new Set(
    [readFileSync(resolve(sourceRoot, 'contact.js'), 'utf8')]
      .flatMap((code) => [...code.matchAll(/ENDPOINT = '([^']+)'/g)].map((m) => m[1]))
  );
  if (endpoints.size !== 1) {
    throw new Error(`Expected the contact form to post to one endpoint; found ${[...endpoints].join(', ')}`);
  }
  const policy = readFileSync(resolve(sourceRoot, '..', 'vercel.json'), 'utf8');
  for (const endpoint of endpoints) {
    const origin = new URL(endpoint).origin;
    if (!policy.includes(origin)) {
      throw new Error(`CSP connect-src must allow ${origin} or both forms fail in production`);
    }
  }

  // Sonavyr and Novyra belong in the shared catalogue cards on Hub and Products.
  if (home.includes('sonavyr-spotlight') || home.includes('id="chroma-preview"') || !home.includes('sonavyr-card-visual') || !home.includes('/products/sonavyr/') || (home.match(/class="lens-note"/g)||[]).length!==12) throw new Error('Sonavyr homepage card contract drift');
  if (!home.includes('novyra-card-visual') || !home.includes('/products/novyra/') || !catalog.includes('novyra-card-visual') || !catalog.includes('/products/novyra/')) throw new Error('Novyra hub/products card contract drift');

  if (!home.includes('data-vi-tab="granular"') || !home.includes(jsAsset('veyra-icon.js').url) || !catalog.includes(jsAsset('veyra-icon.js').url) || !home.includes('/products/veyra/')) throw new Error('Veyra hub/products card contract drift');

  /* The listener and the cards travel together, in both directions. The script
     does nothing on its own, so a page that loads it without a card pays for it
     on every visit and gets nothing; a card without the script is a player that
     never starts. This used to be written as "only the home page carries the
     listener", which was true while the home page was the only surface with
     cards, and stopped being true when the Maximizer product page got its
     own -- so it now checks the thing it was always trying to check. */
  for (const [index, page] of pages.entries()) {
    const hasListener = page.includes(jsAsset('ab.js').url);
    const hasCards = page.includes('data-ab="card"');
    if (hasListener && !hasCards) {
      throw new Error(`Page ${index} loads the A/B listener but has no cards`);
    }
    if (hasCards && !hasListener) {
      throw new Error(`Page ${index} has A/B cards but never loads the listener`);
    }
  }

  /* Every image reserves its own space.

     An <img> without intrinsic width and height occupies zero height until its
     bytes arrive, then shoves everything below it down the page. That is the
     single largest source of layout shift on a content site, and it is silent:
     it does not fail a build, it does not look wrong locally on a fast link,
     and it only shows up as a Core Web Vitals number weeks later.

     The hub measures 0.0002 CLS today — with fonts delayed 1.2s and with the
     whole page scrolled, both of which were checked — because both of its
     images carry width and height. This keeps it that way.

     Comments are stripped first: prose about an <img> is not an <img>. */
  for (const [index, page] of pages.entries()) {
    const markup = page.replace(/<!--[\s\S]*?-->/g, '');
    for (const tag of markup.match(/<img\b[^>]*>/g) ?? []) {
      if (/\bwidth=/.test(tag) && /\bheight=/.test(tag)) continue;
      throw new Error(`Page ${index} has an image with no reserved space: ${tag.slice(0, 90)}`);
    }
  }

  // Conversion measurement rides on every page, unlike the listener: a
  // data-event attribute added to any page must report without someone
  // remembering to load the file that reports it.
  for (const [index, page] of pages.entries()) {
    if (!page.includes(jsAsset('events.js').url)) {
      throw new Error(`Page ${index} carries no conversion measurement`);
    }
  }

  // Every render and capture the markup names has to exist, and be the format
  // its extension claims. A missing or mistyped path is invisible until a
  // visitor presses play and nothing happens, which is exactly the failure
  // that should not reach production.
  const mediaRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../src/media');
  const signatures = {
    '.opus': (buffer) => buffer.subarray(0, 4).toString('ascii') === 'OggS',
    '.m4a': (buffer) => buffer.subarray(4, 8).toString('ascii') === 'ftyp',
    '.webp': (buffer) =>
      buffer.subarray(0, 4).toString('ascii') === 'RIFF'
      && buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  };
  const referenced = [...pages.join('').matchAll(/\/assets\/media\/([\w.-]+)/g)].map((match) => match[1]);
  if (referenced.length === 0) throw new Error('A/B section references no media');
  for (const name of new Set(referenced)) {
    const file = resolve(mediaRoot, name);
    let payload;
    try {
      payload = readFileSync(file);
    } catch {
      throw new Error(`A/B media referenced but not present in src/media: ${name}`);
    }
    const check = signatures[extname(name)];
    if (!check) throw new Error(`Unexpected A/B media type: ${name}`);
    if (!check(payload)) {
      throw new Error(`A/B media is not the format its name claims: ${name}`);
    }
    if (payload.length < 1024) {
      throw new Error(`A/B media is too small to be a real render: ${name}`);
    }
  }

  // The two takes in a pair have to be the same passage at the same length.
  // If one is a different render the switch stops being a comparison, and
  // nothing about the page would look wrong while it happened.
  for (const [dry, wet] of [
    ['master-dry', 'master-wet'],
    ['delay-dry', 'delay-wet'],
    ['maximizer-dry', 'maximizer-wet'],
    ['compressor-dry', 'compressor-wet'],
    ['sonavyr/mind-dry', 'sonavyr/mind-natural'],
    ['sonavyr/mind-dry', 'sonavyr/mind-synthetic']
  ]) {
    const drift = Math.abs(mediaSeconds(dry) - mediaSeconds(wet));
    if (drift > 0.05) {
      throw new Error(
        `A/B pair lengths disagree by ${drift.toFixed(3)}s: ${dry} vs ${wet}`
      );
    }
  }
  for (const name of [
    'sonavyr/mind-dry.opus', 'sonavyr/mind-dry.m4a',
    'sonavyr/mind-natural.opus', 'sonavyr/mind-natural.m4a',
    'sonavyr/mind-synthetic.opus', 'sonavyr/mind-synthetic.m4a',
    'sonavyr/rap-dry.m4a', 'sonavyr/rap-synthetic.m4a'
  ]) {
    const payload = readFileSync(resolve(mediaRoot, name));
    const check = signatures[extname(name)];
    if (!check || !check(payload) || payload.length < 1024) {
      throw new Error(`Sonavyr demo media missing or invalid: ${name}`);
    }
  }

  // The player divides by this, so a card that lost it would report a
  // position of zero for the whole passage.
  const declared = [...pages.join('').matchAll(/data-length="([\d.]+)"/g)].map((m) => Number(m[1]));
  if (declared.length === 0 || declared.some((value) => !(value > 1))) {
    throw new Error(`Each A/B card must declare a real length; got ${declared.join(', ')}`);
  }

  /* ---- SEO route and metadata contract --------------------------------
     Each assertion stands for a defect that was live: canonicals disagreeing
     with the form the host serves, a summary_large_image card with no image
     behind it, and a site declaring no organisation at all. Invisible in a
     browser; only a crawler pays for them.
     The trailing-slash rule reads the other way round from how it first
     shipped. The original defect was a canonical naming /contact/ while
     vercel.json said trailingSlash: false, so the canonical pointed at a
     redirect; that was fixed by dropping the slash from the canonical. The
     estate has since settled on slash-always -- the artist site and the
     Mastering Suite site are directory-served and cannot do anything else --
     so the host was moved instead of the canonicals, and every hub URL now
     ends in a slash. Either resolution fixes the original defect; only one of
     them makes the four properties agree. */
  const single = (page, pattern, label, index) => {
    const found = [...page.matchAll(pattern)];
    if (found.length !== 1) throw new Error(`Expected exactly one ${label} on page ${index}, found ${found.length}`);
    return found[0][1];
  };

  for (const [index, page] of indexablePages.entries()) {
    const title = single(page, /<title>([^<]*)<\/title>/g, '<title>', index).trim();
    if (title.length < 20 || title.length > 65) {
      throw new Error(`Page ${index} title should read as a full result line, 20-65 chars; got ${title.length}: ${title}`);
    }
    const description = single(page, /<meta name="description" content="([^"]*)">/g, 'meta description', index);
    if (description.length < 70 || description.length > 165) {
      throw new Error(`Page ${index} meta description should be 70-165 chars; got ${description.length}`);
    }
    const headingMarkup = single(page, /<h1[^>]*>([\s\S]*?)<\/h1>/g, '<h1>', index);
    /* A heading split across an inline element loses the space between the two
       halves unless the markup carries it: "like<span>hardware" renders as
       "likehardware". Checking the markup boundary rather than the rendered
       text is what keeps deliberate camel case like "MixRack" from tripping
       this. Both product sites shipped this defect. */
    if (/\S<(?:span|em|strong|b|i)\b/.test(headingMarkup)) {
      throw new Error(
        `Heading on page ${index} runs a word straight into an inline element, so the rendered text loses a space: ${headingMarkup.slice(0, 90)}`
      );
    }

    const canonical = single(page, /<link rel="canonical" href="([^"]*)">/g, 'rel=canonical', index);
    if (!canonical.endsWith('/')) {
      throw new Error(`Canonical on page ${index} names a URL the host redirects away from: ${canonical}`);
    }
    if (!canonical.startsWith(`${HUB_ORIGIN}/`)) {
      throw new Error(`Canonical on page ${index} is off-origin: ${canonical}`);
    }
    if (single(page, /<meta property="og:url" content="([^"]*)">/g, 'og:url', index) !== canonical) {
      throw new Error(`og:url and canonical disagree on page ${index}`);
    }
    for (const [pattern, label] of [
      [/<meta property="og:image" content="([^"]*)">/g, 'og:image'],
      [/<meta property="og:image:alt" content="([^"]*)">/g, 'og:image:alt'],
      [/<meta name="twitter:image" content="([^"]*)">/g, 'twitter:image'],
      [/<meta name="twitter:image:alt" content="([^"]*)">/g, 'twitter:image:alt']
    ]) {
      if (!single(page, pattern, label, index).trim()) throw new Error(`Empty ${label} on page ${index}`);
    }
    const ogImage = single(page, /<meta property="og:image" content="([^"]*)">/g, 'og:image', index);
    if (!ogImage.startsWith(`${HUB_ORIGIN}/assets/og/`)) {
      throw new Error(`Social image must be self-hosted from /assets/og/: ${ogImage}`);
    }
    if (/<meta name="keywords"/.test(page)) throw new Error(`Page ${index} carries a meta keywords tag`);
    /* Every card the pages declare is a real file of a plausible size. A card
       that 404s does not fail a build; it just makes every share of that page
       arrive blank. */
    const cardFile = ogImage.slice(`${HUB_ORIGIN}/assets/og/`.length);
    const card = statSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/og', cardFile));
    if (card.size < 10_000) throw new Error(`${cardFile} is ${card.size} bytes, too small to be a 1200x630 card`);
    if (/<meta name="robots"[^>]*noindex/.test(page)) throw new Error(`Page ${index} carries noindex`);
  }

  /* ---- one URL form per page ------------------------------------------
     vercel.json declares trailingSlash: true, so the host 308s /contact to
     /contact/. Any internal link written without the slash therefore costs a
     redirect on the way to a page this site owns. That had already happened
     in the other direction: catalog.mjs wrote detailsUrl: '/products/mixrack/'
     while the route table and the canonical both said '/products/mixrack',
     so the home page's only product link redirected. Rather than pin a second
     copy of the route table here, the set of pages this site owns is read off
     the canonicals the pages themselves declare -- so a link and a canonical
     cannot disagree without one of them failing this. */
  const ownPages = new Set(
    indexablePages.map((page) => {
      const declared = single(page, /<link rel="canonical" href="([^"]*)">/g, 'rel=canonical', -1);
      return declared.slice(HUB_ORIGIN.length);
    })
  );
  /* Files the build writes rather than pages it renders: they are real URLs,
     they are simply not in the route table. */
  const fileRoutes = new Set(['/sitemap.xml', '/robots.txt', '/feed.xml']);
  for (const [index, page] of pages.entries()) {
    for (const [, href] of page.matchAll(/href="([^"]*)"/g)) {
      if (!href.startsWith('/') || href.startsWith('/assets/')) continue;
      if (fileRoutes.has(href)) continue;
      if (!ownPages.has(href)) {
        throw new Error(
          `Page ${index} links to ${href}, which is not a URL this site serves. `
            + `Own pages: ${[...ownPages].join(', ')}`
        );
      }
    }
  }

  const ldBlocks = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (ldBlocks.length !== 1) {
    throw new Error(`Expected exactly one JSON-LD block on the home page, found ${ldBlocks.length}`);
  }
  let graph;
  try {
    graph = JSON.parse(ldBlocks[0][1]);
  } catch (error) {
    throw new Error(`Home page JSON-LD does not parse: ${error.message}`);
  }
  const types = graph['@graph'].map((node) => node['@type']);
  for (const required of ['Organization', 'WebSite']) {
    if (!types.includes(required)) throw new Error(`Home page JSON-LD is missing a ${required} node`);
  }
  const organization = graph['@graph'].find((node) => node['@type'] === 'Organization');
  // Tempo Delay's graph points at this exact @id. If they drift, the estate
  // describes two organisations that happen to share a name.
  if (organization['@id'] !== `${HUB_ORIGIN}/#organization`) {
    throw new Error(`Organization @id must be the shared estate id; got ${organization['@id']}`);
  }
  if (JSON.stringify(graph).includes('aggregateRating')) {
    throw new Error('JSON-LD must not publish a rating that does not exist');
  }

  const hosting = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  if (hosting.redirects.some(({ source }) => source === '/products' || source === '/products/')) {
    throw new Error('The product catalogue must be served, not redirected');
  }
  if (!catalog.includes(`<link rel="canonical" href="${HUB_ORIGIN}/products/">`)) {
    throw new Error('Product catalogue must declare its own canonical');
  }
  for (const page of [home, contact]) {
    if (!mainContent(page).includes('href="/products/"')) {
      throw new Error('Product catalogue contextual link missing');
    }
  }

  // Client-side JS must stay free of innerHTML sinks to keep DOM XSS surface at zero.
  for (const file of readdirSync(sourceRoot)) {
    if (!file.endsWith('.js')) continue;
    const code = readFileSync(resolve(sourceRoot, file), 'utf8');
    if (/\.(?:innerHTML|outerHTML)\b|insertAdjacentHTML\b/.test(code)) {
      throw new Error(`Client script src/${file} uses an HTML injection sink; use DOM APIs / textContent instead`);
    }
  }

  verifyMeasurementPolicy();
  verifyEarlyAccessPolicy();
  verifySecurityHeaders();
}

function verifySecurityHeaders() {
  const config = JSON.parse(
    readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json'), 'utf8')
  );
  const rootRule = config.headers.find((entry) => entry.source === '/(.*)');
  if (!rootRule) throw new Error('vercel.json is missing the site-wide /(.*) header rule');
  const map = new Map(rootRule.headers.map((h) => [h.key.toLowerCase(), h.value]));

  const csp = map.get('content-security-policy') || '';
  if (!csp.includes('upgrade-insecure-requests')) {
    throw new Error('CSP must include upgrade-insecure-requests');
  }
  const hsts = map.get('strict-transport-security') || '';
  if (!hsts.includes('max-age=63072000') || !hsts.includes('includeSubDomains')) {
    throw new Error(`Strict-Transport-Security must enforce 2-year HSTS with includeSubDomains; got: ${hsts}`);
  }
  if (map.get('cross-origin-opener-policy') !== 'same-origin') {
    throw new Error('Cross-Origin-Opener-Policy must be same-origin');
  }
  if (map.get('cross-origin-resource-policy') !== 'same-origin') {
    throw new Error('Site-wide Cross-Origin-Resource-Policy must be same-origin');
  }
  const ogRule = config.headers.find((entry) => entry.source === '/assets/og/(.*)');
  const ogCorp = ogRule?.headers.find((h) => h.key.toLowerCase() === 'cross-origin-resource-policy')?.value;
  if (ogCorp !== 'cross-origin') {
    throw new Error('OG share cards must allow cross-origin CORP for social link previews');
  }
}

/* ---- form-action follows the Early Access switch -------------------------
   Early Access forms post natively to Buttondown, on /early-access/ and under
   every product download, so the one site-wide header rule names exactly that
   host in form-action. With Early Access switched off nothing may post
   anywhere, so form-action goes back to 'none'. One rule for every path:
   there is no second, per-page header rule left to drift from the first. */
function verifyEarlyAccessPolicy() {
  const config = JSON.parse(
    readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json'), 'utf8')
  );
  const cspRules = config.headers.filter((entry) => entry.headers.some((h) => h.key === 'Content-Security-Policy'));
  if (cspRules.length !== 1 || cspRules[0].source !== '/(.*)') {
    throw new Error('vercel.json must serve one Content-Security-Policy rule, for /(.*)');
  }
  const csp = cspRules[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  const formAction = (csp.split(';').map((part) => part.trim()).find((part) => part.startsWith('form-action ')) ?? '').slice('form-action '.length);
  const expected = EARLY_ACCESS_ENABLED ? 'https://buttondown.com' : "'none'";
  if (formAction !== expected) {
    throw new Error(`CSP form-action must be ${expected} while Early Access is ${EARLY_ACCESS_ENABLED ? 'on' : 'off'}; it is ${formAction || 'missing'}`);
  }
  if (EARLY_ACCESS_ENABLED && !EARLY_ACCESS_ENDPOINT.startsWith('https://buttondown.com/api/emails/embed-subscribe/')) {
    throw new Error(`Early Access endpoint is not Buttondown's embed endpoint: ${EARLY_ACCESS_ENDPOINT}`);
  }
}

/* ---- the CSP has to let the tag finish measuring -------------------------
   GA reported this property's tag as partially blocked, and it was. The
   policy allowed gtag.js and the primary /g/collect beacon -- so page views
   and events did arrive, which is why nothing looked wrong -- but refused
   Google Analytics' identity layer. Measured rather than guessed: a probe
   served each StudioZIO policy as a real response header and listened for
   securitypolicyviolation while requesting every endpoint gtag.js uses.
   Since CSP is evaluated before the network fetch, a violation event means
   the policy refused it, and no event means the policy allowed it -- which
   separates policy refusals from this container's blocked egress. Five
   endpoints were refused, identically on all four properties:

     img-src      stats.g.doubleclick.net    Google Signals hit
     img-src      www.google.com             audience ping
     connect-src  stats.g.doubleclick.net    Signals beacon
     frame-src    td.doubleclick.net         Signals cookie-sync frame
     frame-src    www.googletagmanager.com   tag frame

   The two frame refusals came from having no frame-src at all, so
   `default-src 'self'` governed frames. All four properties now share one
   measurement ID with cross-domain linking, and that identity layer is what
   stitches a visit across them -- blocked, the four domains read as four
   unrelated sessions.

   Hosts are named, not wildcarded past what is needed: *.doubleclick.net
   would admit the ad-serving hosts and nothing here wants them. Nothing else
   in the policy moved -- no 'unsafe-inline', no wider script-src -- and the
   probe re-run confirmed three controls (an off-origin fetch, a CDN script,
   an off-origin pixel) are still refused. */
const REQUIRED_MEASUREMENT_HOSTS = {
  'script-src': ['https://www.googletagmanager.com'],
  'img-src': [
    'https://*.google-analytics.com',
    'https://*.g.doubleclick.net',
    'https://www.google.com'
  ],
  'connect-src': [
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.g.doubleclick.net',
    'https://www.google.com'
  ],
  'frame-src': ['https://td.doubleclick.net', 'https://www.googletagmanager.com']
};

function verifyMeasurementPolicy() {
  const config = JSON.parse(
    readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json'), 'utf8')
  );
  const header = config.headers
    .flatMap((entry) => entry.headers)
    .find((entry) => entry.key.toLowerCase() === 'content-security-policy');
  if (!header) throw new Error('vercel.json serves no Content-Security-Policy');

  const directives = new Map(
    header.value
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => [part.split(/\s+/)[0], part.split(/\s+/).slice(1)])
  );
  for (const [directive, hosts] of Object.entries(REQUIRED_MEASUREMENT_HOSTS)) {
    const allowed = directives.get(directive);
    if (!allowed) {
      throw new Error(
        `CSP has no ${directive}, so default-src governs it and GA4 loses `
          + `${hosts.join(' and ')}`
      );
    }
    for (const host of hosts) {
      if (!allowed.includes(host)) {
        throw new Error(`CSP ${directive} must allow ${host} or GA4 measurement is blocked there`);
      }
    }
  }
  // The additions above are measurement, not a general opening. Anything that
  // would let arbitrary third-party code run is still refused.
  for (const directive of ['script-src', 'style-src']) {
    if ((directives.get(directive) ?? []).includes("'unsafe-eval'")) {
      throw new Error(`CSP ${directive} must not allow 'unsafe-eval'`);
    }
  }
  if ((directives.get('script-src') ?? []).includes("'unsafe-inline'")) {
    throw new Error("CSP script-src must not allow 'unsafe-inline'");
  }
  if ((directives.get('object-src') ?? []).join(' ') !== "'none'") {
    throw new Error("CSP object-src must stay 'none'");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  validateSource();
  console.log('StudioZIO website validation PASS');
}
