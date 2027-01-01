export const GENERATED_BOUNDS = [-2048, 512, 4096, 2560] as const;
export const MAX_SCENE_BYTES = 32 * 1024;
export const BLOCK_SIZE = 736;

export type SubjectKind = "preset" | "imaginary" | "live";
export type BlockKind = "shops" | "landmark" | "plaza";
export type LandmarkKind = "deco" | "neon" | "station" | "lattice" | "market";

export type Place = {
  id: string;
  name: string;
  at: [number, number, number];
  aim: [number, number];
  fiction: true;
  signature: string;
};

export type Block = {
  i: number;
  j: number;
  kind: BlockKind;
  place: string;
  sign: string;
  floors: number;
  wall: number;
  trim: number;
  landmark?: LandmarkKind;
};

export type Commuter = {
  name: string;
  nodes: [number, number, number, number][];
};

export type PixelMyBlock = {
  subject: {
    kind: SubjectKind;
    inspiredBy: string;
    source?: string;
  };
  blocks: Block[];
  commuter: Commuter;
};

export type Route = {
  name: string;
  expected: string[];
  stops: string[];
};

export type GeneratedScene = {
  engine: "studio";
  title: string;
  lang: "en";
  seed: number;
  bounds: [number, number, number, number];
  street: string;
  avenue: string;
  busLabel: string;
  busLine: string;
  taxiColor?: number;
  start: string;
  places: Place[];
  routes?: Route[];
  pixelMyBlock: PixelMyBlock;
};

export type SampleScene = {
  engine: "studio";
  title: string;
  seed: number;
  bounds: number[];
  places: unknown[];
  [key: string]: unknown;
};

export type SceneKind = "generated" | "luna" | "tidewick";

export type ValidationOk = {
  ok: true;
  kind: SceneKind;
  scene: GeneratedScene | SampleScene;
};

export type ValidationErr = {
  ok: false;
  errors: string[];
};

export type ValidationResult = ValidationOk | ValidationErr;

const TOP_LEVEL = new Set([
  "engine",
  "title",
  "lang",
  "seed",
  "bounds",
  "street",
  "avenue",
  "busLabel",
  "busLine",
  "taxiColor",
  "start",
  "places",
  "routes",
  "pixelMyBlock",
]);

const PLACE_FIELDS = new Set(["id", "name", "at", "aim", "fiction", "signature"]);
const BLOCK_FIELDS = new Set([
  "i",
  "j",
  "kind",
  "place",
  "sign",
  "floors",
  "wall",
  "trim",
  "landmark",
]);
const SUBJECT_FIELDS = new Set(["kind", "inspiredBy", "source"]);
const PIXEL_FIELDS = new Set(["subject", "blocks", "commuter"]);
const COMMUTER_FIELDS = new Set(["name", "nodes"]);
const ROUTE_FIELDS = new Set(["name", "expected", "stops"]);

const LANDMARKS = new Set<LandmarkKind>([
  "deco",
  "neon",
  "station",
  "lattice",
  "market",
]);
const BLOCK_KINDS = new Set<BlockKind>(["shops", "landmark", "plaza"]);
const SUBJECT_KINDS = new Set<SubjectKind>(["preset", "imaginary", "live"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isInt(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value);
}

function isRgb(value: unknown): value is number {
  return isInt(value) && value >= 0 && value <= 0xffffff;
}

function unknownFields(
  value: Record<string, unknown>,
  allowed: Set<string>,
  label: string,
  errors: string[],
) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(`${label} has unknown field ${key}`);
  }
}

function projected(at: number[], aim: number[] = [0, 0]): [number, number] {
  const [a, b, z] = at;
  const [dx, dy] = aim;
  return [a - b + dx, (a + b) / 2 - z + dy];
}

