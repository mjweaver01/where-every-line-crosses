// Two gatherings, mirror images of one another, and the light that goes out to them from the arms of the cross.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from './glsl.js';
import { V, mat, set, lines, rnd, bez } from './kit.js';
import { UNIT } from './cross.js';
import { hill } from './land.js';

const FOLK_V = `attribute vec3 flame;attribute vec2 kin;varying vec3 vW,vN,vF;varying vec2 vK;varying float vY;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vF=flame;vK=kin;vY=position.y;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FOLK_F = `uniform float alpha,time;uniform vec3 eye,glow,sunDir,top,bot;varying vec3 vW,vN,vF;varying vec2 vK;varying float vY;${NOISE}
void main(){vec3 N=normalize(vN),V=normalize(eye-vW);
 float fold=sin(atan(vN.x,vN.z)*9.+vK.x*20.+vY*1.5)*smoothstep(1.45,.2,vY);N=normalize(N+cross(N,vec3(0.,1.,0.))*fold*.28);
 vec3 cloth=(vK.x<.28?vec3(.16,.095,.055):vK.x<.5?vec3(.30,.25,.19):vK.x<.72?vec3(.085,.10,.135):vK.x<.88?vec3(.20,.13,.05):vec3(.15,.05,.045))*(.7+.6*vK.y);cloth*=.85+.3*noise(vW*vec3(9.,3.,9.));
 vec3 c=cloth*(top*3.2+bot*(.35+.25*N.y)+.02);
 vec3 L=vF-vW;float d=length(L);float fl=.88+.12*sin(time*7.+vK.x*50.)*sin(time*4.3+vK.y*31.);c+=(cloth+.02)*vec3(1.,.56,.22)*fl*max(dot(N,L/d)*.75+.25,0.)*2.4/(.16+d*d*2.2);
 vec3 C=normalize(vec3(0.,0.,.8)-vW);c+=cloth*vec3(1.,.70,.42)*max(dot(N,C)*.8+.2,0.)*1.9;
 float rim=pow(1.-max(dot(N,V),0.),2.6);c+=glow*rim*(.10+.6*max(dot(N,normalize(C+sunDir)),0.))*.9;
 c*=.45+.55*smoothstep(-.1,.7,vY);gl_FragColor=vec4(c*alpha,alpha);}`;

function person() {
  const robe = [[0, 1.50], [.07, 1.49], [.13, 1.455], [.215, 1.40], [.262, 1.30], [.272, 1.14], [.262, .9], [.285, .6], [.325, .3], [.385, .02], [.36, 0]].map(p => new THREE.Vector2(...p)).reverse();
  const body = new THREE.LatheGeometry(new THREE.SplineCurve(robe).getPoints(16), 12); body.scale(1, 1, .72);
  const hood = new THREE.SphereGeometry(.142, 10, 8); hood.scale(.92, 1.18, 1.02); hood.translate(0, 1.63, .012);
  const veil = [[.02, 1.815], [.085, 1.80], [.142, 1.735], [.163, 1.64], [.150, 1.54], [.165, 1.46], [.235, 1.36], [.262, 1.26]].map(p => new THREE.Vector2(...p)).reverse();
  const drape = new THREE.LatheGeometry(new THREE.SplineCurve(veil).getPoints(12), 12); drape.scale(1, 1, .88); drape.translate(0, 0, -.028);
  const arm = d => { const g = new THREE.CapsuleGeometry(.056, .24, 2, 6); g.rotateX(2.25); g.rotateY(-d * .45); g.translate(d * .125, 1.13, .20); return g; };
  const parts = [body, hood, drape, arm(1), arm(-1)].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; });
  return mergeGeometries(parts);
}

export function people(scene, { ratio, small }) {
  const N = small ? 42 : 68, folk = [], tries = [];
  for (let i = 0; folk.length < N && i < 4000; i++) { const z = -3 + 17.5 * rnd(), x = 5.2 + 9 * Math.pow(rnd(), .85); if (tries.some(q => Math.hypot(q[0] - x, q[1] - z) < .82)) continue; tries.push([x, z]); const child = rnd() < .16; folk.push({ x, z, k: child ? .6 + .12 * rnd() : .94 + .2 * rnd(), a: rnd(), b: rnd(), turn: (rnd() - .5) * .7 }); }
  const crowd = new THREE.InstancedMesh(person(), mat(FOLK_V, FOLK_F, { alpha: { value: 0 } }, { depthWrite: true }), folk.length * 2); crowd.renderOrder = 1; crowd.frustumCulled = false;
  const flame = new Float32Array(folk.length * 6), kin = new Float32Array(folk.length * 4), m = new THREE.Matrix4(), q = new THREE.Quaternion(), flames = [], reach = [];
  folk.forEach((f, i) => { for (const d of [1, -1]) {
    const n = i * 2 + (d > 0 ? 0 : 1), y = hill(d * f.x, f.z), face = Math.atan2(-d * f.x, 2 - f.z) + d * f.turn; q.setFromAxisAngle(V(0, 1, 0), face);
    crowd.setMatrixAt(n, m.compose(V(d * f.x, y, f.z), q, V(f.k * (.95 + .12 * f.a), f.k, f.k)));
    const l = V(0, 1.30, .35).multiplyScalar(f.k).applyQuaternion(q).add(V(d * f.x, y, f.z)); flame.set([l.x, l.y, l.z], n * 3); kin.set([f.a, f.b], n * 2); flames.push(l);
    if (i % 3) continue; const p = [[d * 1.47 * UNIT, 0, .3], [d * (1.5 * UNIT + 1.7 + f.x * .32), .7, f.z * .2], [d * (f.x + .8), -1.7, f.z * .8], [l.x, l.y, l.z]], sd = (i * .618) % 1; for (let j = 0; j < 28; j++) reach.push([bez(p, j / 28), bez(p, (j + 1) / 28), j / 28, (j + 1) / 28, sd, .55]);
  } });
  crowd.geometry.setAttribute('flame', new THREE.InstancedBufferAttribute(flame, 3)); crowd.geometry.setAttribute('kin', new THREE.InstancedBufferAttribute(kin, 2)); scene.add(crowd);
  const hands = lines(reach, ratio, { col: '#ffc08a', col2: '#ffd9a8', col3: '#ff9f7a', width: .022, cap: 0, flow: 1, minW: .6, maxW: 2.2, power: 1.1 }); scene.add(hands);
  return { flames, frame(hd) { crowd.visible = hands.visible = hd > .004; set(crowd, 'alpha', hd); crowd.material.depthWrite = hd > .98; set(hands, 'alpha', hd * .8); set(hands, 'reveal', hd * 1.7); } };
}
