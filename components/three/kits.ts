import { slugify } from "@/components/pen/cutouts";

// The pen kits as 3D parts, measured on the photos of the hardware. Every distance is
// in pixels of the cutout in public/hardware (about 93 per centimeter): x goes from the
// tip to the other end, r is the distance to the axis of the pen.

// [x, r]
export type Point = [number, number];

export type Finish =
  // The metal of the kit
  | "metal"
  // Same metal, brushed
  | "satin"
  | "black"
  | "rubber"
  | "lead"
  | "steel"
  // Bottom of grooves and slots
  | "groove";

// A part turned on the lathe, from left to right
export type Turned = {
  finish: Finish;
  points: Point[];
  // Join the points with a curve instead of straight lines
  smooth?: boolean;
  // Radius of the rounded corners
  round?: number;
  // Flat sides, and how flat they are at each x (0 to 1)
  facets?: { sides: number; depth: Point[] };
};

export type Clip = {
  // Distance from the axis of the pen to the middle of the clip, along x
  height: Point[];
  // Half of its width, along x
  width: Point[];
  thickness: number;
  // Height of the crown on its top, as a share of the thickness
  crown?: number;
  // The far end is free and round, instead of going into the cap
  tail?: boolean;
};

// A shape laid on the surface of the pen, `angle` degrees around it from the clip
export type Inlay = {
  x0: number;
  x1: number;
  // Distance to the axis at x0, and at x1 when it is not the same
  r0: number;
  r1?: number;
  angle: number;
  // Half of its width
  width: number;
  finish: Finish;
};

export type Ball = {
  finish: Finish;
  x: number;
  // Distance to the axis
  r: number;
  radius: number;
  angle: number;
  // Radius of the rod that holds it, if any
  stem?: number;
  flatten?: number;
};

export type Block = {
  finish: Finish;
  x0: number;
  x1: number;
  r0: number;
  r1: number;
  width: number;
  angle: number;
  // Number of ridges across the top
  ridges?: number;
};

export type Wood = { points: Point[] };

export type Kit = {
  woods: Wood[];
  turned: Turned[];
  clip?: Clip;
  inlays?: Inlay[];
  balls?: Ball[];
  blocks?: Block[];
};

export type Metal = { color: number; roughness: number };

const METALS = {
  chrome: { color: 0xeceef0, roughness: 0.07 },
  silver: { color: 0xe4e5e6, roughness: 0.2 },
  gold: { color: 0xf5cd80, roughness: 0.1 },
  paleGold: { color: 0xf6d596, roughness: 0.09 },
  roseGold: { color: 0xf3c295, roughness: 0.2 },
  nickel: { color: 0xa9a49b, roughness: 0.24 },
  gunmetal: { color: 0x8d8981, roughness: 0.2 },
  darkChrome: { color: 0x5f5c5c, roughness: 0.09 },
  graphite: { color: 0x7a7373, roughness: 0.2 },
  bronze: { color: 0x86805f, roughness: 0.24 },
} satisfies Record<string, Metal>;

// A groove turned into a part, as a thin dark ring just above its surface
const groove = (x: number, r: number, width = 2.4): Turned => ({
  finish: "groove",
  round: 0,
  points: [
    [x - width / 2, r - 2],
    [x - width / 2, r + 0.35],
    [x + width / 2, r + 0.35],
    [x + width / 2, r - 2],
  ],
});

// A half-round ring
const bead = (x: number, r: number, size: number, finish: Finish = "metal") =>
  ({
    finish,
    smooth: true,
    points: [
      [x - size, r - size],
      [x - size * 0.8, r - size * 0.36],
      [x, r],
      [x + size * 0.8, r - size * 0.36],
      [x + size, r - size],
    ],
  }) satisfies Turned;

// The slim twist pens share their tip
const slimTip = (end: number, r: number): Turned[] => [
  {
    finish: "steel",
    round: 1.2,
    points: [
      [6, 0],
      [7, 1.8],
      [16, 6],
      [24, 8],
      [24, 0],
    ],
  },
  {
    finish: "metal",
    round: 2,
    points: [
      [20, 0],
      [20, 8.5],
      [27, 11.5],
      [end - 9, r - 2],
      [end - 4, r],
      [end, r],
      [end, 0],
    ],
  },
];

