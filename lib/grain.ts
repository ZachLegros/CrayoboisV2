import { unstable_cache } from "next/cache";
import { after } from "next/server";
import sharp from "sharp";
import { GRAIN_VERSION } from "@/components/pen/grain";
import {
  addDetail,
  createPixels,
  findEdge,
  type Line,
  type Pixels,
  sampleCubic,
  wrapFaces,
} from "./grain-tile";
import prisma from "./prisma";

// Woods are photographed as square blanks lying diagonally on a white background.
// This finds the blank in the photo, flattens its two visible faces, and makes a tile
// of grain that the pen renderer wraps once around a barrel.

const SIZE = 256;
// Four pixels of the photo for each pixel of the analysis
const SCALE = 4;
// The tile at the resolution of the photo: all the wood of the blank, 10 cm long
const WIDTH = 960;
const HEIGHT = 288;
// Rows of each face that go under the other one, to hide where they meet
const OVERLAP = 28;
const BACKGROUND = 238;

export const GRAIN_SIZES = { full: 2400, small: 1200 };
export type GrainSize = keyof typeof GRAIN_SIZES;

type RGB = [number, number, number];

type Subject = {
  x: number;
  y: number;
  length: number;
  thickness: number;
  // In degrees
  angle: number;
  // Share of the photo that is not background
  coverage: number;
  color: RGB;
};

async function findSubject(image: Buffer): Promise<Subject | null> {
  const data = await sharp(image)
    .resize(SIZE, SIZE, { fit: "cover" })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .raw()
    .toBuffer();

  const points: [number, number][] = [];
  const channels: [number[], number[], number[]] = [[], [], []];
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 3;
      if (Math.min(data[i], data[i + 1], data[i + 2]) >= BACKGROUND) continue;
      points.push([x, y]);
      sumX += x;
      sumY += y;
      for (let c = 0; c < 3; c++) channels[c].push(data[i + c]);
    }
  }
  const count = points.length;
  if (count < SIZE) return null;

  // The main axis of the pixels gives the direction of the blank
  const x = sumX / count;
  const y = sumY / count;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (const [px, py] of points) {
    xx += (px - x) ** 2;
    yy += (py - y) ** 2;
    xy += (px - x) * (py - y);
  }
  xx /= count;
  yy /= count;
  xy /= count;
  const spread = Math.sqrt((xx - yy) ** 2 / 4 + xy ** 2);
  const mean = (xx + yy) / 2;

  return {
    x,
    y,
    length: Math.sqrt(12 * (mean + spread)),
    thickness: Math.sqrt(12 * Math.max(mean - spread, 0)),
    angle: (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI,
    coverage: count / SIZE ** 2,
    color: channels.map(
      (channel) => channel.sort((a, b) => a - b)[Math.floor(count / 2)],
    ) as RGB,
  };
}

const isBlank = (subject: Subject) => subject.length > subject.thickness * 2.5;

// Recycled wood has a logo instead of a photo: it is a plain light brown wood
const PLAIN_WOOD: RGB = [201, 169, 126];

function getWoodColor(subject: Subject | null): RGB {
  if (!subject) return PLAIN_WOOD;
  const fillsPhoto = subject.coverage > 0.97;
  return isBlank(subject) || fillsPhoto ? subject.color : PLAIN_WOOD;
}

// Top and bottom of the blank, as lines: perspective makes some blanks narrower
function fitLine(points: [number, number][]) {
  let kept = points;
  let slope = 0;
  let offset = 0;
  for (let pass = 0; pass < 4; pass++) {
    const n = kept.length;
    const mx = kept.reduce((sum, [x]) => sum + x, 0) / n;
    const my = kept.reduce((sum, [, y]) => sum + y, 0) / n;
    const xx = kept.reduce((sum, [x]) => sum + (x - mx) ** 2, 0);
    const xy = kept.reduce((sum, [x, y]) => sum + (x - mx) * (y - my), 0);
    slope = xx ? xy / xx : 0;
    offset = my - slope * mx;
    const errors = kept.map(([x, y]) => Math.abs(y - slope * x - offset));
    const limit = Math.max(1.5, 2 * [...errors].sort((a, b) => a - b)[n >> 1]);
    const next = kept.filter((_, i) => errors[i] <= limit);
    if (next.length === n || next.length < 20) break;
    kept = next;
  }
  return (x: number) => slope * x + offset;
}

