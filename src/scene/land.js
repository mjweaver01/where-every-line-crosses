// The sky, the hill at dawn, the grass on it, the mist, and at the end the sea of glass.
import * as THREE from 'three';
import { NOISE, DAWN, ENV } from './glsl.js';
import { V, U, mat, rnd, gauss } from './kit.js';
import { UNIT } from './cross.js';

export const FLOOR = -2.5 * UNIT + .15;
// The hill, as a sum of slow waves. Written twice, here and in the shader, so that grass and people stand on it.
export const hill = (x, z) => FLOOR - 1.5 * (1 - Math.exp(-(x * x * .3 + z * z) / 260)) + .2 * Math.sin(x * .31 + 1.3) * Math.sin(z * .27) + .1 * Math.sin(x * .73 + z * .41) + .05 * Math.sin(x * 1.7 - z * 1.3);
const HILL = `float hill(vec2 p){return ${FLOOR.toFixed(4)}-1.5*(1.-exp(-(p.x*p.x*.3+p.y*p.y)/260.))+.2*sin(p.x*.31+1.3)*sin(p.y*.27)+.1*sin(p.x*.73+p.y*.41)+.05*sin(p.x*1.7-p.y*1.3);}`;
// the shadow of the cross, worked out exactly: follow the light back from a point to the plane the cross stands in
const SHADOW = `uniform float slim;float boxd(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float shade(vec3 w){if(w.z<=0.||sunDir.z>=0.)return 0.;vec2 h=w.xy-sunDir.xy/sunDir.z*w.z;float k=${UNIT.toFixed(4)},b=slim*k*.5;
 float q=min(boxd(h,vec2(0.,-.5*k),vec2(b,2.*k)),boxd(h,vec2(0.),vec2(1.5*k,b)));float s=.04+w.z*.016;return (1.-smoothstep(-s,s,q))*mix(.95,.5,clamp(w.z/36.,0.,1.));}`;

const RAY_V = `uniform mat4 iP;uniform mat3 cW;varying vec3 vD;varying vec2 vS;void main(){vec4 a=iP*vec4(position.xy,1.,1.);vD=cW*(a.xyz/a.w);vS=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`;
// drawn small and stretched: clouds of gas and clouds of water have no hard edges to lose
const SKY_F = `${NOISE}${DAWN}
uniform vec3 nebA,nebB,centre;uniform float nebAmt,gamt,land,time,hush;varying vec3 vD;
void main(){
 vec3 d=normalize(vD);vec3 c=vec3(0.);
 if(land<.995){
  vec3 n=mix(bot,top,smoothstep(-.75,.8,d.y));
  vec3 q=d*1.7;vec3 w=vec3(fbm(q*1.3+3.1),fbm(q*1.3+9.7),fbm(q*1.3+17.));
  float a=fbm5(q*1.5+w*1.9),b=fbm5(q*2.3-w*1.4+5.);float milk=dot(d,normalize(vec3(.42,.72,.42)))+.16*(w.x-.5);float band=exp(-milk*milk*9.);
  float dust=smoothstep(.48,.72,fbm5(q*3.1+w*2.4+21.));
  n+=nebAmt*(nebA*pow(smoothstep(.30,.82,a),1.6)*(.20+.85*band)+nebB*pow(smoothstep(.40,.86,b),2.)*(.12+1.1*band)+vec3(.9,.8,.75)*pow(band,3.)*smoothstep(.25,.7,a)*.16);
  n*=1.-.72*dust*band*nebAmt;
  float g=max(dot(d,centre),0.);n*=1.-hush*smoothstep(.86,.985,g);n+=glow*gamt*(.10*pow(g,3.)+.32*pow(g,26.)+.30*pow(g,200.));
  c=n*(1.-land);
 }
 if(land>.005){
  vec3 n=dawn(d);float y=max(d.y,0.);
  vec2 p=d.xz/(y+.13);p.x*=.62;vec2 sd=normalize(sunDir.xz)*vec2(.62,1.);vec3 b=vec3(p*.62+vec2(time*.006,0.),1.7);
  vec2 wv=vec2(fbm(b*1.4),fbm(b*1.4+11.))-.5;b.xy+=wv*.9;float dn=fbm5(b),toward=fbm(b+vec3(sd*.30,0.));
  float cover=smoothstep(mix(.44,.46,day),mix(.68,.78,day),dn)*smoothstep(.015,.13,y);float edge=clamp((dn-toward)*2.6+.42,0.,1.);
  float s=max(dot(d,sunDir),0.);
  vec3 dark=mix(mix(top*.7,bot*.36,.5),mix(top,vec3(.42,.34,.46),.6),day),lit=mix(mix(vec3(.50,.17,.24),glow,.1+.9*pow(s,4.))*(.30+.8*pow(s,5.)),vec3(1.0,.70,.50),day);
  vec3 cl=mix(dark,lit,edge*mix(.35+.65*pow(s,1.6),.85,day));
  n=mix(n,cl,cover*mix(.88,.8,day)*(1.-.75*pow(s,90.)));
  c+=n*land;
 }
 gl_FragColor=vec4(c,1.);}`;
