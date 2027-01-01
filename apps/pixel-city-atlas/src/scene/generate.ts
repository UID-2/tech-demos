import {
  BLOCK_SIZE,
  GENERATED_BOUNDS,
  pixelSign,
  validateScene,
  type Block,
  type GeneratedScene,
  type LandmarkKind,
  type Place,
  type SubjectKind,
} from "./schema.ts";
import { PRESETS, SAMPLE_BUTTONS, type PresetDefinition, type ShopSpec } from "./presets.ts";
import { SAMPLE_PLANS } from "./samples.ts";

export type SceneSource = "offline" | "sample" | "fallback" | "live";

export type ResolvedScene = {
  scene: GeneratedScene | typeof SAMPLE_PLANS.luna | typeof SAMPLE_PLANS.tidewick;
  kind: "generated" | "luna" | "tidewick";
  source: SceneSource;
  label: "Artistic interpretation" | "Fictional scene";
  notice?: string;
  offerImaginary?: boolean;
  query: string;
};

export type LayoutInput = {
  title: string;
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
  plaza: { name: string; sign: string; signature: string };
  shops: ShopSpec[];
  wallPalette: number[];
  trimPalette: number[];
  subject: { kind: SubjectKind; inspiredBy: string; source?: string };
};

export function normalizeQuery(input: string): string {
  return input
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ");
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2147483647;
}

function matchesAlias(query: string, alias: string): boolean {
  const normalized = normalizeQuery(alias);
  if (query === normalized) return true;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(query);
}

export function matchPreset(query: string): PresetDefinition | null {
  const normalized = normalizeQuery(query);
  if (!normalized) return null;
  for (const preset of PRESETS) {
    if (normalizeQuery(preset.id) === normalized || normalizeQuery(preset.title) === normalized) {
      return preset;
    }
    if (preset.aliases.some((alias) => normalizeQuery(alias) === normalized)) {
      return preset;
    }
  }
  for (const preset of PRESETS) {
    if (preset.aliases.some((alias) => matchesAlias(normalized, alias))) {
      return preset;
    }
  }
  return null;
}

export function matchSample(query: string): "luna" | "tidewick" | null {
  const normalized = normalizeQuery(query);
  if (!normalized) return null;
  for (const sample of SAMPLE_BUTTONS) {
    if (
      normalizeQuery(sample.id) === normalized ||
      normalizeQuery(sample.title) === normalized ||
      sample.aliases.some((alias) => normalizeQuery(alias) === normalized)
    ) {
      return sample.id === "luna-cinema" ? "luna" : "tidewick";
    }
  }
  for (const sample of SAMPLE_BUTTONS) {
    if (sample.aliases.some((alias) => matchesAlias(normalized, alias))) {
      return sample.id === "luna-cinema" ? "luna" : "tidewick";
    }
  }
  return null;
}

function frontAnchor(i: number, j: number, slot: number): [number, number, number] {
  const a = i * BLOCK_SIZE + 180 + slot * 18;
  const b = j * BLOCK_SIZE + 574;
  return [a, b, 4];
}

function sidewalkLoop(i: number, j: number): [number, number, number, number][] {
  const a = i * BLOCK_SIZE;
  const b = j * BLOCK_SIZE;
  return [
    [0, a + 200, b + 602, 4],
    [6, a + 520, b + 602, 4],
    [8, a + 520, b + 602, 4],
    [14, a + 602, b + 500, 4],
    [20, a + 602, b + 200, 4],
    [26, a + 500, b + 116, 4],
    [32, a + 200, b + 116, 4],
    [38, a + 116, b + 200, 4],
    [44, a + 116, b + 500, 4],
    [50, a + 200, b + 602, 4],
  ];
}

