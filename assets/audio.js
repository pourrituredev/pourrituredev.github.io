// The soundtrack is synthesised in the browser: 8 bars of darkwave rendered
// once to a buffer on first click, then looped. No audio file is downloaded.
const BPM = 112, BEAT = 60 / BPM, BARS = 8, LEN = BARS * 4 * BEAT;
const hz = m => 440 * 2 ** ((m - 69) / 12);

export async function render(rate = 44100) {
  // Render the loop twice and keep the second pass, so echo tails wrap round.
  const c = new OfflineAudioContext(2, Math.ceil(LEN * 2 * rate), rate);
  const out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4;
  const master = c.createGain(); master.gain.value = .62; out.connect(master).connect(c.destination);
  const noise = c.createBuffer(1, rate, rate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ir = c.createBuffer(2, rate * 2.6, rate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const verb = c.createConvolver(); verb.buffer = ir;
  const wet = c.createGain(); wet.gain.value = .5; verb.connect(wet).connect(out);
  const echo = c.createDelay(1), fb = c.createGain(); echo.delayTime.value = BEAT * .75; fb.gain.value = .42;
  echo.connect(fb).connect(echo); echo.connect(out); echo.connect(verb);
  const duck = c.createGain(); duck.connect(out); duck.connect(verb);

  const voice = (type, f, t, dur, vol, cut, dest, detune = 0, attack = .005) => {
    const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    l.type = 'lowpass'; l.Q.value = 3; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(90, cut * .35), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur * .6)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(l).connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  };
  const hit = (t, dur, vol, type, f, dest) => {
    const s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter();
    s.buffer = noise; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(l).connect(g).connect(dest); s.start(t, Math.random() * .4, dur);
  };
  const chords = [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]]; // Am F Dm E
  for (let pass = 0; pass < 2; pass++) for (let bar = 0; bar < BARS; bar++) {
    const [root, ...ch] = chords[(bar >> 1) % 4], t0 = (pass * BARS + bar) * 4 * BEAT;
    if (bar % 2 === 0) for (const n of ch) for (const d of [-9, 9]) voice('sawtooth', hz(n), t0, 8 * BEAT, .035, 1300, duck, d, .5);
    for (let s = 0; s < 16; s++) {
      const t = t0 + s * BEAT / 4;
      if (s % 4 === 0) {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(43, t + .12);
        g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .34);
        o.connect(g).connect(out); o.start(t); o.stop(t + .36);
        duck.gain.setValueAtTime(.35, t); duck.gain.linearRampToValueAtTime(1, t + BEAT * .7);
      } else if (s % 2 === 0) voice('sawtooth', hz(root - 12 + (s === 14 ? 12 : 0)), t, BEAT * .42, .3, 620, duck);
      if (s % 8 === 4) { hit(t, .24, .3, 'bandpass', 1700, out); hit(t, .3, .16, 'highpass', 3000, verb); }
      if (s % 2 === 1) hit(t, .05, .07, 'highpass', 8000, out);
      const seq = [0, 2, 1, 2, 0, 1, 2, 1][(s >> 1) % 8];
      if (s % 2 === 0 && bar > 1) voice('square', hz(ch[seq] + 12), t, BEAT * .3, .05, 2600, echo);
    }
  }
  const full = await c.startRendering(), n = Math.round(LEN * rate), loop = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) loop.copyToChannel(full.getChannelData(ch).subarray(n, n * 2), ch);
  return loop;
}

export const sound = { on: false, level: 0, bass: 0 };
let ctx, gain, an, bins;

export function readSound() {
  if (!an || !sound.on) { sound.level *= .92; sound.bass *= .88; return; }
  an.getByteFrequencyData(bins);
  let all = 0; for (let i = 2; i < 120; i++) all += bins[i];
  sound.level = Math.min(1, all / 118 / 170); sound.bass = Math.max(sound.bass * .86, ((bins[1] + bins[2]) / 510) ** 3);
}

// A soft step on stone, only while the sound is on.
let grit;
export function footstep(run) {
  if (!sound.on || !ctx) return;
  if (!grit) { grit = ctx.createBuffer(1, 4410, 44100); const d = grit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
  const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = grit; s.playbackRate.value = .5 + Math.random() * .2; l.type = 'lowpass'; l.frequency.value = 700; g.gain.value = run ? .3 : .18;
  s.connect(l).connect(g).connect(ctx.destination); s.start();
}

export function soundButton(btn) {
  const bars = [...btn.querySelectorAll('i')], label = btn.querySelector('span');
  let busy = false;
  btn.addEventListener('click', async () => {
    if (busy) return; busy = true;
    try {
      if (!ctx) {
        ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .7;
        bins = new Uint8Array(an.frequencyBinCount); gain.connect(an).connect(ctx.destination);
        ctx.resume(); label.textContent = 'Loading'; // resume inside the tap, or iOS stays silent
        const s = ctx.createBufferSource(); s.buffer = await render(); s.loop = true; s.connect(gain); s.start();
      }
      sound.on = !sound.on; await ctx.resume();
      gain.gain.setTargetAtTime(sound.on ? .8 : 0, ctx.currentTime, .12);
      if (!sound.on) setTimeout(() => sound.on || ctx.suspend(), 700);
      btn.setAttribute('aria-pressed', sound.on); label.textContent = sound.on ? 'Sound on' : 'Sound off';
    } catch (e) { console.error(e); btn.hidden = true; }
    busy = false;
  });
  let idle = false;
  return () => { if (!sound.on && idle) return; idle = !sound.on; bars.forEach((b, i) => b.style.setProperty('--l', sound.on && bins ? (bins[4 + i * 14] / 255).toFixed(2) : 0)); };
}
document.addEventListener('visibilitychange', () => { if (ctx && sound.on) document.hidden ? ctx.suspend() : ctx.resume(); });
