// Animates her from ONE flat image. Every motion below is a coordinate warp in
// a fragment shader, in the pixel space of the original 1299px artwork.
import { QUAD, program, loadImage, pointer, still } from './gl.js';
import { dress } from './season.js';

const FS = `#version 300 es
precision highp float;
uniform sampler2D uTex,uGlow; uniform vec2 uRes,uGaze,uAt; uniform vec2 uLid;
uniform float uT,uNeon,uRim,uLevel,uGlitch,uWind,uTilt;
uniform vec3 uRimA,uRimB; out vec4 o;
const float S=1299.; const vec3 SKIN=vec3(.976,.80,.675);
float h(float n){return fract(sin(n*91.7)*4375.5);}
float ell(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
vec4 tex(vec2 p,float l){vec2 u=p/S;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return textureLod(uTex,u,l);}
vec4 glo(vec2 p,float l){return textureLod(uGlow,clamp(p/S,0.,1.),l);}
// Blink. The whole lash band travels down while staying hinged on the eyeliner
// wing, the lower lid rises to meet it, and skin fills in behind both.
// x: eye span, top: outline of the drawn band, e: height at both corners, o: outer side
vec4 lid(vec4 c,vec2 p,vec2 x,vec3 top,vec2 e,float up,float dn,float o,float k){
  if(k<.01||p.x<x.x||p.x>x.y||p.y<400.||p.y>550.)return c;
  float t=(p.x-x.x)/(x.y-x.x),b=4.*t*(1.-t),s=o<0.?t:1.-t,w=1.-pow(1.-s,1.35),base=mix(e.x,e.y,t);  // s: 0 at the wing
  float hi=mix(top.x,top.y,t)-top.z*sqrt(b),u=base-up*b,l=base+dn*pow(4.*w*(1.-w),.7);
  float cur=mix(u,mix(u,l,.80),k),low=mix(l+3.5,cur-2.,smoothstep(.35,1.,k)),th=mix(17.,3.,smoothstep(0.,1.,s))+2.*b;
  float in_=smoothstep(.0,.02,s),on=smoothstep(0.,.1,k);
  float skin=smoothstep(hi-1.,hi+1.,p.y)*smoothstep(1.,-1.,p.y-(s<.12?cur-th+2.:cur)),lo=l+3.5+10.*smoothstep(.3,.1,s);
  float under=smoothstep(low-1.,low+1.,p.y)*smoothstep(lo+1.,lo-1.,p.y)*smoothstep(.35,.6,k)*smoothstep(.03,.07,s);
  float lash=smoothstep(cur-th-1.,cur-th+1.,p.y)*smoothstep(cur+1.,cur-1.,p.y)*smoothstep(1.,.98,s);
  c.rgb=mix(c.rgb,SKIN,skin*in_*on); c.rgb=mix(c.rgb,vec3(.988,.822,.708),under); c.rgb=mix(c.rgb,vec3(.035,.03,.035),lash*on); return c;
}
vec2 warp(vec2 p){
  p.y+=(1270.-p.y)*.005*sin(uT*1.7);                                   // breathing
  float head=1.-smoothstep(600.,790.,p.y), a=uTilt*head;               // head tilt round the neck
  vec2 q=p-vec2(722.,700.); p=vec2(722.,700.)+mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  float hand=1.-smoothstep(.85,1.35,ell(p,vec2(428.,612.),vec2(92.,112.)));
  float w=(1.-smoothstep(230.,480.,p.x))*smoothstep(90.,560.,p.y)*(1.-smoothstep(700.,800.,p.y))*(1.-hand);
  p.x-=w*(11.*sin(uT*1.25+p.y*.007)+5.*sin(uT*2.6+p.y*.019)+uWind*26.); // ponytail
  p.y-=w*6.*sin(uT*1.6+p.x*.012);
  float e=1.-smoothstep(33.,64.,length(p-vec2(584.,497.))); p-=uGaze*e; // irises
  e=1.-smoothstep(33.,64.,length(p-vec2(778.,457.))); p-=uGaze*e;
  return p;
}
void main(){
  vec2 v=(gl_FragCoord.xy-uAt)/uRes; v.y=1.-v.y; vec2 p=(v*1.2-.1)*S; float tear=0.;
  if(uGlitch>.01){float r=floor(p.y/34.),n=h(r+floor(uT*22.));tear=(n>1.-uGlitch*.55?1.:0.)*(h(r*3.1+floor(uT*22.))-.5)*190.*uGlitch;p.x+=tear;}
  vec2 q=warp(p); vec4 c=tex(q,0.);
  if(c.a==0.&&uGlitch<.01){vec3 f=glo(q,5.).rgb+glo(q,3.).rgb;if(f.r+f.g+f.b==0.){o=vec4(0);return;}}
  c.rgb/=max(c.a,.001);
  if(uGlitch>.01){float s=9.*uGlitch;vec4 a=tex(q+vec2(s,0),0.),b=tex(q-vec2(s,0),0.);float A=max(c.a,max(a.a,b.a));c.r=a.r;c.b=b.b;c.a=A;}
  c=lid(c,q,vec2(517.,642.),vec3(489.,484.,19.),vec2(503.,494.),9.,30.,-1.,uLid.x);
  c=lid(c,q,vec2(725.,846.),vec3(460.,413.,11.),vec2(477.,440.),9.,31.,1.,uLid.y);
  c.rgb*=c.a;
  // back light: brighten where the silhouette ends within a few pixels
  float ea=tex(q+vec2(-11,-9),2.).a, eb=tex(q+vec2(11,-9),2.).a;
  c.rgb+=(uRimA*(1.-ea)+uRimB*(1.-eb))*c.a*uRim;
  // streaks, blush and sleeve thorns as light sources
  float run=.6+.4*sin(q.y*.018-uT*3.)+uLevel*1.1;
  vec3 g=glo(q,0.).rgb*.55*run*c.a+glo(q,3.).rgb*.5*run+glo(q,5.).rgb*.65*run;
  c.rgb+=g*uNeon;
  c.a=clamp(c.a+max(g.r,max(g.g,g.b))*uNeon*.25,0.,1.);
  o=vec4(min(c.rgb,1.),c.a);
}`;

