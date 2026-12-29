// The music. It begins warm and easy: slow chords, and a soft harp. Among the planets the harp plays three of the tunes that
// Kepler wrote down for them in Harmonices Mundi (1619), book V, chapter 6. Then all six come in one after another, each at
// its own pace, and the further the page goes the less they agree. At the cross they settle on C, E and G, the notes in
// which, in Kepler's chapter 7, all six can sound together, and from there on the music is at rest.
// The browser makes the sound; there is no recording. The notes of the tunes are Kepler's. The octaves, the speeds, the
// chords under them and the way they come and go are ours.
import { clamp, track } from './story.js';

const STEP = { C: 1, D: 9 / 8, E: 5 / 4, F: 4 / 3, G: 3 / 2, Ab: 8 / 5, A: 5 / 3, Bb: 16 / 9, B: 15 / 8 };           // pure intervals
const hz = n => STEP[n.slice(0, -1)] * 2 ** (n.at(-1) - 4) * 261.333, list = t => t.split(' ');

// pad: the notes that are held. harp: the notes the harp may choose from; none of them rubs against the pad
const CHORD = {
  C: { pad: list('C3 G3 C4 E4 G4'), harp: list('G4 C5 D5 E5 G5') },
  F: { pad: list('F3 C4 G4 A4'), harp: list('A4 C5 G5 A5') },
  G: { pad: list('G3 D4 G4 B4'), harp: list('G4 B4 D5 G5') },
  // on the way to the cross the chords are left open, without a third, and it is the tunes that colour them
  openC: { soft: .6, pad: list('C3 G3 D4 G4'), harp: list('C5 D5 G5') },
  openF: { soft: .6, pad: list('F3 C4 G4'), harp: list('C5 G5') },               // over this one the Earth's half step, G to A flat, is a warm minor third and not a cold clash
  openG: { soft: .6, pad: list('G3 C4 D4'), harp: list('D5 G5') },
  wait: { pad: list('G3 D4 G4 C5'), harp: list('D5 G5') },
  rest: { pad: list('C3 G3 C4 E4 G4 C5'), harp: list('C5 E5 G5') }
};
// Kepler's tunes for Saturn, Mars and Mercury, note for note; Saturn's and Mars's are raised to where the harp is. The pad
// keeps to the notes that none of the tune's own notes rub against
const TUNE = {
  G: { notes: list('G4 A4 B4 A4 G4'), beat: 1.25, pad: list('G3 D4 G4') },
  F: { notes: list('F4 G4 A4 Bb4 C5 Bb4 A4 G4 F4'), beat: .82, pad: list('F3 C4') },
  C: { notes: list('C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 C5 G4 E4 C4'), beat: .56, pad: list('C3 G3 C4') }
};
// The six on the way to the cross: how fast each one goes, how loud, how much of it is heard along the page, and the note it settles on
const SIX = [
  { notes: list('G3 A3 B3 A3'), beat: 4.6, loud: .125, heard: [[3, 0], [3.4, .7], [9, 1]], home: 'G3' },                    // Saturn, an octave up
  { notes: list('E5'), beat: 4.9, loud: .05, heard: [[3.3, 0], [3.8, .7], [9, 1]], home: 'E5' },                           // Venus
  { notes: TUNE.C.notes, beat: .74, loud: .085, heard: [[4.1, 0], [4.6, .6], [9, 1]], home: 'C5', harp: true },            // Mercury
  { notes: list('G4 A4 Bb4 A4'), beat: 3.7, loud: .12, heard: [[5.1, 0], [5.6, .6], [9, 1]], home: 'C4' },                 // Jupiter, two octaves up
  { notes: TUNE.F.notes.slice(0, -1), beat: 1.55, loud: .10, heard: [[6, 0], [6.6, .6], [9, 1]], home: 'G4', harp: true },  // Mars, an octave up
  { notes: list('G4 Ab4 G4'), beat: 2.5, loud: .105, heard: [[6.9, 0], [7.3, .7], [9, 1]], home: 'G4', over: 'openF' }       // the Earth
].map(p => ({ ...p, heard: track(p.heard) }));
const CROSS = 9.05;
/** which chords go round at the place s on the page, how many notes the harp plays, and whether it plays the planets' tunes */
const mood = s => s < 1.9 ? { round: ['C', 'F', 'C', 'G'], harp: .55 } : s < 3 ? { round: ['G', 'F', 'C'], harp: 0, tunes: true }
  : s < 4 ? { round: ['C', 'F'], harp: .45 } : s < 8.72 ? { round: ['openC', 'openF', 'openG', 'openF'], harp: .3 } : s < CROSS ? { round: ['wait'], harp: .3 } : { round: ['rest'], harp: .55 };