// full size: the sky above, and in front of it three ridges of hills
const BACK_F = `${NOISE}${DAWN}
uniform sampler2D sky;uniform float land;varying vec3 vD;varying vec2 vS;
void main(){
 vec3 c=texture2D(sky,vS).rgb;
 if(land>.005){vec3 d=normalize(vD);float e=d.y/length(d.xz),az=atan(d.x,-d.z);vec3 far=dawn(normalize(vec3(d.x,.01,d.z)));float s=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(sunDir.x,0.,sunDir.z))),0.),24.);
  if(e<.12&&e>-.12)for(int i=0;i<4;i++){float k=float(i);float h=(.058-.0135*k)*(.15+1.5*fbm(vec3(az*(2.2+k*1.3)+k*9.3,k*3.,0.)))+.008*fbm(vec3(az*(26.+k*9.),k,4.))-.004;
   vec3 deep=mix(vec3(.018,.026,.085),vec3(.045,.13,.32),day);vec3 hc=mix(far*mix(.62,.9,day),deep,mix(.30+.2*k,.42+.11*k,day));hc=mix(hc,glow*.9,s*(.42-.09*k)*(1.-.6*day));
   hc=mix(hc,far,.5*smoothstep(h,h-.05,e)*(1.-.18*k));
   c=mix(c,hc,land*smoothstep(.0014,-.0014,e-h));}}
 c+=(hash(vec3(gl_FragCoord.xy,1.))-.5)*.004*(c+.02);
 gl_FragColor=vec4(c,1.);}`;

const STAR_V = `attribute vec4 w;uniform float px,time,land;uniform vec3 eye;varying float a;varying vec3 c;void main(){vec3 d=position;gl_Position=projectionMatrix*viewMatrix*vec4(eye+d*60.,1.);
 gl_PointSize=w.x*px;a=w.y*(.75+.25*sin(time*(.5+w.z*2.)+w.w*40.))*mix(1.,smoothstep(.12,.6,d.y),land);c=mix(vec3(.62,.76,1.),mix(vec3(1.),vec3(1.,.74,.48),step(.75,w.z)),smoothstep(.2,.75,w.z));}`;
const STAR_F = `uniform float alpha;varying float a;varying vec3 c;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float k=exp(-r*r*14.)*1.5+.16*exp(-abs(p.x)*26.)*exp(-abs(p.y)*4.)+.16*exp(-abs(p.y)*26.)*exp(-abs(p.x)*4.);k*=smoothstep(1.,.7,r);gl_FragColor=vec4(c*k*a*alpha,0.);}`;

