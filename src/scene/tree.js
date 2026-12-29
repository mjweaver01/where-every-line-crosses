// The tree of life. In the city the cross takes root and puts out branches, leaves, blossom and twelve fruits (Revelation
// 22:2). It stays a cross: no leaf hangs in front of the beams.
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { mat, set, lines, bez, rnd, gauss } from './kit.js';
import { UNIT } from './cross.js';

const K = .2 * UNIT, FOOT = -2.5 * K + .03;                        // the cross in the city, and its foot
const LEAF_V = `attribute vec4 sd;attribute vec3 kd;uniform float px,time,grow;varying float vK,vS,vA,vG;varying vec2 vR;varying vec3 vP;
void main(){vec3 p=position;float g=smoothstep(kd.y,kd.y+.16,grow);p+=.022*vec3(sin(time*.9+sd.x*30.),sin(time*.7+sd.y*30.),cos(time*.8+sd.z*30.));vP=p;
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(kd.z*g*px/max(-v.z,.2)*2.,g>0.?1.5:0.);if(g<=0.)gl_Position=vec4(2.,2.,2.,1.);
 vK=kd.x;vS=sd.w;float a=sd.x*6.2832+.35*sin(time*1.1+sd.y*20.);vR=vec2(cos(a),sin(a));vG=sd.z;vA=g;}`;
const LEAF_F = `uniform float alpha,dim;varying float vK,vS,vA,vG;varying vec2 vR;varying vec3 vP;${NOISE}
void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;vec2 p=vec2(q.x*vR.x-q.y*vR.y,q.x*vR.y+q.y*vR.x);vec3 c;float a;
 float near=1./(1.+dot(vP,vP)*.9);
 if(vK<.5){ // a leaf: pointed at both ends, folded along its rib, with the light of the cross coming through it
  float w=.42*(1.-p.x*p.x)*(1.-.25*p.x);float d=abs(p.y)-w;a=smoothstep(.05,-.05,d);if(a<.01)discard;
  vec3 deep=mix(vec3(.018,.15,.035),vec3(.10,.30,.03),vS),lit=mix(vec3(.30,.72,.10),vec3(.95,.82,.18),vS*vS);
  float side=p.y>0.?.75:1.;float vein=smoothstep(.05,.0,abs(fract((p.x+abs(p.y)*.8)*4.)-.5)-.42);
  c=mix(deep,lit,.22+.55*side*vG+.75*near)*side;c+=vec3(1.,.86,.45)*smoothstep(.05,.0,abs(p.y))*.22;c*=1.-.12*vein;c+=vec3(1.,.95,.8)*.30*smoothstep(.55,.95,vG)*smoothstep(.3,-.1,length(p-vec2(-.1,.16)));}
 else if(vK<1.5){ // a blossom of five petals
  float r=length(p),t=atan(p.y,p.x);float e=.62+.30*cos(t*5.);a=smoothstep(.06,-.04,r-e);if(a<.01)discard;
  c=mix(vec3(1.05,.92,.84),vec3(1.,.50,.52),smoothstep(.55,.0,r)*.8)*(.75+.3*vG)+vec3(1.,.75,.2)*exp(-r*r*40.)*1.3;}
 else{float r=dot(p,p);if(r>1.)discard;vec3 N=vec3(q,sqrt(max(1.-dot(q,q),0.)));a=smoothstep(1.,.86,r); // a fruit
  vec3 b=mix(vec3(.85,.10,.03),vec3(1.,.55,.08),vS);c=b*(.35+.95*max(dot(N,normalize(vec3(-.4,.6,.7))),0.))+b*near*.8+vec3(1.,.95,.85)*pow(max(dot(N,normalize(vec3(-.3,.5,.8))),0.),40.)*1.2+vec3(1.,.7,.3)*pow(1.-N.z,3.)*.6;}
 gl_FragColor=vec4(c*a*alpha*dim,a*alpha*dim);}`;

