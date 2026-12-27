# StudioZIO Web

Official multi-product website for StudioZIO software.

The site is a static, Vercel-compatible presentation layer. Product binaries are distributed through versioned assets in the public [StudioZIO Releases](https://github.com/StudioZIO/StudioZIO-Releases/releases) repository and are never committed here.

## Development

```sh
npm install
npm run check
npm run dev
```

The production build is written to `dist/`.

The first-class product catalogue is `/products/`. It shares product cards and
metadata with the home page, appears in the shared navigation and sitemap, and
links to each product's authoritative site. `/products/mastering-suite/` keeps
its permanent redirect to the Mastering Suite site.

`npm run check` includes the built catalogue contract and regression probes for
missing pages, redirects, canonical/sitemap drift, hidden cards and inconsistent
structured data. Product versions and availability come from `src/catalog.mjs`;
MixRack has no asserted release date or download.

`npm run verify:downloads` is separate, and is not part of `check`. It
downloads whatever `downloadUrl` points at and hashes it, so the only thing
that can satisfy it is the real file. Every other check compares one part of
the source against another — `validate.mjs` pins the same URL and SHA that
`catalog.mjs` declares — which cannot catch a release re-cut under the same
version number: the old tag keeps answering 200, nothing 404s, and the site
publishes a checksum for a file nobody has. That happened with Mastering Suite
2.1.1, which shipped twice five days apart. CI runs this on every push and pull
request, so a stale checksum cannot reach `main`.

## Deploying

This repository is the canonical source for `https://www.studiozio.tech/`.
`studiozio.vercel.app` still resolves and 308s every path to the same path
on that domain, so links published before the move keep working.
The Vercel project `studiozio` builds it with `npm run build` and serves
`dist/`, as declared in `vercel.json`.

**Production is deployed by the Vercel Git integration, from `main`, and by
nothing else.** Every production deployment must name the commit it was built
from. Do not run `vercel deploy` — or any other manual publish — from a
workstation: it creates a production deployment with no branch and no commit,
which silently replaces a reviewed one and leaves no way to tell what is live.

So the deployment path is: branch → pull request → `npm run check` → merge into
`main` → Vercel builds and promotes automatically. To re-deploy without a
content change, use Redeploy on the latest `main` deployment in the Vercel
dashboard, which keeps the commit attached. If production ever shows a
deployment whose source is `vercel deploy` instead of a branch and commit, that
is the defect: promote a `main` deployment again so the live site is traceable.

The hub is one of five surfaces: the hub, the Mastering Suite, Tempo Delay
and MixRack sites, and the ZIO artist site. The rule and the
repository-to-project mapping for all of them are recorded in
`docs/CANONICAL-ARCHITECTURE.md` in the [TempoDelay](https://github.com/StudioZIO/TempoDelay) repository. A change here
does not authorize rebuilding or repointing another surface.

## Fonts and prerendering

`src/fonts/` holds each face split in two: `.core.woff2` has the characters the
pages normally use, `.ext.woff2` the rest, loaded only when a page needs one
(`unicode-range` in `src/styles.css`). The untouched originals are in
`src/fonts-full/` and are not deployed. `scripts/subset_fonts.py` regenerates
the split; it is a manual step, not part of the build. Fonts are cached as
immutable for a year, so a changed font needs a new filename.

`src/speculation-rules.json` lets supporting browsers prepare a page when a
visitor hovers over its link. `gtag.js` and `consent.js` wait for the page to
be opened, so a prepared page that is never visited is not counted.

`gtag.js` also requests Google's own script (about 196 KB), after the page has
been painted, so that it does not compete with the first screen on a phone.
`validate.mjs` fails if a page loads it directly.

## Sonavyr coming soon and interest counter

Sonavyr is announced, not released. Until it has a public download, its card
carries no version, notarization or Standalone label; `test_products.mjs`
checks this.

The homepage Instruments list and `/products/` share the Sonavyr product card,
which links to `/products/sonavyr/`. The standalone homepage spotlight and the
product page's expression-of-interest controls are removed. Purchases and trial
installers remain unavailable. The existing interest endpoint and records are
retained, but the product page no longer loads or calls the counter.

`api/interest.js` uses the official integration's server-only
`KV_REST_API_URL` and `KV_REST_API_TOKEN`. No credentials are built into static
assets. Missing configuration or database errors return 503, never a made-up
count. The production namespace is fixed; Preview namespaces are isolated by
branch and local development has its own namespace. There is no seed or
migration of preview votes into production.

Redis executes one atomic Lua script per successful request. Set membership
provides both deduplication and the aggregate, so concurrent retries cannot
increment a separate total twice. Limits are 180 requests/minute globally,
30 new browsers/minute, 12 requests/browser/minute, and 100,000 expressions
per offer. The signed, HttpOnly, Secure, SameSite cookie contains a random
browser token; Redis stores its hash, not IPs or fingerprints. Cookie deletion
and additional browsers can count again: this is not a unique-person metric.

`npm run check` includes endpoint validation tests. Set `REDIS_TEST_PORT` to a
disposable local Redis port for atomic concurrency integration tests. CI runs
the validation tests without a database service. Never point tests at the production database.
Product analytics require an explicit stored Accept choice and reuse the
existing Google tag; page views remain owned by that shared tag.
