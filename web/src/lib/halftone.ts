/**
 * Halftone as SVG: a dot grid at 45°, as in print. The dot size follows the tone.
 * `tone(x, y)` gives the ink at a point, from 0 (no dot) to 1 (dots touch).
 * This file has no Node or browser APIs, so the server, the client and next/og can use it.
 */
export function halftoneSvg(w: number, h: number, step: number, color: string, tone: (x: number, y: number) => number) {
  const d = step / Math.SQRT2;
  const n = Math.ceil((w + h) / d) + 2;
  let dots = "";
  for (let a = -n; a <= n; a++) {
    for (let b = -n; b <= n; b++) {
      const x = (a - b) * d;
      const y = (a + b) * d;
      if (x < -step || x > w + step || y < -step || y > h + step) continue;
      const t = Math.min(1, tone(x, y));
      if (t > 0.03) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(step * 0.6 * t).toFixed(2)}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="${color}">${dots}</g></svg>`;
}

/** Linear ramp from 0 at `from` to 1 at `to`. */
export const ramp = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from)));
