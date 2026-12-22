import { QUAD, program, pointer, loop, still, coarse } from './gl.js';
import { her } from './her.js';
import { sound, readSound, soundButton } from './audio.js';

// A pointed-arch nave, raymarched. uHead puts the vanishing point (and the
// rose window) exactly behind her head at any screen size; uSize is her height.
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes,uHead,uLook; uniform float uSize,uT,uBass,uLevel,uCam,uSpin,uFlash; uniform vec3 uTint; uniform int uSteps;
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
  float dg=abs(abs(z)-BAY*.5*clamp(abs(p.x)/W,0.,1.))-.045;     // diagonal ribs
  if(p.y>H)d=min(d,max(v-.12,dg*.8));
  vec2 c=vec2(abs(p.x)-W+.12,z);float a=atan(c.y,c.x);
  d=min(d,length(c)-.27-.035*cos(a*8.));                        // clustered pillars
  d=min(d,max(length(c)-.42,abs(p.y-H+.1)-.09));                // capitals
  d=min(d,max(length(c)-.44,p.y-.35));
  return min(d,p.y);
}
// stained glass: cells separated by lead
vec4 rose(vec2 p){
  float r=length(p)/RR,a=atan(p.y,p.x)+uSpin,TAU=6.28318;
  if(r>1.)return vec4(0);
  vec3 c;float lead=1.;
  float n=r<.2?6.:r<.62?12.:24.,s=TAU/n,k=floor(a/s),f=(fract(a/s)-.5)*s*r;
  float hw=s*r*.5; lead=min(lead,hw-abs(f));
  if(r<.2){c=CRM;lead=min(lead,.2-r);}
  else if(r<.62){                                               // twelve pointed petals
    float y=(r-.2)/.42,pet=(1.-pow(y,2.2))*.2*smoothstep(-.12,.35,y)+.012;
    float d=pet-abs(f);c=d>0.?(mod(k,2.)<.5?PNK:TLI):mix(TEA,RAS,mod(k,2.))*.7;lead=min(lead,min(abs(d)*1.1,min(r-.2,.62-r)));
    if(d>0.){float q=length(vec2(f,r-.47));c=q<.035?CRM:c;lead=min(lead,abs(q-.035));}
  }else{                                                        // ring of roundels
    vec2 q=vec2(f,r-.8);float d=length(q)-.088;
    c=d<0.?(mod(k,3.)<.5?PNK:mod(k,3.)<1.5?TLI:RAS*1.2):mix(RAS,TEA,step(.8,r))*.6;
    lead=min(lead,min(abs(d),min(r-.62,1.-r)));
    if(d<0.){float t=length(q)-.035;c=t<0.?CRM*.9:c;lead=min(lead,abs(t));}
  }
  c*=.72+.5*noise(p*7.+k)+.25*noise(p*40.);
  float beat=1.+uBass*.9*smoothstep(.5,0.,abs(fract(r-uT*.6)-.5));
  c=mix(c,c*uTint*1.6,uFlash*.6);
  return vec4(c*beat*smoothstep(.004,.016,lead),1.);
}
vec3 tube(float id){return mod(id,2.)<.5?RAS*1.5+vec3(.1,0,.05):TEA*1.5;}
float pulse(float z){return .35+.9*pow(.5+.5*sin(z*.9-uT*1.6),6.)+uBass*1.3;}
vec3 shade(vec3 p,vec3 rd,out float refl){
  refl=0.;vec2 e=vec2(.004,0);
  vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  if(p.z>END-.03){vec4 r=rose(p.xy-vec2(0,RY));if(r.a>0.)return r.rgb*2.1;
    float d=length(p.xy-vec2(0,RY))-RR;return RAS*.5*exp(-d*3.5)+vec3(.02,.018,.022)+CRM*.35*smoothstep(.03,.0,abs(d-.09));}
  vec3 toR=vec3(0,RY,END-.6)-p;float dr=length(toR);toR/=dr;
  float dif=max(dot(n,toR),0.);
  float ao=clamp(map(p+n*.25)/.25,0.,1.);
  vec3 stone=vec3(.16,.145,.165)*(.65+.5*noise(p.yz*vec2(3.,5.)+p.x*4.));
  float jy=fract(p.y*1.6),jl=smoothstep(.0,.03,jy)*smoothstep(1.,.97,jy);if(p.y<H)stone*=.55+.45*jl;
  vec3 c=stone*(mix(RAS,PNK,.4)*2.6*dif*(6./(3.+dr*dr*.35))+vec3(.05,.045,.06))*ao;
  float id=floor((p.z+BAY*.5)/BAY),z=bayz(p.z),v=vault(p);
  c+=stone*tube(id)*pulse(id*BAY)*1.5/(1.+z*z*26.)*ao;          // neon spill on stone
  if(p.y>.03&&v<.05&&p.y<H+.6){                                 // side lancets
    float lz=abs(p.z-(floor(p.z/BAY)+.5)*BAY),yy=p.y-.9,w=.36;
    float top=2.2,s=yy<top?w-lz:(w+.5)-length(vec2(lz+.5,yy-top));
    if(yy>0.&&s>0.){vec2 g=vec2(p.z*7.,p.y*3.5);g.x+=mod(floor(g.y),2.)*.5;vec2 ce=fract(g)-.5;float k=hash(floor(g)+id);
      vec3 gl=k<.35?TEA:k<.7?RAS*.8:k<.9?TLI*.7:PNK;float l=smoothstep(.5,.42,max(abs(ce.x),abs(ce.y)))*smoothstep(0.,.04,s);
      c=gl*l*(.55+.4*noise(g*.8+uT*.15))*(1.+uLevel*.7);}
  }
  if(p.y<.02){refl=.62;vec2 g=abs(fract(p.xz*1.1)-.5);c*=.4+.6*smoothstep(.5,.485,max(g.x,g.y));}
  return c;
}
vec3 trace(vec3 ro,vec3 rd,int steps,out vec3 hit,out float refl){
  float t=.02,te=rd.z>.001?(END-ro.z)/rd.z:40.;vec3 g=vec3(0);
  for(int i=0;i<steps;i++){
    vec3 p=ro+rd*t;float d=map(p);
    if(p.y>.4){float z=bayz(p.z),id=floor((p.z+BAY*.5)/BAY),v=vault(p)-.27;float q=p.y>H-.2?length(vec2(v,z)):length(vec2(abs(p.x)-W+.42,z));
      g+=tube(id)*pulse(id*BAY)*(.0011/(.0009+q*q)+.012*exp(-q*3.))*min(d,.4);}
    if(d<.0018*t+.001)break;t+=d*.86;if(t>te){t=te;break;}
  }
  hit=ro+rd*t;vec3 c=shade(hit,rd,refl);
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
    c+=trace(hit+n*.02,r2,uSteps/2,h2,x)*fr*refl;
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

const canvas = document.getElementById('nave'), figure = document.querySelector('.her');
const wave = soundButton(document.getElementById('sound'));
const links = [...document.querySelectorAll('.links a')];
const tints = [[1, .93, .84], [.98, .2, .42], [.15, .78, .7]];
let tint = tints[0].slice(), aim = tints[0], flash = 0, hover = 0, spin = 0, nave = null;

try {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (gl) { nave = { gl, ...program(gl, QUAD, FS) }; gl.useProgram(nave.p); }
  canvas.addEventListener('webglcontextlost', () => { nave = null; });
} catch (e) { console.error(e); }

const she = await her(figure, { rim: .55 }).catch(e => (console.error(e), { draw() {}, glitch() {} }));
links.forEach((a, i) => {
  const on = () => { aim = tints[i]; hover = 1; she.glitch(.55); redraw(); }, off = () => { hover = 0; redraw(); };
  a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
  a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
});

// Resolution follows the frame rate, so a weak phone stays smooth.
// ?q=0.8 locks it (handy for screenshots).
const locked = +new URLSearchParams(location.search).get('q') || 0;
const scales = [.3, .4, .5, .62, .75, .9, 1.1, 1.35];
let level = coarse ? 3 : 4, slow = 0, frames = 0, ceiling = scales.length - 1, start = null;

function draw(t, dt) {
  start ??= t; readSound(); wave();
  she.draw(t, dt, sound.bass);
  if (!nave) return;
  const { gl, u } = nave;
  if (!locked && !still) {
    slow += dt;
    if (++frames === 45) {
      const ms = slow / 45 * 1000; slow = frames = 0;
      if (ms > 21 && level > 0) { level--; ceiling = level; } else if (ms < 17.6 && level < ceiling) level++;
    }
  }
  const s = locked || (still ? 1 : scales[level]), w = Math.max(1, canvas.clientWidth * s | 0), h = Math.max(1, canvas.clientHeight * s | 0);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  const b = figure.getBoundingClientRect(), k = 1 - Math.exp(-dt * 5), T = still ? 6 : t;
  flash += (hover - flash) * k; for (let i = 0; i < 3; i++) tint[i] += (aim[i] - tint[i]) * k;
  spin += dt * (.035 + flash * .5 + sound.bass * .25);
  const intro = still ? 1 : 1 - (1 - Math.min(1, (t - start) / 3.6)) ** 4;
  gl.uniform2f(u.uRes, w, h);
  gl.uniform2f(u.uHead, (b.left + b.width * .52) * s, h - (b.top + b.height * .36) * s);
  gl.uniform1f(u.uSize, b.height * s); gl.uniform1f(u.uT, T % 1000);
  gl.uniform2f(u.uLook, still ? 0 : pointer.x / innerWidth * 2 - 1, still ? 0 : 1 - pointer.y / innerHeight * 2);
  gl.uniform1f(u.uBass, sound.bass); gl.uniform1f(u.uLevel, sound.level);
  gl.uniform1f(u.uCam, -13 + 13.5 * intro + (still ? 0 : Math.sin(t * .25) * .25));
  gl.uniform1f(u.uSpin, spin); gl.uniform1f(u.uFlash, flash); gl.uniform3fv(u.uTint, tint);
  gl.uniform1i(u.uSteps, coarse ? 54 : 72);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const redraw = loop(draw);
