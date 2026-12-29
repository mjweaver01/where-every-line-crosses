// The cube. In Kepler's nest it is the pane of glass outside Jupiter. At the end six panes laid out as a cross fold up
// into the city: "pure gold, like unto clear glass" (Revelation 21:18), twelve gates, and in the foundations twelve stones.
import * as THREE from 'three';
import { NOISE, ENV, PBR } from './glsl.js';
import { mat, set, lines } from './kit.js';
import { H, SIDE } from './crystals.js';
import { lin, ease, lerp } from './story.js';

const PANE_V = `attribute float fid;varying vec3 vW,vN,vT;varying vec2 vU;varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vF=fid;vN=normalize(mat3(modelMatrix)*normal);vT=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));gl_Position=projectionMatrix*viewMatrix*w;}`;
const PANE_F = `
uniform vec3 tint,eye;uniform float alpha,gold,gates,clear,time,dim,level;varying vec3 vW,vN,vT;varying vec2 vU;varying float vF;${NOISE}${ENV}${PBR}
// The front of a wall. fm: the polished gold frame. win: open windows. gate, pearl, stone: what their names say.
float arch(vec2 z,float w,float h){return z.y>h?length(z-vec2(0.,h))-w:max(abs(z.x)-w,-z.y);}
float row(vec2 p,float y0,float y1,float n){float w=.29/n;vec2 z=vec2((fract(p.x*n)-.5)/n,p.y-y0);return p.y<y0-.02||p.y>y1+.02?1.:arch(z,w,(y1-y0)-w);}
void wall(vec2 p,out float fm,out float win,out float gate,out float pearl,out float stone){
 float d=min(row(p,.455,.575,12.),min(row(p,.632,.752,15.),row(p,.810,.905,18.)));win=smoothstep(.0015,-.0015,d);
 fm=smoothstep(.0085,.0045,abs(d-.0045));
 float up=step(.42,p.y);vec4 y=abs(p.y-vec4(.425,.605,.785,.932));fm=max(fm,smoothstep(.011,.006,min(min(y.x,y.y),min(y.z,y.w))));
 fm=max(fm,smoothstep(.014,.008,abs(abs(p.x-.5)-.1667)));fm=max(fm,smoothstep(.022,.015,.5-abs(p.x-.5)));fm=max(fm,smoothstep(.975,.982,p.y));
 float x=(p.x-.5)/.3333;float id=clamp(floor(x+.5),-1.,1.);vec2 z=vec2((x-id)*.3333,p.y-.125);float g=arch(z,.070,.138);
 gate=smoothstep(.002,-.002,g);pearl=smoothstep(.0125,.0095,abs(g-.0105));fm=max(fm,smoothstep(.0075,.004,abs(arch(z,.112,.150))));
 if(z.y<-.001){gate=0.;pearl=0.;}
 stone=step(p.y,.112);if(stone>.5){win=0.;fm=0.;}fm=max(fm,smoothstep(.010,.006,abs(p.y-.117)));fm*=1.-gate;fm*=1.-pearl;
}
// what polished gold shows of the sky and sea around it: bronze below, amber at the horizon, cream above
vec3 gilt(vec3 d,float r){vec3 c=mix(vec3(.085,.020,.002),vec3(.80,.27,.018),smoothstep(-.55-r,.10+r*.5,d.y));c=mix(c,vec3(1.25,.70,.14),smoothstep(-.02-r,.75+r,d.y));c*=.62;
 c+=vec3(1.,.80,.42)*2.4*pane(d,normalize(vec3(-.35,.35,.87)),normalize(vec3(.93,0.,.37)),vec2(.22,.5),.0,r);c+=vec3(1.,.75,.42)*1.2*pane(d,normalize(vec3(.95,.2,.25)),normalize(vec3(.25,0.,-.97)),vec2(.3,.35),.0,r);return c;}
vec3 jewel(float i){ // jasper, sapphire, chalcedony, emerald, sardonyx, sardius, chrysolite, beryl, topaz, chrysoprasus, jacinth, amethyst
 return i<1.?vec3(.20,.55,.30):i<2.?vec3(.03,.12,.72):i<3.?vec3(.50,.66,.80):i<4.?vec3(.0,.48,.18):i<5.?vec3(.75,.32,.18):i<6.?vec3(.72,.03,.04):i<7.?vec3(.66,.68,.12):i<8.?vec3(.10,.62,.56):i<9.?vec3(.95,.60,.08):i<10.?vec3(.40,.72,.16):i<11.?vec3(.85,.25,.06):vec3(.38,.10,.70);}
void main(){
 vec3 V=normalize(eye-vW),N0=normalize(vN);bool front=dot(N0,V)>0.;vec3 N=front?N0:-N0;float f=1.-max(dot(N,V),0.);
 vec2 m=min(vU,1.-vU);float e=min(m.x,m.y);vec3 o;float a;
 vec3 film=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+f*1.15+dot(N,vec3(.31,.47,.19))));
 { // glass, for the nest
  float fr=.04+.96*pow(f,4.);vec3 r=env(reflect(-V,N),.05)*fr*mix(vec3(1.),film*1.5,.45);o=r*.85+tint*(.005+.10*pow(f,2.6)+.05*exp(-e*22.));a=front?.05:.09;}
 if(gold>0.){
  float F=floor(vF+.5);bool up=F<2.5||F>4.5;bool outer=!front; // folded, a pane's own front looks into the city
  vec2 p=vU;if(F>4.5)p.y=1.-p.y;
  float fm=0.,win=0.,ga=0.,pe=0.,st=0.;vec3 T=normalize(vT),B=cross(N0,T);if(F>4.5)B=-B;vec3 n=N;
  if(up){float h1,h2,a1,a2,a3,a4;wall(p,fm,win,ga,pe,st);vec2 px=vec2(max(fwidth(p.x),.0015),max(fwidth(p.y),.0015));
   wall(p+vec2(px.x,0.),h1,a1,a2,a3,a4);h1+=a3*1.2;wall(p+vec2(0.,px.y),h2,a1,a2,a3,a4);h2+=a3*1.2;float h0=fm+pe*1.2;
   n=normalize(N-(T*(h1-h0)/px.x+B*(h2-h0)/px.y)*.006*(front?1.:-1.));}
  else{vec2 g=abs(fract(p*6.)-.5);fm=smoothstep(.455,.475,max(g.x,g.y));}
  // the light at the centre of the city, seen on the walls and through them
  float dc=length(vW),near=1./(1.+dc*dc*.42);vec3 rd=-V;float t=max(dot(-eye,rd),0.);float miss=length(eye+rd*t);float through=exp(-miss*mix(1.05,.42,clear));
  vec3 warm=vec3(1.,.44,.045);float face=.55+.45*max(dot(N,normalize(vec3(-.35,.35,.87))),0.);
  vec3 wob=vec3(noise(vec3(p*9.,F)),noise(vec3(p*9.+7.,F)),noise(vec3(p*9.+13.,F)))-.5;
  vec3 fr=gilt(reflect(-V,normalize(n+wob*.34)),.14)*mix(.5,1.,face)+lamp(vec3(1.,.60,.16),1.,.28,n,V,normalize(vec3(-.4,.6,.7)),vec3(1.,.86,.6)*.9);
  if(!outer)fr=fr*.55+vec3(1.,.50,.10)*(.04+.8*near);
  // clear gold: glass with the light of the centre standing in it, brighter toward the crossing
  vec3 rf=reflect(-V,normalize(N+wob*.05));float fz=.05+.95*pow(f,4.);
  vec3 cl=warm*mix(.42,1.,face)*(outer?.20+1.9*through:.16+.95*near)+gilt(rf,.05)*fz*1.3+film*.03;cl*=.88+.24*noise(vec3(p*vec2(16.,3.),F+4.));
  vec3 c=mix(cl,fr,fm);float al=mix(outer?.42*(1.-.85*through):.74,outer?1.-.62*smoothstep(.35,.95,through):1.,fm);
  c=mix(c,vec3(1.,.62,.22)*(outer?.5:.42+.9*near),win);al=mix(al,outer?.10:.78,win);
  if(st>.5&&up){float q=p.y/.00933;float i=clamp(floor(q),0.,11.);vec3 j=jewel(i);j=mix(vec3(dot(j,vec3(.33))),j,.86);float bl=p.x*(22.+mod(i*5.,7.))+i*.37;float cut=hash(vec3(floor(bl),i,F));float joint=smoothstep(.0,.10,abs(fract(q)-.5)*-1.+.5)*smoothstep(0.,.06,.5-abs(fract(bl)-.5));
   vec3 jn=normalize(N+T*(cut-.5)*.5+B*(fract(cut*7.)-.5)*.3);c=(j*(.30+.42*cut)*face+j*warm*.5*near+gilt(reflect(-V,jn),.10)*(.07+.6*pow(f,3.)))*(.35+.65*joint);al=1.;}
  c=mix(c,vec3(.82,.70,.56)*(.40+.45*max(n.y*.5+.5,0.))*mix(.7,1.,face)+film*.10+gilt(reflect(-V,n),.12)*.14,pe);al=mix(al,1.,pe);
  float in_=ga*gates;c=mix(c,vec3(1.,.72,.34)*(outer?.8+.9*through:.45+1.1*near),in_);al=mix(al,mix(.95,outer?.22:.85,gates),ga);
  if(outer&&up&&st<.5){float k=1.-clear*.84*(1.-.28*fm)*smoothstep(.115,.16,p.y);al*=k;} // the walls clear, so that the cross is seen through them
  float rim=smoothstep(.012,.008,e);c=mix(c,fr*1.05,rim*(1.-st));al=max(al,rim);
  o=mix(o,c*al,gold);a=mix(a,al,gold);
 }
 float under=dim<1.?smoothstep(-4.2,.0,vW.y-level):1.;
 gl_FragColor=vec4(o,a)*alpha*dim*under;}`;

