// Animated Novyra Dual-Cycle Collapse icon (inspired by Novyra's 3D Collapse Stage
// and glowing N-cycle mark, built in StudioZIO's hairline instrument visual language).
// Zero inline styles — strict CSP `style-src 'self'` compliant.

const fmt = (n) => Number(n.toFixed(1));

function sampleWavePath(fn, x0, x1, yMid, amp, steps = 48) {
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = yMid - fn(t) * amp;
    d += `${i === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)} `;
  }
  return d.trim();
}

function sourceA(t) {
  return 0.68 * Math.sin(Math.PI * 2 * t) + 0.24 * Math.sin(Math.PI * 4 * t + 0.5) + 0.08 * Math.sin(Math.PI * 6 * t);
}

function sourceB(t) {
  return 0.62 * Math.sin(Math.PI * 2 * t + 1.15) - 0.28 * Math.sin(Math.PI * 4 * t - 0.3) + 0.10 * Math.cos(Math.PI * 6 * t);
}

function fusedN(t) {
  // Signature Novyra N-cycle: rising peak at ~0.30, sharp descending diagonal, valley at ~0.68, settling right
  const env = Math.sin(Math.PI * t);
  const peak = Math.exp(-Math.pow((t - 0.30) / 0.145, 2));
  const valley = -Math.exp(-Math.pow((t - 0.68) / 0.145, 2));
  const tail = 0.22 * Math.exp(-Math.pow((t - 0.90) / 0.10, 2));
  const lead = -0.18 * Math.exp(-Math.pow((t - 0.10) / 0.10, 2));
  return (peak + valley + tail + lead) * (0.82 + 0.18 * env);
}

export function novyraCollapseIcon({ variant = 'card', idPrefix = 'nv' } = {}) {
  const isHero = variant === 'hero';
  const gradCore = `${idPrefix}-core-grad`;
  const gradArc = `${idPrefix}-arc-grad`;
  const gradGlow = `${idPrefix}-glow-grad`;
  const gridPat = `${idPrefix}-grid`;

  // Static fallback geometry at Collapse = 50% (clean still frame for SSR & reduced motion)
  const c0 = 0.5;
  const x0 = 36;
  const x1 = 184;
  const yMid = 110;
  const sep = (1 - c0) * 26;
  const dA = sampleWavePath((t) => sourceA(t) * (1 - 0.35 * c0) + fusedN(t) * (0.35 * c0), x0, x1, yMid - sep, 22);
  const dB = sampleWavePath((t) => sourceB(t) * (1 - 0.35 * c0) + fusedN(t) * (0.35 * c0), x0, x1, yMid + sep, 22);
  const ribbons = [0.2, 0.35, 0.5, 0.65, 0.8].map((u, idx) => {
    const yOff = (u - 0.5) * 2 * sep * 0.9;
    const d = sampleWavePath(
      (t) => ((1 - u) * sourceA(t) + u * sourceB(t)) * (1 - c0) + fusedN(t) * c0,
      x0,
      x1,
      yMid + yOff,
      24 + c0 * 14
    );
    return `<path class="nv-ribbon" data-ribbon="${idx}" d="${d}"/>`;
  }).join('');
  const dCore = sampleWavePath((t) => 0.35 * (sourceA(t) + sourceB(t)) * 0.5 + 0.65 * fusedN(t), x0, x1, yMid, 36);

  // Outer Collapse knob arc (270 deg sweep, radius 92, circumference ~578.05, 270 deg = 433.54)
  return `<div class="nv-icon-panel${isHero ? ' nv-icon-panel--hero' : ''}" data-novyra-icon="${variant}">
    <svg class="nv-icon-svg" viewBox="0 0 220 220" role="img" aria-label="Animated Novyra dual-cycle collapse icon: Source A in cyan and Source B in lavender converge through layered harmonic ribbons into one central fused waveform.">
      <defs>
        <pattern id="${gridPat}" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="0.85" class="nv-dot"/>
        </pattern>
        <linearGradient id="${gradCore}" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stop-color="#4ec8ff"/>
          <stop offset="50%" stop-color="#dcf8fd"/>
          <stop offset="100%" stop-color="#b4aafd"/>
        </linearGradient>
        <linearGradient id="${gradArc}" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#4ec8ff"/>
          <stop offset="55%" stop-color="#75d8ee"/>
          <stop offset="100%" stop-color="#b4aafd"/>
        </linearGradient>
        <radialGradient id="${gradGlow}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#66d3e8" stop-opacity="0.16"/>
          <stop offset="65%" stop-color="#b4aafd" stop-opacity="0.05"/>
          <stop offset="100%" stop-color="#0b1013" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <rect class="nv-tile" x="10" y="10" width="200" height="200" rx="44"/>
      <rect class="nv-tile-grid" x="18" y="18" width="184" height="184" rx="38" fill="url(#${gridPat})"/>
      <circle class="nv-aura" cx="110" cy="110" r="82" fill="url(#${gradGlow})"/>

      <line class="nv-axis" x1="32" y1="110" x2="188" y2="110"/>
      <circle class="nv-ring-track" cx="110" cy="110" r="84" pathLength="100"/>
      <circle class="nv-ring-fill" data-nv="ring" cx="110" cy="110" r="84" pathLength="100" stroke="url(#${gradArc})" stroke-dasharray="37.5 100"/>

      <g class="nv-ribbons">${ribbons}</g>
      <path class="nv-wave nv-wave--a" data-nv="waveA" d="${dA}"/>
      <path class="nv-wave nv-wave--b" data-nv="waveB" d="${dB}"/>
      <path class="nv-core-bloom" data-nv="coreBloom" d="${dCore}" stroke="url(#${gradCore})"/>
      <path class="nv-core" data-nv="core" d="${dCore}" stroke="url(#${gradCore})"/>

      <circle class="nv-node nv-node--a" data-nv="nodeA" cx="36" cy="97" r="3.2"/>
      <circle class="nv-node nv-node--b" data-nv="nodeB" cx="184" cy="123" r="3.2"/>

      <text class="nv-tag nv-tag--a" x="34" y="42">A</text>
      <text class="nv-tag nv-tag--b" x="186" y="42" text-anchor="end">B</text>
      <text class="nv-readout" data-nv="readout" x="110" y="186" text-anchor="middle">COLLAPSE 50%</text>
    </svg>
    <button class="nv-toggle" type="button" aria-label="Pause animation" aria-pressed="false">
      <span aria-hidden="true">Ⅱ</span>
    </button>
  </div>`;
}
