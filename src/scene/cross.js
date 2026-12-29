// The cross: two hewn timbers. It begins as light, becomes wood, and in the city is light again.
import * as THREE from 'three';
import { NOISE, ENV, PBR } from './glsl.js';
import { V, mat, set, rnd } from './kit.js';
import { SIDE } from './crystals.js';

export const UNIT = SIDE * 3;                                                       // the cross is four units tall and three wide

const WOOD_V = `varying vec3 vW,vN,vL;uniform float flat_;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;mat3 M=mat3(modelMatrix);vec3 s=vec3(length(M[0]),length(M[1]),length(M[2]));vN=normalize(M*(normal/(s*s)));vL=position*s;gl_Position=projectionMatrix*viewMatrix*w;}`;
const WOOD_F = `uniform float alpha,dusk,across,scale,dim;uniform vec3 eye,glow,sunDir,lampCol;varying vec3 vW,vN,vL;${NOISE}${ENV}${PBR}
vec3 bump(vec3 P,vec3 N,float h,float k){vec3 a=dFdx(P),b=dFdy(P);vec3 r1=cross(b,N),r2=cross(N,a);float det=dot(a,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*N-k*g);}
void main(){
 vec3 V=normalize(eye-vW),N=normalize(vN);vec3 L=vL/scale;
 float al=across>.5?L.x:L.y;vec2 q=across>.5?L.yz:L.xz;al+=across*17.3;
 // wood: rings round a heart that wanders along the beam, fibres, long checks, and the flat bites of an adze
 vec2 heart=vec2(.10+.10*sin(al*.21),-.22+.08*sin(al*.33+1.));float kn=0.;
 for(int i=0;i<3;i++){float c=-6.2+float(i)*4.7+across*1.9;vec2 z=vec2((al-c-across*17.3)*.8,q.x-.12*sin(c*3.));kn+=exp(-dot(z,z)*34.);}
 float r=length(q-heart)+.045*(fbm(vec3(al*.35,q*1.5))-.5)+kn*.16;float rings=.5+.5*sin(r*92.);rings*=rings;
 float fib=fbm(vec3(al*1.1,q*19.)),fine=noise(vec3(al*5.,q*64.));
 float ck=abs(noise(vec3(al*.34,q.x*7.5,q.y*7.5+across*5.))-.5);float crack=smoothstep(.030,.0,ck)*smoothstep(.42,.62,noise(vec3(al*.5,q*2.+7.)));
 float bite=noise(vec3(al*1.55,q*1.3+3.));
 float h=.010*rings+.024*fib+.006*fine-.075*crack+.055*bite;
 vec3 B=bump(vL/scale,N,h,1.15);
 vec3 base=mix(vec3(.150,.072,.036),vec3(.40,.225,.115),rings*.42+fib*.62);base=mix(base,vec3(.055,.024,.014),clamp(kn*.8,0.,.8));base*=(.62+.6*bite)*(1.-.88*crack);base=mix(base,vec3(dot(base,vec3(.33)))*vec3(1.02,1.,.98),.22);
 float ro=clamp(.62+.22*fine-.1*rings,.3,1.);
 vec3 c=surround(base,0.,ro,B,V,.85-.5*crack);
 // the light at the crossing falls along the face of the wood and finds the grain
 vec3 P=vec3(0.,0.,1.25*scale);vec3 T=P-vW;float d=length(T)/scale;c+=lamp(base,0.,ro,B,V,normalize(T),lampCol*13./(.5+d*d));
 c+=lamp(base,0.,ro,B,V,normalize(vec3(-.45,.35,.8)),(glow*.5+vec3(.05,.07,.2))*.8);
 // and the sun behind it burns round the edges
 float e=pow(1.-max(dot(N,V),0.),2.2);float up=max(dot(B,normalize(sunDir+vec3(0.,.5,0.))),0.);c+=glow*(e*1.15*(.4+.6*fib)+up*base*5.);
 float fr=smoothstep(.80,1.,1.-max(dot(N,V),0.));c+=glow*fr*.8;
 float rr=length(vW.xy)/scale;vec3 light=mix(vec3(1.,.93,.78)*3.4,vec3(1.,.66,.40)*1.5,smoothstep(0.,7.,rr));
 light=mix(light,vec3(1.,.88,.62)*2.1,step(scale,.98)*.8);
 c=mix(light,c,dusk);gl_FragColor=vec4(c*alpha*dim,alpha*dim);}`;

