// Real 3D logos and wordmark: each flat shape becomes a signed distance field,
// which a fragment shader extrudes into three chamfered slabs and raymarches.
import { QUAD, program, pointer, still } from './gl.js';
import { XMAS, DEFINE } from './season.js';

const FS = `#version 300 es
${DEFINE}precision highp float;
uniform sampler2D uSdf; uniform vec4 uView; uniform vec2 uHalf,uRot,uLight; uniform vec3 uFace,uSide,uSide2;
uniform float uDist,uDepth,uGap,uT,uHot,uGlitch,uReveal,uScale,uBass,uCh; out vec4 o;
float h(float n){return fract(sin(n*91.7)*4375.5);}
float shape(vec2 p){vec2 q=abs(p)-uHalf;float out_=length(max(q,0.));vec2 c=clamp(p,-uHalf,uHalf);
  return texture(uSdf,vec2(.5)+c/uHalf*.5*vec2(1,-1)).r+out_;}
#ifdef XMAS
vec2 shapes(vec2 p){vec2 q=abs(p)-uHalf,c=clamp(p,-uHalf,uHalf);return texture(uSdf,vec2(.5)+c/uHalf*.5*vec2(1,-1)).rg+length(max(q,0.));}  // letter, snow
float snow(float d,vec3 p){return max(d,abs(p.z)-uDepth*.5-uGap-.025)*.9;}
#endif
float map(vec3 p){
  if(uGlitch>.01){float b=floor(p.y*14.),s=floor(uT*24.);p.x+=(h(b+s)>.6?1.:0.)*(h(b*3.+s)-.5)*.34*uGlitch;}
  float t=uDepth/3.,g=t+uGap,zi=clamp(round(p.z/g),-1.,1.),z=abs(p.z-g*zi)-t*.5;
#ifdef XMAS
  vec2 both=shapes(p.xy);float d=both.x+abs(zi)*uGap*.06;
#else
  float d=shape(p.xy)+abs(zi)*uGap*.06;
#endif

  float ch=uCh;
#ifdef XMAS
  return min(max(max(d,z),(d+z+ch)*.7071),snow(both.y,p));
#endif
  return max(max(d,z),(d+z+ch)*.7071);
}
mat3 rot(vec2 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y);return mat3(a,0,-b,0,1,0,b,0,a)*mat3(1,0,0,0,c,d,0,-d,c);}
vec3 env(vec3 r){                                               // neon studio the metal reflects
  vec3 c=vec3(.03,.02,.04)+vec3(.95,.12,.42)*smoothstep(.25,.95,-r.x)*.9+vec3(.05,.75,.68)*smoothstep(.25,.95,r.x)*.9;
  c+=vec3(1.,.95,.9)*smoothstep(.06,.0,abs(r.y-.55-r.x*.25))*1.2; c+=vec3(.95,.3,.55)*smoothstep(.04,.0,abs(r.y+.25+r.x*.3))*.8;
  return c+vec3(.8,.85,.9)*smoothstep(.75,1.,r.y)*.5;}
void main(){
  vec2 uv=(gl_FragCoord.xy-uView.xy-uView.zw*.5)/uScale; float px=1./uScale;
  mat3 R=rot(uRot); vec3 ro=vec3(0,0,-uDist)*R, rd=normalize(vec3(uv,uDist))*R;
  float yw=abs(sin(uRot.x)),R0=min(length(uHalf),yw*uHalf.x+uDepth+uGap*2.+uHalf.y)+.2,L=length(vec3(uv,uDist))/uDist,t=(uDist-min(R0,uDist*.6))*L,te=(uDist+R0)*L,md=9.; bool hit=false; vec3 p;
  for(int i=0;i<64;i++){p=ro+rd*t;float d=map(p);md=min(md,d);if(d<px*.35){hit=true;break;}t+=d*.88;if(t>te)break;}
  vec3 c=vec3(0);float a=0.;
  if(hit){
    vec2 e=vec2(max(px*.8,.003),0);
    vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
    vec3 wn=R*n,wr=reflect(normalize(vec3(uv,uDist)),wn); float front=smoothstep(.75,.95,abs(n.z)),d=shape(p.xy);
    vec3 E=env(wr);float sp=pow(max(dot(wr,normalize(vec3(uLight,-1.1))),0.),24.);
    // faces: bright and flat enough to read, with a sheen that sweeps across
    float sheen=smoothstep(.16,.0,abs(p.x*.5+p.y*.8-(fract(uT*.16)*2.6-1.3)*(uHalf.x+.5)));
    vec3 face=uFace*(.84+.18*smoothstep(-.5,.5,p.y))+E*.16+sheen*.28+sp*.35;
    face=mix(face,uFace*1.15+.12,smoothstep(px*2.4,px*.6,abs(d+uCh)));
    // edges: lit slabs with current running round them
    float run=.55+.45*sin((p.x+p.y)*7.-uT*4.);
    vec3 side=mix(uSide,uSide2,smoothstep(-.6,.6,wn.x+wn.y*.4))*(.6+run*.6+uBass+uHot*.4)+E*.5;
    c=mix(side,face,front*step(n.z,0.)); if(n.z>.5)c=uSide*.6+E*.4;
#ifdef XMAS
    if(snow(shapes(p.xy).y,p)<px*.7){float l=.62+.38*wn.y-.15*wn.z;c=mix(vec3(.62,.55,.80),vec3(1.,.985,.97),clamp(l,0.,1.))+mix(uSide,uSide2,smoothstep(-.6,.6,wn.x))*.12;}
#endif
    a=1.;
  }
  float cover=hit?1.:smoothstep(px*1.6,px*.35,md); if(!hit&&cover>0.){c=uSide;a=cover;}
  float halo=exp(-max(md,0.)*(11.-uHot*4.))*(.3+uHot*.35+uBass*.3);       // light spilling into the air
  vec3 g=mix(uSide,uSide2,smoothstep(-.5,.5,uv.x/uHalf.x))*halo*(1.-a);
  vec2 q=abs(uv)*uScale/uView.zw*2.;g*=smoothstep(1.,.72,max(q.x,q.y));
  float w=uv.x/uHalf.x*.5+.5+(h(floor(uv.y*18.))-.5)*.1,k=step(w,uReveal);  // intro wipe
  vec3 beam=vec3(1.,.8,.9)*smoothstep(.02,.0,abs(w-uReveal))*step(uReveal,1.09)*step(.001,uReveal)*step(md,.12);
  o=vec4(min(c*a+g,1.)*k+beam,clamp(max(a,max(g.r,max(g.g,g.b))*.55)*k+beam.r,0.,1.));
}`;

