import { readFile } from "node:fs/promises";
import { computeBounds } from "../../src/shared/bounds.ts";
import { detectRaisedStructures } from "../../src/shared/detect.ts";
import { nearestPoint } from "../../src/shared/measure-geometry.ts";
import { downsample, readPly, type PlyPoint } from "../../src/shared/ply.ts";
import { buildReport } from "../../src/shared/report.ts";
import { buildRoute } from "../../src/shared/route.ts";
import { parseTask, wantsRoofMeasures, wantsStructures } from "../../src/shared/task-parser.ts";
import {
  REAL_BADGE,
  type DistanceMarker,
  type DronePose,
  type InspectEvent,
  type MeasurementRow,
  type PinMarker,
  type RaisedStructure,
  type ReportPicture,
  type SceneBounds,
  type Vec3,
  type Waypoint,
} from "../../src/shared/types.ts";
import { storePicture } from "../pictures.ts";
import type { CadgroundMcpClient } from "./mcp-client.ts";
import {
  asVec3,
  nearbyPixels,
  projectOrthographic,
  type OrthoProjection,
} from "./projection.ts";
import type { CadgroundRuntime } from "./runtime.ts";

type Json = Record<string, unknown>;

function asRecord(value: unknown): Json {
  return value && typeof value === "object" ? (value as Json) : {};
}

function summarize(value: unknown): string {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 180 ? `${text.slice(0, 177)}...` : text;
}

function sceneBoundsFromState(state: Json, points: PlyPoint[]): SceneBounds {
  const cloud = asRecord(state.pointCloud);
  const volume = asRecord(cloud.volume);
  const center = asVec3(volume.center) ?? asVec3(cloud.centroid);
  const half = asVec3(volume.halfExtents);
  if (center && half) {
    const min: Vec3 = [center[0] - half[0], center[1] - half[1], center[2] - half[2]];
    const max: Vec3 = [center[0] + half[0], center[1] + half[1], center[2] + half[2]];
    return {
      min,
      max,
      center,
      size: [half[0] * 2, half[1] * 2, half[2] * 2],
    };
  }
  return computeBounds(points);
}

type CameraAxes = { forward: Vec3; right: Vec3; up: Vec3 };

function dronePoseFrom(value: unknown, fallback: DronePose): DronePose {
  const row = asRecord(value);
  const camera = asRecord(row.camera);
  const pose = asRecord(row.pose);
  const position =
    asVec3(row.position) ??
    asVec3(camera.position) ??
    asVec3(pose.position) ??
    asVec3(row.eye);
  const forward = asVec3(camera.forward) ?? asVec3(row.forward);
  const target =
    asVec3(row.target) ??
    asVec3(camera.target) ??
    asVec3(pose.target) ??
    asVec3(row.lookAt) ??
    (position && forward
      ? ([position[0] + forward[0], position[1] + forward[1], position[2] + forward[2]] as Vec3)
      : fallback.target);
  if (!position) return fallback;
  return { position, target };
}

function droneAxesFrom(value: unknown, pose: DronePose): CameraAxes {
  const row = asRecord(value);
  const camera = asRecord(row.camera);
  const forward = asVec3(camera.forward) ?? asVec3(row.forward);
  const right = asVec3(camera.right) ?? asVec3(row.right);
  const up = asVec3(camera.up) ?? asVec3(row.up);
  if (forward && right && up) return { forward, right, up };
  return cameraAxes(pose);
}

function currentDrone(state: Json, droneId: string, fallback: DronePose): DronePose {
  const drones = Array.isArray(state.drones) ? state.drones : [];
  const match = drones.find((item) => asRecord(item).id === droneId) ?? drones[0];
  return dronePoseFrom(match ?? state.camera, fallback);
}

function readOrtho(picture: Json): OrthoProjection | null {
  const projection = asRecord(picture.projection);
  const imageRight = asVec3(projection.imageRight);
  const imageUp = asVec3(projection.imageUp);
  const viewCenter = asVec3(projection.viewCenter);
  const metersPerPixel = Number(projection.metersPerPixel);
  const width = Number(picture.width);
  const height = Number(picture.height);
  if (!imageRight || !imageUp || !viewCenter || !Number.isFinite(metersPerPixel) || metersPerPixel <= 0) {
    return null;
  }
  return { width, height, metersPerPixel, imageRight, imageUp, viewCenter };
}