export function tree(scene, under, { ratio, small }) {
  const root = new THREE.Group(); scene.add(root);
  const seg = [], pos = [], sd = [], kd = [], N = small ? 32 : 48;
  const inCross = (x, y, z) => z > -.12 * K && ((Math.abs(x) < .24 * K && y > -2.5 * K && y < 1.6 * K) || (Math.abs(y) < .24 * K && Math.abs(x) < 1.6 * K));
  const within = p => { const k = 2.25 * K / Math.max(2.25 * K, Math.hypot(p[0], p[2]), p[1]); return p.map(x => x * k); };    // inside the walls
  const leaf = (p, kind, when, size) => { p = within(p); if (inCross(...p)) p[2] = -.16 * K - rnd() * .5 * K; pos.push(...p); sd.push(rnd(), rnd(), rnd(), rnd()); kd.push(kind, when, size); };
  const limb = (p, u0, u1, lum, n = 9) => { for (let j = 0; j < n; j++) seg.push([bez(p, j / n), bez(p, (j + 1) / n), lerp(u0, u1, j / n), lerp(u0, u1, (j + 1) / n), .5, lum * (1 - .5 * j / n)]); };
  const lerp = (a, b, t) => a + (b - a) * t;
  // roots along the floor of the city
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd() * .5, r = K * (1.1 + rnd()), w = () => gauss() * .16 * K; limb([[0, FOOT + .22 * K, 0], [Math.cos(a) * r * .25, FOOT + .02, Math.sin(a) * r * .25], [Math.cos(a) * r * .6 + w(), FOOT, Math.sin(a) * r * .6 + w()], [Math.cos(a + .3) * r, FOOT, Math.sin(a + .3) * r]], 0, .3, 1); }
  // branches out of the upper half of the cross, upward and round to every side
  for (let i = 0; i < N; i++) {
    const on = rnd(), arm = i % 3, from = arm === 0 ? [0, lerp(.25, 1.5, on) * K, 0] : [(arm === 1 ? 1 : -1) * lerp(.25, 1.5, on) * K, 0, 0];
    const a = i * 2.4, out = K * (.8 + 1.25 * rnd()), up = K * (.35 + 1.35 * rnd()) * (rnd() < .26 ? -.5 : 1), t0 = .18 + .22 * on;
    const end = [from[0] + Math.cos(a) * out, from[1] + up, from[2] + Math.sin(a) * out * .95], mid = [from[0] + Math.cos(a) * out * .25, from[1] + up * .15, Math.sin(a) * out * .3], bend = [lerp(from[0], end[0], .75), from[1] + up * .55, end[2] * .7];
    const p = [from, mid, bend, end].map(within); limb(p, t0, t0 + .32, .9);
    for (let k = 0; k < 3; k++) { const t = .4 + .2 * k, b = bez(p, t), e = within(b.map((x, j) => x + gauss() * .34 * K + (j === 1 ? .16 * K : 0))); limb([b, b.map((x, j) => lerp(x, e[j], .3)), b.map((x, j) => lerp(x, e[j], .7) + (j === 1 ? .05 : 0)), e], t0 + .3, t0 + .45, .6, 4);
      for (let q = 0; q < (small ? 6 : 11); q++) { const s = .35 + .65 * rnd(); leaf(b.map((x, j) => lerp(x, e[j], s) + gauss() * .07 * K), rnd() < .13 ? 1 : 0, t0 + .32 + .22 * rnd(), K * (.105 + .07 * rnd())); } }
    for (let q = 0; q < (small ? 4 : 7); q++) leaf(bez(p, .3 + .7 * rnd()).map(x => x + gauss() * .09 * K), 0, t0 + .24 + .25 * rnd(), K * (.105 + .07 * rnd()));
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + .26, r = K * (1.25 + .8 * (i % 3) / 2); leaf([Math.cos(a) * r, K * (.2 + .5 * (i % 4)), Math.sin(a) * r], 2, .82 + .01 * i, K * .13); }
  const wood = lines(seg, ratio, { col: '#e8b060', width: .034, cap: 1, minW: .8, maxW: 4, power: 1.3, order: 6.2 }); set(wood, 'ink', .8);
  const g = new THREE.BufferGeometry(); for (const [n, d, k] of [['position', pos, 3], ['sd', sd, 4], ['kd', kd, 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(d), k));
  const grow = { value: 0 }, crown = (at, order, dim, extra) => { const m = new THREE.Points(g, mat(LEAF_V, LEAF_F, { grow, alpha: { value: 0 }, dim: { value: dim } }, extra)); m.frustumCulled = false; m.renderOrder = order; at.add(m); return m; };
  const leaves = crown(root, 6.3, 1, { depthWrite: true }), image = crown(under, -2.4, .14, { depthTest: false }); root.add(wood);
  return { frame(a, t) { root.visible = image.visible = a > .004; if (!root.visible) return; grow.value = a; set(wood, 'reveal', a * 1.05); set(wood, 'alpha', 1); set(leaves, 'alpha', 1); set(image, 'alpha', 1); } };
}
