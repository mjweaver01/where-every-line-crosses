// Small makers used by every part of the scene: materials that share the clock, the eye and the surrounding light,
// and the glowing line that runs through the whole story.
import * as THREE from 'three';
import { lin } from './story.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seedN = 7;
export const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
export const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * Math.cos(6.2832 * rnd());

// one copy of each of these, shared by reference, so that setting it once sets it everywhere
export const U = {
  time: { value: 0 }, eye: { value: V(0, 0, 1) }, res: { value: new THREE.Vector2(1, 1) }, px: { value: 1 },
  eTop: { value: [0, 0, 0] }, eHor: { value: [0, 0, 0] }, eBot: { value: [0, 0, 0] }, eKey: { value: [0, 0, 0] }, eFill: { value: [0, 0, 0] }, eSun: { value: [0, 0, 0] }, eSunDir: { value: V(0, 0, -1) },
  top: { value: [0, 0, 0] }, bot: { value: [0, 0, 0] }, glow: { value: [0, 0, 0] }, sunDir: { value: V(0, .2, -1) }, day: { value: 0 }
};
// premultiplied: alpha 0 adds light, alpha 1 covers what is behind
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const mat = (vertexShader, fragmentShader, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...over, ...extra });
export const set = (m, k, v) => { m.material.uniforms[k].value = v; };

const LINE_V = `
attribute vec3 a,b;attribute vec4 e;           // e: start and end along the line, seed, brightness
uniform vec2 res;uniform float width,cap,minW,maxW,bend,rad;varying vec2 q;varying float len,hw,u,seed,lum;
CURL
void main(){
 vec4 A=modelViewMatrix*vec4(curl(a),1.),B=modelViewMatrix*vec4(curl(b),1.);
 float n=-.08;float ua=e.x,ub=e.y;
 if(A.z>n&&B.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(A.z>n){float k=(n-A.z)/(B.z-A.z);A=mix(A,B,k);ua=mix(ua,ub,k);}
 if(B.z>n){float k=(n-B.z)/(A.z-B.z);B=mix(B,A,k);ub=mix(ub,ua,k);}
 vec4 P=projectionMatrix*A,Q=projectionMatrix*B;
 vec2 p=P.xy/P.w*res*.5,r=Q.xy/Q.w*res*.5,d=r-p;len=length(d);d=len>1e-3?d/len:vec2(1,0);
 bool end=position.x>.5;vec4 C=end?Q:P;
 float scale=projectionMatrix[1][1]*res.y*.5;
 float w=width*scale/C.w;hw=clamp(w,minW,maxW);
 float ext=hw+1.6;float side=position.y;vec2 nrm=vec2(-d.y,d.x);
 vec2 c=(end?r:p)+nrm*side*ext+d*(end?1.:-1.)*ext*cap;
 q=vec2(end?len+ext*cap:-ext*cap,side*ext);u=end?ub:ua;seed=e.z;lum=e.w*mix(1.,clamp(w/minW,.25,1.),.75);
 gl_Position=vec4(c/(res*.5)*C.w,C.z,C.w);}`;
const CURL = `vec3 curl(vec3 p){if(rad<=0.)return p;float k=max(bend,.002);return vec3(rad/k*sin(k*p.x),p.y,-rad/k*(1.-cos(k*p.x))+rad*smoothstep(0.,1.,bend));}`;
const LINE_F = `
uniform vec3 col,col2,col3;uniform float alpha,ink,reveal,time,flow,cap,rad,bend,head;varying vec2 q;varying float len,hw,u,seed,lum;
void main(){
 float dx=cap>.5?max(max(-q.x,q.x-len),0.):0.;float d=length(vec2(dx,q.y));
 float a=1.-smoothstep(hw-.8,hw+.8,d);
 if(rad>0.)a*=mix(smoothstep(.02,.3,u)*smoothstep(.98,.7,u),1.,bend);
 float rv=flow>0.?reveal*(.7+.6*seed):reveal;a*=smoothstep(u-.02,u+.02,rv);if(flow>0.)a*=1.+3.*exp(-abs(rv-u)*40.)*step(rv,.98);
 float fl=1.;
 if(flow>0.){float h=fract(time*(.05+.05*seed)+seed*7.);float k=fract(h-u);fl=.16+3.4*exp(-k*11.)*smoothstep(0.,.02,k);fl*=smoothstep(0.,.16,u)*(1.-.7*smoothstep(.62,1.,u));}
 if(head>=0.)fl=.16+2.6*exp(-fract(head-u)*5.5);
 vec3 c=flow>0.?mix(mix(col,col2,smoothstep(.45,.75,fract(seed*5.3))),col3,step(.82,fract(seed*9.7))):col;
 a*=alpha*lum*fl;
 if(a<.002)discard;
 gl_FragColor=vec4(c*a,min(a,1.)*ink);}`;

