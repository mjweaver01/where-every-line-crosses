// The five regular solids, as cut crystals and as thin glass shells.
//
// A regular solid is convex, so a ray inside it can be followed exactly: from any point, the face it reaches next is
// the nearest of the face planes ahead of it. The shader follows the light in through the front face, lets it bounce
// inside up to four times, and bends red, green and blue by slightly different amounts on the way out.
import * as THREE from 'three';
import { NOISE, ENV, PBR } from './glsl.js';
import { V, U, mat, set, lines } from './kit.js';
import { lin, ease, lerp } from './story.js';

const GEM_V = `
uniform vec3 eye;varying vec3 vP,vE,vN;varying mat3 vR;
void main(){vP=position;vN=normal;mat3 M=mat3(modelMatrix);float s=length(M[0]);vR=M/s;vE=(eye-modelMatrix[3].xyz)*vR/s;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const gemF = bounces => `
#define FACES 20
#define BOUNCES ${bounces}
uniform vec4 planes[FACES];uniform int faces;uniform vec3 tint,absorb,heart;uniform float alpha,solid,ior,spread,kind,time,thin,wide;
varying vec3 vP,vE,vN;varying mat3 vR;${NOISE}${ENV}${PBR}
void main(){
 vec3 rd=normalize(vP-vE),N=normalize(vN);bool front=dot(rd,N)<0.;vec3 V=-rd;
 vec3 o=vec3(0.);float a=0.;
 // thin glass: what an empty shell of the same solid would show. Faint, coloured where it is seen edge on
 if(solid<.995){
  vec3 n=front?N:-N;float f=1.-max(dot(n,V),0.);float fr=.04+.96*pow(f,4.);
  vec3 film=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+f*1.15+dot(N,vec3(.31,.47,.19))));
  vec3 r=env(vR*reflect(rd,n),.06)*fr*mix(vec3(1.),film*1.5,.45)*.8;
  vec3 body=tint*(.004+.09*pow(f,2.6));
  o+=(r+body)*thin*(1.-solid);a+=(front?.05:.09)*thin*(1.-solid);
 }
 if(solid>.005&&front){
  float f0=pow((ior-1.)/(ior+1.),2.);float c=dot(V,N);float fr=f0+(1.-f0)*pow(1.-c,5.);
  vec3 acc=env(vR*reflect(rd,N),.02)*fr;
  vec3 p=vP,d=refract(rd,N,1./ior);vec3 thr=vec3(1.-fr),inner=vec3(0.);
  for(int b=0;b<BOUNCES;b++){
   float tm=1e3;vec3 n=N;
   for(int i=0;i<FACES;i++){if(i>=faces)break;float dn=dot(d,planes[i].xyz);if(dn>1e-4){float t=(planes[i].w-dot(planes[i].xyz,p))/dn;if(t<tm){tm=t;n=planes[i].xyz;}}}
   tm=max(tm,0.);
   if(b<2){ // what lives inside: a little fire in the heart, or, in the twelve-sided one, stars
    float tc=clamp(-dot(p,d),0.,tm);vec3 q=p+d*tc;
    if(kind>3.5){for(int k=0;k<3;k++){vec3 s=(p+d*tm*(.22+.28*float(k)))*7.;vec3 id=floor(s);float h=hash(id+3.);vec3 z=fract(s)-.5-(vec3(hash(id+7.),hash(id+11.),hash(id+17.))-.5)*.5;
      inner+=thr*step(.72,h)*exp(-dot(z,z)*90.)*mix(vec3(.7,.8,1.),vec3(1.,.8,.6),hash(id+23.))*(5.+4.*sin(time*(1.+h*2.)+h*40.));}
     inner+=thr*heart*(.5+1.2*smoothstep(.35,.8,fbm(q*2.6+vec3(time*.04))))*exp(-dot(q,q)*1.6);}
    else{float fl=kind<.5?.55+.9*noise(q*4.+vec3(0.,-time*.9,0.)):1.;inner+=thr*heart*fl*exp(-dot(q,q)*wide);}
   }
   thr*=exp(-absorb*tm);p+=d*tm;
   vec3 e=refract(d,-n,ior);
   if(dot(e,e)>0.){float fo=f0+(1.-f0)*pow(1.-max(dot(e,n),0.),5.);
    vec3 er=refract(d,-n,ior-spread),eb=refract(d,-n,ior+spread);if(dot(eb,eb)<=0.)eb=e;
    acc+=thr*(1.-fo)*vec3(env(vR*er,.03).r,env(vR*e,.03).g,env(vR*eb,.03).b);thr*=fo;}
   d=reflect(d,n);
  }
  acc+=thr*env(vR*d,.3)*.7+inner;
  o+=acc*solid;a+=solid;
 }
 gl_FragColor=vec4(o*alpha,min(a,1.)*alpha);}`;

/** the planes of a convex solid, as (normal, distance), read from its triangles */
export function planesOf(geo) {
  const p = (geo.index ? geo.toNonIndexed() : geo).attributes.position, out = [], a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = b.sub(a).cross(c.sub(a)).normalize(), w = n.dot(a);
    if (!out.some(q => q.x * n.x + q.y * n.y + q.z * n.z > .999)) out.push(new THREE.Vector4(n.x, n.y, n.z, w));
  }
  return out;
}
export function gem(geo, { tint, absorb, heart = [0, 0, 0], ior = 1.6, spread = .02, kind = 1, bounces = 4, thin = 1, wide = 5 }) {
  const pl = planesOf(geo), n = pl.length; while (pl.length < 20) pl.push(new THREE.Vector4(0, 1, 0, 9));
  const flat = geo.index ? geo.toNonIndexed() : geo; flat.computeVertexNormals();
  return new THREE.Mesh(flat, mat(GEM_V, gemF(bounces), { planes: { value: pl.slice(0, 20) }, faces: { value: n }, tint: { value: tint }, absorb: { value: absorb }, heart: { value: heart }, ior: { value: ior }, spread: { value: spread }, kind: { value: kind }, alpha: { value: 1 }, solid: { value: 1 }, thin: { value: thin }, wide: { value: wide } }, { side: thin ? THREE.DoubleSide : THREE.FrontSide }));
}

export const edgesOf = geo => { const p = new THREE.EdgesGeometry(geo, 1).attributes.position, out = []; for (let i = 0; i < p.count; i += 2) out.push([[p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]]); return out; };
export const H = .57735, SIDE = 2 * H;                                              // half a side, and a side, of a cube whose corners lie on a sphere of 1
export const ring = i => { const a = Math.PI / 2 - i * 2 * Math.PI / 5; return V(Math.cos(a) * 2.75, Math.sin(a) * 2.6 + .1, 0); };
// Kepler's own order from the outside in: cube, tetrahedron, dodecahedron, icosahedron, octahedron.
// Each solid touches the sphere outside it with its corners and the sphere inside it with its faces.
export const R = [3]; for (const k of [.57735, .33333, .79465, .79465, .57735]) R.push(R[R.length - 1] * k);
export const ORDER = { fire: 0, air: 1, water: 2, earth: 3, whole: 4 };

export function crystals(scene, { ratio, small }) {
  const bounces = small ? 3 : 4;
  const fire = new THREE.TetrahedronGeometry(1); fire.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 1, 1).normalize(), V(0, 1, 0))); fire.rotateY(.4);
  const kinds = [
    { id: 'whole', geo: new THREE.DodecahedronGeometry(1), at: ring(0), r: R[2], line: '#cfa8ff', look: { tint: lin('#a36bff'), absorb: [.55, .9, .12], heart: lin('#6a2cff', .42), ior: 1.5, spread: .022, kind: 4 } },
    { id: 'fire', geo: fire, at: ring(1), r: R[1], line: '#ff8a5a', look: { tint: lin('#ff4a22'), absorb: [.03, 1.0, 2.2], wide: 13, heart: lin('#ff6a14', 2.6), ior: 1.7, spread: .03, kind: 0 } },
    { id: 'air', geo: new THREE.OctahedronGeometry(1), at: ring(2), r: R[4], line: '#e6f2ff', look: { tint: lin('#dcecff'), absorb: [.07, .04, .02], heart: lin('#ffffff', .12), ior: 2.05, spread: .055, kind: 1 } },
    { id: 'water', geo: new THREE.IcosahedronGeometry(1), at: ring(4), r: R[3], line: '#6fd4ff', look: { tint: lin('#2f9dff'), absorb: [1.15, .20, .05], heart: lin('#22b8ff', .10), ior: 1.55, spread: .02, kind: 2 } },
    { id: 'earth', geo: new THREE.BoxGeometry(SIDE, SIDE, SIDE), at: ring(3), r: 0, line: '#ffc98a', look: { tint: lin('#e08a3a'), absorb: [.08, .46, 1.3], heart: lin('#ff9a3a', .55), ior: 1.62, spread: .02, kind: 3 } }
  ];
  for (const k of kinds) {
    k.obj = new THREE.Group(); k.seg = edgesOf(k.geo); k.face = gem(k.geo, { ...k.look, bounces }); k.face.renderOrder = 2;
    k.edge = lines(k.seg, ratio, { col: k.line, width: .007, minW: .8, maxW: 4, power: 1.5 }); k.obj.add(k.face, k.edge); scene.add(k.obj);
  }
  const eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  return {
    kinds,
    frame(nest, so, t) {
      const spin = t * .22;
      for (const k of kinds) {
        const o = ORDER[k.id], n = ease(nest * 1.3 - o * .07), solid = 1 - ease(n * 2.2), earth = k.id === 'earth';
        // the cube of the nest is made of six panes that can open (city.js), so the crystal hands over to it
        const show = so * (earth ? 1 - ease((n - .55) / .3) : 1); k.obj.visible = show > .004; if (!k.obj.visible) continue;
        k.obj.position.copy(k.at).multiplyScalar(1 - n); k.obj.scale.setScalar(lerp(.98, earth ? 3 : k.r, n));
        if (earth) k.obj.rotation.set(.42 * (1 - n), spin * lerp(1.3, 1, n) + .6 * n, 0);
        else {
          q0.setFromEuler(eul.set(.12 * Math.sin(t * .3 + o), spin * 1.3 + o, .1 * Math.sin(t * .23 + o))); q1.setFromEuler(eul.set(.35 * Math.sin(t * .07 + o), spin * (o % 2 ? -.7 : .7) + o, .2));
          k.obj.quaternion.slerpQuaternions(q0, q1, n);
        }
        k.face.renderOrder = solid > .01 ? 2 : 3 - k.r * .1; set(k.face, 'alpha', show); set(k.face, 'solid', solid);
        set(k.edge, 'alpha', show * lerp(.55, .85, n)); set(k.edge, 'width', lerp(.006, .0025 + .0035 * Math.sqrt(k.r), n));
      }
    }
  };
}