const classicFlat: Kit = {
  woods: [
    {
      points: [
        [203, 39.5],
        [290, 44.5],
        [420, 48.5],
        [560, 50],
        [705, 50],
      ],
    },
    {
      points: [
        [752, 50],
        [860, 50],
        [1010, 49],
        [1130, 45.5],
        [1248, 39.5],
      ],
    },
  ],
  turned: [
    ...slimTip(204, 39.5),
    ...[704.5, 717, 729, 741].map(
      (x): Turned => ({
        finish: "metal",
        round: 2.2,
        points: [
          [x, 45],
          [x, 51.5],
          [x + 11, 51.5],
          [x + 11, 45],
        ],
      }),
    ),
    {
      finish: "groove",
      points: [
        [705, 48.5],
        [752, 48.5],
      ],
    },
    {
      finish: "metal",
      round: 2.5,
      points: [
        [1246, 0],
        [1246, 40.5],
        [1264, 39],
        [1267, 35],
        [1268, 0],
      ],
    },
  ],
  clip: {
    thickness: 8,
    crown: 0.6,
    height: [
      [862, 61],
      [880, 56.5],
      [905, 56],
      [1000, 60.5],
      [1120, 62.5],
      [1200, 59],
      [1236, 51],
      [1250, 45],
      [1259, 34],
    ],
    width: [
      [862, 14],
      [880, 15.5],
      [912, 18],
      [970, 22],
      [1040, 24.5],
      [1110, 26],
      [1200, 26.5],
      [1259, 25],
    ],
  },
};

const classicRound: Kit = {
  woods: [
    {
      points: [
        [200, 40],
        [290, 45.5],
        [430, 50],
        [560, 51],
        [695, 50.5],
      ],
    },
    {
      points: [
        [745, 51],
        [860, 53],
        [1000, 53],
        [1130, 48],
        [1254, 39.5],
      ],
    },
  ],
  turned: [
    ...slimTip(202, 40),
    {
      finish: "groove",
      points: [
        [695, 48],
        [746, 48],
      ],
    },
    ...[700, 710, 720, 730, 740].map((x) => bead(x, 53, 4.9)),
    {
      finish: "metal",
      smooth: true,
      points: [
        [1252, 39],
        [1256, 40],
        [1266, 38.5],
        [1280, 32.5],
        [1292, 24],
        [1300, 15],
        [1305, 6],
        [1306, 0],
      ],
    },
  ],
  clip: {
    thickness: 8,
    crown: 0.9,
    height: [
      [846, 65],
      [866, 60],
      [895, 58.5],
      [1000, 64],
      [1120, 66],
      [1200, 62],
      [1240, 53],
      [1258, 45],
      [1270, 32],
    ],
    width: [
      [846, 11],
      [864, 12.5],
      [900, 15.5],
      [960, 20],
      [1060, 23],
      [1120, 25],
      [1190, 25.5],
      [1270, 22],
    ],
  },
};

const european: Kit = {
  woods: [
    {
      points: [
        [203, 40.5],
        [320, 48.5],
        [480, 55],
        [620, 56],
        [761, 52.5],
      ],
    },
    {
      points: [
        [814, 56.5],
        [920, 58.5],
        [1040, 58],
        [1160, 54],
        [1264, 46.5],
      ],
    },
  ],
  turned: [
    {
      finish: "steel",
      points: [
        [5, 0],
        [6, 2],
        [20, 7],
        [26, 8],
      ],
    },
    {
      finish: "metal",
      round: 2,
      points: [
        [17, 0],
        [17, 7],
        [26, 10],
        [196, 39.5],
        [204, 40.5],
        [204, 0],
      ],
    },
    {
      finish: "metal",
      round: 3,
      points: [
        [760, 45],
        [760, 59.5],
        [766, 61],
        [789, 61],
        [789, 45],
      ],
    },
    {
      finish: "black",
      points: [
        [788, 58.5],
        [796, 58.5],
      ],
    },
    {
      finish: "metal",
      round: 3,
      points: [
        [795, 45],
        [795, 61],
        [811, 61],
        [815, 59.5],
        [815, 45],
      ],
    },
    {
      finish: "metal",
      smooth: true,
      points: [
        [1262, 45.5],
        [1266, 46.5],
        [1280, 43],
        [1296, 36],
        [1308, 28],
        [1318, 18.5],
        [1325, 7.5],
        [1326.5, 0],
      ],
    },
  ],
  clip: {
    thickness: 9,
    crown: 0.8,
    height: [
      [853, 72],
      [876, 66],
      [910, 64],
      [1010, 69],
      [1130, 72],
      [1208, 67],
      [1246, 58],
      [1266, 50],
      [1282, 34],
    ],
    width: [
      [853, 18],
      [880, 20.5],
      [930, 20],
      [1040, 18.5],
      [1180, 17],
      [1282, 16],
    ],
  },
};

