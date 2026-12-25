/**
 * Optional sound, synthesised on the fly. Every item has a note in pelog degung,
 * the five-tone Sundanese scale, played on something like a small saron.
 */
import { items } from "../data/items.js";

const CENTS = [0, 100, 300, 700, 800];
const BASE = 329.6;
let ctx, out, on = false;

export function setSound(next) {
  on = next;
  if (!on) return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain(); out.gain.value = 0.5;
    const echo = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    echo.delayTime.value = 0.27; back.gain.value = 0.32; soft.type = "lowpass"; soft.frequency.value = 2200;
    out.connect(ctx.destination); out.connect(echo); echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(ctx.destination);
  }
  ctx.resume();
  [0, 2, 3, 5].forEach((s, i) => strike(s, 0.16, i * 0.11));
}

function tone(freq, peak, decay, at) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + decay);
}

function strike(step, loud = 0.12, delay = 0) {
  if (!on) return;
  const f = BASE * 2 ** (Math.floor(step / 5) + CENTS[step % 5] / 1200), at = ctx.currentTime + delay;
  tone(f, loud, 1.5, at); tone(f * 2.76, loud * 0.3, 0.5, at); tone(f * 5.4, loud * 0.12, 0.16, at);
}

const stepOf = (id) => items.findIndex((i) => i.id === id) % 10;
export const playItem = (id, loud) => strike(stepOf(id), loud);
export const playResults = (ids) => ids.slice(0, 4).forEach((id, i) => strike(stepOf(id), 0.13 - i * 0.025, i * 0.09));
export function playGong() { if (on) { const t = ctx.currentTime; tone(82.4, 0.4, 3.2, t); tone(123.9, 0.12, 2.2, t); tone(221, 0.05, 1.1, t); } }