async function cutFaces(
  image: Buffer,
  subject: Subject,
): Promise<[Pixels, Pixels] | null> {
  const size = SIZE * SCALE;
  const raw = await sharp(image)
    .resize(size, size, { fit: "cover", kernel: "lanczos3" })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    // Takes the edge off the blocks left by JPEG compression
    .blur(0.8)
    .raw()
    .toBuffer();
  const photo: Pixels = {
    data: new Float32Array(raw),
    width: size,
    height: size,
  };
  const radians = (subject.angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const centerX = (subject.x + 0.5) * SCALE;
  const centerY = (subject.y + 0.5) * SCALE;
  const length = subject.length * SCALE;
  const thickness = subject.thickness * SCALE;
  const isWood = (along: number, across: number) => {
    const x = Math.round(centerX + along * cos - across * sin);
    const y = Math.round(centerY + along * sin + across * cos);
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    const i = (y * size + x) * 3;
    return Math.min(raw[i], raw[i + 1], raw[i + 2]) < BACKGROUND;
  };

  // Some photos show the sawn end on the right, so stop before it
  const from = -length * 0.43;
  const to = length * 0.36;
  const tops: [number, number][] = [];
  const bottoms: [number, number][] = [];
  for (let along = from; along < to; along += 4) {
    const reach = thickness;
    let top = -reach;
    while (top < reach && !isWood(along, top)) top++;
    let bottom = reach;
    while (bottom > top && !isWood(along, bottom)) bottom--;
    if (bottom - top < thickness * 0.4) continue;
    tops.push([along, top]);
    bottoms.push([along, bottom]);
  }
  if (tops.length < 20) return null;
  const topAt = fitLine(tops);
  const bottomAt = fitLine(bottoms);

  const cut = (height: number, a: Line, b: Line) => {
    const pixels = createPixels(WIDTH, height);
    for (let x = 0; x < WIDTH; x++) {
      const along = from + ((to - from) * x) / WIDTH;
      const top = topAt(along);
      const bottom = bottomAt(along);
      const t = x / WIDTH;
      const start = a.start + (a.end - a.start) * t;
      const end = b.start + (b.end - b.start) * t;
      for (let y = 0; y < height; y++) {
        const share = start + ((end - start) * (y + 0.5)) / height;
        const across = top + (bottom - top) * share;
        sampleCubic(
          photo,
          centerX + along * cos - across * sin - 0.5,
          centerY + along * sin + across * cos - 0.5,
          pixels.data,
          (y * WIDTH + x) * 3,
        );
      }
    }
    return pixels;
  };

  const visible = bottomAt(0) - topAt(0);
  const side: Line = { start: 0.035, end: 0.035 };
  const edge = findEdge(
    cut(Math.round(visible), { start: 0, end: 0 }, { start: 1, end: 1 }),
  );
  // Keep clear of the edge between the faces, which is worn and catches the light
  const shift = (line: Line, by: number) => ({
    start: line.start + by,
    end: line.end + by,
  });
  // The blank stands on its edge and both faces are seen at about 45 degrees, so
  // this height also undoes the foreshortening
  const height = HEIGHT / 2 + OVERLAP;
  return [
    cut(height, side, shift(edge, -0.025)),
    cut(height, shift(edge, 0.025), shift(side, 0.93)),
  ];
}

// For pictures that do not show a blank: plain straight grain
function plainGrain(color: RGB): Pixels {
  const pixels = createPixels(WIDTH, HEIGHT);
  const turn = (Math.PI * 2) / HEIGHT;
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const wave = y + 9 * Math.sin(x / 210) + 4 * Math.sin(x / 67 + 1);
      // Whole numbers of waves, so that the tile closes
      const shade =
        1 +
        0.05 * Math.sin(wave * turn * 9 + Math.sin(x / 160)) +
        0.045 * Math.sin(wave * turn * 23 + 2 * Math.sin(wave * turn * 3)) +
        0.035 * Math.sin(wave * turn * 41 + 3 * Math.sin(wave * turn * 5));
      for (let c = 0; c < 3; c++)
        pixels.data[(y * WIDTH + x) * 3 + c] = Math.max(
          0,
          Math.min(255, color[c] * shade),
        );
    }
  return pixels;
}

