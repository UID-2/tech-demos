import type { LandmarkKind } from "./schema.ts";

export type ShopSpec = {
  name: string;
  sign: string;
  signature: string;
};

export type PresetDefinition = {
  id: string;
  title: string;
  aliases: string[];
  inspiredBy: string;
  seed: number;
  street: string;
  avenue: string;
  busLabel: string;
  busLine: string;
  taxiColor?: number;
  leftTraffic?: boolean;
  landmark: {
    name: string;
    sign: string;
    signature: string;
    kind: LandmarkKind;
    wall: number;
    trim: number;
    floors: number;
  };
  plaza: {
    name: string;
    sign: string;
    signature: string;
  };
  shops: ShopSpec[];
  wallPalette: number[];
  trimPalette: number[];
  label: "Artistic interpretation" | "Fictional scene";
};

export const PRESETS: PresetDefinition[] = [
  {
    id: "empire-state-building",
    title: "Empire State Building",
    aliases: [
      "Empire State Building",
      "Empire State",
      "Midtown Manhattan",
      "Manhattan",
      "New York",
      "NYC",
    ],
    inspiredBy: "Empire State Building, New York",
    seed: 1931,
    street: "FIFTH",
    avenue: "34TH",
    busLabel: "CITY",
    busLine: "4",
    taxiColor: 0xf5c518,
    landmark: {
      name: "Empire State Building",
      sign: "EMPIRE",
      signature: "An artistic interpretation of a stepped Art Deco tower",
      kind: "deco",
      wall: 0xd8c4a0,
      trim: 0x8a5a32,
      floors: 3,
    },
    plaza: {
      name: "Herald Lawn",
      sign: "LAWN",
      signature: "A fictional plaza with trees facing the tower",
    },
    shops: [
      {
        name: "Corner Café",
        sign: "CAFE",
        signature: "A fictional café with a striped awning",
      },
      {
        name: "Lantern Books",
        sign: "BOOKS",
        signature: "A fictional independent bookshop",
      },
      {
        name: "Fifth Florist",
        sign: "BLOOMS",
        signature: "A fictional flower stall under a brick cornice",
      },
      {
        name: "Midtown Bakery",
        sign: "BAKERY",
        signature: "A fictional bakery with warm stone walls",
      },
    ],
    wallPalette: [0xd8c4a0, 0xc4784a, 0xe8d2a8, 0xb85a3c, 0xf0e0c0],
    trimPalette: [0x8a5a32, 0x3d4f6f, 0x7a3030, 0x2f5d50],
    label: "Artistic interpretation",
  },
  {
    id: "shibuya-crossing",
    title: "Shibuya Crossing",
    aliases: [
      "Shibuya Crossing",
      "Shibuya",
      "Hachiko",
      "Hachikō",
      "Scramble Crossing",
      "Tokyo",
    ],
    inspiredBy: "Shibuya Crossing, Tokyo",
    seed: 1958,
    street: "SCRAMBLE",
    avenue: "DOGEN",
    busLabel: "LOOP",
    busLine: "8",
    leftTraffic: true,
    landmark: {
      name: "Shibuya Crossing",
      sign: "SHIBUYA",
      signature: "An artistic interpretation of a neon crossing and station plaza",
      kind: "neon",
      wall: 0x2b3348,
      trim: 0xff4f9a,
      floors: 3,
    },
    plaza: {
      name: "Hachiko Plaza",
      sign: "PLAZA",
      signature: "A fictional plaza beside the scramble",
    },
    shops: [
      {
        name: "Neon Ramen",
        sign: "RAMEN",
        signature: "A fictional ramen shop with a bright sign",
      },
      {
        name: "Capsule Mart",
        sign: "MART",
        signature: "A fictional convenience shop",
      },
      {
        name: "Arcade Loft",
        sign: "ARCADE",
        signature: "A fictional arcade with stacked neon",
      },
      {
        name: "Kissaten",
        sign: "KISSATEN",
        signature: "A fictional coffee house",
      },
    ],
    wallPalette: [0x2f3b55, 0x3d4a6b, 0x243044, 0x4a3358, 0x1f2a3d],
    trimPalette: [0xff4f9a, 0x4de0ff, 0xffd24a, 0x7cffb2],
    label: "Artistic interpretation",
  },
  {
    id: "eiffel-tower",
    title: "Eiffel Tower",
    aliases: ["Eiffel Tower", "Eiffel", "Paris", "Champ de Mars"],
    inspiredBy: "Eiffel Tower, Paris",
    seed: 1889,
    street: "SUFFREN",
    avenue: "MARS",
    busLabel: "RIVE",
    busLine: "6",
    landmark: {
      name: "Eiffel Tower",
      sign: "EIFFEL",
      signature: "An artistic lattice tower kept inside the camera bounds",
      kind: "lattice",
      wall: 0x6b5344,
      trim: 0xc4a574,
      floors: 2,
    },
    plaza: {
      name: "Champ Lawn",
      sign: "LAWN",
      signature: "A fictional tree-filled plaza facing the tower",
    },
    shops: [
      {
        name: "Seine Café",
        sign: "CAFE",
        signature: "A fictional café with a cream facade",
      },
      {
        name: "Tiled Books",
        sign: "LIVRES",
        signature: "A fictional bookshop under a tiled roof",
      },
      {
        name: "Market Stall",
        sign: "MARCHE",
        signature: "A fictional neighborhood market",
      },
      {
        name: "Patisserie",
        sign: "TARTS",
        signature: "A fictional pastry shop",
      },
    ],
    wallPalette: [0xf0e2c8, 0xe8d4b0, 0xf6ead4, 0xddc7a4, 0xf3e6cc],
    trimPalette: [0xb5523a, 0x3f6b58, 0x8a4b32, 0x4a5d78],
    label: "Artistic interpretation",
  },
  {
    id: "maple-square",
    title: "Fictional Maple Square",
    aliases: ["Fictional Maple Square", "Maple Square", "Maple"],
    inspiredBy: "Fictional Maple Square",
    seed: 404,
    street: "MAPLE",
    avenue: "OAK",
    busLabel: "TOWN",
    busLine: "2",
    landmark: {
      name: "Maple Square Hall",
      sign: "MAPLE",
      signature: "A fictional brick hall on the square",
      kind: "market",
      wall: 0xc46a4a,
      trim: 0x3f6f62,
      floors: 2,
    },
    plaza: {
      name: "Fountain Plaza",
      sign: "FOUNTAIN",
      signature: "A fictional fountain plaza",
    },
    shops: [
      {
        name: "Maple Bakery",
        sign: "BAKERY",
        signature: "A fictional bakery with a pastel awning",
      },
      {
        name: "Oak Bookshop",
        sign: "BOOKS",
        signature: "A fictional neighborhood bookshop",
      },
      {
        name: "Porch Café",
        sign: "CAFE",
        signature: "A fictional café on the square",
      },
      {
        name: "Corner Grocer",
        sign: "GROCER",
        signature: "A fictional grocer with brick walls",
      },
    ],
    wallPalette: [0xc46a4a, 0xe7b7c8, 0xb7d4c8, 0xf0d7a8, 0xd9a07a],
    trimPalette: [0x3f6f62, 0x7a4b6b, 0x3d5a80, 0xa14b3a],
    label: "Fictional scene",
  },
];

export const SAMPLE_BUTTONS = [
  {
    id: "luna-cinema",
    title: "Luna Cinema",
    aliases: ["Luna Cinema", "Luna", "Luna Street"],
  },
  {
    id: "tidewick",
    title: "Tidewick",
    aliases: ["Tidewick", "West Pier"],
  },
] as const;
