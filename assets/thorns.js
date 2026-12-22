import { pointer, loop, still } from './gl.js';
import { her } from './her.js';
import { sound, readSound, soundButton } from './audio.js';

const INK = '#121113', RAS = '#A01E58', TEAL = '#0F7F78';
const live = document.getElementById('live'), inkC = document.getElementById('ink');
const lx = live.getContext('2d'), ix = inkC.getContext('2d');
const figure = document.querySelector('.her'), links = [...document.querySelectorAll('.links a')], title = document.querySelector('h1');
const wave = soundButton(document.getElementById('sound'));
const she = await her(figure, { neon: 0, rim: 0 }).catch(e => (console.error(e), { draw() {}, glitch() {} }));
const rnd = (a, b) => a + Math.random() * (b - a);
let W = 0, H = 0, growing = [], keepOut = [];
const active = []; // temporary vines: from clicks, the pointer and hovered links

// A vine is a list of points; width swells and pinches like the sleeve marks.
function vine(x, y, a, steps, width, { aim, avoid = true, curl = 1 } = {}) {
  const pts = [], f = rnd(.05, .11), ph = rnd(0, 6); let turn = rnd(-1, 1);
  for (let i = 0; i < steps; i++) {
    const taper = Math.min(1, i / 6) * Math.min(1, (steps - i) / (steps * .45));
    pts.push({ x, y, a, w: width * taper * (.42 + .58 * Math.abs(Math.sin(i * .23 + ph))) });
    turn += rnd(-.35, .35); turn *= .94;
    a += (Math.sin(i * f + ph) * .075 + turn * .05) * curl;
    if (aim) { const d = Math.atan2(aim.y - y, aim.x - x) - a; a += Math.atan2(Math.sin(d), Math.cos(d)) * .13; }
    if (avoid) for (const r of keepOut) {
      const px = x + Math.cos(a) * 46, py = y + Math.sin(a) * 46;
      if (px > r.l && px < r.r && py > r.t && py < r.b) { const d = Math.atan2(y - (r.t + r.b) / 2, x - (r.l + r.r) / 2) - a; a += Math.sign(Math.sin(d)) * .34; }
    }
    x += Math.cos(a) * 7; y += Math.sin(a) * 7;
  }
  return { pts, at: 0, side: Math.random() < .5 ? 1 : -1, gap: Math.round(rnd(6, 9)) };
}
function stroke(c, v, i0, i1) {
  const p = v.pts;
  for (let i = Math.max(1, i0); i < i1; i++) {
    const a = p[i - 1], b = p[i], nx = -Math.sin(b.a), ny = Math.cos(b.a);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineWidth = Math.max(.6, b.w); c.stroke();
    if (i % v.gap === 0 && i < p.length - 4) { // barb: a hooked blade leaning back along the stem
      const s = (i / v.gap) % 2 ? v.side : -v.side, l = 7 + b.w * 2.5, k = b.w * .5 + 2.2, cx = Math.cos(b.a), cy = Math.sin(b.a);
      c.beginPath(); c.moveTo(b.x - cx * k * 1.5, b.y - cy * k * 1.5);
      c.quadraticCurveTo(b.x + nx * s * l * .45, b.y + ny * s * l * .45, b.x + nx * s * l + cx * l * .75, b.y + ny * s * l + cy * l * .75);
      c.quadraticCurveTo(b.x + nx * s * l * .3 + cx * k * 2, b.y + ny * s * l * .3 + cy * k * 2, b.x + cx * k * 1.7, b.y + cy * k * 1.7);
      c.fill();
    }
  }
}
function setup(c, x) { const k = Math.min(devicePixelRatio || 1, 2); c.width = W * k; c.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = 'round'; x.fillStyle = x.strokeStyle = INK; }

function halftone() { // printed raspberry sun behind her
  const b = figure.getBoundingClientRect(), cx = b.left + b.width * .52, cy = b.top + b.height * .43, R = b.width * .56, g = Math.max(8, b.width / 58);
  ix.fillStyle = RAS;
  for (let j = -R; j < R; j += g * .866) for (let i = -R - g; i < R; i += g) {
    const x = i + (Math.round(j / (g * .866)) & 1 ? g / 2 : 0), r = Math.hypot(x, j); if (r > R) continue;
    const s = Math.min(1, (R - r) / (R * .62)) ** .7 * g * .64; ix.beginPath(); ix.arc(cx + x, cy + j, s, 0, 7); ix.fill();
  }
  ix.fillStyle = INK;
}

