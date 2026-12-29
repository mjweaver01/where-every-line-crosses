// Points of light: one set, with a new arrangement for each part. Both arrangements are read in the vertex shader from
// a texture, so nothing is sent to the graphics card while the page scrolls. Also the strand of life, as lit beads.
import * as THREE from 'three';
import { ENV } from './glsl.js';
import { V, mat, set, lines, bez, rnd, gauss } from './kit.js';
import { ring } from './crystals.js';
import { UNIT } from './cross.js';
import { FLOOR } from './land.js';
import { lin, ease, lerp } from './story.js';

const PART_V = `
attribute float id;attribute vec4 sd;uniform highp sampler2D tp,tc;uniform float pa,pb,pf,time,px,alpha,size;varying float vA;varying vec3 vS;
vec3 at(float s,out float m){ivec2 k=ivec2(int(mod(id,128.)),int(floor(id/128.))+64*int(s));vec4 p=texelFetch(tp,k,0),c=texelFetch(tc,k,0);
 float w=c.w*time,cs=cos(w),sn=sin(w);vec3 d=p.xyz-c.xyz;d=vec3(d.x*cs+d.z*sn,d.y,d.z*cs-d.x*sn);m=p.w;return c.xyz+d;}
void main(){float ma,mb;vec3 A=at(pa,ma),B=at(pb,mb);
 float f=smoothstep(0.,1.,clamp(pf*1.5-sd.x*.5,0.,1.));float mid=f*(1.-f)*4.;
 // on the way from one shape to the next the points swirl round the centre instead of cutting straight across
 vec3 p=mix(A,B,f);float tw=mid*(.5+sd.y)*.7;p.xz=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*p.xz;p+=mid*(sd.yzw-.5)*2.6;
 p+=.06*vec3(sin(time*.5+sd.x*40.),cos(time*.4+sd.y*40.),sin(time*.3+sd.z*40.));
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
 float z=max(-v.z,.2);float m=mix(ma,mb,f);float s=size*m*px/z;float least=1.5*px/900.+.7;float most=px*.05;
 gl_PointSize=clamp(s,least,most);
 float tk=.62+.38*sin(time*(.6+sd.y*2.)+sd.z*50.);
 vA=alpha*tk*clamp(s/least,.18,1.)*smoothstep(2.5,6.,z)*clamp(m*1.6,0.,1.);vS=sd.yzw;}`;
const PART_F = `
uniform vec3 col;varying float vA;varying vec3 vS;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=exp(-r*7.)*1.7*(1.-r);
 vec3 c=mix(col,mix(vec3(.55,.70,1.),vec3(1.,.66,.40),step(.5,vS.z)),.45*step(.72,vS.x));gl_FragColor=vec4(c*a*vA*1.5,0.);}`;
const BEAD_V = `attribute vec3 bd;uniform float px;varying float vC,vL;varying vec3 vP;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(bd.x*px/max(-v.z,.2)*2.,1.5);vC=bd.y;vL=bd.z;vP=v.xyz;}`;
const BEAD_F = `uniform float alpha;uniform vec3 ca,cb,lamp;varying float vC,vL;varying vec3 vP;${ENV}
void main(){vec2 p=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;float r=dot(p,p);if(r>1.)discard;vec3 N=vec3(p,sqrt(1.-r));vec3 b=mix(ca,cb,vC);
 float f=pow(1.-N.z,3.);vec3 L=normalize(lamp-vP);vec3 c=b*(.10+.9*max(dot(N,L)*.6+.4,0.))+env(reflect(vec3(0.,0.,-1.),N),.15)*(.05+.5*f)+b*f*1.6;c*=vL;
 float e=smoothstep(1.,.86,r);gl_FragColor=vec4(c*alpha*e,alpha*e);}`;

