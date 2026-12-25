import { useEffect, useRef, useState } from "react";
import { setSound } from "./sound.js";

const LINKS = [["top", "Space"], ["work", "Work"], ["about", "About"], ["path", "Path"], ["record", "Awards and papers"], ["contact", "Contact"]];

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const ago = (iso) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000)), f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return m < 60 ? f.format(-m, "minute") : m < 1440 ? f.format(-Math.round(m / 60), "hour") : f.format(-Math.round(m / 1440), "day");
};

async function lastPush() {
  const saved = sessionStorage.getItem("push");
  if (saved) return JSON.parse(saved);
  const r = await fetch("https://api.github.com/users/KrisnaSantosa15/repos?sort=pushed&per_page=15");
  if (!r.ok) return null;
  const repo = (await r.json()).find((x) => !x.fork && x.name !== "KrisnaSantosa15");
  const push = repo && { name: repo.name, url: repo.html_url, at: repo.pushed_at };
  if (push) sessionStorage.setItem("push", JSON.stringify(push));
  return push ?? null;
}

/** The site's navigation, behaving like Notch does on Windows. */
export default function Notch({ section, go }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const [push, setPush] = useState(null);
  const [island, setIsland] = useState(null);
  const [sound, setSoundOn] = useState(false);
  const [camera, setCamera] = useState(false);
  const root = useRef(null), timer = useRef(0);

  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = setInterval(tick, 5000), cam = (e) => setCamera(e.detail);
    let hide = 0;
    const show = (e) => { setIsland(e.detail); clearTimeout(hide); hide = setTimeout(() => setIsland(null), 3200); };
    window.addEventListener("island", show);
    window.addEventListener("camera", cam);
    return () => { clearInterval(id); clearTimeout(hide); window.removeEventListener("island", show); window.removeEventListener("camera", cam); };
  }, []);
  useEffect(() => {
    if (!open) return;
    lastPush().then(setPush).catch(() => {});
    const key = (e) => { if (e.key === "Escape") { setOpen(false); root.current.querySelector("button").focus(); } };
    const out = (e) => { if (!root.current.contains(e.target)) setOpen(false); };
    window.addEventListener("keydown", key); window.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", out); };
  }, [open]);

  const hover = (on) => (e) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(on), on ? 60 : 260); };
  const current = LINKS.find(([id]) => id === section)?.[1] ?? "Space";
  return (
    <header className={`notch${open ? " is-open" : island ? " is-island" : ""}`} ref={root} onPointerEnter={hover(true)} onPointerLeave={hover(false)}
      onBlur={(e) => { if (e.relatedTarget && !root.current.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" className="notch-closed" aria-expanded={open} aria-controls="notch-nav" onClick={(e) => { if (e.detail === 0 || !matchMedia("(hover: hover)").matches) setOpen(!open); else setOpen(true); }}>
        <span className="notch-name">{!open && island ? <><i style={{ background: island.color }} />{island.title}</> : open ? "Krisna Santosa" : current}</span>
        {camera ? <span className="notch-cam"><i />Camera on</span> : null}
        <span className="notch-time"><span className="sr-only">Menu. Time in Garut </span>{!open && island ? island.note : time}</span>
      </button>
      <nav id="notch-nav" aria-label="Main" inert={!open}>
        <ul>{LINKS.map(([id, label]) => <li key={id}><a href={`#${id}`} aria-current={section === id ? "true" : undefined} onClick={(e) => { e.preventDefault(); setOpen(false); go(id); }}>{label}</a></li>)}</ul>
        <div className="notch-foot"><p>{push ? <>Last pushed <a href={push.url} target="_blank" rel="noreferrer">{push.name}</a> {ago(push.at)}</> : "It is this time in Garut, West Java"}</p>
          <button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); setSoundOn(!sound); }}>{sound ? "Turn sound off" : "Turn sound on"}</button></div>
      </nav>
    </header>
  );
}
