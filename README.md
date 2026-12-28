# Where every line crosses

A scroll-through 3D presentation of the homily [Where Every Line Crosses](https://github.com/mjweaver01/digi-twin/blob/master/Homilies/2026-12-28-where-every-line-crosses.md), in seven ideas, drawn with [three.js](https://threejs.org).

## Run it

`index.html` is the whole site. Serve this folder with any static server, for example:

```
npx serve
```

The page loads three.js and its fonts from the web, so it needs an internet connection. Without WebGL it shows still pictures instead.

## Change it

- `src/index.src.html`: the words, layout and styles
- `src/scene.js`: the 3D scene
- `src/build.mjs`: draws the still pictures and writes `index.html`

Then rebuild:

```
npm install
npm run build
```
