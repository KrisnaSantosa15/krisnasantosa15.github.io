import { useCallback, useEffect, useRef, useState } from "react";
import { byId, items, kinds } from "../data/items.js";
import { loadSearch, nearby, search } from "../space/search.js";
import { playResults } from "../ui/sound.js";
import { useGhostTyping } from "./useGhostTyping.js";
import { explain, isPinching, startHand } from "../space/hand.js";

const IDEAS = ["help for deaf children", "something to play", "susah tidur"];
const plain = items.filter((i) => i.kind !== "cert").length;

function Card({ item, choose }) {
  const close = () => choose(null);
  const [near, setNear] = useState([]);
  useEffect(() => {
    let alive = true;
    loadSearch().then((t) => { if (alive) setNear(nearby(t, item.id)); }).catch(() => {});
    return () => { alive = false; };
  }, [item.id]);
  return (
    <article className="card" aria-live="polite">
      <button type="button" className="close" aria-label="Close" onClick={close}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></button>
      <p className="card-kind"><i style={{ background: kinds[item.kind].color }} />{kinds[item.kind].label}, {item.year}</p>
      <h3>{item.title}</h3>
      <p>{item.line}</p>
      {item.metric ? <p className="card-metric">{item.metric}</p> : null}
      {item.tech ? <p className="card-tech">{item.tech.join(", ")}</p> : null}
      <p className="card-links">
        {item.live ? <a className="link" href={item.live} target="_blank" rel="noreferrer">Open it</a> : null}
        {item.href ? <a className="link" href={item.href} target="_blank" rel="noreferrer">{item.href.includes("github.com") ? "Source on GitHub" : item.kind === "paper" ? "Read the paper" : "See the record"}</a> : null}
        {!item.live && !item.href ? "No public link" : null}
      </p>
      {near.length ? <div className="card-near"><p>Close by</p>{near.map((id) => <button type="button" key={id} onClick={() => choose(byId[id])}><i style={{ background: kinds[byId[id].kind].color }} />{byId[id].title}</button>)}</div> : null}
    </article>
  );
}

