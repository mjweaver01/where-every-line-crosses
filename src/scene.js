// The scene behind "the homily in 3D". One value, s, runs from 0 to 8 as the page scrolls:
// section i is centred at s = i + 0.5. Everything that moves reads its value from a track of [s, value] keys.
// The thread of the story is a line: lines draw the five solids, the crossed circles and the wheels, and then
// every line crosses at the cross. At the end six panes laid out as a cross fold up into the city, a cube.

const SOURCES = [
  'https://cdn.jsdelivr.net/npm/three@0.185.1/build/three.module.min.js',
  'https://unpkg.com/three@0.185.1/build/three.module.min.js'
];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tallQ = matchMedia('(max-width: 820px), (max-aspect-ratio: 21/20)');

async function loadThree() {
  for (const src of SOURCES) { try { return await import(src); } catch (e) { /* try the next host */ } }
  return null;
}

// ---------- small maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function track(keys) {
  keys = keys.map(([s, v]) => [s, typeof v === 'string' ? hex(v) : v]);
  return s => {
    if (s <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [s0, a] = keys[i - 1], [s1, b] = keys[i], t = ease((s - s0) / (s1 - s0));
      return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], t)) : lerp(a, b, t);
    }
    return keys[keys.length - 1][1];
  };
}
let seedN = 7;
const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * Math.cos(6.2832 * rnd());

// ---------- the story, as keys ----------
const T = {
  cam: track([
    [0, [7.6, 3.4, 9.4]], [.5, [6.4, 3.2, 9.7]], [.72, [5.2, 2.8, 10.2]],
    [1.15, [-.6, .5, 11.8]], [1.8, [1.6, 1.1, 11.2]],
    [2.12, [5.4, 4.4, 10.6]], [2.4, [4.2, 3.5, 8.9]], [2.64, [2, 14, 12]], [2.86, [3.4, 14, 11.6]],
    [3.2, [9, 5, 25]], [3.85, [-7, 2.6, 23]],
    [4.1, [0, 0, 16]], [4.24, [0, 0, 15]], [4.38, [4.6, 3.6, 15]], [4.6, [3.4, -1.5, 16.6]], [4.84, [-2.4, -2.4, 16.2]],
    [5.12, [7, 3.5, 24]], [5.36, [0, -3.6, 28]], [5.8, [0, -6.2, 30]],
    [6.2, [-2.5, 2.4, 44]], [6.8, [2.5, 3, 43]],
    [7.02, [0, -.6, 24]], [7.4, [7.4, 2.6, 10.2]], [8, [4.4, 1.6, 11.4]]
  ]),
  aim: track([
    [4, [0, 0, 0]], [4.6, [0, 1.2, 0]], [4.84, [0, 1.2, 0]], [5.12, [0, 0, 0]], [5.36, [0, -1.6, 0]], [5.8, [0, -1.6, 0]],
    [6.2, [0, -2.8, 0]], [6.8, [0, -2.8, 0]], [7.02, [0, -1.5, 0]], [7.35, [0, 0, 0]]
  ]),
  lift: track([[3.9, .165], [4.5, .215], [4.86, .215], [5.2, .165]]),                 // on a tall screen: how far above the middle, and how much further back
  back: track([[4.4, 1], [4.6, 1.16], [4.86, 1.16], [5.1, 1]]),
  shift: track([[5.95, .17], [6.2, .2], [6.8, .2], [7, .17]]),                      // on a wide screen: how far to the right
  wide: track([[5.95, 1], [6.2, 1.12], [6.8, 1.12], [7, 1]]),
  look: track([[5.1, 1], [5.4, .12], [6.85, .2], [7.3, 1]]),                       // how far a drag turns the view
  top: track([[.7, '#1a2c92'], [1.1, '#15247c'], [2.6, '#101c66'], [3.1, '#080d38'], [3.9, '#090d3a'], [4.2, '#231d58'], [4.85, '#2a2160'], [5.1, '#0d1250'], [5.42, '#1b2170'], [6.5, '#232a80'], [6.84, '#2c358e'], [7.1, '#6f9bdc']]),
  bot: track([[.7, '#0b1246'], [2.6, '#070c34'], [3.1, '#03051c'], [3.9, '#04061e'], [4.2, '#0e0b2e'], [4.85, '#120c30'], [5.1, '#0a0a34'], [5.42, '#a34a6c'], [6.5, '#b4587a'], [6.84, '#d4808a'], [7.1, '#ffe0cd']]),
  glow: track([[.7, '#4560e6'], [2.6, '#4f68de'], [3.1, '#232f8a'], [3.95, '#232f8a'], [4.2, '#6a4a9a'], [4.55, '#b4553a'], [4.85, '#b4553a'], [5.1, '#5a5fd6'], [5.42, '#ffb79c'], [6.8, '#ffc0a6'], [7.1, '#fffaf0']]),
  glowAmt: track([[.7, .8], [1.3, .42], [2.2, .6], [2.8, .5], [3.2, .35], [4.2, .6], [4.85, .75], [5.2, .8], [5.45, .9]]),
  stars: track([[2.9, .85], [3.2, 1], [5.2, .9], [5.5, .55], [6.8, .4], [7, 0]]),
  land: track([[5.2, 0], [5.46, 1]]),
  day: track([[6.84, 0], [7.1, 1]]),
  nest: track([[.72, 1], [1.12, 0], [1.84, 0], [2.16, 1]]),                          // five solids: 0 in a ring, 1 inside one another
  solids: track([[2.44, 1], [2.6, 0]]),
  slip: track([[2.42, 0], [2.64, 1]]),                                              // planets leaving the spheres for ellipses
  cube: track([[2.44, 1], [2.6, 0], [6.86, 0], [7, 1]]),
  fold: track([[7.02, 0], [7.34, 1]]),
  gold: track([[3, 0], [6, 1]]),
  gates: track([[7.24, 0], [7.42, 1]]),
  orbits: track([[.55, .55], [.8, 0], [1.95, 0], [2.18, 1], [2.86, 1], [3, 0]]),
  bands: track([[3.96, 0], [4.12, 1], [4.86, 1], [5.02, 0]]),
  bend: track([[4.22, 0], [4.44, 1]]),
  eyes: track([[4.42, 0], [4.56, 1]]),
  throne: track([[4.5, 0], [4.64, 1], [4.86, 1], [5, 0]]),
  threads: track([[.5, .42], [.85, 0], [2.94, 0], [3.2, .8], [3.84, .8], [4, 0], [4.96, 0], [5.12, 1], [5.34, 1], [5.5, .3], [5.62, 0]]),
  reach: track([[.8, 1.7], [.9, .1], [2.95, .1], [3.4, .62], [3.9, .66], [4.95, .5], [5.3, 1.7]]),
  gather: track([[5.05, 0], [5.36, 1]]),
  sun: track([[.6, .45], [1, .4], [1.9, .4], [2.2, .3], [2.46, .3], [2.62, .95], [2.86, .95], [3.05, 0], [4.02, 0], [4.18, .6], [4.42, .6], [4.6, 1.15], [4.84, 1.15], [5.06, .7], [5.36, 2.6], [5.56, 1.5], [6.84, 1.4], [7.04, 1.6], [7.4, 1.25]]),
  sunCol: track([[4.44, '#fff0dc'], [4.58, '#ff9a5e'], [4.86, '#ffa56a'], [5.1, '#fff0e2']]),
  body: track([[5.32, 0], [5.42, 1]]),                                              // the wooden cross
  slim: track([[5.36, .5], [5.54, .27]]),
  dusk: track([[5.38, 0], [5.56, 1]]),
  shrink: track([[6.98, 1], [7.3, .2]]),
  arms: track([[5.3, 0], [5.46, 1], [6.8, .7], [6.98, 0]]),
  hands: track([[6.05, 0], [6.26, 1], [6.8, 1], [6.95, 0]]),
  parts: track([[.72, 0], [1.1, 1], [1.8, 1], [2.14, 2], [2.86, 2], [3.16, 3], [3.86, 3], [4.16, 4], [4.86, 4], [5.34, 5], [5.86, 5], [6.24, 6], [6.84, 6], [7.3, 7]]),
  partA: track([[.6, .95], [1.1, .6], [2.2, .9], [3.3, .75], [4.3, 1], [5.3, .95], [6.4, 1], [6.9, .8], [7.2, .7]]),
  partCol: track([[.7, '#cfdcff'], [3.9, '#d6e0ff'], [4.4, '#ffb98a'], [4.86, '#ffb27c'], [5.2, '#ffe3dc'], [6.2, '#ffd9b0'], [7.1, '#fff4d6']]),
  ink: track([[6.94, 0], [7.02, 1]])
};
// where the still pictures stand for people who have asked for less motion
const STILLS = [.5, 1.5, 2.36, 2.74, 3.55, 4.2, 4.72, 5.62, 6.5, 7.55];