// Streaks / blush / sleeve thorns picked out by colour, once, at half size.
function glowMap(img, extra) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], g = a[i + 1], b = a[i + 2], k = i / 4, px = (k % n) / n * 1299, py = (k / n | 0) / n * 1299;
    let out = [0, 0, 0];
    if (a[i + 3] > 200) {
      if (r - g > 85) out = b > 120 && r < 215 ? [232, 44, 128] : [255, 80, 130];
      else if (g - r > 45) out = [30, 190, 178];
      else if (r > 200 && b > 200 && py > 750 && py < 1060 && (px < 390 || px > 800)) out = [150, 215, 205];
    }
    a[i] = out[0]; a[i + 1] = out[1]; a[i + 2] = out[2]; a[i + 3] = 255;
  }
  x.putImageData(d, 0, 0); if (extra) x.drawImage(extra.glow, 0, 0, n, n); return c;
}

// Her drawing program for any WebGL2 context. render() fills the current viewport,
// n pixels square at (x, y), with a 10% margin around the artwork.
// extra: a dressed-up { img, glow } from season.js, or null.
export function puppet(gl, img, extra) {
  const { p, u } = program(gl, QUAD, FS), tex = [extra?.img || img, glowMap(img, extra)].map(src => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  });
  let nextBlink = 2.5, blinkAt = -9, wink = -9, glitch = 0, clock = 0;
  const lidCurve = s => s < 0 || s > .26 ? 0 : s < .08 ? s / .08 : s < .13 ? 1 : 1 - (s - .13) / .13;
  return {
    get glitching() { return glitch; },
    glitch(v = 1) { if (!still) glitch = Math.max(glitch, v); },
    wink() { if (!still) { wink = clock; glitch = Math.max(glitch, 1); } },
    render(n, t, dt, { gx = 0, gy = 0, wind = 0, level = 0, neon = 1, rim = .55, rimA = [.95, .25, .55], rimB = [.2, .85, .8], x = 0, y = 0 }) {
      clock = t; glitch *= Math.exp(-dt * 5);
      if (t > nextBlink) { blinkAt = t; nextBlink = t + 2.2 + Math.random() * 4.5; }
      const b = still ? 0 : lidCurve(t - blinkAt), w = lidCurve((t - wink) * .5);
      gl.useProgram(p); tex.forEach((q, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); });
      gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGlow, 1);
      gl.viewport(x, y, n, n); gl.uniform2f(u.uAt, x, y);
      gl.uniform2f(u.uRes, n, n); gl.uniform1f(u.uT, still ? 0 : t % 1000);
      gl.uniform2f(u.uGaze, gx * 13, gy * 4); gl.uniform2f(u.uLid, b, Math.max(b, w));
      gl.uniform1f(u.uTilt, still ? 0 : gx * .022 + Math.sin(t * .8) * .008);
      gl.uniform1f(u.uWind, wind); gl.uniform1f(u.uGlitch, glitch); gl.uniform1f(u.uLevel, level);
      gl.uniform1f(u.uNeon, neon); gl.uniform1f(u.uRim, rim);
      gl.uniform3fv(u.uRimA, rimA); gl.uniform3fv(u.uRimB, rimB);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// Her on the home page: a canvas laid over the plain image inside `el`.
export async function her(el, opt = {}) {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return { draw() {}, glitch() {} };
  const pic = el.querySelector('img'), img = await loadImage(pic.dataset.plain || pic.src), doll = puppet(gl, img, await dress(img));
  el.append(canvas);
  let shown = false, gx = 0, gy = 0, wind = 0, lastX = pointer.x;
  const me = {
    get whole() { return shown && doll.glitching < .01; }, // true while she hides what is behind her
    glitch: doll.glitch,
    draw(t, dt, level = 0, sharp = 2) {
      const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, sharp);
      const n = Math.min(1400, Math.max(1, Math.round(r.width * k)));
      if (canvas.width !== n) canvas.width = canvas.height = n;
      const ex = r.left + r.width * .52, ey = r.top + r.height * .4;
      const f = v => Math.max(-1, Math.min(1, v / (r.width * .55)));
      gx += (f(pointer.x - ex) - gx) * .2; gy += (f(pointer.y - ey) - gy) * .2;
      wind += (Math.max(-1, Math.min(1, (pointer.x - lastX) / 40)) - wind) * .06; lastX = pointer.x;
      doll.render(n, t, dt, { gx, gy, wind, level, ...opt });
      if (!shown) { shown = true; el.classList.add('live'); } // hide the flat image only once a frame exists
    },
  };
  canvas.addEventListener('webglcontextlost', () => { el.classList.remove('live'); canvas.remove(); me.draw = () => {}; });
  el.addEventListener('click', doll.wink);
  return me;
}
