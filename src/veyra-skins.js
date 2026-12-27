for (const root of document.querySelectorAll('[data-vy-skins]')) {
  const buttons = root.querySelectorAll('[data-vy-skin]');
  const shots = root.querySelectorAll('[data-vy-shot]');
  const byId = new Map();
  for (const shot of shots) byId.set(shot.dataset.vyShot, shot);

  const warm = (id) => {
    const shot = byId.get(id);
    if (!shot) return;
    if (shot.loading === 'lazy') shot.loading = 'eager';
    if (shot.decode) shot.decode().catch(() => {});
  };

  for (const button of buttons) {
    const id = button.dataset.vySkin;
    button.addEventListener('pointerenter', () => warm(id), { once: true, passive: true });
    button.addEventListener('focus', () => warm(id), { once: true });
    button.addEventListener('click', () => {
      warm(id);
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const shot of shots) {
        const active = shot.dataset.vyShot === id;
        shot.classList.toggle('is-active', active);
        shot.toggleAttribute('aria-hidden', !active);
      }
    });
  }
}