export function layoutScene(input: LayoutInput): GeneratedScene {
  const rng = mulberry32(input.seed);
  const shops = input.shops.slice(0, 5);
  while (shops.length < 4) {
    shops.push({
      name: `Shop ${shops.length + 1}`,
      sign: `SHOP${shops.length + 1}`,
      signature: "A fictional neighborhood shop",
    });
  }

  const cells: { i: number; j: number; kind: Block["kind"]; shopIndex?: number }[] = [
    { i: 2, j: 2, kind: "landmark" },
    { i: 1, j: 2, kind: "shops", shopIndex: 0 },
    { i: 2, j: 1, kind: "shops", shopIndex: 1 },
    { i: 3, j: 2, kind: "shops", shopIndex: 2 },
    { i: 2, j: 3, kind: "shops", shopIndex: 3 },
    { i: 1, j: 1, kind: "plaza" },
  ];
  if (shops[4]) cells.push({ i: 3, j: 3, kind: "shops", shopIndex: 4 });

  const places: Place[] = [];
  const blocks: Block[] = [];

  const addPlace = (
    id: string,
    name: string,
    at: [number, number, number],
    aim: [number, number],
    signature: string,
  ) => {
    places.push({ id, name, at, aim, fiction: true, signature });
  };

  addPlace(
    "landmark",
    input.landmark.name,
    frontAnchor(2, 2, 0),
    [0, -220],
    input.landmark.signature,
  );
  blocks.push({
    i: 2,
    j: 2,
    kind: "landmark",
    place: "landmark",
    sign: pixelSign(input.landmark.sign),
    floors: input.landmark.floors,
    wall: input.landmark.wall,
    trim: input.landmark.trim,
    landmark: input.landmark.kind,
  });

  for (const cell of cells) {
    if (cell.kind !== "shops" || cell.shopIndex === undefined) continue;
    const shop = shops[cell.shopIndex];
    if (!shop) continue;
    const id = `shop-${cell.shopIndex + 1}`;
    addPlace(id, shop.name, frontAnchor(cell.i, cell.j, cell.shopIndex), [0, -80], shop.signature);
    blocks.push({
      i: cell.i,
      j: cell.j,
      kind: "shops",
      place: id,
      sign: pixelSign(shop.sign),
      floors: 1 + Math.floor(rng() * 3),
      wall: pick(rng, input.wallPalette),
      trim: pick(rng, input.trimPalette),
    });
  }

  addPlace(
    "plaza",
    input.plaza.name,
    [1 * BLOCK_SIZE + 368, 1 * BLOCK_SIZE + 368, 4],
    [0, -48],
    input.plaza.signature,
  );
  blocks.push({
    i: 1,
    j: 1,
    kind: "plaza",
    place: "plaza",
    sign: pixelSign(input.plaza.sign),
    floors: 1,
    wall: pick(rng, input.wallPalette),
    trim: pick(rng, input.trimPalette),
  });

  const scene: GeneratedScene = {
    engine: "studio",
    title: input.title.slice(0, 80),
    lang: "en",
    seed: input.seed,
    bounds: [...GENERATED_BOUNDS],
    street: input.street,
    avenue: input.avenue,
    busLabel: input.busLabel,
    busLine: input.busLine,
    start: "landmark",
    places,
    pixelMyBlock: {
      subject: input.subject,
      blocks,
      commuter: {
        name: "Alex",
        nodes: sidewalkLoop(2, 2),
      },
    },
  };
  if (input.taxiColor !== undefined) scene.taxiColor = input.taxiColor;
  return scene;
}

export function generatePreset(preset: PresetDefinition): GeneratedScene {
  return layoutScene({
    title: preset.title,
    seed: preset.seed,
    street: preset.street,
    avenue: preset.avenue,
    busLabel: preset.busLabel,
    busLine: preset.busLine,
    taxiColor: preset.taxiColor,
    leftTraffic: preset.leftTraffic,
    landmark: preset.landmark,
    plaza: preset.plaza,
    shops: preset.shops,
    wallPalette: preset.wallPalette,
    trimPalette: preset.trimPalette,
    subject: {
      kind: "preset",
      inspiredBy: preset.inspiredBy,
      source: "offline",
    },
  });
}

