import { QUAD, program, loadImage, still, coarse } from './gl.js';
import { SCENE, setPulses } from './scene.js';
import { puppet } from './her.js';
import { forge } from './solid.js';
import { quality } from './quality.js';
import { XMAS, dress } from './season.js';
import { sound, readSound, soundButton, footstep } from './audio.js';

// Every frame she and the logos are drawn into one atlas texture, at the size they
// will have on screen. The scene shader then hangs them in the hall as sprites
// that also show up in the wet floor.
const FS = `#version 300 es
precision highp float;
#define WALK
uniform vec2 uRes,uTurn; uniform vec3 uEye,uSun; uniform mat3 uView; uniform float uSize; uniform int uSteps,uMirror;
uniform vec4 uObj[4],uBox[4]; uniform vec2 uFace[4];
out vec4 o;
${SCENE}
const float LENS=.9;
vec3 sprites(vec3 ro,vec3 rd,float far,vec3 c){               // sorted far to near on the CPU
  for(int i=0;i<4;i++){
    vec3 q=uObj[i].xyz-ro;vec3 n=vec3(uFace[i].x,0,uFace[i].y);float k=dot(rd,n);if(abs(k)<1e-3)continue;
    float t=dot(q,n)/k;if(t<.05||t>far)continue;
    vec3 h=rd*t-q;vec2 g=vec2(dot(h.xz,vec2(-n.z,n.x)),h.y)/uObj[i].w+.5;
    if(g.x<0.||g.y<0.||g.x>1.||g.y>1.)continue;
    vec4 m=texture(uAtlas,uBox[i].xy+g*uBox[i].zw);c=c*(1.-m.a)+m.rgb*1.12;
  }
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-uRes*.5)/uSize;vec3 rd=normalize(uView*vec3(uv,LENS)),ro=uEye,hit,h2;float refl,x;
  vec3 c=trace(ro,rd,uSteps,hit,refl);float far=length(hit-ro);
  if(refl>0.){
    vec2 rp=(noise(hit.xz*vec2(5.,2.2)+uT*.12)-.5)*vec2(.075,.02)+(vec2(noise(hit.xz*22.),noise(hit.zx*22.))-.5)*.03;
    vec3 n=normalize(vec3(rp.x,1.,rp.y)),r2=reflect(rd,n),m=vec3(0);float fr=.25+.75*pow(1.-max(dot(-rd,n),0.),3.),f2=40.;
    if(uMirror>0){m=trace(hit+n*.02,r2,uSteps/2,h2,x);f2=length(h2-hit);}
    else if(r2.z>.01)m=rose((hit+r2*(END-hit.z)/r2.z).xy-vec2(0,RY)).rgb*1.5;
    c+=sprites(hit,r2,f2,m)*fr*refl;
  }
  c=sprites(ro,rd,far,c);
  if(uSun.z>0.){vec2 q=(uv-uSun.xy)*uSun.z;float d=length(q),a=atan(q.y,q.x);   // shafts of light from the rose
    float ray=pow(noise(vec2(a*5.+uSpin*2.,uT*.12)),2.)*.7+pow(noise(vec2(a*13.-uSpin,uT*.2+4.)),3.)*.7;
    c+=mix(PNK,TLI,.5+.5*sin(a*3.+uT*.2))*ray*exp(-d*1.55)*smoothstep(.12,.5,d)*(.3+uBass*.35);}
#ifdef XMAS
  c+=flakes(uv+uTurn);
#else
  for(int i=0;i<3;i++){float k=float(i),s=9.+k*7.;vec2 q=(uv+uTurn)*s+vec2(sin(uT*.3+k)*.6,uT*(.35+k*.16));vec2 id=floor(q);float n=hash(id+k*17.);  // ash
    vec2 w=fract(q)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.7;if(n>.82)c+=mix(PNK,TLI,step(.91,n))*smoothstep(.06,.0,length(w))*.5*(.5+.5*sin(uT*2.+n*90.));}
#endif
  c=c*(1.+.25*c)/(1.+c*.62);
  vec2 v=gl_FragCoord.xy/uRes-.5;c*=1.-dot(v,v)*.6;
  c+=(hash(gl_FragCoord.xy+fract(uT)*91.)-.5)*.028;
  o=vec4(pow(max(c,0.),vec3(.86)),1.);
}`;

