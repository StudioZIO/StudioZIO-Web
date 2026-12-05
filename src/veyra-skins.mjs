// Skin switcher: one stage, three layered shots, cross-fade. Graphite is the
// original skin; Porcelain and Walnut are sold separately (planned price).
export const VEYRA_SKINS = Object.freeze([
  { id: 'graphite', name: 'Graphite', note: 'Original skin · included' },
  { id: 'porcelain', name: 'Porcelain', note: 'Optional skin · planned price $30' },
  { id: 'walnut', name: 'Walnut', note: 'Optional skin · planned price $30' }
]);

export function veyraSkinSwitcher({ width, height }) {
  const shots = VEYRA_SKINS.map((skin, index) => `
        <img class="vy-shot${index === 0 ? ' is-active' : ''}" data-vy-shot="${skin.id}"
          src="/assets/media/veyra-ui-${skin.id}.webp" width="${width}" height="${height}" decoding="async"
          alt="StudioZIO Veyra interface in the ${skin.name} skin."${index === 0 ? '' : ' aria-hidden="true"'}>`).join('');
  const buttons = VEYRA_SKINS.map((skin, index) => `
        <button type="button" class="vy-skin" data-vy-skin="${skin.id}" aria-pressed="${index === 0}">
          <span class="vy-skin-name">${skin.name}</span>
          <span class="vy-skin-note">${skin.note}</span>
        </button>`).join('');
  return `
    <figure class="vy-skins" data-vy-skins>
      <div class="vy-stage">${shots}
      </div>
      <div class="vy-skin-row" role="group" aria-label="Choose a Veyra skin">${buttons}
      </div>
    </figure>`;
}