async function timed<T>(fn: () => Promise<T>): Promise<{ value: T; durationMs: number }> {
  const started = Date.now();
  const value = await fn();
  return { value, durationMs: Date.now() - started };
}

export async function runRealInspection(options: {
  runtime: CadgroundRuntime;
  task: string;
  onEvent: (event: InspectEvent) => void | Promise<void>;
  onScanPly?: (points: PlyPoint[]) => void;
}): Promise<void> {
  const emit = options.onEvent;
  const runtime = options.runtime;
  await emit({
    type: "status",
    message: "Starting Real CADground inspection…",
    mode: "real",
    simulated: false,
  });

  const status = await runtime.ensureStarted();
  if (!status.available || !runtime.mcp) {
    throw new Error(status.reason ?? "Real CADground runtime is unavailable.");
  }
  const mcp = runtime.mcp;
  const plan = parseTask(options.task);
  let step = 0;

  const call = async (tool: string, args: Record<string, unknown> = {}) => {
    const { value, durationMs } = await timed(() => mcp.call(tool, args));
    step += 1;
    await emit({
      type: "log",
      entry: {
        id: `real-${step}`,
        tool,
        argsSummary: summarize(args),
        resultSummary: summarize(value.json ?? value.text),
        durationMs,
        source: "CADground MCP",
        ok: true,
      },
    });
    return value;
  };

  await call("list_workspaces");
  const sceneState = await call("get_scene_state");
  const sceneJson = asRecord(sceneState.json);

  const spawned = await call("spawn_drone", { name: "inspector" });
  const droneId = String(asRecord(spawned.json).id ?? asRecord(asRecord(spawned.json).drone).id ?? "drone-2");
  await call("select_drone", { drone_id: droneId });
  await call("set_viewport", { mode: "drone" });
  await call("reset_camera", { drone_id: droneId });

  const pictures: ReportPicture[] = [];
  const measurements: MeasurementRow[] = [];

  const overviewState = asRecord((await call("get_scene_state")).json);
  let pose = currentDrone(overviewState, droneId, {
    position: [0, 0, 10],
    target: [0, 0, 0],
  });
  let axes = droneAxesFrom(
    (Array.isArray(overviewState.drones) ? overviewState.drones : []).find((item) => asRecord(item).id === droneId) ??
      overviewState.camera,
    pose,
  );
  await emit({ type: "drone", pose, waypointId: "spawn", waypointLabel: "Spawn" });

  const bootstrap = await call("take_picture", {
    drone_id: droneId,
    width: 960,
    height: 540,
    include_image: false,
    view: "mesh-points",
  });
  const bootstrapPic = asRecord(bootstrap.json);
  await savePicture(bootstrapPic, "Spawn view", pictures, emit);

  const scenePointsPath = readScenePointsPath(bootstrapPic);
  if (!scenePointsPath) throw new Error("take_picture did not return geometry.scenePoints.path.");
  runtime.scanPlyPath = scenePointsPath;
  const plyBytes = await readFile(scenePointsPath);
  const cloud = readPly(plyBytes);
  options.onScanPly?.(downsample(cloud.points, 25000));

  const bounds = sceneBoundsFromState(sceneJson, cloud.points);
  const structures = detectRaisedStructures(cloud.points);
  const measuredStructures = structures.map((structure) => ({ ...structure }));
  const route = buildRoute(bounds, wantsStructures(plan) || plan.fullInspection ? structures : []);

  for (const waypoint of route) {
    const flown = await flyTo(mcp, droneId, waypoint, pose, axes, call, emit);
    pose = flown.pose;
    axes = flown.axes;
    const picture = await call("take_picture", {
      drone_id: droneId,
      width: 960,
      height: 540,
      view: "mesh-points",
    });
    await savePicture(asRecord(picture.json), waypoint.label, pictures, emit);
  }

  const orthoOrigin: Vec3 = [bounds.center[0], bounds.center[1], bounds.max[2] + 8];
  const ortho = await call("take_orthographic_picture", {
    plane_origin: orthoOrigin,
    plane_normal: [0, 0, -1],
    image_up: [0, 1, 0],
    width: 960,
    height: 540,
  });
  const orthoPic = asRecord(ortho.json);
  await savePicture(orthoPic, "Top-down orthographic", pictures, emit);
  const pictureId = String(orthoPic.pictureId ?? "");
  if (!pictureId) throw new Error("take_orthographic_picture did not return pictureId.");
  const projection = readOrtho(orthoPic);
  if (!projection) throw new Error("Orthographic picture is missing projection metadata.");

  await call("pick_nearest_visible", { picture_id: pictureId });

  if (wantsRoofMeasures(plan) || plan.fullInspection) {
    const roof = pickRoofAnchors(cloud.points, bounds);
    if (plan.fullInspection || plan.intents.includes("measure-ridge") || plan.intents.includes("measure-roof")) {
      const measured = await measurePair(mcp, pictureId, projection, cloud.points, roof.ridgeStart, roof.ridgeEnd, call);
      measurements.push({
        label: "Ridge length",
        value: measured.distance,
        unit: "m",
        source: "CADground measure",
      });
      const marker: DistanceMarker = {
        kind: "distance",
        id: "ridge-length",
        label: "Ridge length",
        start: measured.a,
        end: measured.b,
        distanceM: measured.distance,
        source: "CADground measure",
      };
      await emit({ type: "marker", marker });
    }
    if (plan.fullInspection || plan.intents.includes("measure-width") || plan.intents.includes("measure-roof")) {
      const measured = await measurePair(mcp, pictureId, projection, cloud.points, roof.widthStart, roof.widthEnd, call);
      measurements.push({
        label: "Roof width",
        value: measured.distance,
        unit: "m",
        source: "CADground measure",
      });
      await emit({
        type: "marker",
        marker: {
          kind: "distance",
          id: "roof-width",
          label: "Roof width",
          start: measured.a,
          end: measured.b,
          distanceM: measured.distance,
          source: "CADground measure",
        },
      });
    }
    if (plan.fullInspection || plan.intents.includes("measure-footprint")) {
      const length = Math.abs(bounds.size[0]);
      const width = Math.abs(bounds.size[1]);
      measurements.push({
        label: "Roof footprint (oriented bounds)",
        value: length * width,
        unit: "m²",
        source: "CADground get_scene_state bounds",
      });
    }
  }

  const counted = wantsStructures(plan) || plan.fullInspection ? structures : [];
  if (counted.length > 0 || wantsStructures(plan)) {
    measurements.push({
      label: "Antenna/chimney count",
      value: counted.length,
      unit: "count",
      source: "planner detection on CADground scene-points PLY",
    });
    for (const structure of counted) {
      const height = await measureStructureHeight(mcp, pictureId, projection, cloud.points, structure, call);
      const marker: PinMarker = {
        kind: "pin",
        id: structure.id,
        label: structure.label,
        position: height.top,
        heightM: height.heightM,
        source: "CADground measure",
      };
      await emit({ type: "marker", marker });
      measurements.push({
        label: `${structure.label} height`,
        value: height.heightM,
        unit: "m",
        source: "CADground measure",
      });
      const tracked = measuredStructures.find((item) => item.id === structure.id);
      if (tracked) {
        tracked.heightM = height.heightM;
        tracked.top = height.top;
      }
    }
  }

  const report = buildReport({
    task: plan.task,
    scanName: "CADground Roof inspection",
    mode: "real",
    measurements,
    structures: counted.length > 0 ? measuredStructures : counted,
    pictures,
    notes: [
      `Results are computed by ${REAL_BADGE}.`,
      "The planner chooses pixels and detects raised structures from CADground's exported scene-points PLY; distances come from CADground measure.",
      `Drone ${droneId} flew ${route.length} waypoints.`,
    ],
  });
  await emit({ type: "report", report });
  await emit({ type: "done", ok: true });
}

