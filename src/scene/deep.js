// "When he prepared the heavens, I was there: when he set a compass upon the face of the depth" (Proverbs 8:27).
// The Hebrew word, chug, is a circle, and also the vault of the heavens (Job 22:14): the round line where the sky comes
// down on the sea. So here is dark water, a circle of light drawn on it, and the vault standing on the circle and
// mirrored in the deep. The circle has one middle, where the point of the compass stood, and every line on the water
// crosses there. At the cross the lines go out from that middle along four arms, past the circle: Irenaeus wrote that the
// Word holds the length and breadth and height and depth of the world, and was crucified "crosswise upon it all".
import * as THREE from 'three';
import { rnd, set, mat, lines } from './kit.js';
import { NOISE } from './glsl.js';

export const RIM = 5.2;
const OPEN = `uniform float open,time;vec3 arms(vec3 from,float x,float turn,float arm){
 vec2 d=arm<.5?vec2(0.,1.):arm<1.5?vec2(1.,0.):arm<2.5?vec2(0.,-1.):vec2(-1.,0.);
 float far=x*30.,fan=fract(turn*1.7)-.5,deep=fract(turn*3.1)-.5;vec3 ray=vec3(d*far+d.yx*fan*(.5+far*.13),deep*(.4+far*.08));
 return mix(from,ray,smoothstep(0.,1.,clamp(open*1.25-x*.25,0.,1.)));}`;
// p: how far along the line, its turn round the circle, 100 for each arm + a little of its own
const VAULT = `${OPEN}vec3 curl(vec3 p){float arm=floor(p.z/100.),own=p.z-arm*100.,th=p.x*3.14159265,a=p.y+time*.02;
 float r=${RIM.toFixed(2)}*(1.+own*.012);return arms(vec3(cos(th)*cos(a)*r,sin(th)*r*.86,cos(th)*sin(a)*r),p.x,p.y,arm);}`;
const SPOKE = `${OPEN}vec3 curl(vec3 p){float arm=floor(p.z/100.),own=p.z-arm*100.,a=p.y+time*.02;
 float r=${RIM.toFixed(2)}*p.x*own;return arms(vec3(cos(a)*r,.012*sin(p.x*22.-time*1.4+p.y*9.)*p.x*(1.-p.x)*4.,sin(a)*r),p.x,p.y,arm);}`;
// the circle itself, which turns to face us as the arms go out
const CIRCLE = `uniform float open,time;vec3 curl(vec3 p){float a=p.x*6.2831853,r=${RIM.toFixed(2)}*(1.+p.z)*(1.+open*.12),t=smoothstep(0.,.6,open)*1.5707963;
 float y=p.y+.010*sin(a*9.+time*.9+p.z*400.);return vec3(cos(a)*r,y*cos(t)+sin(a)*r*sin(t),sin(a)*r*cos(t)-y*sin(t));}`;