export function particles(scene, { ratio, small, kinds, threadPts, flames }) {
  const TN = threadPts.length, MAXP = 8192, PN = small ? 4000 : 8192, dp = new Float32Array(MAXP * 8 * 4), dc = new Float32Array(MAXP * 8 * 4);
  const put = (s, i, p, size, c = [0, 0, 0], w = 0) => { const k = (s * MAXP + i) * 4; dp.set([p[0], p[1], p[2], size], k); dc.set([c[0], c[1], c[2], w], k); };
  const onEdge = seg => { const e = seg[Math.floor(rnd() * seg.length)], t = rnd(); return e[0].map((x, k) => lerp(x, e[1][k], t)); };
  const disc = (r0, r1, th) => { const r = r0 + (r1 - r0) * Math.pow(rnd(), .8), a = rnd() * 6.2832; return [Math.cos(a) * r, gauss() * th, Math.sin(a) * r]; };
  const ARMS = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]];
  for (let i = 0; i < MAXP; i++) {
    const big = Math.pow(rnd(), 9) * 1.9 + .42, q = rnd();
    // 0: a wide spiral of dust round the nest
    if (q < .72) { const p = disc(3.5, 12, .12), r = Math.hypot(p[0], p[2]), arm = Math.round(rnd() * 2) * Math.PI + r * .55 + gauss() * .42; p[0] = Math.cos(arm) * r; p[2] = Math.sin(arm) * r; put(0, i, p, big, undefined, .16 / Math.sqrt(r)); }
    else { const v = V(gauss(), gauss(), gauss()).multiplyScalar(4.4); put(0, i, [v.x, v.y, v.z], big, undefined, .02); }
    // 1: sparks round the five crystals, and dust drifting between them
    { const k = kinds[i % 5], c = [k.at.x, k.at.y, 0]; if (i % 4) { const e = onEdge(k.seg), far = 1.03 + Math.abs(gauss()) * .16; put(1, i, e.map((x, j) => x * far + c[j]), big * .55, c, .25); } else put(1, i, disc(4.6, 13, 1.1), big, undefined, .02); }
    // 2: a band of fixed stars outside Saturn
    { const a = rnd() * 6.2832, r = 6.8 + Math.abs(gauss()) * 1.9; put(2, i, [Math.cos(a) * r, gauss() * .32, Math.sin(a) * r], big, undefined, .025); }
    // 3: loose points far out along the threads; none has reached the middle
    { const p = bez(threadPts[i % TN], Math.pow(rnd(), 1.3) * .6); put(3, i, p.map(x => x + gauss() * .4), big, undefined, .012); }
    // 4: a whirlwind, with fire folding in on itself
    { const t = rnd(), a = rnd() * 6.2832 + t * 9, r = 1 + 8.5 * Math.pow(Math.abs(t - .5) * 2, 1.4) + rnd() * 1.6; put(4, i, [Math.cos(a) * r, (t - .5) * 17, Math.sin(a) * r], big * .9, undefined, 1.1 / (.8 + r)); }
    // 5: drawn in along the four arms, and seeds of light over the grass
    if (q < .3) { const a = ARMS[[0, 1, 3][i % 3]], l = 5.5 + Math.pow(rnd(), 1.4) * 22; put(5, i, [0, 1, 2].map(k => a[k] * l + gauss() * (.12 + l * .03)), big * .8, undefined, 0); }
    else put(5, i, [gauss() * 13, FLOOR + .2 + 11 * Math.pow(rnd(), 2.2), -8 + rnd() * 32], q < .75 ? 0 : big * .8, undefined, .006);
    // 6: a small light in every pair of hands, the same on both sides
    { const l = flames[i % flames.length]; if (i < flames.length) put(6, i, [l.x, l.y + .05, l.z], 7.5); else if (i < flames.length * 4) put(6, i, [l.x + gauss() * .03, l.y + .06 + .1 * rnd(), l.z + gauss() * .03], 2.6); else { const d = i % 2 ? 1 : -1; put(6, i, [d * (3 + rnd() * 16), FLOOR + .5 + 10 * Math.pow(rnd(), 2.2), -4 + rnd() * 24], q < .5 ? 0 : big * .8); } }
    // 7: light going out through the twelve gates
    { const w = i % 4, gate = (Math.floor(i / 4) % 3 - 1) * .3333 * UNIT, l = UNIT * .5 + Math.pow(rnd(), 1.7) * 8, sp = (l - UNIT * .5) * .06, x = gate + gauss() * (.08 + sp), y = Math.max(-.5 * UNIT + .05, -.28 * UNIT + gauss() * (.12 + sp) + sp * 2.); put(7, i, [[x, y, l], [l, y, x], [x, y, -l], [-l, y, x]][w], q < .55 ? 0 : big * .7); }
  }
  const tex = d => { const t = new THREE.DataTexture(d, 128, 512, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  const pg = new THREE.BufferGeometry(), ids = new Float32Array(PN), sd = new Float32Array(PN * 4); for (let i = 0; i < PN; i++) { ids[i] = i; sd.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute('id', new THREE.BufferAttribute(ids, 1)); pg.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
  const cloud = new THREE.Points(pg, mat(PART_V, PART_F, { tp: { value: tex(dp) }, tc: { value: tex(dc) }, pa: { value: 0 }, pb: { value: 1 }, pf: { value: 0 }, alpha: { value: 1 }, size: { value: .05 }, col: { value: [1, 1, 1] } })); cloud.frustumCulled = false; cloud.renderOrder = 7; scene.add(cloud);

  // the strand of life stands whole in the middle, where the threads are heading, and gives way there to the upright of the cross
  const helix = new THREE.Group(); scene.add(helix); const HALF = 5.6;
  const near = t => ease(Math.min(t, 1 - t) / .16);                                 // 0 at either end of the strand, 1 along the rest of it
  const hx = (t, k) => { const r = .98 * lerp(.5, 1, near(t)), a = (t - .5) * 15 + k * Math.PI; return [Math.cos(a) * r, lerp(-HALF, HALF, t), Math.sin(a) * r]; };
  const bp = [], bd = [], rung = [], back = []; const bead = (p, r, c, l) => { bp.push(...p); bd.push(r, c, l); };
  const NB = small ? 150 : 230; for (let j = 0; j < NB; j++) for (const k of [0, 1]) { const t = j / NB; const n = near(t); bead(hx(t, k), .1 * lerp(.6, 1, n), k, lerp(.45, 1, n)); if (j) back.push([hx((j - 1) / NB, k), hx(t, k), 0, 0, .5, lerp(.4, 1, n)]); }
  for (let j = 1; j < 48; j++) { const t = j / 49, n = near(t), a = hx(t, 0), b = hx(t, 1), m = a.map((x, k) => (x + b[k]) / 2); rung.push([a, m, 0, 0, 0, lerp(.3, .7, n)], [m, b, 0, 0, 1, lerp(.3, .7, n)]); for (const u of [.25, .42, .58, .75]) bead(a.map((x, k) => lerp(x, b[k], u)), .052 * lerp(.7, 1, n), u < .5 ? .25 : .75, lerp(.4, .85, n)); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); bg.setAttribute('bd', new THREE.BufferAttribute(new Float32Array(bd), 3));
  const beads = new THREE.Points(bg, mat(BEAD_V, BEAD_F, { alpha: { value: 0 }, ca: { value: lin('#ff6a4a', 1.2) }, cb: { value: lin('#ffb84a', 1.2) }, lamp: { value: V(0, 0, 0) } }, { depthWrite: true })); beads.frustumCulled = false; beads.renderOrder = 4.8;
  const rungs = lines(rung, ratio, { col: '#ffd2a4', width: .024, cap: 0, maxW: 3, power: .8 }), glint = lines(back, ratio, { col: '#ffb08a', width: .012, cap: 0, maxW: 2, power: 2, order: 5 }); helix.add(rungs, beads, glint);
  return {
    frame(ps, alpha, col, th, ga, s, t, cam) {
      ps = Math.min(Math.max(ps, 0), 6.9999); const u = cloud.material.uniforms; u.pa.value = Math.floor(ps); u.pb.value = Math.floor(ps) + 1; u.pf.value = ps - Math.floor(ps); u.alpha.value = alpha; u.col.value = col;
      const ha = th * ease((s - 2.99) / .12) * (1 - ease((s - 5.31) / .13)); helix.visible = ha > .004 && s > 1; if (!helix.visible) return;
      // centred on the point where the threads will cross; as they are gathered in it takes the length and the place of the upright
      helix.rotation.y = t * .3; helix.position.y = -.5 * UNIT * ga; helix.scale.set(lerp(1, .85, ga), lerp(1, 2 * UNIT / HALF, ga), lerp(1, .85, ga));
      const lamp = beads.material.uniforms.lamp.value.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse); lamp.x -= 5; lamp.y += 5; lamp.z += 8; set(beads, 'alpha', ha); beads.material.depthWrite = ha > .7; set(rungs, 'alpha', ha * .7); set(glint, 'alpha', ha * .5);
    }
  };
}
