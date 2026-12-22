import type { RaisedStructure, SceneBounds, Vec3, Waypoint } from "./types.ts";

function above(point: Vec3, lift: number): Vec3 {
  return [point[0], point[1], point[2] + lift];
}

export function buildRoute(bounds: SceneBounds, structures: RaisedStructure[]): Waypoint[] {
  const lift = Math.max(4, bounds.size[2] * 0.8 + 2);
  const ridgeZ = bounds.max[2];
  const overview: Waypoint = {
    id: "overview",
    label: "Overview from above",
    position: [bounds.center[0], bounds.center[1], bounds.max[2] + lift],
    lookAt: [bounds.center[0], bounds.center[1], bounds.center[2]],
  };

  const ridgeStart: Waypoint = {
    id: "ridge-start",
    label: "Ridge start",
    position: [bounds.min[0] + bounds.size[0] * 0.12, bounds.center[1], ridgeZ + lift * 0.55],
    lookAt: [bounds.min[0] + bounds.size[0] * 0.2, bounds.center[1], ridgeZ],
  };
  const ridgeEnd: Waypoint = {
    id: "ridge-end",
    label: "Ridge end",
    position: [bounds.max[0] - bounds.size[0] * 0.12, bounds.center[1], ridgeZ + lift * 0.55],
    lookAt: [bounds.max[0] - bounds.size[0] * 0.2, bounds.center[1], ridgeZ],
  };

  const structureHops: Waypoint[] = structures.map((structure, index) => ({
    id: `structure-${index + 1}`,
    label: `Over ${structure.label}`,
    position: above(structure.top, Math.max(2.2, lift * 0.35)),
    lookAt: structure.top,
  }));

  const home: Waypoint = {
    id: "return",
    label: "Return to overview",
    position: [bounds.center[0], bounds.center[1] - bounds.size[1] * 0.15, bounds.max[2] + lift],
    lookAt: bounds.center,
  };

  return [overview, ridgeStart, ridgeEnd, ...structureHops, home];
}

export function waypointsStayAbove(bounds: SceneBounds, waypoints: Waypoint[]): boolean {
  return waypoints.every((wp) => wp.position[2] > bounds.max[2] - 0.05);
}

export function routeVisitsStructures(waypoints: Waypoint[], structures: RaisedStructure[]): boolean {
  return structures.every((structure) =>
    waypoints.some((wp) => {
      const dx = wp.lookAt[0] - structure.top[0];
      const dy = wp.lookAt[1] - structure.top[1];
      return Math.hypot(dx, dy) < 0.75;
    }),
  );
}
