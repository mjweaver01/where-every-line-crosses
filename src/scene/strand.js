// The strand of life, as lit beads. It stands whole in the middle, where the threads are heading, and close up its four
// letters can be read. Then it untwists into the ladder that Jacob saw (Genesis 28:12), with lights going up and coming
// down on it (John 1:51). The ladder comes back over the tree of ten lights, and at the end gives way to the cross.
import * as THREE from 'three';
import { ENV } from './glsl.js';
import { V, mat, set, lines, rnd, star } from './kit.js';
import { UNIT } from './cross.js';
import { lin, ease, lerp } from './story.js';

const HALF = 5.6, RUNGS = 48;
// A pairs with T, and C with G. The order of the pairs is made up
const ROW = 'ATGCCGTAACGTTGCA', PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' }, letter = (j, near) => near ? ROW[j * 5 % 16] : PAIR[ROW[j * 5 % 16]];
// Both the beads and the lines are given as (how far up, how far across from -1 to 1, the rung this one belongs to in the ladder)
const SHAPE = `uniform float untwist;
vec3 curl(vec3 p){float t=mix(p.x,p.z,untwist),e=smoothstep(0.,1.,min(t,1.-t)/.16),a=(t-.5)*15.*(1.-untwist),r=.98*mix(.5,1.,mix(e,1.,untwist))*p.y;
 return vec3(cos(a)*r,(t*2.-1.)*${HALF.toFixed(1)},sin(a)*r);}`;
const BEAD_V = `attribute vec3 bd;uniform float px;varying float vC,vL;varying vec3 vP;${SHAPE}
void main(){vec4 v=modelViewMatrix*vec4(curl(position),1.);gl_Position=projectionMatrix*v;gl_PointSize=max(bd.x*px/max(-v.z,.2)*2.,1.5);vC=bd.y;vL=mix(bd.z,1.,untwist*.7);vP=v.xyz;}`;
const BEAD_F = `uniform float alpha,untwist;uniform vec3 ca,cb,lamp;varying float vC,vL;varying vec3 vP;${ENV}
void main(){vec2 p=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;float r=dot(p,p);if(r>1.)discard;vec3 N=vec3(p,sqrt(1.-r));vec3 b=vC>1.5?(vC<2.5?vec3(1.1,.62,.09):vC<3.5?vec3(.10,.36,1.1):vC<4.5?vec3(1.1,.13,.32):vec3(.13,.78,.38)):mix(ca,cb,vC);b=mix(b,vec3(1.15,.62,.26),untwist*(vC>1.5?.55:1.));
 float f=pow(1.-N.z,3.);vec3 L=normalize(lamp-vP);vec3 c=b*(.10+.9*max(dot(N,L)*.6+.4,0.))+env(reflect(vec3(0.,0.,-1.),N),.15)*(.05+.5*f)+b*f*1.6;c*=vL;
 float e=smoothstep(1.,.86,r);gl_FragColor=vec4(c*alpha*e,alpha*e);}`;
// Not drawn as angels: only lights, as many going up as coming down
const LIGHT_V = `attribute vec4 sd;uniform float px,time,alpha,big;varying float vA,vD;
void main(){float d=sd.w>.5?1.:-1.;float t=fract(sd.x+d*time*(.022+.02*sd.y));vec4 v=modelViewMatrix*vec4((sd.z-.5)*1.5+.12*sin(time*.7+sd.x*30.),(t*2.-1.)*${HALF.toFixed(1)}*1.12,.35*sin(sd.x*90.),1.);
 gl_Position=projectionMatrix*v;gl_PointSize=max((.62+.5*sd.y)*big*px/max(-v.z,.2),4.);vA=alpha*smoothstep(0.,.12,t)*smoothstep(1.,.88,t);vD=d;}`;
const LIGHT_F = `varying float vA,vD;void main(){vec2 p=gl_PointCoord*2.-1.;p.y*=vD;float w=mix(.55,.16,smoothstep(-.3,1.,p.y));float r=length(vec2(p.x/w*.5,p.y*(p.y<0.?1.5:.95)));if(r>1.)discard;
 float a=exp(-r*r*7.)*(1.-r);gl_FragColor=vec4(mix(vec3(1.,.66,.36),vec3(1.,.95,.86),exp(-r*5.))*a*vA*2.6,0.);}`;

