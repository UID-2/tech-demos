import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

type Point = {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
};

const LENGTH = 20;
const WIDTH = 7;
const EAVE_Z = 3;
const RIDGE_Z = 5.5;
const HALF_L = LENGTH / 2;
const HALF_W = WIDTH / 2;

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function roofHeight(y: number): number {
  const t = 1 - Math.abs(y) / HALF_W;
  return EAVE_Z + (RIDGE_Z - EAVE_Z) * Math.max(0, t);
}

function addRoof(points: Point[]): void {
  const step = 0.16;
  let i = 0;
  for (let x = -HALF_L; x <= HALF_L + 1e-9; x += step) {
    for (let y = -HALF_W; y <= HALF_W + 1e-9; y += step) {
      const n = hash(i++);
      const z = roofHeight(y) + (n - 0.5) * 0.03;
      const shade = 118 + Math.floor(n * 28);
      points.push({
        x,
        y,
        z,
        r: shade + 18,
        g: shade - 8,
        b: shade - 22,
      });
    }
  }
}

function addWalls(points: Point[]): void {
  const step = 0.22;
  for (let x = -HALF_L; x <= HALF_L + 1e-9; x += step) {
    for (let z = 0; z <= EAVE_Z + 1e-9; z += step) {
      points.push({ x, y: -HALF_W, z, r: 168, g: 154, b: 132 });
      points.push({ x, y: HALF_W, z, r: 168, g: 154, b: 132 });
    }
  }
  for (let y = -HALF_W; y <= HALF_W + 1e-9; y += step) {
    for (let z = 0; z <= roofHeight(y) + 1e-9; z += step) {
      points.push({ x: -HALF_L, y, z, r: 160, g: 146, b: 126 });
      points.push({ x: HALF_L, y, z, r: 160, g: 146, b: 126 });
    }
  }
}

function addGround(points: Point[]): void {
  const step = 0.45;
  for (let x = -HALF_L - 2; x <= HALF_L + 2 + 1e-9; x += step) {
    for (let y = -HALF_W - 2; y <= HALF_W + 2 + 1e-9; y += step) {
      if (Math.abs(x) <= HALF_L && Math.abs(y) <= HALF_W) continue;
      points.push({ x, y, z: 0, r: 92, g: 104, b: 78 });
    }
  }
}

function addStack(
  points: Point[],
  cx: number,
  cy: number,
  half: number,
  top: number,
  color: [number, number, number],
): void {
  const base = roofHeight(cy);
  const step = 0.08;
  for (let x = cx - half; x <= cx + half + 1e-9; x += step) {
    for (let y = cy - half; y <= cy + half + 1e-9; y += step) {
      points.push({ x, y, z: top, r: color[0], g: color[1], b: color[2] });
    }
  }
  for (let z = base; z <= top + 1e-9; z += step) {
    for (let t = -half; t <= half + 1e-9; t += step) {
      points.push({ x: cx + t, y: cy - half, z, r: color[0], g: color[1], b: color[2] });
      points.push({ x: cx + t, y: cy + half, z, r: color[0], g: color[1], b: color[2] });
      points.push({ x: cx - half, y: cy + t, z, r: color[0], g: color[1], b: color[2] });
      points.push({ x: cx + half, y: cy + t, z, r: color[0], g: color[1], b: color[2] });
    }
  }
}

export function buildSamplePoints(): Point[] {
  const points: Point[] = [];
  addGround(points);
  addWalls(points);
  addRoof(points);
  addStack(points, -4.2, 0.9, 0.28, 7.35, [72, 78, 86]);
  addStack(points, 5.1, -0.7, 0.38, 6.85, [132, 78, 62]);
  return points;
}

export function encodeBinaryPly(points: Point[]): Buffer {
  const header = [
    "ply",
    "format binary_little_endian 1.0",
    "comment CADground Drone Inspector procedural roof sample",
    `element vertex ${points.length}`,
    "property float x",
    "property float y",
    "property float z",
    "property uchar red",
    "property uchar green",
    "property uchar blue",
    "end_header\n",
  ].join("\n");
  const headerBuf = Buffer.from(header, "ascii");
  const body = Buffer.alloc(points.length * 15);
  let offset = 0;
  for (const p of points) {
    body.writeFloatLE(p.x, offset);
    body.writeFloatLE(p.y, offset + 4);
    body.writeFloatLE(p.z, offset + 8);
    body.writeUInt8(p.r, offset + 12);
    body.writeUInt8(p.g, offset + 13);
    body.writeUInt8(p.b, offset + 14);
    offset += 15;
  }
  return Buffer.concat([headerBuf, body]);
}

export const SAMPLE_META = {
  name: "Procedural gabled roof",
  lengthM: LENGTH,
  widthM: WIDTH,
  ridgeZM: RIDGE_Z,
  stacks: [
    { id: "antenna-1", x: -4.2, y: 0.9, top: 7.35 },
    { id: "chimney-1", x: 5.1, y: -0.7, top: 6.85 },
  ],
};

if (import.meta.main) {
  const out = resolve(import.meta.dir, "../public/samples/roof-sample.ply");
  await mkdir(dirname(out), { recursive: true });
  const points = buildSamplePoints();
  const bytes = encodeBinaryPly(points);
  await Bun.write(out, bytes);
  console.log(`Wrote ${points.length} points (${bytes.length} bytes) to ${out}`);
}
