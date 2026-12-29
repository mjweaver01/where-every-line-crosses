// What happens to the picture after it is drawn. The scene is drawn in linear light into a half-float target, so the
// bright places keep their true strength. Then:
//   1. bloom: only what is brighter than white spreads, through a chain of ever smaller copies;
//   2. shafts: the light near the centre is smeared outward, and whatever stands in front of it cuts it;
//   3. finish: tone mapping (three.js's own AgX), a little grain and vignette, and the change to screen colours.
import * as THREE from 'three';

const FULL = `varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN = `uniform sampler2D map;uniform vec2 px;uniform float knee;varying vec2 v;
vec3 s(vec2 o){vec3 c=texture2D(map,v+o*px).rgb;return knee>0.?clamp(c,vec3(0.),vec3(24.)):c;}
float lum(vec3 c){return dot(c,vec3(.25,.6,.15));}
void main(){
 vec3 a=s(vec2(-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.)),e=s(vec2(0.));vec3 o;
 if(knee>0.){ // the first copy keeps what is brighter than the knee, and calms single hot pixels so that they don't flicker
  vec4 w=1./(1.+vec4(lum(a),lum(b),lum(c),lum(d)));o=(a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.));float l=lum(o);o*=smoothstep(knee*.55,knee*1.6,l);}
 else o=e*.25+(a+b+c+d)*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;
 gl_FragColor=vec4(o,1.);}`;
const UP = `uniform sampler2D map,base;uniform vec2 px;uniform float spread;varying vec2 v;
void main(){vec3 o=texture2D(map,v).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 d=vec2(cos(a),sin(a));o+=texture2D(map,v+d*px).rgb*2.+texture2D(map,v+(d+vec2(-d.y,d.x))*px).rgb;}
 gl_FragColor=vec4(texture2D(base,v).rgb+o/16.*spread,1.);}`;
// Two short blurs toward the centre, one inside the steps of the other, are as smooth as one of TAPS x TAPS steps.
// The steps shrink by the same share each time, so that the two fit together exactly.
const SHAFT = `uniform sampler2D map;uniform vec2 at;uniform float asp,knee;uniform bool first;varying vec2 v;
void main(){float n=float(TAPS),k=pow(.05,1./n);if(first)k=pow(k,1./n);vec2 d=v-at;vec3 o=vec3(0.);float w=1.,t=0.,s=1.;
 for(int i=0;i<TAPS;i++){vec2 u=at+d*s;vec3 c=texture2D(map,u).rgb;if(first){vec2 r=(u-at)*vec2(asp,1.);c=min(max(c-knee,0.),vec3(1.1))*exp(-dot(r,r)*18.);}o+=c*w;t+=w;s*=k;w*=first?k:k*.97;}
 gl_FragColor=vec4(o/t,1.);}`;
const FINISH = `#include <common>
#include <tonemapping_pars_fragment>
uniform sampler2D map,glowMap,shaftMap;uniform vec2 at,res;uniform float bloom,shafts,time,day,asp;uniform vec3 tone;varying vec2 v;
void main(){
 vec3 c=texture2D(map,v).rgb;vec3 b=texture2D(glowMap,v).rgb,r=texture2D(shaftMap,v).rgb;
 c+=b*bloom*.30+r*shafts*tone;
 vec2 q=(v-.5)*vec2(min(asp,1.4),1.);c*=1.-(1.-day*.8)*.42*smoothstep(.30,1.05,length(q));
 // a little more colour before the curve, because the curve takes some away
 float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,mix(1.32,1.18,day)),0.);
 c=mix(AgXToneMapping(c*1.12),ACESFilmicToneMapping(c),.62);
 c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
 float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*mix(.016,.010,day)*(1.-.6*c);
 gl_FragColor=vec4(c,1.);}`;

export function post(gl, { small }) {
  const type = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const m = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const v2 = () => new THREE.Vector2(), target = o => new THREE.WebGLRenderTarget(8, 8, { type, depthBuffer: false, ...o });
  const main = target({ depthBuffer: true, samples: 4 }), LV = small ? 5 : 6, downs = Array.from({ length: LV }, () => target()), ups = Array.from({ length: LV - 1 }, () => target()), shaftA = target(), shaftT = target();
  const down = m(DOWN, { map: null, px: v2(), knee: 0 }), up = m(UP, { map: null, base: null, px: v2(), spread: 1 }), shaft = m(SHAFT, { map: null, at: v2(), asp: 1, knee: .35, first: true }, { defines: { TAPS: small ? 10 : 14 } });
  const finish = m(FINISH, { map: main.texture, glowMap: ups[0].texture, shaftMap: shaftT.texture, at: v2(), res: v2(), bloom: 1, shafts: 1, time: 0, day: 0, asp: 1, tone: [1, 1, 1], toneMappingExposure: 1 });
  const pass = (material, to) => { quad.material = material; gl.setRenderTarget(to); gl.render(scene, cam); };
  let W = 8, H = 8;
  return {
    main,
    size(w, h) {
      W = w; H = h; main.setSize(w, h); let a = w, b = h;
      downs.forEach((t, i) => { a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); t.setSize(a, b); if (i < LV - 1) ups[i].setSize(a, b); });
      for (const t of [shaftA, shaftT]) t.setSize(Math.max(4, w >> 2), Math.max(4, h >> 2));
    },
    antialias(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
    draw({ at, bloom, shafts, exposure, time, day, tone, knee }) {
      const d = down.uniforms, u = up.uniforms;
      downs.forEach((t, i) => { const from = i ? downs[i - 1] : main; d.map.value = from.texture; d.px.value.set(1 / from.width, 1 / from.height); d.knee.value = i ? 0 : knee; pass(down, t); });
      for (let i = LV - 2; i >= 0; i--) { const from = i === LV - 2 ? downs[LV - 1] : ups[i + 1]; u.map.value = from.texture; u.base.value = downs[i].texture; u.px.value.set(1 / from.width, 1 / from.height); u.spread.value = .92; pass(up, ups[i]); }
      const on = shafts > .01; if (on) { const s = shaft.uniforms; s.at.value.copy(at); s.asp.value = W / H; s.knee.value = day > .5 ? 1.1 : .75; s.first.value = true; s.map.value = main.texture; pass(shaft, shaftA); s.first.value = false; s.map.value = shaftA.texture; pass(shaft, shaftT); }
      const f = finish.uniforms; f.bloom.value = bloom; f.shafts.value = on ? shafts : 0; f.time.value = time; f.day.value = day; f.asp.value = W / H; f.tone.value = tone; f.toneMappingExposure.value = exposure; f.at.value.copy(at);
      pass(finish, null);
    }
  };
}
