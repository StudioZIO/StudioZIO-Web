// Hub card for Veyra: one screen, three engines. Illustrative drawing, not audio
// analysis. Geometry is rendered here so the card reads without JavaScript.
const W = 480;
const f = (n) => n.toFixed(1);

const wave = (t, morph) =>
  Math.sin(t * Math.PI * 4) * (1 - morph) +
  Math.sin(t * Math.PI * 10 + morph * 3) * 0.55 * morph +
  Math.sin(t * Math.PI * 18) * 0.2 * morph;

const frames = Array.from({ length: 14 }, (_, i) => {
  const depth = i / 13;
  const points = Array.from({ length: 81 }, (_, n) => {
    const t = n / 80;
    const envelope = Math.sin(t * Math.PI);
    return `${f(40 + depth * 90 + t * 310)},${f(178 - depth * 112 - wave(t, depth) * envelope * 26)}`;
  });
  return `<polyline class="vi-frame${i === 4 ? ' is-lit' : ''}" data-vi-frame points="${points.join(' ')}"/>`;
}).join('');

const amplitude = (i) => 6 + Math.abs(Math.sin(i * 0.31) * Math.cos(i * 0.113)) * 64;
const bars = (cls) => Array.from({ length: 80 }, (_, i) =>
  `<rect class="${cls}" x="${40 + i * 5}" y="${f(105 - amplitude(i) / 2)}" width="2.4" height="${f(amplitude(i))}"/>`).join('');

const grains = Array.from({ length: 46 }, (_, i) =>
  `<circle class="vi-grain" data-vi-grain cx="${f(200 + ((i * 37) % 90) - 45)}" cy="${f(105 + ((i * 53) % 120) - 60)}" r="${f(1.4 + (i % 4) * 0.6)}"/>`).join('');

export const VEYRA_ENGINES = Object.freeze([
  ['wavetable', 'Wavetable'], ['granular', 'Granular'], ['sample', 'Sample']
]);

export function veyraEngineIcon() {
  const buttons = VEYRA_ENGINES.map(([id, name], i) =>
    `<button type="button" class="vi-tab" data-vi-tab="${id}" aria-pressed="${i === 0}">${name}</button>`).join('');
  return `<div class="vi" data-vi>
      <svg class="vi-screen" viewBox="0 0 ${W} 210" role="img" aria-label="Animated illustration of Veyra's wavetable, granular and sample engines.">
        <g class="vi-layer is-active" data-vi-layer="wavetable">${frames}
          <path class="vi-mod-track" d="M452 66 V178"/><circle class="vi-mod-dot" data-vi-mod cx="452" cy="144" r="5"/>
        </g>
        <g class="vi-layer" data-vi-layer="granular">${bars('vi-bar vi-bar--dim')}
          <rect class="vi-window" data-vi-window x="152" y="32" width="96" height="146" rx="3"/>${grains}
        </g>
        <g class="vi-layer" data-vi-layer="sample">${bars('vi-bar')}
          <path class="vi-loop" d="M120 28 V182 M340 28 V182"/><path class="vi-head" data-vi-head d="M120 28 V182"/>
        </g>
      </svg>
      <div class="vi-tabs" role="group" aria-label="Veyra engine">${buttons}</div>
    </div>`;
}