const GROUND_V = `uniform vec2 at;varying vec3 vW;${HILL}void main(){vec3 p=position;p.xz+=at;p.y=hill(p.xz);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const GROUND_F = `${NOISE}${DAWN}${HILL}${SHADOW}
uniform vec3 eye;uniform float alpha,crowd;varying vec3 vW;
void main(){
 vec2 p=vW.xz;float d=length(vW-eye);float n=.65*noise(vec3(p*.45,0.))+.35*noise(vec3(p*1.1,5.)),m=.7*noise(vec3(p*vec2(3.2,2.1),3.))+.3*noise(vec3(p*7.,8.));
 float e=.12;float hx=hill(p+vec2(e,0.))-hill(p-vec2(e,0.)),hz=hill(p+vec2(0.,e))-hill(p-vec2(0.,e));vec3 N=normalize(vec3(-hx+(m-.5)*.16,2.*e,-hz+(n-.5)*.16));
 vec3 earth=mix(vec3(.050,.052,.040),vec3(.115,.090,.046),n)*(.55+.9*m);
 float sun=pow(max(dot(N,normalize(sunDir+vec3(0.,.12,0.)))+.1,0.),1.2);float sh=shade(vW);
 vec3 V=normalize(eye-vW);float graze=pow(1.-max(dot(N,V),0.),4.);
 vec3 c=earth*(top*3.4+bot*.35+glow*sun*1.1*(1.-sh))+glow*graze*.05*(1.-sh)*(.5+m);
 c+=earth*vec3(1.,.58,.26)*crowd*7.*exp(-pow((abs(p.x)-9.6)/5.2,2.)-pow((p.y-6.)/8.,2.));
 vec3 far=dawnUpTo(normalize(vec3(vW.x-eye.x,.02,vW.z-eye.z)),.96);c=mix(c,far*.86,1.-exp(-pow(d/62.,2.)));
 float a=alpha*(1.-smoothstep(70.,112.,length(p)));gl_FragColor=vec4(c*a,a);}`;

// Everything that changes slowly along a blade is worked out once per corner and not once per pixel.
const GRASS_V = `attribute vec4 at;attribute vec3 sh;uniform vec3 eye;uniform float time,grow,crowd;varying float vT,vK;varying vec3 vC,vG,vFog;varying vec3 vW;${NOISE}${DAWN}
void main(){float t=position.y;vec3 b=at.xyz;float far=length(b-eye);float h=sh.x*grow*smoothstep(1.5,5.,far);
 float gust=noise(vec3(b.xz*.16+vec2(time*.42,time*.1),time*.12));float lean=sh.z+(.18+.75*gust)*.6+.07*sin(time*2.6+at.w*40.);
 vec3 side=normalize(vec3(eye.z-b.z,0.,-(eye.x-b.x)));vec3 p=b+side*position.x*(.0085+.00062*far)*(1.-t*t*.9)*(.7+.6*sh.y);
 p.y+=h*t*(1.-.18*lean*lean*t);p.x+=h*lean*t*t*.75;p.z+=h*(sh.y-.5)*.5*t*t;vT=t;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 vec3 D=normalize(p-eye);float s=max(dot(D,sunDir),0.),d=length(p-eye);
 vec3 blade=mix(vec3(.030,.060,.034),vec3(.125,.100,.042),sh.y*sh.y);
 vC=blade*(top*6.+bot*.55)+blade*vec3(1.,.55,.22)*crowd*7.*exp(-pow((abs(p.x)-9.6)/5.2,2.)-pow((p.z-6.)/8.,2.));
 // light from behind comes through a blade of grass
 vG=mix(vec3(.62,.44,.12),vec3(.95,.62,.24),sh.y)*glow*(.02+1.5*pow(s,9.)+.07*gust)*(.35+.65*sh.y);
 vK=exp(-pow(d/66.,2.));vFog=dawnUpTo(normalize(vec3(D.x,.02,D.z)),.96)*.86*(1.-vK);}`;
const GRASS_F = `uniform vec3 sunDir;${SHADOW}uniform float alpha;varying float vT,vK;varying vec3 vC,vG,vFog;varying vec3 vW;
void main(){vec3 c=vC*(.12+.88*vT)+vG*vT*vT*(1.-shade(vW)*.92);gl_FragColor=vec4((c*vK+vFog)*alpha,alpha);}`;

const MIST_F = `${NOISE}${DAWN}uniform float alpha,time,seed;uniform vec3 eye;varying vec3 vW,vN;varying vec2 vU;
void main(){vec2 u=vU;float n=fbm(vec3(vW.x*.09+time*.035+seed*7.,vW.y*.34,seed+time*.02));float a=smoothstep(.34,.80,n)*smoothstep(0.,.18,u.y)*smoothstep(1.,.25,u.y)*smoothstep(0.,.2,u.x)*smoothstep(1.,.8,u.x);
 vec3 D=normalize(vW-eye);float s=max(dot(D,sunDir),0.);vec3 c=mix(bot*.8+top*.4,glow*1.05,.22+.78*pow(s,12.));a*=.26*alpha;gl_FragColor=vec4(c*a,a*.75);}`;

const SEA_F = `${NOISE}${DAWN}uniform vec3 eye;uniform float alpha,time,shine,level;varying vec3 vW,vN;varying vec2 vU;
void main(){vec3 D=normalize(vW-eye);float d=length(vW-eye);vec2 p=vW.xz;
 float k=1./(1.+d*.05);vec2 r=vec2(noise(vec3(p*vec2(.8,1.6)+time*.10,time*.12)),noise(vec3(p*vec2(.8,1.6)+31.,time*.12)))-.5;r+=.5*(vec2(noise(vec3(p*3.7,time*.2)),noise(vec3(p*3.7+17.,time*.2)))-.5);
 vec3 N=normalize(vec3(r.x*.055*k,1.,r.y*.055*k));vec3 R=reflect(D,N);R.y=abs(R.y);float f=.30+.70*pow(1.-max(dot(-D,N),0.),3.);
 vec3 c=mix(vec3(.012,.07,.17),dawn(R),f);
 // light from the city lying on the glass
 float q=length(p);c+=vec3(1.,.58,.18)*shine*(.75*exp(-q*.42)+.14*exp(-q*.13));
 c=mix(c,dawn(normalize(vec3(D.x,.015,D.z))),smoothstep(25.,90.,d));float a=alpha*(1.-smoothstep(90.,130.,length(p)));gl_FragColor=vec4(c*a,a);}`;

export function land(scene, { ratio, small }) {
  const quad = new THREE.PlaneGeometry(2, 2), look = { iP: { value: new THREE.Matrix4() }, cW: { value: new THREE.Matrix3() }, land: { value: 0 } };
  const skyU = { ...look, nebA: { value: [0, 0, 0] }, nebB: { value: [0, 0, 0] }, nebAmt: { value: 0 }, gamt: { value: 0 }, hush: { value: 0 }, centre: { value: V(0, 0, -1) } };
  const skyScene = new THREE.Scene(), skyM = new THREE.Mesh(quad, mat(RAY_V, SKY_F, skyU, { depthTest: false })); skyM.frustumCulled = false; skyScene.add(skyM);
  const small3 = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false });
  const back = new THREE.Mesh(quad, mat(RAY_V, BACK_F, { ...look, sky: { value: small3.texture } }, { depthTest: false })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  const SN = small ? 900 : 2400, sp = new Float32Array(SN * 3), sw = new Float32Array(SN * 4);
  for (let i = 0; i < SN; i++) {
    let v; do v = V(gauss(), gauss(), gauss()).normalize(); while (Math.abs(v.dot(V(.42, .72, .42).normalize())) > .28 && rnd() < .5); // thicker along the Milky Way
    const m = Math.pow(rnd(), 9); sp.set([v.x, v.y, v.z], i * 3); sw.set([(1.6 + 2.2 * Math.pow(rnd(), 3) + 13 * m) * ratio, .22 + .5 * rnd() + 1.6 * m, rnd(), rnd()], i * 4);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('w', new THREE.BufferAttribute(sw, 4));
  const stars = new THREE.Points(sg, mat(STAR_V, STAR_F, { alpha: { value: 1 }, px: { value: 1 }, land: look.land }, { depthTest: false })); stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

  const field = { alpha: { value: 0 }, slim: { value: 1 }, crowd: { value: 0 } };
  const gp = new THREE.PlaneGeometry(230, 230, small ? 90 : 150, small ? 90 : 150); gp.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gp, mat(GROUND_V, GROUND_F, { ...field, at: { value: new THREE.Vector2(0, -20) } }, { depthWrite: true })); ground.frustumCulled = false; ground.renderOrder = -6; scene.add(ground);

  const GN = small ? 22000 : 60000, bl = new THREE.InstancedBufferGeometry(), rows = small ? 2 : 3, bp = [], bi = [];
  for (let j = 0; j < rows; j++) bp.push(-1, j / rows, 0, 1, j / rows, 0); bp.push(0, 1, 0);
  for (let j = 0; j < rows - 1; j++) bi.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); bi.push(rows * 2 - 2, rows * 2 - 1, rows * 2);
  bl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); bl.setIndex(bi);
  const at = new Float32Array(GN * 4), sh = new Float32Array(GN * 3);
  for (let i = 0; i < GN; i++) {
    const z = 41 - 60 * Math.pow(rnd(), .8), wide = 9 + (44 - z) * .62, x = (rnd() * 2 - 1) * Math.min(wide, 40), tuft = .5 + .5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.sin(z * 1.7 + 1), foot = Math.min(1, Math.hypot(x, z) / 2.4);
    at.set([x, hill(x, z) - .03, z, rnd()], i * 4); sh.set([(.26 + .5 * tuft * rnd() + .34 * rnd() * rnd()) * (.35 + .65 * foot), rnd(), (rnd() - .5) * .5], i * 3);
  }
  bl.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); bl.setAttribute('sh', new THREE.InstancedBufferAttribute(sh, 3)); bl.instanceCount = GN;
  const grass = new THREE.Mesh(bl, mat(GRASS_V, GRASS_F, { ...field, grow: { value: 1 } }, { side: THREE.DoubleSide, depthWrite: true })); grass.frustumCulled = false; grass.renderOrder = -5; scene.add(grass);

  const mist = [[-30, 9, .1], [-12, 6, .5]].map(([z, h, seed]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(74, h), mat(`varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`, MIST_F, { alpha: { value: 0 }, seed: { value: seed } })); m.position.set(0, FLOOR + h * .5 - 1.6, z); m.renderOrder = z > 0 ? 10 : 2; scene.add(m); return m; });

  const sg2 = new THREE.PlaneGeometry(260, 260); sg2.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(sg2, mat(`varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`, SEA_F, { alpha: { value: 0 }, shine: { value: 0 }, level: { value: 0 } })); sea.frustumCulled = false; sea.renderOrder = -4; scene.add(sea);

  const dir = V(0, 0, 0);
  return {
    fewer() { bl.instanceCount = Math.round(bl.instanceCount * .6); },
    skyScene, target: small3,
    size(w, h) { small3.setSize(Math.max(8, Math.round(w / 3.4)), Math.max(8, Math.round(h / 3.4))); },
    frame(g, cam, level, city) {
      const la = g('land'), day = g('day'), pos = cam.position; look.land.value = la;
      look.iP.value.copy(cam.projectionMatrix).invert(); look.cW.value.setFromMatrix4(cam.matrixWorld);
      skyU.nebA.value = g('nebA'); skyU.nebB.value = g('nebB'); skyU.nebAmt.value = g('nebAmt'); skyU.gamt.value = g('glowAmt'); skyU.hush.value = g('hush'); skyU.centre.value.copy(pos).negate().normalize();
      // the sun rises exactly behind the crossing, wherever the viewer stands
      dir.copy(pos).negate().normalize(); dir.y = Math.max(dir.y, .035); if (dir.z > -.2) dir.z = -.2; U.sunDir.value.copy(dir.normalize());
      const st = stars.material.uniforms.alpha.value = g('stars'); stars.visible = st > .01;
      const gr = la * (1 - day); field.alpha.value = gr; field.slim.value = g('slim'); field.crowd.value = g('hands'); ground.visible = grass.visible = gr > .004;
      ground.material.depthWrite = grass.material.depthWrite = gr > .98; grass.material.uniforms.grow.value = la;
      for (const m of mist) { m.visible = gr > .004; m.material.uniforms.alpha.value = gr; }
      sea.visible = day > .004; const su = sea.material.uniforms; su.alpha.value = day; su.shine.value = city; sea.position.y = level;
    }
  };
}
