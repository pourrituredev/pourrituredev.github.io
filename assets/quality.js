// Picks how hard the page works. Auto measures real frames and moves along the
// ladder; LQ and HQ pin one rung. The choice is remembered on this device.
import { coarse, still } from './gl.js';

// scale: scene pixels per CSS pixel, steps: ray length, mirror: true reflections,
// sharp: pixel density for her and the logos, every: redraw the scene each n frames (0 = freeze it)
const LADDER = [
  { scale: .4, steps: 40, mirror: 0, sharp: 1, every: 0 },
  { scale: .4, steps: 40, mirror: 0, sharp: 1, every: 2 },
  { scale: .45, steps: 48, mirror: 0, sharp: 1, every: 1 },
  { scale: .5, steps: 54, mirror: 1, sharp: 1.25, every: 1 },
  { scale: .62, steps: 54, mirror: 1, sharp: 1.5, every: 1 },
  { scale: .75, steps: 72, mirror: 1, sharp: 2, every: 1 },
  { scale: .9, steps: 72, mirror: 1, sharp: 2, every: 1 },
  { scale: 1.1, steps: 72, mirror: 1, sharp: 2, every: 1 },
  { scale: 1.35, steps: 72, mirror: 1, sharp: 2, every: 1 },
];
const LQ = 1, HQ = 7, START = coarse ? 4 : 5, TOP = LADDER.length - 1;
const locked = +new URLSearchParams(location.search).get('q') || 0; // ?q=0.8 fixes the scale, for screenshots

export function quality(group, changed) {
  let mode = 'auto', level = START, ceiling = TOP, target = 1000 / 50, before = 0, good = 0, skip = 1, retry = 0, wait = 30;
  let last = 0, from = 0, frames = 0;
  try { const m = localStorage.getItem('quality'); if (m === 'lq' || m === 'hq') mode = m; } catch {}
  const restart = () => { last = from = frames = 0; };
  const move = n => { level = Math.max(0, Math.min(TOP, n)); good = 0; skip = 1; };
  const set = m => {
    mode = m; before = 0; ceiling = TOP; move(m === 'lq' ? LQ : m === 'hq' ? HQ : START); restart();
    for (const b of group.children) b.setAttribute('aria-pressed', b.dataset.q === m);
    changed();
  };
  group.addEventListener('click', e => {
    const m = e.target.closest('button')?.dataset.q; if (!m) return;
    try { localStorage.setItem('quality', m); } catch {}
    set(m);
  });
  document.addEventListener('visibilitychange', () => { restart(); skip = 1; });
  set(mode);

  function judge(ms, now) {
    if (before) { // we just went down: did it help?
      const helped = ms < before * .9;
      if (!helped && before < 36) { target = before * 1.15; move(level + 1); ceiling = TOP; before = 0; return; } // capped display (battery saver), not a slow GPU
      before = 0;
    }
    if (now > retry) { ceiling = TOP; retry = now + wait; } // one slow moment must not cost sharpness for good
    if (ms > target && level > 0) {
      ceiling = level - 1; retry = now + wait; wait = Math.min(600, wait * 2); // try again later, less and less often
      before = level > 1 ? ms : 0;
      const to = ms > 50 ? Math.min(level - 1, LQ) : level - (ms > 36 ? 2 : 1); // under 20 fps: straight to LQ, then freeze the scene
      if (level - to > 1) before = 0; move(to);
    } else if (ms < target * .9 && level < ceiling && ++good >= 2) move(level + 1);
  }
  return {
    get now() { return { ...LADDER[still && mode === 'auto' ? HQ : level], ...(locked && { scale: locked, steps: 72, mirror: 1, sharp: 2, every: 1 }) }; },
    get level() { return level; },
    tick(t) { // once per frame, t in seconds
      if (mode !== 'auto' || locked || still) return;
      if (!last) { last = from = t; return; }
      last = t; frames++;
      if (t - from < .75 || frames < 4) return;
      const ms = (t - from) / frames * 1000; from = t; frames = 0;
      if (skip) skip--; else judge(ms, t); // the window right after a change is not representative
    },
  };
}
