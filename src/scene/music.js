// The planets' music. Kepler gives every planet a tune of its own in Harmonices Mundi (1619), book V, chapter 6, and in
// chapter 7 a chord in which all six agree. The browser makes the sound; there is no recording. The speeds, the voices and
// how they come in as the page moves are our own arrangement.
import { clamp, track } from './story.js';

const STEP = { C: 1, D: 9 / 8, E: 5 / 4, F: 4 / 3, G: 3 / 2, Ab: 8 / 5, A: 5 / 3, Bb: 9 / 5, B: 15 / 8 };  // pure intervals, as Kepler reckons them
const hz = n => STEP[n.slice(0, -1)] * 2 ** (n.at(-1) - 4) * 261.333, up = 'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 C5 G4 E4'.split(' ');
// each planet: its tune, its notes in the last chord, seconds to a note, how loud, where from left to right, when it reaches the chord, and how much of it is heard along the page
const PLANETS = [
  // under the Earth alone, Saturn only holds its lowest note
  { tune: 'G2 A2 B2 A2', last: 'G2', alone: 'G2', beat: 5.2, loud: .30, pan: -.45, joins: 9.1, heard: [[0, .75], [3, .75], [3.3, .55], [8.6, .6], [9, 1]] },            // Saturn
  { tune: 'G2 A2 Bb2 A2', last: 'C3', beat: 3.9, loud: .27, pan: .4, joins: 9.15, heard: [[1.6, 0], [2.1, 1], [2.9, 1], [3.2, 0], [8.5, 0], [9, 1]] },    // Jupiter
  { tune: 'F3 G3 A3 Bb3 C4 Bb3 A3 G3', last: 'G3', beat: 1.55, loud: .17, pan: -.2, joins: 9.2, heard: [[1.9, 0], [2.25, 1], [2.9, 1], [3.2, 0], [8.3, 0], [8.9, 1]] }, // Mars
  { tune: 'G4 Ab4', last: 'G4', beat: 2.6, loud: .13, pan: 0, joins: 9.25, heard: [[0, .9], [3, .9], [3.3, .7], [9, 1]] },                               // Earth
  { tune: 'E5', last: 'E5', beat: 4.4, loud: .085, pan: .25, joins: 9.3, heard: [[1.75, 0], [2.2, 1], [2.9, 1], [3.2, .25], [8.4, .25], [9, 1]] },         // Venus
  { tune: up.join(' '), last: 'G4 C5 E5 C5', beat: .46, loud: .075, pan: -.3, joins: 9.35, heard: [[2, 0], [2.4, 1], [2.9, 1], [3.15, 0], [8.5, 0], [9, .9]] }, // Mercury
].map(p => ({ ...p, tune: p.tune.split(' ').map(hz), last: p.last.split(' ').map(hz), alone: p.alone?.split(' ').map(hz), heard: track(p.heard) }));
const whole = track([[9.05, .8], [9.6, 1], [11.4, .9], [12, .6]]);

// All six voices in one audio context. plan(now, s) writes the notes for the next moment, for the place s on the page.
export function choir(ctx, small) {
  const all = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), limit = ctx.createDynamicsCompressor();
  const rate = ctx.sampleRate, len = Math.floor(rate * (small ? 2.2 : 3.6)), room = ctx.createBuffer(2, len, rate);   // a stone room, made of fading noise
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let soft = 0; for (let i = 0; i < len; i++) { const k = i / len; soft += ((Math.random() * 2 - 1) - soft) * (.55 - .5 * k); d[i] = soft * (1 - k) ** 2.6 * Math.min(1, i / (rate * .012)); } }
  hall.buffer = room; all.gain.value = 0; dry.gain.value = .75; wet.gain.value = .55; limit.threshold.value = -12; limit.ratio.value = 8; limit.release.value = .4;
  dry.connect(all); hall.connect(wet); wet.connect(all); all.connect(limit); limit.connect(ctx.destination);
  const voices = PLANETS.map(p => {
    const level = ctx.createGain(), swell = ctx.createGain(), tone = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), f = p.tune[0]; level.gain.value = 0; swell.gain.value = .3; tone.type = 'lowpass'; tone.frequency.value = 500 + f * 2.2; tone.Q.value = .3; pan.pan.value = p.pan;
    const pipes = [['triangle', 1, -3, .6], ['triangle', 1, 3, .6], ['sine', 2, 1, f < 200 ? .42 : .12]].map(([type, times, cents, g]) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.detune.value = cents; o.frequency.value = f * times; v.gain.value = g; o.connect(v); v.connect(swell); o.start(); return [o.frequency, times]; });
    swell.connect(tone); tone.connect(level); level.connect(pan); pan.connect(dry); pan.connect(hall);
    return { p, level, swell, pipes, next: 0, i: 0, was: -1, list: null };
  });
  return {
    all,
    plan(now, s) {
      for (const v of voices) {
        const { p } = v, loud = p.loud * p.heard(s) * whole(s); if (Math.abs(loud - v.was) > .002) { v.was = loud; v.level.gain.setTargetAtTime(loud, now, .7); }
        const home = s >= p.joins, list = home ? p.last : p.alone && (s < 1.8 || s > 3.1) ? p.alone : p.tune; if (list !== v.list) { v.list = list; v.i = 0; v.next = Math.min(v.next, now + .1); }    // it goes to its place in the chord, or takes up its tune again
        if (v.next < now) v.next = now;
        while (v.next < now + .3) {
          const f = list[v.i++ % list.length], beat = home ? 4.5 + p.beat * .6 : p.beat, slide = home ? .22 : Math.min(.09, beat * .05);
          for (const [freq, times] of v.pipes) freq.setTargetAtTime(f * times, v.next, slide);
          v.swell.gain.setTargetAtTime(1, v.next, beat * .13); v.swell.gain.setTargetAtTime(home ? .62 : .4, v.next + beat * .5, beat * .22); v.next += beat;
        }
      }
    },
  };
}

// Off until someone turns it on; silent whenever the page is out of sight.
export function music(place, small) {
  const Kind = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Kind) return null;
  let ctx, six, timer = 0, rest = 0, on = false;
  const beat = () => { if (ctx.state === 'running') six.plan(ctx.currentTime + .05, clamp(place(), 0, 12)); };
  const volume = (v, t) => { six.all.gain.cancelScheduledValues(ctx.currentTime); six.all.gain.setTargetAtTime(v, ctx.currentTime, t); };
  document.addEventListener('visibilitychange', () => { if (on) document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    get on() { return on; },
    set(want) {
      if (want === on) return; on = want; clearTimeout(rest);
      if (on) { if (!ctx) { ctx = new Kind(); six = choir(ctx, small); } ctx.resume(); beat(); volume(1.4, .9); timer = setInterval(beat, 100); }
      else { clearInterval(timer); volume(0, .16); rest = setTimeout(() => ctx.suspend(), 1200); }
    },
  };
}
