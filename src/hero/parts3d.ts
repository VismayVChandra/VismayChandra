/**
 * Procedural part library: every part is built from code, no imported models.
 * Each builder returns one or more solid geometries centred on the origin with
 * the assembly axis along +Y. The scene turns them into:
 *   - edge lines (EdgesGeometry -> fat line segments) for drawing mode,
 *   - an inverted-hull silhouette for curved (lathe/tube) surfaces, which have
 *     no crease edges to show their outline,
 *   - shaded meshes for render mode (and invisible depth occluders in drawing
 *     mode, which gives proper hidden-line removal).
 */
import {
  BufferGeometry,
  CylinderGeometry,
  Curve,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Path,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
  BoxGeometry,
} from 'three';
import { DRUM_WAIST, GEAR_TEETH, SHAFT_R, type PartDims, type PartKind } from './partSpecs';

export interface PartPiece {
  geometry: BufferGeometry;
  /** Crease angle (degrees) for EdgesGeometry. */
  edgeAngle: number;
  /** Smooth curved surface: needs a silhouette hull to show its outline. */
  silhouette: boolean;
}

const SEG = 48;

function hole(r: number, x = 0, y = 0): Path {
  const p = new Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  return p;
}

/** Extrude a 2D shape (in XY) along +Y, centred on y = 0. */
function extrude(shape: Shape, h: number, bevel = 0): BufferGeometry {
  const depth = Math.max(0.01, h - bevel * 2);
  const g = new ExtrudeGeometry(shape, {
    depth,
    curveSegments: 32,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -depth / 2, 0);
  return g;
}

/** Revolve a closed (x = radius, y = height) profile about Y. */
function lathe(points: [number, number][]): BufferGeometry {
  const pts = points.map(([x, y]) => new Vector2(x, y));
  pts.push(pts[0].clone()); // close the profile
  const g = new LatheGeometry(pts, SEG);

  // LatheGeometry's normals depend on profile direction; the silhouette hull
  // needs them pointing outwards. Check at the outermost vertex and flip if needed.
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  let best = 0;
  let bestR = -1;
  for (let i = 0; i < pos.count; i++) {
    const rr = Math.hypot(pos.getX(i), pos.getZ(i));
    if (rr > bestR) {
      bestR = rr;
      best = i;
    }
  }
  const radial = pos.getX(best) * nor.getX(best) + pos.getZ(best) * nor.getZ(best);
  if (radial < 0) {
    for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
    nor.needsUpdate = true;
  }
  return g;
}

class Helix extends Curve<Vector3> {
  constructor(
    private radius: number,
    private height: number,
    private turns: number,
  ) {
    super();
  }

  override getPoint(t: number, target = new Vector3()): Vector3 {
    const a = t * this.turns * Math.PI * 2;
    return target.set(Math.cos(a) * this.radius, -this.height / 2 + t * this.height, Math.sin(a) * this.radius);
  }
}

export function buildPart(kind: PartKind, d: PartDims): PartPiece[] {
  const { r, h, bore } = d;

  switch (kind) {
    case 'hexnut': {
      const s = new Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      s.holes.push(hole(bore + 0.04));
      return [{ geometry: extrude(s, h, 0.04), edgeAngle: 20, silhouette: false }];
    }

    case 'gear': {
      const rr = r * 0.84;
      const s = new Shape();
      const pitch = (Math.PI * 2) / GEAR_TEETH;
      for (let k = 0; k < GEAR_TEETH; k++) {
        const a = k * pitch;
        const pts: [number, number][] = [
          [rr, a],
          [rr, a + pitch * 0.2],
          [r, a + pitch * 0.33],
          [r, a + pitch * 0.62],
          [rr, a + pitch * 0.75],
        ];
        pts.forEach(([rad, ang], j) => {
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (k === 0 && j === 0) s.moveTo(x, y);
          else s.lineTo(x, y);
        });
      }
      s.closePath();
      s.holes.push(hole(bore));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        s.holes.push(hole(r * 0.12, Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52));
      }
      return [{ geometry: extrude(s, h), edgeAngle: 20, silhouette: false }];
    }

    case 'drum': {
      const rim = h * 0.09;
      const w = r * DRUM_WAIST;
      return [
        {
          geometry: lathe([
            [bore, -h / 2],
            [r, -h / 2],
            [r, -h / 2 + rim],
            [w, 0],
            [r, h / 2 - rim],
            [r, h / 2],
            [bore, h / 2],
          ]),
          edgeAngle: 20,
          silhouette: true,
        },
      ];
    }

    case 'bearing': {
      const ro = r * 0.8;
      const ri = r * 0.52;
      const ball = (ro - ri) * 0.46;
      const bx = (ro + ri) / 2;
      const pieces: PartPiece[] = [
        { geometry: lathe([[ro, -h / 2], [r, -h / 2], [r, h / 2], [ro, h / 2]]), edgeAngle: 20, silhouette: true },
        {
          geometry: lathe([[bore, -h * 0.47], [ri, -h * 0.47], [ri, h * 0.47], [bore, h * 0.47]]),
          edgeAngle: 20,
          silhouette: true,
        },
      ];
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const g = new IcosahedronGeometry(ball, 1);
        g.translate(Math.cos(a) * bx, 0, Math.sin(a) * bx);
        pieces.push({ geometry: g, edgeAngle: 60, silhouette: false });
      }
      return pieces;
    }

    case 'spring': {
      const wire = 0.065;
      const g = new TubeGeometry(new Helix(r - wire, h - wire * 2, 5.5), 220, wire, 6, false);
      return [{ geometry: g, edgeAngle: 50, silhouette: true }];
    }

    case 'plate': {
      const hw = r;
      const hd = r * 0.68;
      const cr = 0.22;
      const s = new Shape();
      s.moveTo(-hw + cr, -hd);
      s.lineTo(hw - cr, -hd);
      s.quadraticCurveTo(hw, -hd, hw, -hd + cr);
      s.lineTo(hw, hd - cr);
      s.quadraticCurveTo(hw, hd, hw - cr, hd);
      s.lineTo(-hw + cr, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - cr);
      s.lineTo(-hw, -hd + cr);
      s.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
      s.holes.push(hole(bore));
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        s.holes.push(hole(0.11, x * (hw - 0.3), y * (hd - 0.28)));
      }
      return [{ geometry: extrude(s, h), edgeAngle: 20, silhouette: false }];
    }

    case 'shaft': {
      const step = -h / 2 + h * 0.58;
      const rs = r * 0.62;
      return [
        {
          geometry: lathe([
            [bore, -h / 2],
            [r, -h / 2],
            [r, step],
            [rs, step],
            [rs, h / 2],
            [bore, h / 2],
          ]),
          edgeAngle: 20,
          silhouette: true,
        },
      ];
    }

    case 'pulley': {
      const fl = h * 0.22;
      const groove = r * 0.68;
      return [
        {
          geometry: lathe([
            [bore, -h / 2],
            [r, -h / 2],
            [r, -h / 2 + fl],
            [groove, 0],
            [r, h / 2 - fl],
            [r, h / 2],
            [bore, h / 2],
          ]),
          edgeAngle: 20,
          silhouette: true,
        },
      ];
    }

    case 'washer':
      return [{ geometry: lathe([[bore, -h / 2], [r, -h / 2], [r, h / 2], [bore, h / 2]]), edgeAngle: 20, silhouette: true }];

    case 'bracket': {
      const tb = h * 0.24;
      const tl = r * 0.22;
      const s = new Shape();
      const hd = r * 0.7;
      s.moveTo(-r, -hd);
      s.lineTo(r - 0.2, -hd);
      s.quadraticCurveTo(r, -hd, r, -hd + 0.2);
      s.lineTo(r, hd - 0.2);
      s.quadraticCurveTo(r, hd, r - 0.2, hd);
      s.lineTo(-r, hd);
      s.closePath();
      s.holes.push(hole(bore));
      const base = extrude(s, tb);
      base.translate(0, -h / 2 + tb / 2, 0);
      const leg = new BoxGeometry(tl, h - tb, hd * 2);
      leg.translate(-r + tl / 2, tb / 2, 0);
      return [
        { geometry: base, edgeAngle: 20, silhouette: false },
        { geometry: leg, edgeAngle: 20, silhouette: false },
      ];
    }
  }
}

/** The central shaft every part threads onto (not a project). */
export function buildAxle(length: number): PartPiece[] {
  const g = new CylinderGeometry(SHAFT_R, SHAFT_R, length, SEG, 1, false);
  return [{ geometry: g, edgeAngle: 20, silhouette: true }];
}
