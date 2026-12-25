import { useEffect, useRef, useState } from "react";
import { BONES, explain, startHand } from "../space/hand.js";
import { useCanvas } from "./useCanvas.js";

const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Little"];
// Knuckle position, direction in degrees and bone lengths for a relaxed open palm.
const RIG = [
  { at: [-0.12, -0.08], dir: -142, len: [0.15, 0.13, 0.11], bend: 34 },
  { at: [-0.13, -0.36], dir: -101, len: [0.16, 0.1, 0.08], bend: 88 },
  { at: [-0.03, -0.39], dir: -91, len: [0.18, 0.115, 0.085], bend: 88 },
  { at: [0.065, -0.365], dir: -81, len: [0.165, 0.11, 0.08], bend: 88 },
  { at: [0.15, -0.31], dir: -69, len: [0.125, 0.08, 0.07], bend: 88 },
];

function pose(curl, time) {
  const pts = [{ x: 0, y: 0 }];
  RIG.forEach((f, i) => {
    let [x, y] = f.at, dir = f.dir + Math.sin(time * 1.1 + i * 0.7) * 1.6;
    pts.push({ x, y });
    f.len.forEach((l, j) => {
      // A curled finger folds toward the viewer, so its bones foreshorten and then point down.
      const c = curl[i], short = 1 - c * (i ? [0.62, 0.35, 0.1][j] : 0.15);
      dir += c * f.bend * (i ? [0.1, 1.55, 0.5][j] : 1) * (i ? 1 : 1.1);
      x += Math.cos((dir * Math.PI) / 180) * l * short; y += Math.sin((dir * Math.PI) / 180) * l * short;
      pts.push({ x, y });
    });
  });
  return pts;
}

export default function HandDemo() {
  const [bent, setBent] = useState([false, false, false, false, false]);
  const [cam, setCam] = useState({ state: "off", note: "" });
  const curl = useRef([0, 0, 0, 0, 0]);
  const live = useRef(null), session = useRef(null), abort = useRef(null);

  const stop = () => { abort.current?.abort(); session.current?.stop(); session.current = null; live.current = null; };
  useEffect(() => stop, []);

  async function toggleCamera() {
    if (cam.state !== "off") { stop(); setCam({ state: "off", note: "" }); return; }
    setCam({ state: "loading", note: "Loading the hand model, about 20 MB the first time." });
    const ctl = (abort.current = new AbortController());
    try {
      const s = await startHand((h) => { live.current = h; }, ctl.signal);
      if (!s) return;
      session.current = s;
      setCam({ state: "on", note: "Hold one hand up. The video stays in this browser." });
    } catch (e) { if (!ctl.signal.aborted) setCam({ state: "off", note: explain(e) }); }
  }

  const ref = useCanvas((ctx, w, h, dt, time, calm) => {
    ctx.clearRect(0, 0, w, h);
    curl.current = curl.current.map((c, i) => c + ((bent[i] ? 1 : 0) - c) * (1 - Math.exp(-9 * dt)));
    const barsH = Math.min(92, h * 0.2), room = h - barsH - 36;
    let pts;
    if (cam.state === "on") {
      const s = Math.min(w / 4, room / 3);
      pts = live.current?.map((p) => ({ x: w / 2 + (p.x - 0.5) * 4 * s, y: 18 + p.y * 3 * s }));
      const v = session.current?.video;
      if (v) { ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(w / 2 + 2 * s, 18); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, 4 * s, 3 * s); ctx.restore(); }
    } else {
      const s = Math.min(w * 0.85, room * 1.18);
      pts = pose(curl.current, calm ? 0 : time).map((p) => ({ x: w / 2 + p.x * s, y: room * 0.96 + p.y * s }));
    }
    if (!pts) {
      ctx.fillStyle = "#fff1cf"; ctx.font = '500 17px "Mona Sans Variable"'; ctx.textAlign = "center"; ctx.fillText("No hand in view yet", w / 2, room / 2);
      return;
    }
    ctx.lineCap = "round"; ctx.lineWidth = Math.max(5, w * 0.011); ctx.strokeStyle = "#ffb3a0";
    for (const [a, b] of BONES) { ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke(); }
    ctx.fillStyle = "#fff1cf";
    for (const p of pts) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(6, w * 0.0125), 0, 7); ctx.fill(); }
    // What the classifier sees: 21 points, two numbers each, relative to the wrist.
    const feats = pts.flatMap((p) => [p.x - pts[0].x, p.y - pts[0].y]), max = Math.max(...feats.map(Math.abs), 1);
    const x0 = 24, bw = (w - 48) / 42;
    feats.forEach((f, i) => {
      const bh = (Math.abs(f) / max) * barsH * 0.5;
      ctx.fillStyle = i % 2 ? "#ffd35c" : "#fff1cf";
      ctx.fillRect(x0 + i * bw + 1, h - 18 - barsH / 2 - (f > 0 ? bh : 0), Math.max(2, bw - 3), Math.max(1.5, bh));
    });
  });

  return (
    <div className="demo demo-hand">
      <canvas ref={ref} className="demo-canvas" role="img" aria-label="A hand drawn as 21 connected landmarks, above a bar chart of the 42 numbers they produce" />
      <div className="demo-bar">
        {cam.state === "on" ? null : (
          <div className="chips" role="group" aria-label="Bend a finger">
            {FINGERS.map((f, i) => <button key={f} type="button" className="chip" aria-pressed={bent[i]} onClick={() => setBent(bent.map((b, j) => (j === i ? !b : b)))}>{f}</button>)}
          </div>
        )}
        <button type="button" className="button" onClick={toggleCamera}>{cam.state === "off" ? "Use my hand" : cam.state === "loading" ? "Cancel" : "Turn camera off"}</button>
        <p className="demo-note" role="status">{cam.note}</p>
      </div>
    </div>
  );
}