// a timber: a square section with worn corners, a little uneven all the way along
function timber(rows) {
  const sec = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (const t of [-.42, -.2, .2, .42, .475]) { const x = t === .475 ? .47 : .5, y = t === .475 ? .47 : t; sec.push([Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y]); } }
  const n = sec.length, pos = [], idx = [], wob = sec.map(() => rnd() * 6);
  for (let j = 0; j <= rows; j++) sec.forEach(([x, z], i) => { const y = j / rows - .5, w = 1 + .022 * Math.sin(j * 1.3 + wob[i]) + .028 * Math.sin(j * .47 + wob[i] * 2) + .012 * (rnd() - .5); pos.push(x * w, y, z * w); });
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); for (const top of [0, 1]) { const c = pos.length / 3, y = top - .5; pos.push(0, y, 0); sec.forEach(([x, z]) => pos.push(x * .985, y, z * .985)); for (let i = 0; i < n; i++) top ? idx.push(c, c + 1 + (i + 1) % n, c + 1 + i) : idx.push(c, c + 1 + i, c + 1 + (i + 1) % n); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function cross(scene, { small }) {
  const tall = timber(small ? 30 : 56), wide = timber(small ? 24 : 42).rotateZ(-Math.PI / 2);
  const make = (parent, order, dim, extra) => {
    const g = new THREE.Group(), u = { alpha: { value: 0 }, dusk: { value: 0 }, scale: { value: 1 }, dim: { value: dim }, lampCol: { value: [1, .7, .42] } };
    const up = new THREE.Mesh(tall, mat(WOOD_V, WOOD_F, { ...u, across: { value: 0 } }, { depthWrite: true, ...extra })), ac = new THREE.Mesh(wide, mat(WOOD_V, WOOD_F, { ...u, across: { value: 1 } }, { depthWrite: true, ...extra }));
    up.renderOrder = order; ac.renderOrder = order + .1; g.add(up, ac); parent.add(g); return { g, u, up, ac };
  };
  // the arms go on past the edge of the view: a broad soft breath of light behind the beams
  const arms = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), mat(`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `uniform float alpha,time;uniform vec3 glow;varying vec2 p;${NOISE}void main(){vec2 q=abs(p);
     float n=.6+.8*noise(vec3(p*.35+vec2(time*.05,0.),time*.06));
     float x=exp(-pow(p.y/(.30+q.x*.030),2.))*exp(-q.x*.050),y=exp(-pow(p.x/(.30+q.y*.030),2.))*exp(-q.y*.050)*step(0.,p.y);
     x+=.8*exp(-pow(p.y/.07,2.))*exp(-q.x*.032);y+=.8*exp(-pow(p.x/.07,2.))*exp(-q.y*.032)*step(0.,p.y);
     float a=(x+y)*n*alpha*smoothstep(2.,8.,length(p));gl_FragColor=vec4((glow*.8+vec3(.2,.14,.08))*a*.62,0.);}`, { alpha: { value: 0 } }));
  arms.position.z = -.5; arms.renderOrder = 5; arms.frustumCulled = false; scene.add(arms);
  return {
    make, arms, body: make(scene, 6, 1, {}),
    pose({ g, u, up, ac }, bo, dusk, slim, k) {
      g.visible = bo > .004; if (!g.visible) return; u.alpha.value = bo; u.dusk.value = dusk; u.scale.value = k; g.scale.setScalar(k);
      up.material.depthWrite = ac.material.depthWrite = bo > .98;
      up.scale.set(slim * UNIT, 4 * UNIT, slim * UNIT * .92); up.position.set(0, -.5 * UNIT, 0); ac.scale.set(3 * UNIT, slim * UNIT * .94, slim * UNIT * .8); ac.position.set(0, 0, .13 * slim * UNIT);
    },
    light(a) { arms.visible = a > .004; set(arms, 'alpha', a); }
  };
}
