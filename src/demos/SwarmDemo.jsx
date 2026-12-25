import { useRef, useState } from "react";
import { useCanvas } from "./useCanvas.js";

const STEPS = 60, SWARM = 24;

function landscape(seed) {
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5; i++) r();
  const hills = Array.from({ length: 9 }, (_, i) => ({ x: 0.08 + r() * 0.84, y: 0.12 + r() * 0.76, s: 0.07 + r() * 0.1, a: i === 0 ? 1 : 0.35 + r() * 0.5 }));
  const f = (x, y) => hills.reduce((v, h) => v + h.a * Math.exp(-((x - h.x) ** 2 * 2.2 + (y - h.y) ** 2) / (2 * h.s * h.s)), 0);
  let top = 0;
  for (let i = 0; i <= 120; i++) for (let j = 0; j <= 80; j++) top = Math.max(top, f(i / 120, j / 80));
  return { f: (x, y) => f(x, y) / top };
}

const release = (x, y, land) => {
  const swarm = Array.from({ length: SWARM }, () => {
    const p = { x: x + (Math.random() - 0.5) * 0.12, y: y + (Math.random() - 0.5) * 0.12, vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.16 };
    return { ...p, bx: p.x, by: p.y, bv: land.f(p.x, p.y), px: p.x, py: p.y };
  });
  return { swarm, step: 0, clock: 0, best: swarm.reduce((a, b) => (b.bv > a.bv ? b : a)).bv, drop: { x, y } };
};

function advance(run, land) {
  const lead = run.swarm.reduce((a, b) => (b.bv > a.bv ? b : a)), gx = lead.bx, gy = lead.by;
  const inertia = 0.86 - (0.45 * run.step) / STEPS;
  for (const p of run.swarm) {
    p.px = p.x; p.py = p.y;
    for (const [k, vk, bk, g] of [["x", "vx", "bx", gx], ["y", "vy", "by", gy]]) {
      p[vk] = inertia * p[vk] + 1.3 * Math.random() * (p[bk] - p[k]) + 1.2 * Math.random() * (g - p[k]);
      p[vk] = Math.max(-0.13, Math.min(0.13, p[vk])); p[k] += p[vk];
      if (p[k] < 0 || p[k] > 1) { p[k] = Math.max(0, Math.min(1, p[k])); p[vk] *= -0.5; }
    }
    const v = land.f(p.x, p.y);
    if (v > p.bv) { p.bv = v; p.bx = p.x; p.by = p.y; }
  }
  run.step++; run.best = Math.max(run.best, ...run.swarm.map((p) => p.bv));
}

export default function SwarmDemo() {
  const [seed, setSeed] = useState(4);
  const [stat, setStat] = useState({ step: 0, best: null });
  const land = useRef(null), landSeed = useRef(0), run = useRef(null), field = useRef(null);

  const ref = useCanvas((ctx, w, h, dt, time, calm) => {
    if (landSeed.current !== seed) { land.current = landscape(seed); landSeed.current = seed; run.current = null; field.current = null; }
    const cell = Math.max(9, w / 84);
    if (!field.current || field.current.w !== w || field.current.h !== h) {
      const dots = [];
      for (let y = cell / 2; y < h; y += cell) for (let x = cell / 2; x < w; x += cell) dots.push([x, y, land.current.f(x / w, y / h)]);
      field.current = { w, h, dots };
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#20308a";
    for (const [x, y, v] of field.current.dots) { ctx.beginPath(); ctx.arc(x, y, cell * (0.06 + 0.4 * Math.max(0, v)), 0, 7); ctx.fill(); }
    const r = run.current;
    if (!r) return;
    r.clock += dt;
    const beat = 0.11;
    if (r.step < STEPS && (calm || r.clock >= beat)) {
      if (calm) while (r.step < STEPS) advance(r, land.current); else { r.clock = 0; advance(r, land.current); }
      setStat({ step: r.step, best: r.best });
    }
    const t = r.step >= STEPS && r.clock > beat ? 1 : Math.min(1, r.clock / beat);
    for (const p of r.swarm) {
      const x = (p.px + (p.x - p.px) * t) * w, y = (p.py + (p.y - p.py) * t) * h;
      ctx.strokeStyle = "rgba(216,64,47,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.px * w, p.py * h); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = "#d8402f"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.stroke();
    }
  });

  const drop = (x, y) => { if (!land.current) return; run.current = release(x, y, land.current); setStat({ step: 0, best: run.current.best }); };
  const done = stat.step >= STEPS;
  return (
    <div className="demo demo-swarm">
      <canvas ref={ref} className="demo-canvas" role="img" aria-label="A field of dots, larger where a model scores higher. A swarm searches it for the largest."
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }} />
      <div className="demo-bar">
        <button type="button" className="button" onClick={() => drop(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8)}>Release the swarm</button>
        <button type="button" className="chip" onClick={() => { setSeed(seed + 1); setStat({ step: 0, best: null }); }}>New landscape</button>
        <p className="demo-note" role="status">{stat.best === null ? "Click anywhere on the field to pick where it starts." : done ? `Settled at ${Math.round(stat.best * 100)}% of the best possible score.` : `Step ${stat.step} of ${STEPS}, best so far ${Math.round(stat.best * 100)}%`}</p>
      </div>
    </div>
  );
}
