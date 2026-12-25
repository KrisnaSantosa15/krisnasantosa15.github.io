/** Builds the shapes the particles can take. Every function returns a Float32Array of xyz. */
import { items, kinds } from "../data/items.js";
import layout from "../data/layout.json";
import { Color } from "three";

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

export function cloud(n) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new Color();
  for (let i = 0; i < n; i++) {
    const dust = i % 5 === 0;
    const item = items[Math.floor(Math.random() * items.length)];
    const p = layout[item.id];
    const s = 0.35 + Math.random() ** 2 * 1.9;
    for (let a = 0; a < 3; a++) pos[i * 3 + a] = dust ? gauss() * 8 : p[a] + gauss() * s;
    c.set(dust ? "#93a0dc" : kinds[item.kind].color);
    col.set([c.r, c.g, c.b], i * 3);
  }
  return { pos, col };
}

/** A diagonal "lereng" cloth: rows of wax dots, denser along the slant. */
export function cloth(n, halfW, halfH) {
  const pos = new Float32Array(n * 3);
  const w = halfW * 3.1, h = halfH * 3.1, cols = Math.round(Math.sqrt((n * w) / h));
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    const x = (c / cols - 0.5) * w, y = (r / (n / cols) - 0.5) * h;
    const slant = Math.sin((x + y) * 0.9);
    pos.set([x + slant * 0.28, y - slant * 0.28, -9 + slant * 0.5], i * 3);
  }
  return pos;
}

const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });

function samplePixels(ctx, w, h, weight) {
  const { data } = ctx.getImageData(0, 0, w, h);
  const sums = new Float32Array(w * h);
  let total = 0;
  for (let i = 0; i < w * h; i++) sums[i] = total += weight(data, i * 4);
  return () => {
    const t = Math.random() * total;
    let lo = 0, hi = sums.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sums[m] < t) lo = m + 1; else hi = m; }
    return lo;
  };
}

export async function face(n) {
  const im = await loadImage("/space/face.jpg");
  const S = 230, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.filter = "blur(1.2px)";
  ctx.drawImage(im, 0, 0, S, S);
  const lum = (d, i) => (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255;
  const pick = samplePixels(ctx, S, S, (d, i) => Math.max(0, lum(d, i) - 0.07) ** 1.25);
  const { data } = ctx.getImageData(0, 0, S, S);
  const pos = new Float32Array(n * 3), tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = pick(), x = k % S, y = Math.floor(k / S);
    tone[i] = Math.min(1, lum(data, k * 4) * 2.2);
    pos.set([((x + Math.random()) / S - 0.5) * 17, (0.5 - (y + Math.random()) / S) * 17, tone[i] * 1.6 + gauss() * 0.06], i * 3);
  }
  return { pos, tone };
}

export const TERRAIN = { cols: 200, rows: 150, w: 46, d: 34, h: 8.5 };
export async function terrain(n) {
  const res = await fetch("/space/terrain.bin");
  if (!res.ok) throw new Error(`terrain.bin: ${res.status}`);
  const grid = new Uint8Array(await res.arrayBuffer());
  const { cols, rows, w, d, h } = TERRAIN;
  const at = (u, v) => {
    const x = u * (cols - 1), y = v * (rows - 1), x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, cols - 1), y1 = Math.min(y0 + 1, rows - 1);
    const fx = x - x0, fy = y - y0, g = (a, b) => grid[b * cols + a];
    return ((g(x0, y0) * (1 - fx) + g(x1, y0) * fx) * (1 - fy) + (g(x0, y1) * (1 - fx) + g(x1, y1) * fx) * fy) / 255;
  };
  const pos = new Float32Array(n * 3);
  const nc = Math.round(Math.sqrt((n * w) / d)), nr = Math.ceil(n / nc);
  for (let i = 0; i < n; i++) {
    const u = ((i % nc) + 0.5 + (Math.random() - 0.5) * 0.7) / nc, v = Math.min(1, (Math.floor(i / nc) + 0.5) / nr);
    pos.set([(u - 0.5) * w, at(u, v) * h, (v - 0.5) * d], i * 3);
  }
  const place = (u, v) => [(u - 0.5) * w, at(u, v) * h, (v - 0.5) * d];
  return { pos, place };
}

export async function words(n, lines, halfW, halfH) {
  await document.fonts.load('700 100px "Mona Sans Variable"');
  const W = 1200, cv = document.createElement("canvas");
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  let size = 200;
  const font = () => { ctx.font = `700 ${size}px "Mona Sans Variable", sans-serif`; };
  font();
  size *= 1120 / Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lineH = Math.ceil(size * 1.08), H = lineH * lines.length;
  cv.width = W; cv.height = H;
  font();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, W / 2, lineH * (i + 0.5)));
  const pick = samplePixels(ctx, W, H, (d, i) => d[i + 3]);
  const scale = Math.min((halfW * 1.75) / W, (halfH * 0.95) / H);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = pick();
    pos.set([((k % W) + Math.random() - W / 2) * scale, (H / 2 - Math.floor(k / W) - Math.random()) * scale, gauss() * 0.12], i * 3);
  }
  return pos;
}
