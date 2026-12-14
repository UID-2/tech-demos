import type { RunEvent } from "../src/lib/events.ts";
import { asArray, asNumber, asRecord, asString } from "./json.ts";
import type { Interval } from "./model.ts";
import { Bind, type Plan, type PlanStep } from "./planner.ts";
import type { ToolRunner } from "./runners/types.ts";
import { failureState } from "./summary.ts";

export type ExecuteOptions = {
  plan: Plan;
  runner: ToolRunner;
  silences: Interval[];
  requireHeadless: boolean;
  originalDuration: number;
  outputPath: string;
  frameUrl: (index: number) => string;
  measureOutput: (path: string) => Promise<number>;
  onEvent: (event: RunEvent) => void;
};

type State = {
  mediaId: string | null;
  trackId: string | null;
  primaryClipId: string | null;
  silenceClipIds: string[];
  jobId: string | null;
  codec: string;
};

function mainTrackId(data: unknown): string | null {
  const tracks = asArray(asRecord(asRecord(data).timeline).tracks);
  let best: { id: string; index: number } | null = null;
  for (const item of tracks) {
    const track = asRecord(item);
    const id = asString(track.id);
    const index = asNumber(track.index);
    if (!id || index === null) continue;
    if (!best || index < best.index) best = { id, index };
  }
  return best?.id ?? null;
}

export function clipsInsideSilence(data: unknown, trackId: string | null, silences: Interval[]): string[] {
  const clips = asArray(asRecord(asRecord(data).timeline).clips);
  const ids: string[] = [];
  for (const item of clips) {
    const clip = asRecord(item);
    const id = asString(clip.id);
    const kind = asString(clip.kind);
    const track = asString(clip.track);
    const start = asNumber(clip.start);
    const end = asNumber(clip.end);
    if (!id || start === null || end === null) continue;
    if (kind !== "video") continue;
    if (trackId && track !== trackId) continue;
    const inside = silences.some((gap) => start >= gap.start - 0.08 && end <= gap.end + 0.08);
    if (inside) ids.push(id);
  }
  return ids;
}

function resolveValue(value: unknown, state: State): unknown {
  if (value === Bind.mediaId) {
    if (!state.mediaId) throw new Error("missing media id from media_import");
    return state.mediaId;
  }
  if (value === Bind.trackId) {
    if (!state.trackId) throw new Error("missing track id from timeline_read");
    return state.trackId;
  }
  if (value === Bind.primaryClipId) {
    if (!state.primaryClipId) throw new Error("missing clip id from clip_add");
    return state.primaryClipId;
  }
  if (value === Bind.silenceClipIds) {
    if (state.silenceClipIds.length === 0) throw new Error("no silence clips to remove");
    return [...state.silenceClipIds];
  }
  if (value === Bind.jobId) {
    if (!state.jobId) throw new Error("missing export job id");
    return state.jobId;
  }
  if (Array.isArray(value)) return value.map((item) => resolveValue(item, state));
  if (value !== null && typeof value === "object") {
    const resolved: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) resolved[key] = resolveValue(item, state);
    return resolved;
  }
  return value;
}

function resolveArgs(args: Record<string, unknown>, state: State): Record<string, unknown> {
  const resolved = resolveValue(args, state);
  return asRecord(resolved);
}

function absorb(step: PlanStep, data: unknown, state: State, silences: Interval[]): void {
  const record = asRecord(data);
  const createdId = asString(record.createdId);
  if (step.tool === "media_import" && createdId) state.mediaId = createdId;
  if (step.tool === "clip_add" && createdId) state.primaryClipId = createdId;
  if (step.tool === "export_start") {
    const job = asString(record.job);
    if (job) state.jobId = job;
  }
  if (step.tool === "timeline_read") {
    if (!state.trackId) state.trackId = mainTrackId(data);
    if (step.bindSilence) state.silenceClipIds = clipsInsideSilence(data, state.trackId, silences);
  }
}

