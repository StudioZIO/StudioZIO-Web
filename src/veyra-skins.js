for (const root of document.querySelectorAll('[data-vy-skins]')) {
  const buttons = root.querySelectorAll('[data-vy-skin]');
  const shots = root.querySelectorAll('[data-vy-shot]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const id = button.dataset.vySkin;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const shot of shots) {
        const active = shot.dataset.vyShot === id;
        shot.classList.toggle('is-active', active);
        shot.toggleAttribute('aria-hidden', !active);
      }
    });
  }
}