// ---------- shaders ----------
const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const LINE_V = `
attribute vec3 a,b;attribute vec4 e;           // e: start and end along the line, seed, brightness
uniform vec2 res;uniform float width,cap,minW,maxW,bend,rad;varying vec2 q;varying float len,hw,u,seed,lum;
vec3 curl(vec3 p){if(rad<=0.)return p;float k=max(bend,.002);return vec3(rad/k*sin(k*p.x),p.y,-rad/k*(1.-cos(k*p.x))+rad*smoothstep(0.,1.,bend));}
void main(){
 vec4 A=modelViewMatrix*vec4(curl(a),1.),B=modelViewMatrix*vec4(curl(b),1.);
 float n=-.08;float ua=e.x,ub=e.y;
 if(A.z>n&&B.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(A.z>n){float k=(n-A.z)/(B.z-A.z);A=mix(A,B,k);ua=mix(ua,ub,k);}
 if(B.z>n){float k=(n-B.z)/(A.z-B.z);B=mix(B,A,k);ub=mix(ub,ua,k);}
 vec4 P=projectionMatrix*A,Q=projectionMatrix*B;
 vec2 p=P.xy/P.w*res*.5,r=Q.xy/Q.w*res*.5,d=r-p;len=length(d);d=len>1e-3?d/len:vec2(1,0);
 bool end=position.x>.5;vec4 C=end?Q:P;
 float scale=projectionMatrix[1][1]*res.y*.5;
 hw=clamp(width*scale/C.w,minW,maxW);
 float ext=hw*8.;float side=position.y;vec2 nrm=vec2(-d.y,d.x);
 vec2 c=(end?r:p)+nrm*side*ext+d*(end?1.:-1.)*ext*cap;
 q=vec2(end?len+ext*cap:-ext*cap,side*ext);u=end?ub:ua;seed=e.z;lum=e.w;
 gl_Position=vec4(c/(res*.5)*C.w,C.z,C.w);}`;
const LINE_F = `
uniform vec3 col;uniform float alpha,ink,reveal,time,flow,cap,rad,bend;varying vec2 q;varying float len,hw,u,seed,lum;
void main(){
 float dx=cap>.5?max(max(-q.x,q.x-len),0.):0.;float d=length(vec2(dx,q.y));
 float core=1.-smoothstep(hw-.7,hw+.7,d);float g=d/(hw*8.);float halo=pow(max(1.-g,0.),3.)*.3;
 float a=core*.78+halo;
 if(rad>0.)a*=mix(smoothstep(.02,.3,u)*smoothstep(.98,.7,u),1.,bend);
 float rv=flow>0.?reveal*(.7+.6*seed):reveal;a*=smoothstep(u-.02,u+.02,rv);if(flow>0.)a*=1.+1.6*exp(-abs(rv-u)*40.)*step(rv,.98);
 float fl=1.;
 if(flow>0.){float h=fract(time*(.05+.05*seed)+seed*7.);float k=fract(h-u);fl=.2+1.5*exp(-k*9.)*smoothstep(0.,.02,k);fl*=smoothstep(0.,.16,u)*(1.-.72*smoothstep(.62,1.,u));}
 a*=alpha*lum*mix(1.,fl,flow);
 if(a<.002)discard;
 gl_FragColor=vec4(col*a,min(a,1.)*ink);}`;

const PANE_V = `varying vec3 vW,vN;varying vec2 vU;attribute float fid;varying float vF;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vF=fid;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const PANE_F = `
uniform vec3 tint;uniform float alpha,gold,gates,time,square;uniform vec3 eye;varying vec3 vW,vN;varying vec2 vU;varying float vF;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
void main(){
 vec3 V=normalize(eye-vW),N=normalize(vN);float f=1.-abs(dot(N,V));
 float fr=pow(f,2.4);
 vec3 sheen=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+f*1.1+dot(N,vec3(.31,.47,.19))));
 vec3 c=mix(tint,mix(tint,sheen,.55)+.15,fr);
 float edge=0.;if(square>.5){vec2 m=min(vU,1.-vU);edge=exp(-min(m.x,m.y)*9.);}
 float a=(.055+.42*fr+edge*.16)*alpha;
 vec3 o=c*a;float k=.35;
 if(gold>0.){
  // clear gold, with a border of jewels and three open gates in each of the four walls
  vec2 m=min(vU,1.-vU);float e=min(m.x,m.y);float al=.3+.34*fr;
  vec3 g=mix(vec3(1.,.80,.42),vec3(1.,.95,.76),fr+.28*exp(-e*5.));
  float pat=smoothstep(.012,.0,abs(e-.105))+smoothstep(.01,.0,abs(e-.04));
  float F=floor(vF+.5);bool wall=F<2.5||F>4.5;vec2 p=vU;if(F>4.5)p.y=1.-p.y;
  float jew=0.;vec3 jc=vec3(0.);
  {float along=(m.x<m.y)?vU.y:vU.x;float n=12.;float id=floor(along*n);vec2 z=vec2((fract(along*n)-.5)/n,e-.072);float r=length(z*vec2(1.,1.15));
   float w=h2(vec2(id,F*3.+(m.x<m.y?1.:2.))).x;jc=w<.2?vec3(.85,.08,.18):w<.4?vec3(.10,.28,.85):w<.6?vec3(.05,.60,.42):w<.8?vec3(.62,.30,.85):vec3(.98,.55,.20);
   jew=smoothstep(.021,.016,r);jc+=vec3(.7)*smoothstep(.012,.0,length(z-vec2(-.006,.006)));}
  g=mix(g,vec3(.72,.44,.12),pat*.75);al=max(al,pat*.75);g=mix(g,jc,jew);al=max(al,jew*.95);
  if(wall){float x=(p.x-.5)/.25;float id=clamp(floor(x+.5),-1.,1.);vec2 z=vec2((x-id)*.25,p.y-.13);float h=.15;float d=z.y>h?length(z-vec2(0.,h))-.056:abs(z.x)-.056;if(z.y<0.)d=max(d,-z.y);
   float door=smoothstep(.004,-.004,d)*gates;float jamb=smoothstep(.018,.008,abs(d-.006))*gates;
   g=mix(g,vec3(1.,.99,.94),door);al=mix(al,.34,door);g=mix(g,vec3(.66,.38,.09),jamb*.9);al=max(al,jamb*.9);}
  o=mix(o,g*al*alpha,gold);k=mix(k,1.,gold);a=mix(a,al*alpha,gold);
 }
 gl_FragColor=vec4(o,a*k);}`;

const PART_V = `
attribute float id;attribute vec4 sd;uniform highp sampler2D tp,tc;uniform float pa,pb,pf,time,px,alpha,size;varying float vA;varying vec3 vS;
vec3 at(float s,out float m){ivec2 k=ivec2(int(mod(id,128.)),int(floor(id/128.))+64*int(s));vec4 p=texelFetch(tp,k,0),c=texelFetch(tc,k,0);
 float w=c.w*time,cs=cos(w),sn=sin(w);vec3 d=p.xyz-c.xyz;d=vec3(d.x*cs+d.z*sn,d.y,d.z*cs-d.x*sn);m=p.w;return c.xyz+d;}