export async function executePlan(options: ExecuteOptions): Promise<void> {
  const state: State = {
    mediaId: null,
    trackId: null,
    primaryClipId: null,
    silenceClipIds: [],
    jobId: null,
    codec: "h264",
  };
  const { plan, runner } = options;
  options.onEvent({
    type: "plan",
    recognized: plan.recognized,
    notes: plan.notes,
    steps: plan.steps.map((step) => ({ tool: step.tool, label: step.label })),
    frames: plan.steps.flatMap((step) => (step.frame ? [step.frame] : [])),
  });

  const fail = (index: number, step: PlanStep, args: unknown, started: number, message: string) => {
    options.onEvent({
      type: "step-end",
      index,
      tool: step.tool,
      ok: false,
      durationMs: Date.now() - started,
      summary: message,
      result: { message },
    });
    options.onEvent({ type: "error", message });
  };

  for (let index = 0; index < plan.steps.length; index += 1) {
    const step = plan.steps[index];
    if (!step) continue;
    if (step.tool === "export_start") {
      const wait = plan.steps[index + 1];
      const finished = await runExport(options, state, index, step, wait?.tool === "export_wait" ? wait : null);
      if (wait?.tool === "export_wait") index += 1;
      if (!finished) return;
      continue;
    }

    const started = Date.now();
    let args: Record<string, unknown>;
    try {
      args = resolveArgs(step.args, state);
    } catch (error) {
      const message = error instanceof Error ? error.message : "could not resolve tool arguments";
      options.onEvent({
        type: "step-start",
        index,
        tool: step.tool,
        label: step.label,
        args: step.args,
      });
      fail(index, step, step.args, started, message);
      return;
    }

    options.onEvent({ type: "step-start", index, tool: step.tool, label: step.label, args });
    const result = await runner.call(step.tool, args, {
      timeoutMs: step.timeoutMs,
      onProgress: (update) => {
        options.onEvent({
          type: "progress",
          index,
          tool: step.tool,
          progress: update.progress,
          total: update.total,
          message: update.message,
        });
      },
    });
    const failed = !result.ok || result.isError ? result.summary : failureState(result.data);
    if (failed) {
      options.onEvent({
        type: "step-end",
        index,
        tool: step.tool,
        ok: false,
        durationMs: Date.now() - started,
        summary: failed,
        result: result.data,
      });
      options.onEvent({ type: "error", message: failed });
      return;
    }
    if (options.requireHeadless && step.tool === "concat_version") {
      const mode = asString(asRecord(asRecord(result.data).mcp).mode);
      if (mode !== "headless") {
        const message = `mcp.mode is ${mode ?? "missing"}, expected headless`;
        fail(index, step, args, started, message);
        return;
      }
    }
    absorb(step, result.data, state, options.silences);
    options.onEvent({
      type: "step-end",
      index,
      tool: step.tool,
      ok: true,
      durationMs: Date.now() - started,
      summary: result.summary,
      result: result.data,
    });
    if (step.frame) {
      options.onEvent({
        type: "frame",
        index: step.frame.index,
        label: step.frame.label,
        url: options.frameUrl(step.frame.index),
      });
    }
  }

  let outputDuration = options.originalDuration;
  try {
    outputDuration = await options.measureOutput(options.outputPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : "could not read the export";
    options.onEvent({ type: "error", message });
    return;
  }
  options.onEvent({
    type: "done",
    outputUrl: options.outputPath,
    originalDuration: options.originalDuration,
    outputDuration,
    codec: state.codec,
  });
}

async function runExport(
  options: ExecuteOptions,
  state: State,
  index: number,
  start: PlanStep,
  wait: PlanStep | null,
): Promise<boolean> {
  const codecs = ["h264", "av1", "hevc"];
  let lastError = "export failed";
  for (const codec of codecs) {
    const started = Date.now();
    let args: Record<string, unknown>;
    try {
      args = { ...resolveArgs(start.args, state), codec };
    } catch (error) {
      const message = error instanceof Error ? error.message : "could not resolve export arguments";
      options.onEvent({ type: "step-start", index, tool: start.tool, label: start.label, args: start.args });
      options.onEvent({
        type: "step-end",
        index,
        tool: start.tool,
        ok: false,
        durationMs: Date.now() - started,
        summary: message,
        result: { message },
      });
      options.onEvent({ type: "error", message });
      return false;
    }
    const label = codec === "h264" ? start.label : `Start export (${codec})`;
    options.onEvent({ type: "step-start", index, tool: start.tool, label, args });
    const result = await runnerCall(options, start, args);
    if (!result.ok || result.isError) {
      lastError = result.summary;
      options.onEvent({
        type: "step-end",
        index,
        tool: start.tool,
        ok: false,
        durationMs: Date.now() - started,
        summary: result.summary,
        result: result.data,
      });
      continue;
    }
    absorb({ ...start, args }, result.data, state, options.silences);
    options.onEvent({
      type: "step-end",
      index,
      tool: start.tool,
      ok: true,
      durationMs: Date.now() - started,
      summary: `${result.summary} codec ${codec}`,
      result: result.data,
    });
    if (!wait) {
      state.codec = codec;
      return true;
    }
    const waited = await runWait(options, state, index + 1, wait);
    if (waited === true) {
      state.codec = codec;
      return true;
    }
    lastError = waited;
  }
  options.onEvent({ type: "error", message: lastError });
  return false;
}

async function runWait(
  options: ExecuteOptions,
  state: State,
  index: number,
  step: PlanStep,
): Promise<true | string> {
  const started = Date.now();
  let args: Record<string, unknown>;
  try {
    args = resolveArgs(step.args, state);
  } catch (error) {
    const message = error instanceof Error ? error.message : "could not resolve export_wait";
    options.onEvent({ type: "step-start", index, tool: step.tool, label: step.label, args: step.args });
    options.onEvent({
      type: "step-end",
      index,
      tool: step.tool,
      ok: false,
      durationMs: Date.now() - started,
      summary: message,
      result: { message },
    });
    return message;
  }
  options.onEvent({ type: "step-start", index, tool: step.tool, label: step.label, args });
  const result = await runnerCall(options, step, args, (update) => {
    options.onEvent({
      type: "progress",
      index,
      tool: step.tool,
      progress: update.progress,
      total: update.total,
      message: update.message,
    });
  });
  const failed = !result.ok || result.isError ? result.summary : failureState(result.data);
  options.onEvent({
    type: "step-end",
    index,
    tool: step.tool,
    ok: !failed,
    durationMs: Date.now() - started,
    summary: failed || result.summary,
    result: result.data,
  });
  return failed || true;
}

function runnerCall(
  options: ExecuteOptions,
  step: PlanStep,
  args: Record<string, unknown>,
  onProgress?: (update: { progress: number; total: number; message: string }) => void,
) {
  return options.runner.call(step.tool, args, { timeoutMs: step.timeoutMs, onProgress });
}
