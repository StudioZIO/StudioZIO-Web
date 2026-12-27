import {track} from './sonavyr-measurement.js';
// Web-encoded Opus + AAC (M4A) streams from the original supplied renders,
// with matching durations preserved.
const pair = (base) => [
  { src: `${base}.opus`, type: 'audio/ogg; codecs=opus' },
  { src: `${base}.m4a`, type: 'audio/mp4; codecs=mp4a.40.2' }
];
const clips = {
  mind: {
    dry: pair('/assets/media/sonavyr/mind-dry'),
    natural: pair('/assets/media/sonavyr/mind-natural'),
    synthetic: pair('/assets/media/sonavyr/mind-synthetic')
  },
  rap: {
    dry: [{ src: '/assets/media/sonavyr/rap-dry.m4a', type: 'audio/mp4; codecs=mp4a.40.2' }],
    synthetic: [{ src: '/assets/media/sonavyr/rap-synthetic.m4a', type: 'audio/mp4; codecs=mp4a.40.2' }]
  }
};
const labels = { dry: 'Original', natural: 'Natural · Correction speed 30 ms', synthetic: 'Synthetic · Snap 0 ms' };
const audio = document.querySelector('#demo-audio');
const status = document.querySelector('#demo-status');
const selector = document.querySelector('#demo-clip');
let generation = 0;
let current = 'dry';
let loadedOnce = false;
document.querySelectorAll('a[aria-disabled="true"]').forEach(link => link.addEventListener('click', event => event.preventDefault()));
function onError() {
  status.textContent = 'Demo unavailable. Please select another version.';
}
function setSources(sources) {
  audio.removeAttribute('src');
  const nodes = sources.map(({ src, type }) => {
    const el = document.createElement('source');
    el.src = src;
    el.type = type;
    return el;
  });
  if (nodes.length) nodes[nodes.length - 1].addEventListener('error', onError);
  audio.replaceChildren(...nodes);
}
function syncControls() {
  const clip = clips[selector.value];
  const radios = [...document.querySelectorAll('[name="take"]')];
  radios.forEach(input => input.disabled = !clip[input.value]);
  if (!clip[current]) current = 'dry';
  radios.forEach(input => input.checked = input.value === current);
  return clip;
}
function readyMessage() {
  return `${labels[current]} selected. ${selector.value === 'rap' ? 'Natural is not supplied for this clip.' : 'All three versions available.'}`;
}
function change(reset = false) {
  loadedOnce = true;
  audio.preload = 'metadata';
  const token = ++generation;
  const time = reset ? 0 : audio.currentTime || 0;
  const playing = !audio.paused;
  audio.pause();
  const clip = syncControls();
  setSources(clip[current]);
  status.textContent = `${labels[current]} selected. Loading…`;
  audio.onloadedmetadata = async () => {
    if (token !== generation) return;
    if (time > 0) {
      audio.currentTime = Number.isFinite(audio.duration)
        ? Math.min(time, Math.max(0, audio.duration - .01))
        : time;
    }
    status.textContent = readyMessage();
    if (playing) { try { await audio.play(); } catch { status.textContent += ' Press Play to continue.'; } }
  };
  audio.load();
}
document.querySelectorAll('[name="take"]').forEach(input => input.addEventListener('change', () => { current = input.value; change(); }));
selector.addEventListener('change', () => change(true));
audio.addEventListener('error', onError);

// Defer initial metadata load until the Listen section is near the viewport or
// the visitor interacts with it.
syncControls();
audio.preload = 'none';
setSources(clips[selector.value][current]);
status.textContent = readyMessage();
const listenSection = document.getElementById('listen');
const armOnce = () => { if (!loadedOnce) change(true); };
if (listenSection && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    armOnce();
  }, { rootMargin: '600px 0px' });
  io.observe(listenSection);
} else {
  armOnce();
}

const measuredPlays=new Set();
audio.addEventListener("playing",()=>{const variant=`${selector.value}:${current}`;if(!measuredPlays.has(variant)){measuredPlays.add(variant);track("demo_play",variant);}});