export function strand(scene, { ratio, small }) {
  const root = new THREE.Group(), bp = [], bd = [], rung = [], back = [], un = { value: 0 }, more = { untwist: un }; scene.add(root);
  const near = t => ease(Math.min(t, 1 - t) / .16), bead = (p, r, c, l) => { bp.push(...p); bd.push(r, c, l); };
  const NB = small ? 150 : 230;
  for (let j = 0; j < NB; j++) for (const k of [0, 1]) {
    const t = j / (NB - 1), n = near(t), x = k ? -1 : 1; bead([t, x, t], .1 * lerp(.6, 1, n), k, lerp(.45, 1, n));
    if (j) back.push([[(j - 1) / (NB - 1), x, (j - 1) / (NB - 1)], [t, x, t], 0, 0, .5, lerp(.4, 1, n)]);
  }
  // four rungs of the strand close up into one rung of the ladder
  for (let j = 0; j < RUNGS; j++) {
    const t = (j + 1) / (RUNGS + 1), n = near(t), one = (Math.floor(j / 4) + .5) / (RUNGS / 4), l = lerp(.3, .7, n);
    rung.push([[t, 1, one], [t, 0, one], 0, 0, 0, l], [[t, 0, one], [t, -1, one], 0, 0, 1, l]);
    for (const u of [.25, .42, .58, .75]) bead([t, 1 - 2 * u, one], .066 * lerp(.7, 1, n), 2 + 'ATCG'.indexOf(letter(j, u < .5)), lerp(.4, .95, n));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); g.setAttribute('bd', new THREE.BufferAttribute(new Float32Array(bd), 3));
  const beads = new THREE.Points(g, mat(BEAD_V, BEAD_F, { ...more, alpha: { value: 0 }, ca: { value: lin('#ff6a4a', 1.2) }, cb: { value: lin('#ffb84a', 1.2) }, lamp: { value: V(0, 0, 0) } }, { depthWrite: true })); beads.frustumCulled = false; beads.renderOrder = 4.8;
  const rungs = lines(rung, ratio, { col: '#ffd2a4', width: .024, cap: 0, maxW: 3, power: .8, warp: SHAPE, more }), glint = lines(back, ratio, { col: '#ffb08a', width: .012, cap: 0, maxW: 2, power: 2, order: 5, warp: SHAPE, more });
  const AN = small ? 18 : 28, ag = new THREE.BufferGeometry(), sd = new Float32Array(AN * 4); for (let i = 0; i < AN; i++) sd.set([rnd(), rnd(), rnd(), i % 2], i * 4);
  ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(AN * 3), 3)); ag.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
  const lights = new THREE.Points(ag, mat(LIGHT_V, LIGHT_F, { alpha: { value: 0 }, big: { value: 1 } })); lights.frustumCulled = false; lights.renderOrder = 8;
  const heaven = star('#fff0d8', 4.6); set(heaven, 'rays', .9); heaven.position.y = HALF + .1;      // "the top of it reached to heaven"
  root.add(rungs, beads, glint, lights, heaven);
  let face = null;
  const wp = V(0, 0, 0);
  return {
    /** the letters to be read on the strand, and where each one stands. face: 0 when its pair is in front of it or behind it */
    letters: [17, 22, 27, 32].flatMap(j => [1, -1].map(k => ({
      text: letter(j, k > 0),
      where: () => { const t = (j + 1) / (RUNGS + 1), a = (t - .5) * 15; return root.localToWorld(wp.set(Math.cos(a) * 1.36 * k, (t * 2 - 1) * HALF, Math.sin(a) * 1.36 * k)); },
      face: () => { const x = Math.cos(((j + 1) / (RUNGS + 1) - .5) * 15 - root.rotation.y); return ease((Math.abs(x) - .3) / .3); }
    }))),
    /** a: how much of it shows, u: 0 a strand, 1 a ladder, going: the lights on it, ga: how far the threads are gathered in,
        me: 1 while it lies over the tree of ten lights, when its rungs have to fall on the tree's paths */
    frame(a, u, going, ga, me, t, cam) {
      root.visible = a > .004 || going > .004; if (!root.visible) return;
      un.value = u; root.position.y = -.5 * UNIT * ga; root.scale.set(lerp(1, .85, ga), lerp(1 + .05 * me, 2 * UNIT / HALF, ga), lerp(1, .85, ga));
      // it turns all the time, but a ladder has to be seen from the front: stop at the nearest full turn
      const turn = t * .3; if (u < .001) face = null; else if (face === null) face = Math.round(turn / 6.283185) * 6.283185; root.rotation.y = face === null ? turn : lerp(turn, face, u);
      const lamp = beads.material.uniforms.lamp.value.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse); lamp.x -= 5; lamp.y += 5; lamp.z += 8;
      for (const [m, k] of [[beads, 1], [rungs, .7], [glint, .5]]) { m.visible = a > .004; set(m, 'alpha', a * k); } beads.material.depthWrite = a > .7;
      lights.visible = going > .004; set(lights, 'alpha', going); set(lights, 'big', lerp(.5, 1, ga));
      const h = going * u * (1 - me) * (1 - ease(ga * 6)); heaven.visible = h > .004; set(heaven, 'alpha', h);
    }
  };
}