function rig(parent, ratio, order, extra) {
  const cubeObj = new THREE.Group(), box = new THREE.Group(); cubeObj.add(box); parent.add(cubeObj);
  const paneMat = mat(PANE_V, PANE_F, { tint: { value: lin('#ffb27a') }, alpha: { value: 1 }, gold: { value: 0 }, gates: { value: 0 }, clear: { value: 0 }, dim: { value: 1 }, level: { value: 0 } }, { side: THREE.DoubleSide, ...extra }), edges = [], panes = [];
  const sq = [[[-H, -H, 0], [H, -H, 0]], [[H, -H, 0], [H, H, 0]], [[H, H, 0], [-H, H, 0]], [[-H, H, 0], [-H, -H, 0]]];
  const plate = (at, x, y, f) => {
    const g = new THREE.PlaneGeometry(SIDE, SIDE); g.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(4).fill(f), 1));
    const m = new THREE.Mesh(g, paneMat), e = lines(sq, ratio, { col: '#ffc79a', width: .0045, maxW: 4, power: 1.4 }); m.renderOrder = order; m.position.set(x, y, 0); e.position.copy(m.position); at.add(m, e); edges.push(e); panes.push(m);
  };
  const hinge = (at, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0); at.add(g); return g; };
  const back = hinge(box, 0, 0); plate(back, 0, 0, 0);
  const hr = hinge(back, H, 0); plate(hr, H, 0, 1); const hl = hinge(back, -H, 0); plate(hl, -H, 0, 2);
  const ht = hinge(back, 0, H); plate(ht, 0, H, 3); const hb = hinge(back, 0, -H); plate(hb, 0, -H, 4); const hf = hinge(hb, 0, -SIDE); plate(hf, 0, -H, 5);
  return { cubeObj, box, u: paneMat.uniforms, edges, panes, hr, hl, ht, hb, hf };
}

