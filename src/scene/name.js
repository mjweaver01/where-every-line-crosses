// The four letters of the Name of God, yod, he, vav, he, written from right to left. They take light one after another, stand
// whole, and are never broken up: at the end the light behind them rises until it is all that can be seen, and it is
// the light from which every line comes in to the cross.
import * as THREE from 'three';
import { NOISE, ENV, PBR } from './glsl.js';
import { mat, set, BILLBOARD_V } from './kit.js';

// Outlines from the typeface Frank Ruhl Libre (SIL Open Font License), a thousand units to the letter's square
const YOD = [307, 'M152 204 139 230Q178 256 200 284Q221 311 221 340Q221 363 210 374Q200 384 172 384H94Q56 384 39 401Q22 418 22 462Q22 495 28 523Q35 551 42 571Q50 591 53 597H72V579Q72 567 78 558Q85 550 100 550H194Q229 550 244 534Q260 519 264 510Q268 502 270 484Q273 467 275 446Q277 426 277 409Q277 357 262 320Q248 284 227 261Q206 238 185 224Q164 211 152 204Z'];
const HE = [532, 'M405 -4Q399 -4 393 -4Q387 -3 382 -2V6Q389 17 390 29Q391 41 391 75V239Q391 289 398 320Q405 350 412 364Q420 379 422 382V384H129Q92 384 74 400Q57 417 57 462Q57 495 64 524Q71 552 78 572Q86 591 88 597H107V586Q107 565 113 558Q119 550 136 550H451Q475 550 475 527V394L468 385Q453 370 450 336Q447 301 451 250L463 89Q467 42 452 19Q437 -4 405 -4ZM85 -4Q75 -4 63 -1V6Q67 11 70 20Q73 28 73 48V191Q73 244 88 268Q104 292 130 292Q134 292 137 292Q140 291 146 289V283Q140 277 137 265Q134 253 135 236L143 71Q145 32 128 14Q110 -4 85 -4Z'];
const VAV = [324, 'M206 -4Q200 -4 194 -4Q188 -3 183 -2V6Q188 13 190 25Q192 37 192 75V307Q192 350 184 363Q177 376 149 380L69 391Q46 395 38 412Q30 428 30 453Q30 482 37 512Q44 542 53 565Q62 588 65 598H84V586Q84 570 89 562Q94 554 109 552L177 541Q219 535 230 512Q240 490 242 443L262 89Q264 42 251 19Q238 -4 206 -4Z'];
/** The letters in the order they are read, each with the place of its left edge. The first one read stands furthest right. */
export const NAME = (() => { const l = [YOD, HE, VAV, HE], all = l.reduce((a, b) => a + b[0], 0); let x = all; return l.map(([w, d]) => ({ x: (x -= w), d, all })); })();

function shapes(d) {
  const out = []; let s, x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (a.match(/-?\d+/g) || []).map(Number);
    if (c === 'M') { s = new THREE.Shape(); out.push(s); s.moveTo(x = n[0], y = n[1]); for (let i = 2; i < n.length; i += 2) s.lineTo(x = n[i], y = n[i + 1]); }
    if (c === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(x = n[i], y = n[i + 1]);
    if (c === 'H') s.lineTo(x = n[0], y); if (c === 'V') s.lineTo(x, y = n[0]);
    if (c === 'Q') for (let i = 0; i < n.length; i += 4) s.quadraticCurveTo(n[i], n[i + 1], x = n[i + 2], y = n[i + 3]);
  }
  return out;
}

