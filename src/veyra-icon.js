const still = matchMedia('(prefers-reduced-motion: reduce)');

for (const root of document.querySelectorAll('[data-vi]')) {
  const tabs = [...root.querySelectorAll('[data-vi-tab]')];
  const layers = [...root.querySelectorAll('[data-vi-layer]')];
  const frames = [...root.querySelectorAll('[data-vi-frame]')];
  const grains = [...root.querySelectorAll('[data-vi-grain]')];
  const grainOffX = grains.map((_, i) => ((i * 37) % 90) - 45);
  const grainOffY = grains.map((_, i) => ((i * 53) % 120) - 60);
  const mod = root.querySelector('[data-vi-mod]');
  const head = root.querySelector('[data-vi-head]');
  const pane = root.querySelector('[data-vi-window]');
  let current = 0;
  let lastLit = frames.findIndex((frame) => frame.classList.contains('is-lit'));
  let touched = false;
  let visible = false;
  let raf = 0;
  let switchedAt = 0;

  const show = (index, now = performance.now()) => {
    current = index;
    switchedAt = now;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    layers.forEach((layer, i) => layer.classList.toggle('is-active', i === index));
  };

  const draw = (now) => {
    raf = 0;
    if (!visible || still.matches || document.hidden) return;
    const t = now / 1000;
    // Until the visitor chooses, the card walks through the three engines.
    if (!touched && now - switchedAt > 4500) show((current + 1) % tabs.length, now);
    if (current === 0) {
      const lfo = (Math.sin(t * 1.6) + 1) / 2;
      const lit = Math.round(lfo * (frames.length - 1));
      if (lit !== lastLit) {
        if (lastLit >= 0) frames[lastLit].classList.remove('is-lit');
        frames[lit].classList.add('is-lit');
        lastLit = lit;
      }
      mod.setAttribute('cy', (178 - lfo * 112).toFixed(1));
    } else if (current === 1) {
      const centre = 240 + Math.sin(t * 0.7) * 130;
      pane.setAttribute('x', (centre - 48).toFixed(1));
      for (let i = 0; i < grains.length; i += 1) {
        const age = (t * 0.9 + i * 0.137) % 1;
        const grain = grains[i];
        grain.setAttribute('cx', (centre + grainOffX[i] + age * 18).toFixed(1));
        grain.setAttribute('cy', (105 + grainOffY[i] * (0.35 + age)).toFixed(1));
        grain.setAttribute('opacity', Math.sin(age * Math.PI).toFixed(2));
      }
    } else {
      const x = 120 + ((t * 90) % 220);
      head.setAttribute('d', `M${x.toFixed(1)} 28 V182`);
    }
    raf = requestAnimationFrame(draw);
  };

  const sync = () => {
    const shouldRun = visible && !still.matches && !document.hidden;
    if (shouldRun && !raf) {
      switchedAt = performance.now();
      raf = requestAnimationFrame(draw);
    } else if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  tabs.forEach((tab, index) => tab.addEventListener('click', () => { touched = true; show(index); }));
  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { rootMargin: '80px 0px' }).observe(root);
}