// The cigar pen and its mechanical pencil
const cigar = (pencil: boolean, button: boolean): Kit => ({
  woods: [
    {
      points: [
        [233, 50.5],
        [330, 57.5],
        [470, 63],
        [600, 63],
        [725, 59.5],
      ],
    },
    {
      points: [
        [783, 63.5],
        [890, 66],
        [1010, 65],
        [1130, 60.5],
        [1233, 54],
      ],
    },
  ],
  turned: [
    pencil
      ? {
          finish: "lead",
          round: 0.8,
          points: [
            [5, 0],
            [6, 3],
            [30, 3.2],
          ],
        }
      : {
          finish: "steel",
          points: [
            [6, 0],
            [7, 2],
            [22, 8],
            [30, 10],
          ],
        },
    {
      finish: "metal",
      round: 1.6,
      points: pencil
        ? [
            [23, 0],
            [24, 4.5],
            [44, 12],
            [192, 46],
            [192, 0],
          ]
        : [
            [22, 0],
            [22, 8.5],
            [30, 12],
            [192, 47],
            [192, 0],
          ],
    },
    {
      finish: "groove",
      points: [
        [191, 45.5],
        [196, 45.5],
      ],
    },
    {
      finish: "metal",
      round: 2,
      points: [
        [194.5, 40],
        [194.5, 47.5],
        [213, 50.5],
        [213, 40],
      ],
    },
    {
      finish: "black",
      round: 1.5,
      points: [
        [213, 40],
        [213, 50],
        [234, 51],
        [234, 40],
      ],
    },
    {
      finish: "metal",
      round: 2,
      points: [
        [724, 50],
        [724, 60.5],
        [734, 60.5],
        [734, 50],
      ],
    },
    {
      finish: "black",
      smooth: true,
      points: [
        [733, 57.5],
        [738, 60.5],
        [746, 64],
        [756, 65.5],
        [772, 65.5],
      ],
    },
    {
      finish: "metal",
      round: 2.5,
      points: [
        [771, 50],
        [771, 66.5],
        [784, 65.5],
        [784, 50],
      ],
    },
    {
      finish: "black",
      round: 7,
      points: [
        [1231, 40],
        [1231, 54.5],
        [1256, 52.5],
        [button ? 1277 : 1281, 45.5],
        [button ? 1279 : 1288, 0],
      ],
    },
    ...(button
      ? [
          {
            finish: "metal",
            round: 4,
            points: [
              [1272, 0],
              [1274, 42.5],
              [1284, 40],
              [1293, 32],
              [1296, 0],
            ],
          } satisfies Turned,
        ]
      : []),
  ],
  clip: {
    thickness: 8.5,
    crown: 0.25,
    height: [
      [852, 87],
      [872, 79],
      [905, 73],
      [950, 72.5],
      [1040, 79],
      [1130, 85],
      [1180, 83],
      [1212, 76],
      [1234, 64],
      [1250, 46],
    ],
    width: [
      [852, 20],
      [872, 21.5],
      [1250, 21.5],
    ],
  },
});