async function flyTo(
  mcp: CadgroundMcpClient,
  droneId: string,
  waypoint: Waypoint,
  pose: DronePose,
  axes: CameraAxes,
  call: (tool: string, args?: Record<string, unknown>) => Promise<{ json: unknown }>,
  emit: (event: InspectEvent) => void | Promise<void>,
): Promise<{ pose: DronePose; axes: CameraAxes }> {
  const delta: Vec3 = [
    waypoint.position[0] - pose.position[0],
    waypoint.position[1] - pose.position[1],
    waypoint.position[2] - pose.position[2],
  ];
  const forward = delta[0] * axes.forward[0] + delta[1] * axes.forward[1] + delta[2] * axes.forward[2];
  const right = delta[0] * axes.right[0] + delta[1] * axes.right[1] + delta[2] * axes.right[2];
  const up = delta[0] * axes.up[0] + delta[1] * axes.up[1] + delta[2] * axes.up[2];
  await call("move_camera", { drone_id: droneId, forward, right, up });
  await call("look_at", { drone_id: droneId, target: waypoint.lookAt });
  const state = asRecord((await call("get_scene_state")).json);
  const drones = Array.isArray(state.drones) ? state.drones : [];
  const match = drones.find((item) => asRecord(item).id === droneId) ?? drones[0] ?? state.camera;
  const next = currentDrone(state, droneId, { position: waypoint.position, target: waypoint.lookAt });
  await emit({
    type: "drone",
    pose: next,
    waypointId: waypoint.id,
    waypointLabel: waypoint.label,
  });
  void mcp;
  return { pose: next, axes: droneAxesFrom(match, next) };
}