export function city(scene, { ratio }) {
  const real = rig(scene, ratio, 3, {}), under = new THREE.Group(); scene.add(under); under.scale.y = -1;
  const image = rig(under, ratio, -3, { depthTest: false }); image.u.dim.value = .34; for (const e of image.edges) e.visible = false;
  const q = Math.PI / 2, eye = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3(), nm = new THREE.Matrix3();
  return {
    under,
    frame({ cu, gold, fo, gates, clear, nest, spin, level }, camPos) {
      const inCity = gold > .5, n = inCity ? 1 : ease(nest * 1.3 - .21);
      const show = inCity ? cu : cu * ease((n - .45) / .4);
      for (const r of [real, image]) {
        const im = r === image; r.cubeObj.visible = show > .004 && (!im || (inCity && fo > .5)); if (!r.cubeObj.visible) continue;
        r.cubeObj.scale.setScalar(3); r.cubeObj.rotation.y = inCity ? 0 : spin + .6 * n;
        const op = 1 - (inCity ? fo : 1), f = (a, b) => ease((op - a) / (b - a));
        r.box.position.z = -H * (1 - f(.1, .95)); r.hf.rotation.x = -q * (1 - f(0, .55)); r.hr.rotation.y = -q * (1 - f(.18, .75)); r.hl.rotation.y = q * (1 - f(.18, .75)); r.ht.rotation.x = q * (1 - f(.3, .85)); r.hb.rotation.x = -q * (1 - f(.4, 1));
        r.u.alpha.value = show * (im ? ease((fo - .6) / .4) : 1); r.u.gold.value = inCity ? 1 : 0; r.u.gates.value = gates; r.u.clear.value = clear; r.u.level.value = level;
        // glass has to be laid down from the back to the front
        r.cubeObj.updateMatrixWorld(true); eye.copy(camPos);
        r.panes.forEach(p => { p.getWorldPosition(c); nm.setFromMatrix4(p.matrixWorld); nrm.set(0, 0, 1).applyMatrix3(nm).normalize(); const away = nrm.dot(eye.clone().sub(c)) * Math.sign(nrm.dot(c.clone().multiplyScalar(1)) || 1); p.renderOrder = (im ? -3 : inCity ? (away > 0 ? 9 : 3) : 3) - c.distanceTo(eye) * .001; });
      }
      under.position.y = 2 * level;
      for (const e of real.edges) { set(e, 'alpha', show * (inCity ? .25 : .75)); set(e, 'ink', inCity ? .4 : 0); }
    }
  };
}
