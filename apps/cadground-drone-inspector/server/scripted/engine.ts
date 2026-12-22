import { computeBounds } from "../../src/shared/bounds.ts";
import { detectRaisedStructures } from "../../src/shared/detect.ts";
import { measureRoofGeometry } from "../../src/shared/measure-geometry.ts";
import { readPly, type PlyPoint } from "../../src/shared/ply.ts";
import { rasterizeLookAt, rasterizeTopDown } from "../png.ts";
import { buildReport } from "../../src/shared/report.ts";
import { buildRoute } from "../../src/shared/route.ts";
import { parseTask, wantsRoofMeasures, wantsStructures } from "../../src/shared/task-parser.ts";
import {
  SCRIPTED_BADGE,
  type DistanceMarker,
  type InspectEvent,
  type MeasurementRow,
  type PinMarker,
  type ReportPicture,
} from "../../src/shared/types.ts";
import { storePicture } from "../pictures.ts";

export type ScriptedRunOptions = {
  plyBytes: Uint8Array;
  task: string;
  scanName?: string;
  delayMs?: number;
  onEvent: (event: InspectEvent) => void | Promise<void>;
};

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logId(step: number): string {
  return `scripted-${step}`;
}

export async function runScriptedInspection(options: ScriptedRunOptions): Promise<void> {
  const delayMs = options.delayMs ?? 280;
  const scanName = options.scanName ?? "Procedural gabled roof";
  const plan = parseTask(options.task);
  const cloud = readPly(options.plyBytes);
  const points: PlyPoint[] = cloud.points;
  const bounds = computeBounds(points);
  const structures = detectRaisedStructures(points);
  const roof = measureRoofGeometry(points);
  const route = buildRoute(bounds, wantsStructures(plan) || plan.fullInspection ? structures : []);
  const pictures: ReportPicture[] = [];
  const measurements: MeasurementRow[] = [];
  let step = 0;

  const emit = async (event: InspectEvent) => {
    await options.onEvent(event);
  };

  const log = async (
    tool: string,
    argsSummary: string,
    resultSummary: string,
    started: number,
    ok = true,
  ) => {
    step += 1;
    await emit({
      type: "log",
      entry: {
        id: logId(step),
        tool,
        argsSummary,
        resultSummary,
        durationMs: Math.max(1, Date.now() - started),
        source: "simulated",
        ok,
      },
    });
  };

  await emit({
    type: "status",
    message: `Planning “${plan.task}” in ${SCRIPTED_BADGE} mode.`,
    mode: "scripted",
    simulated: true,
  });

  let started = Date.now();
  await sleep(delayMs);
  await log("parse_task", plan.task, `intents: ${plan.intents.join(", ") || "full inspection"}`, started);

  started = Date.now();
  await sleep(delayMs);
  await log(
    "detect_structures",
    `${points.length} sample points`,
    `${structures.length} raised structures`,
    started,
  );

  started = Date.now();
  await sleep(delayMs);
  await log("build_route", `${route.length} waypoints`, route.map((wp) => wp.label).join(" → "), started);

  for (const waypoint of route) {
    started = Date.now();
    await emit({
      type: "drone",
      pose: { position: waypoint.position, target: waypoint.lookAt },
      waypointId: waypoint.id,
      waypointLabel: waypoint.label,
    });
    await sleep(delayMs);
    await log(
      "move_camera",
      waypoint.label,
      `pose [${waypoint.position.map((n) => n.toFixed(2)).join(", ")}]`,
      started,
    );

    started = Date.now();
    const png =
      waypoint.id === "overview" || waypoint.id === "return"
        ? rasterizeTopDown(points)
        : rasterizeLookAt(points, waypoint.position, waypoint.lookAt);
    const pictureId = `scripted-${waypoint.id}`;
    storePicture(pictureId, png);
    const picture: ReportPicture = {
      id: pictureId,
      label: waypoint.label,
      url: `/api/picture/${pictureId}`,
    };
    pictures.push(picture);
    await emit({ type: "picture", picture });
    await sleep(Math.min(delayMs, 180));
    await log("take_picture", waypoint.label, pictureId, started);
  }

  if (wantsRoofMeasures(plan) || plan.fullInspection) {
    if (plan.fullInspection || plan.intents.includes("measure-ridge") || plan.intents.includes("measure-roof")) {
      const marker: DistanceMarker = {
        kind: "distance",
        id: "ridge-length",
        label: "Ridge length",
        start: roof.ridgeStart,
        end: roof.ridgeEnd,
        distanceM: roof.ridgeLengthM,
        source: "simulated sample geometry",
      };
      measurements.push({
        label: "Ridge length",
        value: roof.ridgeLengthM,
        unit: "m",
        source: marker.source,
      });
      await emit({ type: "marker", marker });
      started = Date.now();
      await log("measure", "ridge endpoints", `${roof.ridgeLengthM.toFixed(3)} m`, started);
    }
    if (plan.fullInspection || plan.intents.includes("measure-width") || plan.intents.includes("measure-roof")) {
      const marker: DistanceMarker = {
        kind: "distance",
        id: "roof-width",
        label: "Roof width",
        start: roof.widthStart,
        end: roof.widthEnd,
        distanceM: roof.widthM,
        source: "simulated sample geometry",
      };
      measurements.push({
        label: "Roof width",
        value: roof.widthM,
        unit: "m",
        source: marker.source,
      });
      await emit({ type: "marker", marker });
      started = Date.now();
      await log("measure", "roof width", `${roof.widthM.toFixed(3)} m`, started);
    }
    if (plan.fullInspection || plan.intents.includes("measure-footprint")) {
      measurements.push({
        label: "Roof footprint",
        value: roof.footprintM2,
        unit: "m²",
        source: "simulated sample geometry",
      });
      started = Date.now();
      await log("measure", "roof footprint", `${roof.footprintM2.toFixed(2)} m²`, started);
    }
  }

  if (wantsStructures(plan) || plan.fullInspection) {
    measurements.push({
      label: "Antenna/chimney count",
      value: structures.length,
      unit: "count",
      source: "simulated raised-structure detection",
    });
    for (const structure of structures) {
      const marker: PinMarker = {
        kind: "pin",
        id: structure.id,
        label: structure.label,
        position: structure.top,
        heightM: structure.heightM,
        source: "simulated raised-structure detection",
      };
      await emit({ type: "marker", marker });
      if (plan.fullInspection || plan.intents.includes("measure-height") || wantsStructures(plan)) {
        measurements.push({
          label: `${structure.label} height`,
          value: structure.heightM,
          unit: "m",
          source: marker.source,
        });
      }
    }
    started = Date.now();
    await log("count_structures", "antenna|chimney|stack", `${structures.length} found`, started);
  }

  const notes = [
    "Scripted mode uses a deterministic local engine over the procedural roof sample.",
    "Distances are computed from the sample point cloud, not from CADground MCP.",
    `Route: ${route.map((wp) => wp.label).join(" → ")}.`,
  ];
  const report = buildReport({
    task: plan.task,
    scanName,
    mode: "scripted",
    measurements,
    structures: wantsStructures(plan) || plan.fullInspection ? structures : [],
    pictures,
    notes,
  });
  await emit({ type: "report", report });
  await emit({ type: "done", ok: true });
}
