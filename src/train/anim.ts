/*
 * Minimal re-implementation of the CSS/WAAPI timing the DOM version relied on:
 * cubic-bezier easings, CSS keyframe animations (easing applied per segment),
 * WAAPI animations (easing applied to the whole iteration) and CSS transitions.
 */

export type Ease = (p: number) => number;

/** CSS cubic-bezier(x1, y1, x2, y2). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return p => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let t = p;
    for (let i = 0; i < 8; i++) { const e = sx(t) - p, d = dx(t); if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; t -= e / d; }
    if (Math.abs(sx(t) - p) > 1e-5) { // bisection fallback
      let lo = 0, hi = 1; t = p;
      for (let i = 0; i < 30; i++) { if (sx(t) < p) lo = t; else hi = t; t = (lo + hi) / 2; }
    }
    return sy(t);
  };
}

export const EASE_OUT = cubicBezier(0, 0, .58, 1);
export const EASE_IN_OUT = cubicBezier(.42, 0, .58, 1);
export const LINEAR: Ease = p => p;

/** A keyframe: offset in [0,1] and numeric values (one per animated channel). */
export type Key = [offset: number, values: number[]];

function lerpKeys(keys: Key[], p: number, segEase: Ease): number[] {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const [o0, a] = keys[i], [o1, b] = keys[i + 1];
  const q = segEase(o1 === o0 ? 1 : Math.min(1, Math.max(0, (p - o0) / (o1 - o0))));
  return a.map((v, k) => v + (b[k] - v) * q);
}

/** CSS @keyframes animation (infinite): the timing function applies to each keyframe segment. */
export function cssKeyframes(keys: Key[], time: number, duration: number, delay: number, ease: Ease): number[] | null {
  const t = time - delay;
  if (t < 0) return null; // before the delay: no animation applied (fill-mode none)
  return lerpKeys(keys, (t % duration) / duration, ease);
}

/** A running WAAPI-like animation: easing applies to the whole iteration, keyframes are linear. */
export class Anim {
  keys: Key[]; start: number; duration: number; delay: number; ease: Ease; iterations: number;
  constructor(keys: Key[], start: number, duration: number, delay = 0, ease: Ease = LINEAR, iterations = 1) {
    this.keys = keys; this.start = start; this.duration = duration; this.delay = delay; this.ease = ease; this.iterations = iterations;
  }
  /** Values at `now`, or null when not in effect (before delay / finished). */
  at(now: number): number[] | null {
    const t = now - this.start - this.delay;
    if (t < 0 || t >= this.duration * this.iterations) return null;
    return lerpKeys(this.keys, this.ease((t % this.duration) / this.duration), LINEAR);
  }
  done(now: number) { return now - this.start - this.delay >= this.duration * this.iterations; }
}

/** A CSS transition on one number: retargeting starts from the current value. */
export class Transition {
  from: number; to: number; start = 0; delay = 0; duration = 0; ease: Ease;
  constructor(value: number, ease: Ease) { this.from = this.to = value; this.ease = ease; }
  value(now: number) {
    const t = now - this.start - this.delay;
    if (this.duration <= 0 || t >= this.duration) return this.to;
    if (t <= 0) return this.from;
    return this.from + (this.to - this.from) * this.ease(t / this.duration);
  }
  /** Started = the delay has elapsed (used for `visibility`, which flips when the transition starts). */
  started(now: number) { return now - this.start - this.delay >= 0; }
  set(to: number, now: number, duration: number, delay: number) {
    if (to === this.to) return;
    this.from = this.value(now); this.to = to; this.start = now; this.duration = duration; this.delay = delay;
  }
}
