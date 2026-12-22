// Background music, streamed only once someone turns it on.
// The volume is kept between visits; music that is on carries over to the next page of the site.
import { XMAS } from './season.js';
export const sound = { on: false, level: 0, bass: 0 };
const REACT = .16; // how strongly the visuals follow the music, 0 to 1
const recall = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const keep = (s, k, v) => { try { s.setItem(k, v); } catch {} };

let ctx, gain, an, bins, song, volume = .4;

export function readSound() {
  if (!an || !sound.on) { sound.level *= .95; sound.bass *= .95; return; }
  an.getByteFrequencyData(bins);
  let all = 0; for (let i = 2; i < 120; i++) all += bins[i];
  // Ease towards the target, so beats swell softly instead of flashing.
  sound.level += (Math.min(1, all / 118 / 170) * REACT - sound.level) * .08;
  sound.bass += (((bins[1] + bins[2]) / 510) ** 3 * REACT - sound.bass) * .12;
}

// A soft step on stone, only while the sound is on.
let grit;
export function footstep(run) {
  if (!sound.on || !ctx) return;
  if (!grit) { grit = ctx.createBuffer(1, 4410, 44100); const d = grit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
  const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = grit; s.playbackRate.value = .5 + Math.random() * .2; l.type = 'lowpass'; l.frequency.value = XMAS ? 2400 : 700; g.gain.value = run ? .6 : .4;
  s.connect(l).connect(g).connect(gain); s.start();
}

function setup() {
  song = new Audio(new URL('neon-gothic.mp3', import.meta.url)); song.loop = true;
  const from = +recall(sessionStorage, 'song');
  if (from) song.addEventListener('loadedmetadata', () => { song.currentTime = from; }, { once: true });
  ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0;
  an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .8; bins = new Uint8Array(an.frequencyBinCount);
  // Volume comes after the analyser (visuals don't depend on it) and is a gain node because iOS ignores audio.volume.
  ctx.createMediaElementSource(song).connect(an).connect(gain).connect(ctx.destination);
}
const fade = to => gain.gain.setTargetAtTime(to, ctx.currentTime, .1);

export function soundButton(btn) {
  const bars = [...btn.querySelectorAll('i')], label = btn.querySelector('span'), bar = document.getElementById('volume');
  const saved = recall(localStorage, 'volume');
  if (saved !== null && +saved >= 0 && +saved <= 1) volume = +saved;
  const paint = () => { bar.value = Math.round(volume * 100); bar.style.setProperty('--v', bar.value + '%'); };
  paint();
  const show = () => { btn.setAttribute('aria-pressed', sound.on); label.textContent = sound.on ? 'Sound on' : 'Sound off'; };

  let busy = false;
  async function turn(on) {
    if (busy || on === sound.on) return; busy = true;
    try {
      if (on) {
        if (!ctx) setup();
        ctx.resume(); // inside the tap, or iOS stays silent
        label.textContent = 'Loading';
        await song.play(); sound.on = true; fade(volume);
      } else {
        sound.on = false; fade(0);
        setTimeout(() => { if (!sound.on && !busy) { song.pause(); ctx.suspend(); } }, 600);
      }
      keep(sessionStorage, 'sound', on ? 1 : 0);
    } catch (e) { if (e.name !== 'NotAllowedError') console.error(e); }
    show(); busy = false;
  }
  btn.addEventListener('click', () => turn(!sound.on));
  bar.addEventListener('input', () => { volume = bar.value / 100; paint(); if (sound.on) fade(volume); });
  bar.addEventListener('change', () => { keep(localStorage, 'volume', volume); if (volume > 0) turn(true); });

  // Browsers only allow sound after a tap or key press, so carried-over music resumes on the first one.
  if (recall(sessionStorage, 'sound') === '1') {
    const types = ['pointerup', 'keydown'];
    const first = e => { for (const t of types) removeEventListener(t, first, true); if (!e.target.closest?.('#sound,#volume')) turn(true); };
    for (const t of types) addEventListener(t, first, true);
  }
  addEventListener('pagehide', () => { if (song) keep(sessionStorage, 'song', song.currentTime); });
  document.addEventListener('visibilitychange', () => {
    if (!sound.on) return;
    if (document.hidden) { song.pause(); ctx.suspend(); } else { ctx.resume(); song.play().catch(() => { sound.on = false; show(); }); }
  });

  let idle = false;
  return () => { if (!sound.on && idle) return; idle = !sound.on; bars.forEach((b, i) => b.style.setProperty('--l', sound.on ? (bins[4 + i * 14] / 255).toFixed(2) : 0)); };
}
