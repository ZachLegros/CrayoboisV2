import * as THREE from "three";
import type { Block, Clip, Inlay, Point, Turned } from "./kits";

// Builds the parts described in kits.ts, in pixels of the cutout. The pen lies along
// x. Angles go around it from the clip (up) toward the viewer.

const rad = THREE.MathUtils.degToRad;
const { clamp, lerp } = THREE.MathUtils;

// Where the photos show the clip from: a little above the front
export const REST_ANGLE = rad(38);

function valueAt(points: Point[], x: number) {
  const next = points.findIndex((p) => p[0] >= x);
  if (next === 0) return points[0][1];
  if (next === -1) return points[points.length - 1][1];
  const [x0, y0] = points[next - 1];
  const [x1, y1] = points[next];
  return lerp(y0, y1, (x - x0) / (x1 - x0));
}

const toCurve = (points: Point[]) =>
  new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "centripetal",
  );

type Sample = { x: number; r: number; nx: number; nr: number };

function sampleProfile(part: Pick<Turned, "points" | "smooth" | "round">): Sample[] {
  const { points, smooth, round = 1.5 } = part;
  if (smooth) {
    const curve = toCurve(points);
    const count = (points.length - 1) * 10;
    return Array.from({ length: count + 1 }, (_, i) => {
      const p = curve.getPoint(i / count);
      const t = curve.getTangent(i / count);
      return { x: p.x, r: Math.max(0, p.y), nx: -t.y, nr: t.x };
    });
  }
  const segments = points.slice(1).map(([x, r], i) => {
    const dx = x - points[i][0];
    const dr = r - points[i][1];
    const length = Math.hypot(dx, dr) || 1;
    return { dx: dx / length, dr: dr / length, length };
  });
  const samples: Sample[] = [];
  points.forEach(([x, r], i) => {
    const before = segments[i - 1];
    const after = segments[i];
    const add = (s: { dx: number; dr: number }) =>
      samples.push({ x, r, nx: -s.dr, nr: s.dx });
    if (!before || !after) {
      add(before ?? after);
      return;
    }
    const turn = Math.acos(
      clamp(before.dx * after.dx + before.dr * after.dr, -1, 1),
    );
    const cut = Math.min(
      round * Math.tan(turn / 2),
      before.length * 0.48,
      after.length * 0.48,
    );
    if (cut < 0.02) {
      add(before);
      add(after);
      return;
    }
    // Every edge is slightly rounded, so that it catches the light like a real one
    const steps = 6;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const a = (1 - t) ** 2;
      const b = t ** 2;
      const nx = lerp(-before.dr, -after.dr, t);
      const nr = lerp(before.dx, after.dx, t);
      const n = Math.hypot(nx, nr) || 1;
      samples.push({
        x: x - before.dx * cut * a + after.dx * cut * b,
        r: Math.max(0, r - before.dr * cut * a + after.dr * cut * b),
        nx: nx / n,
        nr: nr / n,
      });
    }
  });
  return samples;
}

const toGeometry = (
  positions: number[],
  indices: number[],
  normals?: number[],
  uvs?: number[],
) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  if (normals)
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  else geometry.computeVertexNormals();
  if (uvs) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
};

function grid(rows: number, columns: number) {
  const indices: number[] = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j;
      const b = a + columns + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  return indices;
}

// `uv` gives the place of a point on the grain, for the wooden parts
export function turnedGeometry(
  part: Pick<Turned, "points" | "smooth" | "round" | "facets">,
  uv?: (x: number, angle: number) => [number, number],
) {
  const { facets } = part;
  const samples = sampleProfile(part);
  const around = 144;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  // Share of the radius left at an angle by the flat sides
  const flat = (x: number, angle: number) => {
    if (!facets) return 1;
    const side = (Math.PI * 2) / facets.sides;
    const within = (((angle + side / 2) % side) + side) % side;
    const polygon = Math.cos(side / 2) / Math.cos(within - side / 2);
    return lerp(1, polygon, valueAt(facets.depth, x));
  };
  for (const { x, r, nx, nr } of samples)
    for (let j = 0; j <= around; j++) {
      const angle = (j / around) * Math.PI * 2;
      const radius = r * flat(x, angle);
      positions.push(x, radius * Math.cos(angle), radius * Math.sin(angle));
      // The normal leans with the side, and with how fast the sides get flatter
      const e = 0.004;
      const slope =
        (flat(x, angle + e) - flat(x, angle - e)) / (2 * e * flat(x, angle));
      const tilt = facets ? -r * (flat(x + 0.5, angle) - flat(x - 0.5, angle)) : 0;
      const normal = new THREE.Vector3(
        nx + tilt,
        nr * (Math.cos(angle) + slope * Math.sin(angle)),
        nr * (Math.sin(angle) - slope * Math.cos(angle)),
      ).normalize();
      normals.push(normal.x, normal.y, normal.z);
      if (uv) uvs.push(...uv(x, angle));
    }
  return toGeometry(
    positions,
    grid(samples.length - 1, around),
    normals,
    uv ? uvs : undefined,
  );
}

