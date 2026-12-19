import type { Cutout } from "@/components/pen/cutouts";

// Turns a hardware cutout (outline polygons + photo pixels, both at the same
// "logical" resolution) into a plan of lathe-turned parts and an optional clip
// patch. Pure functions, no Three.js: the scene builder consumes the plan.

export type XY = [number, number];

export type Pixels = {
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

export type WoodPartPlan = {
  x0: number;
  x1: number;
  // Radius sampled uniformly from x0 to x1, in logical pixels
  profile: number[];
  // Mirror the grain on the second barrel so both do not look alike
  flip: boolean;
};

export type MetalPartPlan = {
  x0: number;
  x1: number;
  profile: number[];
  // 1 pixel wide, `tintHeight` tall, RGBA: colour of the photo along the part
  tint: Uint8Array;
  tintHeight: number;
  closeLeft: boolean;
  closeRight: boolean;
};

export type ClipPlan = {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  width: number;
  height: number;
  // 1 where the photo has an opaque clip pixel, in photo coordinates
  mask: Uint8Array;
  // Radius the clip patch wraps around
  radius: number;
};

export type PenPlan = {
  cutout: Cutout;
  spanX0: number;
  spanX1: number;
  cy: number;
  Rgrip: number;
  Rcap: number;
  woods: WoodPartPlan[];
  metals: MetalPartPlan[];
  clip: ClipPlan | null;
};

// Kits laid out on a single horizontal row are modeled in 3D; two-row kits
// (fountain pens, razors) and very tall pieces (spoons) stay on the SVG pen.
export function supportsPenCutout(cutout: Cutout | null): boolean {
  if (!cutout) return false;
  return cutout.height / cutout.width <= 0.2;
}

const WOOD_SAMPLES = 44;
const METAL_SAMPLES = 30;
const ALPHA = 110;

export function parseOutline(d: string): XY[] {
  const points: XY[] = [];
  const re = /([MLZ])([^MLZ]*)/g;
  let match = re.exec(d);
  while (match) {
    if (match[1] === "M" || match[1] === "L") {
      const nums = match[2]
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        points.push([nums[i], nums[i + 1]]);
      }
    }
    match = re.exec(d);
  }
  return points;
}

// Top and bottom of a polygon (x-monotone barrel outlines) at a given x
export function columnExtent(poly: XY[], x: number): [number, number] | null {
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, y1] = poly[j];
    const [x2, y2] = poly[i];
    if ((x1 <= x && x2 > x) || (x2 <= x && x1 > x)) {
      const t = (x - x1) / (x2 - x1);
      const y = y1 + t * (y2 - y1);
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return bottom > top ? [top, bottom] : null;
}