void main(){float ma,mb;vec3 A=at(pa,ma),B=at(pb,mb);
 float f=smoothstep(0.,1.,clamp(pf*1.5-sd.x*.5,0.,1.));float mid=f*(1.-f)*4.;
 vec3 p=mix(A,B,f);p+=mid*(sd.yzw-.5)*vec3(3.4,3.4,3.4);
 p+=.05*vec3(sin(time*.5+sd.x*40.),cos(time*.4+sd.y*40.),sin(time*.3+sd.z*40.));
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
 float z=max(-v.z,.2);float m=mix(ma,mb,f);
 float s=size*m*px/z;gl_PointSize=clamp(s,1.6*px/900.+1.,px*.045);
 float tw=.72+.28*sin(time*(1.+sd.y*2.)+sd.z*50.);
 vA=alpha*tw*clamp(s/2.,.25,1.)*smoothstep(.2,1.2,z)*clamp(m*1.6,0.,1.);vS=sd.yzw;}`;
const PART_F = `
uniform vec3 col;varying float vA;varying vec3 vS;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=(exp(-r*9.)+.22*pow(1.-r,2.))*vA;
 gl_FragColor=vec4(mix(col,vec3(1.),exp(-r*16.)*.7)*a,0.);}`;

const SKY_F = `
uniform vec3 top,bot,glow;uniform vec2 gpos;uniform float gamt,asp,hills,horizon,time,day;varying vec2 p;${NOISE}
void main(){
 float y=clamp(p.y*.5+.5,0.,1.);
 float yy=mix(y,clamp((p.y-horizon)/(1.25-horizon),0.,1.),hills);
 vec3 c=mix(bot,top,smoothstep(0.,1.,yy));
 vec2 d=(p-gpos)*vec2(asp,1.);float r=length(d);
 float neb=fbm(vec3(p*vec2(asp,1.)*1.3,time*.012));
 c+=glow*gamt*(1.-hills)*(exp(-r*2.1)*.55+.16*smoothstep(.35,.9,neb)*exp(-r*.7));
 float sunA=hills*(exp(-r*mix(3.4,2.4,day))*.7+exp(-r*r*60.)*.6);c=mix(c,glow,clamp(sunA,0.,1.));
 if(hills>0.){for(int i=0;i<3;i++){float k=float(i);float hh=horizon+(.11-.036*k)*(.35+fbm(vec3(p.x*asp*(1.1+k*.55)+k*9.3,k*3.,0.))*1.25)-.015;
   vec3 hc=mix(mix(vec3(.50,.24,.46),vec3(.22,.12,.34),k*.45),mix(vec3(.80,.76,.88),vec3(.62,.60,.78),k*.42),day);hc=mix(hc,glow,exp(-r*(3.4-1.2*day))*.7);
   c=mix(c,hc,hills*smoothstep(.0045,-.0045,p.y-hh)*.85);}}
 c+=(hash(vec3(gl_FragCoord.xy,1.))-.5)/160.;
 gl_FragColor=vec4(c,1.);}`;

const BAND_V = `uniform float bend,rad,turn;varying vec3 vW,vN;varying vec2 vU;varying float vE;
void main(){vE=uv.x;float k=max(bend,.002);float t=position.x;vec3 p=vec3(rad/k*sin(k*t),position.y,-rad/k*(1.-cos(k*t))+rad*smoothstep(0.,1.,bend));vec3 n=vec3(sin(k*t),0.,cos(k*t));
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vU=vec2(uv.x+turn,uv.y);vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const BAND_F = `
uniform float alpha,time,seed,eyes,bend;uniform vec3 eye;varying vec3 vW,vN;varying vec2 vU;varying float vE;
float almond(vec2 p,float w,float h){p=abs(p);return p.y/h-(1.-p.x*p.x/(w*w));}
void main(){
 vec3 V=normalize(eye-vW),N=normalize(vN);float f=1.-abs(dot(N,V));
 vec3 light=vec3(.80,.87,1.);vec3 beryl=mix(vec3(.14,.58,.64),vec3(.75,.95,.86),pow(f,2.));
 float n=24.;float x=vU.x*n;float id=floor(x);vec2 p=vec2(fract(x)-.5,(vU.y-.5)*1.02);
 float bl=smoothstep(0.,.08,abs(fract(time*.07+fract(sin(id*12.9+seed*7.)*43758.5))-.5)*2.-.02);
 float lid=almond(p,.42,.27*mix(.1,1.,bl)+.004);float line=exp(-abs(lid)*8.)*step(abs(p.x),.44);float inside=smoothstep(.06,-.06,lid);
 float r=length(p);float iris=smoothstep(.185,.165,r),pup=smoothstep(.085,.07,r);
 vec3 plain=light*(.16+.5*pow(f,2.)+.25*exp(-pow((vU.y-.5)*5.,2.)));float a=.12;
 vec3 c=beryl*(.16+.5*pow(f,2.));
 c+=vec3(1.,.86,.66)*line*.9;
 c+=inside*mix(vec3(.80,.86,.82)*.46,mix(vec3(1.,.56,.24),vec3(.05,.02,.06),pup),iris);
 c+=inside*vec3(1.1)*smoothstep(.036,.02,length(p-vec2(.05,.055)));
 c=mix(plain,c,eyes);a+=eyes*(.1+inside*.7);
 float face=dot(N,V)>0.?1.:.4;float back=mix(1.,face,eyes)*mix(smoothstep(.02,.3,vE)*smoothstep(.98,.7,vE),1.,bend);
 gl_FragColor=vec4(c*alpha*back,a*alpha*.8*back);}`;
// the throne: sapphire, a rainbow round about it, and on it a figure of light with no face
const THRONE_F = `uniform float alpha,time;varying vec2 p;${NOISE}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec2 q,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float t=clamp(dot(q-a,d)/dot(d,d),0.,1.);return length(q-a-d*t)-mix(r1,r2,t);}
void main(){
 vec2 q=p;float R=length((q-vec2(0.,-.16))*vec2(1.,.96));
 float t=(R-.66)/.17;vec3 bow=clamp(abs(fract(vec3(0.,.667,.333)+.8*(1.-t))*6.-3.)-1.,0.,1.);
 float bA=sin(3.1416*clamp(t,0.,1.));bA*=bA*smoothstep(-.5,.25,q.y)*.5;
 vec3 o=mix(bow,vec3(1.),.22)*bA;float a=bA*.15;
 // the throne: a high back, a broad seat and three steps, all of sapphire
 float w=.235+.03*q.y;float top=.36+.13*sqrt(max(1.-pow(q.x/w,2.),0.));
 float back=max(abs(q.x)-w,max(q.y-top,-.3-q.y));
 float arm=max(abs(abs(q.x)-.315)-.04,max(q.y+.10,-.34-q.y));
 float seat=max(abs(q.x)-.36,max(q.y+.26,-.47-q.y));
 float s1=max(abs(q.x)-.44,abs(q.y+.505)-.03),s2=max(abs(q.x)-.53,abs(q.y+.575)-.03),s3=max(abs(q.x)-.62,abs(q.y+.645)-.03);
 float th=min(min(min(back,arm),seat),min(s1,min(s2,s3)));
 float in_=smoothstep(.008,-.008,th);float facet=.7+.6*noise(vec3(q*vec2(9.,5.),1.));
 vec3 sap=mix(vec3(.03,.07,.36),vec3(.13,.30,.88),smoothstep(-.7,.4,q.y))*facet+vec3(.35,.55,1.)*exp(-abs(th)*60.)*.4;
 o+=sap*in_*.8;a+=in_*.8;
 // the one who sits on it: light only, no face
 float head=length((q-vec2(0.,.20))*vec2(1.1,.92))-.056;
 float robe=cap(q,vec2(0.,.0),vec2(0.,-.16),.115,.13);
 robe=smin(robe,cap(q,vec2(-.075,-.23),vec2(.075,-.23),.085,.085),.08);
 robe=smin(robe,cap(q,vec2(0.,-.26),vec2(0.,-.43),.15,.17),.05);
 float fig=smin(head,robe,.045);float n=fbm(vec3(q*vec2(7.,3.)+vec2(0.,-time*.22),time*.1));
 float body=smoothstep(.045,-.075,fig+.05*(n-.5)),aura=exp(-max(fig,0.)*7.);
 vec3 amber=mix(vec3(1.,.46,.14),vec3(1.,.95,.84),smoothstep(-.52,.12,q.y));
 o=mix(o,amber*(.86+.4*n),body)+amber*aura*.42*(1.-body);a=mix(a,.95,body);
 float k=smoothstep(1.,.75,length(p));gl_FragColor=vec4(o*alpha*k,min(a,1.)*alpha*k);}`;
const FOLK_V = `attribute float side;varying vec3 vW,vN;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FOLK_F = `uniform float alpha;uniform vec3 eye;varying vec3 vW,vN;
void main(){vec3 N=normalize(vN),V=normalize(eye-vW),L=normalize(vec3(0.,0.,0.)-vW);float r=pow(1.-max(dot(N,V),0.),2.);
 vec3 c=vec3(.17,.09,.26)+vec3(1.,.70,.52)*(.75*max(dot(N,L),0.)+.2*max(N.y,0.)+.42*r);gl_FragColor=vec4(c*alpha,alpha);}`;

const BODY_F = `uniform float alpha,dusk;uniform vec3 eye;varying vec3 vW,vN;${NOISE}
void main(){vec3 N=normalize(vN),V=normalize(eye-vW);float side=1.-abs(N.z);
 float r=length(vW.xy)/3.464;vec3 light=mix(vec3(1.,.97,.92),vec3(1.,.72,.66),smoothstep(0.,2.4,r));
 float g=fbm(vec3(vW.x*2.2,vW.y*.35,vW.z*2.)*vec3(1.4));
 vec3 wood=mix(vec3(.17,.10,.20),vec3(.27,.17,.28),g);wood+=vec3(1.,.74,.6)*(side*.32+.42*exp(-r*2.6));
 gl_FragColor=vec4(mix(light,wood,dusk)*alpha,alpha);}`;

const GROUND_F = `uniform vec3 sun;uniform float alpha,slim,unit,day,dark;uniform vec3 eye;varying vec3 vW;${NOISE}
float box(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){
 float n=fbm(vec3(vW.x*.35,vW.z*.35,0.)),m=fbm(vec3(vW.x*2.4,vW.z*1.2,3.));
 float d=length(vW-eye);
 vec3 c=mix(mix(vec3(.27,.14,.36),vec3(.40,.20,.42),n),mix(vec3(.84,.78,.82),vec3(.95,.89,.85),n),day);c*=.93+.12*m;
 float gl=exp(-pow(vW.x/(5.+abs(vW.z-12.)*.32),2.))*exp(-abs(vW.z+6.)*.03);c+=mix(vec3(.62,.32,.26),vec3(.12,.1,.05),day)*gl;
 float sh=0.;
 if(vW.z>0.){float t=(0.-vW.z)/(sun.z-vW.z);vec2 h=mix(vW.xy,sun.xy,t);float w=slim*unit*.5;
  float q=min(box(h,vec2(0.,-.5*unit),vec2(w,2.*unit)),box(h,vec2(0.),vec2(1.5*unit,w)));
  float s=.03+vW.z*.011;sh=1.-smoothstep(-s,s,q);sh*=mix(.95,.6,clamp(vW.z/34.,0.,1.));}
 c=mix(c,vec3(.13,.07,.24),sh*dark);
 float a=alpha*exp(-pow(max(-vW.z,0.)/60.,2.))*(1.-smoothstep(60.,120.,abs(vW.x)));
 c=mix(c,mix(vec3(.72,.34,.46),vec3(1.,.90,.82),day),smoothstep(20.,95.,d)*.85);
 gl_FragColor=vec4(c*a,a);}`;

// ---------- start ----------
const THREE = await loadThree();
let engine = null;
if (THREE) try { engine = build(THREE); } catch (e) { console.warn('3D view unavailable:', e.message); }
if (!engine) root.classList.add('flat');

function build(THREE) {
  const canvas = document.getElementById('scene');
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return null;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  THREE.ColorManagement.enabled = false;
  const tall0 = tallQ.matches, small = Math.min(screen.width, screen.height) < 700;
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.sortObjects = true;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 400);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const U = { time: { value: 0 }, eye: { value: V(0, 0, 1) }, res: { value: new THREE.Vector2(1, 1) } };
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const mat = (vertexShader, fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...over, ...extra });
  const WORLD_V = `varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

  // glowing lines: every segment is one flat strip that always faces the viewer
  function lines(segs, { col = '#dfe9ff', width = .012, cap = 1, flow = 0, minW = .8, maxW = 5, order = 5 } = {}) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const n = segs.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), e = new Float32Array(n * 4);
    segs.forEach((s, i) => { a.set(s[0], i * 3); b.set(s[1], i * 3); e.set([s[2] ?? 0, s[3] ?? 1, s[4] ?? .5, s[5] ?? 1], i * 4); });
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('e', new THREE.InstancedBufferAttribute(e, 4));
    g.instanceCount = n;
    const m = new THREE.Mesh(g, mat(LINE_V, LINE_F, { col: { value: hex(col) }, width: { value: width }, cap: { value: cap }, flow: { value: flow }, minW: { value: minW * ratio * .62 }, maxW: { value: maxW * ratio * .5 }, alpha: { value: 1 }, ink: { value: 0 }, reveal: { value: 2 }, bend: { value: 0 }, rad: { value: 0 } }, { side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = order; return m;
  }
  const loop = (pts, seed = .5) => pts.map((p, i) => [p, pts[(i + 1) % pts.length], i / pts.length, (i + 1) / pts.length, seed]);
  const circle = (r, n = 128) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.28319) * r, 0, Math.sin(i / n * 6.28319) * r]);

  // ----- sky -----
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,1.,1.);}', SKY_F,
    { top: { value: [0, 0, 0] }, bot: { value: [0, 0, 0] }, glow: { value: [0, 0, 0] }, gpos: { value: new THREE.Vector2() }, gamt: { value: 1 }, asp: { value: 1 }, hills: { value: 0 }, day: { value: 0 }, horizon: { value: 0 } }, { depthTest: false }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ----- far stars -----
  const starG = new THREE.BufferGeometry(), SN = small ? 700 : 1500, sp = new Float32Array(SN * 3), sw = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { const v = V(gauss(), gauss(), gauss()).normalize().multiplyScalar(70 + 40 * rnd()); sp.set([v.x, v.y, v.z], i * 3); sw[i] = Math.pow(rnd(), 5) * 2.6 + .7; }
  starG.setAttribute('position', new THREE.BufferAttribute(sp, 3)); starG.setAttribute('w', new THREE.BufferAttribute(sw, 1));
  const stars = new THREE.Points(starG, mat('attribute float w;uniform float px,time;varying float a;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=w*px*1.7;a=.5+.4*sin(time*(.4+w*.3)+position.x*9.);}',
    'uniform float alpha;varying float a;void main(){float r=length(gl_PointCoord*2.-1.);float k=exp(-r*r*4.)*a*alpha;gl_FragColor=vec4(vec3(.88,.92,1.)*k,0.);}', { alpha: { value: 1 }, px: { value: ratio } }));
  stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

  // ----- the five solids -----
  const pane = (tint, square) => mat(PANE_V, PANE_F, { tint: { value: hex(tint) }, alpha: { value: 1 }, gold: { value: 0 }, gates: { value: 0 }, square: { value: square } }, { side: THREE.DoubleSide });
  const TINT = { fire: '#ff5b3a', air: '#cfe6ff', water: '#3d9dff', whole: '#c79cff', earth: '#f0a58c' };
  const ring = i => { const a = Math.PI / 2 - i * 2 * Math.PI / 5; return V(Math.cos(a) * 2.75, Math.sin(a) * 2.6 + .1, 0); };
  const edgesOf = geo => { const p = new THREE.EdgesGeometry(geo, 1).attributes.position, out = []; for (let i = 0; i < p.count; i += 2) out.push([[p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]]); return out; };
  // Kepler's own order from the outside in: cube, tetrahedron, dodecahedron, icosahedron, octahedron.
  // Each solid touches the sphere outside it with its corners and the sphere inside it with its faces.
  const R = [3]; for (const k of [.57735, .33333, .79465, .79465, .57735]) R.push(R[R.length - 1] * k);
  const kinds = [
    { id: 'whole', geo: new THREE.DodecahedronGeometry(1), at: ring(0), r: R[2] },
    { id: 'fire', geo: new THREE.TetrahedronGeometry(1), at: ring(1), r: R[1] },
    { id: 'air', geo: new THREE.OctahedronGeometry(1), at: ring(2), r: R[4] },
    { id: 'water', geo: new THREE.IcosahedronGeometry(1), at: ring(4), r: R[3] }
  ];
  kinds[1].geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 1, 1).normalize(), V(0, 1, 0))); kinds[1].geo.rotateY(.4);
  const order = { fire: 0, air: 1, water: 2, earth: 3, whole: 4 };
  for (const k of kinds) {
    k.obj = new THREE.Group(); k.geo.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(k.geo.attributes.position.count), 1));
    k.face = new THREE.Mesh(k.geo, pane(TINT[k.id], 0)); k.face.renderOrder = 2;
    k.seg = edgesOf(k.geo); k.edge = lines(k.seg, { col: TINT[k.id], width: .014, maxW: 4.5 });
    k.obj.add(k.face, k.edge); scene.add(k.obj);
  }
  // the cube is six hinged panes, so that it can open
  const H = .57735, SIDE = 2 * H, cubeObj = new THREE.Group(), rig = new THREE.Group(); cubeObj.add(rig); scene.add(cubeObj);
  const paneMat = pane(TINT.earth, 1), cubeEdges = [];
  const sq = [[[-H, -H, 0], [H, -H, 0]], [[H, -H, 0], [H, H, 0]], [[H, H, 0], [-H, H, 0]], [[-H, H, 0], [-H, -H, 0]]];
  function plate(parent, x, y, f) {
    const g = new THREE.PlaneGeometry(SIDE, SIDE); g.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(4).fill(f), 1));
    const m = new THREE.Mesh(g, paneMat), e = lines(sq, { col: '#ffd9c9', width: .014, maxW: 4.5 }); m.renderOrder = 3; m.position.set(x, y, 0); e.position.copy(m.position); parent.add(m, e); cubeEdges.push(e);
  }
  const hinge = (parent, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g); return g; };
  const back = hinge(rig, 0, 0); plate(back, 0, 0, 0);
  const hr = hinge(back, H, 0); plate(hr, H, 0, 1); const hl = hinge(back, -H, 0); plate(hl, -H, 0, 2);
  const ht = hinge(back, 0, H); plate(ht, 0, H, 3); const hb = hinge(back, 0, -H); plate(hb, 0, -H, 4); const hf = hinge(hb, 0, -SIDE); plate(hf, 0, -H, 5);
  const cubeSeg = [[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([a, b]) => [[[-H, a * H, b * H], [H, a * H, b * H]], [[a * H, -H, b * H], [a * H, H, b * H]], [[a * H, b * H, -H], [a * H, b * H, H]]]);

  // ----- orbits: Saturn in to Mercury. slip = 0: Kepler's first spheres. slip = 1: his ellipses, the Sun at one focus -----
  const orbits = new THREE.Group(); scene.add(orbits);
  const ELL = [[5.3, .17, 1.6], [4.05, .145, .3], [3, .2, 5.8], [2.1, .05, 1.8], [1.45, .02, 2.3], [.85, .52, 1.35]]; // half-length, stretch (drawn about three times the true value), direction
  const planets = ['Saturn', 'Jupiter', 'Mars', 'Earth', 'Venus', 'Mercury'].map((name, i) => {
    const g = new THREE.Group(), l = lines(loop(circle(1)), { col: '#ffe9d2', width: .008, cap: 0, minW: .7, maxW: 2.6 });
    g.add(l); const dot = glowSprite(['#ffe3b0', '#ffd9b8', '#ff8a5c', '#9fd0ff', '#fff3cf', '#e8e4e0'][i], .16); g.add(dot); orbits.add(g);
    return { name, r: R[i], ell: ELL[i], g, l, dot, w: .5 / Math.pow(R[i], 1.1), w2: 1.5 / Math.pow(ELL[i][0], 1.5), a: i * 2.1 };
  });
  function glowSprite(c, size) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`uniform float size;varying vec2 p;void main(){p=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=p*size;gl_Position=projectionMatrix*c;}`,
      `uniform vec3 col;uniform float alpha,rays,time;varying vec2 p;void main(){float r=length(p);if(r>1.)discard;float k=pow(1.-r,2.);float a=exp(-r*r*110.)*1.5+exp(-r*7.)*.8*k+k*k*.16;
       if(rays>0.){float t=atan(p.y,p.x);float s=.5+.5*sin(t*9.+time*.13);s*=.5+.5*sin(t*14.-time*.21);a+=rays*k*k*s*.26*smoothstep(.02,.2,r);
        vec2 q=abs(p);a+=rays*.5*k*(exp(-q.x*70.)+exp(-q.y*70.))*exp(-r*3.);}
       a*=alpha;gl_FragColor=vec4(mix(col,vec3(1.),exp(-r*14.))*a,0.);}`,
      { col: { value: hex(c) }, size: { value: size }, alpha: { value: 1 }, rays: { value: 0 } }, { depthTest: true }));
    m.renderOrder = 8; m.frustumCulled = false; return m;
  }
  const sun = glowSprite('#fff0dc', 3); sun.material.uniforms.rays.value = 1; sun.material.depthTest = false; scene.add(sun);

  // ----- two bands that cross like an X, bend into circles, and become a wheel in the middle of a wheel -----
  const strip = new THREE.PlaneGeometry(2 * Math.PI, .78, 200, 1), bandU = { alpha: { value: 0 }, bend: { value: 0 }, eyes: { value: 0 } };
  const wheels = new THREE.Group(); scene.add(wheels);
  const bands = [[3.15, 0, 1], [2.72, 5, -1]].map(([r, sd, dir]) => {
    const g = new THREE.Group(), m = new THREE.Mesh(strip, mat(BAND_V, BAND_F, { ...bandU, rad: { value: r }, turn: { value: 0 }, seed: { value: sd } }, { side: THREE.DoubleSide })); m.renderOrder = 4; m.frustumCulled = false;
    const e = [-.39, .39].map(y => { const pts = Array.from({ length: 161 }, (_, i) => [(i / 80 - 1) * Math.PI, y, 0]); const l = lines(pts.slice(1).map((p, i) => [pts[i], p, i / 160, (i + 1) / 160]), { col: '#ffe9cf', width: .018, cap: 0, maxW: 4 }); set0(l, 'rad', r); return l; });
    g.add(m, ...e); wheels.add(g); return { g, m, e, dir };
  });
  function set0(m, k, v) { m.material.uniforms[k].value = v; }
  const throne = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('uniform float size;varying vec2 p;void main(){p=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=p*size;gl_Position=projectionMatrix*c;}', THRONE_F, { alpha: { value: 0 }, size: { value: 3.3 } }, { depthTest: false }));
  throne.position.set(0, 4.35, 0); throne.renderOrder = 9; throne.frustumCulled = false; scene.add(throne);

  // ----- the threads: every one bends toward the centre along one of four arms -----
  const ARMS = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]];
  const bez = (p, t) => { const m = 1 - t; return [0, 1, 2].map(k => m * m * m * p[0][k] + 3 * m * m * t * p[1][k] + 3 * m * t * t * p[2][k] + t * t * t * p[3][k]); };
  const threadPts = [], tseg = [], TN = small ? 64 : 104;
  for (let i = 0; i < TN; i++) {
    const arm = ARMS[i % 4], side = arm[0] ? [0, 1, 0] : [1, 0, 0], far = 15 + 9 * rnd(), fan = (rnd() - .5) * 2, dep = (rnd() - .5) * 2;
    const p0 = [0, 1, 2].map(k => arm[k] * far + side[k] * fan * 13 + (k === 2 ? dep * 12 : 0)), p1 = [0, 1, 2].map(k => arm[k] * far * .55 + side[k] * (fan * 9 + 3 * gauss()) + (k === 2 ? dep * 9 : 0));
    const p2 = [0, 1, 2].map(k => arm[k] * (3.4 + 3 * rnd()) + side[k] * gauss() * .55 + (k === 2 ? gauss() * .4 : 0)), p = [p0, p1, p2, [0, 0, 0]];
    threadPts.push(p); const N = small ? 26 : 36, sd = rnd(), lum = .35 + .75 * rnd();
    for (let j = 0; j < N; j++) tseg.push([bez(p, j / N), bez(p, (j + 1) / N), j / N, (j + 1) / N, sd, lum]);
  }
  const threads = lines(tseg, { col: '#cdd8ff', width: .02, cap: 0, flow: 1, minW: .7, maxW: 3 }); scene.add(threads);
  // the strand of life rises along the lower arm
  const hx = (t, k) => { const y = -15.5 + 13.6 * t, r = .95 * (1 - .75 * ease((t - .6) / .4)), a = t * 17 + k * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const hseg = []; for (let j = 0; j < 150; j++) for (const k of [0, 1]) hseg.push([hx(j / 150, k), hx((j + 1) / 150, k), 0, 0, .5, .4 + .6 * j / 150]);
  const rung = []; for (let j = 2; j < 46; j++) { const t = j / 50, a = hx(t, 0), b = hx(t, 1), m = a.map((x, k) => (x + b[k]) / 2); rung.push([a, m, 0, 0, 0, .25 + .5 * t], [m, b, 0, 0, 1, .25 + .5 * t]); }
  const helix = new THREE.Group(), h1 = lines(hseg, { col: '#ff8f86', width: .035, cap: 0, maxW: 4 }), h2 = lines(rung, { col: '#ffd2c4', width: .02, cap: 0, maxW: 3 }); helix.add(h1, h2); scene.add(helix);

  // ----- the solid cross and the ground it stands on -----
  const UNIT = SIDE * 3, bodyM = mat(WORLD_V, BODY_F, { alpha: { value: 0 }, dusk: { value: 0 } }, { depthWrite: true });
  const box = new THREE.BoxGeometry(1, 1, 1), up = new THREE.Mesh(box, bodyM), across = new THREE.Mesh(box, bodyM), body = new THREE.Group(); up.renderOrder = across.renderOrder = 6; body.add(up, across); scene.add(body);
  const FLOOR = -2.5 * UNIT + .15, groundM = mat(WORLD_V, GROUND_F, { sun: { value: V(0, 12, -60) }, alpha: { value: 0 }, slim: { value: 1 }, unit: { value: UNIT }, day: { value: 0 }, dark: { value: 1 } });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), groundM); ground.rotation.x = -Math.PI / 2; ground.position.set(0, FLOOR, -30); ground.renderOrder = -6; scene.add(ground);

  // beams that carry the arms on past the edge of the view; below, the shadow on the ground does the same
  const beams = lines([[1.5, 0, 0], [-1.5, 0, 0], [0, 1.5, 0]].flatMap(e => { const d = e.map(Math.sign), n = 24, L = 70; return Array.from({ length: n }, (_, j) => { const f = k => e.map((x, q) => x * UNIT + d[q] * L * Math.pow(k / n, 2)); return [f(j), f(j + 1), 0, 0, .5, Math.pow(1 - j / n, 2.2)]; }); }), { col: '#ffe6d6', width: .05, cap: 0, maxW: 4, order: 5 }); scene.add(beams);
  // two gatherings, mirror images of one another, and the light that goes out to them
  const FN = small ? 44 : 70, folk = []; for (let i = 0; i < FN; i++) { const z = -3 + 17 * rnd(), x = 5.6 + 8.6 * Math.pow(rnd(), .9); folk.push([x, z, .85 + .35 * rnd()]); }
  const profile = [[0, 1.74], [.1, 1.71], [.155, 1.6], [.15, 1.49], [.1, 1.4], [.15, 1.36], [.27, 1.27], [.31, 1.05], [.33, .6], [.42, 0]].map(p => new THREE.Vector2(p[0], p[1]));
  const folkM = mat(FOLK_V, FOLK_F, { alpha: { value: 0 } }, { depthWrite: true }), crowd = new THREE.InstancedMesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(18), 12), folkM, FN * 2); crowd.renderOrder = 1; crowd.frustumCulled = false;
  const reachS = [], fm = new THREE.Matrix4();
  folk.forEach(([x, z, k], i) => { for (const d of [1, -1]) { crowd.setMatrixAt(i * 2 + (d > 0 ? 0 : 1), fm.makeScale(k * .95, k * .95, k * .95).setPosition(d * x, FLOOR, z));
    if (i % 3) continue; const p = [[d * 1.46 * UNIT, 0, .3], [d * (1.5 * UNIT + 1.5 + x * .35), .5, z * .2], [d * (x + .8), -1.5, z * .8], [d * x, FLOOR + 1.1 * k, z]], sd = (i * .618) % 1; for (let j = 0; j < 22; j++) reachS.push([bez(p, j / 22), bez(p, (j + 1) / 22), j / 22, (j + 1) / 22, sd, .6]); } });
  scene.add(crowd); const hands = lines(reachS, { col: '#ffd3ae', width: .03, cap: 0, flow: 1, minW: .6, maxW: 2.6 }); scene.add(hands);

  // ----- points of light: one set, a new arrangement for each part -----
  const MAXP = 8192, PN = small ? 3600 : 8192, dp = new Float32Array(MAXP * 8 * 4), dc = new Float32Array(MAXP * 8 * 4);
  const put = (s, i, p, size, c = [0, 0, 0], w = 0) => { const k = (s * MAXP + i) * 4; dp.set([p[0], p[1], p[2], size], k); dc.set([c[0], c[1], c[2], w], k); };
  const onEdge = seg => { const e = seg[Math.floor(rnd() * seg.length)], t = rnd(); return e[0].map((x, k) => lerp(x, e[1][k], t)); };
  const ringSolids = [...kinds.map(k => ({ seg: k.seg, at: k.at })), { seg: cubeSeg, at: ring(3) }];
  const disc = (r0, r1, th) => { const r = r0 + (r1 - r0) * Math.pow(rnd(), .8), a = rnd() * 6.2832; return [Math.cos(a) * r, gauss() * th, Math.sin(a) * r]; };
  for (let i = 0; i < MAXP; i++) {
    const big = Math.pow(rnd(), 7) * 1.6 + .55, q = rnd();
    // 0: a wide disc of dust round the nest
    if (q < .62) { const p = disc(3.6, 11, .16), r = Math.hypot(p[0], p[2]); put(0, i, p, big, undefined, .16 / Math.sqrt(r)); }
    else { const v = V(gauss(), gauss(), gauss()).multiplyScalar(4); put(0, i, [v.x, v.y, v.z], big * .8, undefined, .02); }
    // 1: the edges of the five solids
    { const k = ringSolids[i % 5], e = onEdge(k.seg), c = [k.at.x, k.at.y, 0]; put(1, i, i % 3 ? e.map((x, j) => x * .95 + gauss() * .035 + c[j]) : disc(4.2, 12, .5), .45, i % 3 ? c : undefined, i % 3 ? .25 : .02); }
    // 2: a band of fixed stars outside Saturn
    { const a = rnd() * 6.2832, r = 6.6 + Math.abs(gauss()) * 1.8; put(2, i, [Math.cos(a) * r, gauss() * .35, Math.sin(a) * r], big, undefined, .025); }
    // 3: loose points far out along the threads; none has reached the middle
    { const p = bez(threadPts[i % TN], Math.pow(rnd(), 1.3) * .6); put(3, i, p.map(x => x + gauss() * .35), big * .9, undefined, .012); }
    // 4: a whirlwind, with fire folding in on itself
    { const t = rnd(), a = rnd() * 6.2832 + t * 9, r = 1 + 7.5 * Math.pow(Math.abs(t - .5) * 2, 1.4) + rnd() * 1.6; put(4, i, [Math.cos(a) * r, (t - .5) * 17, Math.sin(a) * r], big * .75, undefined, 1.1 / (.8 + r)); }
    // 5: drawn in along the four arms
    if (q < .6) { const a = ARMS[i % 4], l = 1 + Math.pow(rnd(), 1.4) * 22; put(5, i, [0, 1, 2].map(k => a[k] * l + gauss() * (.14 + l * .035)), i % 4 === 2 && l > 8 ? 0 : big, undefined, 0); }
    else put(5, i, [gauss() * 13, FLOOR + 1 + rnd() * 20, -8 + rnd() * 30], big * .6, undefined, .006);
    // 6: a small light in every pair of hands, the same on both sides
    { const [x, z, k] = folk[(i >> 1) % FN], d = i % 2 ? 1 : -1; if (i < FN * 6) put(6, i, [d * (x + .33 * k + gauss() * .02), FLOOR + 1.28 * k + gauss() * .02, z + .1], i < FN * 2 ? 13 : 5); else put(6, i, [d * (3 + rnd() * 16), FLOOR + .5 + 11 * Math.pow(rnd(), 1.8), -4 + rnd() * 22], big * .6, undefined, 0); }
    // 7: light going out through the twelve gates
    { const w = i % 4, gate = (Math.floor(i / 4) % 3 - 1) * .25 * UNIT, l = UNIT * .5 + Math.pow(rnd(), 1.5) * 9, sp = (l - UNIT * .5) * .07, x = gate + gauss() * (.1 + sp), y = -.27 * UNIT + gauss() * (.16 + sp); put(7, i, [[x, y, l], [l, y, x], [x, y, -l], [-l, y, x]][w], big * .8, undefined, 0); }
  }
  const tex = d => { const t = new THREE.DataTexture(d, 128, 512, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const pg = new THREE.BufferGeometry(), ids = new Float32Array(PN), sd = new Float32Array(PN * 4); for (let i = 0; i < PN; i++) { ids[i] = i; sd.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute('id', new THREE.BufferAttribute(ids, 1)); pg.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
  const partM = mat(PART_V, PART_F, { tp: { value: tex(dp) }, tc: { value: tex(dc) }, pa: { value: 0 }, pb: { value: 1 }, pf: { value: 0 }, px: { value: 900 }, alpha: { value: 1 }, size: { value: .045 }, col: { value: [1, 1, 1] } });
  const parts = new THREE.Points(pg, partM); parts.frustumCulled = false; parts.renderOrder = 7; scene.add(parts);

  // ----- words that sit in the scene -----
  const layer = document.getElementById('labels'), tags = [], wp = V(0, 0, 0);
  const tag = (text, where, vis, cls = '') => { const el = document.createElement('span'); el.textContent = text; el.className = cls; layer.append(el); tags.push({ el, where, vis }); };
  const win = (a, b, c, d) => track([[a, 0], [b, 1], [c, 1], [d, 0]]);
  const NAMES = { fire: 'Fire', air: 'Air', water: 'Water', earth: 'Earth', whole: 'The whole' };
  for (const k of [...kinds, { id: 'earth', at: ring(3) }]) { const o = order[k.id] * .02, p = k.at.clone().add(V(0, -1.26, 0)); tag(NAMES[k.id], () => p, win(1.12 + o, 1.22 + o, 1.78, 1.86)); }
  planets.forEach((p, i) => tag(p.name, () => p.dot.getWorldPosition(wp), win(2.62, 2.68, 2.8, 2.88), 'low'));
  // each whisper hangs at the end of a thread that has not arrived
  const spots = tallQ.matches ? [[-3.2, 6.6, 0], [3.7, 4.1, 0], [-3.6, 1.7, 0], [3.6, -1.2, 0], [-2.9, -3.8, 0]] : [[-3.6, 7, 0], [5, 4.8, 0], [-4.3, 2.3, 0], [4.6, -.3, 0], [4.6, -5.4, 0]];
  document.querySelectorAll('#whispers li').forEach((li, i) => { if (!spots[i]) return; const [x, y, z] = spots[i]; tag(li.querySelector('q').textContent, () => wp.set(x, y + Math.sin(U.time.value * .3 + i) * .15, z), win(3.2 + i * .05, 3.32 + i * .05, 3.78, 3.88), 'voice'); });
  [['Height', 0, 1.72], ['Depth', .62, -2.1], ['Breadth', -1.42, .4], ['Length', 1.42, .4]].forEach(([n, x, y]) => tag(n, () => wp.set(x * UNIT, y * UNIT, 0), win(5.5, 5.58, 5.8, 5.88)));

  // ---------- one frame ----------
  let W = 1, Hh = 1, tall = tall0, yaw = 0, pitch = 0, vy = 0, vp = 0, dragging = false, panelBox = null;
  const pos = V(0, 0, 0), aim = V(0, 0, 0), tmp = V(0, 0, 0), sph = new THREE.Spherical(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), eul = new THREE.Euler();
  function size() {
    W = innerWidth; Hh = canvas.clientHeight || innerHeight; tall = tallQ.matches;
    gl.setPixelRatio(ratio); gl.setSize(W, Hh, false); U.res.value.set(W * ratio, Hh * ratio);
    stars.material.uniforms.px.value = ratio;
  }
  const set = (m, k, v) => { m.material.uniforms[k].value = v; };
  function frame(s, t) {
    U.time.value = t;
    const g = k => T[k](s);
    // camera: the picture sits beside the words on a wide screen and above them on a tall one
    const short = clamp((760 - Hh) / 400), lift = tall ? g('lift') + short * .27 : 0, shift = tall ? 0 : g('shift'), asp = W / Hh;
    const need = tall ? .93 / Math.min(asp, .93) * (asp > .75 ? 1.25 : 1) * g('back') * (1 + short * .8) : Math.max(1, .5 / (.34 * asp)) * g('wide');
    cam.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * need) * 180 / Math.PI; cam.aspect = asp;
    const lens = cam.fov;
    pos.set(...g('cam')); aim.set(...g('aim'));
    const lk = g('look'); sph.setFromVector3(tmp.copy(pos).sub(aim)); sph.theta -= yaw * lk; sph.phi = clamp(sph.phi - pitch * lk, .15, 2.9); pos.copy(aim).add(tmp.setFromSpherical(sph));
    cam.position.copy(pos); cam.lookAt(aim); cam.setViewOffset(W, Hh, -shift * W, lift * Hh, W, Hh); cam.updateMatrixWorld();
    U.eye.value.copy(pos);
    // sky
    const u = sky.material.uniforms; u.top.value = g('top'); u.bot.value = g('bot'); u.glow.value = g('glow'); u.gamt.value = g('glowAmt'); u.asp.value = asp; u.hills.value = g('land'); u.day.value = g('day');
    const sunAt = tmp.copy(pos).multiplyScalar(-60 / Math.max(pos.z, 1)); groundM.uniforms.sun.value.copy(sunAt);
    const centre = V(0, 0, 0).project(cam); u.gpos.value.set(clamp(centre.x, -2, 2), clamp(centre.y, -2, 2));
    const far = V(pos.x, pos.y, pos.z - 5000).project(cam); u.horizon.value = far.y;
    stars.visible = (stars.material.uniforms.alpha.value = g('stars')) > .01; stars.rotation.y = t * .004;
    // solids
    const nest = g('nest'), so = g('solids'), spin = t * .25;
    for (const k of kinds) {
      const n = ease(nest * 1.3 - order[k.id] * .07);
      k.obj.visible = so > .004; k.obj.position.copy(k.at).multiplyScalar(1 - n); k.obj.scale.setScalar(lerp(.95, k.r, n));
      q0.setFromEuler(eul.set(0, spin, 0)); q1.setFromEuler(eul.set(.35 * Math.sin(t * .07 + order[k.id]), spin * (order[k.id] % 2 ? -.7 : .7) + order[k.id], .2)); k.obj.quaternion.slerpQuaternions(q0, q1, n);
      set(k.edge, 'alpha', so * lerp(1, .8, n)); set(k.face, 'alpha', so * lerp(1.35, .8, n)); set(k.edge, 'width', lerp(.015, .004 + .0035 * Math.sqrt(k.r), n));
    }
    // the cube: earth, Saturn's sphere, and at the last the city
    const cu = g('cube'), city = g('gold'), fo = g('fold');
    cubeObj.visible = cu > .004;
    const nestC = city > .5 ? 1 : ease(nest * 1.3 - order.earth * .07);
    cubeObj.position.copy(ring(3)).multiplyScalar(1 - nestC); const cs = lerp(.95, 3, nestC); cubeObj.scale.setScalar(cs);
    cubeObj.rotation.set(0, city > .5 ? 0 : spin + .6 * nestC, 0);
    const op = 1 - (city > .5 ? fo : 1), f = (a, b) => ease((op - a) / (b - a)), q = Math.PI / 2;
    rig.position.z = -H * (1 - f(.1, .95)); hf.rotation.x = -q * (1 - f(0, .55)); hr.rotation.y = -q * (1 - f(.18, .75)); hl.rotation.y = q * (1 - f(.18, .75)); ht.rotation.x = q * (1 - f(.3, .85)); hb.rotation.x = -q * (1 - f(.4, 1));
    const pm = paneMat.uniforms; pm.alpha.value = cu * (city > .5 ? 1 : lerp(1.2, .9, nestC)); pm.gold.value = city; pm.gates.value = g('gates');
    for (const e of cubeEdges) { set(e, 'alpha', cu * lerp(.62, .8, city)); set(e, 'ink', city); set(e, 'col', city > .5 ? [.72, .45, .13] : [1, .85, .79]); }
    // orbits
    const or = g('orbits'), sl2 = g('slip'); orbits.visible = or > .004;
    planets.forEach((p, i) => {
      const [A, ec, dir] = p.ell, a = lerp(p.r, A, sl2), e = ec * sl2, bb = a * Math.sqrt(1 - e * e), tilt = 1 - sl2;
      p.g.rotation.set([.05, -.04, .07, 0, -.06, .1][i] * tilt, dir * sl2, [.04, .06, -.05, .02, .05, -.08][i] * tilt);
      p.l.position.x = -a * e; p.l.scale.set(a, 1, bb);
      const M = p.a + t * lerp(p.w, p.w2, sl2); let E = M; for (let n = 0; n < 5; n++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // equal areas in equal times
      p.dot.position.set(a * (Math.cos(E) - e), 0, bb * Math.sin(E)); set(p.dot, 'size', lerp(.11 * Math.sqrt(p.r) + .03, .24, sl2)); set(p.l, 'alpha', or * lerp(.5, .85, sl2)); set(p.dot, 'alpha', or);
    });
    // light at the centre
    const su = g('sun'); sun.visible = su > .01; set(sun, 'alpha', Math.min(su, 1.2)); set(sun, 'size', 2.1 * su + .4); set(sun, 'col', g('sunCol'));
    // the crossing, the circles, the wheels
    const wh = g('bands'), be = g('bend'), ey = g('eyes'); wheels.visible = wh > .004; bandU.alpha.value = wh; bandU.bend.value = be; bandU.eyes.value = ey;
    wheels.position.y = -1.15 * ey; sun.position.y = -1.15 * ey * wh;
    bands.forEach((w, i) => {
      const X = eul.set(0, 0, (i ? -1 : 1) * .82 + Math.PI / 2 * 0); q0.setFromEuler(X);
      q1.setFromEuler(i ? eul.set(.16 + .1 * Math.sin(t * .17), .5 + .22 * Math.sin(t * .13), Math.PI / 2 - .12) : eul.set(1.28 + .1 * Math.sin(t * .19), .1, .42 + .1 * Math.sin(t * .11)));
      w.g.quaternion.slerpQuaternions(q0, q1, ey); w.g.position.z = 0; set(w.m, 'turn', t * .018 * w.dir);
      for (const e of w.e) { set(e, 'bend', be); set(e, 'alpha', wh * .85); }
    });
    const tr = g('throne'); throne.visible = tr > .004; set(throne, 'alpha', tr);
    // threads
    const th = g('threads'), ga = g('gather'), rc = g('reach'); threads.visible = th > .004; set(threads, 'alpha', th); set(threads, 'reveal', rc); const sq2 = lerp(1, .85, ga); threads.scale.set(sq2, sq2, lerp(1, .1, ga));
    helix.visible = threads.visible && s > 1; helix.rotation.y = t * .3; helix.position.y = lerp(-3.2, 0, ga); const ha = th * (1 - ease((s - 5.3) / .16)); set(h1, 'alpha', ha * .9); set(h2, 'alpha', ha * .65);
    // the cross and the land
    const bo = g('body'), sl = g('slim'), la = g('land'), dy = g('day'); body.visible = bo > .004; bodyM.uniforms.alpha.value = bo; bodyM.uniforms.dusk.value = g('dusk'); bodyM.depthWrite = bo > .98; body.scale.setScalar(g('shrink')); body.position.y = .5 * UNIT * (1 - body.scale.x) * .2;
    up.scale.set(sl * UNIT, 4 * UNIT, .25 * UNIT); up.position.y = -.5 * UNIT; across.scale.set(3 * UNIT, sl * UNIT, .24 * UNIT);
    const gu = groundM.uniforms; gu.slim.value = sl; gu.day.value = dy; gu.dark.value = 1 - dy; ground.visible = (gu.alpha.value = la) > .004;
    const ar = g('arms'); beams.visible = ar > .004; set(beams, 'alpha', ar * .8);
    const hd = g('hands'); hands.visible = crowd.visible = hd > .004; set(hands, 'alpha', hd * .9); set(hands, 'reveal', hd * 1.7); folkM.uniforms.alpha.value = hd; folkM.depthWrite = hd > .98;
    // points
    const ps = clamp(g('parts'), 0, 6.9999), pu = partM.uniforms; pu.pa.value = Math.floor(ps); pu.pb.value = Math.floor(ps) + 1; pu.pf.value = ps - Math.floor(ps); pu.alpha.value = g('partA'); pu.col.value = g('partCol'); pu.px.value = Hh * ratio / Math.tan(lens * Math.PI / 360) / 2 * 1.0;
    gl.render(scene, cam);
    // words
    for (const l of tags) {
      const v = l.vis(s); if (v < .01) { if (l.on) { l.el.style.opacity = 0; l.on = false; } continue; }
      const c = tmp.copy(l.where()).project(cam), x = (c.x * .5 + .5) * W, y = (-c.y * .5 + .5) * Hh, w = l.w || (l.w = l.el.offsetWidth / 2);
      const hit = panelBox && x + w > panelBox.left - 12 && x - w < panelBox.right + 12 && y > panelBox.top - 18 && y < panelBox.bottom + 12;
      l.on = true; l.el.style.opacity = c.z > 1 || hit || x - w < 6 || x + w > W - (tall ? 6 : 56) || y < 14 ? 0 : v; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
    return g('ink');
  }

  // turning the view by drag
  let px = 0, py = 0;
  addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; dragging = true; px = e.clientX; py = e.clientY; });
  addEventListener('pointermove', e => { if (!dragging) return; const dx = (e.clientX - px) / W, dy = (e.clientY - py) / Hh; px = e.clientX; py = e.clientY; vy = dx * 3; yaw += dx * 3; if (e.pointerType === 'mouse') { vp = dy * 1.6; pitch = clamp(pitch + dy * 1.6, -.9, .9); } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { dragging = false; });
  const turn = dt => { if (!dragging) { yaw += vy * dt * 8; vy *= Math.exp(-dt * 4); const k = Math.exp(-dt * .35); yaw *= k; pitch *= k; } return dragging || Math.abs(yaw) + Math.abs(pitch) + Math.abs(vy) > .003; };

  return { size, frame, turn, canvas, gl, setPanel: b => { panelBox = b; }, slower: () => { if (ratio > .95) { ratio = Math.max(.9, ratio - .3); size(); return true; } return false; } };
}

// ---------- scroll, keys, pause ----------
const parts = [...document.querySelectorAll('main > section')], marks = [...document.querySelectorAll('#rail a')];
const pauseB = document.getElementById('pause');
let still = calm.matches;
const where = () => {
  const mid = innerHeight / 2; let s = 0;
  parts.forEach((p, i) => { const b = p.getBoundingClientRect(); if (b.top <= mid) s = i + clamp((mid - b.top) / b.height); });
  return s;
};
// where the links and the arrow keys stop: ideas with two pictures get two stops
const STOPS = [.33, 1.5, 2.36, 2.76, 3.55, 4.18, 4.68, 5.62, 6.5, 7.58];
const spot = v => { const i = Math.min(parts.length - 1, Math.floor(v)), b = parts[i].getBoundingClientRect(); return scrollY + b.top + (v - i) * b.height - innerHeight / 2; };
const go = v => scrollTo({ top: v < 1 ? 0 : spot(v), behavior: still ? 'auto' : 'smooth' });
marks.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); go(STOPS.find(v => v >= i)); }));
document.querySelector('.down')?.addEventListener('click', e => { e.preventDefault(); go(STOPS[1]); });
let heading = 0, headingTill = 0;
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
  const now = performance.now(), here = now < headingTill ? heading : where(), next = d > 0 ? STOPS.find(v => v > here + .03) : STOPS.findLast(v => v < here - .03);
  if (next === undefined) { if (d > 0) scrollTo({ top: spot(8) + innerHeight / 2, behavior: still ? 'auto' : 'smooth' }); return; }
  heading = next; headingTill = now + 900; go(next);
});
const showPause = () => { pauseB.textContent = still ? 'Play motion' : 'Pause motion'; pauseB.setAttribute('aria-pressed', still); };
pauseB.addEventListener('click', () => { still = !still; showPause(); }); calm.addEventListener('change', () => { still = calm.matches; showPause(); }); showPause();

