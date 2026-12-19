// Pixel work behind lib/grain.ts. Turns the two visible faces of a wood blank into a
// tile that wraps once around a pen: no edge, no mirroring, no stretching.

// Interleaved RGB, 0 to 255
export type Pixels = { data: Float32Array; width: number; height: number };

export type Line = { start: number; end: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const createPixels = (width: number, height: number): Pixels => ({
  data: new Float32Array(width * height * 3),
  width,
  height,
});

// Always the same numbers, so that a photo always gives the same tile
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cubic = (t: number) => {
  const a = Math.abs(t);
  if (a < 1) return (1.5 * a - 2.5) * a * a + 1;
  if (a < 2) return ((-0.5 * a + 2.5) * a - 4) * a + 2;
  return 0;
};

export function sampleCubic(
  src: Pixels,
  x: number,
  y: number,
  out: Float32Array,
  at: number,
) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const w0 = cubic(fx + 1);
  const w1 = cubic(fx);
  const w2 = cubic(fx - 1);
  const w3 = cubic(fx - 2);
  const last = src.width - 1;
  const p0 = clamp(x0 - 1, 0, last) * 3;
  const p1 = clamp(x0, 0, last) * 3;
  const p2 = clamp(x0 + 1, 0, last) * 3;
  const p3 = clamp(x0 + 2, 0, last) * 3;
  const { data } = src;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let j = -1; j <= 2; j++) {
    const wy = cubic(y - y0 - j);
    const row = clamp(y0 + j, 0, src.height - 1) * src.width * 3;
    const a0 = row + p0;
    const a1 = row + p1;
    const a2 = row + p2;
    const a3 = row + p3;
    r += wy * (data[a0] * w0 + data[a1] * w1 + data[a2] * w2 + data[a3] * w3);
    g +=
      wy *
      (data[a0 + 1] * w0 +
        data[a1 + 1] * w1 +
        data[a2 + 1] * w2 +
        data[a3 + 1] * w3);
    b +=
      wy *
      (data[a0 + 2] * w0 +
        data[a1 + 2] * w1 +
        data[a2 + 2] * w2 +
        data[a3 + 2] * w3);
  }
  out[at] = clamp(r, 0, 255);
  out[at + 1] = clamp(g, 0, 255);
  out[at + 2] = clamp(b, 0, 255);
}

// The edge between the two faces of the blank, as a share of the height. The light
// changes there, along a line that perspective can tilt a little.
export function findEdge(strip: Pixels): Line {
  const { data, width, height } = strip;
  const reach = Math.max(3, Math.round(height * 0.03));
  const columns = 48;
  // Color step across every position, averaged over short lengths of the blank
  const steps: Float32Array[] = [];
  for (let c = 0; c < columns; c++) {
    const from = Math.floor((c * width) / columns);
    const to = Math.floor(((c + 1) * width) / columns);
    const rows = new Float32Array(height * 3);
    for (let y = 0; y < height; y++)
      for (let x = from; x < to; x++)
        for (let k = 0; k < 3; k++)
          rows[y * 3 + k] += data[(y * width + x) * 3 + k] / (to - from);
    const step = new Float32Array(height * 3);
    for (let y = reach; y < height - reach; y++)
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let i = 1; i <= reach; i++)
          sum += rows[(y + i) * 3 + k] - rows[(y - i) * 3 + k];
        step[y * 3 + k] = sum / reach;
      }
    steps.push(step);
  }
  let best: Line = { start: 0.5, end: 0.5 };
  let bestScore = 0;
  const lo = Math.round(height * 0.34);
  const hi = Math.round(height * 0.66);
  const tilt = Math.round(height * 0.12);
  for (let a = lo; a <= hi; a++)
    for (let b = Math.max(lo, a - tilt); b <= Math.min(hi, a + tilt); b++) {
      const sum = [0, 0, 0];
      for (let c = 0; c < columns; c++) {
        const y = Math.round(a + ((b - a) * (c + 0.5)) / columns);
        for (let k = 0; k < 3; k++) sum[k] += steps[c][y * 3 + k];
      }
      const score =
        Math.hypot(sum[0], sum[1], sum[2]) *
        (1 - Math.abs((a + b) / 2 / height - 0.5));
      if (score > bestScore) {
        bestScore = score;
        best = { start: a / height, end: b / height };
      }
    }
  return best;
}

const luminance = (data: Float32Array, p: number) =>
  0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];

