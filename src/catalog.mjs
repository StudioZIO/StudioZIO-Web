export const RELEASE_REPOSITORY_URL =
  'https://github.com/StudioZIO/StudioZIO-Releases';

export const MASTERING_SUITE_WEBSITE =
  'https://studioziomasteringsuite.vercel.app/';

export const TEMPO_DELAY_WEBSITE =
  'https://www.tempodelay.tech/';

/* MixRack has its own site now, the same way Mastering Suite and Tempo Delay
   do. The hub keeps the card and the header entry; the page itself lives
   there, and /products/mixrack redirects to it (see vercel.json). */
export const MIXRACK_WEBSITE =
  'https://studioziomixrack.vercel.app/';

/* The artist surface. Not a product, which is why it appears in the footer
   list and never in the header — but it is one of the four surfaces, and the
   Organization graph here names ZIO as founder by @id. A reference that
   nothing links to is a claim no crawler can follow, and until now this one
   had no link anywhere on the site. */
export const ZIO_WEBSITE = 'https://zio-audio.vercel.app/';

export const products = Object.freeze([
  /* The bundle. It is a catalogue product like any other, and its page is the
     one surface that lists the catalogue by name -- which is exactly what a
     bundle page is for. The installer is published through the releases
     repository first, and the hub points at it only once that release exists
     and its checksum has been read back from the published file: the values
     below are the owner's measured values for the 1.0.3 asset, 169,176,802
     bytes, and must be read back from the published file before this goes
     live: `npm run verify:downloads` does exactly that. */
  Object.freeze({
    slug: 'everything',
    name: 'StudioZIO Everything',
    shortName: 'Everything',
    manufacturer: 'StudioZIO',
    version: '1.0.3',
    platform: 'macOS',
    /* Read from the installer, not decided here: the package declares
       hostArchitectures x86_64,arm64 and a macOS 11.0 minimum, so it installs
       on an Intel Mac. Six of the seven plug-ins inside are Universal and run
       there; Tempo Delay needs Apple Silicon and macOS 12. From Everything
       1.0.2 the installer leaves Tempo Delay unselected and switched off on
       any other Mac, and the page says so. Everything 1.0.3 carries Tempo
       Delay 4.0.3; the other six plug-ins are byte-identical to 1.0.2. */
    architecture: 'Universal \u2014 Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-Everything-1.0.3.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/everything-v1.0.3/StudioZIO-Everything-1.0.3.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/everything-v1.0.3',
    sha256:
      'bbcbe2c952ea799fe47ac102ad2e65f09c15404a12480d73451e422056296e40',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'One installer that puts all seven StudioZIO plug-ins on the machine, so there is one download and one checksum instead of seven.',
    detailsUrl: '/products/everything/'
  }),
  Object.freeze({
    slug: 'mastering-suite',
    name: 'StudioZIO Mastering Suite',
    shortName: 'Mastering Suite',
    version: '2.1.1',
    platform: 'macOS',
    /* Stated per product, not assumed. Mastering is Universal, but Tempo is arm64 only,
       and a hub that says only "macOS" sends Intel owners to a download
       that will not run. */
    architecture: 'Universal — Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-Mastering-Suite-2.1.1.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/mastering-suite-v2.1.1-install-fix-2026.09.11/StudioZIO-Mastering-Suite-2.1.1.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/mastering-suite-v2.1.1-install-fix-2026.09.11',
    sha256:
      '92ab00f7307ad1458d316beaca1eac0b4194df0494392c64c591e54e32812cff',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'Nine mastering stages on one surface, in the order the audio takes, sharing one gain structure and one metering reference.',
    detailsUrl: MASTERING_SUITE_WEBSITE,
    externalDetails: true
  }),
  Object.freeze({
    slug: 'tempo-delay',
    name: 'StudioZIO Tempo Delay',
    shortName: 'Tempo Delay',
    platform: 'macOS',
    architecture: 'Apple Silicon (arm64) only — no Intel build',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    price: 'Free',
    version: '4.0.3',
    filename: 'StudioZIOTempoDelay-v4.0.3-macOS-arm64.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/tempo-delay-v4.0.3/StudioZIOTempoDelay-v4.0.3-macOS-arm64.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/tempo-delay-v4.0.3',
    sha256:
      '966e033790497eb410230b75eb9365060a3acbeb00fd003a7e5eb16fccd98a16',
    availability: 'Available now',
    description:
      'Tempo-synced stereo delay with independent left and right timing, feedback shaping, and ping-pong spatial behavior.',
    detailsUrl: TEMPO_DELAY_WEBSITE,
    externalDetails: true
  }),
  Object.freeze({
    slug: 'mixrack',
    name: 'StudioZIO MixRack',
    shortName: 'StudioZIO MixRack',
    manufacturer: 'StudioZIO',
    version: '1.0.0',
    platform: 'macOS',
    /* Stated for the same reason Tempo Delay states it: this installer is
       Universal, and an owner reading only "macOS" cannot tell which. */
    architecture: 'Universal — Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    availability: 'Available now',
    description:
      'A modular mixing environment that brings essential processing into one focused rack.',
    detailsUrl: MIXRACK_WEBSITE,
    externalDetails: true
  }),
  /* Inflator is the first standalone single-module product, and it does not
     get its own site the way Mastering Suite, Tempo Delay and MixRack do --
     the estate decision is that the single-module products stay native to
     the hub. detailsUrl is therefore a hub route, not an external origin, and
     externalDetails is left unset so the card and the JSON-LD both read it as
     a page this site itself serves. */
  Object.freeze({
    slug: 'inflator',
    name: 'StudioZIO Inflator',
    shortName: 'Inflator',
    version: '1.0.0',
    platform: 'macOS',
    architecture: 'Universal — Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-Inflator-1.0.0.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/inflator-v1.0.0/StudioZIO-Inflator-1.0.0.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/inflator-v1.0.0',
    sha256:
      'e5366faba0a057941c8701ac1b91d9167e6c83519438d5e49573b5e4af9d31bb',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'One focused harmonic-enhancement stage: dial in Amount, trim gain going in and coming out, and compare instantly with Engaged.',
    detailsUrl: '/products/inflator/',
    /* The Windows installer, a separate release asset with its own tag. The
       values were read back from the published file (HTTP 200, bytes,
       SHA-256) on 2026-12-10, and scripts/verify_downloads.mjs re-reads them. */
    windows: Object.freeze({
      version: '1.0.0',
      platform: 'Windows 10 or later, 64-bit (x64)',
      formats: Object.freeze(['VST3', 'AAX', 'Standalone']),
      filename: 'StudioZIO-Inflator-1.0.0-Windows-x64.exe',
      downloadUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/inflator-v1.0.0-windows/StudioZIO-Inflator-1.0.0-Windows-x64.exe',
      releaseUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/inflator-v1.0.0-windows',
      sha256:
        '9593a5d53224bd967066b55f5d9fa74c57ed21ddc27da988b897f60f5a2e1383',
      signing: 'Authenticode signed'
    })
  }),
  /* The second hub-native single-module product, and it takes Inflator's shape
     exactly: a hub route for detailsUrl, no external origin, and the full set of
     release-artifact fields that scripts/verify_downloads.mjs reads. The surface
     it exposes is three controls and three meters; that is the product's shape,
     not an unfinished one. */
  Object.freeze({
    slug: 'maximizer',
    name: 'StudioZIO Maximizer',
    shortName: 'Maximizer',
    version: '1.0.3',
    platform: 'macOS',
    architecture: 'Universal — Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-Maximizer-1.0.3.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/maximizer-v1.0.3/StudioZIO-Maximizer-1.0.3.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/maximizer-v1.0.3',
    sha256:
      'cbe3f7c076e5fffe807be14d462ac208dfcebbbccbdf8753184b2a2a525ea63f',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'Adaptive limiting held to a strict final true-peak ceiling: set Input Gain and Ceiling, and read the cost on the meters.',
    detailsUrl: '/products/maximizer/'
  }),
  Object.freeze({
    slug: 'compressor',
    name: 'StudioZIO Compressor',
    shortName: 'Compressor',
    version: '1.0.0',
    platform: 'macOS',
    architecture: 'Universal — Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-Compressor-1.0.0.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/compressor-v1.0.0-clean-packaging-2026.09.16/StudioZIO-Compressor-1.0.0.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/compressor-v1.0.0-clean-packaging-2026.09.16',
    sha256:
      '4e179204c3ab05de2890f9f56040fbb26b6f0e8e4cc7311f07f0e8c7733e3649',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'Two compression modes behind one control: Adaptive for fast transparent work, Glue for slower cohesion, with the reduction on its own meter.',
    detailsUrl: '/products/compressor/',
    /* The Windows installer, a separate release asset with its own tag. The
       values were read back from the published file (HTTP 200, bytes,
       SHA-256) on 2026-12-10, and scripts/verify_downloads.mjs re-reads them. */
    windows: Object.freeze({
      version: '1.0.0',
      platform: 'Windows 10 or later, 64-bit (x64)',
      formats: Object.freeze(['VST3', 'AAX', 'Standalone']),
      filename: 'StudioZIO-Compressor-1.0.0-Windows-x64.exe',
      downloadUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/compressor-v1.0.0-windows/StudioZIO-Compressor-1.0.0-Windows-x64.exe',
      releaseUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/compressor-v1.0.0-windows',
      sha256:
        '86515462cf0823851346503b4d4db7b1bc965e33c192b24a7d9998dce4ff3474',
      signing: 'Authenticode signed'
    })
  }),
  Object.freeze({
    slug: 'de-esser',
    name: 'StudioZIO De-Esser',
    shortName: 'De-Esser',
    version: '1.0.0',
    platform: 'macOS',
    architecture: 'Universal \u2014 Apple Silicon and Intel',
    formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
    compactFormats: 'AU / VST3 / AAX / Standalone',
    filename: 'StudioZIO-De-Esser-1.0.0.pkg',
    downloadUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/deesser-v1.0.0/StudioZIO-De-Esser-1.0.0.pkg',
    releaseUrl:
      'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/deesser-v1.0.0',
    sha256:
      '1577b546739699bae459a1231af08ed3c53a248305c4ad0d61e4ee2de3c5a8b0',
    signing: 'Developer ID signed',
    notarization: 'Apple notarized',
    price: 'Free',
    availability: 'Available now',
    description:
      'Two de-essing modes behind one control: Natural for a dynamic bell that targets the sibilance, Control for split-band reduction above 5 kHz, with the gain reduction on its own meter.',
    detailsUrl: '/products/de-esser/',
    /* The Windows installer, a separate release asset with its own tag. The
       values were read back from the published file (HTTP 200, bytes,
       SHA-256) on 2026-12-10, and scripts/verify_downloads.mjs re-reads them. */
    windows: Object.freeze({
      version: '1.0.0',
      platform: 'Windows 10 or later, 64-bit (x64)',
      formats: Object.freeze(['VST3', 'AAX', 'Standalone']),
      filename: 'StudioZIO-De-Esser-1.0.0-Windows-x64.exe',
      downloadUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/deesser-v1.0.0-windows/StudioZIO-De-Esser-1.0.0-Windows-x64.exe',
      releaseUrl:
        'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/deesser-v1.0.0-windows',
      sha256:
        '16c0b07579edc0bf11913ad86e5dd18c8d050961ce6756edebeca23a7052cd0f',
      signing: 'Authenticode signed'
    })
  })
]);

