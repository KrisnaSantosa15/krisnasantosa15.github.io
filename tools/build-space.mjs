/**
 * Embeds every item in src/data/items.js, lays them out in 3D, and writes a small
 * word-vector table so the site can answer free-text searches without a server.
 *
 * 1. Item text  -> multilingual MiniLM sentence vectors
 * 2. Vectors    -> UMAP -> 3D position
 * 3. Vocabulary -> the same model, one vector per common English/Indonesian word
 * 4. PCA to 64 dimensions, quantised to int8
 *
 * In the browser a query becomes the weighted mean of its word vectors.
 */
import fs from "node:fs";
import { pipeline } from "@huggingface/transformers";
import { UMAP } from "umap-js";
import { items } from "../src/data/items.js";

const DIM = 64;
const PER_LANGUAGE = 4500;
const here = (p) => new URL(p, import.meta.url);

const norm = (v) => { const l = Math.hypot(...v) || 1; return Array.from(v, (x) => x / l); };
const words = (s) => s.toLowerCase().match(/[a-z]{2,}/g) ?? [];

async function frequencyList(lang) {
  const cache = here(`.cache/${lang}.txt`);
  if (!fs.existsSync(cache)) {
    const url = `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/${lang}/${lang}_50k.txt`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    fs.mkdirSync(here(".cache"), { recursive: true });
    fs.writeFileSync(cache, await res.text());
  }
  return fs.readFileSync(cache, "utf8").split("\n").map((l) => l.split(" ")[0]).filter((w) => /^[a-z]{2,16}$/.test(w));
}

const embedder = await pipeline("feature-extraction", "Xenova/paraphrase-multilingual-MiniLM-L12-v2", { dtype: "q8" });
async function embed(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 128) {
    const t = await embedder(list.slice(i, i + 128), { pooling: "mean", normalize: true });
    out.push(...t.tolist());
  }
  return out;
}

const itemVectors = await embed(items.map((i) => `${i.title}. ${i.text}`));

// Words from the items always make it in, whatever their frequency.
const own = items.flatMap((i) => words(`${i.title} ${i.text} ${(i.tech ?? []).join(" ")}`));
const extra = "webcam tuli tunarungu difabel gawai skripsi koding kecerdasan buatan pencarian silsilah cuaca sampah daur ulang autisme jantung jaringan saraf dompet belanja klasifikasi prediksi rekomendasi emosi sentimen gestur isyarat suara mengaji kompetisi juara lomba penghargaan sertifikat peluncur berkas dokumen laptop desktop".split(" ");
const [en, id] = [await frequencyList("en"), await frequencyList("id")];
const vocab = [...new Set([...own, ...extra, ...en.slice(0, PER_LANGUAGE), ...id.slice(0, PER_LANGUAGE)])];
const rank = new Map();
for (const list of [en, id]) list.forEach((w, i) => rank.set(w, Math.min(rank.get(w) ?? Infinity, i)));
console.log(`embedding ${vocab.length} words`);
const wordVectors = await embed(vocab);

// PCA by orthogonal iteration over items and vocabulary, centred on the vocabulary.
const D = itemVectors[0].length;
const mean = Array(D).fill(0);
for (const v of wordVectors) v.forEach((x, i) => (mean[i] += x / wordVectors.length));
const itemMean = Array(D).fill(0);
for (const v of itemVectors) v.forEach((x, i) => (itemMean[i] += x / itemVectors.length));
const W = wordVectors.map((v) => v.map((x, i) => x - mean[i]));
const I = itemVectors.map((v) => v.map((x, i) => x - itemMean[i]));
const cov = Array.from({ length: D }, () => new Float64Array(D));
const add = (rows, weight) => { for (const r of rows) for (let i = 0; i < D; i++) { const a = r[i] * weight; for (let j = 0; j < D; j++) cov[i][j] += a * r[j]; } };
add(W, 1 / W.length); add(I, 2 / I.length);
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let basis = Array.from({ length: DIM }, () => Array.from({ length: D }, () => rand() - 0.5));
for (let it = 0; it < 40; it++) {
  basis = basis.map((b) => cov.map((row) => { let s = 0; for (let j = 0; j < D; j++) s += row[j] * b[j]; return s; }));
  for (let i = 0; i < DIM; i++) {
    for (let k = 0; k < i; k++) { let d = 0; for (let j = 0; j < D; j++) d += basis[i][j] * basis[k][j]; for (let j = 0; j < D; j++) basis[i][j] -= d * basis[k][j]; }
    basis[i] = norm(basis[i]);
  }
}
const project = (rows) => rows.map((r) => norm(basis.map((b) => b.reduce((s, x, j) => s + x * r[j], 0))));
const itemSmall = project(I), wordSmall = project(W);
const pack = (rows) => Buffer.from(Int8Array.from(rows.flatMap((r) => r.map((x) => Math.max(-127, Math.min(127, Math.round(x * 254)))))).buffer);

// Rare words carry more meaning than common ones.
const weight = vocab.map((w) => Math.round(Math.min(1, 0.12 + Math.log10(1 + (rank.get(w) ?? 20000)) / 4.6) * 255));

// Layout
const umap = new UMAP({ nComponents: 3, nNeighbors: 7, minDist: 0.55, spread: 1.6, random: rand, distanceFn: (a, b) => 1 - a.reduce((s, x, i) => s + x * b[i], 0) });
let pos = umap.fit(itemVectors);
const c = [0, 1, 2].map((a) => pos.reduce((s, p) => s + p[a], 0) / pos.length);
pos = pos.map((p) => p.map((x, a) => x - c[a]));
const scale = 10 / pos.map((p) => Math.hypot(...p)).sort((a, b) => a - b)[Math.floor(pos.length * 0.92)];
pos = pos.map((p) => p.map((x) => x * scale));
for (let it = 0; it < 80; it++) for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
  const d = pos[i].map((x, a) => x - pos[j][a]), l = Math.hypot(...d) || 0.01;
  if (l < 1.7) d.forEach((x, a) => { const m = (x / l) * (1.7 - l) * 0.5; pos[i][a] += m; pos[j][a] -= m; });
}

fs.writeFileSync(here("../src/data/layout.json"), JSON.stringify(Object.fromEntries(items.map((it, i) => [it.id, pos[i].map((x) => +x.toFixed(2))]))));
fs.mkdirSync(here("../public/space"), { recursive: true });
fs.writeFileSync(here("../public/space/vectors.bin"), Buffer.concat([Buffer.from(weight), pack(itemSmall), pack(wordSmall)]));
fs.writeFileSync(here("../public/space/words.json"), JSON.stringify({ dim: DIM, items: items.map((i) => i.id), words: vocab.join(" ") }));
console.log("wrote layout.json, vectors.bin, words.json");