function insideBounds(
  point: [number, number],
  bounds: [number, number, number, number],
): boolean {
  const [left, top, width, height] = bounds;
  const [x, y] = point;
  return x >= left && x < left + width && y >= top && y < top + height;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function sceneByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

export function validateScene(
  input: unknown,
  samples: { luna: unknown; tidewick: unknown },
): ValidationResult {
  if (sameJson(input, samples.luna)) {
    return { ok: true, kind: "luna", scene: input as SampleScene };
  }
  if (sameJson(input, samples.tidewick)) {
    return { ok: true, kind: "tidewick", scene: input as SampleScene };
  }

  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ["Scene must be an object"] };
  if (sceneByteLength(input) > MAX_SCENE_BYTES) {
    errors.push("Scene is larger than 32 KB");
  }
  unknownFields(input, TOP_LEVEL, "Scene", errors);

  if (input.engine !== "studio") errors.push("engine must be studio");
  if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 80) {
    errors.push("title must be a nonempty string of at most 80 characters");
  }
  if (input.lang !== "en") errors.push("lang must be en");
  if (!isInt(input.seed) || input.seed < 0 || input.seed > 2147483647) {
    errors.push("seed must be an integer from 0 to 2147483647");
  }

  const bounds = input.bounds;
  if (
    !Array.isArray(bounds) ||
    bounds.length !== 4 ||
    !bounds.every(isInt) ||
    bounds[2] % 512 !== 0 ||
    bounds[3] % 512 !== 0 ||
    bounds[2] * bounds[3] > 16_000_000
  ) {
    errors.push("bounds must be integer [left, top, width, height] with Studio limits");
  }

  for (const key of ["street", "avenue", "busLabel", "busLine"] as const) {
    if (typeof input[key] !== "string" || !input[key].trim()) {
      errors.push(`${key} must be a nonempty string`);
    }
  }
  if (input.taxiColor !== undefined && !isRgb(input.taxiColor)) {
    errors.push("taxiColor must be an RGB integer");
  }

  const places = input.places;
  const ids = new Set<string>();
  const anchors = new Set<string>();
  if (!Array.isArray(places) || places.length < 3 || places.length > 9) {
    errors.push("places must contain 3 to 9 objects");
  } else {
    for (const [index, place] of places.entries()) {
      if (!isRecord(place)) {
        errors.push(`places[${index}] must be an object`);
        continue;
      }
      unknownFields(place, PLACE_FIELDS, `places[${index}]`, errors);
      if (typeof place.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(place.id)) {
        errors.push(`places[${index}].id must be a unique lowercase slug`);
      } else if (ids.has(place.id)) {
        errors.push(`duplicate place id ${place.id}`);
      } else {
        ids.add(place.id);
      }
      if (typeof place.name !== "string" || !place.name.trim()) {
        errors.push(`places[${index}].name is required`);
      }
      if (
        !Array.isArray(place.at) ||
        place.at.length !== 3 ||
        !place.at.every(isFiniteNumber) ||
        place.at[2] < 0
      ) {
        errors.push(`places[${index}].at must be [a,b,z] with z >= 0`);
      } else {
        const key = place.at.join(",");
        if (anchors.has(key)) errors.push(`places[${index}] shares an anchor`);
        anchors.add(key);
        if (
          Array.isArray(bounds) &&
          bounds.length === 4 &&
          bounds.every(isInt) &&
          Array.isArray(place.aim) &&
          place.aim.length === 2 &&
          place.aim.every(isFiniteNumber)
        ) {
          const box = bounds as [number, number, number, number];
          if (!insideBounds(projected(place.at), box)) {
            errors.push(`places[${index}] anchor is outside bounds`);
          }
          if (!insideBounds(projected(place.at, place.aim), box)) {
            errors.push(`places[${index}] camera target is outside bounds`);
          }
        }
      }
      if (
        !Array.isArray(place.aim) ||
        place.aim.length !== 2 ||
        !place.aim.every(isFiniteNumber)
      ) {
        errors.push(`places[${index}].aim must be [dx,dy]`);
      }
      if (place.fiction !== true) errors.push(`places[${index}] must be fictional`);
      if (typeof place.signature !== "string" || !place.signature.trim()) {
        errors.push(`places[${index}].signature is required`);
      }
    }
  }

  if (typeof input.start !== "string" || !ids.has(input.start)) {
    errors.push("start must name an existing place");
  }

  if (input.routes !== undefined) {
    if (!Array.isArray(input.routes)) {
      errors.push("routes must be a list");
    } else {
      for (const [index, route] of input.routes.entries()) {
        if (!isRecord(route)) {
          errors.push(`routes[${index}] must be an object`);
          continue;
        }
        unknownFields(route, ROUTE_FIELDS, `routes[${index}]`, errors);
        if (typeof route.name !== "string" || !route.name.trim()) {
          errors.push(`routes[${index}].name is required`);
        }
        for (const key of ["expected", "stops"] as const) {
          const list = route[key];
          if (
            !Array.isArray(list) ||
            list.length < 2 ||
            !list.every((id) => typeof id === "string" && ids.has(id))
          ) {
            errors.push(`routes[${index}].${key} must list known place ids`);
          }
        }
        if (
          Array.isArray(route.expected) &&
          Array.isArray(route.stops) &&
          JSON.stringify(route.expected) !== JSON.stringify(route.stops)
        ) {
          errors.push(`routes[${index}] itinerary does not match expected stops`);
        }
      }
    }
  }

  const extra = input.pixelMyBlock;
  if (!isRecord(extra)) {
    errors.push("pixelMyBlock is required");
  } else {
    unknownFields(extra, PIXEL_FIELDS, "pixelMyBlock", errors);
    const subject = extra.subject;
    if (!isRecord(subject)) {
      errors.push("pixelMyBlock.subject is required");
    } else {
      unknownFields(subject, SUBJECT_FIELDS, "pixelMyBlock.subject", errors);
      if (!SUBJECT_KINDS.has(subject.kind as SubjectKind)) {
        errors.push("pixelMyBlock.subject.kind is invalid");
      }
      if (typeof subject.inspiredBy !== "string" || !subject.inspiredBy.trim()) {
        errors.push("pixelMyBlock.subject.inspiredBy is required");
      }
      if (subject.source !== undefined && typeof subject.source !== "string") {
        errors.push("pixelMyBlock.subject.source must be a string");
      }
    }

    const occupied = new Set<string>();
    const blocks = extra.blocks;
    if (!Array.isArray(blocks) || blocks.length < 6 || blocks.length > 9) {
      errors.push("pixelMyBlock.blocks must contain 6 to 9 objects");
    } else {
      for (const [index, block] of blocks.entries()) {
        if (!isRecord(block)) {
          errors.push(`blocks[${index}] must be an object`);
          continue;
        }
        unknownFields(block, BLOCK_FIELDS, `blocks[${index}]`, errors);
        if (!isInt(block.i) || !isInt(block.j) || block.i < 0 || block.i > 4 || block.j < 0 || block.j > 4) {
          errors.push(`blocks[${index}] needs i,j integers from 0 to 4`);
        } else {
          const key = `${block.i},${block.j}`;
          if (occupied.has(key)) errors.push(`overlapping block ${key}`);
          occupied.add(key);
        }
        if (!BLOCK_KINDS.has(block.kind as BlockKind)) {
          errors.push(`blocks[${index}].kind is invalid`);
        }
        if (typeof block.place !== "string" || !ids.has(block.place)) {
          errors.push(`blocks[${index}].place must match a place id`);
        }
        if (
          typeof block.sign !== "string" ||
          !/^[A-Z0-9 ]{1,8}$/.test(block.sign)
        ) {
          errors.push(`blocks[${index}].sign must be 1-8 uppercase ASCII characters`);
        }
        if (!isInt(block.floors) || block.floors < 1 || block.floors > 3) {
          errors.push(`blocks[${index}].floors must be 1-3`);
        }
        if (!isRgb(block.wall) || !isRgb(block.trim)) {
          errors.push(`blocks[${index}] colors must be RGB integers`);
        }
        if (block.kind === "landmark") {
          if (!LANDMARKS.has(block.landmark as LandmarkKind)) {
            errors.push(`blocks[${index}] landmark kind is required`);
          }
        } else if (block.landmark !== undefined) {
          errors.push(`blocks[${index}] landmark is only valid on landmark blocks`);
        }
      }
    }

    const commuter = extra.commuter;
    if (!isRecord(commuter)) {
      errors.push("pixelMyBlock.commuter is required");
    } else {
      unknownFields(commuter, COMMUTER_FIELDS, "pixelMyBlock.commuter", errors);
      if (typeof commuter.name !== "string" || !commuter.name.trim()) {
        errors.push("commuter.name is required");
      }
      const nodes = commuter.nodes;
      if (!Array.isArray(nodes) || nodes.length < 3) {
        errors.push("commuter needs at least three nodes");
      } else {
        let lastTime = -Infinity;
        for (const [index, node] of nodes.entries()) {
          if (
            !Array.isArray(node) ||
            node.length !== 4 ||
            !node.every(isFiniteNumber)
          ) {
            errors.push(`commuter.nodes[${index}] must be [seconds,a,b,z]`);
            continue;
          }
          if (node[0] <= lastTime) {
            errors.push("commuter node times must strictly increase");
          }
          lastTime = node[0];
          if (!onSidewalk(node[1], node[2])) {
            errors.push(`commuter.nodes[${index}] is not on a sidewalk`);
          }
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (
          Array.isArray(first) &&
          Array.isArray(last) &&
          (first[1] !== last[1] || first[2] !== last[2] || first[3] !== last[3])
        ) {
          errors.push("commuter route must close at the first position");
        }
      }
    }
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, kind: "generated", scene: input as GeneratedScene };
}

export function onSidewalk(a: number, b: number): boolean {
  const i = Math.floor(a / BLOCK_SIZE);
  const j = Math.floor(b / BLOCK_SIZE);
  const ra = a - i * BLOCK_SIZE;
  const rb = b - j * BLOCK_SIZE;
  const near = (value: number, target: number) => Math.abs(value - target) <= 18;
  return near(ra, 116) || near(ra, 602) || near(rb, 116) || near(rb, 602);
}

export function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug || "place";
}

export function pixelSign(value: string): string {
  const sign = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 8)
    .trim();
  return sign || "SHOP";
}
