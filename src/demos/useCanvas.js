import { useEffect, useRef } from "react";

/**
 * Sizes a canvas to its box and runs draw(ctx, w, h, dt, time) while it is on screen.
 * With reduced motion the loop still runs, but `calm` is true so demos can hold still.
 */
export function useCanvas(draw) {
  const ref = useRef(null);
  const fn = useRef(draw);
  useEffect(() => { fn.current = draw; });
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext("2d");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0, w = 0, h = 0;
    const size = new ResizeObserver(() => {
      const r = Math.min(2, devicePixelRatio);
      w = cv.clientWidth; h = cv.clientHeight; cv.width = w * r; cv.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    });
    size.observe(cv);
    const loop = (t) => { raf = requestAnimationFrame(loop); if (w && h) fn.current(ctx, w, h, Math.min(0.05, (t - last) / 1000), t / 1000, calm.matches); last = t; };
    const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); } });
    seen.observe(cv);
    return () => { cancelAnimationFrame(raf); size.disconnect(); seen.disconnect(); };
  }, []);
  return ref;
}
