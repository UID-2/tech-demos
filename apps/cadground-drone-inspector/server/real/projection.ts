import type { Vec3 } from "../../src/shared/types.ts";

export type OrthoProjection = {
  width: number;
  height: number;
  metersPerPixel: number;
  imageRight: Vec3;
  imageUp: Vec3;
  viewCenter: Vec3;
};

export type PerspectiveProjection = {
  width: number;
  height: number;
  fovDegrees: number;
  position: Vec3;
  target: Vec3;
};

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function projectOrthographic(point: Vec3, projection: OrthoProjection): [number, number] | null {
  const delta = sub(point, projection.viewCenter);
  const x = projection.width / 2 + dot(delta, projection.imageRight) / projection.metersPerPixel;
  const y = projection.height / 2 - dot(delta, projection.imageUp) / projection.metersPerPixel;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

export function projectPerspective(point: Vec3, projection: PerspectiveProjection): [number, number] | null {
  const forward = normalize(sub(projection.target, projection.position));
  let right = normalize(cross(forward, [0, 0, 1]));
  if (Math.hypot(right[0], right[1], right[2]) < 1e-6) right = [1, 0, 0];
  const up = normalize(cross(right, forward));
  const rel = sub(point, projection.position);
  const camZ = dot(rel, forward);
  if (camZ <= 0.05) return null;
  const fov = (projection.fovDegrees * Math.PI) / 180;
  const fy = 1 / Math.tan(fov / 2);
  const fx = fy * (projection.height / projection.width);
  const ndcX = (dot(rel, right) * fx) / camZ;
  const ndcY = (dot(rel, up) * fy) / camZ;
  const x = (ndcX * 0.5 + 0.5) * (projection.width - 1);
  const y = (1 - (ndcY * 0.5 + 0.5)) * (projection.height - 1);
  return [x, y];
}

export function nearbyPixels(pixel: [number, number], radius = 2): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const [cx, cy] = pixel;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      out.push([cx + dx, cy + dy]);
    }
  }
  return out.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
}

export function asVec3(value: unknown): Vec3 | null {
  if (!Array.isArray(value) || value.length < 3) return null;
  const x = Number(value[0]);
  const y = Number(value[1]);
  const z = Number(value[2]);
  if (![x, y, z].every(Number.isFinite)) return null;
  return [x, y, z];
}
