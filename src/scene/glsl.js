// Shader pieces that several parts of the scene share.

export const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
float fbm5(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;

// The light that surrounds everything, worked out from a direction instead of read from a picture, so that it
// changes with the sky as the page scrolls and costs no texture. r is roughness: a rough surface sees it blurred.
// The bright window has a mullion and a transom, so every polished face carries a small cross in its reflection.
export const ENV = `
uniform vec3 eTop,eHor,eBot,eKey,eFill,eSun,eSunDir;
float pane(vec3 d,vec3 a,vec3 u,vec2 size,float bar,float r){
 float k=dot(d,a);if(k<=0.)return 0.;vec3 v=cross(a,u);vec2 p=vec2(dot(d,u),dot(d,v))/k;
 float e=.015+r*1.1;vec2 w=smoothstep(size+e,size-e,abs(p));float o=w.x*w.y/(1.+r*r*5.);
 float gap=max(1.-smoothstep(bar,bar+e,abs(p.x)),1.-smoothstep(bar,bar+e,abs(p.y+size.y*.25)));return o*(1.-gap*(1.-min(r*2.,1.)));}
vec3 env(vec3 d,float r){
 vec3 c=mix(eBot,eTop,smoothstep(-.7-.3*r,.8+.2*r,d.y));
 c+=eHor*exp(-abs(d.y+.05)*mix(6.,1.4,r))*mix(1.,.6,r);
 c+=eKey*pane(d,normalize(vec3(-.55,.62,.56)),normalize(vec3(.71,0.,.70)),vec2(.34,.46),.028,r);
 c+=eFill*pane(d,normalize(vec3(.86,.12,.5)),normalize(vec3(.5,0.,-.86)),vec2(.12,.85),0.,r);
 c+=eFill*.6*pane(d,normalize(vec3(-.2,-.5,-.85)),normalize(vec3(.97,0.,-.23)),vec2(.9,.1),0.,r);
 // a ring of small lights, for the sparkle in anything polished
 if(r<.4){float az=fract(atan(d.x,d.z)*1.75+.2)-.5;float el=d.y-.34-.12*sin(atan(d.x,d.z)*3.);c+=eKey*.8*smoothstep(.10+r,.06,abs(az))*smoothstep(.055+r*.4,.03,abs(el))*(1.-r*2.5);
  float az2=fract(atan(d.x,d.z)*1.11)-.5;c+=eFill*1.3*smoothstep(.09+r,.05,abs(az2))*smoothstep(.10+r*.4,.07,abs(d.y+.42))*(1.-r*2.5);}
 float s=max(dot(d,eSunDir),0.);c+=eSun*(pow(s,mix(900.,5.,sqrt(r)))*mix(6.,.35,sqrt(r))+.12*pow(s,6.));
 return c;}`;

// Physically based shading: a GGX highlight for the lights, the surroundings above for everything else.
export const PBR = `
vec3 fresnel(vec3 f0,float c,float r){return f0+(max(vec3(1.-r),f0)-f0)*pow(clamp(1.-c,0.,1.),5.);}
vec3 surround(vec3 base,float metal,float r,vec3 N,vec3 V,float occ){
 vec3 f=fresnel(mix(vec3(.04),base,metal),max(dot(N,V),0.),r);
 return (base*(1.-metal)*(1.-f)*env(N,1.)+f*env(reflect(-V,N),r))*occ;}
vec3 lamp(vec3 base,float metal,float r,vec3 N,vec3 V,vec3 L,vec3 col){
 float nl=max(dot(N,L),0.);if(nl<=0.)return vec3(0.);vec3 H=normalize(V+L);float nv=max(dot(N,V),1e-3),nh=max(dot(N,H),0.),a=r*r,a2=a*a;
 float d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d);float k=(r+1.)*(r+1.)*.125;float G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);
 vec3 f=fresnel(mix(vec3(.04),base,metal),max(dot(H,V),0.),0.);
 return ((1.-f)*(1.-metal)*base/3.1416+f*min(D*G/(4.*nl*nv+1e-3),40.))*col*nl;}`;

export const WORLD_V = `varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

// The sky over the land, by direction. Shared by the sky itself, the far edge of the ground and the sea of glass.
export const DAWN = `
uniform vec3 top,bot,glow,sunDir;uniform float day;
vec3 dawnUpTo(vec3 d,float most){
 float y=max(d.y,0.);float s=min(max(dot(d,sunDir),0.),most);
 vec3 mid=mix(mix(mix(bot,top,.5),glow,.05),vec3(.17,.36,.62),day);
 vec3 c=mix(bot,mid,smoothstep(0.,mix(.13,.10,day),y));c=mix(c,top,smoothstep(.02,mix(.40,.36,day),y));
 float az=pow(max(dot(normalize(vec3(d.x,.0001,d.z)),normalize(vec3(sunDir.x,.0001,sunDir.z))),0.),3.);
 c+=glow*(.24*exp(-y*9.)*az+.15*pow(s,12.)+.85*pow(s,90.)+2.2*pow(s,1500.))*mix(1.,.62,day);
 return c;}
vec3 dawn(vec3 d){return dawnUpTo(d,1.);}`;