const executive: Kit = {
  woods: [
    {
      points: [
        [290, 48.5],
        [400, 53.5],
        [560, 57],
        [740, 57],
        [880, 52.5],
        [984, 47.5],
      ],
    },
  ],
  turned: [
    {
      finish: "lead",
      points: [
        [2, 0],
        [2.5, 2],
        [14, 2.2],
      ],
    },
    {
      finish: "metal",
      round: 2,
      points: [
        [6, 0],
        [6, 7],
        [20, 10],
        [201, 38.5],
        [201, 0],
      ],
    },
    {
      finish: "black",
      round: 1.5,
      points: [
        [200, 30],
        [200, 38],
        [235, 43.5],
        [268, 46],
        [268, 30],
      ],
    },
    {
      finish: "metal",
      round: 1.5,
      points: [
        [267, 40],
        [267, 47.5],
        [274, 47.5],
        [274, 40],
      ],
    },
    bead(280, 52.5, 6),
    {
      finish: "metal",
      round: 1.5,
      points: [
        [285, 40],
        [285, 48.5],
        [291, 48.5],
        [291, 40],
      ],
    },
    {
      finish: "metal",
      smooth: true,
      points: [
        [983, 48],
        [1010, 47.2],
        [1050, 46.8],
        [1090, 47.3],
        [1130, 49.8],
        [1160, 52.6],
        [1179, 53.4],
      ],
    },
    bead(999, 49.5, 5),
    bead(1035, 50, 5.5),
    {
      finish: "metal",
      round: 1,
      points: [
        [983, 30],
        [983, 48],
        [985, 48],
      ],
    },
    groove(1179.5, 50.5, 3),
    {
      finish: "metal",
      round: 6,
      points: [
        [1181, 40],
        [1181, 53],
        [1192, 51],
        [1203, 43],
        [1208, 0],
      ],
    },
  ],
  clip: {
    thickness: 9,
    crown: 1.1,
    height: [
      [614, 72],
      [636, 64.5],
      [660, 63.5],
      [760, 68],
      [860, 70],
      [930, 64],
      [968, 58.5],
      [988, 53],
      [1004, 42],
    ],
    width: [
      [614, 9],
      [632, 16],
      [642, 17.5],
      [664, 15],
      [695, 12.5],
      [740, 13],
      [800, 16],
      [860, 21],
      [920, 26],
      [1004, 29],
    ],
  },
};

const bolt: Kit = {
  woods: [
    {
      points: [
        [278, 51.5],
        [400, 57],
        [560, 59.5],
        [720, 59],
        [840, 55],
        [913, 52],
      ],
    },
  ],
  turned: [
    {
      finish: "steel",
      round: 2,
      points: [
        [6, 0],
        [7, 3],
        [34, 11],
        [40, 11],
      ],
    },
    {
      finish: "metal",
      smooth: true,
      points: [
        [35, 0],
        [35.5, 11.5],
        [37, 14],
        [60, 22],
        [100, 32],
        [150, 41.5],
        [201, 47.5],
      ],
    },
    groove(202, 47.2, 2.6),
    {
      finish: "metal",
      round: 1.2,
      points: [
        [203, 40],
        [203, 48.2],
        [241, 50.5],
        [241, 40],
      ],
    },
    groove(242.5, 50, 2.6),
    {
      finish: "metal",
      round: 1.2,
      points: [
        [244, 40],
        [244, 51],
        [279, 52],
        [279, 40],
      ],
    },
    {
      finish: "metal",
      round: 1.5,
      points: [
        [911, 40],
        [911, 52.5],
        [1264, 51.5],
        [1264, 40],
      ],
    },
    groove(943, 52.3),
    groove(953, 52.3),
    groove(985, 52.2),
    groove(1218, 51.6, 2),
    {
      finish: "groove",
      points: [
        [1263, 49],
        [1269, 49],
      ],
    },
    {
      finish: "metal",
      round: 4,
      points: [
        [1267, 40],
        [1267, 52],
        [1316, 51.5],
        [1322, 47],
        [1323, 0],
      ],
    },
    {
      finish: "rubber",
      smooth: true,
      points: [
        [1320, 33],
        [1334, 34],
        [1346, 33],
        [1358, 28.5],
        [1368, 20],
        [1374, 10],
        [1376, 0],
      ],
    },
  ],
  clip: {
    thickness: 10,
    crown: 0.5,
    tail: true,
    height: [
      [794, 77],
      [815, 68],
      [840, 62.5],
      [870, 62.5],
      [1000, 72],
      [1120, 82],
      [1150, 82.5],
      [1172, 77],
      [1192, 65],
      [1206, 58.5],
      [1262, 57],
    ],
    width: [
      [794, 10],
      [815, 14],
      [850, 16],
      [1150, 19],
      [1190, 20],
      [1262, 20],
    ],
  },
  inlays: [{ x0: 1046, x1: 1178, r0: 52.5, angle: 84, width: 11, finish: "groove" }],
  balls: [
    {
      finish: "metal",
      x: 1060,
      r: 79,
      radius: 22.5,
      angle: 84,
      stem: 9,
    },
    { finish: "steel", x: 1216, r: 60, radius: 12.5, angle: 0, flatten: 0.55 },
    { finish: "steel", x: 1243, r: 60, radius: 12.5, angle: 0, flatten: 0.55 },
  ],
};

