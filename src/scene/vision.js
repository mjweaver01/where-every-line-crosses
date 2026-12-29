// Plato's X and Ezekiel's vision: two woven bands of light that cross, bend into circles and become a wheel in the
// middle of a wheel; over them a floor of crystal, a throne of sapphire, a rainbow, and on the throne a figure of light.
import * as THREE from 'three';
import { NOISE, ENV, PBR } from './glsl.js';
import { mat, set, lines, BILLBOARD_V } from './kit.js';
import { gem, edgesOf } from './crystals.js';
import { lin, lerp } from './story.js';

const BAND_V = `uniform float bend,rad,turn;varying vec3 vW,vN,vT;varying vec2 vU;varying float vE;
void main(){vE=uv.x;float k=max(bend,.002);float t=position.x;vec3 p=vec3(rad/k*sin(k*t),position.y,-rad/k*(1.-cos(k*t))+rad*smoothstep(0.,1.,bend));vec3 n=vec3(sin(k*t),0.,cos(k*t));
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vU=vec2(uv.x+turn,uv.y);vN=normalize(mat3(modelMatrix)*n);vT=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*w;}`;
const BAND_F = `
uniform float alpha,time,seed,eyes,bend,cnt;uniform vec3 eye,heart;varying vec3 vW,vN,vT;varying vec2 vU;varying float vE;${NOISE}${ENV}${PBR}
void main(){
 vec3 V=normalize(eye-vW),N=normalize(vN),T=normalize(vT);bool outside=dot(N,V)>0.;if(!outside)N=-N;vec3 B=cross(T,N);float f=1.-max(dot(N,V),0.);
 float y=vU.y*2.-1.;float ends=mix(smoothstep(.02,.3,vE)*smoothstep(.98,.7,vE),1.,bend);
 // the cloth: long threads of light, each with its own slow pulse, and stars caught in the weave
 vec3 o=vec3(0.);float a=0.;
 if(eyes<.995){
  float n=26.;float s=vU.y*n+.35*sin(vU.x*38.+vU.y*7.+seed)+.25*sin(vU.x*91.-seed);float id=floor(s);float h=hash(vec3(id,seed,1.));
  float w=fwidth(s);float th=exp(-pow((fract(s)-.5)*3.2,2.))*smoothstep(1.6,.4,w)+.32*smoothstep(.4,1.6,w);
  float run=pow(.5+.5*sin(vU.x*(16.+20.*h)-time*(.5+h)*(h>.5?1.:-1.)+h*40.),5.);
  vec3 hue=mix(vec3(.20,.30,1.),vec3(1.,.50,.18),smoothstep(.35,.9,h));hue=mix(hue,vec3(.85,.30,1.),step(.86,h));
  vec3 g=vec3(vU.x*170.,vU.y*20.,seed);vec3 gi=floor(g);vec3 z=fract(g)-.5;float st=step(.93,hash(gi+5.))*exp(-dot(z.xy,z.xy)*40.)*(1.+sin(time*2.+hash(gi)*40.));
  float fold=.65+.35*sin(vU.x*24.+vU.y*3.+time*.25+seed);
  vec3 c=hue*th*(.16+1.7*run)*fold+vec3(1.,.93,.84)*st*4.+vec3(.12,.12,.4)*.3*fold;
  c+=vec3(1.,.82,.6)*exp(-pow((abs(y)-.95)*26.,2.))*1.1;c*=smoothstep(1.,.96,abs(y));
  o+=c*.62*(1.-eyes);a+=.3*(1.-eyes);
 }
 // the wheel: beryl held between two rims of gold, with eyes set in it round about
 if(eyes>.005){
  float rim=smoothstep(.70,.735,abs(y));float ry=(abs(y)-.865)/.135;float bead=0.;
  vec3 n=N;if(rim>.5)n=normalize(N*sqrt(max(1.-ry*ry*.9,.05))+T*sign(y)*ry*.95);
  vec3 L=normalize(heart-vW);float ld=length(heart-vW);
  vec3 gold=vec3(1.,.66,.28);vec3 metal=surround(gold,1.,.22,n,V,1.)+lamp(gold,1.,.25,n,V,L,vec3(1.,.62,.34)*7.)+gold*vec3(.16,.13,.12);
  float cl=fbm(vec3(sin(vU.x*6.28319)*9.,vU.y*4.,cos(vU.x*6.28319)*9.+seed));vec3 deep=mix(vec3(.006,.10,.105),vec3(.05,.40,.34),cl);
  vec3 ref=refract(-V,N,.65);vec3 beryl=deep*(env(ref,.25)*1.2+vec3(.05))+fresnel(vec3(.05),1.-f,.08)*env(reflect(-V,N),.05)+deep*vec3(1.,.72,.5)*1.3/(1.+ld*.2)*(outside?.5:1.);
  // the eyes: an almond of white stone, an iris that catches the light, a clear dome over it
  float x=vU.x*cnt;float id=mod(floor(x),cnt);vec2 p=vec2(fract(x)-.5,y*.36);
  float bl=smoothstep(0.,.07,abs(fract(time*.06+hash(vec3(id,seed,3.)))-.5)*2.-.015);
  float hgt=.185*mix(.05,1.,bl);vec2 q=abs(p);float lid=q.y/hgt-(1.-q.x*q.x/.152);float aa=fwidth(lid)+.01;
  float open=smoothstep(aa,-aa,lid)*smoothstep(.12,.3,bl),full=q.y/.185-(1.-q.x*q.x/.152),edge=smoothstep(.30,.24,full)*(1.-open);
  vec2 look=vec2(.03*sin(time*.4+id*1.7),.014*sin(time*.31+id));vec2 ip=p-look;float r=length(ip);float an=atan(ip.y,ip.x);
  float fib=.55+.45*noise(vec3(an*7.,r*18.,id));vec3 iris=mix(vec3(1.,.50,.10),vec3(.30,.07,.02),smoothstep(.05,.145,r))*fib*1.5;
  vec3 white=vec3(.62,.60,.54)*(1.-.55*smoothstep(.12,.36,q.x))*(1.-.5*smoothstep(-.35,0.,lid));
  vec3 ball=mix(white,iris,smoothstep(.148,.138,r));ball=mix(ball,vec3(.004),smoothstep(.062,.052,r));ball*=mix(1.,.35,smoothstep(.13,.15,r)*smoothstep(.17,.15,r));
  vec3 dn=normalize(N+(B*p.x+T*p.y)*2.2);ball=ball*(env(N,1.)*2.+vec3(.22)+max(dot(N,L),0.)*.5)+env(reflect(-V,dn),.03)*(.05+.5*pow(f,4.))+smoothstep(.03,.012,length(p-vec2(.045,.05)))*1.1;
  vec3 ln=normalize(N+T*sign(p.y)*.9*smoothstep(-.9,.25,full));vec3 lidc=surround(gold,1.,.28,ln,V,1.)+lamp(gold,1.,.3,ln,V,L,vec3(1.,.62,.34)*6.);
  vec3 c=mix(beryl,lidc,edge);if(!outside){c=mix(beryl*.55,lidc*.7,edge);ball=ball*.62+ball*vec3(1.,.62,.36)*1.6/(1.+ld*.35);}c=mix(c,ball,open);c=mix(c,metal*(outside?1.:.8),rim);
  o+=c*eyes;a+=mix(mix(outside?.80:.62,1.,max(open,edge)),1.,rim)*eyes;
 }
 gl_FragColor=vec4(o*alpha*ends,a*alpha*ends);}`;

