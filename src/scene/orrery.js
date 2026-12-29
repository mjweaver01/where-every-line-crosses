// Kepler's planets. slip = 0: engraved brass bands on his first spheres. slip = 1: his ellipses, the Sun at one focus,
// each planet drawing a trail of light that is longer where it runs faster.
import * as THREE from 'three';
import { NOISE, ENV, PBR, WORLD_V } from './glsl.js';
import { mat, set, lines, loop, circle } from './kit.js';
import { R } from './crystals.js';
import { lin, lerp } from './story.js';

const ELL = [[5.3, .17, 1.6], [4.05, .145, .3], [3, .2, 5.8], [2.1, .05, 1.8], [1.45, .02, 2.3], [.85, .52, 1.35]]; // half-length, stretch (drawn about three times the true value), direction
const NAMES = ['Saturn', 'Jupiter', 'Mars', 'Earth', 'Venus', 'Mercury'];
const LOOK = [ // two colours, bands, clouds, size
  ['#d9b877', '#8f6a3c', 9, .1, .2], ['#e2b48a', '#8a4b2e', 12, .5, .25], ['#d8683a', '#5a2214', 0, 1, .125], ['#2f6fd0', '#1c5a34', 0, 1.6, .14], ['#f0d9a8', '#b98a4a', 3, .7, .135], ['#a79c92', '#57504c', 0, 1, .09]
];

