import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { items, kinds } from "./data/items.js";
import { playGong, playItem } from "./ui/sound.js";
import Notch from "./ui/Notch.jsx";
import Hero from "./sections/Hero.jsx";
import Work from "./sections/Work.jsx";
import { About, Contact, Path, Record } from "./sections/Rest.jsx";

const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

export default function App() {
  const canvas = useRef(null), labels = useRef(null), space = useRef(null), lenis = useRef(null), visited = useRef(new Set());
  const chosen = useRef(() => {});
  const [section, setSection] = useState("top");
  const [item, setItem] = useState(null);
  const [exploring, setExploringState] = useState(false);
  const [has3d, setHas3d] = useState(true);

  useEffect(() => {
    let alive = true, off = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const boot = () => import("./space/engine.js").then(({ createSpace }) => {
      if (!alive) return;
      const api = createSpace({ canvas: canvas.current, labels: labels.current, reduced, onHover: (next) => { if (next) playItem(next.id, 0.07); }, onBlast: playGong, onSelect: (next) => chosen.current(next) });
      space.current = api;
      const move = (e) => { if (e.pointerType === "mouse") api.pointer(e.clientX, e.clientY); };
      const out = () => api.pointer(-1e4, -1e4, false);
      // A click on open background scatters the dots under it. The hero handles its own clicks.
      const click = (e) => { if (!e.target.closest("a, button, input, summary, .demo, .record, .card, .hero, .notch") && !getSelection().toString()) api.blast(e.clientX, e.clientY); };
      window.addEventListener("click", click); window.addEventListener("pointermove", move); document.documentElement.addEventListener("pointerleave", out);
      off = () => { window.removeEventListener("click", click); window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); api.dispose(); space.current = null; };
      window.dispatchEvent(new Event("scroll"));
    }).catch(() => setHas3d(false));
    if (window.innerWidth >= 760) { boot(); return () => { alive = false; off(); }; }
    // On phones let the text settle before starting the 3D scene.
    const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(() => { if (alive) boot(); }, { timeout: 1200 }) : setTimeout(() => { if (alive) boot(); }, 200));
    if (document.readyState === "complete") whenIdle(); else window.addEventListener("load", whenIdle, { once: true });
    return () => { alive = false; window.removeEventListener("load", whenIdle); off(); };
  }, []);

  useEffect(() => {
    const parts = [...document.querySelectorAll("[data-scene]")];
    const onScroll = () => {
      const vh = window.innerHeight, rects = parts.map((p) => p.getBoundingClientRect());
      // Each boundary contributes one step as it crosses the middle of the screen.
      let scene = 0;
      for (let i = 1; i < parts.length; i++) scene += ease((vh * 0.95 - rects[i].top) / (vh * 0.8));
      const path = rects[3], paper = rects[4];
      const covered = paper.top <= 0 && paper.bottom >= vh;
      space.current?.setScene(scene, Math.min(1, Math.max(0, (vh / 2 - path.top) / path.height)), covered, Math.max(0, -rects[2].top));
      const now = parts.findLast((_, i) => rects[i].top < vh * 0.5) ?? parts[0];
      setSection(now.id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = (lenis.current = new Lenis({ lerp: 0.12, autoRaf: true }));
    return () => { l.destroy(); lenis.current = null; };
  }, []);

  const choose = useCallback((next) => {
    setItem(next); space.current?.select(next?.id ?? null);
    if (!next) return;
    playItem(next.id, 0.2);
    visited.current.add(next.id);
    window.dispatchEvent(new CustomEvent("island", { detail: { title: next.title, color: kinds[next.kind].color, note: `${visited.current.size} of ${items.length} found` } }));
  }, []);

  useEffect(() => { chosen.current = choose; }, [choose]);

  const setExploring = useCallback((on) => {
    setExploringState(on); space.current?.setExplore(on);
    if (on) { window.scrollTo(0, 0); lenis.current?.stop(); } else lenis.current?.start();
    document.documentElement.classList.toggle("exploring", on);
  }, []);

  const go = useCallback((id) => {
    setExploring(false);
    const el = document.getElementById(id);
    if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView();
    history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
  }, [setExploring]);

  return (
    <>
      <a className="skip" href="#work">Skip to the work</a>
      <canvas ref={canvas} className="space" aria-hidden="true" />
      <div ref={labels} className="labels" aria-hidden="true" />
      <Notch section={section} go={go} />
      <main>
        <Hero space={space} here={section === "top"} item={item} choose={choose} exploring={exploring} setExploring={setExploring} has3d={has3d} />
        <Work /><About /><Path /><Record /><Contact />
      </main>
    </>
  );
}
