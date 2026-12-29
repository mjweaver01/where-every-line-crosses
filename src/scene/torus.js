// A ring of light: "of him, and through him, and to him, are all things" (Romans 11:36). Every line leaves the centre,
// goes up and around, and comes back in from below, so that together they draw a torus. At the cross the lines stop
// closing: each one swings out straight along one of the four arms and does not come back.
import { rnd, set, lines } from './kit.js';

const SHAPE = `uniform float open,time;
vec3 curl(vec3 p){                             // p: how far along the line, its place round the ring, its size + 100 for each arm
 float arm=floor(p.z/100.),size=p.z-arm*100.,th=p.x*3.14159265,s=sin(th),a=p.y+time*.05;
 vec3 loop=vec3(s*cos(a),cos(th)*1.35,s*sin(a))*size*s*s;
 vec2 d=arm<.5?vec2(0.,1.):arm<1.5?vec2(1.,0.):arm<2.5?vec2(0.,-1.):vec2(-1.,0.);
 float far=p.x*30.,fan=fract(p.y*1.7)-.5,deep=fract(p.y*3.1)-.5;
 vec3 ray=vec3(d*far+d.yx*fan*(.5+far*.13),deep*(.4+far*.08));
 return mix(loop,ray,smoothstep(0.,1.,clamp(open*1.25-p.x*.25,0.,1.)));}`;

export function torus(scene, { ratio, small }) {
  const n = small ? 36 : 76, m = small ? 42 : 52, seg = [];
  for (let i = 0; i < n; i++) {
    const turn = i * 2.399963, size = 3.9 + 4.2 * Math.pow(rnd(), 1.4) + (i % 4) * 100, seed = rnd(), lum = .3 + .7 * rnd();
    for (let j = 0; j < m; j++) seg.push([[j / m, turn, size], [(j + 1) / m, turn, size], j / m, (j + 1) / m, seed, lum]);
  }
  const l = lines(seg, ratio, { col: '#8fa8ff', col2: '#ffc27a', col3: '#e4ccff', width: .016, cap: 0, flow: 1, minW: .7, maxW: 3, power: 1.5, warp: SHAPE, more: { open: { value: 0 } } }); scene.add(l);
  return { frame(a, open, size) { l.visible = a > .004; if (!l.visible) return; set(l, 'alpha', a); set(l, 'open', open); l.scale.setScalar(size); } };
}
