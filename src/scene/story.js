// The story, as keys. One value, s, runs from 0 to 8 as the page scrolls: part i is centred at s = i + 0.5.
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
    [4.08, [0, 0, 16]], [4.18, [0, 0, 15]], [4.27, [4.52, 3.6, 15]], [4.4, [2.2, -3.4, 11.2]], [4.51, [-1.8, -3.6, 11]], [4.61, [2.6, -1, 17.4]], [4.75, [-2.2, -1.4, 17.2]], [4.83, [0, .2, 15.4]], [4.94, [0, .1, 14.6]],
    [5.12, [7, 3.5, 24]], [5.36, [1.2, -4.6, 27]], [5.8, [-.8, -6.2, 28.4]],
    [6.2, [-2.5, 1.4, 41]], [6.8, [2.5, 2.2, 40]],
    [7.02, [0, 1.2, 24]], [7.4, [7.2, 1.5, 11.6]], [7.68, [5.2, 1.5, 9.6]], [8, [4.2, .9, 11.4]]
  ]),
  aim: track([
    [4.27, [0, 0, 0]], [4.4, [0, -.4, 0]], [4.51, [0, -.4, 0]], [4.61, [0, 1.15, 0]], [4.75, [0, 1.15, 0]], [4.83, [0, 0, 0]], [5.12, [0, 0, 0]], [5.36, [0, -1.9, 0]], [5.8, [0, -1.9, 0]],
    [6.2, [0, -3.4, 0]], [6.8, [0, -3.4, 0]], [7.02, [0, -1.2, 0]], [7.35, [0, -.1, 0]]
  ]),
  // on a tall screen: how far above the middle, and how much further back
  lift: track([[2, .165], [2.35, .225], [2.75, .225], [3.1, .165], [3.9, .165], [4.3, .2], [4.83, .2], [4.95, .19], [5.2, .15], [6.1, .15], [7, .16]]),
  // the wheels, then the throne over them, are fitted into the free part of the screen
  fit: track([[4.28, 0], [4.38, 1], [4.75, 1], [4.83, 0]]),
  frame: track([[4.5, [6.9, 0, 1]], [4.6, [11.9, 1.05, 0]]]),                       // how high, where its middle is, and whether a verse needs room
  // on a wide screen: how far to the right
  shift: track([[5.95, .17], [6.2, .2], [6.8, .2], [7, .17]]),
  between: track([[2.96, 0], [3.2, 1], [5.9, 1], [6.15, 0]]),
  above: track([[2.96, 0], [3.2, 1], [3.84, 1], [4.1, 0], [4.28, 0], [4.38, 1], [4.75, 1], [4.83, 0], [4.98, 0], [5.14, 1], [5.9, 1], [6.15, 0]]),
  said: track([[5.02, 0], [5.12, 1], [5.7, 1], [5.82, 0]]),                          // while a verse stands over the picture
  wide: track([[5.95, 1], [6.2, 1.1], [6.8, 1.1], [7, 1]]),
  look: track([[5.1, 1], [5.4, .12], [6.85, .2], [7.3, 1]]),                       // how far a drag turns the view

  // ---------- sky and light ----------
  top: track([[.7, '#070d36'], [1.1, '#060c33'], [1.9, '#090a2c'], [2.7, '#060a2a'], [3.2, '#030618'], [3.9, '#04061c'], [4.2, '#120a33'], [4.38, '#0c0a34'], [4.76, '#0c0a34'], [5.1, '#0a1244'], [5.42, '#0a1a5a'], [6.5, '#0f2a74'], [6.84, '#2450a0'], [7.1, '#0c3f94'], [8, '#0d4298']]),
  bot: track([[.7, '#03041a'], [2.6, '#02031a'], [3.2, '#010210'], [4.2, '#07041e'], [4.76, '#05031a'], [5.1, '#0c0830'], [5.34, '#160c38'], [5.56, '#6e3050'], [6.5, '#86404e'], [6.84, '#d98f86'], [7.1, '#f0a070'], [8, '#f2a87a']]),
  glow: track([[.7, '#5a78ff'], [1.2, '#3f7bd8'], [2.1, '#7a6ab8'], [2.8, '#a07a68'], [3.1, '#2c4a9a'], [4.2, '#7a55c0'], [4.38, '#6a50d0'], [4.76, '#6a50d0'], [5.1, '#7a86ff'], [5.42, '#ff9a4a'], [6.8, '#ffb060'], [7.1, '#ffc27a']]),
  glowAmt: track([[.7, .22], [1.3, .2], [2.2, .24], [2.8, .2], [3.2, .04], [4.2, .3], [4.36, .24], [4.76, .24], [5.2, .3], [5.45, 1]]),
  nebA: track([[.7, '#3d5cff'], [1.3, '#1f86c8'], [2.3, '#5a4a9a'], [3.3, '#3553d6'], [4.28, '#8a3fc0']]),
  nebB: track([[.7, '#8a4ae0'], [1.3, '#6a3ad0'], [2.3, '#8a5a7a'], [3.3, '#c0604a'], [4.28, '#b0407a']]),
  hush: track([[2.9, 0], [3.3, .85], [3.9, .85], [4.1, 0]]),                        // the centre stays dark while no whisper has arrived
  nebAmt: track([[.7, .22], [1.4, .36], [2.3, .26], [3, .72], [3.8, .72], [4.2, .42], [4.52, .24], [5.1, .3], [5.4, 0]]),
  stars: track([[2.9, .85], [3.2, 1], [5.2, .9], [5.5, .5], [6.8, .3], [7, 0]]),
  land: track([[5.34, 0], [5.58, 1]]),
  day: track([[6.84, 0], [7.12, 1]]),
  exposure: track([[5.1, 1], [5.45, .92], [6.8, .92], [7.1, .95]]),
  bloom: track([[.6, .36], [1.2, .36], [2.2, .36], [3.4, .55], [4.6, .5], [5.3, .5], [5.6, .34], [6.8, .34], [7.1, .36], [8, .34]]),
  rays: track([[.5, .12], [1, 0], [4.9, 0], [5.3, .5], [5.6, .9], [6.8, .6], [7.1, .1], [8, .06]]),       // shafts of light from the centre
  sun: track([[.6, .5], [1, .34], [1.9, .34], [2.2, .22], [2.46, .22], [2.62, .85], [2.86, .85], [3.05, 0], [4.02, 0], [4.14, .55], [4.29, .5], [4.4, .8], [4.75, .8], [4.8, 0], [4.965, 0], [5.01, .8], [5.06, .7], [5.36, 2.4], [5.54, .62], [6.84, .7], [7.04, .9], [7.4, .5], [8, .42]]),
  sunCol: track([[1.9, '#e8f0ff'], [2.2, '#ffe0a8'], [2.9, '#ffe0a8'], [4.1, '#efe6ff'], [4.4, '#ffa060'], [4.76, '#ffa566'], [5.1, '#fff0e2'], [5.6, '#ffe2b8']]),

  // ---------- the pieces ----------
  nest: track([[.72, 1], [1.12, 0], [1.84, 0], [2.16, 1]]),                         // five solids: 0 in a ring, 1 inside one another
  solids: track([[2.44, 1], [2.6, 0]]),
  slip: track([[2.42, 0], [2.64, 1]]),                                              // planets leaving the spheres for ellipses
  cube: track([[2.44, 1], [2.6, 0], [6.86, 0], [7, 1]]),
  fold: track([[7.04, 0], [7.36, 1]]),
  gold: track([[3, 0], [6, 1]]),
  gates: track([[7.24, 0], [7.42, 1]]),
  clear: track([[7.4, 0], [7.74, 1]]),                                              // the walls clear, and the cross is seen in the midst
  orbits: track([[.55, .55], [.8, 0], [1.95, 0], [2.18, 1], [2.88, 1], [3.02, 0]]),
  bands: track([[3.96, 0], [4.1, 1], [4.755, 1], [4.8, 0]]),
  bend: track([[4.167, 0], [4.3, 1]]),
  eyes: track([[4.285, 0], [4.375, 1]]),
  sink: track([[4.5, 0], [4.6, 1]]),                                                // the wheels have the picture to themselves, then go down under the throne
  throne: track([[4.525, 0], [4.605, 1], [4.75, 1], [4.795, 0]]),
  name: track([[4.795, 0], [4.875, 1]]),                                              // the four letters take light, one after another
  into: track([[4.935, 0], [5, 1]]),                                              // and the light behind them rises, and becomes the centre
  ring: track([[.5, .9], [.85, 0], [4.995, 0], [5.08, .8], [5.34, .9], [5.5, 0]]),        // the ring of light
  open: track([[5.2, 0], [5.42, 1]]),                                               // 0: every line closes. 1: four arms that do not
  ringSize: track([[1, .84], [5, 1.5]]),
  strand: track([[2.99, 0], [3.12, 1], [3.86, 1], [4, 0], [5, 0], [5.06, 1], [5.31, 1], [5.42, 0]]),
  untwist: track([[5.07, 0], [5.17, 1]]),                                           // 0: the strand of life. 1: Jacob's ladder
  lights: track([[5.1, 0], [5.18, 1], [5.36, 1], [5.5, 0]]),                        // going up and coming down on it
  threads: track([[.5, .14], [.85, 0], [2.94, 0], [3.2, .9], [3.84, .9], [4, 0], [4.96, 0], [5.12, .3], [5.34, .6], [5.48, .3], [5.58, 0]]),
  reach: track([[.8, 1.7], [.9, .1], [2.95, .1], [3.4, .62], [3.9, .66], [4.95, .5], [5.3, 1.7]]),
  gather: track([[5.05, 0], [5.36, 1]]),
  body: track([[5.32, 0], [5.42, 1]]),                                              // the wooden cross
  slim: track([[5.36, .5], [5.54, .27]]),
  dusk: track([[5.38, 0], [5.56, 1], [7, 1], [7.3, 0]]),                            // 0: a cross of light. 1: a cross of wood
  shrink: track([[6.98, 1], [7.32, .2]]),
  arms: track([[5.3, 0], [5.46, 1], [6.1, .55], [6.8, .5], [6.98, 0]]),
  floor: track([[6.98, 0], [7.36, 1]]),                                             // the ground rises to meet the city as it folds
  hands: track([[6.02, 0], [6.24, 1], [6.8, 1], [6.95, 0]]),
  parts: track([[.72, 0], [1.1, 1], [1.8, 1], [2.14, 2], [2.86, 2], [3.16, 3], [3.86, 3], [4.16, 4], [4.76, 4], [5.34, 5], [5.86, 5], [6.24, 6], [6.84, 6], [7.3, 7]]),
  partA: track([[.6, .9], [1.1, .6], [2.2, .8], [3.3, .9], [4.28, .9], [5.3, .9], [5.6, .6], [6.4, .8], [6.9, .6], [7.2, .45]]),
  partCol: track([[.7, '#b8c8ff'], [1.6, '#cfe0ff'], [2.3, '#ffdcae'], [3.2, '#c8d6ff'], [4.3, '#ffa870'], [4.76, '#ffa266'], [5.2, '#ffe3dc'], [5.6, '#ffd09a'], [7.1, '#ffedc4']])
};
// where the still pictures stand for people who have asked for less motion
export const STILLS = [.5, 1.5, 2.36, 2.74, 3.42, 3.72, 4.15, 4.45, 4.68, 4.89, 5.2, 5.62, 6.5, 7.78];
// where the links and the arrow keys stop: an idea with several pictures gets a stop for each
export const STOPS = [.33, 1.5, 2.36, 2.76, 3.42, 3.72, 4.14, 4.45, 4.68, 4.89, 5.2, 5.62, 6.5, 7.78];