const LENS = .9, END = 13, BACK = -23, EYE = 1.62;
const $ = s => document.querySelector(s), body = document.body, canvas = $('#world');
// Positions match PED and DAIS in scene.js. Order matters: it follows the logos in forge().
const LINKS = [
  { name: 'X', url: 'https://x.com/pourrituredev', x: -1.55, z: -9, d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' },
  { name: 'YouTube', url: 'https://www.youtube.com/@POURRITUREAUDITIVE', x: 1.55, z: -3, d: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
  { name: 'GitHub', url: 'https://github.com/pourrituredev', x: -1.55, z: 3, d: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12' },
];
const HER = { x: 0, z: 10.6 };
const at = (new URLSearchParams(location.search).get('at') || '').split(',').map(Number); // ?at=x,z,yaw,pitch in degrees
const me = { x: 0, z: -20, y: 0, vy: 0, vx: 0, vz: 0, yaw: 0, pitch: .06, stride: 0 };
if (at.length === 4 && at.every(Number.isFinite)) Object.assign(me, { x: at[0], z: at[1], yaw: at[2] * Math.PI / 180, pitch: at[3] * Math.PI / 180 });

// ---------- controls. Keys are read by position, so WASD on QWERTY is ZQSD on AZERTY.
const held = new Set(), MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1, Space: 1 };
const layout = name => { $('#keys').textContent = name; };
if (navigator.language?.toLowerCase().startsWith('fr') && !/-(ca|ch)/i.test(navigator.language)) layout('ZQSD');
navigator.keyboard?.getLayoutMap?.().then(m => layout(['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(k => (m.get(k) || k[3]).toUpperCase()).join(''))).catch(() => {});
let playing = false, target = null;
const play = on => { playing = on; body.classList.toggle('playing', on); if (!on) held.clear(); };
const start = () => { play(true); if (!coarse) { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch {} } canvas.focus(); };
$('#go').addEventListener('click', start);
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === canvas; body.classList.toggle('locked', on);
  if (!on) { play(false); $('.start h1').textContent = 'Paused'; $('#go').textContent = 'Keep walking'; }
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !playing) return;
  if (e.code === 'KeyE' && !e.repeat) use();
  if (MOVE[e.code]) { held.add(e.code); if (!(e.target.closest?.('button,a') && e.code === 'Space')) e.preventDefault(); }
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());
const look = (dx, dy, k) => { me.yaw += dx * k; me.pitch = Math.max(-1.4, Math.min(1.4, me.pitch - dy * k)); };
document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) look(Math.max(-150, Math.min(150, e.movementX)), Math.max(-150, Math.min(150, e.movementY)), .0022); });

const stick = $('.stick'), knob = stick.firstElementChild, joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, eyes = { id: null, x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => {
  if (document.pointerLockElement === canvas) { if (e.button === 0) use(); return; }
  if (!playing) return;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType !== 'mouse' && joy.id === null && e.clientX < innerWidth * .45) {
    Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.translate = '0 0'; stick.classList.add('on');
  } else if (eyes.id === null) Object.assign(eyes, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) {
    let x = (e.clientX - joy.ox) / 50, y = (e.clientY - joy.oy) / 50; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l;
    knob.style.translate = `${joy.x * 40}px ${joy.y * 40}px`;
  } else if (e.pointerId === eyes.id) { look(e.clientX - eyes.x, e.clientY - eyes.y, e.pointerType === 'mouse' ? -.003 : .0055); eyes.x = e.clientX; eyes.y = e.clientY; }
});
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => {
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; stick.classList.remove('on'); }
  if (e.pointerId === eyes.id) eyes.id = null;
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- walking
function walk(dt) {
  const k = c => held.has(c) ? 1 : 0;
  let f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - joy.y, s = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + joy.x;
  const l = Math.max(1, Math.hypot(f, s)), run = k('ShiftLeft') || k('ShiftRight') || Math.hypot(joy.x, joy.y) > .97, v = playing ? (run ? 5.6 : 3) / l : 0;
  const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), ease = 1 - Math.exp(-dt * 10);
  me.vx += ((sin * f + cos * s) * v - me.vx) * ease; me.vz += ((cos * f - sin * s) * v - me.vz) * ease;
  me.x += me.vx * dt; me.z += me.vz * dt;
  if (k('Space') && playing && me.y === 0) me.vy = 3.6;
  me.vy -= 10 * dt; me.y = Math.max(0, me.y + me.vy * dt); if (me.y === 0) me.vy = Math.max(0, me.vy);
  for (const [o, r] of [...LINKS.map(o => [o, .72]), [HER, 2.1]]) { const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < r) { me.x = o.x + dx / d * r; me.z = o.z + dz / d * r; } }
  if (XMAS) { // around the trees, placed as in treeAt() in scene.js
    const side = me.x < 0 ? -1 : 1, z0 = side < 0 ? .95 : 2.85, dx = me.x - side * 2.62, dz = me.z - z0 - Math.round((me.z - z0) / 3.8) * 3.8, d = Math.hypot(dx, dz) || 1;
    if (d < .95) { me.x += dx * (.95 / d - 1); me.z += dz * (.95 / d - 1); }
  }
  me.x = Math.max(-2.45, Math.min(2.45, me.x)); me.z = Math.max(BACK + .55, Math.min(END - .6, me.z));
  const speed = Math.hypot(me.vx, me.vz), before = Math.floor(me.stride / Math.PI);
  if (me.y === 0) me.stride += speed * dt * (run ? 1.7 : 2.3);
  if (Math.floor(me.stride / Math.PI) !== before) footstep(run);
  if (playing && me.z < BACK + .75 && Math.abs(me.x) < .85) { play(false); location.href = '../'; } // through the portal
  return speed;
}
const open = $('#open'), hi = $('#hi');
if (XMAS) hi.lastElementChild.textContent = 'Merry Christmas!';
function aim() {
  let best = null, score = .55;
  for (const o of [...LINKS, HER]) { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz), c = (dx * Math.sin(me.yaw) + dz * Math.cos(me.yaw)) / d; if (d < (o === HER ? 4.6 : 2.9) && c > score) { best = o; score = c; } }
  if (best === target) return;
  LINKS.forEach((o, i) => { if ((o === best) !== (o === target)) shop?.spin(shop.items[i + 1], o === best); });
  target = best; body.classList.toggle('aimed', !!best);
  open.hidden = !best?.url; hi.hidden = best !== HER;
  if (best?.url) { open.href = best.url; open.lastElementChild.textContent = 'Open ' + best.name; }
}
function use() { if (target === HER) doll.wink(); else if (target) window.open(target.url, '_blank', 'noopener'); }
hi.addEventListener('click', () => doll.wink());