export default function Hero({ space, here, item, choose, exploring, setExploring, has3d }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [failed, setFailed] = useState(false);
  const [hand, setHand] = useState({ state: "off", note: "" });
  const [touched, setTouched] = useState(false);
  const input = useRef(null), stage = useRef(null), session = useRef(null), abort = useRef(null), cursor = useRef(null), run = useRef(0);

  // Until the visitor joins in, the field types its own searches and the space answers them.
  const ghost = useGhostTyping(here && has3d && !touched && !query && !item && !exploring, (phrase) => {
    loadSearch().then((table) => { if (run.current === 0) space.current?.showResults(search(table, phrase)); }).catch(() => {});
  }, () => { if (run.current === 0) space.current?.showResults([]); });

  async function ask(q) {
    setTouched(true);
    const id = ++run.current;
    setQuery(q);
    if (!q.trim()) { setResults(null); choose(null); space.current?.showResults([]); return; }
    try {
      const table = await loadSearch();
      if (id !== run.current) return;
      const found = search(table, q);
      setFailed(false); setResults(found); choose(null); space.current?.showResults(found); playResults(found.map((r) => r.id));
    } catch { if (id === run.current) { setFailed(true); setResults([]); } }
  }

  function surprise() {
    const pool = items.filter((i) => i.kind !== "cert" && i.id !== item?.id);
    if (run.current++ === 0) space.current?.showResults([]);
    setTouched(true); choose(pool[Math.floor(Math.random() * pool.length)]);
  }

  // Dragging, hovering and clicking in the space
  useEffect(() => {
    const el = stage.current; let down = null, moved = 0;
    const move = (e) => {
      if (down) {
        const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved += Math.abs(dx) + Math.abs(dy); down = [e.clientX, e.clientY];
        if (moved > 6) space.current?.drag(dx, dy);
      } else if (e.pointerType === "mouse") el.style.cursor = space.current?.hover(e.clientX, e.clientY) ? "pointer" : "grab";
    };
    const start = (e) => { if (e.button) return; setTouched(true); if (run.current === 0) { run.current++; space.current?.showResults([]); } down = [e.clientX, e.clientY]; moved = 0; el.setPointerCapture(e.pointerId); };
    const end = (e) => { if (!down) return; down = null; space.current?.release(); if (e.type === "pointerup" && moved <= 6 && !space.current?.click(e.clientX, e.clientY)) space.current?.blast(e.clientX, e.clientY); };
    const wheel = (e) => { if (!exploring) return; e.preventDefault(); space.current?.zoomBy(Math.exp(-e.deltaY * 0.0012)); };
    const leave = () => space.current?.hover(-1e4, -1e4);
    const on = [["pointermove", move], ["pointerdown", start], ["pointerup", end], ["pointercancel", end], ["pointerleave", leave]];
    on.forEach(([k, f]) => el.addEventListener(k, f)); el.addEventListener("wheel", wheel, { passive: false });
    return () => { on.forEach(([k, f]) => el.removeEventListener(k, f)); el.removeEventListener("wheel", wheel); };
  }, [space, exploring]);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && window.scrollY < window.innerHeight * 0.6) { e.preventDefault(); input.current.focus(); }
      if (e.key === "Escape") { if (item) choose(null); else if (exploring) setExploring(false); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [item, exploring, choose, setExploring]);

  // Steering by hand
  const stopHand = useCallback(() => { abort.current?.abort(); session.current?.stop(); session.current = null; setHand({ state: "off", note: "" }); }, []);
  useEffect(() => () => { abort.current?.abort(); session.current?.stop(); }, []);
  useEffect(() => { if (!exploring && (session.current || abort.current)) stopHand(); }, [exploring, stopHand]);
  async function toggleHand() {
    if (hand.state !== "off") return stopHand();
    setHand({ state: "loading", note: "Loading the hand model, about 20 MB the first time." });
    const ctl = (abort.current = new AbortController());
    let held = false, x = 0.5, y = 0.5;
    try {
      const s = await startHand((h) => {
        const dot = cursor.current; if (!dot) return;
        dot.style.opacity = h ? 1 : 0;
        if (!h) { space.current?.steer(0, 0); return; }
        // Midpoint of thumb and index, stretched so the edges are reachable.
        const tx = ((h[4].x + h[8].x) / 2 - 0.5) * 1.5 + 0.5, ty = ((h[4].y + h[8].y) / 2 - 0.5) * 1.5 + 0.5;
        x += (tx - x) * 0.35; y += (ty - y) * 0.35;
        const px = x * window.innerWidth, py = y * window.innerHeight;
        dot.style.transform = `translate(${px}px, ${py}px)`;
        const edge = (v) => (Math.abs(v - 0.5) < 0.22 ? 0 : (v - 0.5 - Math.sign(v - 0.5) * 0.22) * 2.4);
        space.current?.steer(-edge(x), -edge(y)); space.current?.hover(px, py);
        const pinch = isPinching(h); dot.classList.toggle("is-pinching", pinch);
        if (pinch && !held) space.current?.click(px, py);
        held = pinch;
      }, ctl.signal);
      if (!s) return;
      session.current = s;
      setHand({ state: "on", note: "Move toward an edge to turn. Pinch to pick a dot. Video stays in this browser." });
    } catch (e) { if (!ctl.signal.aborted) setHand({ state: "off", note: explain(e) }); }
  }

  return (
    <section id="top" data-scene="0" className={`hero${exploring ? " is-exploring" : ""}`} aria-label="Introduction">
      <div className="hero-stage" ref={stage} aria-hidden="true" />
      <div className="hero-copy">
        <div className="hero-intro" inert={exploring}>
          <h1>Krisna Santosa</h1>
          <p className="lead">Product engineer at Dicoding. I train models and write the software that carries them. {plain} projects, papers and awards float here, placed by what they mean. Describe one, in English or Indonesian, and you will travel to it.</p>
        </div>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (!query && ghost) ask(ghost); else if (results?.length) choose(byId[results[0].id]); }}>
          <label className="sr-only" htmlFor="q">Describe a project</label>
          <input id="q" ref={input} value={query} autoComplete="off" spellCheck="false" placeholder={ghost === null ? "Describe a project" : ""} onFocus={() => { setTouched(true); if (run.current === 0) { run.current++; space.current?.showResults([]); } loadSearch().catch(() => {}); }} onChange={(e) => ask(e.target.value)} />
          {ghost !== null && !query ? <span className="ghost" aria-hidden="true">{ghost}</span> : null}
          {query ? <button type="button" className="search-clear" onClick={() => { ask(""); input.current.focus(); }}>Clear</button> : null}
        </form>
        {results === null ? (
          <div className="chips" role="group" aria-label="Example searches">{IDEAS.map((i) => <button type="button" className="chip" key={i} onClick={() => ask(i)}>{i}</button>)}<button type="button" className="chip chip-surprise" onClick={surprise}>Surprise me</button></div>
        ) : (
          <div role="status" className="results">
            {failed ? <p>The search table did not load. Check your connection and type again.</p> : results.length === 0 ? <p>Nothing close to that here. Try a topic, a feeling or a tool.</p> : (
              <ol>{results.map((r) => (
                <li key={r.id}><button type="button" aria-pressed={item?.id === r.id} onClick={() => choose(byId[r.id])}>
                  <span>{byId[r.id].title}</span><i aria-hidden="true"><b style={{ width: `${Math.round(r.score * 100)}%`, background: kinds[byId[r.id].kind].color }} /></i><span className="sr-only">{Math.round(r.score * 100)}% match</span>
                </button></li>))}</ol>)}
          </div>
        )}
      </div>
      {item ? <Card key={item.id} item={item} choose={choose} /> : null}
      {has3d ? (
        <div className="hero-tools">
          {exploring ? <button type="button" className="chip" onClick={toggleHand}>{hand.state === "off" ? "Steer with your hand" : hand.state === "loading" ? "Cancel" : "Turn camera off"}</button> : null}
          <button type="button" className="chip" onClick={() => setExploring(!exploring)}>{exploring ? "Back to the page" : "Explore full screen"}</button>
          <p role="status">{exploring ? hand.note || "Drag to turn, scroll to zoom, pick a dot." : ""}</p>
        </div>
      ) : null}
      {hand.state === "on" ? <div className="hand-cursor" ref={cursor} aria-hidden="true" /> : null}
    </section>
  );
}