/** Lines of light. Every segment [from, to, u0, u1, seed, brightness] is one flat strip that always faces the viewer.
    warp: a shader function vec3 curl(vec3) that says where a point given as from or to really stands. */
export function lines(segs, ratio, { col = '#dfe9ff', col2 = col, col3 = col, power = 1.6, width = .012, cap = 1, flow = 0, minW = .8, maxW = 5, order = 5, warp = CURL, more = {} } = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const n = segs.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), e = new Float32Array(n * 4);
  segs.forEach((s, i) => { a.set(s[0], i * 3); b.set(s[1], i * 3); e.set([s[2] ?? 0, s[3] ?? 1, s[4] ?? .5, s[5] ?? 1], i * 4); });
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('e', new THREE.InstancedBufferAttribute(e, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(g, mat(LINE_V.replace('CURL', warp), LINE_F, { ...more, col: { value: lin(col, power) }, col2: { value: lin(col2, power) }, col3: { value: lin(col3, power) }, width: { value: width }, cap: { value: cap }, flow: { value: flow }, minW: { value: minW * ratio * .55 }, maxW: { value: maxW * ratio * .5 }, alpha: { value: 1 }, ink: { value: 0 }, reveal: { value: 2 }, bend: { value: 0 }, rad: { value: 0 }, head: { value: -1 } }, { side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = order; return m;
}
export const loop = (pts, seed = .5) => pts.map((p, i) => [p, pts[(i + 1) % pts.length], i / pts.length, (i + 1) / pts.length, seed]);
export const circle = (r, n = 128) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.28319) * r, 0, Math.sin(i / n * 6.28319) * r]);
export const bez = (p, t) => { const m = 1 - t; return [0, 1, 2].map(k => m * m * m * p[0][k] + 3 * m * m * t * p[1][k] + 3 * m * t * t * p[2][k] + t * t * t * p[3][k]); };

export const BILLBOARD_V = `uniform float size;varying vec2 p;void main(){p=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=p*size;gl_Position=projectionMatrix*c;}`;
/** A point of light. Its wide halo comes from the bloom, so here it is only a small bright heart and fine rays. */
export function star(c, size) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(BILLBOARD_V,
    `uniform vec3 col;uniform float alpha,rays,time;varying vec2 p;void main(){float r=length(p);if(r>1.)discard;float k=pow(1.-r,2.);float a=exp(-r*r*420.)*16.+exp(-r*11.)*.9*k+k*k*.05;
     float t=atan(p.y,p.x);float s=(.5+.5*sin(t*11.+time*.11))*(.5+.5*sin(t*17.-time*.17))*(.5+.5*sin(t*5.+time*.07));a+=rays*k*k*s*.5*smoothstep(.0,.12,r);
     vec2 q=abs(p);a+=rays*1.4*k*k*(exp(-q.x*150.)*exp(-q.y*2.6)+exp(-q.y*150.)*exp(-q.x*2.6));
     a*=alpha;gl_FragColor=vec4(mix(col,vec3(1.),exp(-r*26.)*.6)*a,0.);}`,
    { col: { value: lin(c) }, size: { value: size }, alpha: { value: 1 }, rays: { value: 0 } }));
  m.renderOrder = 8; m.frustumCulled = false; return m;
}