// ---------- drawing
const wave = soundButton($('#sound'));
const LADDER = [[.28, 44, 0, .5], [.36, 50, 0, .5], [.42, 54, 0, .75], [.5, 60, 1, .75], [.62, 66, 1, 1], [.75, 80, 1, 1], [.9, 84, 1, 1], [1.1, 84, 1, 1], [1.35, 84, 1, 1]].map(([scale, steps, mirror, sharp]) => ({ scale, steps, mirror, sharp }));
const q = quality($('.quality'), () => {}, { ladder: LADDER, rung: { lq: 0, mq: 2, hq: 7 }, start: coarse ? 3 : 5, live: true });
const AW = 2048, AH = 1536; // atlas: her 1024 square, logos 512 square each, sign 2048 x 512
const SLOT = [[1024, 0, 512], [1536, 0, 512], [1024, 512, 512], [0, 0, 1024]];
let shop = null, doll = null;

async function boot() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  const { p, u } = program(gl, QUAD, FS), [img, forged] = await Promise.all([loadImage('../assets/pourriture.webp'), forge(gl, LINKS.map(l => l.d))]);
  shop = forged; doll = puppet(gl, img, await dress(img));
  const atlas = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, AW, AH);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, atlas, 0);
  let spin = 0, prev = 0, lost = false; const objs = new Float32Array(16), boxes = new Float32Array(16), faces = new Float32Array(8);
  canvas.addEventListener('webglcontextlost', () => { lost = true; fail(); });

  const frame = now => {
    if (lost) return; requestAnimationFrame(frame);
    const t = now / 1000, dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
    readSound(); wave(); q.tick(t);
    const speed = walk(dt); aim();
    const { scale: s, steps, mirror, sharp } = q.now, T = still ? 6 : t % 1000, bass = sound.bass;
    spin += still ? 0 : dt * (.035 + bass * .25);
    const w = Math.max(1, canvas.clientWidth * s | 0), h = Math.max(1, canvas.clientHeight * s | 0);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const size = Math.max(Math.min(h, w * 1.3), h * .6);
    const eye = [me.x, EYE + me.y + (still ? 0 : Math.abs(Math.sin(me.stride)) * .035 * Math.min(1, speed / 3)), me.z];
    const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch), F = [sy * cp, sp, cy * cp], R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp];
    const cam = v => [R, U, F].map(a => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]);

    // 1. she and the logos, into the atlas
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    shop.begin(T, bass);
    const list = [...LINKS, HER].map((o, i) => {
      const her = o === HER, bob = still || her ? 0 : Math.sin(t * 1.5 + i * 1.9), pos = [o.x, her ? 1.62 : 1.62 + bob * .05, o.z], wide = her ? 3.1 : 1.5;
      const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz) || 1; let n = [dx / d, dz / d];
      if (her) { const a = Math.atan2(n[0], -n[1]) * .75; n = [Math.sin(a), -Math.cos(a)]; } // she turns most of the way; her eyes do the rest
      const depth = cam([o.x - eye[0], pos[1] - eye[1], o.z - eye[2]])[2], px = Math.min(SLOT[i][2] * sharp, Math.max(32, Math.ceil(wide * LENS * size / Math.max(.4, depth) * 1.1)));
      return { i, her, d, dx, dz, n, pos, wide, px, seen: depth > -1.6 };
    });
    for (const o of list) {
      if (o.her) continue; const it = shop.items[o.i + 1]; shop.ease(it, dt);
      if (!o.seen) continue; const [x, y] = SLOT[o.i];
      gl.viewport(0, 0, AW, AH);
      shop.cast(it, { x, y, w: o.px, h: o.px, scale: o.px / 1.95, bass, light: [.4, .5], yaw: (still ? .3 : t * .55 + o.i * 2) % (Math.PI * 2) * (1 - it.hot) + it.turn - Math.atan2(o.dx, -o.dz) * (1 - it.hot) * .5, pitch: .12 + Math.atan2(eye[1] - o.pos[1], o.d) });
    }
    if (F[2] < .6) { // the neon sign on the back wall, only when it can be in view
      const k = sharp; gl.viewport(0, 0, AW, AH);
      shop.cast(shop.items[0], { x: 0, y: 1024, w: 2048 * k, h: 512 * k, scale: 2048 * k / (shop.items[0].half[0] * 2 + .3), bass, light: [0, .5], yaw: Math.max(-.35, Math.min(.35, -me.x * .1)), pitch: -.14, glitch: !still && Math.sin(t * .7) > .985 ? .5 : 0 });
    }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    const she = list[3]; if (she.seen) doll.render(she.px, still ? 5 : t, dt, { gx: Math.max(-1, Math.min(1, me.x * .45)), gy: Math.max(-1, Math.min(1, -me.y)), level: bass, x: 0, y: 0 });
    list.sort((a, b) => b.d - a.d).forEach((o, k) => {
      const [x, y] = SLOT[o.i], e = .5;
      objs.set([...o.pos, o.seen ? o.wide : .0001], k * 4); boxes.set([(x + e) / AW, (y + e) / AH, (o.px - e * 2) / AW, (o.px - e * 2) / AH], k * 4); faces.set(o.n, k * 2);
    });

    // 2. the hall
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(u.uAtlas, 0);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uSize, size); gl.uniform3fv(u.uEye, eye); gl.uniformMatrix3fv(u.uView, false, [...R, ...U, ...F]);
    gl.uniform2f(u.uTurn, me.yaw * LENS, me.pitch * LENS);
    const sun = cam([-eye[0], 3.5 - eye[1], END - eye[2]]); // where the rose window is on screen
    gl.uniform3f(u.uSun, sun[0] / sun[2] * LENS, sun[1] / sun[2] * LENS, sun[2] > .5 ? .48 * sun[2] / (2.95 * LENS) : 0);
    gl.uniform4fv(u['uObj[0]'], objs); gl.uniform4fv(u['uBox[0]'], boxes); gl.uniform2fv(u['uFace[0]'], faces);
    gl.uniform4f(u.uSign, 0, 1024 / AH, sharp, 512 * sharp / AH);
    gl.uniform3f(u.uHot, ...[1, 2, 3].map(i => shop.items[i].hot));
    setPulses(gl, u, T, bass); gl.uniform1f(u.uT, T); gl.uniform1f(u.uBass, bass); gl.uniform1f(u.uLevel, sound.level); gl.uniform1f(u.uSpin, spin);
    gl.uniform1f(u.uFlash, 0); gl.uniform3f(u.uTint, 1, 1, 1); gl.uniform1i(u.uSteps, steps); gl.uniform1i(u.uMirror, mirror);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!body.classList.contains('ready')) { body.classList.add('ready'); $('.start h1').textContent = 'The cathedral'; $('#go').hidden = false; }
  };
  requestAnimationFrame(frame);
}
function fail() { play(false); $('.start').innerHTML = '<h1>No 3D here</h1><p>This browser or device cannot run the 3D hall. <a href="../">Back to the links</a></p>'; }
boot().catch(e => { console.error(e); fail(); });
