for (const root of document.querySelectorAll('[data-vy-skins]')) {
  const buttons = root.querySelectorAll('[data-vy-skin]');
  const shots = root.querySelectorAll('[data-vy-shot]');
  const byId = new Map();
  for (const shot of shots) byId.set(shot.dataset.vyShot, shot);

  const warm = (id) => {
    const shot = byId.get(id);
    if (!shot) return;
    shot.hidden = false;
    if (shot.loading === 'lazy') shot.loading = 'eager';
    if (shot.decode) shot.decode().catch(() => {});
  };

  /* The inactive skins are `hidden`, which keeps the browser from fetching
     them alongside the first screen: `loading="lazy"` alone does not, because
     they sit in the same grid cell as the visible one. They come in half a
     second after load, once the text has faded in (gtag.js waits the same
     way), so a switch still cross-fades at once. */
  const warmAll = () => setTimeout(() => { for (const id of byId.keys()) warm(id); }, 500);
  if (document.readyState === 'complete') warmAll();
  else window.addEventListener('load', warmAll, { once: true });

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