// a link ending in #at-450 opens the page at s = 4.50
const jump = () => { const m = /^#at-(\d+)$/.exec(location.hash); if (m) scrollTo(0, spot(m[1] / 100)); };
jump(); addEventListener('hashchange', jump);
let cur = -1;
const mark = s => { const i = Math.min(parts.length - 1, Math.floor(s)); if (i !== cur) { cur = i; marks.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } };

if (engine) {
  pauseB.hidden = false; engine.size(); addEventListener('resize', () => { engine.size(); dirty = true; });
  engine.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('live'); root.classList.add('flat'); dead = true; });
  var dirty = true, dead = false, s = where(), time = 20, last = performance.now(), lastS = -1, slow = 0, count = 0, lastInk = -1;
  engine.frame(s, time); root.classList.add('live');
  const tick = now => {
    if (dead) return; requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now; let goal = where();
    if (calm.matches && still) { goal = STILLS.reduce((a, b) => Math.abs(b - goal) < Math.abs(a - goal) ? b : a); s = goal; }
    else s += (goal - s) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - s) < .0004) s = goal;
    mark(where()); const turning = engine.turn(dt); if (!still) time += dt;
    if (still && !turning && !dirty && s === lastS) return;
    const box = parts[cur]?.querySelector('.words')?.getBoundingClientRect(); engine.setPanel(box);
    const ink = engine.frame(s, time); lastS = s; dirty = false;
    if (ink !== lastInk) { lastInk = ink; root.style.setProperty('--ink-mix', (ink * 100).toFixed(1) + '%'); root.classList.toggle('day', ink > .5); }
    // if a device can't keep up, draw fewer pixels
    if (raw < 200) { slow += raw > 26 ? 1 : 0; if (++count >= 60) { if (slow > 34) engine.slower(); slow = count = 0; } }
  };
  requestAnimationFrame(tick);
} else { pauseB.hidden = true; addEventListener('scroll', () => mark(where()), { passive: true }); mark(where()); }
