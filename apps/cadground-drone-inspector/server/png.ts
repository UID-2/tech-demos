import { deflateSync } from "node:zlib";
import type { PlyPoint } from "../src/shared/ply.ts";
import type { Vec3 } from "../src/shared/types.ts";

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i] ?? 0;
    for (let j = 0; j < 8; j++) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const dest = y * (width * 4 + 1);
    raw[dest] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), dest + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function rasterizeTopDown(
  points: PlyPoint[],
  width = 640,
  height = 360,
): Buffer {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 18;
    rgba[i + 1] = 22;
    rgba[i + 2] = 28;
    rgba[i + 3] = 255;
  }
  if (points.length === 0) return encodePng(width, height, rgba);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const pad = 0.8;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;
  const spanX = Math.max(0.001, maxX - minX);
  const spanY = Math.max(0.001, maxY - minY);
  const scale = Math.min((width - 8) / spanX, (height - 8) / spanY);
  const depth = new Float32Array(width * height);
  depth.fill(-Infinity);

  for (const p of points) {
    const px = Math.round((p.x - minX) * scale + 4);
    const py = Math.round((maxY - p.y) * scale + 4);
    if (px < 0 || py < 0 || px >= width || py >= height) continue;
    const idx = py * width + px;
    if (p.z < (depth[idx] ?? -Infinity)) continue;
    depth[idx] = p.z;
    const o = idx * 4;
    const shade = 0.65 + 0.35 * ((p.z - minZ) / Math.max(0.001, maxZ - minZ));
    rgba[o] = Math.min(255, Math.round(p.r * shade));
    rgba[o + 1] = Math.min(255, Math.round(p.g * shade));
    rgba[o + 2] = Math.min(255, Math.round(p.b * shade));
    rgba[o + 3] = 255;
  }
  return encodePng(width, height, rgba);
}

export function rasterizeLookAt(
  points: PlyPoint[],
  eye: Vec3,
  target: Vec3,
  width = 640,
  height = 360,
): Buffer {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 16;
    rgba[i + 1] = 20;
    rgba[i + 2] = 26;
    rgba[i + 3] = 255;
  }
  const forward = normalize([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const worldUp: Vec3 = [0, 0, 1];
  let right = normalize(cross(forward, worldUp));
  if (Math.hypot(right[0], right[1], right[2]) < 1e-6) right = [1, 0, 0];
  const up = normalize(cross(right, forward));
  const fov = (55 * Math.PI) / 180;
  const fy = 1 / Math.tan(fov / 2);
  const fx = fy * (height / width);
  const depth = new Float32Array(width * height);
  depth.fill(Infinity);

  for (const p of points) {
    const rel: Vec3 = [p.x - eye[0], p.y - eye[1], p.z - eye[2]];
    const camZ = dot(rel, forward);
    if (camZ <= 0.15) continue;
    const camX = dot(rel, right);
    const camY = dot(rel, up);
    const ndcX = (camX * fx) / camZ;
    const ndcY = (camY * fy) / camZ;
    const px = Math.round((ndcX * 0.5 + 0.5) * (width - 1));
    const py = Math.round((1 - (ndcY * 0.5 + 0.5)) * (height - 1));
    if (px < 1 || py < 1 || px >= width - 1 || py >= height - 1) continue;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const x = px + ox;
        const y = py + oy;
        const idx = y * width + x;
        if (camZ >= (depth[idx] ?? Infinity)) continue;
        depth[idx] = camZ;
        const o = idx * 4;
        rgba[o] = p.r;
        rgba[o + 1] = p.g;
        rgba[o + 2] = p.b;
        rgba[o + 3] = 255;
      }
    }
  }
  return encodePng(width, height, rgba);
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}