const WATER_V = `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position.x,0.,-position.y,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const WATER_F = `${NOISE}uniform vec3 eye,top,glow;uniform float alpha,time,size;varying vec3 vW;
float swell(vec2 p){return .55*noise(vec3(p*vec2(1.2,2.)+time*vec2(.10,.05),time*.18))+.28*noise(vec3(p.yx*3.9+11.-time*.12,time*.3))+.17*noise(vec3(p*9.+time*.2,time*.5));}
void main(){vec3 E=vW-eye,D=normalize(E);float d=length(E);vec2 p=vW.xz;float q=length(p)/size;
 // the small waves, and the way a look is thrown back by them
 float e=.05,h0=swell(p);vec2 g=vec2(swell(p+vec2(e,0.))-h0,swell(p+vec2(0.,e))-h0)/e;float calm=1./(1.+d*.035);
 vec3 N=normalize(vec3(-g.x*.105*calm,1.,-g.y*.105*calm)),R=reflect(D,N);R.y=max(abs(R.y),.02);
 float f=.05+.95*pow(1.-max(dot(-D,N),0.),4.5);
 vec3 c=vec3(.0008,.0022,.010)*(1.+h0)+(top*1.5*smoothstep(.0,.5,R.y)+glow*.16*exp(-R.y*7.))*f;
 // the circle of light stands a little over the water, and the light in the middle higher: each is seen again where the look goes
 vec2 at=vW.xz+R.xz/R.y*.16*size;float w=length(at)/size-1.;c+=vec3(1.,.70,.34)*(.95*exp(-w*w*2600.)+.16*exp(-w*w*160.));
 vec3 to=vec3(0.,.42,0.)-vW;float near=length(to-R*max(dot(to,R),0.));c+=vec3(.78,.88,1.)*(.85*exp(-near*near*26.)+.10*exp(-near*2.6))*min(1.,1.4/(1.+q*1.2));
 float a=alpha*smoothstep(3.5,1.2,q);gl_FragColor=vec4(c*a,a*.95);}`;

export function deep(scene, { ratio, small }) {
  const root = new THREE.Group(); scene.add(root);
  const ring = [], many = small ? 5 : 9, N = small ? 120 : 200;
  for (let i = 0; i < many; i++) { const off = i ? (rnd() - .5) * .05 : 0, y = i ? (rnd() - .5) * .05 : 0, sd = i / many, lum = i ? .22 + .4 * rnd() : 1; for (let j = 0; j < N; j++) ring.push([[j / N, y, off], [(j + 1) / N, y, off], j / N, (j + 1) / N, sd, lum]); }
  const fan = (n, m, make) => { const o = []; for (let i = 0; i < n; i++) { const [turn, own, lum] = make(i), z = own + (i % 4) * 100, sd = rnd(); for (let j = 0; j < m; j++) o.push([[j / m, turn, z], [(j + 1) / m, turn, z], j / m, (j + 1) / m, sd, lum]); } return o; };
  const open = { value: 0 }, look = { cap: 0, flow: 1, minW: .7, maxW: 3, power: 1.5 };
  const vaultAt = i => [i * 2.399963, rnd() * 2 - 1, .16 + .5 * rnd() ** 2];
  const circle = lines(ring, ratio, { ...look, col: '#ffcf8a', col2: '#fff0d2', col3: '#ffb56a', width: .034, maxW: 5, power: 1.9, warp: CIRCLE, more: { open } });
  const spokes = lines(fan(small ? 28 : 56, small ? 22 : 26, i => [i * 2.399963, i % 3 ? 1 : .55 + .4 * rnd(), .25 + .75 * rnd()]), ratio, { ...look, col: '#8fa8ff', col2: '#ffc27a', col3: '#e4ccff', width: .017, warp: SPOKE, more: { open } });
  const vault = lines(fan(small ? 24 : 46, small ? 40 : 52, vaultAt), ratio, { ...look, col: '#8fa8ff', col2: '#c9d6ff', col3: '#b79cff', width: .016, warp: VAULT, more: { open } });
  const below = lines(fan(small ? 14 : 26, 40, vaultAt), ratio, { ...look, col: '#5f78e0', col2: '#7f8ff0', col3: '#7a62d0', width: .03, warp: VAULT, more: { open: { value: 0 } } }); below.scale.y = -.92;
  const water = new THREE.Mesh(new THREE.CircleGeometry(RIM * 3.6, 64), mat(WATER_V, WATER_F, { alpha: { value: 1 }, size: { value: RIM } }, { side: THREE.DoubleSide })); water.renderOrder = -5; water.frustumCulled = false;
  root.add(water, below, vault, spokes, circle);
  return {
    /** a: how much of it shows, sea: how much of the water, o: 0 the circle on the deep, 1 the four arms */
    frame(a, sea, o, size) {
      root.visible = a > .004; if (!root.visible) return; root.scale.setScalar(size); open.value = o;
      for (const [l, k] of [[circle, 1.1 * (1 - Math.max(0, o - .7) / .3)], [spokes, .8], [vault, .75], [below, .30 * sea * (1 - o)]]) { l.visible = a * k > .004; set(l, 'alpha', a * k); }
      water.visible = sea > .004; set(water, 'alpha', sea); set(water, 'size', RIM * size);
    }
  };
}
