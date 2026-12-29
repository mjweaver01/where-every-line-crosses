// The bush that "burned with fire, and the bush was not consumed" (Exodus 3:2): dark thorn branches standing whole in a
// tall flame, sparks going up from it, and its light on the ground.
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { mat, set, lines, bez, rnd, gauss, BILLBOARD_V } from './kit.js';

const FOOT = -1.95;
const FLAME_F = `uniform float alpha,time;varying vec2 p;${NOISE}
void main(){vec2 q=p;float y=q.y*.5+.5;q.x+=(noise(vec3(q.y*2.2-time*.7,time*.25,1.))-.5)*.34*y;
 float n=fbm(vec3(q.x*2.7,q.y*1.7-time*.85,time*.16)),m=fbm(vec3(q.x*6.5+n*2.2,q.y*3.3-time*1.6,time*.22+7.));
 float w=(.30+.46*smoothstep(.0,.22,y))*pow(max(1.-y*.98,0.),.62)+.02;float in_=1.-abs(q.x)/w;
 float f=smoothstep(.0,.95,in_*.95+(n*.95+m*.62-.78)*(.7+.9*y)-.10*y);
 vec3 c=mix(vec3(.55,.035,.015),vec3(1.,.27,.035),smoothstep(.05,.5,f));c=mix(c,vec3(1.,.62,.17),smoothstep(.45,1.,f));
 c*=f*(.30+.62*f*(.55+.7*m));c+=vec3(1.,.38,.12)*.10*exp(-dot(p*vec2(1.,.85),p*vec2(1.,.85))*2.6);
 float k=smoothstep(1.,.72,length(p*vec2(1.,.92)))*smoothstep(-.88,-.70,p.y);gl_FragColor=vec4(c*k,f*.42*k)*alpha;}`;
const POOL_F = `uniform float alpha,time;varying vec2 vU;${NOISE}
void main(){vec2 q=vU*2.-1.;float r=length(q);float g=fbm(vec3(q*9.,1.))*.7+noise(vec3(q*46.,4.))*.5;float fl=.85+.3*noise(vec3(time*2.2,3.,1.));
 float a=smoothstep(1.,.05,r);gl_FragColor=vec4(vec3(1.,.36,.10)*a*a*g*.42*fl*alpha,.5*a*a*alpha);}`;
const SPARK_V = `attribute vec4 sd;uniform float px,time,alpha;varying float vA;
void main(){float t=fract(sd.x+time*(.07+.08*sd.y));vec3 p=vec3((sd.z-.5)*2.4*(1.-.35*t)+.3*sin(time*.9+sd.x*40.+t*5.),${FOOT.toFixed(2)}+.6+t*4.9,(sd.w-.5)*1.4);
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max((.035+.05*sd.y)*px/max(-v.z,.2),1.5);vA=alpha*smoothstep(0.,.12,t)*pow(1.-t,1.4);}`;
const SPARK_F = `varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.55,.18)*exp(-r*4.)*vA*2.4,0.);}`;

export function bush(scene, { ratio, small }) {
  const root = new THREE.Group(); scene.add(root);
  const board = (f, size, order, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(BILLBOARD_V, f, { alpha: { value: 0 }, size: { value: size } }, { depthTest: false })); m.renderOrder = order; m.frustumCulled = false; m.position.set(...at); root.add(m); return m; };
  // stems that start together at the foot, part, and part again, with a thorn here and there
  const wood = [], rim = [], thorns = [], twig = (p, w, depth) => {
    const n = depth ? 5 : 9;
    for (let j = 0; j < n; j++) { const a = bez(p, j / n), b = bez(p, (j + 1) / n), u = [j / n, (j + 1) / n].map(x => (depth * .3 + x * .4)); wood.push([a, b, u[0], u[1], .5, w * (1 - .45 * j / n)]); rim.push([[a[0] - .012, a[1] + .018, a[2]], [b[0] - .012, b[1] + .018, b[2]], u[0], u[1], .5, w]);
      if (depth && j % 2) { const s = rnd() < .5 ? -1 : 1; thorns.push([b, [b[0] + s * .07, b[1] + .05 + .03 * gauss(), b[2]], u[1], u[1], .5, 1]); } }
    if (depth < 2) for (let k = 0; k < (small ? 2 : 3); k++) { const t = .42 + .24 * k, a = bez(p, t), e = [a[0] + gauss() * .42 + a[0] * .28, a[1] + .22 + .42 * rnd(), a[2] + gauss() * .3], m = f => a.map((x, i) => x + (e[i] - x) * f + (i === 0 ? gauss() * .09 : 0)); twig([a, m(.35), m(.7), e], w * .62, depth + 1); }
  };
  for (let i = 0; i < 8; i++) { const d = (i - 3.5) / 3.5, x = d * 1.35 + gauss() * .16, h = 2.35 - 1.05 * d * d + .55 * rnd(), f = d * .34 + gauss() * .05; twig([[f, FOOT + .04 * gauss(), .16 * gauss()], [f + d * .10 + .16 * gauss(), FOOT + h * .3, .2 * gauss()], [x * .62 + .22 * gauss(), FOOT + h * .62, .3 * gauss()], [x, FOOT + h, .35 * gauss()]], 1, 0); }
  const flame = board(FLAME_F, 2.9, 4, [0, .55, 0]);
  const dark = lines(wood, ratio, { col: '#1c0907', width: .05, cap: 1, minW: .8, maxW: 6, power: 1, order: 6 }), edge = lines(rim, ratio, { col: '#ffb45a', width: .011, cap: 0, minW: .5, maxW: 2, power: 1, order: 6.1 }); set(dark, 'ink', .96); const sharp = lines(thorns, ratio, { col: '#1c0907', width: .016, cap: 0, minW: .5, maxW: 3, power: 1, order: 6 }); set(sharp, 'ink', .9); root.add(dark, sharp, edge);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), mat(`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, POOL_F, { alpha: { value: 0 } })); pool.rotation.x = -Math.PI / 2; pool.position.y = FOOT; pool.renderOrder = 3.5; root.add(pool);
  const N = small ? 40 : 80, g = new THREE.BufferGeometry(), sd = new Float32Array(N * 4).map(rnd); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
  const sparks = new THREE.Points(g, mat(SPARK_V, SPARK_F, { alpha: { value: 0 } })); sparks.frustumCulled = false; sparks.renderOrder = 7; root.add(sparks);
  return { frame(a) { root.visible = a > .004; if (!root.visible) return; for (const [m, k] of [[flame, 1], [dark, 1], [sharp, 1], [edge, .26], [pool, 1], [sparks, 1]]) set(m, 'alpha', a * k); } };
}