// Exact Euclidean distance transform (Felzenszwalb), one row or column at a time.
function edt(grid, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (off, step, len) => {
    for (let i = 0; i < len; i++) f[i] = grid[off + i * step];
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) {
      let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    for (let q = 0, j = 0; q < len; q++) { while (z[j + 1] < q) j++; grid[off + q * step] = (q - v[j]) ** 2 + f[v[j]]; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
}
// Draw at 2x, measure distances, store one texel per 2x2 block. Units: object heights.
function field(w, h, unit, paint) {
  const W = w * 2, H = h * 2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; paint(x, W, H);
  const a = x.getImageData(0, 0, W, H).data, on = i => a[i * 4 + 3] > 127;
  const measure = inside => {
    const out = new Float64Array(W * H), inn = new Float64Array(W * H), r = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) { const v = inside(i); out[i] = v ? 0 : 1e12; inn[i] = v ? 1e12 : 0; }
    edt(out, W, H); edt(inn, W, H);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let s = 0; for (const k of [0, 1, W, W + 1]) { const n = j * 2 * W + i * 2 + k; s += Math.sqrt(out[n]) - Math.sqrt(inn[n]); }
      r[j * w + i] = s / 4 / unit;
    }
    return r;
  };
  const r = measure(on);
  if (XMAS) { // second channel: snow lying on every upper edge, a wavy band just above and below it
    const cap = measure(i => {
      const X = i % W, u = X / unit, up = Math.round(unit * (.05 + .02 * Math.sin(u * 8) + .012 * Math.sin(u * 21))) * W, dn = Math.round(unit * (.035 + .022 * Math.sin(u * 13 + 2))) * W;
      return i + up < W * H && on(i + up) && !(i >= dn && on(i - dn));
    }), both = new Float32Array(w * h * 2);
    for (let i = 0; i < r.length; i++) { both[i * 2] = r[i]; both[i * 2 + 1] = cap[i]; }
    return { data: both, w, h };
  }
  return { data: r, w, h };
}