function getStats({ data, width, height }: Pixels) {
  const count = width * height;
  const mean = [0, 0, 0];
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) mean[k] += data[i * 3 + k] / count;
    const l = luminance(data, i * 3);
    sum += l;
    squares += l * l;
  }
  const average = sum / count;
  return {
    mean,
    contrast: Math.sqrt(Math.max(0, squares / count - average ** 2)) / average,
  };
}

// Removes the shading of the photo: the light falls off across and along a face
function flattenLight(face: Pixels) {
  const { data, width, height } = face;
  const { mean } = getStats(face);
  for (let k = 0; k < 3; k++) {
    let sx = 0;
    let sy = 0;
    let xx = 0;
    let yy = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const v = data[(y * width + x) * 3 + k] - mean[k];
        const dx = x / width - 0.5;
        const dy = y / height - 0.5;
        sx += v * dx;
        sy += v * dy;
        xx += dx * dx;
        yy += dy * dy;
      }
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const light =
          mean[k] + (sx / xx) * (x / width - 0.5) + (sy / yy) * (y / height - 0.5);
        const p = (y * width + x) * 3 + k;
        data[p] = (data[p] * mean[k]) / Math.max(light, 1);
      }
  }
}

// How much the tint varies, whatever the light. Curl only changes the light, while
// burls also have knots of another color.
function getTintSpread(data: Float32Array) {
  let sum = 0;
  let squares = 0;
  const count = data.length / 3;
  for (let p = 0; p < data.length; p += 3) {
    const tint = (data[p] - data[p + 2]) / Math.max(luminance(data, p), 1);
    sum += tint;
    squares += tint * tint;
  }
  return Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2));
}

// Lean of the stripes of a curly wood: how far they move along the blank from the top
// of the face to the bottom. Zero for every other wood.
function getCurlLean({ data, width, height }: Pixels) {
  let xx = 0;
  let yy = 0;
  let xy = 0;
  const step = 3;
  for (let y = step; y < height - step; y += 2)
    for (let x = step; x < width - step; x += 2) {
      const at = (dx: number, dy: number) =>
        luminance(data, ((y + dy) * width + x + dx) * 3);
      const gx = at(step, 0) - at(-step, 0);
      const gy = at(0, step) - at(0, -step);
      xx += gx * gx;
      yy += gy * gy;
      xy += gx * gy;
    }
  const coherence = Math.hypot(xx - yy, 2 * xy) / (xx + yy + 1);
  // Direction across the stripes, 0 along the blank
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  if (coherence < 0.6 || Math.abs(angle) > 0.75) return null;
  if (getTintSpread(data) > 0.1) return null;
  return -Math.tan(angle) * height;
}

function straightenCurl(face: Pixels, lean: number): Pixels {
  const { width, height } = face;
  const out = createPixels(width, height);
  const squeeze = (width - Math.abs(lean)) / width;
  for (let y = 0; y < height; y++) {
    const shift = Math.abs(lean) / 2 + lean * ((y + 0.5) / height - 0.5);
    for (let x = 0; x < width; x++)
      sampleCubic(face, x * squeeze + shift, y, out.data, (y * width + x) * 3);
  }
  return out;
}

function flip({ data, width, height }: Pixels): Pixels {
  const out = createPixels(width, height);
  for (let y = 0; y < height; y++)
    out.data.set(
      data.subarray(y * width * 3, (y + 1) * width * 3),
      (height - 1 - y) * width * 3,
    );
  return out;
}

