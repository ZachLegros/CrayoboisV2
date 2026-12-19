// Every model is described the way a lathe would cut it: sections laid end to end
// from the tip (x = 0) to the cap (x = 1000), each with a start and an end radius.

export type PenMaterial = "wood" | "metal" | "black" | "gold";

export type PenSection = {
  material: PenMaterial;
  length: number;
  radius: [number, number];
  // How much the middle swells, like a turned barrel
  bulge?: number;
  // Rounded end instead of a flat one
  dome?: boolean;
  // Number of grooves cut into the section
  grooves?: number;
};

export type PenModel = {
  start?: number;
  head?: "nib" | "razor" | "spoon";
  sections: PenSection[];
  clip?: { from: number; to: number; y: number; wide?: boolean };
  bolt?: number;
  buttons?: number;
};

const s = (
  material: PenMaterial,
  length: number,
  from: number,
  to: number,
  rest: Partial<PenSection> = {},
): PenSection => ({ material, length, radius: [from, to], ...rest });

const slim = (dome: boolean): PenModel => ({
  sections: [
    s("metal", 14, 2, 5),
    s("metal", 78, 7, 29, { bulge: 2 }),
    s("wood", 372, 30, 33, { bulge: 4 }),
    s("metal", 34, 35, 35, { grooves: 3 }),
    s("wood", 440, 33, 31, { bulge: 3 }),
    s("metal", 62, 31, 30, { dome }),
  ],
  clip: { from: 690, to: 958, y: -23 },
});

const cigar: PenModel = {
  sections: [
    s("metal", 14, 3, 6),
    s("metal", 92, 8, 34, { bulge: 3 }),
    s("black", 20, 38, 40),
    s("wood", 350, 41, 45, { bulge: 5 }),
    s("metal", 10, 48, 48),
    s("black", 44, 47, 47),
    s("metal", 10, 48, 48),
    s("wood", 350, 45, 43, { bulge: 3 }),
    s("metal", 14, 44, 44),
    s("black", 96, 43, 40, { dome: true }),
  ],
  clip: { from: 640, to: 905, y: -32, wide: true },
};

const european: PenModel = {
  sections: [
    s("metal", 14, 2, 6),
    s("metal", 96, 8, 34, { bulge: 3 }),
    s("wood", 370, 35, 40, { bulge: 4 }),
    s("metal", 16, 43, 43),
    s("black", 14, 41, 41),
    s("metal", 16, 43, 43),
    s("wood", 380, 40, 37, { bulge: 4 }),
    s("metal", 14, 39, 39),
    s("metal", 80, 37, 34, { dome: true }),
  ],
  clip: { from: 660, to: 905, y: -28 },
};

const executive: PenModel = {
  sections: [
    s("metal", 16, 2, 4),
    s("metal", 130, 6, 30, { bulge: 2 }),
    s("metal", 12, 35, 35),
    s("black", 44, 35, 36),
    s("metal", 14, 38, 38),
    s("wood", 540, 37, 34, { bulge: 6 }),
    s("metal", 244, 34, 33, { grooves: 2 }),
  ],
  clip: { from: 600, to: 840, y: -27 },
};

const vertex: PenModel = {
  sections: [
    s("black", 16, 2, 3),
    s("metal", 170, 6, 36, { grooves: 2 }),
    s("wood", 560, 36, 38, { bulge: 4 }),
    s("metal", 160, 38, 28, { bulge: 3 }),
    s("metal", 94, 14, 14),
  ],
  clip: { from: 640, to: 850, y: -28 },
};

const sketch: PenModel = {
  sections: [
    s("black", 34, 3, 10),
    s("metal", 120, 13, 38, { grooves: 2 }),
    s("wood", 606, 40, 42, { bulge: 5 }),
    s("metal", 110, 42, 36),
    s("metal", 130, 20, 20, { grooves: 1 }),
  ],
  clip: { from: 570, to: 830, y: -31 },
};