const BAND_V = `uniform float tall;varying vec3 vW,vN;varying vec2 vU;void main(){vec3 p=vec3(position.x,position.y*tall,position.z);vU=uv;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const BAND_F = `uniform float alpha,marks;uniform vec3 eye,sunCol;varying vec3 vW,vN;varying vec2 vU;${NOISE}${ENV}${PBR}
void main(){
 vec3 V=normalize(eye-vW),N=normalize(vN);bool inner=dot(N,V)<0.;if(inner)N=-N;
 // degrees cut into the metal: a long mark every ten, a short one between
 float x=vU.x*marks,y=vU.y;float w=fwidth(x)*.7;float m=abs(fract(x+.5)-.5);float ten=step(abs(mod(floor(x+.5),6.)),.5);
 float cut=(1.-smoothstep(.07,.07+w,m))*step(y,mix(.42,.7,ten))*step(.12,y);cut=max(cut,1.-smoothstep(.02,.05,abs(y-.12)));cut=max(cut,1.-smoothstep(.02,.05,abs(y-.88)));
 vec3 base=mix(vec3(.95,.62,.27),vec3(.30,.14,.05),cut*.85);float r=mix(.24+.12*noise(vec3(vU.x*300.,y*3.,1.)),.6,cut);
 vec3 L=-normalize(vW);vec3 c=surround(base,1.,r,N,V,1.)+lamp(base,1.,r,N,V,L,sunCol*5.);
 c+=base*vec3(.13,.11,.13);if(inner)c+=base*sunCol*.35*max(dot(N,L),0.);
 gl_FragColor=vec4(c*alpha,alpha);}`;
const PLANET_F = `uniform vec3 ca,cb,sunCol,eye;uniform float bands,cloud,alpha,time,kind;varying vec3 vW,vN;varying vec2 vU;varying vec3 vO;${NOISE}
void main(){vec3 N=normalize(vN),V=normalize(eye-vW),L=-normalize(vW);
 vec3 o=normalize(vO);float n=fbm(o*3.2+vec3(kind*3.));float m=bands>0.?.5+.5*sin(o.y*bands+n*cloud*4.):smoothstep(.46,.56,n);
 vec3 c=mix(ca,cb,m*.85);if(kind>2.5&&kind<3.5)c=mix(c,vec3(.9),smoothstep(.52,.66,fbm(o*4.+vec3(time*.03,9.,0.))));
 float d=max(dot(N,L),0.);vec3 col=c*(sunCol*2.4*d+vec3(.012,.018,.05));
 float rim=pow(1.-max(dot(N,V),0.),3.);col+=mix(ca,vec3(.6,.75,1.),.5)*rim*(.12+1.1*pow(max(dot(N,L)+.25,0.),2.));
 gl_FragColor=vec4(col*alpha,alpha);}`;

export function orrery(scene, { ratio, small }) {
  const root = new THREE.Group(); scene.add(root); const SUN = { value: [1, 1, 1] };
  const cyl = new THREE.CylinderGeometry(1, 1, 1, small ? 96 : 160, 1, true), ball = new THREE.SphereGeometry(1, small ? 24 : 40, small ? 16 : 28);
  const planets = NAMES.map((name, i) => {
    const g = new THREE.Group(), [ca, cb, bands, cloud, big] = LOOK[i];
    const l = lines(loop(circle(1)), ratio, { col: '#ffdca6', width: .012, cap: 0, minW: .7, maxW: 3, power: 1.5 });
    const band = new THREE.Mesh(cyl, mat(BAND_V, BAND_F, { alpha: { value: 1 }, tall: { value: .1 }, marks: { value: 144 }, sunCol: SUN }, { side: THREE.DoubleSide, depthWrite: true })); band.renderOrder = 1;
    const dot = new THREE.Mesh(ball, mat(WORLD_V.replace('void main(){', 'varying vec3 vO;void main(){vO=position;'), PLANET_F, { ca: { value: lin(ca) }, cb: { value: lin(cb) }, bands: { value: bands }, cloud: { value: cloud }, alpha: { value: 1 }, kind: { value: i }, sunCol: SUN }, { depthWrite: true })); dot.renderOrder = 6;
    g.add(l, band, dot);
    let halo = null;
    if (!i) { // Saturn's ring
      halo = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.3, 64, 1), mat(WORLD_V.replace('void main(){', 'varying float vr;void main(){vr=length(position.xy);'), `uniform float alpha;uniform vec3 sunCol;varying float vr;${NOISE}void main(){float x=(vr-1.35)/.95;float k=.35+.65*noise(vec3(vr*26.,0.,0.));k*=smoothstep(0.,.06,x)*smoothstep(1.,.92,x)*(1.-.85*smoothstep(.03,.0,abs(x-.62)));gl_FragColor=vec4(vec3(.95,.74,.46)*sunCol*k*alpha,k*.75*alpha);}`, { alpha: { value: 1 }, sunCol: SUN }, { side: THREE.DoubleSide }));
      halo.rotation.x = -1.15; halo.renderOrder = 6; dot.add(halo);
    }
    root.add(g);
    return { name, r: R[i], ell: ELL[i], g, l, band, dot, halo, big, w: .5 / Math.pow(R[i], 1.1), w2: 1.5 / Math.pow(ELL[i][0], 1.5), a: i * 2.1 };
  });
  return {
    planets,
    frame(or, sl2, t, sunCol) {
      root.visible = or > .004; if (!root.visible) return; SUN.value = sunCol;
      planets.forEach((p, i) => {
        const [A, ec, dir] = p.ell, a = lerp(p.r, A, sl2), e = ec * sl2, bb = a * Math.sqrt(1 - e * e), tilt = 1 - sl2;
        p.g.rotation.set([.05, -.04, .07, 0, -.06, .1][i] * tilt, dir * sl2, [.04, .06, -.05, .02, .05, -.08][i] * tilt);
        p.l.position.x = p.band.position.x = -a * e; p.l.scale.set(a, 1, bb); p.band.scale.set(a, 1, bb);
        const M = p.a + t * lerp(p.w, p.w2, sl2); let E = M; for (let n = 0; n < 5; n++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // equal areas in equal times
        p.dot.position.set(a * (Math.cos(E) - e), 0, bb * Math.sin(E)); p.dot.rotation.y = t * .3;
        p.dot.scale.setScalar(lerp(.055 * Math.sqrt(p.r) + .012, p.big, sl2)); set(p.dot, 'alpha', or); if (p.halo) set(p.halo, 'alpha', or);
        const metal = or * (1 - clampTo(sl2 * 1.6)); p.band.visible = metal > .01; set(p.band, 'alpha', metal); set(p.band, 'tall', .075 * Math.sqrt(p.r));
        p.dot.material.depthWrite = or > .98; p.band.material.depthWrite = metal > .98;
        p.l.visible = sl2 > .01; set(p.l, 'alpha', or * sl2); set(p.l, 'head', ((E / 6.283185) % 1 + 1) % 1);
      });
    }
  };
}
const clampTo = x => Math.min(1, Math.max(0, x));
