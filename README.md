# Where every line crosses

A scroll-through 3D presentation of the homily [Where Every Line Crosses](https://github.com/mjweaver01/digi-twin/blob/master/Homilies/2026-12-28-where-every-line-crosses.md), in twelve parts, drawn with [three.js](https://threejs.org).

## Look at it

`index.html` is the whole site in one file: open it in a browser, or run `npm start` and open the address it prints. Only the two fonts come from the web. Without WebGL the page shows still pictures instead.

A paragraph with the class `verse` belongs to a picture: its `data-at` says when it comes and goes along s. A `leaf` works the same way for the words of a part that has more than one thing to say.

A link that ends in `#at-562` opens the page at s = 5.62 (see `story.js` below).

## Change it

- `src/index.src.html`: the words, layout and styles
- `src/scene/story.js`: every movement, colour and light, as keys along the scroll. Start here
- `src/scene/`: the scene
  - `main.js` ties it to the page: scroll, keys, pause, reduced motion
  - `engine.js` puts the pieces together and draws a frame
  - `kit.js` and `glsl.js` hold what the pieces share: the lines of light, the surrounding light, the shading
  - `deep.js` (the circle of light on dark water, from Proverbs 8:27, and the four arms laid across it at the cross), `crystals.js` (the five solids), `orrery.js` (Kepler), `vision.js` (Plato's X, the wheels, the throne), `strand.js` (the strand of DNA, which unwinds into Jacob's ladder), `cross.js`, `land.js` (sky, hill, grass, sea), `people.js`, `city.js`, `sefirot.js` (the tree of the Kabbalah), `name.js` (the four letters of the Name), `bush.js` (the bush that burns), `music.js` (Kepler's six planet tunes, which drift apart and settle at the cross, made in the browser), `particles.js`
  - `post.js` is the finish: bloom, shafts of light, tone mapping
- `src/build.mjs`: draws the still pictures, packs the scene and writes `index.html`

Then rebuild, and commit `index.html` with your change:

```
npm install
npm run build
```

## Host it

GitHub Pages serves the root folder of `main` at <https://mjweaver01.github.io/where-every-line-crosses/>. A change goes live by itself a minute or so after it reaches `main`, so look at the built `index.html` before you merge.
