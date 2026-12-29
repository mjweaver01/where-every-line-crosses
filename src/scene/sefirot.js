// The tree of the Kabbalah: ten lights, the sefirot, and the twenty-two paths between them, as Jewish mystics have drawn
// it since the Middle Ages. Light runs down it from the Crown. It is drawn to the measure of the ladder in strand.js, so
// that the two can lie one over the other.
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { mat, set, lines } from './kit.js';

// where each light stands (across, up) and what it is called. The right-hand column is on the reader's right.
export const TEN = [[0, 4, 'Crown'], [1, 3.5, 'Wisdom'], [-1, 3.5, 'Understanding'], [1, 2.5, 'Mercy'], [-1, 2.5, 'Strength'], [0, 2, 'Beauty'], [1, 1.5, 'Victory'], [-1, 1.5, 'Splendor'], [0, 1, 'Foundation'], [0, 0, 'Kingdom']];
// three paths across, seven straight down and twelve aslant
export const PATHS = [[1, 2], [3, 4], [6, 7], [1, 3], [2, 4], [3, 6], [4, 7], [0, 5], [5, 8], [8, 9], [0, 1], [0, 2], [1, 5], [2, 5], [1, 4], [2, 3], [3, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 8]];

const LIGHT_V = `attribute vec2 sd;uniform float px,time,grow,size;varying float vG,vB;varying vec2 vS;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float g=smoothstep(sd.x,sd.x+.16,grow);gl_PointSize=max(size*(1.+.18*sd.y)*2.6*g*px/max(-v.z,.2)*2.,1.);vG=g;vB=sd.y;vS=vec2(sd.x*40.,time);}`;
const LIGHT_F = `uniform float alpha;varying float vG,vB;varying vec2 vS;${NOISE}
void main(){vec2 p=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;p*=2.6;float r=length(p);
 vec3 tint=mix(vec3(.62,.74,1.),vec3(1.,.70,.34),vB);float in_=smoothstep(1.02,.94,r);vec3 c=vec3(0.);
 if(r<1.02){vec3 N=vec3(p,sqrt(max(1.-r*r,0.)));float n=fbm(vec3(p*1.7+vS.x,vS.y*.18));float f=1.-N.z;
  c=tint*(.16+.55*exp(-r*r*3.2)+.5*n*exp(-r*1.4))+vec3(1.)*exp(-r*r*16.)*1.5+tint*pow(f,2.2)*1.25+vec3(1.)*pow(max(dot(N,normalize(vec3(-.45,.6,.66))),0.),36.)*.9;}
 float halo=exp(-max(r-1.,0.)*3.2)*(1.-in_)*smoothstep(2.6,1.5,r);
 gl_FragColor=vec4((c*in_+tint*halo*.42)*alpha*vG,in_*.93*alpha*vG);}`;

export function sefirot(scene, { ratio }) {
  const root = new THREE.Group(), g = new THREE.BufferGeometry(), at = i => [TEN[i][0], TEN[i][1] - 2, 0]; scene.add(root);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TEN.flatMap((_, i) => at(i))), 3));
  g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(TEN.flatMap((x, i) => [(4 - x[1]) / 4 * .8, i === 5 ? 1 : 0])), 2));
  const cut = .27, seg = PATHS.map(([a, b]) => { const p = at(a), q = at(b), d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = k => p.map((x, j) => x + (q[j] - x) * k / d); return [m(cut), m(d - cut), (4 - TEN[a][1]) / 4 * .8 + .05, (4 - TEN[b][1]) / 4 * .8 + .05, .5, 1]; });
  const lights = new THREE.Points(g, mat(LIGHT_V, LIGHT_F, { grow: { value: 0 }, size: { value: .25 }, alpha: { value: 0 } }, { depthTest: false })), paths = [[.030, .34, -1], [.014, 1.1, 0]].map(([width, , head]) => { const m = lines(seg, ratio, { col: '#c9d6ff', width, cap: 0, minW: .8, maxW: 6, power: 1.3, order: 7 }); m.material.depthTest = false; set(m, 'head', head); return m; });
  lights.frustumCulled = false; lights.renderOrder = 7.2; root.add(...paths, lights);
  root.scale.setScalar(.98); const wp = new THREE.Vector3();
  return {
    /** where the name of a light is written: over the Crown, under the others on the middle line, and beside those at the sides */
    by: i => root.localToWorld(wp.set(TEN[i][0], TEN[i][1] - 2 + (i ? TEN[i][0] ? 0 : -.4 : .4), 0)),
    /** me: 1 while the ladder lies over it, when it has to stand still */
    frame(a, me, t) {
      root.visible = a > .004; if (!root.visible) return;
      root.rotation.y = .3 * Math.sin(t * .35) * (1 - me); root.updateMatrixWorld(); set(lights, 'grow', a); set(lights, 'alpha', Math.min(1, a * 1.6));
      paths.forEach((m, i) => { set(m, 'reveal', a * 1.1); set(m, 'alpha', (i ? .9 : .22) * a); if (i) set(m, 'head', (t * .16) % 1); });
    }
  };
}
