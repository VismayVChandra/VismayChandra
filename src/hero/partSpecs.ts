/**
 * Shared part dimensions and stack layout.
 * Pure data + maths (no three.js, no Node APIs): imported by the build-time SVG
 * fallback and by the client-side 3D scene, so both always agree.
 *
 * Units are arbitrary "drawing units". The assembly axis is +Y.
 */

export type PartKind =
  | 'hexnut' | 'gear' | 'drum' | 'bearing' | 'spring'
  | 'plate' | 'shaft' | 'pulley' | 'washer' | 'bracket';

export interface PartDims {
  /** Outer radius (half the across-corners / outer diameter). */
  r: number;
  /** Height along the assembly axis. */
  h: number;
  /** Bore radius: every part threads onto the same central shaft. */
  bore: number;
}

/** The central shaft that every part threads onto. */
export const SHAFT_R = 0.28;
const BORE = 0.32;

export const PART_DIMS: Record<PartKind, PartDims> = {
  hexnut:  { r: 1.05, h: 0.55, bore: BORE },
  gear:    { r: 1.35, h: 0.38, bore: BORE },
  drum:    { r: 0.95, h: 1.25, bore: BORE },
  bearing: { r: 1.15, h: 0.42, bore: BORE },
  spring:  { r: 0.72, h: 1.1,  bore: BORE },
  plate:   { r: 1.45, h: 0.16, bore: BORE },
  shaft:   { r: 0.6,  h: 0.9,  bore: BORE },
  pulley:  { r: 1.2,  h: 0.6,  bore: BORE },
  washer:  { r: 0.95, h: 0.12, bore: BORE },
  bracket: { r: 1.2,  h: 0.85, bore: BORE },
};

/** Damaru waist radius as a fraction of its head radius (both views). */
export const DRUM_WAIST = 0.5;

/** Gear tooth count (used by both 3D and SVG views). */
export const GEAR_TEETH = 18;

export interface StackItem {
  kind: PartKind;
  dims: PartDims;
  /** Centre Y when assembled (parts touching). */
  yAssembled: number;
  /** Centre Y when fully exploded. */
  yExploded: number;
}

export interface StackLayout {
  items: StackItem[];
  /** Total height assembled / exploded (part extents only). */
  assembledHeight: number;
  explodedHeight: number;
  /** Largest part radius in the stack. */
  maxR: number;
  /** Central shaft length (covers the assembled stack plus a margin). */
  shaftLength: number;
}

const ASSEMBLED_GAP = 0.03;
const EXPLODED_GAP = 0.85;

/**
 * Stack parts bottom-to-top in the given order (first item at the top, like a
 * drawing's item 1), centred on y = 0 in both states.
 */
export function layoutStack(kinds: PartKind[]): StackLayout {
  const dims = kinds.map((k) => PART_DIMS[k] ?? PART_DIMS.gear);

  const place = (gap: number) => {
    const total = dims.reduce((s, d) => s + d.h, 0) + gap * Math.max(0, dims.length - 1);
    let y = total / 2;
    const centres = dims.map((d) => {
      const c = y - d.h / 2;
      y -= d.h + gap;
      return c;
    });
    return { total, centres };
  };

  const a = place(ASSEMBLED_GAP);
  const e = place(EXPLODED_GAP);

  return {
    items: kinds.map((kind, i) => ({
      kind,
      dims: dims[i],
      yAssembled: a.centres[i],
      yExploded: e.centres[i],
    })),
    assembledHeight: a.total,
    explodedHeight: e.total,
    maxR: Math.max(...dims.map((d) => d.r), 1),
    shaftLength: a.total + 1.2,
  };
}
