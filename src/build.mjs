// Draws the still pictures used where 3D can't run, packs the scene and the parts of three.js that it uses into one
// script, and writes everything into index.html, so that the finished page is a single file.
import fs from 'fs';
import { build } from 'esbuild';
import * as THREE from 'three';
const f=x=>(+x).toFixed(1), P=(v,k,cx=200,cy=200)=>[cx+v.x*k,cy-v.y*k];
const edges=(g,rot,k,cx,cy,col,w=1.6)=>{const p=new THREE.EdgesGeometry(g,1).attributes.position;let d='';for(let i=0;i<p.count;i+=2){const a=new THREE.Vector3().fromBufferAttribute(p,i).applyEuler(rot),b=new THREE.Vector3().fromBufferAttribute(p,i+1).applyEuler(rot),A=P(a,k,cx,cy),B=P(b,k,cx,cy);d+=`M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}`}return `<path d="${d}" stroke="${col}" stroke-width="${w}"/>`};
const G={cube:new THREE.BoxGeometry(2/3**.5,2/3**.5,2/3**.5),fire:new THREE.TetrahedronGeometry(1),whole:new THREE.DodecahedronGeometry(1),water:new THREE.IcosahedronGeometry(1),air:new THREE.OctahedronGeometry(1)};
const C={cube:'#ffc4ae',fire:'#ff7a5c',whole:'#d5b2ff',water:'#6db8ff',air:'#dcecff'}, rot=new THREE.Euler(.45,.6,.1);
const svg=(t,b)=>`<svg class="still" viewBox="0 0 400 400" role="img" aria-label="${t}" fill="none" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const R=[3];for(const k of [.57735,.33333,.79465,.79465,.57735])R.push(R.at(-1)*k);
const nest=(k)=>['cube','fire','whole','water','air'].map((n,i)=>edges(G[n],rot,R[i]*k,200,200,C[n],1.7-i*.15)).join('')+R.map(r=>`<ellipse cx="200" cy="200" rx="${f(r*k)}" ry="${f(r*k*.36)}" stroke="#ffe9d2" stroke-opacity=".5"/>`).join('')+'<circle cx="200" cy="200" r="4" fill="#fff"/>';
const rays=(n,r0,r1,o,s=7)=>{let d='';for(let i=0;i<n;i++){s=s*16807%2147483647;const a=i/n*6.283+(s/2147483647-.5)*.1;const q=r0+(s%97)/97*30;d+=`M${f(200+Math.cos(a)*r1)} ${f(200+Math.sin(a)*r1)}L${f(200+Math.cos(a)*q)} ${f(200+Math.sin(a)*q)}`}return `<path d="${d}" stroke="#cdd8ff" stroke-opacity="${o}"/>`};
const ring=(n,i)=>{const a=Math.PI/2-i*2*Math.PI/5;return edges(G[n],rot,54,200+Math.cos(a)*125,196-Math.sin(a)*125,C[n])+`<text x="${f(200+Math.cos(a)*125)}" y="${f(196-Math.sin(a)*125+74)}" fill="#f3f1ff" stroke="none" text-anchor="middle" font-size="15">${{cube:'Earth',fire:'Fire',whole:'The whole',water:'Water',air:'Air'}[n]}</text>`};
const cross=(x,y,u,c)=>`<path d="M${x} ${y-1.5*u}V${y+2.5*u}M${x-1.5*u} ${y}H${x+1.5*u}" stroke="${c}" stroke-width="${u*.27}" stroke-linecap="butt"/>`;
const wheel=(rx,ry,a)=>{let e='';for(let i=0;i<18;i++){const t=i/18*6.283,x=200+Math.cos(t)*rx,y=235+Math.sin(t)*ry;e+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="6" ry="4" fill="#dff3ec" stroke="#ffdcae"/><circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="#1a0f22"/>`}return `<g transform="rotate(${a} 200 235)"><ellipse cx="200" cy="235" rx="${rx}" ry="${ry}" stroke="#7fd0cf" stroke-width="15" stroke-opacity=".55"/>${e}</g>`};
const folk=d=>{let o='';for(let i=0;i<16;i++){const x=200+d*(88+(i*37%92)),y=318+(i*23%44);o+=`<path d="M${x-5} ${y+14}q5 -22 10 0z" fill="#2a1540"/><circle cx="${x}" cy="${y+3}" r="2.4" fill="#ffe3bd"/>`}return o};
// a ring of light seen from the side: every line goes out from the centre, around, and back in
const torus=()=>{let d='';for(const k of [-1,-.82,-.55,-.24,.24,.55,.82,1])for(const L of [92,128,166]){let p='';for(let i=0;i<=40;i++){const t=i/40*Math.PI,s=Math.sin(t);p+=`${i?'L':'M'}${f(200+k*L*s*s*s)} ${f(200-Math.cos(t)*1.3*L*s*s+Math.sqrt(1-k*k)*L*s*s*s*.22)}`}d+=p}return `<path d="${d}" stroke="#c3cdff" stroke-opacity=".5"/>`};
const gems=['#c4163a','#1d49d6','#119a6b','#9a4fd6','#f08b33'];
const arts=[
 svg('The five solids nested inside one another, in a ring of light that leaves the centre and comes back to it',rays(28,150,196,.3)+torus()+nest(34)),
 svg('The five regular solids: fire, air, water, earth and the whole',['whole','fire','air','cube','water'].map(ring).join('')),
 svg('Kepler’s solids nested between the spheres of the planets',nest(62)),
 svg('Faint lines coming in from every direction, none of them reaching the middle',rays(64,70,198,.55,11)),
 svg('A wheel in the middle of a wheel, full of eyes, and above it a throne with a figure of light',wheel(120,96,-12)+wheel(44,112,16)+'<rect x="180" y="50" width="40" height="62" rx="8" fill="#2c5be0" stroke="#a9c8ff"/><circle cx="200" cy="66" r="7" fill="#fff3dd"/><path d="M188 104q0 -28 12 -28t12 28z" fill="#ffd9a0"/><path d="M146 100a56 56 0 0 1 108 0" stroke="#ff9d86" stroke-width="5"/><path d="M152 101a50 50 0 0 1 96 0" stroke="#9fd0ff" stroke-width="5"/>'),
 svg('A plain wooden cross where all the lines meet, and a ladder of light standing where its upright stands',rays(56,14,198,.55)+`<path d="M184 20V388M216 20V388${Array.from({length:15},(_,i)=>`M184 ${36+i*24}H216`).join('')}" stroke="#ffd9a0" stroke-opacity=".55" stroke-width="2"/>`+cross(200,200,48,'#2a1a30')+'<circle cx="200" cy="200" r="5" fill="#fff"/>'),
 svg('Light going out from the two arms of the cross to two equal gatherings of people',cross(200,130,52,'#2a1a30')+[1,-1].map(d=>[0,1,2,3,4].map(i=>`<path d="M${200+d*76} 130Q${200+d*(120+i*14)} ${150+i*6} ${200+d*(96+i*20)} 316" stroke="#ffd3ae" stroke-opacity=".8"/>`).join('')+folk(d)).join('')),
 svg('A cube of clear gold with open gates and a cross of light at its center',(()=>{let o='<path d="M200 60L330 122V268L200 340L70 268V122Z" fill="#ffd98a" fill-opacity=".55" stroke="#a8691c" stroke-width="2.5"/><path d="M200 340V186L330 122M200 186L70 122" stroke="#a8691c" stroke-width="2.5"/>';for(const d of [1,-1])for(let i=0;i<3;i++){const x=200+d*(26+i*38),y=323-(26+i*38)*.54;o+=`<path d="M${f(x)} ${f(y)}v-34q${d*9} -18 ${d*18} -${10}v34z" fill="#fffaf0" stroke="#a8691c"/>`}for(let i=0;i<9;i++)o+=`<circle cx="${84+i*13}" cy="${136+i*6.2}" r="3.4" fill="${gems[i%5]}"/><circle cx="${316-i*13}" cy="${136+i*6.2}" r="3.4" fill="${gems[(i+2)%5]}"/>`;return o+cross(200,204,20,'#7a1f3c')})())
];
let h=fs.readFileSync('src/index.src.html','utf8');arts.forEach((a,i)=>{h=h.replace(`<!--art${i}-->`,a)});
const out=await build({entryPoints:['src/scene/main.js'],bundle:true,minify:true,format:'esm',target:'es2022',write:false,legalComments:'none',plugins:[{name:'glsl',setup(b){
  // the shaders are plain text to the bundler: take out their comments and line starts, which the browser doesn't need
  b.onLoad({filter:/src\/scene\/.*\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace(/`[^`]*void main\(\)[^`]*`/g,t=>t.replace(/[ \t]*\/\/[^\n]*/g,'').replace(/\n[ \t]+/g,'\n')),loader:'js'}))}}]});
h=h.replace('/*scene*/',()=>'// three.js, MIT License, https://threejs.org/license. Readable source: src/scene/\n'+out.outputFiles[0].text);fs.writeFileSync('index.html',h);console.log(`index.html: ${(h.length/1024).toFixed(0)} KB`);
