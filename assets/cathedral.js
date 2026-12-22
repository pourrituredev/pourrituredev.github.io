import { QUAD, program, pointer, loop, still, coarse } from './gl.js';
import { her } from './her.js';
import { SCENE, setPulses } from './scene.js';
import { quality } from './quality.js';
import { decorate } from './season.js';
import { solid } from './solid.js';
import { sound, readSound, soundButton } from './audio.js';

// A pointed-arch nave of black metal and neon, raymarched. uHead puts the vanishing point (and the
// rose window) exactly behind her head at any screen size; uSize is her height.
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes,uHead,uLook; uniform float uSize,uCam; uniform int uSteps,uMirror;
out vec4 o;
${SCENE}void main(){
  vec2 uv=(gl_FragCoord.xy-uHead)/uSize;
  vec3 ro=vec3(uLook.x*.55,RY+uLook.y*.28,uCam);
  vec3 tgt=vec3(0,RY,END),f=normalize(tgt-ro),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
  vec3 rd=normalize(f*2.05+uv.x*r+uv.y*u);
  vec3 hit,h2;float refl,x;vec3 c=trace(ro,rd,uSteps,hit,refl);
  if(refl>0.){
    vec2 rp=(noise(hit.xz*vec2(5.,2.2)+uT*.12)-.5)*vec2(.075,.02)+(vec2(noise(hit.xz*22.),noise(hit.zx*22.))-.5)*.03;
    vec3 n=normalize(vec3(rp.x,1.,rp.y)),r2=reflect(rd,n);float fr=.25+.75*pow(1.-max(dot(-rd,n),0.),3.);
    if(uMirror>0)c+=trace(hit+n*.02,r2,uSteps/2,h2,x)*fr*refl;
    else if(r2.z>.01){vec4 m=rose((hit+r2*(END-hit.z)/r2.z).xy-vec2(0,RY));c+=m.rgb*1.5*fr*refl;}  // LQ: only the window is mirrored, no second trace
  }
  float d=length(uv),a=atan(uv.y,uv.x);                          // shafts of light from the rose
  float ray=pow(noise(vec2(a*5.+uSpin*2.,uT*.12)),2.)*.7+pow(noise(vec2(a*13.-uSpin,uT*.2+4.)),3.)*.7;
  c+=mix(PNK,TLI,.5+.5*sin(a*3.+uT*.2))*ray*exp(-d*1.55)*smoothstep(.12,.5,d)*(.34+uBass*.35);
#ifdef XMAS
  c+=flakes(uv);
#else
  for(int i=0;i<3;i++){float k=float(i),s=9.+k*7.;vec2 q=uv*s+vec2(sin(uT*.3+k)*.6,uT*(.35+k*.16));vec2 id=floor(q);float n=hash(id+k*17.);  // ash
    vec2 w=fract(q)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.7;if(n>.8)c+=mix(PNK,TLI,step(.9,n))*smoothstep(.06,.0,length(w))*.55*(.5+.5*sin(uT*2.+n*90.));}
#endif
  c=c*(1.+.25*c)/(1.+c*.62);
  vec2 v=gl_FragCoord.xy/uRes-.5;c*=1.-dot(v,v)*.85;
  c+=(hash(gl_FragCoord.xy+fract(uT)*91.)-.5)*.028;
  o=vec4(pow(max(c,0.),vec3(.86)),1.);
}`;

// Pixels nobody can see are never drawn: those behind a link plate, and those
// behind the parts of her that stay solid with a margin wider than any of her
// movements (ellipses, in pixels of the original drawing: x, y, radii).
const BODY = [[640, 360, 170, 225], [640, 910, 290, 105], [640, 1060, 390, 165]], ROW = 16;

// Calls paint(x, y, w, h) for a few large rectangles covering everything visible.
function visible(w, h, s, her, plates, paint) {
  const k = her ? her.width / 1299 * s : 0;
  const spanAt = (o, y) => { // half-width of shape o at height y, negative when outside
    const d = Math.abs(y - o.y);
    return o.plate ? (d > o.h - 3 * s ? -1 : Math.min(o.w - 3 * s, o.w + o.h - 24 * s - d)) : d >= o.h ? -1 : o.w * Math.sqrt(1 - (d / o.h) ** 2);
  };
  const shapes = plates.map(r => ({ plate: 1, x: (r.left + r.width / 2) * s, y: h - (r.top + r.height / 2) * s, w: r.width / 2 * s, h: r.height / 2 * s }));
  if (her) for (const [x, y, rx, ry] of BODY) shapes.push({ x: her.left * s + x * k, y: h - her.top * s - y * k, w: rx * k, h: ry * k });
  let open = 0; // start of the current run of full-width rows
  for (let y = 0; y < h; y += ROW) {
    const top = Math.min(h, y + ROW), gaps = [];
    for (const o of shapes) { // convex, so covered at both edges of the row means covered between them
      const r = Math.min(spanAt(o, y), spanAt(o, top)); if (r < ROW) continue;
      const a = Math.max(0, Math.ceil((o.x - r) / 2) * 2), b = Math.min(w, Math.floor((o.x + r) / 2) * 2); if (b > a) gaps.push([a, b]);
    }
    if (!gaps.length) continue;
    if (y > open) paint(0, open, w, y - open);
    let x = 0; for (const [a, b] of gaps.sort((p, q) => p[0] - q[0])) { if (a > x) paint(x, y, a - x, top - y); x = Math.max(x, b); }
    if (x < w) paint(x, y, w - x, top - y);
    open = top;
  }
  if (open < h) paint(0, open, w, h - open);
}

const canvas = document.getElementById('nave'), figure = document.querySelector('.her');
const wave = soundButton(document.getElementById('sound'));
const links = [...document.querySelectorAll('.links a')];
const tints = [[1, .93, .84], [.98, .2, .42], [.15, .78, .7]];
let redraw = () => {}, snow = null; // snow: only at Christmas, see season.js
decorate({ plates: [...links, document.querySelector('.enter')], picture: figure.querySelector('img'), pointer, still, coarse }).then(s => { snow = s; redraw(); });
let tint = tints[0].slice(), aim = tints[0], flash = 0, hover = 0, spin = 0, nave = null;

// The 3D is only started when a quality level needs it.
let she = { draw() {}, glitch() {} }, logos = { draw() {}, spin() {} }, engine = null;
async function boot() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  nave = { gl, ...program(gl, QUAD, FS) }; gl.useProgram(nave.p);
  canvas.addEventListener('webglcontextlost', () => { nave = null; q.fail(); });
  [she, logos] = await Promise.all([her(figure, { rim: .55 }), solid(document.querySelector('.front'))]);
}

links.forEach((a, i) => {
  const on = () => { aim = tints[i]; hover = 1; she.glitch(.55); logos.spin(i, true); redraw(); }, off = () => { hover = 0; logos.spin(i, false); redraw(); };
  a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
  a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
});

const q = quality(document.querySelector('.quality'), () => redraw());
const root = document.documentElement;
let start = null, tickN = 0, drawn = '';

function draw(t, dt) {
  readSound(); wave();
  const { low, scale: s, steps, mirror, sharp, every } = q.now;
  snow?.draw(t, dt, low);
  if (low) { root.classList.add('low'); return; }
  if (engine !== 'ready') {
    if (!engine) { engine = 'loading'; boot().then(() => { engine = 'ready'; }, e => { console.error(e); engine = 'ready'; q.fail(); }).then(() => redraw()); }
    return;
  }
  root.classList.remove('low'); start ??= t; q.tick(t);
  she.draw(t, dt, sound.bass, sharp); logos.draw(t, dt, sound.bass, sharp);
  const k = 1 - Math.exp(-dt * 5);
  flash += (hover - flash) * k; for (let i = 0; i < 3; i++) tint[i] += (aim[i] - tint[i]) * k;
  spin += dt * (.035 + flash * .5 + sound.bass * .25);
  if (!nave) return;
  const { gl, u } = nave;
  const w = Math.max(1, canvas.clientWidth * s | 0), h = Math.max(1, canvas.clientHeight * s | 0);
  const key = w + 'x' + h, intro = still ? 1 : 1 - (1 - Math.min(1, (t - start) / 3.6)) ** 4;
  if (!still && drawn === key && tickN++ % every) return;
  drawn = key;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  const b = figure.getBoundingClientRect(), T = still ? 6 : t;
  gl.uniform2f(u.uRes, w, h);
  gl.uniform2f(u.uHead, (b.left + b.width * .52) * s, h - (b.top + b.height * .36) * s);
  gl.uniform1f(u.uSize, b.height * s); gl.uniform1f(u.uT, T % 1000);
  gl.uniform2f(u.uLook, still ? 0 : pointer.x / innerWidth * 2 - 1, still ? 0 : 1 - pointer.y / innerHeight * 2);
  setPulses(gl, u, T % 1000, sound.bass);
  gl.uniform1f(u.uBass, sound.bass); gl.uniform1f(u.uLevel, sound.level);
  gl.uniform1f(u.uCam, -13 + 13.5 * intro + (still ? 0 : Math.sin(t * .25) * .25));
  gl.uniform1f(u.uSpin, spin); gl.uniform1f(u.uFlash, flash); gl.uniform3fv(u.uTint, tint);
  gl.uniform1i(u.uSteps, coarse ? Math.min(steps, 54) : steps); gl.uniform1i(u.uMirror, mirror);
  gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
  // she only counts as cover while whole, not mid-glitch
  visible(w, h, s, she.whole ? b : null, links.map(a => a.getBoundingClientRect()), (x, y, rw, rh) => { gl.scissor(x, y, rw, rh); gl.drawArrays(gl.TRIANGLES, 0, 3); });
}
redraw = loop(draw);
