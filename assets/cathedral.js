import { QUAD, program, pointer, loop, still, coarse } from './gl.js';
import { her } from './her.js';
import { quality } from './quality.js';
import { solid } from './solid.js';
import { sound, readSound, soundButton } from './audio.js';

// A pointed-arch nave of black metal and neon, raymarched. uHead puts the vanishing point (and the
// rose window) exactly behind her head at any screen size; uSize is her height.
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes,uHead,uLook; uniform float uSize,uT,uBass,uLevel,uCam,uSpin,uFlash; uniform vec3 uTint; uniform int uSteps,uMirror; uniform float uPulse[32];
out vec4 o;
const float W=3.35,H=3.7,BAY=1.9,END=13.,RY=3.5,RR=2.95;
const vec3 RAS=vec3(.72,.07,.32),TEA=vec3(.03,.50,.46),PNK=vec3(.98,.30,.52),TLI=vec3(.22,.74,.68),CRM=vec3(1.,.93,.84);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float vault(vec3 p){float x=abs(p.x);return p.y<H?W-x:(W+1.7)-length(vec2(x+1.7,p.y-H));}
float bayz(float z){return mod(z+BAY*.5,BAY)-BAY*.5;}
float map(vec3 p){
  float v=vault(p),z=bayz(p.z),d=v;
  d=min(d,max(v-.24,abs(z)-.12));                              // transverse ribs
  if(p.y>H)d=min(d,max(v-.12,(abs(abs(z)-BAY*.5*clamp(abs(p.x)/W,0.,1.))-.045)*.8));  // diagonal ribs
  vec2 c=vec2(abs(p.x)-W+.12,z);float lc=length(c);
  if(lc-.44<d){                                                 // only near a pillar:
    d=min(d,lc-.27-.035*cos(atan(c.y,c.x)*8.));    // clustered shaft
    d=min(d,max(lc-.42,abs(p.y-H+.1)-.09));                     // capital
    d=min(d,max(lc-.44,p.y-.35));                               // foot
  }
  return min(d,p.y);
}
// the rose window, rebuilt as a projected machine: rings of light that counter-rotate
float ln(float d,float w){d=abs(d);return smoothstep(w,w*.3,d)+.3*exp(-d*26.);}
vec4 rose(vec2 p){
  float r=length(p)/RR,a=atan(p.y,p.x),TAU=6.28318; if(r>1.)return vec4(0);
  vec3 c=mix(vec3(.05,.006,.03),vec3(.0,.035,.036),r);
  c+=TLI*.05*smoothstep(.46,.5,abs(fract(p.x*4.)-.5))+TLI*.05*smoothstep(.46,.5,abs(fract(p.y*4.)-.5));
  float s=TAU/12.,b=a+uSpin,k=floor(b/s),f=(fract(b/s)-.5)*s*r;
  if(r>.2&&r<.62){                                              // twelve blades
    float y=(r-.2)/.42,pet=(1.-pow(y,2.2))*.2*smoothstep(-.12,.35,y)+.012,d=abs(f)-pet;vec3 q=mod(k,2.)<.5?PNK:TLI;
    if(d<0.)c+=q*(.24+.2*step(.5,fract(r*46.-uT*1.5))+.3*y*y);
    c+=q*ln(d,.011)*1.25; c+=CRM*ln(length(vec2(f,r-.45))-.028,.009)*step(d,0.);
  }
  s=TAU/72.;b=a-uSpin*2.2;k=floor(b/s);f=abs(fract(b/s)-.5);    // ticks
  if(r>.645&&r<.69+.03*step(.8,hash(vec2(k,2.))))c+=mix(TLI,CRM,step(5.5,mod(k,6.)))*smoothstep(.34,.26,f)*1.1;
  s=TAU/96.;b=a+uSpin*.8;k=floor(b/s);float row=floor((r-.74)/.045);  // data ring
  if(row>=0.&&row<3.){float on=step(.46,hash(vec2(k*1.7+row*31.,floor(uT*(1.+hash(vec2(k,row))*4.))))),fr=fract((r-.74)/.045);
    vec3 q=mod(floor(k/8.),3.)<1.?PNK:mod(floor(k/8.),3.)<2.?TLI:RAS*1.3;
    c+=q*on*step(mod(k,8.),6.5)*smoothstep(.42,.32,abs(fract(b/s)-.5))*smoothstep(.42,.32,abs(fr-.5))*.95;}
  s=TAU/6.;b=a-uSpin*1.4;f=fract(b/s);if(r>.915&&r<.955)c+=PNK*step(f,.72)*(.7+.6*smoothstep(.5,.72,f));  // arcs
  c+=CRM*(smoothstep(.13,.0,r)*1.2+ln(r-.17,.012))+TLI*ln(r-.625,.007)+PNK*ln(r-.72,.007)+TLI*ln(r-.89,.007)+PNK*ln(r-.985,.012)*1.2;
  float w=fract(uT*.35);c+=PNK*exp(-abs(r-w)*22.)*(1.-w)*(.35+uBass*2.);  // shockwave
  c*=.9+.1*sin(p.y*90.+uT*6.);
  c=mix(c,(c*.45+dot(c,vec3(.4)))*uTint,uFlash*.7);
  return vec4(c*(1.+uBass*.5),1.);
}
vec3 tube(float id){return mod(id,2.)<.5?RAS*1.5+vec3(.1,0,.05):TEA*1.5;}
float pulse(float id){return uPulse[int(id)+16];}  // brightness of each arch, worked out once per frame on the CPU
vec3 shade(vec3 p,vec3 rd,out float refl){
  refl=0.;if(p.z>END-.03){vec4 r=rose(p.xy-vec2(0,RY));if(r.a>0.)return r.rgb*2.1;
    float d=length(p.xy-vec2(0,RY))-RR;return RAS*.5*exp(-d*3.5)+vec3(.02,.018,.022)+CRM*.35*smoothstep(.03,.0,abs(d-.09));}
  vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  vec3 toR=vec3(0,RY,END-.6)-p;float dr=length(toR);toR/=dr;
  float dif=max(dot(n,toR),0.);
  float ao=clamp(map(p+n*.25)/.25,0.,1.);
  // black metal plates with seams and tiny status lights
  vec3 stone=vec3(.115,.105,.135)*(.85+.3*noise(p.yz*vec2(3.,5.)+p.x*4.));
  float jy=fract(p.y*1.25),jl=smoothstep(.0,.025,jy)*smoothstep(1.,.975,jy);if(p.y<H)stone*=.4+.6*jl;
  vec3 led=vec3(0);{vec2 g=vec2((p.z+p.x)*6.,p.y*5.),ci=floor(g),cf=fract(g)-.5;float k=hash(ci+3.);if(p.y<H&&p.y>.3&&k>.955)led=(k>.98?PNK:TLI)*smoothstep(.16,.05,max(abs(cf.x),abs(cf.y)))*step(.3,hash(ci+floor(uT*2.)))*1.6;}
  vec3 c=stone*(mix(RAS,PNK,.4)*2.6*dif*(6./(3.+dr*dr*.35))+vec3(.05,.045,.06))*ao;
  vec3 rr=reflect(rd,n);c+=(mix(PNK,CRM,.3)*pow(max(dot(rr,toR),0.),22.)*(p.y>H?.22:.9)+TEA*.25*pow(1.-max(dot(-rd,n),0.),3.))*ao;
  float id=floor((p.z+BAY*.5)/BAY),z=bayz(p.z),v=vault(p);
  c+=stone*tube(id)*pulse(id)*2./(1.+z*z*22.)*ao+led;      // neon spill on the plates
  float az=abs(z);if(p.y>.4&&(p.y>H-.1?v>.2&&v<.3:abs(p.x)<W-.3)&&az<.07){   // the tubes themselves
    float k=smoothstep(.05,.03,az);c=mix(c,tube(id)*1.6+CRM*.75*smoothstep(.028,.008,az),k)*(k>.5?.75+pulse(id)*.45:1.);}
  if(p.y>.03&&v<.05&&p.y<H+.6){                                 // side lancets
    float lz=abs(p.z-(floor(p.z/BAY)+.5)*BAY),yy=p.y-.9,w=.36;
    float top=2.2,s=yy<top?w-lz:(w+.5)-length(vec2(lz+.5,yy-top));
    if(yy>0.&&s>0.){                                            // screens of falling code
      vec2 g=vec2(p.z*9.,p.y*6.);vec2 ci=floor(g),cf=fract(g);float sp=1.5+hash(vec2(ci.x,id))*3.,hd=fract(-ci.y*.045-uT*sp*.06+hash(vec2(ci.x,id+9.))+0.);
      vec2 b=floor(cf*vec2(4.,5.));float on=step(.5,hash(b+ci*7.+floor(uT*(1.+3.*hash(ci)))))*step(b.x,2.5)*step(b.y,3.5);
      vec3 q=mod(id,2.)<.5?TLI:PNK;float br=pow(1.-hd,3.);c=q*.05+on*mix(q,CRM,smoothstep(.9,1.,1.-hd))*(br*1.5+.08)*(1.+uLevel);}
    c+=(mod(id,2.)<.5?TLI:PNK)*ln(s,.025)*.9*step(-.12,s)*step(-.05,yy)*step(p.y,H+.5);}
  if(p.y<.02){refl=.62;vec2 g=abs(fract(p.xz*1.1)-.5);c*=.4+.6*smoothstep(.5,.485,max(g.x,g.y));
    float gx=abs(abs(p.x)-1.55),pk=pow(fract(p.z*.16-uT*.45+step(0.,p.x)*.4),7.);   // light rails to the altar
    c+=(p.x<0.?PNK:TLI)*(smoothstep(.03,.012,gx)*(.4+pk*2.5)+exp(-gx*9.)*(.05+pk*.4));
    float gz=abs(bayz(p.z));c+=mix(PNK,TLI,.5)*smoothstep(.022,.008,gz)*.28*step(abs(p.x),1.55);}
  return c;
}
vec3 trace(vec3 ro,vec3 rd,int steps,out vec3 hit,out float refl){
  float t=.02,te=rd.z>.001?(END-ro.z)/rd.z:40.;vec3 g=vec3(0);
  for(int i=0;i<steps;i++){
    vec3 p=ro+rd*t;float d=map(p);
    if(p.y>.4){float z=bayz(p.z),id=floor((p.z+BAY*.5)/BAY),v=vault(p)-.27;float q=p.y>H-.2?length(vec2(v,z)):length(vec2(abs(p.x)-W+.42,z));
      g+=tube(id)*pulse(id)*(.0011/(.0009+q*q)*clamp(d,.035,.4)+.012*exp(-q*3.)*min(d,.4));}
    if(d<.0018*t+.001)break;t+=d*.86;if(t>te){t=te;break;}
  }
  hit=ro+rd*t;vec3 c=shade(hit,rd,refl);if(hit.y>H)c*=mix(.3,1.,smoothstep(1.5,7.,t));
  float f=1.-exp(-t*.055);c=mix(c,vec3(.13,.03,.08)+RAS*.12*uLevel,f*.55);
  return c+g;
}
void main(){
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
  for(int i=0;i<3;i++){float k=float(i),s=9.+k*7.;vec2 q=uv*s+vec2(sin(uT*.3+k)*.6,uT*(.35+k*.16));vec2 id=floor(q);float n=hash(id+k*17.);  // ash
    vec2 w=fract(q)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.7;if(n>.8)c+=mix(PNK,TLI,step(.9,n))*smoothstep(.06,.0,length(w))*.55*(.5+.5*sin(uT*2.+n*90.));}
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
let redraw = () => {};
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
const pulses = new Float32Array(32);
const root = document.documentElement;
let start = null, tickN = 0, drawn = '';

function draw(t, dt) {
  readSound(); wave();
  const { low, scale: s, steps, mirror, sharp, every } = q.now;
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
  for (let i = 0; i < 32; i++) pulses[i] = .35 + .9 * (.5 + .5 * Math.sin((i - 16) * 1.9 * .9 - T % 1000 * 1.6)) ** 6 + sound.bass * 1.3;
  gl.uniform1fv(u['uPulse[0]'], pulses);
  gl.uniform1f(u.uBass, sound.bass); gl.uniform1f(u.uLevel, sound.level);
  gl.uniform1f(u.uCam, -13 + 13.5 * intro + (still ? 0 : Math.sin(t * .25) * .25));
  gl.uniform1f(u.uSpin, spin); gl.uniform1f(u.uFlash, flash); gl.uniform3fv(u.uTint, tint);
  gl.uniform1i(u.uSteps, coarse ? Math.min(steps, 54) : steps); gl.uniform1i(u.uMirror, mirror);
  gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
  // she only counts as cover while whole, not mid-glitch
  visible(w, h, s, she.whole ? b : null, links.map(a => a.getBoundingClientRect()), (x, y, rw, rh) => { gl.scissor(x, y, rw, rh); gl.drawArrays(gl.TRIANGLES, 0, 3); });
}
redraw = loop(draw);
