import { unstable_cache } from "next/cache";
import sharp from "sharp";
import prisma from "./prisma";

// Woods are photographed as square blanks lying diagonally on a white background.
// This finds the blank in the photo, straightens it, and crops a strip of its grain
// that the pen renderer can wrap around a barrel.

const SIZE = 256;
const WIDTH = 1600;
const HEIGHT = 277;
const BACKGROUND = 238;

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

async function cropBlank(image: Buffer, subject: Subject) {
  const scale = 4;
  const size = SIZE * scale;
  const margin = size / 2;
  const padded = await sharp(image)
    .resize(size, size, { fit: "cover", kernel: "lanczos3" })
    .flatten({ background: "#fff" })
    .extend({
      top: margin,
      bottom: margin,
      left: margin,
      right: margin,
      background: "#fff",
    })
    .toBuffer();
  const { data, info } = await sharp(padded)
    .rotate(-subject.angle, { background: "#fff" })
    .toBuffer({ resolveWithObject: true });

  const radians = (-subject.angle * Math.PI) / 180;
  const dx = (subject.x - SIZE / 2) * scale;
  const dy = (subject.y - SIZE / 2) * scale;
  const centerX = info.width / 2 + dx * Math.cos(radians) - dy * Math.sin(radians);
  const centerY = info.height / 2 + dx * Math.sin(radians) + dy * Math.cos(radians);
  const length = subject.length * scale;
  const thickness = subject.thickness * scale;

  // Some photos show the sawn end on the right, so stop before it
  return sharp(data)
    .extract({
      left: Math.round(centerX - length * 0.44),
      top: Math.round(centerY - thickness * 0.34),
      width: Math.round(length * 0.8),
      height: Math.round(thickness * 0.68),
    })
    .resize(WIDTH, HEIGHT, { fit: "fill", kernel: "lanczos3" })
    .sharpen({ sigma: 1.4, m1: 1, m2: 2.5 })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .raw()
    .toBuffer();
}

// Two faces of the blank are visible, one darker than the other. Giving every row
// the same average color leaves only the grain.
function evenOutRows(pixels: Buffer) {
  const rows: RGB[] = [];
  for (let y = 0; y < HEIGHT; y++) {
    const sum: RGB = [0, 0, 0];
    for (let x = 0; x < WIDTH; x++)
      for (let c = 0; c < 3; c++) sum[c] += pixels[(y * WIDTH + x) * 3 + c];
    rows.push(sum.map((value) => value / WIDTH) as RGB);
  }
  const target = [0, 1, 2].map(
    (c) => rows.reduce((acc, row) => acc + row[c], 0) / HEIGHT,
  );
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++)
      for (let c = 0; c < 3; c++) {
        const i = (y * WIDTH + x) * 3 + c;
        pixels[i] = Math.min(255, (pixels[i] * target[c]) / Math.max(rows[y][c], 1));
      }
  return pixels;
}

// For pictures that do not show a blank: plain straight grain
function plainGrain(color: RGB) {
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const wave = (y + 11 * Math.sin(x / 333) + 4 * Math.sin(x / 104)) / 2.1;
      const shade =
        1 +
        0.1 * Math.sin(wave / 2.3) +
        0.07 * Math.sin(wave / 0.9 + 2) +
        0.06 * Math.sin(wave / 7.1 + x / 667);
      for (let c = 0; c < 3; c++)
        pixels[(y * WIDTH + x) * 3 + c] = Math.max(
          0,
          Math.min(255, color[c] * shade),
        );
    }
  return pixels;
}

export async function renderGrain(image: Buffer) {
  const subject = await findSubject(image);
  const pixels =
    subject && isBlank(subject)
      ? evenOutRows(await cropBlank(image, subject))
      : plainGrain(getWoodColor(subject));
  return sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
    .webp({ quality: 80 })
    .toBuffer();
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
