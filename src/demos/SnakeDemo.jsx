import { useRef, useState } from "react";
import { useCanvas } from "./useCanvas.js";

const COLS = 22, ROWS = 14;
const DIRS = [["Up", 0, -1], ["Right", 1, 0], ["Down", 0, 1], ["Left", -1, 0]];
const key = (x, y) => y * COLS + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

function fresh() {
  const g = { body: [[6, 7], [5, 7], [4, 7]], dir: 1, food: [15, 7], alive: true, odds: [0, 1, 0, 0] };
  return g;
}

/** Breadth-first search from a cell. Returns open area and distance to the food. */
function survey(x, y, blocked, food) {
  const seen = new Set([key(x, y)]), queue = [[x, y, 0]];
  let toFood = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy, d] = queue[i];
    if (cx === food[0] && cy === food[1]) toFood = Math.min(toFood, d);
    for (const [, dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy, k = key(nx, ny); if (inside(nx, ny) && !blocked.has(k) && !seen.has(k)) { seen.add(k); queue.push([nx, ny, d + 1]); } }
  }
  return { area: queue.length, toFood };
}

/** Scores all four turns, then softmax. Space to survive matters more than food. */
function decide(g) {
  const [hx, hy] = g.body[0], blocked = new Set(g.body.slice(0, -1).map(([x, y]) => key(x, y)));
  const tail = g.body.at(-1);
  const scores = DIRS.map(([, dx, dy]) => {
    const x = hx + dx, y = hy + dy;
    if (!inside(x, y) || blocked.has(key(x, y))) return -Infinity;
    const s = survey(x, y, blocked, g.food), escape = survey(x, y, blocked, tail).toFood < Infinity;
    return (s.area >= g.body.length ? 6 : s.area / g.body.length) + (escape ? 4 : 0) - (s.toFood === Infinity ? 5 : s.toFood * 0.9);
  });
  const max = Math.max(...scores);
  if (max === -Infinity) return [0, 0, 0, 0];
  const e = scores.map((s) => Math.exp(s - max)), sum = e.reduce((a, b) => a + b);
  return e.map((v) => v / sum);
}

function step(g, dir) {
  const [hx, hy] = g.body[0], x = hx + DIRS[dir][1], y = hy + DIRS[dir][2];
  const eats = x === g.food[0] && y === g.food[1];
  const rest = eats ? g.body : g.body.slice(0, -1);
  if (!inside(x, y) || rest.some(([a, b]) => a === x && b === y)) { g.alive = false; return; }
  g.body = [[x, y], ...rest]; g.dir = dir;
  if (eats) {
    const taken = new Set(g.body.map(([a, b]) => key(a, b))), open = [];
    for (let i = 0; i < COLS * ROWS; i++) if (!taken.has(i)) open.push(i);
    if (!open.length) { g.alive = false; return; }
    const k = open[Math.floor(Math.random() * open.length)]; g.food = [k % COLS, Math.floor(k / COLS)];
  }
}

export default function SnakeDemo() {
  const [auto, setAuto] = useState(true);
  const [hud, setHud] = useState({ length: 3, odds: [0, 1, 0, 0], alive: true });
  const [paused, setPaused] = useState(false);
  const game = useRef(null), turn = useRef(null), clock = useRef(0), box = useRef(null), asked = useRef(false);

  const ref = useCanvas((ctx, w, h, dt, time, calm) => {
    if (calm && !asked.current) { asked.current = true; setPaused(true); return; }
    const g = (game.current ??= fresh());
    clock.current += dt;
    if (!paused && clock.current > (auto ? 0.075 : 0.13)) {
      clock.current = 0;
      if (g.alive) {
        g.odds = decide(g);
        const best = g.odds.indexOf(Math.max(...g.odds));
        const wish = turn.current !== null && (turn.current + 2) % 4 !== g.dir ? turn.current : g.dir;
        step(g, auto ? best : wish);
        setHud({ length: g.body.length, odds: g.odds, alive: g.alive });
      } else if (auto) { game.current = fresh(); }
    }
    ctx.clearRect(0, 0, w, h);
    const c = Math.min(w / COLS, h / ROWS), ox = (w - c * COLS) / 2, oy = (h - c * ROWS) / 2;
    ctx.fillStyle = "rgba(255,241,207,.16)";
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { ctx.beginPath(); ctx.arc(ox + (x + 0.5) * c, oy + (y + 0.5) * c, c * 0.07, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#ffd35c"; ctx.beginPath(); ctx.arc(ox + (g.food[0] + 0.5) * c, oy + (g.food[1] + 0.5) * c, c * 0.32, 0, 7); ctx.fill();
    ctx.lineJoin = ctx.lineCap = "round"; ctx.strokeStyle = g.alive ? "#fff1cf" : "#ff7a62"; ctx.lineWidth = c * 0.62;
    ctx.beginPath(); g.body.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](ox + (x + 0.5) * c, oy + (y + 0.5) * c)); ctx.stroke();
    const [hx, hy] = g.body[0]; ctx.fillStyle = "#0c4a35"; ctx.beginPath(); ctx.arc(ox + (hx + 0.5) * c, oy + (hy + 0.5) * c, c * 0.13, 0, 7); ctx.fill();
  });

  const steer = (d) => { turn.current = d; if (auto) setAuto(false); setPaused(false); if (!game.current?.alive) game.current = fresh(); };
  const onKey = (e) => {
    const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key];
    if (d === undefined) return;
    e.preventDefault(); steer(d);
  };
  const touch = useRef(null);
  return (
    <div className="demo demo-snake" ref={box} tabIndex={0} role="group" aria-label="Snake. Focus here and use the arrow keys to steer." onKeyDown={onKey}
      onPointerDown={(e) => { touch.current = [e.clientX, e.clientY]; }}
      onPointerUp={(e) => { if (!touch.current || e.target.closest("button")) return; const dx = e.clientX - touch.current[0], dy = e.clientY - touch.current[1]; if (Math.hypot(dx, dy) > 24) steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); }}>
      <canvas ref={ref} className="demo-canvas" role="img" aria-label="Snake game board" />
      <div className="odds" aria-hidden="true">
        {DIRS.map(([name], i) => <div key={name}><span>{name}</span><i style={{ transform: `scaleX(${hud.odds[i].toFixed(3)})` }} /></div>)}
      </div>
      <div className="demo-bar">
        <button type="button" className="button" onClick={() => { if (auto) { turn.current = null; setAuto(false); box.current.focus({ preventScroll: true }); } else setAuto(true); if (!game.current?.alive) game.current = fresh(); }}>{auto ? "Take over" : hud.alive ? "Back to autopilot" : "Let autopilot try"}</button>
        <button type="button" className="chip" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
        {!auto && !hud.alive ? <button type="button" className="chip" onClick={() => { turn.current = null; game.current = fresh(); box.current.focus({ preventScroll: true }); }}>Play again</button> : null}
        <p className="demo-note">{!auto && !hud.alive ? `You crashed at length ${hud.length}.` : auto ? `Length ${hud.length}. The bars show how sure it is of each turn.` : `Length ${hud.length}. Arrow keys, WASD or a swipe.`}</p>
      </div>
    </div>
  );
}