const multi: PenModel = {
  sections: [
    s("metal", 16, 3, 7),
    s("metal", 94, 9, 36, { bulge: 3 }),
    s("wood", 410, 38, 41, { bulge: 6 }),
    s("metal", 400, 36, 36),
    s("metal", 80, 30, 24, { grooves: 1 }),
  ],
  clip: { from: 580, to: 900, y: -27 },
  buttons: 800,
};

const bolt: PenModel = {
  sections: [
    s("metal", 16, 3, 7),
    s("metal", 130, 9, 36, { grooves: 2 }),
    s("wood", 440, 38, 41, { bulge: 4 }),
    s("metal", 340, 38, 37, { grooves: 1 }),
    s("black", 74, 28, 26, { dome: true }),
  ],
  clip: { from: 600, to: 880, y: -28 },
  bolt: 800,
};

const fountain: PenModel = {
  start: 110,
  head: "nib",
  sections: [
    s("metal", 90, 23, 27),
    s("black", 34, 33, 35),
    s("wood", 330, 37, 41, { bulge: 4 }),
    s("metal", 12, 44, 44),
    s("black", 18, 47, 47),
    s("metal", 14, 49, 49),
    s("wood", 290, 47, 45, { bulge: 3 }),
    s("metal", 102, 46, 43, { grooves: 1 }),
  ],
  clip: { from: 650, to: 915, y: -35 },
};

const razor: PenModel = {
  start: 150,
  head: "razor",
  sections: [
    s("metal", 90, 12, 26, { grooves: 2 }),
    s("wood", 600, 28, 38, { bulge: 12 }),
    s("metal", 30, 41, 41),
    s("metal", 130, 34, 30, { dome: true }),
  ],
};

const spoon: PenModel = {
  start: 230,
  head: "spoon",
  sections: [
    s("metal", 120, 7, 8),
    s("metal", 50, 26, 35),
    s("wood", 500, 36, 40, { bulge: 8 }),
    s("metal", 100, 40, 36, { dome: true }),
  ],
};

// Checked in order: "portemine executive" must not stop at "portemine"
const modelsByKeyword: [string, PenModel][] = [
  ["rasoir", razor],
  ["cuillere", spoon],
  ["plume", fountain],
  ["bolt", bolt],
  ["chasseur", bolt],
  ["multifonction", multi],
  ["executive", executive],
  ["vertex", vertex],
  ["dessin", sketch],
  ["cigar", cigar],
  ["europeen", european],
  ["plat", slim(false)],
  ["rond", slim(true)],
];

export const defaultPenModel = slim(true);

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Null when the hardware has no drawing yet: show its photo instead
export function findPenModel(hardwareName: string): PenModel | null {
  const name = normalize(hardwareName);
  return modelsByKeyword.find(([keyword]) => name.includes(keyword))?.[1] ?? null;
}

export type Finish = "chrome" | "gold" | "gunmetal" | "bronze";

// From the top edge of the cylinder to the bottom one
export const finishStops: Record<Finish | "black", string[]> = {
  chrome: [
    "#5f6a6f",
    "#c3ccd0",
    "#ffffff",
    "#b9c3c7",
    "#56636a",
    "#a3afb4",
    "#47535a",
  ],
  gold: [
    "#67460f",
    "#d3a743",
    "#fff2c0",
    "#d6a437",
    "#76500f",
    "#c4933a",
    "#55380a",
  ],
  gunmetal: [
    "#1d2225",
    "#59646a",
    "#b0bbc0",
    "#545f65",
    "#1b2124",
    "#48535a",
    "#121618",
  ],
  bronze: [
    "#2b2515",
    "#6f6343",
    "#bcae84",
    "#695d3c",
    "#2a2413",
    "#574c2f",
    "#1b170c",
  ],
  black: [
    "#0c0e0f",
    "#33393d",
    "#7c868b",
    "#282d30",
    "#0b0d0e",
    "#22272a",
    "#070808",
  ],
};

export function getFinish(color: string): Finish {
  const name = normalize(color);
  if (/\bor\b|gold|dore/.test(name)) return "gold";
  if (name.includes("bronze") || name.includes("cuivre")) return "bronze";
  if (name.includes("metallique") || name.includes("noir")) return "gunmetal";
  return "chrome";
}
