// Starts the 3D scene and ties it to the page: scroll, keys, links, the pause button and reduced motion.
// Where 3D can't run, the page keeps its still pictures (the class "flat").
import { build } from './engine.js';
import { music } from './music.js';
import { STILLS, STOPS, clamp, appear } from './story.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tallQ = matchMedia('(max-width: 820px) and (max-aspect-ratio: 4/3), (max-aspect-ratio: 5/4)');
let engine = null;
try { engine = build(tallQ); } catch (e) { console.warn('3D view unavailable:', e.message); }
if (!engine) root.classList.add('flat');

// ---------- scroll, keys, pause ----------
// ---------- where a whisper comes from ----------
const said = document.getElementById('said'), box = said.firstElementChild;
document.querySelectorAll('main [aria-haspopup]').forEach(b => b.addEventListener('click', () => { box.firstElementChild.replaceChildren(...b.parentElement.querySelector('.more').cloneNode(true).childNodes); said.showModal(); box.scrollTop = 0; }));
said.addEventListener('click', e => { if (e.target === said || e.target.closest('button')) said.close(); });
for (const n of ['wheel', 'touchmove']) said.addEventListener(n, e => { if (!(e.touches?.length > 1) && (!box.contains(e.target) || box.scrollHeight <= box.clientHeight)) e.preventDefault(); }, { passive: false });   // the page stays where it is behind the panel

const parts = [...document.querySelectorAll('main > section')], marks = [...document.querySelectorAll('#rail a')];
const pauseB = document.getElementById('pause');
let still = calm.matches;
const where = () => {
  const mid = innerHeight / 2; let s = 0;
  parts.forEach((p, i) => { const b = p.getBoundingClientRect(); if (b.top <= mid) s = i + clamp((mid - b.top) / b.height); });
  return s;
};
const spot = v => { const i = Math.min(parts.length - 1, Math.floor(v)), b = parts[i].getBoundingClientRect(); return scrollY + b.top + (v - i) * b.height - innerHeight / 2; };
const go = v => scrollTo({ top: v < 1 ? 0 : spot(v), behavior: still ? 'auto' : 'smooth' });
marks.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); go(STOPS.find(v => v >= i)); }));
document.querySelector('.down')?.addEventListener('click', e => { e.preventDefault(); go(STOPS[1]); });
let heading = 0, headingTill = 0;
addEventListener('keydown', e => {
  if (said.open) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
  const now = performance.now(), here = now < headingTill ? heading : where(), next = d > 0 ? STOPS.find(v => v > here + .03) : STOPS.findLast(v => v < here - .03);
  if (next === undefined) { if (d > 0) scrollTo({ top: spot(parts.length) + innerHeight / 2, behavior: still ? 'auto' : 'smooth' }); return; }
  heading = next; headingTill = now + 900; go(next);
});
const showPause = () => { pauseB.textContent = still ? 'Play motion' : 'Pause motion'; pauseB.setAttribute('aria-pressed', still); };
pauseB.addEventListener('click', () => { still = !still; showPause(); }); calm.addEventListener('change', () => { still = calm.matches; showPause(); }); showPause();

// the planets' music: off until it is asked for, and stopped by its own button or by pausing the motion
const musicB = document.getElementById('music'), tunes = engine && music(() => s, tallQ.matches);
const showMusic = () => { musicB.textContent = tunes?.on ? 'Stop music' : 'Play music'; };
musicB.addEventListener('click', () => { tunes.set(!tunes.on); showMusic(); });
pauseB.addEventListener('click', () => { if (still) { tunes?.set(false); showMusic(); } });

// a link ending in #at-450 opens the page at s = 4.50
const jump = () => { const m = /^#at-(\d+)$/.exec(location.hash); if (m) scrollTo(0, spot(m[1] / 100)); };
jump(); addEventListener('hashchange', jump);
// Each part's words come up out of the scene as they arrive and sink back into it as they leave, so that two parts never
// stand on the screen together and nothing slides under the pause button.
// On a tall screen the last lines of a part also wait until they have risen past the buttons at the foot of the screen.
const panels = parts.map(p => p.querySelector('.stick')), tails = panels.map(p => p.querySelector('.leaf') ? [...p.querySelectorAll('.leaf')].flatMap(l => [...l.children].slice(-2)) : [...p.querySelectorAll('.words > :not(.verse, #whispers)')].slice(-2)), end = document.querySelector('#last p');
const fade = () => {
  const h = innerHeight;
  parts.forEach((p, i) => { const b = p.getBoundingClientRect(), o = Math.min(i ? clamp((h * .56 - b.top) / (h * .4)) : 1, clamp(1 - (h - b.bottom) / (h * .42))); if (panels[i].o !== o) { panels[i].o = o; panels[i].style.opacity = o; panels[i].style.visibility = o ? '' : 'hidden'; } });
  const p = panels[cur];
  if (p) for (const t of tails[cur]) { const o = !engine || !tallQ.matches ? 1 : clamp((h - 46 - t.getBoundingClientRect().bottom) / 16); if (t.o !== o) { t.o = o; t.style.opacity = o === 1 ? '' : o; } }
  if (end) end.style.opacity = clamp((h * .6 - end.parentElement.getBoundingClientRect().top) / (h * .4));
};
// Verses that belong to a picture come and go with it, and so do the leaves of a part that has more than one to read.
const verses = [...document.querySelectorAll('.verse, .leaf')].map(el => ({ el, vis: appear(...el.dataset.at.split(' ').map(Number)) }));
const speak = s => { for (const v of verses) { const o = v.vis(s); if (v.o !== o) { v.o = o; v.el.style.opacity = o; if (v.el.className === 'leaf') v.el.style.pointerEvents = o > .5 ? '' : 'none'; } } };
let cur = -1;
const mark = s => { const i = Math.min(parts.length - 1, Math.floor(s)); if (i !== cur) { cur = i; marks.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } };

if (engine) {
  pauseB.hidden = false; musicB.hidden = !tunes; if (tunes) root.classList.add('sings'); engine.size(); addEventListener('resize', () => { engine.size(); dirty = true; });
  engine.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('live'); root.classList.add('flat'); dead = true; tunes?.set(false); });
  var dirty = true, dead = false, s = where(), time = 20, last = performance.now(), lastS = -1, slow = 0, count = 0;
  engine.frame(s, time); speak(s); root.classList.add('live');
  document.fonts?.ready.then(() => { engine.size(); dirty = true; });                // the words change height when their own letters arrive
  const tick = now => {
    if (dead) return; requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now; let goal = where();
    if (calm.matches && still) { goal = STILLS.reduce((a, b) => Math.abs(b - goal) < Math.abs(a - goal) ? b : a); s = goal; }
    else s += (goal - s) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - s) < .0004) s = goal;
    mark(where()); fade(); const turning = engine.turn(dt); if (!still) time += dt;
    if (still && !turning && !dirty && s === lastS) return;
    const box = parts[cur]?.querySelector('.words')?.getBoundingClientRect(); engine.setPanel(box);
    engine.frame(s, time); speak(s); lastS = s; dirty = false;
    // if a device can't keep up, draw fewer pixels
    if (raw < 200) { slow += raw > 26 ? 1 : 0; if (++count >= 60) { if (slow > 34) engine.slower(); slow = count = 0; } }
  };
  requestAnimationFrame(tick);
} else { pauseB.hidden = true; addEventListener('scroll', () => mark(where()), { passive: true }); mark(where()); }