const sketch: Kit = {
  woods: [
    {
      points: [
        [213, 54],
        [330, 63],
        [500, 69.5],
        [680, 70.5],
        [860, 67],
        [1000, 61],
        [1094, 56],
      ],
    },
  ],
  turned: [
    {
      finish: "lead",
      round: 2,
      points: [
        [5, 0],
        [6, 3],
        [52, 15],
        [62, 15],
      ],
    },
    {
      finish: "metal",
      round: 2.5,
      points: [
        [49, 12],
        [50, 18],
        [66, 26],
        [152, 41],
        [152, 20],
      ],
    },
    ...[154, 166, 178].map(
      (x, i): Turned => ({
        finish: "metal",
        round: 3,
        points: [
          [x, 30],
          [x, 41 + i * 2.6],
          [x + 11, 43.5 + i * 2.6],
          [x + 11, 30],
        ],
      }),
    ),
    {
      finish: "groove",
      points: [
        [152, 39],
        [190, 46],
      ],
    },
    {
      finish: "metal",
      round: 1.5,
      points: [
        [190, 30],
        [190, 48.5],
        [214, 54.5],
        [214, 30],
      ],
    },
    {
      finish: "metal",
      round: 3,
      points: [
        [1093, 30],
        [1093, 57],
        [1109, 56],
        [1109, 0],
      ],
    },
    {
      finish: "metal",
      round: 5,
      points: [
        [1108, 20],
        [1108, 32],
        [1140, 31],
        [1192, 30],
        [1196, 0],
      ],
    },
    groove(1141, 31, 1.8),
  ],
  clip: {
    thickness: 9,
    crown: 0.9,
    height: [
      [694, 87],
      [715, 79],
      [745, 76.5],
      [860, 81],
      [980, 81],
      [1050, 72],
      [1086, 60],
      [1102, 50],
    ],
    width: [
      [694, 14],
      [712, 24],
      [724, 25],
      [750, 21.5],
      [785, 17.5],
      [840, 16.5],
      [920, 19],
      [1010, 24.5],
      [1102, 31],
    ],
  },
  inlays: [0, 120, 240].map((angle) => ({
    x0: 56,
    x1: 108,
    r0: 21.6,
    r1: 33.6,
    angle: angle + 60,
    width: 1.6,
    finish: "groove" as const,
  })),
};

const multi: Kit = {
  woods: [
    {
      points: [
        [135, 56.5],
        [250, 59],
        [410, 60],
        [560, 59.5],
        [681, 57.5],
      ],
    },
  ],
  turned: [
    {
      finish: "steel",
      points: [
        [6, 0],
        [7, 2],
        [24, 8.5],
        [30, 10],
      ],
    },
    {
      finish: "metal",
      round: 2.5,
      points: [
        [23, 0],
        [24, 10],
        [124, 51.5],
        [136, 57],
        [136, 0],
      ],
    },
    {
      finish: "metal",
      round: 1.5,
      points: [
        [680, 40],
        [680, 57.5],
        [713, 54],
        [713, 40],
      ],
    },
    groove(714, 53.3, 2.2),
    {
      finish: "metal",
      round: 5,
      points: [
        [715, 40],
        [715, 53.5],
        [1240, 50],
        [1298, 49.5],
        [1306, 43],
        [1306, 0],
      ],
    },
    {
      finish: "metal",
      round: 5,
      points: [
        [1305, 15],
        [1305, 26.5],
        [1345, 26],
        [1347, 0],
      ],
    },
  ],
  clip: {
    thickness: 8,
    crown: 0.4,
    height: [
      [762, 58.5],
      [785, 59],
      [815, 64],
      [1000, 66.5],
      [1100, 66.5],
    ],
    width: [
      [762, 13],
      [785, 15],
      [1100, 16],
    ],
  },
  blocks: [
    { finish: "metal", x0: 1085, x1: 1238, r0: 44, r1: 68, width: 17, angle: 0 },
    {
      finish: "rubber",
      x0: 1116,
      x1: 1202,
      r0: 60,
      r1: 75,
      width: 10,
      angle: 0,
      ridges: 8,
    },
  ],
};

