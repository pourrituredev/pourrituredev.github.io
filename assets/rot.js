import { program, pointer, loop, still, coarse, loadImage } from './gl.js';
import { sound, readSound, soundButton } from './audio.js';

// Particle physics run entirely on the GPU through transform feedback.
const SIM = `#version 300 es
precision highp float;
layout(location=0) in vec4 aState;   // xy position, zw velocity
layout(location=1) in vec4 aHomeA;   // portrait, X
layout(location=2) in vec4 aHomeB;   // YouTube, GitHub
layout(location=3) in float aSeed;
uniform float uT,uDt,uMix,uBass,uFloor; uniform int uFrom,uTo; uniform vec3 uPtr;
out vec4 vState;
vec2 home(int i){return i==0?aHomeA.xy:i==1?aHomeA.zw:i==2?aHomeB.xy:aHomeB.zw;}
float h(vec2 p){p=fract(p*vec2(123.3,456.2));p+=dot(p,p+45.3);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  vec2 p=aState.xy,v=aState.zw; int s=aSeed<uMix?uTo:uFrom; vec2 t=home(s);
  // a slow noise field decides which patches are currently rotting
  float rot=smoothstep(.60,.76,n(t*2.3+vec2(uT*.07,uT*.11)))*(s==0?1.:.12)*step(.35,fract(aSeed*7.7));
  if(s==0)rot*=.12+.88*smoothstep(.26,.44,length((t-vec2(.09,.27))*vec2(.9,1.15))); // her face mostly survives
  vec2 d=t-p; float k=mix((s==0?60.:85.)+aSeed*40.,.6,rot);
  v+=d*k*uDt;
  v+=vec2(n(p*4.+uT*.3)-.5,n(p*4.+9.-uT*.3)-.5)*mix(.25,1.6,rot)*uDt;
  v.y-=rot*(.55+aSeed*.7)*uDt;
  vec2 q=p-uPtr.xy; float r=length(q)+1e-4,f=exp(-r*r*26.)*uPtr.z;
  v+=(q/r*9.+vec2(-q.y,q.x)/r*7.)*f*uDt;
  v+=normalize(p+vec2(1e-4))*uBass*(aSeed*3.2)*uDt;
  v*=exp(-uDt*mix(11.,2.2,rot));
  p+=v*uDt;
  if(p.y<uFloor){p.y=uFloor;v*=vec2(.3,-.15);}
  vState=vec4(p,v); gl_Position=vec4(0);
}`;
const NIL = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0);}`;
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aState; layout(location=3) in float aSeed; layout(location=4) in vec4 aCol;
uniform vec2 uRes,uCen,uLook; uniform float uSize,uPt,uMix,uBass; uniform int uFrom,uTo; out vec4 vC;
vec3 tone(int i){float s=fract(aSeed*13.);
  if(i==1)return mix(vec3(1.,.95,.88),vec3(.55,.5,.54),s*.8);
  if(i==2)return s<.72?mix(vec3(.63,.12,.35),vec3(.95,.4,.61),s):vec3(1.,.95,.9);
  return s<.75?mix(vec3(.06,.5,.47),vec3(.3,.72,.68),s):vec3(1.,.95,.9);}
void main(){
  int i=aSeed<uMix?uTo:uFrom; vec3 c=i==0?aCol.rgb:tone(i); float sp=length(aState.zw);
  c=mix(c,mix(vec3(.95,.4,.61),vec3(.3,.72,.68),step(.5,fract(aSeed*5.))),clamp(sp*.55,0.,.8));
  vec2 p=aState.xy+uLook*(aCol.a-.5)*.09;
  gl_Position=vec4((uCen+p*uSize*.5)/uRes*2.-1.,0,1);
  gl_PointSize=uPt*(.75+.6*fract(aSeed*3.))*(1.+uBass*.5);
  vC=vec4(c,1.);
}`;
const FS = `#version 300 es
precision mediump float;in vec4 vC;out vec4 o;
void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.3,length(q));o=vec4(vC.rgb*a,a);}`;

const ICON = {
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  yt: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  gh: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
};
const N = 640;
const surface = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d', { willReadFrequently: true }); };