const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const RAS = hex('#D92572'), TEAL = hex('#17A89D');

// Builds the wordmark and logos in any WebGL2 context. cast() draws one of them
// centred at (cx, cy), `scale` pixels per object height, inside the box x, y, w, h.
export async function forge(gl, paths) {
  await document.fonts.load('900 100px Tektur', 'POURRITURE');
  const { p, u } = program(gl, QUAD, FS);
  const probe = document.createElement('canvas').getContext('2d'); probe.font = '900 200px Tektur';
  const cap = 140, tw = probe.measureText('POURRITURE').width + 9 * 4, PADX = 60, tH = 130, tW = Math.ceil((tw + PADX * 2) / 2);
  const word = field(tW, tH, cap, (x, W, H) => { x.font = '900 200px Tektur'; x.letterSpacing = '4px'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('POURRITURE', PADX, H / 2 + cap / 2); });
  const icon = d => field(160, 160, 230, (x, W) => { const z = 230 / 24; x.translate((W - 230) / 2, (W - 230) / 2); x.scale(z, z); x.fill(new Path2D(d)); });
  const make = (f, unit, o) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, XMAS ? gl.RG16F : gl.R16F, f.w, f.h, 0, XMAS ? gl.RG : gl.RED, gl.FLOAT, f.data);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return { t, half: [f.w / unit, f.h / unit], hot: 0, aim: 0, turn: 0, turnTo: 0, glitch: 0, ...o };
  };
  const items = [
    make(word, cap, { wide: true, inner: PADX * 2 / cap, face: hex('#FFF3E6'), a: RAS, b: TEAL, depth: .3, ch: .034, gap: .012, open: .03, dist: 9 }),
    ...paths.map((d, i) => make(icon(d), 230, {
      i, depth: .3, ch: [.011, .026, .02][i], gap: .03, open: .15, dist: 3.2,
      face: [hex('#FFF3E6'), hex('#FF5C97'), hex('#5FD6CA')][i], a: [RAS, hex('#C01E60'), hex('#0F8F86')][i], b: [TEAL, hex('#F2669C'), hex('#4DB8AE')][i],
    })),
  ];
  return {
    items,
    spin(o, on) { o.aim = on ? 1 : 0; if (on && !still) { o.turnTo += Math.PI * 2; o.glitch = .8; } },
    begin(T, bass) {
      gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uSdf, 0); gl.uniform1f(u.uT, T); gl.uniform1f(u.uBass, bass);
      gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    ease(o, dt) { o.hot += (o.aim - o.hot) * (1 - Math.exp(-dt * 9)); o.turn += (o.turnTo - o.turn) * (1 - Math.exp(-dt * 5)); o.glitch *= Math.exp(-dt * 6); },
    cast(o, { x, y, w, h, scale, yaw, pitch, light = [0, 0], glitch = o.glitch, reveal = 1.2, bass = 0 }) {
      gl.scissor(Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y)), Math.ceil(w), Math.ceil(h));
      gl.uniform4f(u.uView, x, y, w, h); gl.uniform1f(u.uScale, scale);
      gl.uniform2fv(u.uHalf, o.half); gl.uniform2f(u.uRot, yaw, pitch); gl.uniform2f(u.uLight, ...light);
      gl.uniform3fv(u.uFace, o.face); gl.uniform3fv(u.uSide, o.a); gl.uniform3fv(u.uSide2, o.b);
      gl.uniform1f(u.uDist, o.dist); gl.uniform1f(u.uCh, o.ch); gl.uniform1f(u.uDepth, o.depth); gl.uniform1f(u.uGap, o.gap + o.open * o.hot + bass * .05);
      gl.uniform1f(u.uHot, o.hot); gl.uniform1f(u.uGlitch, still ? 0 : glitch); gl.uniform1f(u.uReveal, reveal);
      gl.bindTexture(gl.TEXTURE_2D, o.t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// The home page: one canvas over the title and links.
export async function solid(front) {
  const links = [...front.querySelectorAll('.links a')];
  const canvas = document.createElement('canvas'); canvas.id = 'solid'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return { draw() {}, spin() {} };
  const shop = await forge(gl, links.map(a => a.querySelector('path').getAttribute('d')));
  const els = [front.querySelector('h1'), ...links.map(a => a.querySelector('svg'))];
  front.append(canvas);
  canvas.addEventListener('webglcontextlost', () => { front.classList.remove('solid'); canvas.remove(); me.draw = () => {}; });
  let t0 = null;
  const me = {
    spin(i, on) { shop.spin(shop.items[i + 1], on); },
    draw(t, dt, bass = 0, sharp = 2) {
      t0 ??= t; const k = Math.min(devicePixelRatio || 1, sharp), f = front.getBoundingClientRect(), pad = 50;
      const cw = Math.min(f.width + pad * 2, document.documentElement.clientWidth), ch = f.height + pad * 2, left = (f.width - cw) / 2;
      const w = Math.round(cw * k), h = Math.round(ch * k);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.cssText = `left:${left}px;top:${-pad}px;width:${cw}px;height:${ch}px`; }
      const T = still ? 5 : t % 1000, age = still ? 9 : t - t0;
      shop.begin(T, bass); gl.viewport(0, 0, w, h);
      gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      shop.items.forEach((o, n) => {
        shop.ease(o, dt);
        const r = els[n].getBoundingClientRect(), cx = (r.left + r.width / 2 - f.left - left) * k, cy = h - (r.top + r.height / 2 - f.top + pad) * k;
        const scale = o.wide ? r.width * k / (o.half[0] * 2 - o.inner) : r.width * k * (1.5 + o.hot * .16);
        const vw = o.wide ? Math.min(w, (o.half[0] * 2 + .1) * scale) : scale * 1.85, vh = o.wide ? scale * 2.1 : scale * 1.85;
        const mx = still ? .25 : Math.max(-1, Math.min(1, (pointer.x - r.left - r.width / 2) / (innerWidth * .5))), my = still ? 0 : Math.max(-1, Math.min(1, (pointer.y - r.top - r.height / 2) / (innerHeight * .6)));
        const bob = still || o.wide ? 0 : Math.sin(T * 1.5 + o.i * 1.9);
        shop.cast(o, {
          x: cx - vw / 2, y: cy - vh / 2 + bob * .035 * scale, w: vw, h: vh, scale, bass, light: [mx * 1.3, -my],
          yaw: o.wide ? mx * .13 + (still ? 0 : Math.sin(T * .5) * .04) : (still ? .5 : Math.sin(T * .9 + o.i * 1.3) * .5 * (1 - o.hot * .5) + mx * .3) + o.turn,
          pitch: o.wide ? .2 + my * .16 : .2 + my * .25 + bob * .07,
          glitch: o.glitch + (o.wide ? Math.max(0, 1 - age / 1.6) * .8 : 0),
          reveal: o.wide ? Math.min(1.2, Math.max(0, age - .15) * 1.1) : Math.min(1.2, Math.max(0, age - .5 - o.i * .18) * 2.2),
        });
      });
      front.classList.add('solid');
    },
  };
  return me;
}