// light only, and no face. "From the appearance of his loins even downward ... the appearance of fire" (Ezekiel 1:27)
const FIGURE_F = `uniform float alpha,time;varying vec2 p;${NOISE}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cone(vec2 q,vec2 a,vec2 b,float r1,float r2){vec2 d=b-a;float t=clamp(dot(q-a,d)/dot(d,d),0.,1.);return length(q-a-d*t)-mix(r1,r2,t);}
void main(){
 vec2 q=p;q.x+=(noise(vec3(q.y*5.,time*.5,2.))-.5)*.05*smoothstep(.1,-.6,q.y);vec2 m=vec2(abs(q.x),q.y);
 float head=length((q-vec2(0.,.40))*vec2(1.12,.9))-.082;
 float d=cone(q,vec2(0.,.20),vec2(0.,-.08),.10,.13);d=smin(d,cone(m,vec2(.02,.23),vec2(.165,.15),.045,.055),.06);
 d=smin(d,cone(m,vec2(.17,.14),vec2(.215,-.07),.05,.045),.05);d=smin(d,cone(m,vec2(.04,-.14),vec2(.12,-.17),.12,.10),.07);
 d=smin(d,cone(q,vec2(0.,-.16),vec2(0.,-.70),.19,.34),.12);d=smin(d,head,.045);
 float n=fbm(vec3(q*vec2(8.,3.)+vec2(0.,-time*.35),time*.12));float low=smoothstep(.05,-.35,q.y);
 float body=smoothstep(.055,-.085,d+.09*(n-.5)*(1.+1.6*low))*smoothstep(-.86,-.52,q.y+.12*(n-.5));float up=smoothstep(-.6,.35,q.y);
 vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.55,.20),smoothstep(0.,.45,up));c=mix(c,vec3(1.,.86,.62),smoothstep(.45,.95,up));
 float core=smoothstep(.02,-.11,d);
 vec3 o=c*body*(.8+1.5*core*(.55+.9*n))*mix(1.5,2.4,up);
 float r=length(q-vec2(0.,.12));float t=atan(q.x,q.y-.12);float ray=.5+.5*sin(t*13.+time*.1)*sin(t*7.-time*.07);
 o+=c*exp(-max(d,0.)*9.)*.42*(1.-body)+vec3(1.,.70,.38)*exp(-r*3.)*ray*.18;
 float k=smoothstep(1.,.6,length(p));gl_FragColor=vec4(o*alpha*k,body*.95*alpha*k);}`;