// Puts one face on the front of the pen and the other on its back, under the same
// light. Together they go around once, at about their real size.
export function wrapFaces(faces: [Pixels, Pixels], height: number): Pixels {
  for (const face of faces) flattenLight(face);
  const stats = faces.map(getStats);
  const main = stats[1].contrast > stats[0].contrast ? 1 : 0;
  const lean = getCurlLean(faces[main]);
  let front = faces[main];
  let back = faces[1 - main];
  if (lean !== null) {
    // The stripes of curly woods meet at an angle on the edge of the blank, but run
    // around a turned pen as rings
    front = straightenCurl(front, lean);
    back = flip(front);
  } else if (stats[1 - main].contrast < stats[main].contrast * 0.55) {
    // The light washed out the other face
    back = flip(front);
  } else {
    const from = stats[1 - main].mean;
    const to = stats[main].mean;
    for (let p = 0; p < back.data.length; p++)
      back.data[p] *= to[p % 3] / Math.max(from[p % 3], 1);
  }

  const { width } = front;
  const overlap = front.height - height / 2;
  const out = createPixels(width, height);
  const difference = (a: Pixels, ya: number, b: Pixels, yb: number, x: number) => {
    let sum = 0;
    for (let k = 0; k < 3; k++)
      sum +=
        (a.data[(ya * width + x) * 3 + k] - b.data[(yb * width + x) * 3 + k]) ** 2;
    return sum;
  };
  const start = height / 2;
  // The end of each face over the start of the other
  const down = findCut(width, overlap, (x, j) =>
    difference(front, start + j, back, j, x),
  );
  const up = findCut(width, overlap, (x, j) =>
    difference(back, start + j, front, j, x),
  );
  const feather = 4;
  for (let x = 0; x < width; x++)
    for (const [first, second, cut, offset] of [
      [back, front, up, 0],
      [front, back, down, start],
    ] as const)
      for (let y = 0; y < start; y++) {
        const w = y < overlap ? clamp(0.5 + (y - cut[x]) / (2 * feather), 0, 1) : 1;
        for (let k = 0; k < 3; k++) {
          const next = second.data[(y * width + x) * 3 + k];
          const last =
            y < overlap ? first.data[((start + y) * width + x) * 3 + k] : 0;
          out.data[((offset + y) * width + x) * 3 + k] = last + (next - last) * w;
        }
      }
  return out;
}

// Cheapest path from one side of an overlap to the other, where both patches agree.
// `cost(i, j)`: i along the path, j across it.
function findCut(
  length: number,
  depth: number,
  cost: (i: number, j: number) => number,
) {
  const total = new Float32Array(length * depth);
  for (let i = 0; i < length; i++)
    for (let j = 0; j < depth; j++) {
      let before = 0;
      if (i > 0) {
        const p = (i - 1) * depth + j;
        before = total[p];
        if (j > 0) before = Math.min(before, total[p - 1]);
        if (j < depth - 1) before = Math.min(before, total[p + 1]);
      }
      total[i * depth + j] = before + cost(i, j);
    }
  const path = new Int32Array(length);
  let j = 0;
  for (let i = length - 1; i >= 0; i--) {
    const lo = i === length - 1 ? 0 : Math.max(0, j - 1);
    const hi = i === length - 1 ? depth - 1 : Math.min(depth - 1, j + 1);
    let best = lo;
    for (let c = lo; c <= hi; c++)
      if (total[i * depth + c] < total[i * depth + best]) best = c;
    j = best;
    path[i] = j;
  }
  return path;
}

// Box blur applied three times, close to a gaussian. Wraps from bottom to top.
function blur(src: Float32Array, width: number, height: number, radius: number) {
  let a = src.slice();
  let b = new Float32Array(src.length);
  const size = radius * 2 + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += a[row + clamp(i, 0, width - 1)];
      for (let x = 0; x < width; x++) {
        b[row + x] = sum / size;
        sum +=
          a[row + Math.min(width - 1, x + radius + 1)] -
          a[row + Math.max(0, x - radius)];
      }
    }
    [a, b] = [b, a];
    // All columns at once, row by row: much faster than one column after the other
    const sums = new Float32Array(width);
    for (let i = -radius; i <= radius; i++) {
      const row = ((i + height) % height) * width;
      for (let x = 0; x < width; x++) sums[x] += a[row + x];
    }
    for (let y = 0; y < height; y++) {
      const row = y * width;
      const next = ((y + radius + 1) % height) * width;
      const last = ((y - radius + height) % height) * width;
      for (let x = 0; x < width; x++) {
        b[row + x] = sums[x] / size;
        sums[x] += a[next + x] - a[last + x];
      }
    }
    [a, b] = [b, a];
  }
  return a;
}

// Largest value around every pixel, or the smallest with a sign of -1. Wraps from
// bottom to top.
function getExtreme(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
  sign: 1 | -1,
) {
  const rows = new Float32Array(src.length);
  const out = new Float32Array(src.length).fill(Number.NEGATIVE_INFINITY);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let best = src[i] * sign;
      const from = x < radius ? -x : -radius;
      const to = x + radius >= width ? width - 1 - x : radius;
      for (let d = from; d <= to; d++) {
        const v = src[i + d] * sign;
        if (v > best) best = v;
      }
      rows[i] = best;
    }
  for (let j = -radius; j <= radius; j++)
    for (let y = 0; y < height; y++) {
      const from = ((y + j + height) % height) * width;
      const to = y * width;
      for (let x = 0; x < width; x++)
        if (rows[from + x] > out[to + x]) out[to + x] = rows[from + x];
    }
  if (sign < 0) for (let i = 0; i < out.length; i++) out[i] = -out[i];
  return out;
}

