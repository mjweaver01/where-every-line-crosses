// The story, as keys. One value, s, runs from 0 to 12 as the page scrolls: part i is centred at s = i + 0.5.
// Everything that moves reads its value from a track of [s, value] keys.
// Colours are written as ordinary hex and turned into linear light here, because the scene is lit and
// blended in linear light and only turned back into screen colours at the very end (see post.js).

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
const toLinear = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
/** '#rrggbb', and how bright it is, as linear light */
export const lin = (h, k = 1) => [1, 3, 5].map(i => toLinear(parseInt(h.slice(i, i + 2), 16) / 255) * k);

export function track(keys) {
  keys = keys.map(([s, v, k]) => [s, typeof v === 'string' ? lin(v, k) : v]);
  return s => {
    if (s <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [s0, a] = keys[i - 1], [s1, b] = keys[i], t = ease((s - s0) / (s1 - s0));
      return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], t)) : lerp(a, b, t);
    }
    return keys[keys.length - 1][1];
  };
}
export const appear = (a, b, c, d) => track([[a, 0], [b, 1], [c, 1], [d, 0]]);

export const T = {
  // ---------- camera ----------
  cam: track([
    [0, [8.6, 3.2, 9.6]], [.5, [6.2, 2.6, 9.3]], [.72, [4.52, 2.2, 9.9]],
    [1.15, [-1.2, .5, 11.6]], [1.8, [1.6, .9, 11]],
    [2.12, [6.2, 4.2, 10.8]], [2.4, [3.9, 3, 8.3]], [2.64, [1.6, 12.4, 12.6]], [2.86, [3.6, 10.2, 13.6]],
    [3.2, [9, 5, 25]], [3.85, [-7, 2.6, 23]],
    [4.12, [-3.6, 1.8, 10.4]], [4.28, [1.2, 1.2, 9]], [4.46, [3.6, -.8, 10]], [4.63, [2.6, -5.4, 13.6]], [4.97, [-1.8, -4.8, 13.6]],
    [5.1, [-1.8, .5, 12.6]], [5.5, [1.8, .3, 12.6]], [5.7, [0, 0, 13.4]], [5.96, [0, 0, 13]], [6.12, [0, 0, 16]], [6.6, [0, 0, 15]], [6.95, [4.52, 3.6, 15]],
    [7.12, [2.2, -3.4, 11.2]], [7.48, [-1.8, -3.6, 11]], [7.6, [2.6, -1, 17.4]], [7.91, [-2.2, -1.4, 17.2]],
    [8.08, [-1.2, .5, 13]], [8.34, [1, .3, 12.4]], [8.46, [0, .2, 15.4]], [8.94, [0, .1, 14.6]],
    [9.12, [7, 3.5, 24]], [9.36, [1.2, -4.6, 27]], [9.8, [-.8, -6.2, 28.4]],
    [10.2, [-2.5, 1.4, 41]], [10.8, [2.5, 2.2, 40]],
    [11.02, [0, 1.2, 24]], [11.4, [7.2, 1.5, 11.6]], [11.68, [5.2, 1.5, 9.6]], [12, [4.2, .9, 11.4]]
  ]),
  aim: track([
    [6.95, [0, 0, 0]], [7.12, [0, -.4, 0]], [7.48, [0, -.4, 0]], [7.6, [0, 1.15, 0]], [7.91, [0, 1.15, 0]], [8.08, [0, 0, 0]], [9.12, [0, 0, 0]], [9.36, [0, -1.9, 0]], [9.8, [0, -1.9, 0]],
    [10.2, [0, -3.4, 0]], [10.8, [0, -3.4, 0]], [11.02, [0, -1.2, 0]], [11.35, [0, -.1, 0]]
  ]),
  // on a tall screen: how far above the middle, and how much further back
  lift: track([[2, .165], [2.35, .225], [2.75, .225], [3.1, .165], [5.9, .165], [8.3, .2], [8.95, .19], [9.2, .15], [10.1, .15], [11, .16]]),
  // on a tall screen the first picture, and on every screen those from the strand to the Name, are fitted into the free part of the screen
  fit: track([[.55, 1], [.8, 0], [4.02, 0], [4.14, 1], [8.93, 1], [8.99, 0]]),
  frame: track([[.8, [6.3, 7.2, .1, 1]], [2, [5.2, 2.7, 0, 0]], [4.5, [5.2, 2.7, 0, 0]], [4.64, [12, 3, .5, 0]], [4.96, [12, 3, .5, 0]], [5.08, [5.2, 3.7, -.12, 0]], [5.68, [5.2, 3.7, -.12, 0]], [5.8, [6.7, 3.2, 0, 0]], [5.96, [6.7, 3.2, 0, 0]], [6.12, [10.6, 0, 0, 0]], [6.7, [10.6, 0, 0, 0]],
    [7.1, [6.9, 0, 0, 1]], [7.48, [6.9, 0, 0, 1]], [7.6, [11.9, 0, 1.05, 0]], [7.91, [11.9, 0, 1.05, 0]], [8.08, [5.8, 5, .1, 0]], [8.34, [5.8, 5, .1, 0]], [8.44, [4.6, 8, 0, 1]]]),   // how high, how wide, where its middle is, and whether a verse needs room
  // on a wide screen: how far to the right
  shift: track([[9.95, .17], [10.2, .2], [10.8, .2], [11, .17]]),
  between: track([[2.96, 0], [3.2, 1], [9.9, 1], [10.15, 0]]),
  above: track([[.55, 1], [.8, 0], [2.96, 0], [3.2, 1], [9.9, 1], [10.15, 0]]),
  said: track([[9.02, 0], [9.12, 1], [9.7, 1], [9.82, 0]]),                          // while a verse stands over the picture
  wide: track([[9.95, 1], [10.2, 1.1], [10.8, 1.1], [11, 1]]),
  look: track([[9.1, 1], [9.4, .12], [10.85, .2], [11.3, 1]]),                       // how far a drag turns the view

  // ---------- sky and light ----------
  top: track([[.7, '#070d36'], [1.1, '#060c33'], [1.9, '#090a2c'], [2.7, '#060a2a'], [3.2, '#030618'], [3.9, '#04061c'], [4.2, '#070f3a'], [4.9, '#070f3a'], [5.2, '#0b0f3c'], [5.9, '#0b0f3c'], [6.2, '#120a33'], [7.1, '#0c0a34'], [7.95, '#0c0a34'], [8.15, '#0a0820'], [8.8, '#0a0a2c'], [9.1, '#0a1244'], [9.42, '#0a1a5a'], [10.5, '#0f2a74'], [10.84, '#2450a0'], [11.1, '#0c3f94'], [12, '#0d4298']]),
  bot: track([[.7, '#03041a'], [2.6, '#02031a'], [3.2, '#010210'], [4.2, '#04041c'], [5.2, '#05051f'], [6.2, '#07041e'], [7.9, '#05031a'], [8.15, '#0a0412'], [8.8, '#080420'], [9.1, '#0c0830'], [9.34, '#160c38'], [9.56, '#6e3050'], [10.5, '#86404e'], [10.84, '#d98f86'], [11.1, '#f0a070'], [12, '#f2a87a']]),
  glow: track([[.7, '#5a78ff'], [1.2, '#3f7bd8'], [2.1, '#7a6ab8'], [2.8, '#a07a68'], [3.1, '#2c4a9a'], [4.2, '#3f6ad8'], [5.2, '#7a8cff'], [6.2, '#7a55c0'], [7.1, '#6a50d0'], [7.95, '#6a50d0'], [8.15, '#c8521e'], [8.75, '#b06a40'], [9.1, '#7a86ff'], [9.42, '#ff9a4a'], [10.8, '#ffb060'], [11.1, '#ffc27a']]),
  glowAmt: track([[.7, .22], [1.3, .2], [2.2, .24], [2.8, .2], [3.2, .04], [4.2, .22], [5.2, .2], [6.2, .3], [7.1, .24], [8, .24], [8.8, .2], [9.2, .3], [9.45, 1]]),
  nebA: track([[.7, '#3d5cff'], [1.3, '#1f86c8'], [2.3, '#5a4a9a'], [3.3, '#3553d6'], [4.2, '#2f6ad0'], [5.2, '#4a5ae0'], [6.28, '#8a3fc0']]),
  nebB: track([[.7, '#8a4ae0'], [1.3, '#6a3ad0'], [2.3, '#8a5a7a'], [3.3, '#c0604a'], [4.2, '#7a4ad0'], [5.2, '#8a6ab0'], [6.28, '#b0407a']]),
  hush: track([[2.9, 0], [3.3, .85], [3.9, .85], [4.1, 0]]),                        // the centre stays dark while no whisper has arrived
  nebAmt: track([[.7, .22], [1.4, .36], [2.3, .26], [3, .72], [3.8, .72], [4.2, .34], [5.2, .30], [6.2, .42], [7.12, .24], [8, .24], [8.2, .16], [8.8, .24], [9.1, .3], [9.4, 0]]),
  stars: track([[2.9, .85], [3.2, 1], [9.2, .9], [9.5, .5], [10.8, .3], [11, 0]]),
  land: track([[9.34, 0], [9.58, 1]]),
  day: track([[10.84, 0], [11.12, 1]]),
  exposure: track([[9.1, 1], [9.45, .92], [10.8, .92], [11.1, .95]]),
  bloom: track([[.6, .36], [1.2, .36], [2.2, .36], [3.4, .55], [4.3, .42], [8.6, .5], [9.3, .5], [9.6, .34], [10.8, .34], [11.1, .36], [12, .34]]),
  rays: track([[.5, .12], [1, 0], [8.9, 0], [9.3, .5], [9.6, .9], [10.8, .6], [11.1, .1], [12, .06]]),       // shafts of light from the centre
  sun: track([[.6, .5], [1, .34], [1.9, .34], [2.2, .22], [2.46, .22], [2.62, .85], [2.86, .85], [3.05, 0], [5.76, 0], [5.88, .42], [6.14, .55], [7, .5], [7.12, .8], [7.88, .8], [7.98, 0], [8.965, 0], [9.01, .8], [9.06, .7], [9.36, 2.4], [9.54, .62], [10.84, .7], [11.04, .9], [11.4, .5], [12, .42]]),
  sunCol: track([[1.9, '#e8f0ff'], [2.2, '#ffe0a8'], [2.9, '#ffe0a8'], [5.8, '#ffe2b0'], [6.1, '#efe6ff'], [7.1, '#ffa060'], [7.95, '#ffa566'], [8.4, '#fff0e2'], [9.1, '#fff0e2'], [9.6, '#ffe2b8']]),

  // ---------- the pieces ----------
  nest: track([[.72, 1], [1.12, 0], [1.84, 0], [2.16, 1]]),                         // five solids: 0 in a ring, 1 inside one another
  solids: track([[2.44, 1], [2.6, 0]]),
  slip: track([[2.42, 0], [2.64, 1]]),                                              // planets leaving the spheres for ellipses
  cube: track([[2.44, 1], [2.6, 0], [10.86, 0], [11, 1]]),
  fold: track([[11.04, 0], [11.36, 1]]),
  gold: track([[3, 0], [10, 1]]),
  gates: track([[11.24, 0], [11.42, 1]]),
  clear: track([[11.4, 0], [11.74, 1]]),                                              // the walls clear, and the cross is seen in the midst
  orbits: track([[1.95, 0], [2.18, 1], [2.88, 1], [3.02, 0]]),
  bands: track([[5.97, 0], [6.12, 1], [7.93, 1], [8, 0]]),
  ten: track([[5.03, 0], [5.28, 1], [5.95, 1], [6.03, 0]]),                         // the ten lights of the Kabbalah tree
  meet: track([[5.6, 0], [5.72, 1], [6.1, 1], [6.2, 0]]),                           // the strand and the tree lie one over the other: the sides of the ladder are the outer columns, and its rungs are the paths across
  cloud: track([[7, 0], [7.1, 1], [7.48, 1], [7.58, .35], [7.9, .5], [8.0, 1], [8.13, 0]]),
  gather: track([[7.92, 0], [8.12, 1]]),                                            // the cloud of fire round the wheels draws together into the bush
  bush: track([[8.0, 0], [8.14, 1], [8.34, 1], [8.45, 0]]),
  bend: track([[6.68, 0], [7.02, 1]]),
  eyes: track([[6.98, 0], [7.09, 1]]),
  sink: track([[7.48, 0], [7.58, 1]]),                                                // the wheels have the picture to themselves, then go down under the throne
  throne: track([[7.5, 0], [7.59, 1], [7.9, 1], [7.96, 0]]),
  name: track([[8.36, 0], [8.48, 1]]),                                              // the four letters take light, one after another
  into: track([[8.68, 0], [8.8, .22], [8.92, .26], [9, 1]]),                                              // and the light behind them rises, and becomes the centre
  ring: track([[.5, .9], [.85, 0], [8.995, 0], [9.08, .8], [9.34, .9], [9.5, 0]]),        // the circle of light on the deep
  sea: track([[.5, 1], [.8, 0], [8.995, 0], [9.08, .8], [9.18, .7], [9.27, 0]]),    // and the dark water it is drawn on
  open: track([[9.21, 0], [9.32, .62], [9.38, .7], [9.48, 1]]),                                               // 0: the circle, and the lines on the water. 1: four arms that go past it
  ringSize: track([[1, .77], [9, 1.35], [9.2, 1.35], [9.34, 1.05]]),
  strand: track([[2.99, 0], [3.12, 1], [4.95, 1], [5.04, 0], [5.66, 0], [5.74, 1], [5.95, 1], [6.04, 0], [9, 0], [9.06, 1], [9.31, 1], [9.42, 0]]),
  untwist: track([[4.47, 0], [4.61, 1], [5.045, 1], [5.05, 0], [5.69, 0], [5.82, 1]]),                                           // 0: the strand of life. 1: Jacob's ladder
  lights: track([[4.6, 0], [4.7, 1], [4.93, 1], [5, 0], [5.8, 0], [5.87, .55], [5.94, .55], [6, 0], [9.06, 0], [9.14, 1], [9.36, 1], [9.5, 0]]),                        // going up and coming down on it
  threads: track([[.5, .14], [.85, 0], [2.94, 0], [3.2, .9], [3.84, .9], [4, 0], [8.7, 0], [8.84, .22], [9.12, .3], [9.34, .6], [9.48, .3], [9.58, 0]]),
  reach: track([[.8, 1.7], [.9, .1], [2.95, .1], [3.4, .62], [3.9, .66], [8.6, .3], [8.95, .5], [9.3, 1.7]]),
  drawn: track([[9.05, 0], [9.36, 1]]),
  body: track([[9.32, 0], [9.42, 1]]),                                              // the wooden cross
  slim: track([[9.36, .5], [9.54, .27]]),
  dusk: track([[9.38, 0], [9.56, 1], [11, 1], [11.3, 0]]),                            // 0: a cross of light. 1: a cross of wood
  shrink: track([[10.98, 1], [11.32, .2]]),
  arms: track([[9.3, 0], [9.46, 1], [10.1, .55], [10.8, .5], [10.98, 0]]),
  floor: track([[10.98, 0], [11.36, 1]]),                                             // the ground rises to meet the city as it folds
  hands: track([[10.02, 0], [10.24, 1], [10.8, 1], [10.95, 0]]),
  parts: track([[.72, 0], [1.1, 1], [1.8, 1], [2.14, 2], [2.86, 2], [3.16, 3], [5.9, 3], [6.16, 4], [8, 4], [9.34, 5], [9.86, 5], [10.24, 6], [10.84, 6], [11.3, 7]]),
  partA: track([[.6, .9], [1.1, .6], [2.2, .8], [3.3, .9], [4.2, .55], [5.8, .5], [6.28, .9], [9.3, .9], [9.6, .6], [10.4, .8], [10.9, .6], [11.2, .45]]),
  partCol: track([[.7, '#b8c8ff'], [1.6, '#cfe0ff'], [2.3, '#ffdcae'], [3.2, '#c8d6ff'], [5.8, '#d8dcff'], [6.9, '#ffa870'], [8.7, '#ffa266'], [9.2, '#ffe3dc'], [9.6, '#ffd09a'], [11.1, '#ffedc4']])
};
// where the still pictures stand for people who have asked for less motion
export const STILLS = [.5, 1.5, 2.36, 2.74, 3.5, 4.28, 4.78, 5.3, 5.54, 5.86, 6.45, 7.28, 7.76, 8.22, 8.56, 8.84, 9.2, 9.345, 9.62, 10.5, 11.78];
// where the links and the arrow keys stop: an idea with several pictures gets a stop for each
export const STOPS = [.33, 1.5, 2.36, 2.76, 3.5, 4.28, 4.78, 5.3, 5.54, 5.86, 6.45, 7.28, 7.76, 8.22, 8.56, 8.84, 9.2, 9.345, 9.62, 10.5, 11.78];
