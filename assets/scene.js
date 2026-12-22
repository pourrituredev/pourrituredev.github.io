// The cathedral itself, as GLSL shared by the home page and the walkable version.
// Define WALK before it for the closed hall with pedestals, dais and exit.
import { DEFINE } from './season.js';
export const SCENE = `${DEFINE}
uniform float uT,uBass,uLevel,uSpin,uFlash,uPulse[32]; uniform vec3 uTint;
const float W=3.35,H=3.7,BAY=1.9,END=13.,RY=3.5,RR=2.95;
const vec3 RAS=vec3(.72,.07,.32),TEA=vec3(.03,.50,.46),PNK=vec3(.98,.30,.52),TLI=vec3(.22,.74,.68),CRM=vec3(1.,.93,.84);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float vault(vec3 p){float x=abs(p.x);return p.y<H?W-x:(W+1.7)-length(vec2(x+1.7,p.y-H));}
float bayz(float z){return mod(z+BAY*.5,BAY)-BAY*.5;}
#ifdef WALK
// Only in the walkable version: a back wall, three pedestals and her dais.
const float BACK=-23.; const vec3 DAIS=vec3(0.,0.,10.6);
const vec2 PED[3]=vec2[3](vec2(-1.55,-9.),vec2(1.55,-3.),vec2(-1.55,3.));
const vec3 PCOL[3]=vec3[3](vec3(1.,.85,.8),vec3(.98,.2,.45),vec3(.15,.75,.68));
uniform vec3 uHot; uniform sampler2D uAtlas; uniform vec4 uSign;
float props(vec3 p){
  float d=9.;
  for(int i=0;i<3;i++){vec2 q=abs(p.xz-PED[i]);float o=max(max(q.x,q.y),(q.x+q.y)*.7071);d=min(d,max(o-mix(.34,.24,smoothstep(.0,.5,p.y)),p.y-.8));}
  float r=length(p.xz-DAIS.xz);return min(d,min(max(r-1.75,p.y-.18),max(r-1.35,p.y-.36)));
}
#endif
#ifdef XMAS
// Christmas: snowdrifts, trees with gifts in every other bay of each side, strings of bulbs.
const vec3 GLD=vec3(1.,.66,.22),SNW=vec3(.62,.66,.84);
vec3 bulbCol(float k){k=mod(k,4.);return k<.5?PNK*1.2:k<1.5?TLI*1.2:k<2.5?GLD*1.2:CRM;}
float drift(vec3 p){float x=abs(p.x);if(x<1.7)return 0.;return smoothstep(1.7,3.2,x)*(.24+.07*sin(p.z*1.7+p.x)+.04*sin(p.z*4.3));}
vec3 treeAt(vec3 p){return vec3(abs(p.x)-2.62,p.y-.2,mod(p.z-BAY*(p.x<0.?.5:1.5)+BAY,BAY*2.)-BAY);}
float star(vec3 p){p.y-=2.29;                                   // five points
  p.x=abs(p.x);const vec2 a=vec2(.809,-.588),b=vec2(-.809,-.588);vec2 v=p.xy;v-=2.*max(dot(a,v),0.)*a;v-=2.*max(dot(b,v),0.)*b;v.x=abs(v.x);v.y-=.17;
  vec2 ba=.45*vec2(.588,.809)-vec2(0,1);float h=clamp(dot(v,ba)/dot(ba,ba),0.,.17);return max(length(v-ba*h)*sign(v.y*ba.x-v.x*ba.y),abs(p.z)-.03)*.8;}
float tree(vec3 q){float r=length(q.xz),b=max(r-.66,q.y-2.6);if(b>.35)return b;
  float s=fract(q.y*2.2),d=max((r-(2.15-q.y)*.27-.13*(.6-s))*.55,max(q.y-2.15,.12-q.y));
  return q.y>1.9?min(d,star(q)):min(d,max(r-.07,q.y-.3));}
vec3 giftAt(vec3 q){return vec3(q.x+.2,q.y-.14,abs(q.z)-.66);}
float gift(vec3 g){g=abs(g);return max(max(g.x,g.z),g.y)-.17;}
vec3 bulbAt(vec3 p,out float k){k=floor(p.z/BAY*8.);float z=(k+.5)/8.,u=fract(z);return vec3(abs(p.x)-W+.5,p.y-3.42+2.3*u*(1.-u),p.z-z*BAY);}
float twinkle(float k){return .55+.45*sin(uT*(1.3+hash(vec2(k,4.))*2.)+k*2.4);}
vec3 flakes(vec2 uv){                                           // falling snow, five depths
  float a=0.;for(int i=0;i<5;i++){float k=float(i),s=4.5+k*4.;vec2 q=uv*s+vec2(sin(uT*.4+k*1.7)*.5+k*3.3,uT*(.75+k*.22));vec2 id=floor(q);float n=hash(id+k*17.);
    vec2 w=fract(q)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.6;if(n>.5)a+=smoothstep(.05+.05*n,.01,length(w))*(.75-k*.09);}
  return vec3(.95,.93,1.)*a*.8;}
#endif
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
#ifdef WALK
  d=min(d,props(p));
#endif
#ifdef XMAS
  float ax=abs(p.x);if(ax<1.6||p.y>3.2)d=min(d,max(1.9-ax,p.y-2.8));  // well clear of the trees: a safe distance is enough
  else{vec3 q=treeAt(p);d=min(d,tree(q));if(p.y<1.)d=min(d,gift(giftAt(q)));}
  if(p.y>2.5&&p.y<3.8){if(ax>2.3){float k;d=min(d,length(bulbAt(p,k))-.026);}else d=min(d,2.8-ax);}
  return min(d,(p.y-drift(p))*.9);
#endif
  return min(d,p.y);
}
// the rose window, rebuilt as a projected machine: rings of light that counter-rotate
float ln(float d,float w){d=abs(d);return smoothstep(w,w*.3,d)+.3*exp(-d*26.);}
vec4 rose(vec2 p){
  float r=length(p)/RR,a=atan(p.y,p.x),TAU=6.28318; if(r>1.)return vec4(0);
  vec3 c=mix(vec3(.05,.006,.03),vec3(.0,.035,.036),r);
  c+=TLI*.05*smoothstep(.46,.5,abs(fract(p.x*4.)-.5))+TLI*.05*smoothstep(.46,.5,abs(fract(p.y*4.)-.5));
  float s=TAU/12.,b=a+uSpin,k=floor(b/s),f=(fract(b/s)-.5)*s*r;
#ifdef XMAS
  if(r<.61){                                                    // a six-armed snowflake
    float w=TAU/6.,g=(fract(b/w)-.5)*w;vec2 q=r*vec2(cos(g),abs(sin(g)));float d=q.y;
    for(int i=0;i<4;i++){float x=.14+.12*float(i),n=i==0?.09:.17-.032*float(i);vec2 v=q-vec2(x,0.);d=min(d,length(v-vec2(.5,.866)*clamp(dot(v,vec2(.5,.866)),0.,n)));}
    c+=mix(CRM,TLI,r*.9)*ln(d-.006,.013)*1.35+PNK*exp(-d*16.)*.3;}
#else
  if(r>.2&&r<.62){                                              // twelve blades
    float y=(r-.2)/.42,pet=(1.-pow(y,2.2))*.2*smoothstep(-.12,.35,y)+.012,d=abs(f)-pet;vec3 q=mod(k,2.)<.5?PNK:TLI;
    if(d<0.)c+=q*(.24+.2*step(.5,fract(r*46.-uT*1.5))+.3*y*y);
    c+=q*ln(d,.011)*1.25; c+=CRM*ln(length(vec2(f,r-.45))-.028,.009)*step(d,0.);
  }
#endif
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
#ifdef WALK
  if(p.z<BACK+.03){                                             // back wall: neon sign over the exit portal
    vec2 q=vec2(-p.x,p.y);float dd=q.y<1.9?.95-abs(q.x):1.75-length(vec2(abs(q.x)+.8,q.y-1.9));vec3 b=vec3(.03,.024,.036)*(.7+.6*noise(q*3.));
    b*=.5+.5*smoothstep(.0,.03,abs(fract(q.y*1.25)-.5))*smoothstep(.0,.03,abs(fract(q.x*.8)-.5));
    if(dd>0.){vec2 v=q-vec2(0,1.4);float l=length(v*vec2(1.2,.8)),a=atan(v.y,v.x),w=fract(1.2/(l+.25)-uT*.35);
      b=mix(PNK,TLI,.5+.5*sin(a*2.+1./(l+.2)-uT))*(.25+.9*smoothstep(.75,1.,w)+.5*step(.6,hash(vec2(floor(a*9.),floor(1.6/(l+.25)-uT*.8)))))+CRM*exp(-l*4.5)*1.4;}
    b+=(PNK*ln(dd,.05)+TLI*ln(dd+.16,.02))*1.5;
    vec2 g=(q-vec2(0.,4.55))/vec2(6.2,1.55)+.5;if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){vec4 m=texture(uAtlas,uSign.xy+g*uSign.zw);b=b*(1.-m.a)+m.rgb*1.35;}
    b+=RAS*.35*exp(-length((q-vec2(0.,4.5))*vec2(.45,1.))*1.3);return b;}
#endif
#ifdef XMAS
  vec3 tq=treeAt(p),gq=giftAt(tq);float bk;
  if(p.y>2.5&&p.y<3.8&&length(bulbAt(p,bk))<.06)return bulbCol(bk)*(.4+1.5*twinkle(bk)*pow(max(dot(-rd,n),0.),1.5))+CRM*pow(max(dot(-rd,n),0.),9.)*twinkle(bk);
  float key=max(dot(n,normalize(vec3(0,RY,END-.6)-p)),0.);
  if(tq.y>2.&&star(tq)<.035)return GLD*(1.2+.9*max(n.y,0.))+CRM*.7*smoothstep(.12,.0,length(tq.xy-vec2(0,2.29)));
  if(tree(tq)<.03){                                            // needles, lights, snow
    float a=atan(tq.z,tq.x);vec3 c=vec3(.012,.075,.07)*(.5+noise(vec2(a*14.,tq.y*22.)))*(1.+key*3.);
    float w=smoothstep(.34,.52,n.y+(noise(vec2(a*5.,tq.y*7.))-.5)*.45);c=mix(c,SNW*(.22+key*.6)+RAS*.1,w);
    vec2 g=vec2(a*2.3+tq.y*1.5,tq.y*5.),ci=floor(g),cf=fract(g)-.5;float k=floor(hash(ci+1.)*40.),l=length(cf*vec2(max(.25,(2.15-tq.y)*.5),1.));
    return c+bulbCol(k)*(smoothstep(.17,.07,l)*1.9+exp(-l*7.)*.45)*twinkle(k)*step(.12,tq.y);}
  if(gift(gq)<.03){vec3 g=abs(gq);float top=step(.165,g.y),rb=min(min(g.x,g.z),1.);
    vec3 q=mod(floor(p.z/BAY)+step(0.,tq.z),2.)<.5?RAS:TEA;return mix(q*(.35+key*1.2+.25*top),GLD*1.1+CRM*.25,smoothstep(.045,.03,rb));}
  float dh=drift(p),snow=max(p.y<dh+.03?smoothstep(.01,.05,dh):0.,smoothstep(.5,.85,n.y)*step(.1,p.y)*step(p.y,H+.2));
#endif
  vec3 toR=vec3(0,RY,END-.6)-p;float dr=length(toR);toR/=dr;
  float dif=max(dot(n,toR),0.);
  float ao=clamp(map(p+n*.25)/.25,0.,1.);
  // black metal plates with seams and tiny status lights
  vec3 stone=vec3(.115,.105,.135)*(.85+.3*noise(p.yz*vec2(3.,5.)+p.x*4.));
  float jy=fract(p.y*1.25),jl=smoothstep(.0,.025,jy)*smoothstep(1.,.975,jy);if(p.y<H)stone*=.4+.6*jl;
  vec3 led=vec3(0);{vec2 g=vec2((p.z+p.x)*6.,p.y*5.),ci=floor(g),cf=fract(g)-.5;float k=hash(ci+3.);if(p.y<H&&p.y>.3&&k>.955)led=(k>.98?PNK:TLI)*smoothstep(.16,.05,max(abs(cf.x),abs(cf.y)))*step(.3,hash(ci+floor(uT*2.)))*1.6;}
#ifdef XMAS
  stone=mix(stone,SNW*(.72+.28*noise(p.xz*9.)),snow);led*=1.-snow;
#endif
  vec3 c=stone*(mix(RAS,PNK,.4)*2.6*dif*(6./(3.+dr*dr*.35))+vec3(.05,.045,.06))*ao;
  vec3 rr=reflect(rd,n);c+=(mix(PNK,CRM,.3)*pow(max(dot(rr,toR),0.),22.)*(p.y>H?.22:.9)+TEA*.25*pow(1.-max(dot(-rd,n),0.),3.))*ao
#ifdef XMAS
    *(1.-snow*.85)+stone*snow*vec3(.13,.15,.2)
#endif
    ;
  float id=floor((p.z+BAY*.5)/BAY),z=bayz(p.z),v=vault(p);
  c+=stone*tube(id)*pulse(id)*2./(1.+z*z*22.)*ao+led;      // neon spill on the plates
  float az=abs(z);if(p.y>.4&&(p.y>H-.1?v>.2&&v<.3:abs(p.x)<W-.3)&&az<.07){   // the tubes themselves
    float k=smoothstep(.05,.03,az);
#ifdef XMAS
    float cane=smoothstep(.46,.54,abs(fract((p.y+W-abs(p.x)+z*1.5)*1.25-uT*.12)*2.-1.));  // candy canes
    c=mix(c,mix(tube(id)*1.7,CRM*1.5,cane),k)*(k>.5?.75+pulse(id)*.45:1.);
#else
    c=mix(c,tube(id)*1.6+CRM*.75*smoothstep(.028,.008,az),k)*(k>.5?.75+pulse(id)*.45:1.);
#endif
  }
  if(p.y>.03&&v<.05&&p.y<H+.6){                                 // side lancets
    float lz=abs(p.z-(floor(p.z/BAY)+.5)*BAY),yy=p.y-.9,w=.36;
    float top=2.2,s=yy<top?w-lz:(w+.5)-length(vec2(lz+.5,yy-top));
    if(yy>0.&&s>0.){                                            // screens of falling code
      vec2 g=vec2(p.z*9.,p.y*6.);vec2 ci=floor(g),cf=fract(g);float sp=1.5+hash(vec2(ci.x,id))*3.,hd=fract(-ci.y*.045-uT*sp*.06+hash(vec2(ci.x,id+9.))+0.);
      vec2 b=floor(cf*vec2(4.,5.));float on=step(.5,hash(b+ci*7.+floor(uT*(1.+3.*hash(ci)))))*step(b.x,2.5)*step(b.y,3.5);
      vec3 q=mod(id,2.)<.5?TLI:PNK;float br=pow(1.-hd,3.);c=q*.05+on*mix(q,CRM,smoothstep(.9,1.,1.-hd))*(br*1.5+.08)*(1.+uLevel);}
    c+=(mod(id,2.)<.5?TLI:PNK)*ln(s,.025)*.9*step(-.12,s)*step(-.05,yy)*step(p.y,H+.5);}
#ifdef WALK
  for(int i=0;i<3;i++){vec2 q=p.xz-PED[i];float d2=dot(q,q);if(d2<9.){float y=p.y-1.55;c+=PCOL[i]*(stone*5.*(.6+uHot[i])/(1.+(d2+y*y)*4.));
    if(p.y>.03&&p.y<.83&&d2<.2)c+=PCOL[i]*(ln(p.y-.77,.03)*1.6+ln(p.y-.08,.02)*.7)*(.7+uHot[i]);}}
  float dr2=length(p.xz-DAIS.xz);if(p.y>.03&&p.y<.4&&dr2<1.8)c+=(TLI*ln(p.y-.13,.02)+PNK*ln(p.y-.31,.02))*1.2+(p.y>.355?PNK*ln(dr2-1.2,.03)+TLI*.25*smoothstep(1.2,.0,dr2):vec3(0));
#endif
  if(p.y<.02){refl=.62;vec2 g=abs(fract(p.xz*1.1)-.5);c*=.4+.6*smoothstep(.5,.485,max(g.x,g.y));
    float gx=abs(abs(p.x)-1.55),pk=pow(fract(p.z*.16-uT*.45+step(0.,p.x)*.4),7.);   // light rails to the altar
    c+=(p.x<0.?PNK:TLI)*(smoothstep(.03,.012,gx)*(.4+pk*2.5)+exp(-gx*9.)*(.05+pk*.4));
    float gz=abs(bayz(p.z));c+=mix(PNK,TLI,.5)*smoothstep(.022,.008,gz)*.28*step(abs(p.x),1.55);
#ifdef XMAS
    float pt=smoothstep(.5,.75,noise(p.xz*1.3)*.7+noise(p.xz*5.)*.3+smoothstep(1.,1.75,abs(p.x))*.6);  // patches of snow on the ice
    vec3 lit=SNW*(tube(id)*pulse(id)*1.1/(1.+z*z*9.)+mix(RAS,PNK,.4)*dif*(6./(3.+dr*dr*.35))*1.6+vec3(.12,.14,.19));c=mix(c,lit,pt*.8);refl*=1.-pt*.85;
#endif
  }
  return c;
}
vec3 trace(vec3 ro,vec3 rd,int steps,out vec3 hit,out float refl){
  float t=.02,te=rd.z>.001?(END-ro.z)/rd.z:40.;
#ifdef WALK
  if(rd.z<-.001)te=(BACK-ro.z)/rd.z;te=min(te,60.);
#endif
  vec3 g=vec3(0);
  for(int i=0;i<steps;i++){
    vec3 p=ro+rd*t;float d=map(p);
    if(p.y>.4){float z=bayz(p.z),id=floor((p.z+BAY*.5)/BAY),v=vault(p)-.27;float q=p.y>H-.2?length(vec2(v,z)):length(vec2(abs(p.x)-W+.42,z));
      g+=tube(id)*pulse(id)*(.0011/(.0009+q*q)*clamp(d,.035,.4)+.012*exp(-q*3.)*min(d,.4));}
#ifdef XMAS
    if(p.y>2.4&&p.y<3.8&&abs(p.x)>2.){float k;vec3 e=bulbAt(p,k);g+=bulbCol(k)*twinkle(k)*.0022/(.004+dot(e,e))*min(d,.25);}
    if(p.y>1.9&&p.y<3.&&abs(p.x)>1.7){vec3 e=treeAt(p)-vec3(0,2.27,0);g+=GLD*.009/(.02+dot(e,e))*min(d,.3);}
#endif
    if(d<.0018*t+.001)break;t+=d*.86;if(t>te){t=te;break;}
  }
  hit=ro+rd*t;vec3 c=shade(hit,rd,refl);if(hit.y>H)c*=mix(.3,1.,smoothstep(1.5,7.,t));
  float f=1.-exp(-t*.055);c=mix(c,vec3(.13,.03,.08)+RAS*.12*uLevel,f*.55);
  return c+g;
}
`;

// Brightness of each arch's neon: a wave running to the altar, plus the kick drum.
const pulses = new Float32Array(32);
export function setPulses(gl, u, t, bass) {
  for (let i = 0; i < 32; i++) pulses[i] = .35 + .9 * (.5 + .5 * Math.sin((i - 16) * 1.9 * .9 - t * 1.6)) ** 6 + bass * 1.3;
  gl.uniform1fv(u['uPulse[0]'], pulses);
}
