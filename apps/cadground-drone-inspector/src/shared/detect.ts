import { computeBounds, roofPoints } from "./bounds.ts";
import type { PlyPoint } from "./ply.ts";
import type { RaisedStructure, Vec3 } from "./types.ts";

type Cell = {
  ix: number;
  iy: number;
  maxZ: number;
  sumX: number;
  sumY: number;
  count: number;
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const a = sorted[mid] ?? 0;
  if (sorted.length % 2 === 1) return a;
  const b = sorted[mid - 1] ?? a;
  return (a + b) / 2;
}

export function detectRaisedStructures(points: PlyPoint[]): RaisedStructure[] {
  const bounds = computeBounds(points);
  const roof = roofPoints(points, bounds);
  if (roof.length === 0) return [];

  const cellSize = Math.max(0.35, Math.min(bounds.size[0], bounds.size[1]) / 40);
  const cells = new Map<string, Cell>();
  for (const p of roof) {
    const ix = Math.floor((p.x - bounds.min[0]) / cellSize);
    const iy = Math.floor((p.y - bounds.min[1]) / cellSize);
    const key = `${ix}:${iy}`;
    const cell = cells.get(key) ?? { ix, iy, maxZ: -Infinity, sumX: 0, sumY: 0, count: 0 };
    cell.maxZ = Math.max(cell.maxZ, p.z);
    cell.sumX += p.x;
    cell.sumY += p.y;
    cell.count += 1;
    cells.set(key, cell);
  }

  const radius = 2;
  const raised: Cell[] = [];
  for (const cell of cells.values()) {
    const neighbors: number[] = [];
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (dx === 0 && dy === 0) continue;
        const other = cells.get(`${cell.ix + dx}:${cell.iy + dy}`);
        if (other) neighbors.push(other.maxZ);
      }
    }
    const local = median(neighbors);
    if (neighbors.length >= 4 && cell.maxZ > local + 0.55) raised.push(cell);
  }

  const unused = new Set(raised.map((cell) => `${cell.ix}:${cell.iy}`));
  const clusters: Cell[][] = [];
  for (const seed of raised) {
    const seedKey = `${seed.ix}:${seed.iy}`;
    if (!unused.has(seedKey)) continue;
    const cluster: Cell[] = [];
    const queue = [seed];
    unused.delete(seedKey);
    while (queue.length > 0) {
      const cell = queue.pop();
      if (!cell) break;
      cluster.push(cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = `${cell.ix + dx}:${cell.iy + dy}`;
          if (!unused.has(key)) continue;
          const next = cells.get(key);
          if (!next) continue;
          unused.delete(key);
          queue.push(next);
        }
      }
    }
    if (cluster.length >= 1) clusters.push(cluster);
  }

  const structures: RaisedStructure[] = clusters
    .map((cluster, index) => {
      let topZ = -Infinity;
      let sumX = 0;
      let sumY = 0;
      let count = 0;
      for (const cell of cluster) {
        topZ = Math.max(topZ, cell.maxZ);
        sumX += cell.sumX;
        sumY += cell.sumY;
        count += cell.count;
      }
      const cx = sumX / Math.max(1, count);
      const cy = sumY / Math.max(1, count);
      const nearbyRoof: number[] = [];
      for (const cell of cells.values()) {
        const dx = cell.ix - cluster[0]!.ix;
        const dy = cell.iy - cluster[0]!.iy;
        if (Math.hypot(dx, dy) <= 4 && !cluster.includes(cell)) nearbyRoof.push(cell.maxZ);
      }
      const roofZ = median(nearbyRoof.length > 0 ? nearbyRoof : [bounds.center[2]]);
      const top: Vec3 = [cx, cy, topZ];
      const heightM = Math.max(0, topZ - roofZ);
      return {
        id: `structure-${index + 1}`,
        label: `Antenna/chimney ${index + 1}`,
        center: [cx, cy, (roofZ + topZ) / 2] as Vec3,
        top,
        roofZ,
        heightM,
        pointCount: count,
      };
    })
    .filter((item) => item.heightM >= 0.5 && item.pointCount >= 4)
    .sort((a, b) => a.center[0] - b.center[0]);

  return structures.map((item, index) => ({
    ...item,
    id: `structure-${index + 1}`,
    label: `Antenna/chimney ${index + 1}`,
  }));
}
