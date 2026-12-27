import { veyraSkinSwitcher } from './veyra-skins.mjs';

// Every claim here comes from the Veyra fact sheet (implemented or owner-decided
// items only). Unverified kit claims are deliberately left out.
const chips = (items) => items.map((item) => `<span class="chip">${item}</span>`).join('');

const shot = (file, alt, caption) => `
        <figure class="vy-figure">
          <img src="/assets/media/${file}.webp" srcset="/assets/media/${file}-640.webp 640w, /assets/media/${file}-1024.webp 1024w, /assets/media/${file}.webp 1600w" sizes="(min-width: 960px) 528px, calc(100vw - 3rem)" width="1600" height="1110" loading="lazy" decoding="async" alt="${alt}">
          <figcaption class="caption">${caption}</figcaption>
        </figure>`;

const card = (eyebrow, title, body) => `
      <article class="panel-card">
        <span class="eyebrow">${eyebrow}</span>
        <h3>${title}</h3>
        <p>${body}</p>
      </article>`;

export function veyraContent(newsletter = '') {
  return `
<section class="hero tech-grid">
  <div class="shell rise">
    <p class="eyebrow">StudioZIO · Wavetable · Granular · Sample Synthesizer</p>
    <h1>Veyra</h1>
    <p class="vy-soon">Coming soon</p>
    <p class="vy-price">Planned price <strong>$99</strong></p>
    <p class="intro">Three main oscillators, each switchable between wavetable, granular and sample engines, with a sub oscillator, noise, two filters and a ten-module effects rack.</p>
    <div class="hero-actions">
      <a href="#engine" class="btn btn-primary">Explore the engine</a>
      <a href="#packs" class="btn">Skins &amp; preset packs</a>
      ${chips(['macOS 11.0 or later', 'Universal', 'AU · VST3 · AAX · Standalone'])}
    </div>
    ${veyraSkinSwitcher({ width: 1600, height: 1110 })}
    <p class="caption">Rendered from the current development interface with placeholder values; it may change before release.</p>
  </div>
</section>

<section class="section rise rise-1" id="engine">
  <div class="shell">
    <p class="eyebrow">Engine</p>
    <h2>Three sources, three ways each.</h2>
    <div class="engine-grid rise rise-2">${card('01 / Sources', 'Oscillators A, B and C', 'Each slot runs as a wavetable, granular or sample engine, alongside a sub oscillator and a noise source. Up to 16 unison voices per oscillator. Granular windows: Hann, Triangle, Tukey and Rect.')}${card('02 / Filters', 'Two main filters', 'Route them in series or parallel, with a separate filter available in the effects rack.')}${card('03 / Modulation', '8 LFOs, 8 macros', 'AHDSR envelopes and a modulation matrix with up to 32 routes, each with its own curve. LFOs offer steps, delay, rise, smoothing and random modes.')}${card('04 / Effects', 'Ten modules, your order', 'Drive, Chorus, Flanger, Phaser, FX Filter, Delay, Reverb, EQ, Compressor and Multiband, reordered by drag and drop.')}${card('05 / Playing', 'Poly, mono, legato', 'Glide modes, mono return and adjustable pitch-bend ranges.')}
    </div>
    <div class="vy-gallery">${shot('veyra-mod-matrix', 'Veyra modulation matrix page.', 'Modulation matrix.')}${shot('veyra-effects', 'Veyra effects page with the ten-module chain.', 'Effects rack.')}${shot('veyra-global', 'Veyra global settings page.', 'Global page.')}
    </div>
  </div>
</section>

<section class="section rise rise-1" id="packs">
  <div class="shell">
    <p class="eyebrow">Skins &amp; preset packs</p>
    <h2>Graphite included, 2 additional handcrafted skins.</h2>
    <p class="intro">Graphite is the original Veyra look. Porcelain and Walnut are optional, planned at $30 each.</p>
    <div class="engine-grid">${card('Planned price $20', 'Signature Expansion Vol. 2', '40 presets and 13 original wavetables for club, melodic electronic and cinematic work: progressive plucks and chords, neuro and mid-bass growls, Reese, acid and FM basses, festival and vocal leads, and morphing pads.')}${card('Planned price $20', 'Psychedelic Expansion Vol. 3', '40 presets and 14 new wavetables: tape organs, morphing pads, analog-hybrid brass, fuzz basses and motorik arps. Names include Melting Cassette Piano, Rotary Psyche Organ, Reverse Tape Swell and Cosmic Alien Radio.')}${card('In preparation', 'Factory bank', 'A built-in factory bank across bass, lead, pluck, chord, keys, pad, sequence, FX and drum categories.')}
    </div>
  </div>
</section>

<section class="section rise rise-1" id="specs">
  <div class="shell">
    <p class="eyebrow">Planned specifications</p>
    <h2>Coming soon for macOS.</h2>
    <dl class="spec-grid">
      <div><dt>Platform</dt><dd>macOS 11.0 or later, Universal for Apple Silicon and Intel.</dd></div>
      <div><dt>Formats</dt><dd>Audio Unit (AU), VST3, AAX and Standalone.</dd></div>
      <div><dt>Planned price</dt><dd>Veyra $99. Expansion packs $20 each. Porcelain and Walnut skins $30 each.</dd></div>
    </dl>
    ${newsletter}
  </div>
</section>`;
}
