import { items } from "../data/items.js";

const BASE = "/space/";
let loading;

/** Loads the word table once. Rejects if the files cannot be fetched. */
export function loadSearch(read = fetchFiles) {
  loading ??= read().then(([meta, buffer]) => {
    const words = meta.words.split(" ");
    const { dim } = meta;
    const weights = new Uint8Array(buffer, 0, words.length);
    const itemVecs = new Int8Array(buffer, words.length, meta.items.length * dim);
    const wordVecs = new Int8Array(buffer, words.length + itemVecs.length, words.length * dim);
    const index = new Map(words.map((w, i) => [w, i]));
    return { dim, weights, itemVecs, wordVecs, index, ids: meta.items };
  }).catch((e) => { loading = undefined; throw e; });
  return loading;
}

async function fetchFiles() {
  const get = async (f) => { const r = await fetch(BASE + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  return Promise.all([get("words.json").then((r) => r.json()), get("vectors.bin").then((r) => r.arrayBuffer())]);
}

const tokens = (s) => s.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];
const haystack = new Map(items.map((i) => [i.id, {
  title: tokens(i.title), rest: new Set(tokens(`${i.text} ${i.line} ${i.kind} ${i.also ?? ""} ${(i.tech ?? []).join(" ")} ${i.by ?? ""}`)),
}]));

/** Ranks items against free text: meaning first, with a boost for literal matches. */
export function search(table, query, limit = 5) {
  const qs = tokens(query);
  if (!qs.length) return [];
  const { dim, weights, itemVecs, wordVecs, index, ids } = table;
  const q = new Float32Array(dim);
  let known = 0;
  for (const t of qs) {
    // Unknown words fall back to their longest known prefix, which covers most suffixes.
    let k = index.get(t);
    for (let n = t.length - 1; k === undefined && n >= 4; n--) k = index.get(t.slice(0, n));
    if (k === undefined) continue;
    known++;
    const w = weights[k] / 255;
    for (let d = 0; d < dim; d++) q[d] += wordVecs[k * dim + d] * w * w * w;
  }
  const ql = Math.hypot(...q) || 1;
  const scored = ids.map((id, i) => {
    let dot = 0, l = 0;
    for (let d = 0; d < dim; d++) { const x = itemVecs[i * dim + d]; dot += x * q[d]; l += x * x; }
    const meaning = known ? dot / (ql * Math.sqrt(l)) : 0;
    const h = haystack.get(id);
    let literal = 0;
    for (const t of qs) {
      if (t.length < 3) continue;
      const rare = index.has(t) ? weights[index.get(t)] / 255 : 1;
      if (h.title.some((w) => w === t || (t.length > 3 && w.startsWith(t)))) literal += 0.4 * rare ** 3;
      else if (h.rest.has(t)) literal += 0.18 * rare ** 3;
    }
    return { id, score: Math.min(0.99, Math.max(0, meaning) + Math.min(literal, 0.5)) - (id.startsWith("c-") ? 0.12 : 0) };
  });
  return scored.filter((s) => s.score > 0.2).sort((a, b) => b.score - a.score).slice(0, limit);
}

/** The projects, papers and awards closest in meaning to one item. */
export function nearby(table, id, limit = 3) {
  const { dim, itemVecs, ids } = table, at = ids.indexOf(id) * dim;
  if (at < 0) return [];
  return ids.map((other, i) => {
    let dot = 0, l = 0;
    for (let d = 0; d < dim; d++) { const x = itemVecs[i * dim + d]; dot += x * itemVecs[at + d]; l += x * x; }
    return { id: other, score: dot / Math.sqrt(l) };
  }).filter((x) => x.id !== id && !x.id.startsWith("c-")).sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.id);
}