const LAST = 10.5, GAP = .9;                                          // seconds a chord is held, and how long its strange notes have to die away before the next chord's come in

// The whole instrument in one audio context. plan(now, s) writes the notes for the next moment, for the place s on the page.
export function choir(ctx, small) {
  const all = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), soft = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor();
  const rate = ctx.sampleRate, len = Math.floor(rate * (small ? 2.6 : 4.2)), room = ctx.createBuffer(2, len, rate);   // a wide, dark room, made of fading noise
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let a = 0, b = 0; for (let i = 0; i < len; i++) { const k = i / len, w = .30 - .25 * k; a += ((Math.random() * 2 - 1) - a) * w; b += (a - b) * w; d[i] = b * (1 - k) ** 2.4 * Math.min(1, i / (rate * .03)); } }
  hall.buffer = room; all.gain.value = 0; dry.gain.value = .8; wet.gain.value = .9; soft.type = 'lowpass'; soft.frequency.value = 4200; soft.Q.value = .3; limit.threshold.value = -16; limit.ratio.value = 3; limit.attack.value = .02; limit.release.value = .5;
  dry.connect(soft); hall.connect(wet); wet.connect(soft); soft.connect(all); all.connect(limit); limit.connect(ctx.destination);

  const held = new Map();                                                // the notes of the pad that are sounding
  const six = SIX.map(p => ({ p, next: 0, i: 0 })); let home = false, seed = 11, next = 0, turn = -1, was = '', pluck = 0, step = 0, chord = null; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const voice = (at, parts, pan, out) => { const p = ctx.createStereoPanner(); p.pan.value = pan; for (const [type, f, cents, g] of parts) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; v.gain.value = g; o.connect(v); v.connect(out); o.start(at); out.stops.push(o); } out.connect(p); p.connect(dry); p.connect(hall); };
  const hold = (n, at, i, count, soft) => {
    const f = hz(n), g = ctx.createGain(), loud = .102 * (5 / count) ** .3 * soft * Math.min(1, (330 / f) ** .5); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(loud, at, 1.5);
    voice(at, [['sine', f, -2.5, .62], ['sine', f, 2.5, .62], ['triangle', f, 0, .20], ['sine', f * 2, 1, .17], ['sine', f * 3, -1, .05]], (i % 2 ? 1 : -1) * (.12 + .09 * i), g); held.set(n, g);
  };
  const letGo = (n, at) => { const g = held.get(n); held.delete(n); g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, .5); for (const o of g.stops) o.stop(at + 5); };
  const sing = (n, at, long, loud) => {                                  // a note that swells and fades, for the slow tunes
    const f = hz(n), g = ctx.createGain(), up = Math.min(.7, long * .3); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(loud, at, up * .5); g.gain.setTargetAtTime(0, at + long * .72, long * .16);
    voice(at, [['sine', f, -3, .5], ['sine', f, 3, .5], ['triangle', f, 0, .22], ['sine', f * 2, 0, .16], ['sine', f * 3, 0, .05]], (rnd() - .5) * .9, g); for (const o of g.stops) o.stop(at + long * 2);
  };
  const touch = (n, at, loud, ring) => {                                 // one string of the harp
    const f = hz(n), g = ctx.createGain(); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .022); g.gain.setTargetAtTime(0, at + .03, ring);
    voice(at, [['sine', f, 0, .8], ['triangle', f, 2, .2], ['sine', f * 2, 0, .24], ['sine', f * 3, 0, .09], ['sine', f * 4, 0, .035]], (rnd() - .5) * .7, g); for (const o of g.stops) o.stop(at + ring * 8);
  };
  return {
    all,
    /** forget what was planned, so that the music begins afresh */
    clear(now) { for (const n of [...held.keys()]) letGo(n, now); next = 0; chord = null; home = false; },
    plan(now, s) {
      const m = mood(s), key = m.round.join();
      if (key !== was) { was = key; turn = -1; next = Math.min(next, Math.max(now, s >= CROSS ? now + .25 : next - LAST + 3)); }            // the page has moved on: do not wait for the end of a long chord
      if (now + .3 >= next) {
        const at = Math.max(now, next), name = m.round[turn = (turn + 1) % m.round.length], to = m.tunes ? { ...CHORD[name], pad: TUNE[name].pad } : CHORD[name], first = !held.size;
        for (const n of [...held.keys()]) if (!to.pad.includes(n)) letGo(n, at);
        to.pad.forEach((n, i) => { if (!held.has(n)) hold(n, at + (first ? .02 : GAP) + i * .22, i, to.pad.length, to.soft || 1); });
        chord = { ...to, name, from: at + (first ? 1.2 : GAP + .6), till: at + LAST - .4, tune: m.tunes && TUNE[name] }; next = at + LAST; pluck = chord.from; step = 0;
        for (const v of six) if (v.p.over === name) { v.next = at + GAP + 1; v.i = 0; }
      }
      // the six, each at its own pace; at the cross they come home, one just after another
      if (s < CROSS) { home = false; for (const v of six) {
        const { notes, beat, over, harp } = v.p, loud = v.p.loud * v.p.heard(s); if (loud < .004) { v.next = now + rnd() * beat; v.i = 0; continue; }
        if (over && (chord?.name !== over || v.i >= notes.length)) continue;
        while (v.next < now + .3 && !(over && v.i >= notes.length)) { if (v.next >= now - .05) (harp ? touch(notes[v.i % notes.length], v.next, loud, .55) : sing(notes[v.i % notes.length], v.next, beat, loud)); v.next = Math.max(v.next, now - beat) + beat; if (++v.i % notes.length === 0) v.next += beat * (harp ? 3 : .5); }
      } } else if (!home) { home = true; six.forEach((v, i) => { sing(v.p.home, now + .5 + i * .16, 9, v.p.loud * .55); v.next = 0; }); 'C4 E4 G4 C5 E5 G5'.split(' ').forEach((n, i) => touch(n, now + .45 + i * .19, .085, 1.5)); }
      while (chord && pluck < now + .3) {
        const t = chord.tune; if (pluck > chord.till - (t ? 0 : .8)) break;
        if (t) { if (step >= t.notes.length) break; if (pluck >= now) touch(t.notes[step], pluck, .095, .3); step++; pluck += t.beat; }
        else { if (pluck >= now && rnd() < m.harp) touch(chord.harp[Math.floor(rnd() * chord.harp.length)], pluck, .055 + .05 * rnd(), 1.1); pluck += [.9, .9, 1.35, 1.8][Math.floor(rnd() * 4)]; }
      }
    }
  };
}

// Off until someone turns it on; silent whenever the page is out of sight.
export function music(place, small) {
  const Kind = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Kind) return null;
  let ctx, band, timer = 0, rest = 0, on = false;
  const beat = () => { if (ctx.state === 'running') band.plan(ctx.currentTime + .05, clamp(place(), 0, 12)); };
  const volume = (v, t) => { band.all.gain.cancelScheduledValues(ctx.currentTime); band.all.gain.setTargetAtTime(v, ctx.currentTime, t); };
  document.addEventListener('visibilitychange', () => { if (on) document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    get on() { return on; },
    set(want) {
      if (want === on) return; on = want; clearTimeout(rest);
      if (on) { if (!ctx) { ctx = new Kind(); band = choir(ctx, small); } ctx.resume(); beat(); volume(.62, 1.2); timer = setInterval(beat, 100); }
      else { clearInterval(timer); volume(0, .35); rest = setTimeout(() => ctx.suspend(), 2200); }
    },
  };
}
