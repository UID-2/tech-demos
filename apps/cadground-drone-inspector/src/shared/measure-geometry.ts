import { computeBounds, roofPoints } from "./bounds.ts";
import type { PlyPoint } from "./ply.ts";
import type { RaisedStructure, Vec3 } from "./types.ts";

export type RoofGeometry = {
  ridgeStart: Vec3;
  ridgeEnd: Vec3;
  ridgeLengthM: number;
  widthStart: Vec3;
  widthEnd: Vec3;
  widthM: number;
  lengthM: number;
  footprintM2: number;
};

function dist(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function measureRoofGeometry(points: PlyPoint[]): RoofGeometry {
  const bounds = computeBounds(points);
  const roof = roofPoints(points, bounds);
  const ridgeBand = Math.max(0.35, bounds.size[1] * 0.08);
  const ridge = roof.filter((p) => Math.abs(p.y - bounds.center[1]) <= ridgeBand && p.z >= bounds.max[2] - 0.45);
  const ridgeSource = ridge.length >= 2 ? ridge : roof;
  let ridgeStartPt = ridgeSource[0] ?? { x: bounds.min[0], y: bounds.center[1], z: bounds.max[2], r: 0, g: 0, b: 0 };
  let ridgeEndPt = ridgeStartPt;
  for (const p of ridgeSource) {
    if (p.x < ridgeStartPt.x) ridgeStartPt = p;
    if (p.x > ridgeEndPt.x) ridgeEndPt = p;
  }

  let widthMin = roof[0] ?? ridgeStartPt;
  let widthMax = widthMin;
  const midX = bounds.center[0];
  const midBand = roof.filter((p) => Math.abs(p.x - midX) <= Math.max(0.4, bounds.size[0] * 0.06));
  const widthSource = midBand.length >= 2 ? midBand : roof;
  for (const p of widthSource) {
    if (p.y < widthMin.y) widthMin = p;
    if (p.y > widthMax.y) widthMax = p;
  }

  const ridgeStart: Vec3 = [ridgeStartPt.x, ridgeStartPt.y, ridgeStartPt.z];
  const ridgeEnd: Vec3 = [ridgeEndPt.x, ridgeEndPt.y, ridgeEndPt.z];
  const widthStart: Vec3 = [widthMin.x, widthMin.y, widthMin.z];
  const widthEnd: Vec3 = [widthMax.x, widthMax.y, widthMax.z];
  const lengthM = Math.abs(bounds.max[0] - bounds.min[0]);
  const widthM = dist(widthStart, widthEnd);
  return {
    ridgeStart,
    ridgeEnd,
    ridgeLengthM: dist(ridgeStart, ridgeEnd),
    widthStart,
    widthEnd,
    widthM,
    lengthM,
    footprintM2: lengthM * Math.abs(widthMax.y - widthMin.y),
  };
}

export function nearestPoint(points: PlyPoint[], target: Vec3): PlyPoint | null {
  let best: PlyPoint | null = null;
  let bestD = Infinity;
  for (const p of points) {
    const d = Math.hypot(p.x - target[0], p.y - target[1], p.z - target[2]);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function structureBasePoint(structure: RaisedStructure): Vec3 {
  return [structure.top[0], structure.top[1], structure.roofZ];
}
