/**
 * Side-elevation outlines for each part kind, as SVG path data.
 * Used for the static exploded-view fallback (mobile, reduced motion, no WebGL, no JS).
 * SVG y grows downwards, so callers pass the part centre already flipped.
 */
import { DRUM_WAIST, GEAR_TEETH, type PartDims, type PartKind } from './partSpecs';

export interface Profile {
  /** Closed outline (filled to hide the shaft behind it). */
  body: string;
  /** Visible detail edges. */
  edges: string[];
  /** Hidden edges (dashed). */
  hidden: string[];
}

const f = (n: number) => +n.toFixed(3);
const M = (x: number, y: number) => `M${f(x)} ${f(y)}`;
const L = (x: number, y: number) => `L${f(x)} ${f(y)}`;
const rect = (x0: number, y0: number, x1: number, y1: number) =>
  `${M(x0, y0)}${L(x1, y0)}${L(x1, y1)}${L(x0, y1)}Z`;
const vline = (x: number, y0: number, y1: number) => `${M(x, y0)}${L(x, y1)}`;
const hline = (y: number, x0: number, x1: number) => `${M(x0, y)}${L(x1, y)}`;

export function profile2d(kind: PartKind, d: PartDims, cy: number): Profile {
  const { r, h, bore } = d;
  const t = cy - h / 2; // top (svg)
  const b = cy + h / 2; // bottom (svg)
  const boreLines = [vline(-bore, t, b), vline(bore, t, b)];

  switch (kind) {
    case 'hexnut': {
      // Seen across corners: corner edges at ±r/2, chamfer lines near the faces.
      const c = h * 0.12;
      return {
        body: `${M(-r, t + c)}${L(-r + c, t)}${L(r - c, t)}${L(r, t + c)}${L(r, b - c)}${L(r - c, b)}${L(-r + c, b)}${L(-r, b - c)}Z`,
        edges: [vline(-r / 2, t, b), vline(r / 2, t, b)],
        hidden: boreLines,
      };
    }
    case 'gear': {
      // Tooth tips that face the viewer show as vertical lines.
      const edges: string[] = [];
      for (let k = 0; k < GEAR_TEETH; k++) {
        const a = (k / GEAR_TEETH) * Math.PI * 2;
        if (Math.cos(a) <= 0.05) continue;
        const x = Math.sin(a) * r * 0.93;
        if (Math.abs(x) < r * 0.97) edges.push(vline(x, t, b));
      }
      return { body: rect(-r, t, r, b), edges, hidden: boreLines };
    }
    case 'drum': {
      const rim = h * 0.09;
      const w = r * DRUM_WAIST;
      return {
        body: `${M(-r, t)}${L(r, t)}${L(r, t + rim)}${L(w, cy)}${L(r, b - rim)}${L(r, b)}${L(-r, b)}${L(-r, b - rim)}${L(-w, cy)}${L(-r, t + rim)}Z`,
        edges: [hline(t + rim, -r, r), hline(b - rim, -r, r), hline(cy, -w, w)],
        hidden: boreLines,
      };
    }
    case 'bearing': {
      const ro = r * 0.8;
      const ri = r * 0.52;
      const ball = (ro - ri) * 0.42;
      const bx = (ro + ri) / 2;
      return {
        body: rect(-r, t, r, b),
        edges: [vline(-ro, t, b), vline(ro, t, b), vline(-ri, t, b), vline(ri, t, b)],
        hidden: [
          ...boreLines,
          `M${f(bx - ball)} ${f(cy)}a${f(ball)} ${f(ball)} 0 1 0 ${f(ball * 2)} 0a${f(ball)} ${f(ball)} 0 1 0 ${f(-ball * 2)} 0`,
          `M${f(-bx - ball)} ${f(cy)}a${f(ball)} ${f(ball)} 0 1 0 ${f(ball * 2)} 0a${f(ball)} ${f(ball)} 0 1 0 ${f(-ball * 2)} 0`,
        ],
      };
    }
    case 'spring': {
      const coils = 6;
      const pts: string[] = [M(-r, t)];
      for (let i = 1; i <= coils * 2; i++) {
        pts.push(L(i % 2 ? r : -r, t + (h * i) / (coils * 2)));
      }
      const zig = pts.join('');
      return {
        // invisible body (springs don't hide the shaft)
        body: '',
        edges: [zig, hline(t, -r, -r * 0.2), hline(b, r * 0.2, r)],
        hidden: [],
      };
    }
    case 'plate': {
      const hx = r * 0.7;
      const hr = 0.12;
      return {
        body: rect(-r, t, r, b),
        edges: [],
        hidden: [...boreLines, vline(-hx - hr, t, b), vline(-hx + hr, t, b), vline(hx - hr, t, b), vline(hx + hr, t, b)],
      };
    }
    case 'shaft': {
      const step = t + h * 0.42;
      const rs = r * 0.62;
      return {
        body: `${M(-rs, t)}${L(rs, t)}${L(rs, step)}${L(r, step)}${L(r, b)}${L(-r, b)}${L(-r, step)}${L(-rs, step)}Z`,
        edges: [],
        hidden: boreLines,
      };
    }
    case 'pulley': {
      const flange = h * 0.22;
      const groove = r * 0.68;
      return {
        body: `${M(-r, t)}${L(r, t)}${L(r, t + flange)}${L(groove, cy)}${L(r, b - flange)}${L(r, b)}${L(-r, b)}${L(-r, b - flange)}${L(-groove, cy)}${L(-r, t + flange)}Z`,
        edges: [hline(t + flange, -r, r), hline(b - flange, -r, r)],
        hidden: boreLines,
      };
    }
    case 'washer':
      return { body: rect(-r, t, r, b), edges: [], hidden: boreLines };
    case 'bracket': {
      // L-bracket: base flange threads on the shaft, upright leg on the left.
      const tb = h * 0.24;
      const tl = r * 0.22;
      return {
        body: `${M(-r, t)}${L(-r + tl, t)}${L(-r + tl, b - tb)}${L(r, b - tb)}${L(r, b)}${L(-r, b)}Z`,
        edges: [],
        hidden: [vline(-bore, b - tb, b), vline(bore, b - tb, b)],
      };
    }
  }
}