const LETTER_V = `attribute float who;uniform float a;varying vec3 vN,vW,vP;varying float vI;void main(){vP=position;vI=who;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const LETTER_F = `uniform float alpha,lit,into,time;uniform vec3 eye;varying vec3 vN,vW,vP;varying float vI;${NOISE}${ENV}${PBR}
void main(){float on=smoothstep(vI*.2,vI*.2+.4,lit);if(on<.01)discard;vec3 V=normalize(eye-vW),N=normalize(vN);
 vec3 gold=vec3(1.,.66,.26);vec3 L=normalize(vec3(-7.,8.,8.)-vW);vec3 c=surround(gold,1.,.24,N,V,1.)+lamp(gold,1.,.28,N,V,L,vec3(1.,.86,.66)*4.)+gold*vec3(.30,.24,.20);
 float glow=.5+.5*noise(vec3(vP.x*1.4,vP.y*1.4-time*.5,time*.2));c+=vec3(1.,.66,.26)*.62*glow*smoothstep(-.4,.9,N.z);
 float strike=on*(1.-on)*4.;c+=vec3(1.,.86,.6)*(strike*1.6+into*into*4.);gl_FragColor=vec4(c*alpha*on,alpha*on);}`;
// a fire that does not consume (Exodus 3:2): it stays low, and behind the letters
const FIRE_F = `uniform float alpha,time,into;varying vec2 p;${NOISE}
void main(){vec2 q=p;float x=q.x*1.02,y=q.y*1.7;float side=smoothstep(1.,.45,abs(x));
 float v=fbm(vec3(x*5.,y*2.-time*.9,time*.2+4.)),w=fbm(vec3(x*3.4+.5*v,y*1.15-time*.55,time*.14));
 float h=(y+.62)/1.5;float f=smoothstep(.02,.62,w*1.55+.35*v-h*.95-.18)*side*smoothstep(-.06,.34,h);
 vec3 c=mix(vec3(.62,.05,.02),vec3(1.,.34,.05),smoothstep(.05,.5,f));c=mix(c,vec3(1.,.50,.10),smoothstep(.55,1.,f));c*=f*(.16+.26*f);float a=f*.62;c+=vec3(1.,.42,.18)*exp(-(x*x*2.6+y*y*2.4))*.12;
 c*=1.-into;a*=1.-into;float r=length(vec2(q.x*.95,q.y*1.5));float g=smoothstep(.5,1.,into);c+=mix(vec3(1.,.66,.34),vec3(1.,.93,.84),exp(-r*r*7.))*smoothstep(0.,.35,into)*exp(-r*r*mix(7.,120.,g))*mix(1.6,4.,g);
 gl_FragColor=vec4(c,a)*alpha*smoothstep(1.,.6,length(p));}`;

export function name(scene) {
  const root = new THREE.Group(), k = 7.2 / NAME[0].all, geo = []; scene.add(root);
  NAME.forEach((l, i) => { const g = new THREE.ExtrudeGeometry(shapes(l.d), { depth: 46, bevelEnabled: true, bevelThickness: 14, bevelSize: 9, bevelSegments: 2, curveSegments: 7 }); g.translate(l.x - l.all / 2, -297, -23); g.scale(k, k, k); g.setAttribute('who', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); geo.push(g); });
  const letters = geo.map(g => { const m = new THREE.Mesh(g, mat(LETTER_V, LETTER_F, { alpha: { value: 0 }, lit: { value: 0 }, into: { value: 0 } }, { depthWrite: true })); m.renderOrder = 8.5; m.frustumCulled = false; root.add(m); return m; });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(BILLBOARD_V, FIRE_F, { alpha: { value: 0 }, into: { value: 0 }, size: { value: 6 } }, { depthTest: false })); fire.renderOrder = 4; fire.frustumCulled = false; root.add(fire);
  return {
    /** lit: how many of them have taken light, into: how far they have gone into the light behind them */
    frame(lit, into, t) {
      root.visible = lit > .004 && into < .996; if (!root.visible) return;
      root.rotation.set(.03 * Math.sin(t * .23), .10 * Math.sin(t * .3), 0);
      for (const m of letters) { set(m, 'lit', lit); set(m, 'into', into); set(m, 'alpha', Math.min(1, (1 - into) * 2.2)); m.material.depthWrite = into < .5; m.visible = into < .99; }
      set(fire, 'alpha', Math.min(1, lit * 1.5) * Math.min(1, (1 - into) * 6)); set(fire, 'into', into);
    }
  };
}
