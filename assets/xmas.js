// Everything festive that is drawn in 2D: her hat and fairy lights, and the snow on the home page.
const RED = '#C4215F', DARK = '#8C1748', INK = '#1b171b', FUR = '#FFF6EE', SHADE = '#DCCFDA';
const BULB = ['#FF5C97', '#4DE0D0', '#FFC45C', '#FFF3E6'];

function puff(x, pts, fill) { // a fluffy outlined band made of overlapping circles
  for (const [grow, color] of [[4.5, INK], [0, fill]]) { x.fillStyle = color; for (const [a, b, r] of pts) { x.beginPath(); x.arc(a, b, r + grow, 0, 7); x.fill(); } }
}
function hat(x) {
  const body = new Path2D('M436 172C452 88 520 16 622 14C716 12 792 66 822 150L786 166C764 128 742 116 716 114C728 146 730 178 724 222C640 140 540 128 436 172Z');
  x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = INK; x.stroke(body); x.fillStyle = RED; x.fill(body);
  x.save(); x.clip(body); x.fillStyle = DARK;
  x.fill(new Path2D('M716 114C690 100 664 98 640 104C676 116 700 150 706 200L740 240L760 120Z')); x.fill(new Path2D('M716 114C742 116 764 128 786 166L822 150C800 112 764 98 716 114Z'));
  x.fillStyle = 'rgba(255,150,190,.55)'; x.fill(new Path2D('M478 124C506 70 556 36 616 32C566 52 526 84 502 128Z')); x.restore();
  const brim = []; for (let i = 0; i <= 13; i++) { const t = i / 13, u = 1 - t; brim.push([u * u * 428 + 2 * u * t * 580 + t * t * 734, u * u * 190 + 2 * u * t * 62 + t * t * 226, 25 + (i % 3) * 2.5]); }
  puff(x, brim, FUR); x.fillStyle = SHADE; for (const [a, b] of brim) { x.beginPath(); x.ellipse(a + 4, b + 17, 11, 5, .1, 0, 7); x.fill(); }
  const pom = [[812, 176, 30]]; for (let i = 0; i < 9; i++) pom.push([812 + Math.cos(i * .698) * 23, 176 + Math.sin(i * .698) * 23, 15]);
  puff(x, pom, FUR); x.fillStyle = SHADE; x.beginPath(); x.ellipse(818, 197, 20, 9, -.2, 0, 7); x.fill();
}
// Fairy lights over her knees: [from, sag point, to]
const STRINGS = [[[160, 806], [290, 960], [432, 846]], [[668, 838], [780, 962], [908, 806]]];
function lights(x, glow) {
  let n = 0;
  for (const [a, m, b] of STRINGS) {
    const at = t => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * b[i]);
    if (!glow) for (const [w, c] of [[8, INK], [3.5, '#2F8F80']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...b); x.stroke(); }
    for (let i = 0; i < 7; i++) {
      const [px, py] = at((i + .5) / 7); x.save(); x.translate(px, py + 13); x.rotate((i % 2 ? .3 : -.3));
      if (!glow) { x.fillStyle = INK; x.beginPath(); x.ellipse(0, 2, 13, 17, 0, 0, 7); x.fill(); x.fillRect(-6, -19, 12, 12); }
      x.fillStyle = BULB[n++ % 4]; x.beginPath(); x.ellipse(0, 2, 9, 13, 0, 0, 7); x.fill();
      if (!glow) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(-3, -2, 2.4, 4, .3, 0, 7); x.fill(); }
      x.restore();
    }
  }
}
// Drawn into her picture itself, so hat and lights move, tilt and breathe with her.
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return [c, c.getContext('2d')]; };
export function dress(img) {
  const [c, x] = sheet(); x.drawImage(img, 0, 0, 1024, 1024); lights(x); hat(x);
  const [g, y] = sheet(); hat(y); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#000'; y.fillRect(0, 0, 1024, 1024); // the hat covers her glowing streaks
  y.globalCompositeOperation = 'source-over'; lights(y, true);
  return { img: c, glow: g };
}

