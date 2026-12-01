// Live animation driver for Novyra's Dual-Cycle Collapse icon & interactive
// Collapse hero control. Uses SVG geometry attributes only (zero inline styles).

function sampleWave(fn, x0, x1, yMid, amp, steps = 48) {
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = yMid - fn(t) * amp;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d.trim();
}

function sourceA(t, ph) {
  return 0.66 * Math.sin(Math.PI * 2 * t + ph)
    + 0.24 * Math.sin(Math.PI * 4 * t + 0.5 - ph * 0.7)
    + 0.08 * Math.sin(Math.PI * 6 * t + ph * 0.4);
}

function sourceB(t, ph) {
  return 0.62 * Math.sin(Math.PI * 2 * t + 1.2 - ph * 1.15)
    - 0.27 * Math.sin(Math.PI * 4 * t - 0.3 + ph * 0.6)
    + 0.10 * Math.cos(Math.PI * 6 * t - ph * 0.5);
}

function fusedN(t, ph) {
  const breathe = 0.06 * Math.sin(Math.PI * 2 * t + ph * 0.6);
  const env = Math.sin(Math.PI * t);
  const peak = Math.exp(-Math.pow((t - 0.30) / 0.145, 2));
  const valley = -Math.exp(-Math.pow((t - 0.68) / 0.145, 2));
  const tail = 0.22 * Math.exp(-Math.pow((t - 0.90) / 0.10, 2));
  const lead = -0.18 * Math.exp(-Math.pow((t - 0.10) / 0.10, 2));
  return (peak + valley + tail + lead + breathe) * (0.82 + 0.18 * env);
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('[data-novyra-icon]').forEach((panel) => {
  const waveA = panel.querySelector('[data-nv="waveA"]');
  const waveB = panel.querySelector('[data-nv="waveB"]');
  const core = panel.querySelector('[data-nv="core"]');
  const coreBloom = panel.querySelector('[data-nv="coreBloom"]');
  const ring = panel.querySelector('[data-nv="ring"]');
  const nodeA = panel.querySelector('[data-nv="nodeA"]');
  const nodeB = panel.querySelector('[data-nv="nodeB"]');
  const readout = panel.querySelector('[data-nv="readout"]');
  const ribbons = [...panel.querySelectorAll('.nv-ribbon')];
  const button = panel.querySelector('.nv-toggle');

  // Optional external interactive slider on /products/novyra/
  const slider = panel.closest('.nv-hero-stage')?.querySelector('[data-nv-slider]') || null;
  const sliderVal = panel.closest('.nv-hero-stage')?.querySelector('[data-nv-slider-val]') || null;

  let paused = false;
  let manualCollapse = null;
  let tSec = 0.75; // starts smoothly near 50% collapse
  let lastTs = 0;

  const paint = (c, ph) => {
    const x0 = 36;
    const x1 = 184;
    const yMid = 110;
    const smoothC = c * c * (3 - 2 * c);
    const sep = (1 - smoothC) * 28;
    const dualAmp = 21 * (1 - 0.28 * smoothC);
    const coreAmp = 26 + 18 * smoothC;

    const dA = sampleWave(
      (t) => sourceA(t, ph) * (1 - 0.45 * smoothC) + fusedN(t, ph) * (0.45 * smoothC),
      x0, x1, yMid - sep, dualAmp
    );
    const dB = sampleWave(
      (t) => sourceB(t, ph) * (1 - 0.45 * smoothC) + fusedN(t, ph) * (0.45 * smoothC),
      x0, x1, yMid + sep, dualAmp
    );
    const dCore = sampleWave(
      (t) => (0.5 * (sourceA(t, ph) + sourceB(t, ph))) * (1 - smoothC) + fusedN(t, ph) * smoothC,
      x0, x1, yMid, coreAmp
    );

    if (waveA) {
      waveA.setAttribute('d', dA);
      waveA.setAttribute('opacity', (0.95 - 0.58 * smoothC).toFixed(2));
    }
    if (waveB) {
      waveB.setAttribute('d', dB);
      waveB.setAttribute('opacity', (0.95 - 0.58 * smoothC).toFixed(2));
    }
    if (core) {
      core.setAttribute('d', dCore);
      core.setAttribute('opacity', (0.38 + 0.62 * smoothC).toFixed(2));
    }
    if (coreBloom) {
      coreBloom.setAttribute('d', dCore);
      coreBloom.setAttribute('opacity', (0.08 + 0.22 * smoothC).toFixed(2));
    }
    if (ring) {
      ring.setAttribute('stroke-dasharray', `${(75 * c).toFixed(2)} 100`);
    }
    if (nodeA) {
      const yA = (yMid - sep) - (sourceA(0, ph) * (1 - 0.45 * smoothC) + fusedN(0, ph) * (0.45 * smoothC)) * dualAmp;
      nodeA.setAttribute('cy', yA.toFixed(1));
      nodeA.setAttribute('opacity', (0.92 - 0.35 * smoothC).toFixed(2));
    }
    if (nodeB) {
      const yB = (yMid + sep) - (sourceB(1, ph) * (1 - 0.45 * smoothC) + fusedN(1, ph) * (0.45 * smoothC)) * dualAmp;
      nodeB.setAttribute('cy', yB.toFixed(1));
      nodeB.setAttribute('opacity', (0.92 - 0.35 * smoothC).toFixed(2));
    }
    const nRib = ribbons.length;
    ribbons.forEach((el, idx) => {
      const u = (idx + 1) / (nRib + 1);
      const yOff = (u - 0.5) * 2 * sep * 0.92;
      const d = sampleWave(
        (t) => ((1 - u) * sourceA(t, ph) + u * sourceB(t, ph)) * (1 - smoothC) + fusedN(t, ph) * smoothC,
        x0, x1, yMid + yOff, 22 + smoothC * 16, 32
      );
      el.setAttribute('d', d);
      el.setAttribute('opacity', (0.14 + 0.22 * Math.sin(Math.PI * c)).toFixed(2));
    });
    const pct = Math.round(c * 100);
    if (readout) readout.textContent = `COLLAPSE ${pct}%`;
    if (slider && manualCollapse === null) slider.value = String(pct);
    if (sliderVal) sliderVal.textContent = `${pct}%`;
  };

  const syncButton = () => {
    if (!button) return;
    button.disabled = reduced.matches;
    button.setAttribute(
      'aria-label',
      reduced.matches
        ? 'Static illustration · reduced motion'
        : paused
          ? 'Resume animation'
          : 'Pause animation'
    );
    button.setAttribute('aria-pressed', String(paused));
    const glyph = button.querySelector('span');
    if (glyph) glyph.textContent = paused ? '▶' : 'Ⅱ';
  };

  if (button) {
    button.addEventListener('click', () => {
      paused = !paused;
      if (!paused) manualCollapse = null;
      syncButton();
    });
  }

  if (slider) {
    slider.addEventListener('input', () => {
      manualCollapse = Number(slider.value) / 100;
      paint(manualCollapse, tSec * 1.4);
    });
  }

  reduced.addEventListener('change', () => {
    syncButton();
    if (reduced.matches) paint(0.5, 0);
  });

  syncButton();
  paint(0.5, 0);

  const tick = (ts) => {
    if (lastTs) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      if (!reduced.matches && !paused && !document.hidden) {
        tSec += dt;
        const c = manualCollapse !== null ? manualCollapse : 0.5 - 0.5 * Math.cos(tSec * 0.95);
        paint(c, tSec * 1.45);
      }
    }
    lastTs = ts;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
