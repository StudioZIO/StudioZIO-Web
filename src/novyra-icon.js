// Live animation driver for Novyra's Dual-Cycle Collapse icon & interactive
// Collapse hero control. Uses SVG geometry attributes only (zero inline styles).

const STEPS = 48;
const X0 = 36;
const X1 = 184;
const Y_MID = 110;

const X_STR = new Array(STEPS + 1);
const T2 = new Float64Array(STEPS + 1);
const T4 = new Float64Array(STEPS + 1);
const T6 = new Float64Array(STEPS + 1);
const FUSED_BASE = new Float64Array(STEPS + 1);
const FUSED_ENV = new Float64Array(STEPS + 1);

for (let i = 0; i <= STEPS; i += 1) {
  const t = i / STEPS;
  X_STR[i] = (X0 + (X1 - X0) * t).toFixed(1);
  T2[i] = Math.PI * 2 * t;
  T4[i] = Math.PI * 4 * t;
  T6[i] = Math.PI * 6 * t;
  const peak = Math.exp(-Math.pow((t - 0.30) / 0.145, 2));
  const valley = -Math.exp(-Math.pow((t - 0.68) / 0.145, 2));
  const tail = 0.22 * Math.exp(-Math.pow((t - 0.90) / 0.10, 2));
  const lead = -0.18 * Math.exp(-Math.pow((t - 0.10) / 0.10, 2));
  FUSED_BASE[i] = peak + valley + tail + lead;
  FUSED_ENV[i] = 0.82 + 0.18 * Math.sin(Math.PI * t);
}

const aBuf = new Float64Array(STEPS + 1);
const bBuf = new Float64Array(STEPS + 1);
const fBuf = new Float64Array(STEPS + 1);

function fillCurves(ph) {
  const phA2 = 0.5 - ph * 0.7;
  const phA3 = ph * 0.4;
  const phB1 = 1.2 - ph * 1.15;
  const phB2 = -0.3 + ph * 0.6;
  const phB3 = -ph * 0.5;
  const phF = ph * 0.6;
  for (let i = 0; i <= STEPS; i += 1) {
    const t2 = T2[i];
    const t4 = T4[i];
    const t6 = T6[i];
    aBuf[i] = 0.66 * Math.sin(t2 + ph)
      + 0.24 * Math.sin(t4 + phA2)
      + 0.08 * Math.sin(t6 + phA3);
    bBuf[i] = 0.62 * Math.sin(t2 + phB1)
      - 0.27 * Math.sin(t4 + phB2)
      + 0.10 * Math.cos(t6 + phB3);
    fBuf[i] = (FUSED_BASE[i] + 0.06 * Math.sin(t2 + phF)) * FUSED_ENV[i];
  }
}

function buildPath(yMid, amp, wA, wB, wF, stride) {
  let d = '';
  for (let i = 0; i <= STEPS; i += stride) {
    const val = wA * aBuf[i] + wB * bBuf[i] + wF * fBuf[i];
    const y = yMid - val * amp;
    d += (i === 0 ? 'M' : 'L') + X_STR[i] + ' ' + y.toFixed(1) + ' ';
  }
  return d.trim();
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
  let visible = !('IntersectionObserver' in window);
  let manualCollapse = null;
  let tSec = 0.75; // starts smoothly near 50% collapse
  let lastTs = 0;
  let rafId = 0;
  let lastPct = -1;

  const paint = (c, ph) => {
    fillCurves(ph);
    const smoothC = c * c * (3 - 2 * c);
    const sep = (1 - smoothC) * 28;
    const dualAmp = 21 * (1 - 0.28 * smoothC);
    const coreAmp = 26 + 18 * smoothC;
    const dualW = 1 - 0.45 * smoothC;
    const dualF = 0.45 * smoothC;

    const dA = buildPath(Y_MID - sep, dualAmp, dualW, 0, dualF, 1);
    const dB = buildPath(Y_MID + sep, dualAmp, 0, dualW, dualF, 1);
    const dCore = buildPath(Y_MID, coreAmp, 0.5 * (1 - smoothC), 0.5 * (1 - smoothC), smoothC, 1);
    const dualOp = (0.95 - 0.58 * smoothC).toFixed(2);
    const nodeOp = (0.92 - 0.35 * smoothC).toFixed(2);

    if (waveA) {
      waveA.setAttribute('d', dA);
      waveA.setAttribute('opacity', dualOp);
    }
    if (waveB) {
      waveB.setAttribute('d', dB);
      waveB.setAttribute('opacity', dualOp);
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
      const yA = (Y_MID - sep) - (aBuf[0] * dualW + fBuf[0] * dualF) * dualAmp;
      nodeA.setAttribute('cy', yA.toFixed(1));
      nodeA.setAttribute('opacity', nodeOp);
    }
    if (nodeB) {
      const yB = (Y_MID + sep) - (bBuf[STEPS] * dualW + fBuf[STEPS] * dualF) * dualAmp;
      nodeB.setAttribute('cy', yB.toFixed(1));
      nodeB.setAttribute('opacity', nodeOp);
    }
    const nRib = ribbons.length;
    const ribAmp = 22 + smoothC * 16;
    const ribOp = (0.14 + 0.22 * Math.sin(Math.PI * c)).toFixed(2);
    for (let idx = 0; idx < nRib; idx += 1) {
      const u = (idx + 1) / (nRib + 1);
      const yOff = (u - 0.5) * 2 * sep * 0.92;
      const el = ribbons[idx];
      el.setAttribute('d', buildPath(Y_MID + yOff, ribAmp, (1 - u) * (1 - smoothC), u * (1 - smoothC), smoothC, 2));
      el.setAttribute('opacity', ribOp);
    }
    const pct = Math.round(c * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      if (readout) readout.textContent = `COLLAPSE ${pct}%`;
      if (slider && manualCollapse === null) slider.value = String(pct);
      if (sliderVal) sliderVal.textContent = `${pct}%`;
    }
  };

  const tick = (ts) => {
    rafId = 0;
    if (!visible || paused || reduced.matches || document.hidden) {
      lastTs = 0;
      return;
    }
    if (lastTs) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      tSec += dt;
      const c = manualCollapse !== null ? manualCollapse : 0.5 - 0.5 * Math.cos(tSec * 0.95);
      paint(c, tSec * 1.45);
    }
    lastTs = ts;
    rafId = requestAnimationFrame(tick);
  };

  const syncLoop = () => {
    const shouldRun = visible && !paused && !reduced.matches && !document.hidden;
    if (shouldRun && !rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    } else if (!shouldRun && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      lastTs = 0;
    }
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
      syncLoop();
    });
  }

  if (slider) {
    slider.addEventListener('input', () => {
      manualCollapse = Number(slider.value) / 100;
      lastPct = -1;
      paint(manualCollapse, tSec * 1.4);
    });
  }

  reduced.addEventListener('change', () => {
    syncButton();
    if (reduced.matches) {
      lastPct = -1;
      paint(0.5, 0);
    }
    syncLoop();
  });

  document.addEventListener('visibilitychange', syncLoop);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncLoop();
    }, { rootMargin: '80px 0px' }).observe(panel);
  }

  syncButton();
  paint(0.5, 0);
  syncLoop();
});
