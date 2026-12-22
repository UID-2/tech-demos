import { existsSync, readFileSync } from "node:fs";
import { STEP_NAMES } from "../src/shared/steps.ts";
import type { ActorRunStatus, ActorTile, InspectResult, StepCell } from "../src/shared/types.ts";
import { progressPath } from "./paths.ts";

type Progress = {
  job?: string;
  idx?: number;
  done?: boolean;
  attempt?: number;
};

function readProgress(key: string): Progress | undefined {
  const path = progressPath(key);
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Progress;
  } catch {
    return undefined;
  }
}

export function cellsForJob(inspect: InspectResult | null, job: string | undefined, key: string): StepCell[] {
  const progress = readProgress(key);
  return STEP_NAMES.map((name, idx) => {
    const row = inspect?.steps.find((step) => step.job === job && step.idx === idx);
    const skipped = inspect?.events.some((event) => event.kind === "skip" && event.job === job && event.idx === idx);
    if (row && skipped) {
      return { idx, name, status: "skipped", attempt: row.attempt };
    }
    if (row) {
      return { idx, name, status: "committed", attempt: row.attempt };
    }
    if (progress && !progress.done && progress.job === job && progress.idx === idx) {
      return { idx, name, status: "running", attempt: progress.attempt };
    }
    return { idx, name, status: "pending" };
  });
}

export function tileFromInspect(options: {
  key: string;
  inspect: InspectResult | null;
  queueDepth: number;
  crashCount: number;
  running: boolean;
  queued: boolean;
  started: boolean;
}): ActorTile {
  const jobs = [...new Set(options.inspect?.steps.map((step) => step.job) ?? [])];
  const progress = readProgress(options.key);
  const currentJob = progress?.job ?? jobs.at(-1);
  const attempts = options.inspect?.attempts ?? [];
  const attempt = attempts.at(-1)?.attempt ?? progress?.attempt ?? 1;
  let status: ActorRunStatus = "idle";
  if (!options.started) status = "idle";
  else if (options.running) status = "running";
  else if (options.queued) status = "queued";
  else if ((options.inspect?.steps.length ?? 0) > 0) status = "done";

  return {
    key: options.key,
    status,
    attempt,
    crashCount: options.crashCount,
    queueDepth: options.queueDepth,
    currentJob,
    steps: cellsForJob(options.inspect, currentJob, options.key),
  };
}
