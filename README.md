# krisnasantosa15.github.io

My portfolio, built as a space you can search. Every project, award and certificate is embedded with a multilingual sentence model and placed in 3D by meaning. Visitors describe something in English or Indonesian and fly to the closest match.

- **The space**: 26,000 particles in one Three.js draw call that become a cloth, a portrait, the real terrain around Garut, and a thank you as you scroll
- **Search**: runs in the browser from a 570 KB table of precomputed word vectors, with no server and no model download
- **Hand steering**: optional, with MediaPipe. Video never leaves the browser
- **Live demos**: hand landmarks, a magnifying dock, particle swarm optimisation and self-playing Snake
- Works without WebGL, respects reduced motion, and is prerendered so it reads without JavaScript

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the prerendered site to `dist`. Pushing to `main` deploys it.

## Change the content

| What | Where |
| :--- | :--- |
| Projects, awards, certificates | `src/data/items.js` |
| Contact, toolbox, timeline | `src/data/profile.js` |
| Demo texts | `src/sections/Work.jsx` |
| CV | `public/cv-krisna-santosa.pdf` (public version, no phone number) |
| Portrait | `public/space/face.jpg` (light subject on black) |

After editing `items.js`, regenerate positions and search vectors, then check search quality:

```bash
cd tools
npm install
npm run build-space
node search.test.mjs
```

## Credits

Elevation from [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). Word frequencies from [FrequencyWords](https://github.com/hermitdave/FrequencyWords). Embeddings from `paraphrase-multilingual-MiniLM-L12-v2`. Set in Mona Sans.
