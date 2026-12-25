/**
 * Samples the real elevation around Garut into a small height grid.
 * Source: Terrain Tiles on AWS (terrarium encoding), zoom 11. Data: SRTM and others.
 */
import fs from "node:fs";
import { PNG } from "pngjs";
const Z = 11, N = 2 ** Z, COLS = 200, ROWS = 150;
const box = { west: 107.64, east: 108.06, north: -7.08, south: -7.42 };
const px = (lon) => ((lon + 180) / 360) * N * 256;
const py = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N * 256; };
const tiles = new Map();
async function tile(x, y) {
  const k = `${x}_${y}`;
  if (!tiles.has(k)) tiles.set(k, fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`).then(async (r) => PNG.sync.read(Buffer.from(await r.arrayBuffer()))));
  return tiles.get(k);
}
async function height(lon, lat) {
  const X = Math.floor(px(lon)), Y = Math.floor(py(lat));
  const t = await tile(X >> 8, Y >> 8), i = ((Y & 255) * 256 + (X & 255)) * 4;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
}
const h = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) h.push(await height(box.west + ((box.east - box.west) * c) / (COLS - 1), box.north + ((box.south - box.north) * r) / (ROWS - 1)));
const min = Math.min(...h), max = Math.max(...h);
fs.mkdirSync(new URL("../public/space/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../public/space/terrain.bin", import.meta.url), Buffer.from(h.map((x) => Math.round(((x - min) / (max - min)) * 255))));
console.log({ COLS, ROWS, min, max });
const places = { Cikuray: [107.86, -7.3225], Guntur: [107.84, -7.143], Papandayan: [107.73, -7.32], Garut: [107.9, -7.217] };
for (const [k, [lo, la]] of Object.entries(places)) {
  let best = [-1]; const s = k === "Garut" ? 0 : 0.025;
  for (let a = -s; a <= s; a += 0.0025) { for (let b = -s; b <= s; b += 0.0025) { const e = await height(lo + a, la + b); if (e > best[0]) best = [e, lo + a, la + b]; if (!s) break; } if (!s) break; }
  console.log(k, best.map((x) => +x.toFixed(4)), "u,v", ((best[1] - box.west) / (box.east - box.west)).toFixed(3), ((box.north - best[2]) / (box.north - box.south)).toFixed(3));
}