const vertex: Kit = {
  woods: [
    {
      points: [
        [319, 45],
        [430, 50],
        [600, 53],
        [760, 51.5],
        [930, 45],
      ],
    },
  ],
  turned: [
    {
      finish: "lead",
      points: [
        [5, 0],
        [6, 2],
        [28, 8],
        [34, 8],
      ],
    },
    {
      finish: "metal",
      smooth: true,
      facets: {
        sides: 6,
        depth: [
          [27, 0],
          [90, 0],
          [190, 0.9],
          [265, 1],
          [300, 0.5],
          [320, 0],
        ],
      },
      points: [
        [27, 0],
        [27.5, 9],
        [40, 13.5],
        [80, 21],
        [120, 28.5],
        [160, 36],
        [200, 43],
        [235, 47],
        [270, 48.5],
        [300, 47.5],
        [320, 45.5],
      ],
    },
    {
      finish: "metal",
      smooth: true,
      facets: {
        sides: 6,
        depth: [
          [929, 0],
          [948, 0.5],
          [985, 1],
          [1060, 1],
          [1116, 0.35],
        ],
      },
      points: [
        [929, 45.5],
        [948, 49.5],
        [975, 52],
        [1040, 52],
        [1075, 49.5],
        [1100, 45],
        [1116, 41],
      ],
    },
    {
      finish: "metal",
      round: 2,
      points: [
        [1115, 0],
        [1115, 41],
        [1118, 39],
        [1118, 0],
      ],
    },
    {
      finish: "metal",
      round: 3.5,
      points: [
        [1117, 20],
        [1117, 28.5],
        [1194, 28.5],
        [1197, 0],
      ],
    },
  ],
  clip: {
    thickness: 8,
    crown: 0.9,
    height: [
      [806, 63],
      [822, 58.5],
      [850, 57.5],
      [930, 61],
      [990, 59],
      [1040, 52],
      [1075, 43],
    ],
    width: [
      [806, 11],
      [822, 13.5],
      [880, 17],
      [940, 20],
      [1000, 23],
      [1075, 22],
    ],
  },
};

const KITS: Record<string, { kit: Kit; metal: Metal }> = {
  "classique-plat-chrome": { kit: classicFlat, metal: METALS.chrome },
  "classique-plat-metallique": { kit: classicFlat, metal: METALS.darkChrome },
  "classique-plat-or": { kit: classicFlat, metal: METALS.roseGold },
  "classique-rond-chrome": { kit: classicRound, metal: METALS.chrome },
  "classique-rond-metallique": { kit: classicRound, metal: METALS.graphite },
  "classique-rond-or": { kit: classicRound, metal: METALS.roseGold },
  "europeen-chrome": { kit: european, metal: METALS.chrome },
  "europeen-metallique": { kit: european, metal: METALS.nickel },
  "cigar-chrome": { kit: cigar(false, true), metal: METALS.chrome },
  "cigar-or": { kit: cigar(false, true), metal: METALS.gold },
  "portemine-cigar-chrome": { kit: cigar(true, false), metal: METALS.chrome },
  "portemine-cigar-or": { kit: cigar(true, true), metal: METALS.gold },
  "portemine-executive-or": { kit: executive, metal: METALS.paleGold },
  "bolt-action-chrome": { kit: bolt, metal: METALS.chrome },
  "bolt-action-metallique": { kit: bolt, metal: METALS.gunmetal },
  "mini-portemine-a-dessin-chrome": { kit: sketch, metal: METALS.chrome },
  "multifonction-4-en-1-chrome": { kit: multi, metal: METALS.silver },
  "multifonction-4-en-1-or": { kit: multi, metal: METALS.gold },
  "multifonction-4-en-1-bronze": { kit: multi, metal: METALS.bronze },
  "portemine-vertex-chrome": { kit: vertex, metal: METALS.silver },
};

// Null for hardware without a 3D model, such as the fountain pens and the razors
export function findKit(hardware: { name: string; color: string }) {
  const slug = slugify(`${hardware.name} ${hardware.color}`);
  return Object.hasOwn(KITS, slug) ? KITS[slug] : null;
}