function cameraAxes(pose: DronePose): { forward: Vec3; right: Vec3; up: Vec3 } {
  const forward = normalize([
    pose.target[0] - pose.position[0],
    pose.target[1] - pose.position[1],
    pose.target[2] - pose.position[2],
  ]);
  let right = normalize(cross(forward, [0, 0, 1]));
  if (Math.hypot(right[0], right[1], right[2]) < 1e-6) right = [1, 0, 0];
  const up = normalize(cross(right, forward));
  return { forward, right, up };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function readScenePointsPath(picture: Json): string | null {
  const geometry = asRecord(picture.geometry);
  const scenePoints = asRecord(geometry.scenePoints);
  const path = scenePoints.path;
  return typeof path === "string" ? path : null;
}

async function savePicture(
  picture: Json,
  label: string,
  pictures: ReportPicture[],
  emit: (event: InspectEvent) => void | Promise<void>,
): Promise<void> {
  const id = String(picture.pictureId ?? "");
  const path = typeof picture.path === "string" ? picture.path : null;
  if (!id || !path) return;
  const bytes = await readFile(path);
  storePicture(id, bytes);
  const item = { id, label, url: `/api/picture/${id}` };
  pictures.push(item);
  await emit({ type: "picture", picture: item });
}

function roofBaseNear(points: PlyPoint[], structure: RaisedStructure): PlyPoint | null {
  let best: PlyPoint | null = null;
  let bestScore = Infinity;
  for (const point of points) {
    const radial = Math.hypot(point.x - structure.top[0], point.y - structure.top[1]);
    if (radial < 1.1 || radial > 2.4) continue;
    const dz = Math.abs(point.z - structure.roofZ);
    if (dz > 0.45) continue;
    const score = dz * 3 + Math.abs(radial - 1.5);
    if (score < bestScore) {
      bestScore = score;
      best = point;
    }
  }
  return best;
}

function pickRoofAnchors(points: PlyPoint[], bounds: SceneBounds) {
  const roof = points.filter((p) => p.z >= bounds.min[2] + bounds.size[2] * 0.35);
  const ridgeBand = roof.filter((p) => Math.abs(p.y - bounds.center[1]) <= Math.max(0.4, bounds.size[1] * 0.08));
  const ridge = ridgeBand.length > 4 ? ridgeBand : roof;
  let ridgeStart = ridge[0] ?? points[0]!;
  let ridgeEnd = ridgeStart;
  for (const p of ridge) {
    if (p.x < ridgeStart.x) ridgeStart = p;
    if (p.x > ridgeEnd.x) ridgeEnd = p;
  }
  const mid = roof.filter((p) => Math.abs(p.x - bounds.center[0]) <= Math.max(0.5, bounds.size[0] * 0.06));
  const widthSrc = mid.length > 4 ? mid : roof;
  let widthStart = widthSrc[0] ?? ridgeStart;
  let widthEnd = widthStart;
  for (const p of widthSrc) {
    if (p.y < widthStart.y) widthStart = p;
    if (p.y > widthEnd.y) widthEnd = p;
  }
  return {
    ridgeStart: [ridgeStart.x, ridgeStart.y, ridgeStart.z] as Vec3,
    ridgeEnd: [ridgeEnd.x, ridgeEnd.y, ridgeEnd.z] as Vec3,
    widthStart: [widthStart.x, widthStart.y, widthStart.z] as Vec3,
    widthEnd: [widthEnd.x, widthEnd.y, widthEnd.z] as Vec3,
  };
}

async function pickExact(
  mcp: CadgroundMcpClient,
  pictureId: string,
  projection: OrthoProjection,
  points: PlyPoint[],
  target: Vec3,
  call: (tool: string, args?: Record<string, unknown>) => Promise<{ json: unknown }>,
): Promise<{ pixel: [number, number]; world: Vec3 }> {
  const candidates = [target];
  const nearest = nearestPoint(points, target);
  if (nearest) candidates.push([nearest.x, nearest.y, nearest.z]);
  for (const point of candidates) {
    const projected = projectOrthographic(point, projection);
    if (!projected) continue;
    for (const pixel of nearbyPixels([Math.round(projected[0]), Math.round(projected[1])], 3)) {
      try {
        const result = await call("pick", { picture_id: pictureId, x: pixel[0], y: pixel[1] });
        const json = asRecord(result.json);
        const world = asVec3(json.worldPoint) ?? asVec3(asRecord(json.pick).worldPoint);
        if (!world) continue;
        return { pixel: [pixel[0], pixel[1]], world };
      } catch {
        // try the next projected pixel
      }
    }
  }
  throw new Error(`pick missed every projected pixel near [${target.map((n) => n.toFixed(2)).join(", ")}].`);
}

async function measurePair(
  mcp: CadgroundMcpClient,
  pictureId: string,
  projection: OrthoProjection,
  points: PlyPoint[],
  a: Vec3,
  b: Vec3,
  call: (tool: string, args?: Record<string, unknown>) => Promise<{ json: unknown }>,
) {
  const pickA = await pickExact(mcp, pictureId, projection, points, a, call);
  const pickB = await pickExact(mcp, pictureId, projection, points, b, call);
  const measured = await call("measure", {
    anchors: [
      { picture_id: pictureId, pixel: pickA.pixel },
      { picture_id: pictureId, pixel: pickB.pixel },
    ],
  });
  const json = asRecord(measured.json);
  const first = asRecord(json.firstSegment);
  const distance = Number(first.distance);
  const verticalDelta = Number(first.verticalDelta);
  if (!Number.isFinite(distance)) throw new Error("CADground measure did not return firstSegment.distance.");
  const anchors = Array.isArray(json.anchors) ? json.anchors : [];
  const worldA = asVec3(asRecord(anchors[0]).worldPoint) ?? pickA.world;
  const worldB = asVec3(asRecord(anchors[1]).worldPoint) ?? pickB.world;
  return { distance, verticalDelta: Number.isFinite(verticalDelta) ? verticalDelta : worldA[2] - worldB[2], a: worldA, b: worldB };
}

async function measureStructureHeight(
  mcp: CadgroundMcpClient,
  pictureId: string,
  projection: OrthoProjection,
  points: PlyPoint[],
  structure: RaisedStructure,
  call: (tool: string, args?: Record<string, unknown>) => Promise<{ json: unknown }>,
) {
  const top = nearestPoint(points, structure.top);
  const base = roofBaseNear(points, structure);
  if (!top || !base) {
    throw new Error(`Could not find CADground scene points for ${structure.label} height.`);
  }
  try {
    const measured = await measurePair(
      mcp,
      pictureId,
      projection,
      points,
      [top.x, top.y, top.z],
      [base.x, base.y, base.z],
      call,
    );
    const heightM = Math.abs(measured.verticalDelta);
    return { top: measured.a, heightM };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`CADground measure failed for ${structure.label} height: ${message}`);
  }
}
