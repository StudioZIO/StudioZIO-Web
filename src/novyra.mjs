import { novyraCollapseIcon } from './novyra-icon.mjs';
import { novyra } from './catalog.mjs';
import { windowsDownloadButton } from './windows-download.mjs';

export function novyraContent(newsletter = '') {
  return `
<section class="hero tech-grid">
  <div class="shell rise">
    <p class="eyebrow">StudioZIO · v1.0.0 · Dual-Cycle Wavetable Synthesizer</p>
    <h1>Novyra</h1>
    <p class="lede">Two independent cycles, collapsed into one living core.</p>
    <p class="intro">Fuse two band-limited wavetables or analyzed audio takes through a phase-continuous collapse engine, with real-time spectral resynthesis, anti-aliased filters, and a five-stage studio FX rack.</p>
    <div class="hero-actions">
      <a href="#architecture" class="btn btn-primary">Explore the engine</a>
      <a href="#get" class="btn">Get Novyra 1.0.0</a>
      <span class="chip chip--flag"><span class="dot" aria-hidden="true"></span>macOS 11+ Universal</span>
      <span class="chip">AU · VST3 · AAX · Standalone</span>
    </div>

    <div class="nv-hero-stage panel-float">
      <div class="nv-hero-bar">
        <span>NOVYRA / DUAL-CYCLE COLLAPSE</span>
        <span>SOURCE A (CYAN) + SOURCE B (LAVENDER) → FUSED CORE</span>
      </div>
      <div class="nv-hero-grid">
        <div class="nv-hero-icon-col">
          ${novyraCollapseIcon({ variant: 'hero', idPrefix: 'nvh' })}
          <div class="nv-slider-wrap">
            <label class="nv-slider-label" for="nv-collapse-slider">
              <span>Live collapse</span>
              <span class="nv-slider-val" data-nv-slider-val>50%</span>
            </label>
            <input id="nv-collapse-slider" class="nv-slider" type="range" min="0" max="100" value="50" data-nv-slider aria-label="Interactive collapse amount">
          </div>
        </div>
        <figure class="nv-ui-figure">
          <img class="nv-ui-shot" src="/assets/media/novyra-ui.webp"
            srcset="/assets/media/novyra-ui-640.webp 640w, /assets/media/novyra-ui-1024.webp 1024w, /assets/media/novyra-ui.webp 1440w"
            sizes="(min-width: 900px) 680px, calc(100vw - 3rem)"
            width="1440" height="998" decoding="async" fetchpriority="high"
            alt="The StudioZIO Novyra synthesizer window showing Source A in cyan, Source B in lavender, the center 3D Dual-Cycle Collapse stage, filter, dual envelopes, LFO and modulation matrix, four performance macros, and keyboard.">
          <figcaption class="caption">StudioZIO Novyra interface — Source A, Source B, and the 3D real-output collapse stage.</figcaption>
        </figure>
      </div>
    </div>
  </div>
</section>

<section class="section rise rise-1" id="architecture">
  <div class="shell">
    <p class="eyebrow">Visible signal flow</p>
    <h2>Four stages, one continuous phase.</h2>
    <div class="engine-grid rise rise-2">
      <article class="panel-card">
        <span class="eyebrow">01 / Dual-Cycle Collapse</span>
        <h3>Two sources fused without phase cuts.</h3>
        <p>Load factory wavetables, edit 64-frame tables in the built-in Wavetable Editor, or drop your own WAV takes for automatic pitch-tracked cycle analysis. A continuous unwrapped midpoint phase accumulator keeps octave splits, detuned intervals, and live Collapse sweeps completely free of branch-cut clicks.</p>
        <p class="caption">25-level band-limited mipmaps · real-time cross-PM and geometry warp.</p>
      </article>
      <article class="panel-card">
        <span class="eyebrow">02 / Spectral Collapse</span>
        <h3>Harmonic resynthesis tied to the core.</h3>
        <p>Reshape the fused cycle in the frequency domain with Stretch, Inharmonic, and RMS-preserving Formant modes. Voice-shared spectral tables keep polyphonic unison efficient while crossfading smoothly as you sweep position or macros.</p>
        <p class="caption">Zero extra cost when bypassed · click-free 32-sample crossfades on table updates.</p>
      </article>
      <article class="panel-card">
        <span class="eyebrow">03 / Unison Drift &amp; Filters</span>
        <h3>Anti-aliased at 1×, 2×, 4×, or 8×.</h3>
        <p>Stack up to 16 unison lanes with ENG13 analog drift, Linear or Alternate pan laws, and optional center-lane locking. Route into LP/HP/BP, Ladder 24, Formant, Comb, or Phaser filters accelerated with ARM64 SIMD and selectable live oversampling.</p>
        <p class="caption">Constant 104-sample reported latency at 48 kHz across every oversampling mode.</p>
      </article>
      <article class="panel-card">
        <span class="eyebrow">04 / Modulation &amp; Studio FX</span>
        <h3>Built to play like one instrument.</h3>
        <p>Assign four live performance macros and VIA depth scaling across the modulation matrix, drive rhythmic motion with host tempo-synced Step and Custom LFOs, and finish the sound through oversampled Drive, 4-voice Chorus, Ping-Pong Delay, 16-line DenseRoom Reverb, and 3-band EQ.</p>
        <p class="caption">58 gain-staged factory presets included · lossless user preset saving.</p>
      </article>
    </div>
  </div>
</section>

<section class="section rise rise-1" id="specs">
  <div class="shell">
    <p class="eyebrow">Technical specifications</p>
    <h2>What Novyra 1.0.0 ships with.</h2>
    <dl class="spec-grid">
      <div>
        <dt>Platform</dt>
        <dd>macOS 11.0 (Big Sur) or later — Universal Binary for Apple Silicon (arm64) and Intel (x86_64).</dd>
      </div>
      <div>
        <dt>Formats</dt>
        <dd>Audio Unit (AU), VST3, AAX (PACE-signed for Pro Tools), and Standalone application in one Developer ID signed and Apple notarized installer.</dd>
      </div>
      <div>
        <dt>Oversampling &amp; PDC</dt>
        <dd>Live-switchable 1×, 2×, 4×, and 8× oversampling with constant 104-sample latency alignment at 48 kHz so parallel layers never drift.</dd>
      </div>
      <div>
        <dt>Oscillator &amp; Editor</dt>
        <dd>Dual-cycle A/B wavetable and analyzed-audio engine, 64-frame built-in Wavetable Editor, and Spectral Collapse (Stretch, Inharmonic, Formant).</dd>
      </div>
      <div>
        <dt>Presets &amp; Modulation</dt>
        <dd>58 factory presets across bass, leads, plucks, pads, and cinematic impacts, plus custom user presets, 4 Macros, VIA matrix, and tempo-synced Step/Custom LFOs.</dd>
      </div>
      <div>
        <dt>Audio-thread safety</dt>
        <dd>Zero audio-thread allocations, atomic A/B asset publication on project load, and host-accurate PPQ LFO tracking across MIDI-split blocks.</dd>
      </div>
    </dl>
  </div>
</section>

<section class="section rise rise-1" id="get">
  <div class="shell">
    <p class="eyebrow">Version 1.0.0</p>
    <h2>Get Novyra 1.0.0 for macOS.</h2>
    <div class="nv-beta-grid">
      <article class="panel-card">
        <h3>Novyra ${novyra.version} for macOS</h3>
        <p>Novyra ${novyra.version} is packaged as a signed, notarized Universal macOS installer carrying AU, VST3, PACE-signed AAX, and Standalone, ready for real sessions in Logic Pro, Ableton Live, Pro Tools, Cubase, FL Studio, and REAPER.</p>
        <p>Free download: no account, no iLok, no email registration.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${novyra.downloadUrl}"
            data-event="download_click" data-ev-product="novyra" data-ev-version="${novyra.version}">Download for macOS</a>
          ${windowsDownloadButton(novyra)}
          <a href="/products/" class="btn">Back to Products</a>
        </div>
        <dl class="spec-grid mt-md">
          <div><dt>Installer</dt><dd><code>${novyra.filename}</code></dd></div>
          <div><dt>SHA-256</dt><dd class="sha">${novyra.sha256}</dd></div>
        </dl>
      </article>
      <article class="panel-card">
        <h3>System requirements</h3>
        <ul class="nv-req-list">
          <li><strong>Operating system:</strong> macOS 11.0 (Big Sur) or later</li>
          <li><strong>Architecture:</strong> Universal Binary — native Apple Silicon (arm64) and Intel (x86_64)</li>
          <li><strong>Formats:</strong> AU (<code>aumu Nvra Szio</code>), VST3, AAX (PACE-signed), Standalone</li>
          <li><strong>Installer:</strong> Developer ID signed &amp; Apple notarized <code>.pkg</code> with dedicated uninstaller</li>
          <li><strong>User presets:</strong> Saved locally in <code>~/Library/Audio/Presets/StudioZIO/Novyra</code></li>
        </ul>
      </article>
    </div>
    ${newsletter}
  </div>
</section>

<section class="section rise rise-1" id="faq">
  <div class="shell">
    <p class="eyebrow">Questions</p>
    <h2>Before you install.</h2>
    <div class="faq">
      <details>
        <summary>Which systems does Novyra 1.0.0 support?</summary>
        <p>Novyra 1.0.0 is available for macOS 11.0 (Big Sur) and later as a native Universal Binary for Apple Silicon and Intel Macs.</p>
      </details>
      <details>
        <summary>What makes Dual-Cycle Collapse different from a standard wavetable crossfade?</summary>
        <p>Instead of simply crossfading two independent oscillators, Novyra couples Source A and Source B in phase and geometry, smoothly merging them into a fused core cycle with cross-phase modulation, optional Spectral Collapse resynthesis, and a continuous midpoint phase accumulator that prevents phase-cut clicks even on octave splits.</p>
      </details>
      <details>
        <summary>Does changing oversampling during playback shift DAW timing?</summary>
        <p>No. Novyra aligns the 1× path to the same fixed output latency as 2×, 4×, and 8× (104 samples at 48 kHz), so switching oversampling mid-session keeps parallel layers phase-aligned with DAW delay compensation.</p>
      </details>
      <details>
        <summary>Does the AAX version load in Pro Tools?</summary>
        <p>Yes. The AAX plug-in inside the macOS installer is signed with PACE tools alongside Apple Developer ID signing and notarization, and installs directly to <code>/Library/Application Support/Avid/Audio/Plug-Ins/</code>.</p>
      </details>
    </div>
  </div>
</section>`;
}