const BOW_F = `uniform float alpha,time;varying vec2 p;${NOISE}
void main(){float R=length(p-vec2(0.,-.12));float t=(R-.70)/.13;float w=1.-t;
 vec3 c=vec3(1.,.13,.06)*exp(-pow((w-.10)*5.,2.))+vec3(1.,.42,.05)*exp(-pow((w-.27)*6.,2.))+vec3(1.,.85,.12)*exp(-pow((w-.41)*7.,2.))+vec3(.12,.9,.25)*exp(-pow((w-.56)*6.,2.))+vec3(.05,.42,1.)*exp(-pow((w-.73)*6.,2.))+vec3(.36,.10,.95)*exp(-pow((w-.89)*6.,2.));
 float side=smoothstep(-.42,.3,p.y);c*=side*(.42+.2*noise(vec3(p*3.,time*.1)));
 c+=vec3(.5,.35,.8)*.045*smoothstep(.72,.2,R)*side+vec3(.6,.5,1.)*.05*exp(-abs(R-.90)*30.)*side;
 gl_FragColor=vec4(c*alpha*smoothstep(1.,.93,length(p)),0.);}`;
const FLOOR_F = `uniform float alpha,time;uniform vec3 eye;varying vec3 vW,vN;varying vec2 vU;${NOISE}${ENV}${PBR}
void main(){vec2 q=vU*2.-1.;float r=length(q);if(r>1.)discard;vec3 V=normalize(eye-vW);
 vec3 id=vec3(q*7.,1.);float ice=noise(id*2.)-.5;vec3 N=normalize(vec3(ice*.10,1.,(noise(id*2.+9.)-.5)*.10));if(V.y<0.)N=-N;
 float f=1.-abs(dot(N,V));vec3 c=env(reflect(-V,N),.08)*(.05+.9*pow(f,4.));
 float veins=pow(1.-abs(noise(vec3(q*9.,3.))-.5)*2.,14.);c+=vec3(.5,.75,1.)*veins*.35+vec3(.3,.5,1.)*.07;c+=vec3(1.,.75,.5)*exp(-r*4.)*.35;
 c+=vec3(.75,.88,1.)*exp(-pow((r-.965)*50.,2.))*1.2;float k=smoothstep(1.,.985,r);gl_FragColor=vec4(c*alpha*k,.16*alpha*k);}`;

// "a great cloud, and a fire infolding itself, and a brightness was about it" (Ezekiel 1:4)
const CLOUD_F = `uniform float alpha,time,pull;varying vec2 p;${NOISE}
void main(){float r=length(p);float a=atan(p.y,p.x)+(1.5+2.5*pull)*r-time*.05;vec2 q=vec2(cos(a),sin(a))*r;float n=fbm(vec3(q*3.6,time*.05)),m=fbm(vec3(q*8.+n*3.2,time*.09+3.));
 float ring=smoothstep(.28*(1.-pull),.62-.5*pull,r)*smoothstep(1.,.60-.3*pull,r);float f=smoothstep(.42,.86,n*.75+m*.5)*ring;
 vec3 c=mix(vec3(.50,.05,.05),vec3(1.,.42,.08),smoothstep(.1,.8,f))*f*.42+vec3(1.,.62,.22)*pow(f,3.)*.30;c*=1.+.9*pull;c+=vec3(1.,.48,.16)*(.10+.25*pull)*exp(-r*r*3.2);
 float k=smoothstep(1.,.7,r);gl_FragColor=vec4(c*k,f*.25*k)*alpha;}`;