function maskFromPoly(poly: XY[], width: number, height: number): Uint8Array {
  const mask = new Uint8Array(width * height);
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  for (const [x] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  const from = Math.max(0, Math.floor(minX));
  const to = Math.min(width - 1, Math.ceil(maxX));
  for (let x = from; x <= to; x++) {
    const ext = columnExtent(poly, x + 0.5);
    if (!ext) continue;
    const y0 = Math.max(0, Math.ceil(ext[0] - 0.5));
    const y1 = Math.min(height - 1, Math.floor(ext[1] - 0.5));
    for (let y = y0; y <= y1; y++) mask[y * width + x] = 1;
  }
  return mask;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};

export function analyzeHardware(cutout: Cutout, img: Pixels): PenPlan | null {
  const { data, width: W, height: H } = img;
  if (W < 32 || H < 16) return null;
  const alphaAt = (x: number, y: number) => data[(y * W + x) * 4 + 3];

  const regions = cutout.wood.map((wood) => {
    const poly = parseOutline(wood.outline);
    return { wood, poly, inside: maskFromPoly(poly, W, H) };
  });
  if (regions.length === 0) return null;

  // --- Axis and radii of the wooden barrels -------------------------------
  const regionStats = regions.map(({ wood, poly }) => {
    const centers: number[] = [];
    const radii: number[] = [];
    const from = wood.x + wood.width * 0.12;
    const to = wood.x + wood.width * 0.88;
    const step = Math.max(1, (to - from) / 24);
    for (let x = from; x <= to; x += step) {
      const ext = columnExtent(poly, x + 0.5);
      if (!ext) continue;
      centers.push((ext[0] + ext[1]) / 2);
      radii.push((ext[1] - ext[0]) / 2);
    }
    return { center: median(centers), radius: median(radii) };
  });

  let cy = 0;
  let weight = 0;
  for (const s of regionStats) {
    cy += s.center * s.radius;
    weight += s.radius;
  }
  cy /= weight || 1;

  // Pieces laid out on two rows (fountain pen nibs, razors) are left to the SVG
  const spread = Math.max(...regionStats.map((s) => Math.abs(s.center - cy)));
  const Rgrip = regionStats[0].radius;
  const Rcap = regionStats[regionStats.length - 1].radius;
  if (spread > Math.max(Rgrip, Rcap) * 0.55) return null;

  const woodProfile = (poly: XY[], x0: number, x1: number, n: number) => {
    const profile: number[] = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      const ext = columnExtent(poly, x);
      profile.push(ext ? Math.max(0, (ext[1] - ext[0]) / 2) : 0);
    }
    return profile;
  };

  // Opaque vertical extent around the axis at a column, in logical pixels
  const metalExtent = (x: number, halfBand: number) => {
    const y0 = Math.max(0, Math.round(cy - halfBand));
    const y1 = Math.min(H - 1, Math.round(cy + halfBand));
    let top = -1;
    let bottom = -1;
    for (let y = y0; y <= y1; y++) {
      if (alphaAt(x, y) >= ALPHA) {
        if (top < 0) top = y;
        bottom = y;
      }
    }
    return top >= 0 ? [top, bottom] : null;
  };

  const metalProfile = (
    x0: number,
    x1: number,
    n: number,
    halfBand: number,
    maxR: number,
  ) => {
    const raw: number[] = [];
    for (let i = 0; i < n; i++) {
      const xa = x0 + ((x1 - x0) * i) / n;
      const xb = x0 + ((x1 - x0) * (i + 1)) / n;
      let radius = 0;
      const steps = Math.max(1, Math.round(xb - xa));
      for (let s = 0; s < steps; s++) {
        const x = Math.floor(xa + ((s + 0.5) * (xb - xa)) / steps);
        if (x < 0 || x >= W) continue;
        const ext = metalExtent(x, halfBand);
        if (!ext) continue;
        radius = Math.max(radius, Math.max(cy - ext[0] - 0.5, ext[1] + 0.5 - cy, 0));
      }
      raw.push(radius);
    }
    const smooth = raw.map((r, i) => {
      const a = raw[i - 1] ?? r;
      const b = raw[i + 1] ?? r;
      return (a + 2 * r + b) / 4;
    });
    const body = smooth.slice(Math.floor(n * 0.2), Math.ceil(n * 0.8));
    const cap = Math.min(maxR, Math.max(median(body) * 1.06, Rgrip * 0.2));
    // Keep the natural taper at the ends, clamp only the bulges in the middle
    return smooth.map((r, i) => {
      const relaxed = i < 2 || i > n - 3 ? maxR : cap;
      return Math.min(r, relaxed);
    });
  };

  // Averaged colour of the middle of the part along its length
  const metalTint = (x0: number, x1: number, halfBand: number) => {
    const n = Math.min(64, Math.max(6, Math.round((x1 - x0) / 2)));
    const tint = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const xa = Math.floor(x0 + ((x1 - x0) * i) / n);
      const xb = Math.max(xa + 1, Math.floor(x0 + ((x1 - x0) * (i + 1)) / n));
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let x = xa; x < xb; x++) {
        if (x < 0 || x >= W) continue;
        const ext = metalExtent(x, halfBand);
        if (!ext) continue;
        const local = Math.min(halfBand * 0.5, (ext[1] - ext[0]) * 0.28);
        const y0 = Math.max(0, Math.round(cy - local));
        const y1 = Math.min(H - 1, Math.round(cy + local));
        for (let y = y0; y <= y1; y++) {
          if (alphaAt(x, y) < ALPHA) continue;
          const k = (y * W + x) * 4;
          r += data[k];
          g += data[k + 1];
          b += data[k + 2];
          count++;
        }
      }
      const o = i * 4;
      if (count > 0) {
        tint[o] = Math.round(r / count);
        tint[o + 1] = Math.round(g / count);
        tint[o + 2] = Math.round(b / count);
      } else {
        tint[o] = 180;
        tint[o + 1] = 150;
        tint[o + 2] = 100;
      }
      tint[o + 3] = 255;
    }
    return { tint, tintHeight: n };
  };

  const metals: MetalPartPlan[] = [];
  const woods: WoodPartPlan[] = [];
  let clip: ClipPlan | null = null;

  const first = regions[0];
  const last = regions[regions.length - 1];

  // --- Leftmost opaque column (tip) ---------------------------------------
  let leftmost = -1;
  for (let x = 0; x < W && leftmost < 0; x++) {
    for (
      let y = Math.max(0, Math.round(cy - Rgrip * 1.6));
      y <= Math.min(H - 1, Math.round(cy + Rgrip * 1.6));
      y++
    ) {
      if (alphaAt(x, y) >= ALPHA) {
        leftmost = x;
        break;
      }
    }
  }
  if (leftmost < 0) return null;

  // --- Rightmost opaque column at barrel height ----------------------------
  let rightmost = -1;
  for (let x = W - 1; x >= 0 && rightmost < 0; x--) {
    for (
      let y = Math.max(0, Math.round(cy - Rcap * 2.1));
      y <= Math.min(H - 1, Math.round(cy + Rcap * 2.1));
      y++
    ) {
      if (alphaAt(x, y) >= ALPHA) {
        rightmost = x;
        break;
      }
    }
  }
  if (rightmost < 0) return null;

  const makeClip = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    mask: Uint8Array,
    radius: number,
  ): ClipPlan => ({
    x0,
    x1,
    y0,
    y1,
    width: x1 - x0,
    height: y1 - y0,
    mask,
    radius,
  });

  if (regions.length >= 2) {
    // --- Standard kit: tip | grip | band | cap | end cap (+ clip on top) ---
    const gripR = regionStats[0].radius;
    const capR = regionStats[regionStats.length - 1].radius;
    const regionsRadius = regions.map((_, i) => regionStats[i].radius);
    const gripX0 = first.wood.x;
    const gripX1 = first.wood.x + first.wood.width;
    const capX0 = last.wood.x;
    const capX1 = last.wood.x + last.wood.width;

    woods.push(
      {
        x0: gripX0,
        x1: gripX1,
        profile: woodProfile(first.poly, gripX0, gripX1, WOOD_SAMPLES),
        flip: false,
      },
      {
        x0: capX0,
        x1: capX1,
        profile: woodProfile(last.poly, capX0, capX1, WOOD_SAMPLES),
        flip: true,
      },
    );

    if (leftmost < gripX0 - 3) {
      const tipX1 = gripX0 + 2;
      const halfBand = gripR * 1.45;
      const profile = metalProfile(
        leftmost,
        tipX1,
        METAL_SAMPLES,
        halfBand,
        gripR * 1.15,
      );
      // Close the very point
      profile[0] = Math.min(profile[0], gripR * 0.12);
      metals.push({
        x0: leftmost,
        x1: tipX1,
        profile,
        ...metalTint(leftmost, tipX1, halfBand),
        closeLeft: false,
        closeRight: true,
      });
    }

    const bandX0 = gripX1 - 2;
    const bandX1 = capX0 + 2;
    if (bandX1 - bandX0 > 6) {
      const bandR = Math.max(...regionsRadius);
      const halfBand = bandR * 1.4;
      metals.push({
        x0: bandX0,
        x1: bandX1,
        profile: metalProfile(bandX0, bandX1, 14, halfBand, bandR * 1.2),
        ...metalTint(bandX0, bandX1, halfBand),
        closeLeft: true,
        closeRight: true,
      });
    }

    if (rightmost > capX1 + 2) {
      const endX0 = capX1 - 2;
      const halfBand = capR * 1.25;
      metals.push({
        x0: endX0,
        x1: rightmost + 1,
        profile: metalProfile(endX0, rightmost + 1, 18, halfBand, capR * 1.1),
        ...metalTint(endX0, rightmost + 1, halfBand),
        closeLeft: true,
        closeRight: false,
      });
    }

    // Clip: opaque pixels above the cap silhouette, or inside its upper half
    const capIdx = regions.length - 1;
    const capInside = regions[capIdx].inside;
    const xStart = Math.ceil(capX0 + 5);
    const xEnd = Math.floor(capX1 - 2);
    let bx0 = W;
    let bx1 = -1;
    let by0 = H;
    let by1 = -1;
    const topOf = new Map<number, number>();
    for (let x = xStart; x <= xEnd; x++) {
      const ext = columnExtent(last.poly, x + 0.5);
      if (!ext) continue;
      topOf.set(x, ext[0]);
      const yFrom = Math.max(0, Math.floor(ext[0] - capR * 0.8));
      const yTo = Math.min(H - 1, Math.floor(cy - capR * 0.02));
      for (let y = yFrom; y <= yTo; y++) {
        if (alphaAt(x, y) < ALPHA) continue;
        const above = y + 0.5 < ext[0] - 1.5;
        const insideUpper = capInside[y * W + x] === 1 && y + 0.5 < cy - capR * 0.04;
        if (!above && !insideUpper) continue;
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
      }
    }
    if (bx1 - bx0 > 30 && by1 - by0 > 6) {
      const pad = 2;
      bx0 = Math.max(0, bx0 - pad);
      by0 = Math.max(0, by0 - pad);
      bx1 = Math.min(W - 1, bx1 + pad);
      by1 = Math.min(H - 1, by1 + pad);
      const cw = bx1 - bx0 + 1;
      const ch = by1 - by0 + 1;
      const mask = new Uint8Array(cw * ch);
      let count = 0;
      for (let x = bx0; x <= bx1; x++) {
        const ext = columnExtent(last.poly, x + 0.5);
        if (!ext) continue;
        const yFrom = Math.max(0, Math.floor(ext[0] - capR * 0.8));
        const yTo = Math.min(H - 1, Math.floor(cy - capR * 0.02));
        for (let y = Math.max(yFrom, by0); y <= Math.min(yTo, by1); y++) {
          if (alphaAt(x, y) < ALPHA) continue;
          const above = y + 0.5 < ext[0] - 1.5;
          const insideUpper =
            capInside[y * W + x] === 1 && y + 0.5 < cy - capR * 0.04;
          if (!above && !insideUpper) continue;
          mask[(y - by0) * cw + (x - bx0)] = 1;
          count++;
        }
      }
      if (count > 160) {
        clip = makeClip(bx0, bx0 + cw, by0, by0 + ch, mask, capR * 1.07 + 1.2);
      }
    }
  } else {
    // --- Single wooden barrel (mechanical pencils, bolt action...) ---------
    const region = regions[0];
    const wood = region.wood;
    const poly = region.poly;
    const x0 = wood.x;
    const x1 = wood.x + wood.width;
    const full = woodProfile(poly, x0, x1, WOOD_SAMPLES);
    const body = full.slice(
      Math.floor(WOOD_SAMPLES * 0.15),
      Math.ceil(WOOD_SAMPLES * 0.85),
    );
    const R = median(body);

    // Clip drawn flat over the barrel: a wide opaque patch inside the outline
    const xa = Math.ceil(x0 + 6);
    const xb = Math.floor(x1 - 6);
    const inner = new Uint8Array(W * H);
    for (let x = xa; x <= xb; x++) {
      const ext = columnExtent(poly, x + 0.5);
      if (!ext) continue;
      const y0 = Math.max(0, Math.ceil(ext[0] + 3.5));
      const y1 = Math.min(H - 1, Math.floor(ext[1] - 3.5));
      for (let y = y0; y <= y1; y++) inner[y * W + x] = 1;
    }
    const seen = new Uint8Array(W * H);
    let best: {
      x0: number;
      x1: number;
      y0: number;
      y1: number;
      area: number;
    } | null = null;
    const stack: number[] = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (seen[i] || inner[i] === 0 || alphaAt(x, y) < ALPHA) continue;
        let minX = x;
        let maxX = x;
        let minY = y;
        let maxY = y;
        let area = 0;
        seen[i] = 1;
        stack.push(x, y);
        while (stack.length) {
          const py = stack.pop() as number;
          const px = stack.pop() as number;
          area++;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = px + dx;
              const ny = py + dy;
              if (nx < xa || nx > xb || ny < 0 || ny >= H) continue;
              const ni = ny * W + nx;
              if (seen[ni] || inner[ni] === 0 || alphaAt(nx, ny) < ALPHA) continue;
              seen[ni] = 1;
              stack.push(nx, ny);
            }
          }
        }
        const midX = (minX + maxX) / 2;
        const ext = columnExtent(poly, midX);
        const dia = ext ? ext[1] - ext[0] : R * 2;
        const width = maxX - minX + 1;
        const height = maxY - minY + 1;
        if (
          area >= 220 &&
          height <= dia * 0.94 &&
          width >= (x1 - x0) * 0.12 &&
          width <= (x1 - x0) * 0.85
        ) {
          if (!best || area > best.area) {
            best = {
              x0: minX,
              x1: maxX + 1,
              y0: minY,
              y1: maxY + 1,
              area,
            };
          }
        }
      }
    }

    // A huge right-hand piece (razor blade, spoon bowl) is not a pen cap
    let tailTall = 0;
    if (rightmost > x1 + 4) {
      for (let x = x1 + 4; x <= rightmost; x++) {
        let top = -1;
        let bottom = -1;
        for (let y = 0; y < H; y++) {
          if (alphaAt(x, y) >= ALPHA) {
            if (top < 0) top = y;
            bottom = y;
          }
        }
        if (top >= 0) tailTall = Math.max(tailTall, bottom - top);
      }
    }
    if (tailTall > R * 3.4 && rightmost > x1 + R * 2) return null;

    if (best) {
      const split = Math.min(
        Math.max(best.x0 - 4, x0 + (x1 - x0) * 0.3),
        x1 - (x1 - x0) * 0.15,
      );
      const gripProfile = woodProfile(poly, x0, split, WOOD_SAMPLES);
      const capProfile = woodProfile(poly, split, x1, WOOD_SAMPLES);
      woods.push(
        { x0, x1: split, profile: gripProfile, flip: false },
        { x0: split, x1, profile: capProfile, flip: true },
      );
      const cw = best.x1 - best.x0;
      const ch = best.y1 - best.y0;
      const mask = new Uint8Array(cw * ch);
      for (let y = best.y0; y < best.y1; y++) {
        for (let x = best.x0; x < best.x1; x++) {
          if (alphaAt(x, y) >= ALPHA && inner[y * W + x] === 1) {
            mask[(y - best.y0) * cw + (x - best.x0)] = 1;
          }
        }
      }
      const capR = median(
        capProfile.slice(
          Math.floor(capProfile.length * 0.2),
          Math.ceil(capProfile.length * 0.8),
        ),
      );
      clip = makeClip(best.x0, best.x1, best.y0, best.y1, mask, capR * 1.07 + 1.2);
    } else {
      woods.push({ x0, x1, profile: full, flip: false });
    }

    const effGrip = median(
      woods[0].profile.slice(
        Math.floor(WOOD_SAMPLES * 0.2),
        Math.ceil(WOOD_SAMPLES * 0.8),
      ),
    );
    const effCap = median(
      woods[woods.length - 1].profile.slice(
        Math.floor(WOOD_SAMPLES * 0.2),
        Math.ceil(WOOD_SAMPLES * 0.8),
      ),
    );

    if (leftmost < x0 - 3) {
      const tipX1 = x0 + 2;
      const halfBand = effGrip * 1.45;
      const profile = metalProfile(
        leftmost,
        tipX1,
        METAL_SAMPLES,
        halfBand,
        effGrip * 1.15,
      );
      profile[0] = Math.min(profile[0], effGrip * 0.12);
      metals.push({
        x0: leftmost,
        x1: tipX1,
        profile,
        ...metalTint(leftmost, tipX1, halfBand),
        closeLeft: false,
        closeRight: true,
      });
    }
    if (rightmost > x1 + 2) {
      const endX0 = x1 - 2;
      const halfBand = effCap * 1.45;
      metals.push({
        x0: endX0,
        x1: rightmost + 1,
        profile: metalProfile(endX0, rightmost + 1, 26, halfBand, effCap * 1.22),
        ...metalTint(endX0, rightmost + 1, halfBand),
        closeLeft: true,
        closeRight: false,
      });
    }
  }

  if (woods.length === 0) return null;
  const spanX0 = Math.min(leftmost, ...woods.map((w) => w.x0));
  const spanX1 = Math.max(rightmost + 1, ...woods.map((w) => w.x1));
  return {
    cutout,
    spanX0,
    spanX1,
    cy,
    Rgrip,
    Rcap,
    woods,
    metals: metals.sort((a, b) => a.x0 - b.x0),
    clip,
  };
}