// Snow in front of the page. It settles on the plates; a hover or tap knocks it off.
export function decorate({ plates, picture, pointer, still, coarse }) {
  const plain = picture.src; picture.dataset.plain = plain;
  const swap = () => { picture.src = dress(picture).img.toDataURL('image/webp', .9); }; // for LQ, which shows the picture itself
  picture.complete && picture.naturalWidth ? swap() : picture.addEventListener('load', swap, { once: true });

  const c = document.createElement('canvas'); c.id = 'snow'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
  const x = c.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a), STEP = 6, loose = [];
  const flakes = Array.from({ length: coarse ? 45 : 95 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 1.6, p: rnd(0, 7) }));
  const piles = plates.map((el, k) => {
    const p = { el, k, top: el.classList.contains('enter') ? 5 : 11, h: [] };
    const drop = () => {
      const r = el.getBoundingClientRect();
      p.h.forEach((v, i) => { if (v > 2 && loose.length < 400) loose.push({ x: r.left + i * STEP, y: r.top - v / 2, vx: rnd(-50, 50), vy: rnd(-120, 10), r: rnd(1.2, 1.4 + v * .25) }); p.h[i] = v * .12; });
    };
    if (!still) { el.addEventListener('pointerenter', drop); el.addEventListener('focus', drop); }
    return p;
  });
  const bump = (i, k) => .62 + .25 * Math.sin(i * .31 + k * 2) + .13 * Math.sin(i * .83 + k);
  let wind = 0, lastX = pointer.x;
  return {
    draw(t, dt, low) {
      const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, low ? 1 : 1.5);
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
      wind += (Math.max(-1, Math.min(1, (pointer.x - lastX) / 30)) - wind) * .05; lastX = pointer.x;
      const rects = piles.map(p => p.el.getBoundingClientRect());

      x.fillStyle = '#FFF9F4';
      if (!still) flakes.forEach((f, i) => {
        if (low && i % 2) return;
        const near = .35 + f.z, px0 = f.x * w, py0 = f.y * h, dx = px0 - pointer.x, dy = py0 - pointer.y, push = Math.max(0, 1 - Math.hypot(dx, dy) / 110);
        f.x += (Math.sin(t * .9 + f.p) * 14 + wind * 260 + dx * push * 3) * near * dt / w; f.y += (46 * near + 14 + dy * push * 2) * dt / h;
        const px = f.x * w, py = f.y * h;
        piles.forEach((p, k) => {
          const r = rects[k], n = Math.floor((px - r.left) / STEP); if (py0 > r.top || py < r.top - (p.h[n] || 0) || !(n >= 0 && n < p.h.length)) return;
          for (let j = -2; j <= 2; j++) if (n + j >= 0 && n + j < p.h.length) p.h[n + j] += (1.6 - Math.abs(j) * .5) * near;
          f.y = -.03; f.x = Math.random();
        });
        if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } if (f.x < -.02) f.x = 1.01; else if (f.x > 1.02) f.x = -.01;
        x.globalAlpha = .35 + .55 * f.z; x.beginPath(); x.arc(px, py, .9 + f.z * 2.3, 0, 7); x.fill();
      });
      x.globalAlpha = .9;
      for (let i = loose.length; i--;) {
        const f = loose[i]; f.vy += 620 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > h) { loose.splice(i, 1); continue; }
        x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
      piles.forEach((p, k) => {
        const r = rects[k], n = Math.max(2, Math.floor((r.width - (p.top > 5 ? 17 : 10)) / STEP) + 1); // stop at the cut corner
        if (r.bottom < 0 || r.top > h) return;
        if (p.h.length !== n) p.h = Array.from({ length: n }, (_, i) => p.top * bump(i, k));
        for (let i = 0; i < n; i++) p.h[i] += (Math.min(p.h[i], p.top * 1.25) - p.h[i]) * .1 + (still ? 0 : Math.max(0, p.top * bump(i, k) - p.h[i]) * .1 * dt);
        const edge = i => p.h[i] * Math.min(1, (i + .4) / 3, (n - .6 - i) / 3), line = f => { x.beginPath(); x.moveTo(r.left, r.top + 2); for (let i = 0; i < n; i++) x.lineTo(r.left + i * STEP, r.top + 1 - edge(i) * f); x.lineTo(r.left + (n - 1) * STEP, r.top + 2); for (let i = n - 1; i >= 0; i--) x.lineTo(r.left + i * STEP, r.top + 2 + edge(i) * .32 * (1 + Math.sin(i * .9 + k)) * f); x.closePath(); };
        line(1); x.fillStyle = '#C9B9D6'; x.fill(); x.save(); x.translate(0, -1.6); line(.94); x.fillStyle = '#FFF9F4'; x.fill(); x.restore();
      });
    },
  };
}
