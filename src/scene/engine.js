// Puts the scene together and draws one frame for one value of s.
import * as THREE from 'three';
import { T, clamp, ease, lerp, appear } from './story.js';
import { V, U, set, star, lines, bez, rnd, gauss } from './kit.js';
import { crystals, ring, ORDER } from './crystals.js';
import { orrery } from './orrery.js';
import { vision } from './vision.js';
import { cross, UNIT } from './cross.js';
import { land } from './land.js';
import { people } from './people.js';
import { city } from './city.js';
import { particles } from './particles.js';
import { strand } from './strand.js';
import { name } from './name.js';
import { sefirot, TEN } from './sefirot.js';
import { bush } from './bush.js';
import { deep } from './deep.js';
import { post } from './post.js';

export { T };
export function build(tallQ) {
  const canvas = document.getElementById('scene');
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return null;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const small = Math.min(screen.width, screen.height) < 700;
  // no antialiasing on the canvas itself: the scene is drawn into a multisampled target instead (post.js)
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.sortObjects = true; gl.info.autoReset = false;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), level = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 400), opt = { ratio, small };

  // ----- the threads: every one bends toward the centre along one of four arms -----
  const ARMS = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]], threadPts = [], tseg = [], TN = small ? 72 : 128;
  for (let i = 0; i < TN; i++) {
    const arm = ARMS[i % 4], side = arm[0] ? [0, 1, 0] : [1, 0, 0], far = 15 + 9 * rnd(), fan = (rnd() - .5) * 2, dep = (rnd() - .5) * 2;
    const p0 = [0, 1, 2].map(k => arm[k] * far + side[k] * fan * 13 + (k === 2 ? dep * 14 : 0)), p1 = [0, 1, 2].map(k => arm[k] * far * .55 + side[k] * (fan * 9 + 3 * gauss()) + (k === 2 ? dep * 10 : 0));
    const p2 = [0, 1, 2].map(k => arm[k] * (3.4 + 3 * rnd()) + side[k] * gauss() * .55 + (k === 2 ? gauss() * .4 : 0)), p = [p0, p1, p2, [0, 0, 0]];
    threadPts.push(p); const N = small ? 28 : 40, sd = rnd(), lum = .25 + .85 * rnd();
    for (let j = 0; j < N; j++) tseg.push([bez(p, j / N), bez(p, (j + 1) / N), j / N, (j + 1) / N, sd, lum]);
  }

  const land_ = land(scene, opt), stones = crystals(scene, opt), sky = orrery(scene, opt), see = vision(scene, opt), wood = cross(scene, opt), folk = people(scene, opt), town = city(scene, opt);
  const threads = lines(tseg, ratio, { col: '#8fa8ff', col2: '#ffbf7a', col3: '#cdb6ff', width: .02, cap: 0, flow: 1, minW: .7, maxW: 3, power: 1.5 }); scene.add(threads);
  const life = strand(scene, opt), circuit = deep(scene, opt);
  const image = wood.make(town.under, -2.5, .10, { depthTest: false });
  const ten = sefirot(scene, opt), letters = name(scene), thorn = bush(scene, opt);
  const sun = star('#fff0dc', 3); set(sun, 'rays', 1); sun.material.depthTest = false; scene.add(sun);
  const dust = particles(scene, { ...opt, kinds: stones.kinds, threadPts, flames: folk.flames }), film = post(gl, opt);

  // ----- words that sit in the scene -----
  const layer = document.getElementById('labels'), tags = [], wp = V(0, 0, 0);
  const tag = (text, where, vis, cls = '', push = 0) => { const el = document.createElement('span'); el.textContent = text; el.className = cls; layer.append(el); tags.push({ el, where, vis, push }); };
  const NAMES = { fire: 'Fire', air: 'Air', water: 'Water', earth: 'Earth', whole: 'The whole' };
  for (const k of stones.kinds) { const o = ORDER[k.id] * .02, p = k.at.clone().add(V(0, -1.28, 0)); tag(NAMES[k.id], () => p, appear(1.12 + o, 1.22 + o, 1.78, 1.86)); }
  sky.planets.forEach(p => tag(p.name, () => p.dot.getWorldPosition(wp), appear(2.62, 2.68, 2.8, 2.88), 'low'));
  // each whisper hangs at the end of a thread that has not arrived; it is a button of the page, moved into the picture
  const spots = tallQ.matches ? [[-5, 6.4, 0], [5, 4, 0], [-5, 1.4, 0], [5, -1.2, 0], [-5, -3.9, 0]] : [[-4.4, 6.4, 0], [5, 4.6, 0], [-4.6, 1.2, 0], [5, -.9, 0], [-4.6, -4.2, 0]];
  document.querySelectorAll('#whispers .voice').forEach((el, i) => { const [x, y, z] = spots[i]; tags.push({ el, voice: true, where: () => wp.set(x, y + Math.sin(U.time.value * .3 + i) * .15, z), vis: appear(3.2 + i * .04, 3.3 + i * .04, 3.8, 3.88) }); });
  const close = appear(4.14, 4.22, 4.43, 4.49); for (const l of life.letters) tag(l.text, l.where, s => { const v = close(s); return v && v * l.face(); }, 'base');
  TEN.forEach(([x, y, n], i) => { const at = 5.07 + (4 - y) * .045; tag(n, () => ten.by(i), appear(at, at + .05, 5.6, 5.67), i === 5 ? 'gold' : '', x); });
  [['Height', .24, 1.62], ['Depth', .42, -2.05], ['Breadth', -1.42, .27], ['Length', 1.42, .27]].forEach(([n, x, y]) => tag(n, () => wp.set(x * UNIT, y * UNIT, 0), appear(9.5, 9.58, 9.8, 9.88)));

  // ---------- one frame ----------
  let W = 1, Hh = 1, tall = tallQ.matches, room = Array(12).fill(.6), mid = 0, yaw = 0, pitch = 0, vy = 0, dragging = false, panelBox = null;
  const pos = V(0, 0, 0), aim = V(0, 0, 0), tmp = V(0, 0, 0), sph = new THREE.Spherical(), heart = new THREE.Vector2();
  function size() {
    W = innerWidth; Hh = canvas.clientHeight || innerHeight; tall = tallQ.matches;
    gl.setPixelRatio(ratio); gl.setSize(W, Hh, false); const w = Math.round(W * ratio), h = Math.round(Hh * ratio);
    U.res.value.set(w, h); for (const l of tags) l.w = 0;
    room = [...document.querySelectorAll('main .words')].map(e => clamp(e.offsetTop / Hh, .36, .8)); film.size(w, h); land_.size(w, h);
  }
  const mul = (c, k) => c.map(x => x * k), mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
  function frame(s, t) {
    U.time.value = t; gl.info.reset();
    const g = k => T[k](s);
    // camera: the picture sits beside the words on a wide screen and above them on a tall one
    // from the whispers to the cross, the middle of the picture is the middle of the space beside the words, or above them
    const beside = clamp(.03 + 193 / W, .1, .22), short = clamp((760 - Hh) / 400), n = Math.round(s), at = k => room[clamp(k, 0, room.length - 1)], half = lerp(at(n - 1), at(n), ease((s - n) / .12 + .5)) * Hh / 2, shift = tall ? 0 : lerp(Math.max(g('shift'), beside > .2 ? beside : 0), beside, g('between')), asp = W / Hh;
    let need = tall ? .93 / Math.min(asp, .93) * (asp > .75 ? 1.25 : 1) * (1 + clamp((asp - .55) * .9, 0, .3) * (1 - g('between'))) * (1 + short * .8) : Math.max(1, .5 / (.34 * asp), .5 * Hh / ((.5 - shift) * W - 56)) * g('wide');
    pos.set(...g('cam')); aim.set(...g('aim'));
    let middle = half, rise = 0;
    const fit = tall || s > 1 ? g('fit') : 0;
    if (fit > 0) {
      const [high, broad, c, over] = g('frame'), verse = tall && Hh < 601 ? 0 : over, px = Hh / (2 * pos.distanceTo(aim) * Math.tan(20 * Math.PI / 180) * need);
      const from = lerp(14, tall ? 90 : 14, verse), to = tall ? Math.max(half * 2 - 8, from + 150) : Hh - lerp(12, Hh > 480 ? 88 : 60, verse), side = tall ? W - 20 : 2 * ((.5 - shift) * W - 56), k = Math.max(.6, high * px / (to - from), broad * px / side);
      need *= lerp(1, k, fit); const mid = (from + to) / 2 + (c - aim.y) * px / k; if (tall) middle = lerp(half, mid, fit); else rise = fit * (.5 - mid / Hh);
    }
    if (tall && g('said') > 0) { // a verse stands over the ladder and the cross: make room for it under the top edge
      const high = 4 * UNIT * Hh / (2 * pos.distanceTo(aim) * Math.tan(20 * Math.PI / 180) * need), small = Math.max(1, high / (half * 2 - 116));
      need *= lerp(1, small, g('said')); middle = lerp(half, Math.max(half, 100 + high / small / 2), g('said'));
    }
    const lift = tall ? lerp(g('lift') + short * .27, .5 - middle / Hh, g('above')) : rise;
    cam.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * need) * 180 / Math.PI; cam.aspect = asp;
    const lk = g('look'); sph.setFromVector3(tmp.copy(pos).sub(aim)); const far = sph.radius;
    sph.theta -= yaw * lk + .012 * Math.sin(t * .13); sph.phi = clamp(sph.phi - pitch * lk + .008 * Math.sin(t * .17 + 1), .15, 2.9); pos.copy(aim).add(tmp.setFromSpherical(sph));
    cam.position.copy(pos); cam.lookAt(aim); cam.setViewOffset(W, Hh, -shift * W, lift * Hh, W, Hh); cam.updateMatrixWorld();
    U.eye.value.copy(pos); U.px.value = Hh * ratio / Math.tan(cam.fov * Math.PI / 360) / 2;

    if (mid !== (mid = Math.round((.5 + shift) * 200) / 2)) document.documentElement.style.setProperty('--mid', mid + 'vw');

    // the light that surrounds everything follows the sky
    const top = g('top'), bot = g('bot'), glow = g('glow'), la = g('land'), dy = g('day'), city_ = g('gold');
    U.top.value = top; U.bot.value = bot; U.glow.value = glow; U.day.value = dy;
    U.eTop.value = mix(mix(mul(top, 1.6), mul(glow, .06), .4), mul(top, 1.25), la); U.eBot.value = mix(mul(bot, 1.2), mul(bot, .32), la); U.eHor.value = mix(mul(glow, .16), mul(glow, .5), la);
    U.eKey.value = mix([2.6, 2.75, 3.1], mix([.30, .34, .55], [1.5, 1.45, 1.35], dy), la); U.eFill.value = mix(mix([.7, .95, 2.1], mul(glow, 2.2), .45), mix([.25, .2, .3], [.9, .85, .8], dy), la);
    const shr = g('shrink'), base = (-2.5 * UNIT + .1) * shr;
    land_.frame(g, cam, base, g('gates')); U.eSunDir.value.copy(la > .5 ? U.sunDir.value : tmp.copy(pos).negate().normalize()); U.eSun.value = mix(mul(glow, .25), mul(glow, 1.2), la);

    // the pieces
    const nest = g('nest'); stones.frame(nest, g('solids'), t); sky.frame(g('orbits'), g('slip'), t, g('sunCol'));
    town.frame({ cu: g('cube'), gold: city_, fo: g('fold'), gates: g('gates'), clear: g('clear'), nest, spin: t * .22, level: base }, pos);
    const wh = g('bands'), ey = g('eyes'), sink = g('sink'); see.frame(wh, g('bend'), ey, sink, g('throne'), g('cloud'), g('gather'), t); thorn.frame(g('bush'));
    const su = g('sun'); sun.visible = su > .01; set(sun, 'alpha', Math.min(su, 1.3)); set(sun, 'size', 2.2 * su + .5); set(sun, 'col', g('sunCol')); set(sun, 'rays', lerp(1, .22, la)); sun.position.set(0, -1.35 * sink * wh, 0);
    const th = g('threads'), ga = g('drawn'); threads.visible = th > .004; set(threads, 'alpha', th); set(threads, 'reveal', g('reach')); const sq = lerp(1, .85, ga); threads.scale.set(sq, sq, lerp(1, .1, ga));
    circuit.frame(g('ring'), g('sea'), g('open'), g('ringSize') * (tall && s < 1 ? lerp(.84, 1, clamp((asp - .5) / .4)) : 1));
    const dusk = g('dusk'), slim = g('slim'), bo = g('body'); wood.pose(wood.body, bo, dusk, slim, shr); wood.pose(image, bo * dy * ease((g('fold') - .6) / .4), dusk, slim, shr); wood.light(g('arms'));
    folk.frame(g('hands')); dust.frame(g('parts'), g('partA'), g('partCol')); life.frame(g('strand'), g('untwist'), g('lights'), ga, g('meet'), t, cam); ten.frame(g('ten'), g('meet'), t);

    letters.frame(g('name'), g('into'), t);

    // draw: the soft sky small, the scene in full, then the finish
    const c = tmp.set(0, sun.position.y, 0).project(cam); heart.set(c.x * .5 + .5, c.y * .5 + .5);
    gl.setRenderTarget(land_.target); gl.render(land_.skyScene, cam);
    gl.setRenderTarget(film.main); gl.render(scene, cam);
    film.draw({ at: heart, bloom: g('bloom'), shafts: g('rays'), exposure: g('exposure'), time: t, day: dy, tone: mix([1, 1, 1], g('sunCol'), .6), knee: lerp(.8, 1.25, dy) });

    // words
    for (const l of tags) {
      const v = l.vis(s); if (v < .01) { if (l.on) { l.el.style.opacity = 0; if (l.voice) l.el.style.visibility = 'hidden'; l.on = false; } continue; }
      const c = tmp.copy(l.where()).project(cam), w = l.w || (l.w = l.el.offsetWidth / 2); let x = (c.x * .5 + .5) * W, y = (-c.y * .5 + .5) * Hh;
      if (l.push) x = clamp(x + l.push * (w + (tall ? W * .054 : Math.max(28, Hh * .058))), w + 6, W - w - 6);
      if (l.voice && y > 0) y = Math.max(y, 32);
      if (l.voice) x = tall ? clamp(x, w + 8, W - w - 8) : clamp(x, (panelBox ? panelBox.right : 0) + 14 + w, W - 58 - w);
      const hit = panelBox && x + w > panelBox.left - 12 && x - w < panelBox.right + 12 && y > panelBox.top - 18 && y < panelBox.bottom + 12;
      const o = c.z > 1 || hit || x - w < 0 || x + w > W - (tall ? 0 : 50) || y < 14 ? 0 : v;
      l.on = true; l.el.style.opacity = o; if (l.voice) l.el.style.visibility = o > .3 ? 'visible' : 'hidden'; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  // turning the view by drag
  let px = 0, py = 0;
  addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; dragging = true; px = e.clientX; py = e.clientY; });
  addEventListener('pointermove', e => { if (!dragging) return; const dx = (e.clientX - px) / W, dy = (e.clientY - py) / Hh; px = e.clientX; py = e.clientY; vy = dx * 3; yaw += dx * 3; if (e.pointerType === 'mouse') pitch = clamp(pitch + dy * 1.6, -.9, .9); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { dragging = false; });
  const turn = dt => { if (!dragging) { yaw += vy * dt * 8; vy *= Math.exp(-dt * 4); const k = Math.exp(-dt * .35); yaw *= k; pitch *= k; } return dragging || Math.abs(yaw) + Math.abs(pitch) + Math.abs(vy) > .003; };

  // when a device can't keep up: fewer pixels first, then less antialiasing, then fewer pixels again
  const slower = () => {
    if (level > 5) return false; level++;
    if (level === 2) { film.antialias(2); land_.fewer(); } else if (ratio > .8) ratio = Math.max(.8, ratio - .25);
    size(); return true;
  };
  return { size, frame, turn, canvas, gl, scene, setPanel: b => { panelBox = b; }, slower };
}
