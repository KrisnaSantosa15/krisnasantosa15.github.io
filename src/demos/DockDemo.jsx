import { useEffect, useRef, useState } from "react";
import { byId } from "../data/items.js";

const APPS = [
  ["notch", "#141414", <path key="a" d="M10 14h28v6a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7z" fill="#fff" />],
  ["search-by-memory", "#8ccbff", <g key="a" fill="none" stroke="#17246b" strokeWidth="4" strokeLinecap="round"><circle cx="21" cy="21" r="9" /><path d="m28 28 8 8" /></g>],
  ["lineageflow", "#e3a8f2", <g key="a" stroke="#4a1c5c" strokeWidth="3" fill="#4a1c5c"><path d="M15 15h18M24 15v18" fill="none" /><circle cx="14" cy="15" r="4" /><circle cx="34" cy="15" r="4" /><circle cx="24" cy="34" r="4" /></g>],
  ["snake", "#62d9a5", <path key="a" d="M12 34h16V24H18V14h18" fill="none" stroke="#0c4a35" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />],
  ["sudoku", "#fff1cf", <path key="a" d="M12 12h24v24H12zM20 12v24M28 12v24M12 20h24M12 28h24" fill="none" stroke="#17246b" strokeWidth="2.5" />],
  ["wastenet", "#ffd35c", <path key="a" d="M15 18h18l-2 18H17zM12 14h24M21 11h6" fill="none" stroke="#6b4a00" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />],
  ["bisindo", "#d8402f", <g key="a" stroke="#fff1cf" strokeWidth="3" fill="none" strokeLinecap="round"><path d="m24 37-6-10-6-4M18 27l1-15M24 37l1-26M24 37l6-10 1-14M30 27l6-7" /></g>],
  ["learnify", "#ff7a62", <path key="a" d="m26 9-12 17h9l-2 13 13-18h-9z" fill="#fff" />],
];

export default function DockDemo() {
  const row = useRef(null);
  const [launched, setLaunched] = useState(null);

  useEffect(() => {
    const el = row.current, all = [...el.children];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let icons = all, n = all.length, mouse = null, raf = 0, last = 0, base = 56, gap = 10;
    const size = Array(all.length).fill(1), vel = Array(all.length).fill(0);
    const measure = () => { const w = el.closest(".demo").clientWidth; icons = all.filter((_, i) => w >= 560 || i < 5); n = icons.length; all.forEach((x) => { x.hidden = !icons.includes(x); }); base = Math.min(64, (w - 72) / (n * 1.17 + 1.6)); gap = base * 0.17; };
    const frame = (t) => {
      const dt = Math.min(0.033, (t - last) / 1000); last = t;
      const total = n * base + (n - 1) * gap; let moving = false;
      for (let i = 0; i < n; i++) {
        // Cosine falloff over three icon widths, measured from resting centres so the row never jitters.
        const d = mouse === null ? 9 : Math.abs(mouse - (i * (base + gap) + base / 2 - total / 2)) / (base * 2.6);
        const goal = 1 + (d < 1 ? 0.85 * (0.5 + 0.5 * Math.cos(d * Math.PI)) : 0);
        for (let k = 0; k < 2; k++) { vel[i] += ((goal - size[i]) * 420 - vel[i] * 32) * (dt / 2); size[i] += vel[i] * (dt / 2); }
        if (calm) { size[i] = goal; vel[i] = 0; }
        if (Math.abs(vel[i]) > 0.002 || Math.abs(goal - size[i]) > 0.002) moving = true;
        icons[i].style.width = icons[i].style.height = `${base * size[i]}px`;
        icons[i].style.marginLeft = i ? `${gap}px` : 0;
      }
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const move = (e) => { const r = el.getBoundingClientRect(); mouse = e.clientX - (r.left + r.width / 2); wake(); };
    const leave = () => { mouse = null; wake(); };
    const ro = new ResizeObserver(() => { measure(); wake(); });
    ro.observe(el.closest(".demo")); measure(); wake();
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  const app = launched && byId[launched.id];
  return (
    <div className="demo demo-dock">
      <div className="window" key={launched?.n ?? 0}>
        {app ? (<><h4>{app.title}</h4><p>{app.line}</p><a className="link" href={app.live ?? app.href} target="_blank" rel="noreferrer">{app.live ? `Open ${app.title}` : `See ${app.title} on GitHub`}</a></>)
          : (<><h4>This dock is alive</h4><p>Each icon is one of my projects. Click one to launch it.</p></>)}
      </div>
      <div className="dock"><div className="dock-row" ref={row}>
        {APPS.map(([id, bg, art]) => (
          <button key={id} type="button" className={`dock-icon${launched?.id === id ? " is-open" : ""}`} style={{ background: bg }} aria-label={`Launch ${byId[id].title}`} data-tip={byId[id].title} onClick={() => setLaunched((l) => ({ id, n: (l?.n ?? 0) + 1 }))}>
            <svg viewBox="0 0 48 48" aria-hidden="true" key={launched?.id === id ? launched.n : "still"}>{art}</svg>
          </button>
        ))}
      </div></div>
    </div>
  );
}