function layout() {
  const w = innerWidth, h = Math.max(innerHeight, live.clientHeight);
  if (w === W && Math.abs(h - H) < 120) return; // ignore the phone address bar
  W = w; H = h; setup(live, lx); setup(inkC, ix); active.length = 0;
  keepOut = [...links, title].map(e => e.getBoundingClientRect()).map(r => ({ l: r.left - 14, r: r.right + 14, t: r.top - 8, b: r.bottom + 8 }));
  endY = links[0].getBoundingClientRect().top - H * .16;
  halftone();
  const s = Math.min(W, H), n = steps => Math.round(steps * Math.max(.55, Math.min(1.25, s / 800))), t = s < 500 ? 7 : 11;
  growing = [
    vine(-6, H * .97, -.7, n(120), t), vine(-6, H * .60, .25, n(100), t * .9), vine(W * .32, H + 8, -1.1, n(120), t),
    vine(W + 8, H * .28, 2.7, n(110), t), vine(W + 8, H * .66, 3.5, n(95), t), vine(W * .72, H + 8, -2.2, n(120), t),
    vine(W * .97, H + 8, -1.9, n(110), t * 1.1), vine(W * .5, H * .52, 2.4, n(80), t * .7), vine(W * .5, H * .55, .5, n(80), t * .7),
  ];
  if (still) { growing.forEach(v => stroke(ix, v, 0, v.pts.length)); growing = []; }
}

// Raspberry and teal strands streaming out of her ponytail across the page.
let endY = 0; // the ribbons leave the page just above the links
function ribbon(t, color, off, width, phase) {
  const b = figure.getBoundingClientRect(), x0 = b.left + b.width * .27, y0 = b.top + b.height * (.40 + off), M = 34, top = [], bot = [];
  const span = x0 + 80, drop = endY - y0, px = (pointer.x - x0) / -span;
  for (let i = 0; i <= M; i++) {
    const u = i / M, x = x0 - u * span;
    let y = y0 + Math.sin(u * 5.2 - t * .9 + phase) * H * .05 * u * (1.3 - u) + Math.sin(u * 11 - t * 1.7 + phase * 2) * 9 * u + u * u * drop + off * u * H * .5;
    y += (pointer.y - y) * .45 * Math.exp(-((u - px) ** 2) * 26) * Math.min(1, u * 3);
    const w = width * Math.sin(Math.PI * Math.min(1, u * .92 + .02)) ** .6 * (1 + .35 * Math.sin(u * 7 + t + phase) + sound.bass * .8);
    top.push([x, y - w]); bot.push([x, y + w]);
  }
  lx.fillStyle = color; lx.beginPath(); [...top, ...bot.reverse()].forEach(([x, y], i) => i ? lx.lineTo(x, y) : lx.moveTo(x, y)); lx.fill();
  lx.fillStyle = INK;
}

const push = (v, life = 5, key = null) => { active.push(Object.assign(v, { life, key })); if (active.length > 16) active.shift(); };
if (!still) {
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button')) return;
    const a0 = rnd(0, 6); for (let i = 0; i < 4; i++) push(vine(e.clientX, e.clientY, a0 + i * 1.57, 46, 7, { avoid: false }), 6);
  });
  let from = { x: pointer.x, y: pointer.y };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 190) return;
    push(vine(from.x, from.y, Math.atan2(e.clientY - from.y, e.clientX - from.x) + rnd(-.9, .9), 40, 5, { aim: { x: e.clientX, y: e.clientY }, curl: 1.4 }), 2.5);
    from = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  links.forEach((a, i) => {
    const on = () => {
      if (active.some(v => v.key === a)) return; const r = a.getBoundingClientRect(), n = Math.ceil(r.width / 7) + 14;
      push(vine(r.left - 20, r.top + 1, 0, n, 6, { avoid: false, curl: .15, aim: { x: r.right + 200, y: r.top + 1 } }), 1e9, a);
      push(vine(r.right + 40, r.bottom - 1, 3.14, n, 6, { avoid: false, curl: .15, aim: { x: r.left - 200, y: r.bottom - 1 } }), 1e9, a);
      she.glitch(.25);
    }, off = () => active.forEach(v => { if (v.key === a) { v.life = 0; v.key = null; } });
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
  });
}

await document.fonts.ready; layout(); addEventListener('resize', layout);
loop((t, dt) => {
  readSound(); wave(); she.draw(t, dt, sound.bass);
  for (const v of growing) { const to = Math.min(v.pts.length, v.at + dt * 46 * (1 + sound.bass * 2)); stroke(ix, v, Math.floor(v.at), Math.floor(to)); v.at = to; }
  growing = growing.filter(v => v.at < v.pts.length);
  lx.clearRect(0, 0, W, H);
  const T = still ? 2 : t, k = Math.min(1, W / 1100);
  ribbon(T, TEAL, .06, 13 * k + 4, .5); ribbon(T, RAS, 0, 17 * k + 5, 0);
  for (let i = active.length - 1; i >= 0; i--) {
    const v = active[i]; v.life -= dt;
    v.at = v.life > 0 ? Math.min(v.pts.length, v.at + dt * 130) : v.at - dt * 170;
    if (v.at <= 0) active.splice(i, 1); else stroke(lx, v, 0, Math.floor(v.at));
  }
});