// The photos stop at about 100 pixels per centimeter, where real wood still shows
// its fibers. This makes the lines of the photo crisp again, then draws fine fibers
// and pores that follow the direction of its grain. `scale`: how much the tile was
// enlarged.
export function addDetail(tile: Pixels, scale: number) {
  const { data, width, height } = tile;
  const count = width * height;
  const random = createRandom(11);
  const light = new Float32Array(count);
  for (let i = 0; i < count; i++) light[i] = luminance(data, i * 3);

  // Direction of the grain, from the structure tensor
  const smooth = blur(light, width, height, 2);
  const xx = new Float32Array(count);
  const yy = new Float32Array(count);
  const xy = new Float32Array(count);
  for (let y = 0; y < height; y++) {
    const up = ((y - 1 + height) % height) * width;
    const down = ((y + 1) % height) * width;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const gx =
        smooth[y * width + Math.min(width - 1, x + 1)] -
        smooth[y * width + Math.max(0, x - 1)];
      const gy = smooth[down + x] - smooth[up + x];
      xx[i] = gx * gx;
      yy[i] = gy * gy;
      xy[i] = gx * gy;
    }
  }
  const sxx = blur(xx, width, height, 9);
  const syy = blur(yy, width, height, 9);
  const sxy = blur(xy, width, height, 9);
  const dirX = new Float32Array(count);
  const dirY = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const spread = Math.hypot(sxx[i] - syy[i], 2 * sxy[i]);
    const coherence = spread / (sxx[i] + syy[i] + 1);
    let angle = 0.5 * Math.atan2(2 * sxy[i], sxx[i] - syy[i]) + Math.PI / 2;
    if (angle > Math.PI / 2) angle -= Math.PI;
    // Stripes across the blank are curl: there the fibers still run lengthwise
    const along = clamp((1.05 - Math.abs(angle)) / 0.35, 0, 1);
    angle *= along * Math.min(1, coherence * 1.8);
    dirX[i] = Math.cos(angle);
    dirY[i] = Math.sin(angle);
  }

  // Noise smeared along that direction
  const noise = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const n = random();
    noise[i] = n - 0.5 + (n > 0.988 ? -2.6 : 0);
  }
  const reach = 15;
  const fibers = new Float32Array(count);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const start = y * width + x;
      let sum = noise[start];
      for (let sign = -1; sign <= 1; sign += 2) {
        let px = x + 0.5;
        let py = y + 0.5;
        let i = start;
        for (let s = 1; s <= reach; s++) {
          px += dirX[i] * sign;
          py += dirY[i] * sign;
          if (px < 0 || px >= width) break;
          if (py < 0) py += height;
          else if (py >= height) py -= height;
          i = (py | 0) * width + (px | 0);
          sum += noise[i] * (1 - s / (reach + 1));
        }
      }
      fibers[start] = sum;
    }
  let squares = 0;
  let mean = 0;
  for (let i = 0; i < count; i++) mean += fibers[i] / count;
  for (let i = 0; i < count; i++) squares += (fibers[i] - mean) ** 2 / count;
  const deviation = 1 / Math.sqrt(squares);

  // Strong sharpening that never goes past the lightest and darkest wood nearby, so
  // that edges get crisp without a halo
  const radius = Math.max(1, Math.round(scale * 1.4));
  const near = blur(light, width, height, radius);
  const wide = blur(light, width, height, radius * 3);
  const lightest = getExtreme(light, width, height, radius, 1);
  const darkest = getExtreme(light, width, height, radius, -1);
  const strength = 0.008 + 0.018 * scale;
  for (let i = 0; i < count; i++) {
    const sharp = clamp(
      light[i] + (light[i] - near[i]) * 1.7 + (near[i] - wide[i]) * 0.35,
      darkest[i] - 3,
      lightest[i] + 3,
    );
    const fiber = clamp((fibers[i] - mean) * deviation, -3, 2);
    const gain = clamp(
      (sharp / Math.max(light[i], 12)) * (1 + fiber * strength),
      0.3,
      2,
    );
    for (let k = 0; k < 3; k++)
      data[i * 3 + k] = clamp(data[i * 3 + k] * gain, 0, 255);
  }
}