const toSharp = ({ data, width, height }: Pixels) =>
  sharp(Buffer.from(new Uint8ClampedArray(data)), {
    raw: { width, height, channels: 3 },
  });

// Enlarged with a band of the other side on both sides, so that it still wraps
async function enlarge(tile: Pixels, width: number): Promise<Pixels> {
  const factor = width / tile.width;
  const band = 8;
  const row = tile.width * 3;
  const padded = createPixels(tile.width, tile.height + band * 2);
  padded.data.set(tile.data.subarray((tile.height - band) * row));
  padded.data.set(tile.data, band * row);
  padded.data.set(tile.data.subarray(0, band * row), (tile.height + band) * row);
  const height = tile.height * factor;
  const data = await toSharp(padded)
    .resize(width, padded.height * factor, { fit: "fill", kernel: "cubic" })
    .raw()
    .toBuffer();
  const start = band * factor * width * 3;
  return {
    data: new Float32Array(data.subarray(start, start + width * height * 3)),
    width,
    height,
  };
}

export async function renderGrain(image: Buffer, size: GrainSize = "full") {
  const subject = await findSubject(image);
  const faces = subject && isBlank(subject) ? await cutFaces(image, subject) : null;
  const photo = faces ? wrapFaces(faces, HEIGHT) : plainGrain(getWoodColor(subject));
  const tile = await enlarge(photo, GRAIN_SIZES[size]);
  addDetail(tile, GRAIN_SIZES[size] / WIDTH);
  return toSharp(tile)
    .webp({ quality: size === "full" ? 84 : 76 })
    .toBuffer();
}

// Kept between deployments, unlike what the CDN caches: a tile takes up to a second to
// make, and the pages show every wood at once
export const getGrain = unstable_cache(
  async (id: string, size: GrainSize) => {
    const image = await prisma.image.findUnique({ where: { id } });
    if (!image) return null;
    return (await renderGrain(Buffer.from(image.data), size)).toString("base64");
  },
  ["grain", String(GRAIN_VERSION)],
  { revalidate: false },
);

// Makes the tiles of a new photo after the response, before a visitor asks for them
export function prepareGrain(image: string) {
  if (!image.startsWith("/api/images/")) return;
  const id = getImageId(image);
  after(async () => {
    try {
      await Promise.all([getGrain(id, "small"), getGrain(id, "full")]);
    } catch (error) {
      console.error("Error preparing wood grain", error);
    }
  });
}

// Position of a color on the rack: dark and neutral woods, then around the rainbow
function getRank([r, g, b]: RGB) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const range = max - min;
  if (max < 100 || range < 30) return max / 1000;
  let hue = 0;
  if (max === r) hue = ((g - b) / range) * 60;
  else if (max === g) hue = 120 + ((b - r) / range) * 60;
  else hue = 240 + ((r - g) / range) * 60;
  // Start at yellow and go through green, blue and red, so that browns come last
  return 1 + ((hue - 50 + 360) % 360);
}

const getImageRanks = unstable_cache(
  async (ids: string[]) => {
    const images = await prisma.image.findMany({ where: { id: { in: ids } } });
    const ranks: Record<string, number> = {};
    await Promise.all(
      images.map(async ({ id, data }) => {
        const subject = await findSubject(Buffer.from(data));
        ranks[id] = getRank(getWoodColor(subject));
      }),
    );
    return ranks;
  },
  ["image-ranks"],
  // Images never change, so a list of ids always gives the same result
  { revalidate: false },
);

const getImageId = (image: string) => image.split("/").pop() ?? "";

export async function sortByColor<T extends { image: string; name: string }>(
  items: T[],
): Promise<T[]> {
  const ids = items
    .map((item) => item.image)
    .filter((image) => image.startsWith("/api/images/"))
    .map(getImageId)
    .sort();
  const ranks = await getImageRanks(ids);
  const rankOf = (item: T) => ranks[getImageId(item.image)] ?? 1000;
  return [...items].sort(
    (a, b) => rankOf(a) - rankOf(b) || a.name.localeCompare(b.name),
  );
}
