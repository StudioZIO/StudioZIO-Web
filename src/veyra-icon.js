const still = matchMedia('(prefers-reduced-motion: reduce)');

for (const root of document.querySelectorAll('[data-vi]')) {
  const tabs = [...root.querySelectorAll('[data-vi-tab]')];
  const layers = [...root.querySelectorAll('[data-vi-layer]')];
  const frames = [...root.querySelectorAll('[data-vi-frame]')];
  const grains = [...root.querySelectorAll('[data-vi-grain]')];
  const mod = root.querySelector('[data-vi-mod]');
  const head = root.querySelector('[data-vi-head]');
  const pane = root.querySelector('[data-vi-window]');
  let current = 0;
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
    const t = now / 1000;
    // Until the visitor chooses, the card walks through the three engines.
    if (!touched && now - switchedAt > 4500) show((current + 1) % tabs.length, now);
    if (current === 0) {
      const lfo = (Math.sin(t * 1.6) + 1) / 2;
      const lit = Math.round(lfo * (frames.length - 1));
      frames.forEach((frame, i) => frame.classList.toggle('is-lit', i === lit));
      mod.setAttribute('cy', String(178 - lfo * 112));
    } else if (current === 1) {
      const centre = 240 + Math.sin(t * 0.7) * 130;
      pane.setAttribute('x', String(centre - 48));
      grains.forEach((grain, i) => {
        const age = (t * 0.9 + i * 0.137) % 1;
        grain.setAttribute('cx', String(centre + ((i * 37) % 90) - 45 + age * 18));
        grain.setAttribute('cy', String(105 + (((i * 53) % 120) - 60) * (0.35 + age)));
        grain.setAttribute('opacity', String(Math.sin(age * Math.PI)));
      });
    } else {
      const x = 120 + ((t * 90) % 220);
      head.setAttribute('d', `M${x} 28 V182`);
    }
    raf = requestAnimationFrame(draw);
  };

  const sync = () => {
    cancelAnimationFrame(raf);
    if (visible && !still.matches) {
      switchedAt = performance.now();
      raf = requestAnimationFrame(draw);
    }
  };

  tabs.forEach((tab, index) => tab.addEventListener('click', () => { touched = true; show(index); }));
  still.addEventListener('change', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(root);
}