export function vision(scene, { ratio, small }) {
  const strip = new THREE.PlaneGeometry(2 * Math.PI, .8, small ? 140 : 220, 1), shared = { alpha: { value: 0 }, bend: { value: 0 }, eyes: { value: 0 }, heart: { value: new THREE.Vector3() } };
  const wheels = new THREE.Group(); scene.add(wheels);
  const bands = [[3.2, 0, 1, 26], [2.24, 5, -1, 18]].map(([r, sd, dir, n]) => {
    const g = new THREE.Group(), u = { ...shared, rad: { value: r }, turn: { value: 0 }, seed: { value: sd }, cnt: { value: n } };
    // the far half first and the near half over it, so that the wheels pass in front of one another rightly
    const m = [THREE.BackSide, THREE.FrontSide].map(side => { const x = new THREE.Mesh(strip, mat(BAND_V, BAND_F, u, { side, depthWrite: true })); x.renderOrder = 4; x.frustumCulled = false; g.add(x); return x; });
    wheels.add(g); return { g, m, u, dir };
  });
  const cloud = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(BILLBOARD_V, CLOUD_F, { alpha: { value: 0 }, size: { value: 5.9 }, pull: { value: 0 } }, { depthTest: false })); cloud.renderOrder = 1; cloud.frustumCulled = false; scene.add(cloud);
  // the throne: every stone is cut and lit like the five solids
  const throne = new THREE.Group(); scene.add(throne); throne.position.set(0, 4.05, 0);
  const stones = [], trim = [], look = { tint: lin('#2f62ff'), absorb: [1.7, .72, .05], wide: 1.1, heart: lin('#0a48ff', .16), ior: 1.68, spread: .016, kind: 3, bounces: small ? 2 : 3, thin: 0 };
  const stone = (geo, x, y, z) => { const m = gem(geo, look); m.position.set(x, y, z); m.renderOrder = 5; m.material.depthWrite = true; throne.add(m); stones.push(m); const e = lines(edgesOf(geo), ratio, { col: '#8fb8ff', width: .006, minW: .6, maxW: 2.5, power: .9, order: 5.5 }); e.position.copy(m.position); throne.add(e); trim.push(e); };
  const block = (w, h, d, x, y, z) => stone(new THREE.BoxGeometry(w, h, d), x, y, z);
  block(3.0, .16, 1.9, 0, -1.72, .1); block(2.5, .16, 1.55, 0, -1.55, .05); block(2.0, .16, 1.2, 0, -1.38, 0);
  block(1.42, .5, .8, 0, -1.04, 0); block(.2, .56, .74, -.72, -.55, .02); block(.2, .56, .74, .72, -.55, .02);
  const arch = new THREE.Shape(); arch.moveTo(-.62, -.8); arch.lineTo(.62, -.8); arch.lineTo(.62, .82); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; arch.lineTo(Math.cos(a) * .62, .82 + Math.sin(a) * .56); } arch.lineTo(-.62, .82);
  const backG = new THREE.ExtrudeGeometry(arch, { depth: .22, bevelEnabled: false }); backG.translate(0, 0, -.11); stone(backG, 0, 0, -.42);
  const board = (f, size, order, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(BILLBOARD_V, f, { alpha: { value: 0 }, size: { value: size } }, { depthTest: false })); m.renderOrder = order; m.position.z = z; m.frustumCulled = false; throne.add(m); return m; };
  const bow = board(BOW_F, 3.1, 4.5, -.6), figure = board(FIGURE_F, 1.42, 9, .2); figure.position.y = -.38; bow.position.y = -.35;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), mat(`varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*w;}`, FLOOR_F, { alpha: { value: 0 } }, { side: THREE.DoubleSide }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.82; floor.renderOrder = 4.6; throne.add(floor);

  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), eul = new THREE.Euler();
  return {
    /** cl: how much of the cloud shows, ga: how far it has drawn together into the fire of the bush */
    frame(wh, be, ey, sink, tr, cl, ga, t) {
      cloud.visible = cl > .004; set(cloud, 'alpha', cl); set(cloud, 'pull', ga); set(cloud, 'size', lerp(5.9, 2.4, ga)); cloud.position.y = lerp(-1.35 * sink, .2, ga);
      wheels.visible = wh > .004; shared.alpha.value = wh; shared.bend.value = be; shared.eyes.value = ey; wheels.position.y = -1.35 * sink; shared.heart.value.set(0, -1.35 * sink, 0);
      bands.forEach((w, i) => {
        q0.setFromEuler(eul.set(0, 0, (i ? -1 : 1) * .82, 'XYZ'));
        q1.setFromEuler(eul.set(.05 * Math.sin(t * .17 + i), (i ? -.72 : .62) + .05 * Math.sin(t * .13 + i), Math.PI / 2 + .04 * Math.sin(t * .19 + i), 'YXZ'));
        w.g.quaternion.slerpQuaternions(q0, q1, ey); w.u.turn.value = t * .03 * w.dir; for (const m of w.m) m.material.depthWrite = ey > .9 && wh > .98;
      });
      throne.visible = tr > .004; if (!throne.visible) return;
      throne.position.y = lerp(4.6, 4.05, tr) + .04 * Math.sin(t * .4); throne.rotation.y = .1 * Math.sin(t * .15);
      for (const m of [...stones, bow, figure, floor]) set(m, 'alpha', tr); for (const e of trim) set(e, 'alpha', tr * .6); for (const m of stones) m.material.depthWrite = tr > .98;
    }
  };
}