export function getProduct(slug) {
  const product = catalogProducts.find((candidate) => candidate.slug === slug);
  if (!product) {
    throw new Error(`Unknown product slug: ${slug}`);
  }
  return product;
}

// Coming-soon products appear in Products and the homepage catalogue without
// changing the existing bundle.
export const sonavyr = Object.freeze({
  slug: 'sonavyr', name: 'StudioZIO Sonavyr', shortName: 'Sonavyr',
  /* Announced, not released: no version until there is a public download, and
     only the formats its own page names (Standalone is not announced there). */
  platform: 'macOS', architecture: 'Universal',
  formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX']),
  compactFormats: 'AU / VST3 / AAX',
  price: '$99 · 14-day free trial', availability: 'Coming soon',
  description: 'Two engines for vocal pitch correction: expressive Natural tuning and low-latency Synthetic hard tune.',
  detailsUrl: '/products/sonavyr/'
});
export const novyra = Object.freeze({
  slug: 'novyra', name: 'StudioZIO Novyra', shortName: 'Novyra',
  version: '1.0.0', platform: 'macOS',
  architecture: 'Universal — Apple Silicon and Intel',
  formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
  compactFormats: 'AU / VST3 / AAX / Standalone',
  /* Published through the releases repository like every other installer;
     values read back from the published asset (41,139,131 bytes) and checked
     again by `npm run verify:downloads`. */
  filename: 'StudioZIO-Novyra-1.0.0.pkg',
  downloadUrl:
    'https://github.com/StudioZIO/StudioZIO-Releases/releases/download/novyra-v1.0.0/StudioZIO-Novyra-1.0.0.pkg',
  releaseUrl:
    'https://github.com/StudioZIO/StudioZIO-Releases/releases/tag/novyra-v1.0.0',
  sha256:
    'de78dbb4cd9bd64971112b1d38224108c96b0ff0d8563176fdcd7c6678a67170',
  signing: 'Developer ID signed',
  notarization: 'Apple notarized',
  price: 'Free',
  availability: 'Available now',
  description: 'Dual-cycle collapse wavetable synthesizer: fuse two independent wavetables or analyzed audio takes into one living core with spectral collapse, anti-aliased filters, and studio FX.',
  detailsUrl: '/products/novyra/'
});
export const veyra = Object.freeze({
  slug: 'veyra', name: 'StudioZIO Veyra', shortName: 'Veyra',
  platform: 'macOS', architecture: 'Universal — Apple Silicon and Intel',
  formats: Object.freeze(['Audio Unit (AU)', 'VST3', 'AAX', 'Standalone']),
  compactFormats: 'AU / VST3 / AAX / Standalone',
  price: 'Planned price $99', availability: 'Coming soon',
  description: 'Wavetable, granular and sample synthesizer with three main oscillators and a ten-module effects rack.',
  detailsUrl: '/products/veyra/'
});
/* Display order of the catalogue (home page, /products/ and the products
   ItemList): newest release first, oldest last, so a new product never lands
   at the bottom. Dates are each product's first public release in
   StudioZIO-Releases (Tempo Delay: its own repository's 4.0.1 RC1); MixRack
   and Everything count from their 29 Sep 2026 launch. Coming-soon products,
   which have no release yet, lead the list, newest announcement first
   (owner's call, 7 Dec 2026). Only the order lives here; `products` keeps its own order for the
   bundle page. */
const CATALOG_ORDER = Object.freeze([
  'veyra',           // coming soon
  'sonavyr',         // coming soon
  'novyra',          // 2026-12-06
  'everything',      // 2026-09-29 launch
  'mixrack',         // 2026-09-29 launch
  'de-esser',        // 2026-09-16
  'compressor',      // 2026-09-15
  'maximizer',       // 2026-09-14
  'inflator',        // 2026-09-13
  'mastering-suite', // 2026-08-26
  'tempo-delay'      // 2026-08-07
]);
const allCatalogProducts = [...products, sonavyr, novyra, veyra];
if (allCatalogProducts.length !== CATALOG_ORDER.length) {
  throw new Error('CATALOG_ORDER must list every catalogue product exactly once');
}
export const catalogProducts = Object.freeze(
  CATALOG_ORDER.map((slug) => {
    const product = allCatalogProducts.find((candidate) => candidate.slug === slug);
    if (!product) throw new Error(`CATALOG_ORDER names an unknown product: ${slug}`);
    return product;
  })
);
