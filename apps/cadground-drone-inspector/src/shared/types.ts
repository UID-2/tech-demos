export type Mode = "real" | "scripted";

export type Vec3 = [number, number, number];

export type Intent =
  | "measure-roof"
  | "measure-ridge"
  | "measure-width"
  | "measure-footprint"
  | "count-structures"
  | "measure-height"
  | "inspect"
  | "report";

export type TaskPlan = {
  task: string;
  intents: Intent[];
  fullInspection: boolean;
};

export type SceneBounds = {
  min: Vec3;
  max: Vec3;
  center: Vec3;
  size: Vec3;
};

export type RaisedStructure = {
  id: string;
  label: string;
  center: Vec3;
  top: Vec3;
  roofZ: number;
  heightM: number;
  pointCount: number;
};

export type Waypoint = {
  id: string;
  label: string;
  position: Vec3;
  lookAt: Vec3;
};

export type DronePose = {
  position: Vec3;
  target: Vec3;
};

export type DistanceMarker = {
  kind: "distance";
  id: string;
  label: string;
  start: Vec3;
  end: Vec3;
  distanceM: number;
  source: string;
};

export type PinMarker = {
  kind: "pin";
  id: string;
  label: string;
  position: Vec3;
  heightM: number;
  source: string;
};

export type Marker = DistanceMarker | PinMarker;

export type MeasurementRow = {
  label: string;
  value: number;
  unit: string;
  source: string;
};

export type ReportPicture = {
  id: string;
  label: string;
  url: string;
};

export type InspectionReport = {
  task: string;
  scanName: string;
  mode: Mode;
  modeBadge: string;
  simulated: boolean;
  measurements: MeasurementRow[];
  structureCount: number;
  structures: Array<{ label: string; heightM: number }>;
  pictures: ReportPicture[];
  notes: string[];
  markdown: string;
};

export type ToolLogEntry = {
  id: string;
  tool: string;
  argsSummary: string;
  resultSummary: string;
  durationMs: number;
  source: "CADground MCP" | "simulated";
  ok: boolean;
};

export type InspectEvent =
  | { type: "status"; message: string; mode: Mode; simulated: boolean }
  | { type: "log"; entry: ToolLogEntry }
  | { type: "drone"; pose: DronePose; waypointId?: string; waypointLabel?: string }
  | { type: "picture"; picture: ReportPicture }
  | { type: "marker"; marker: Marker }
  | { type: "report"; report: InspectionReport }
  | { type: "error"; message: string; offerScripted: boolean }
  | { type: "done"; ok: boolean };

export type AppConfig = {
  realAvailable: boolean;
  realStarting: boolean;
  reason: string | null;
  cadgroundVersion: string | null;
  defaultMode: Mode;
  forcedScripted: boolean;
  scanName: string;
};

export const REAL_BADGE = "Real · CADground 0.4.1 MCP";
export const SCRIPTED_BADGE = "Scripted · simulated";

export const DEFAULT_TASK = "measure the roof and count the antennas";

export const PRESET_TASKS = [
  "measure the roof ridge and width",
  "count the antennas and measure their heights",
  "full roof inspection report",
] as const;

export function modeBadge(mode: Mode): string {
  switch (mode) {
    case "real":
      return REAL_BADGE;
    case "scripted":
      return SCRIPTED_BADGE;
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}