const IMAGINARY_SHOPS: ShopSpec[] = [
  { name: "Lantern Café", sign: "CAFE", signature: "A fictional café invented for this block" },
  { name: "Paper Kite Books", sign: "BOOKS", signature: "A fictional bookshop" },
  { name: "Nightjar Bakery", sign: "BAKERY", signature: "A fictional bakery" },
  { name: "Tin Whistle Florist", sign: "BLOOMS", signature: "A fictional florist" },
  { name: "Harbor & Pine", sign: "GOODS", signature: "A fictional general store" },
];

export function generateImaginary(query: string, kind: SubjectKind = "imaginary"): GeneratedScene {
  const normalized = normalizeQuery(query);
  const seed = hashSeed(normalized || "imaginary");
  const rng = mulberry32(seed);
  const title = query.trim().slice(0, 80) || "Imaginary Block";
  const landmarkKinds: LandmarkKind[] = ["deco", "neon", "station", "lattice", "market"];
  return layoutScene({
    title,
    seed,
    street: "LANE",
    avenue: "ROW",
    busLabel: "LOCAL",
    busLine: String(1 + Math.floor(rng() * 9)),
    landmark: {
      name: `${title} Hall`,
      sign: pixelSign(title),
      signature: "A fictional landmark invented for this neighborhood",
      kind: pick(rng, landmarkKinds),
      wall: pick(rng, [0xd8c4a0, 0xc46a4a, 0x3d4a6b, 0xf0e2c8]),
      trim: pick(rng, [0x8a5a32, 0xff4f9a, 0x3f6f62, 0x4a5d78]),
      floors: 1 + Math.floor(rng() * 3),
    },
    plaza: {
      name: "Pocket Plaza",
      sign: "PLAZA",
      signature: "A fictional plaza",
    },
    shops: IMAGINARY_SHOPS,
    wallPalette: [0xd8c4a0, 0xc46a4a, 0xe7b7c8, 0x3d4a6b, 0xf0e2c8],
    trimPalette: [0x8a5a32, 0x3f6f62, 0xff4f9a, 0x4a5d78],
    subject: {
      kind,
      inspiredBy: title,
      source: kind === "live" ? "live" : "offline",
    },
  });
}

export function defaultScene(): ResolvedScene {
  const preset = PRESETS[0];
  if (!preset) throw new Error("Missing default preset");
  return {
    scene: generatePreset(preset),
    kind: "generated",
    source: "offline",
    label: preset.label,
    query: preset.title,
  };
}

export function resolveOffline(query: string): ResolvedScene | { error: string } {
  const trimmed = query.trim();
  if (!trimmed) return { error: "Enter a neighborhood or landmark." };
  if (query.length > 100) return { error: "Use 100 characters or fewer." };

  const sample = matchSample(query);
  if (sample === "luna") {
    return {
      scene: SAMPLE_PLANS.luna,
      kind: "luna",
      source: "sample",
      label: "Fictional scene",
      query,
    };
  }
  if (sample === "tidewick") {
    return {
      scene: SAMPLE_PLANS.tidewick,
      kind: "tidewick",
      source: "sample",
      label: "Fictional scene",
      query,
    };
  }

  const preset = matchPreset(query);
  if (preset) {
    return {
      scene: generatePreset(preset),
      kind: "generated",
      source: "offline",
      label: preset.label,
      query,
    };
  }

  return {
    scene: SAMPLE_PLANS.luna,
    kind: "luna",
    source: "fallback",
    label: "Fictional scene",
    notice: "The offline demo does not know that place.",
    offerImaginary: true,
    query,
  };
}

export function imaginaryFromQuery(query: string): ResolvedScene {
  return {
    scene: generateImaginary(query, "imaginary"),
    kind: "generated",
    source: "offline",
    label: "Fictional scene",
    notice: "This neighborhood is entirely fictional.",
    query,
  };
}

export function assertValidGenerated(scene: GeneratedScene): GeneratedScene {
  const result = validateScene(scene, SAMPLE_PLANS);
  if (!result.ok) {
    throw new Error(result.errors.join("; "));
  }
  return scene;
}