// A bent strip of metal with rounded edges, a round nose and a slightly domed top
export function clipGeometry(clip: Clip) {
  const { thickness, crown = 0.5, tail } = clip;
  const curve = toCurve(clip.height);
  const rows = 120;
  const around = 48;
  const start = clip.height[0][0];
  const end = clip.height[clip.height.length - 1][0];
  const nose = valueAt(clip.width, start);
  const positions: number[] = [];
  for (let i = 0; i <= rows; i++) {
    // More rows on the round ends, where the outline turns quickly
    const t = tail ? (1 - Math.cos((i / rows) * Math.PI)) / 2 : (i / rows) ** 1.7;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const round = (size: number) => {
      const free = tail ? Math.min(p.x - start, end - p.x) : p.x - start;
      const d = clamp(free / size, 0, 1);
      return Math.sqrt(1 - (1 - d) ** 2);
    };
    const width = valueAt(clip.width, p.x) * round(nose);
    const half = (thickness / 2) * round(thickness * 0.6);
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const side = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5;
      const up = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6;
      const dome = up > 0 ? 1 + crown * (1 - side * side) : 1;
      const lift = up * half * dome;
      positions.push(p.x - tangent.y * lift, p.y + tangent.x * lift, side * width);
    }
  }
  const geometry = toGeometry(positions, grid(rows, around));
  // The first and last points of each ring are the same one: share their normal
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i <= rows; i++) {
    const a = i * (around + 1);
    const b = a + around;
    const n = new THREE.Vector3(
      normal.getX(a) + normal.getX(b),
      normal.getY(a) + normal.getY(b),
      normal.getZ(a) + normal.getZ(b),
    ).normalize();
    normal.setXYZ(a, n.x, n.y, n.z);
    normal.setXYZ(b, n.x, n.y, n.z);
  }
  return geometry;
}

// A slot with round ends, wrapped on the surface
export function inlayGeometry(inlay: Inlay) {
  const { x0, x1, r0, r1 = r0, width } = inlay;
  const rows = 48;
  const columns = 12;
  const positions: number[] = [];
  const normals: number[] = [];
  for (let i = 0; i <= rows; i++) {
    // Evenly spread angles give the round ends enough rows
    const t = (1 - Math.cos((i / rows) * Math.PI)) / 2;
    const x = lerp(x0, x1, t);
    const r = lerp(r0, r1, t);
    const toEnd = clamp(Math.min(x - x0, x1 - x) / width, 0, 1);
    const half = width * Math.sqrt(1 - (1 - toEnd) ** 2);
    for (let j = 0; j <= columns; j++) {
      const angle = rad(inlay.angle) + ((j / columns - 0.5) * 2 * half) / r;
      positions.push(x, r * Math.cos(angle), r * Math.sin(angle));
      normals.push(0, Math.cos(angle), Math.sin(angle));
    }
  }
  return toGeometry(positions, grid(rows, columns), normals);
}

// A block standing on the pen, with rounded edges and optional ridges on its top
export function blockGeometry(block: Block) {
  const { x0, x1, r0, r1, width, ridges } = block;
  const shape = new THREE.Shape();
  const slope = Math.min(10, (x1 - x0) * 0.12);
  shape.moveTo(x0, r0);
  shape.lineTo(x0 + slope * 0.4, r1 - 2);
  if (ridges) {
    const step = (x1 - x0 - slope) / ridges;
    for (let i = 0; i < ridges; i++) {
      const x = x0 + slope * 0.5 + i * step;
      shape.lineTo(x + step * 0.2, r1);
      shape.lineTo(x + step * 0.55, r1);
      shape.lineTo(x + step * 0.8, r1 - 4.5);
    }
  } else {
    shape.quadraticCurveTo(x0 + slope * 0.5, r1, x0 + slope * 1.2, r1);
    shape.lineTo(x1 - slope * 2, r1);
    shape.quadraticCurveTo(x1 - slope, r1, x1 - slope * 0.6, r1 - 5);
  }
  shape.lineTo(x1, r0);
  shape.closePath();
  const bevel = ridges ? 1 : 2.5;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: (width - bevel) * 2,
    bevelSize: bevel * 0.6,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -(width - bevel));
  return geometry;
}