// Pick `count` points with probability proportional to weight(pixel).
function scatter(weight, count, put) {
  const cdf = new Float32Array(N * N); let sum = 0;
  for (let i = 0; i < cdf.length; i++) cdf[i] = sum += weight(i);
  for (let j = 0; j < count; j++) {
    const t = (j + Math.random()) / count * sum; let lo = 0, hi = cdf.length - 1;
    while (lo < hi) { const m = lo + hi >> 1; cdf[m] < t ? lo = m + 1 : hi = m; }
    put(j, ((lo % N + Math.random()) / N) * 2 - 1, 1 - ((lo / N | 0) + Math.random()) / N * 2, lo);
  }
}

function buildParticles(img, count) {
  const home = new Float32Array(count * 8), col = new Uint8Array(count * 4), seed = new Float32Array(count);
  // Shuffled slots, so neighbours in one shape are strangers in the next.
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const g = surface(); g.drawImage(img, 0, 0, N, N);
  const a = g.getImageData(0, 0, N, N).data, L = i => (a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11) / 255 * (a[i * 4 + 3] / 255);
  const lum = new Float32Array(N * N); for (let i = 0; i < lum.length; i++) lum[i] = L(i);
  const sat = i => Math.max(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) - Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]);
  const edge = i => { const x = i % N; return x < 2 || x > N - 3 || i < N * 2 || i > N * (N - 2) ? 0 : Math.abs(lum[i + 2] - lum[i - 2]) + Math.abs(lum[i + 2 * N] - lum[i - 2 * N]) + (a[i * 4 + 3] > 128 && (a[(i + 2) * 4 + 3] < 128 || a[(i - 2) * 4 + 3] < 128 || a[(i - 2 * N) * 4 + 3] < 128 || a[(i + 2 * N) * 4 + 3] < 128) ? .5 : 0); };
  scatter(i => a[i * 4 + 3] < 128 ? 0 : lum[i] > .3 || sat(i) > 70 ? 1.1 : .05 + Math.min(1.3, edge(i) * 4.5), count, (j, x, y, i) => {
    j = order[j]; home[j * 8] = x; home[j * 8 + 1] = y; seed[j] = Math.random();
    let c = [a[i * 4], a[i * 4 + 1], a[i * 4 + 2]];
    if (lum[i] <= .3 && sat(i) <= 70) { // black clothes and hair: drawn as coloured light on the folds
      const m = Math.max(0, Math.min(1, .5 + x * .9 + (Math.random() - .5) * .5)), k = .42 + Math.min(.5, edge(i) * 1.3);
      c = [[200, 52, 118], [45, 160, 150]].reduce((s, q, w) => s.map((v, n) => v + q[n] * (w ? m : 1 - m) * k), [12, 8, 12]);
    } else if (sat(i) > 70) c = c.map(v => Math.min(255, v * 1.25));
    col.set(c, j * 4); col[j * 4 + 3] = 255 * Math.max(0, Math.min(1, .75 - Math.hypot(x - .05, y - .25) * .5 + (Math.random() - .5) * .1));
  });
  [['x', .62], ['yt', .74], ['gh', .7]].forEach(([k, s], n) => {
    const q = surface(), z = N / 24 * s; q.translate(N * (1 - s) / 2, N * (1 - s) / 2); q.scale(z, z); q.fillStyle = '#fff'; q.fill(new Path2D(ICON[k]));
    const d = q.getImageData(0, 0, N, N).data;
    for (let i = count - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    scatter(i => d[i * 4 + 3] / 255, count, (j, x, y) => { j = order[j]; home[j * 8 + 2 + n * 2] = x; home[j * 8 + 3 + n * 2] = y; });
  });
  return { home, col, seed };
}

const wave = soundButton(document.getElementById('sound'));
const figure = document.querySelector('.her'), links = [...document.querySelectorAll('.links a')];
const canvas = document.getElementById('dust');
let to = 0, from = 0, mix = 1, held = 0, touched = -1e9, redraw = () => {};
function show(i) {
  links.forEach((a, n) => a.classList.toggle('on', n + 1 === i));
  if (i === to) return; from = to; to = i; mix = still ? 1 : 0; redraw();
}
const hold = i => { held = i; touched = performance.now(); show(i); };
links.forEach((a, i) => {
  a.addEventListener('pointerenter', () => hold(i + 1)); a.addEventListener('focus', () => hold(i + 1));
  a.addEventListener('pointerleave', () => hold(0)); a.addEventListener('blur', () => hold(0));
});

