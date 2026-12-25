/** Search quality check: each query must surface the expected item in the top 3. */
import fs from "node:fs";
import { loadSearch, search } from "../src/space/search.js";
const dir = new URL("../public/space/", import.meta.url);
const b = fs.readFileSync(new URL("vectors.bin", dir));
const table = await loadSearch(async () => [JSON.parse(fs.readFileSync(new URL("words.json", dir))), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)]);
const cases = [
  ["something with hands", "bisindo hand-audio"], ["talking without a voice", "bisindo silar quran-speech"], ["deaf children", "silar bisindo"], ["recycling", "wastenet"], ["feeling sad", "mental-health chillmind emotion"],
  ["family", "lineageflow"], ["weather", "temperature"], ["movies to watch", "anime"], ["lost files", "search-by-memory"], ["animals", "mammals"],
  ["games", "snake sudoku"], ["music player", "notch"], ["trouble sleeping", "sleep"], ["windows desktop app", "notch wharf"], ["shopping", "olist beverage fashion-etl"],
  ["bahasa isyarat", "bisindo silar"], ["sampah", "wastenet"], ["cuaca besok", "temperature"], ["kesehatan mental mahasiswa", "chillmind mental-health"], ["anak autis", "cekrek"], ["cari file yang hilang", "search-by-memory"], ["silsilah keluarga", "lineageflow"], ["buku", "books"], ["juara lomba", "a-lks-prov a-lks-dist a-lidm a-kibb a-mtqmn"], ["quran", "quran-speech a-mtqmn"], ["susah tidur", "sleep"], ["belajar ngoding", "learnify"], ["student questions", "forum-ai"], ["beasiswa", "pijak"], ["reading faces", "p-vlm face-recognition engagement"], ["aws cloud", "c-1 c-2"],
];
let miss = 0;
for (const [q, want] of cases) {
  const got = search(table, q, 3), ok = got.some((g) => want.split(" ").includes(g.id));
  if (!ok) miss++;
  console.log(ok ? "ok  " : "MISS", q, "=>", got.map((g) => `${g.id} ${g.score.toFixed(2)}`).join(", "));
}
console.log(`${cases.length - miss}/${cases.length}`);

// The searches the site itself suggests or types must put the right item first.
const shown = { "reading emotion in faces": "p-vlm", "susah tidur": "sleep", "a dynamic island for windows": "notch", "sorting rubbish": "wastenet", "silsilah keluarga": "lineageflow", "help for deaf children": "silar", "files I forgot the name of": "search-by-memory", "belajar ngoding": "learnify", "something to play": "snake sudoku rps" };
for (const [q, want] of Object.entries(shown)) {
  const first = search(table, q, 1)[0]?.id;
  if (!want.split(" ").includes(first)) { console.log("FIRST", q, "=>", first, "wanted", want); process.exitCode = 1; }
}
if (miss) process.exitCode = 1;
