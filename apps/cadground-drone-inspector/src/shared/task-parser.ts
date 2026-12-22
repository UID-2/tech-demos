import type { Intent, TaskPlan } from "./types.ts";

const FULL_INTENTS: Intent[] = [
  "measure-roof",
  "measure-ridge",
  "measure-width",
  "measure-footprint",
  "count-structures",
  "measure-height",
  "inspect",
  "report",
];

function hasAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word));
}

export function parseTask(raw: string): TaskPlan {
  const task = raw.trim() || "full roof inspection report";
  const text = task.toLowerCase();
  const intents = new Set<Intent>();

  const wantsMeasure = hasAny(text, ["measure", "measurement", "dimension", "size"]);
  const mentionsRoof = hasAny(text, ["roof", "ridge", "length"]);
  const mentionsWidth = text.includes("width");
  const mentionsFootprint = hasAny(text, ["area", "footprint"]);
  const mentionsCount = hasAny(text, ["count", "how many"]);
  const mentionsStructure = hasAny(text, ["antenna", "chimney", "stack", "vent"]);
  const mentionsHeight = text.includes("height");
  const mentionsInspect = hasAny(text, ["inspect", "inspection", "report", "survey"]);

  if (wantsMeasure && mentionsRoof) intents.add("measure-roof");
  if (text.includes("ridge") || (wantsMeasure && text.includes("length"))) intents.add("measure-ridge");
  if (mentionsWidth) intents.add("measure-width");
  if (mentionsFootprint) intents.add("measure-footprint");
  if (mentionsCount && mentionsStructure) intents.add("count-structures");
  if (mentionsStructure && (mentionsHeight || mentionsCount || wantsMeasure)) {
    intents.add("count-structures");
    intents.add("measure-height");
  }
  if (mentionsHeight && mentionsStructure) intents.add("measure-height");
  if (mentionsInspect) {
    intents.add("inspect");
    intents.add("report");
  }

  if (intents.size === 0) {
    return { task, intents: [...FULL_INTENTS], fullInspection: true };
  }

  if (intents.has("measure-roof")) {
    intents.add("measure-ridge");
    intents.add("measure-width");
  }

  return { task, intents: [...intents], fullInspection: false };
}

export function wantsRoofMeasures(plan: TaskPlan): boolean {
  return (
    plan.fullInspection ||
    plan.intents.includes("measure-roof") ||
    plan.intents.includes("measure-ridge") ||
    plan.intents.includes("measure-width") ||
    plan.intents.includes("measure-footprint")
  );
}

export function wantsStructures(plan: TaskPlan): boolean {
  return (
    plan.fullInspection ||
    plan.intents.includes("count-structures") ||
    plan.intents.includes("measure-height")
  );
}