async function start() {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;
  const fixed = +new URLSearchParams(location.search).get('n') || 0, count = Math.min(400000, fixed) || (coarse ? 60000 : 150000); // ?n= locks the count
  const { home, col, seed } = buildParticles(await loadImage(figure.querySelector('img').src), count);
  const sim = program(gl, SIM, NIL, ['vState']), ink = program(gl, VS, FS);
  const buffer = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const init = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    init[i * 4] = home[i * 8]; init[i * 4 + 1] = home[i * 8 + 1];
    if (!still) { init[i * 4] += (Math.random() - .5) * 2.4; init[i * 4 + 1] = -1.2 + Math.random() * .4; }
  }
  const bHome = buffer(home), bSeed = buffer(seed), bCol = buffer(col), state = [buffer(init, gl.DYNAMIC_COPY), buffer(init, gl.DYNAMIC_COPY)];
  const attr = (b, loc, n, stride = 0, off = 0, type = gl.FLOAT, norm = false) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, stride, off); };
  const vao = state.map(b => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    attr(b, 0, 4); attr(bHome, 1, 4, 32, 0); attr(bHome, 2, 4, 32, 16); attr(bSeed, 3, 1); attr(bCol, 4, 4, 0, 0, gl.UNSIGNED_BYTE, true);
    return v;
  });
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  const tf = gl.createTransformFeedback(); let cur = 0, n = count, slow = 0, frames = 0, stopped = false;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.addEventListener('webglcontextlost', () => { stopped = true; figure.classList.remove('dust'); });

  redraw = loop((t, dt) => {
    readSound(); wave(); if (stopped) return;
    const now = performance.now();
    if (!still && !held && now - touched > 5000 && now - pointer.last > 5000) show([0, 1, 0, 2, 0, 3][(t / 4 | 0) % 6]); // idle demo
    else if (!held && to && now - pointer.last < 5000) show(0);
    mix = Math.min(1.001, mix + dt * 2.2);
    slow += dt; if (++frames === 60) { if (!fixed && slow / 60 > .022) n = Math.max(24000, n * .8 | 0); slow = frames = 0; } // shed particles if slow
    const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth * k | 0, h = canvas.clientHeight * k | 0;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const b = figure.getBoundingClientRect(), size = b.width, cx = b.left + size / 2, cy = b.top + size / 2;
    const m = still ? 1.01 : mix;
    if (!still) {
      gl.useProgram(sim.p);
      gl.uniform1f(sim.u.uT, t % 1000); gl.uniform1f(sim.u.uDt, Math.min(dt, .033)); gl.uniform1f(sim.u.uMix, m); gl.uniform1f(sim.u.uBass, sound.bass);
      gl.uniform1f(sim.u.uFloor, -(canvas.clientHeight - cy) / size * 2 + .01);
      gl.uniform1i(sim.u.uFrom, from); gl.uniform1i(sim.u.uTo, to);
      gl.uniform3f(sim.u.uPtr, (pointer.x - cx) / size * 2, (cy - pointer.y) / size * 2, 1);
      gl.bindVertexArray(vao[cur]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, state[1 - cur]);
      gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); cur = 1 - cur;
    }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(ink.p); gl.bindVertexArray(vao[cur]);
    gl.uniform2f(ink.u.uRes, w, h); gl.uniform2f(ink.u.uCen, cx * k, h - cy * k); gl.uniform1f(ink.u.uSize, size * k);
    gl.uniform2f(ink.u.uLook, still ? 0 : pointer.x / innerWidth * 2 - 1, still ? 0 : 1 - pointer.y / innerHeight * 2);
    gl.uniform1f(ink.u.uPt, Math.max(1.4, size * k / 330 * Math.sqrt(150000 / n) * .82)); gl.uniform1f(ink.u.uMix, m); gl.uniform1f(ink.u.uBass, sound.bass);
    gl.uniform1i(ink.u.uFrom, from); gl.uniform1i(ink.u.uTo, to);
    gl.drawArrays(gl.POINTS, 0, n);
    figure.classList.add('dust');
  });
}
start().catch(e => { console.error(e); figure.classList.remove('dust'); });
