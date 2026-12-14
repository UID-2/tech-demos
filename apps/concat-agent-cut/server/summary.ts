import { asNumber, asRecord, asString } from "./json.ts";

export function errorMessage(data: unknown, fallback: string): string {
  const record = asRecord(data);
  const error = asRecord(record.error);
  return asString(error.message) ?? asString(record.message) ?? fallback;
}

export function failureState(data: unknown): string | null {
  const state = asString(asRecord(data).state);
  if (state === "failed" || state === "cancelled") return errorMessage(data, state);
  return null;
}

export function summarize(tool: string, data: unknown): string {
  const record = asRecord(data);
  if (tool === "concat_version") {
    const mcp = asRecord(record.mcp);
    return `Concat ${asString(record.concat) ?? "?"} mcp.mode=${asString(mcp.mode) ?? "?"}`;
  }
  if (tool === "media_probe") {
    const video = asRecord(record.video);
    const duration = asNumber(record.duration);
    return `${duration ?? "?"}s ${asNumber(video.width) ?? "?"}×${asNumber(video.height) ?? "?"}`;
  }
  if (tool === "timeline_read" || record.timeline) {
    const clips = asRecord(record.timeline).clips;
    const count = Array.isArray(clips) ? clips.length : 0;
    if (tool === "timeline_read") return `${count} clips`;
  }
  const createdId = asString(record.createdId);
  if (createdId && tool !== "export_wait") return `created ${createdId}`;
  if (tool === "export_start") return `job ${asString(record.job) ?? "?"}`;
  if (tool === "export_wait" || tool === "export_status") {
    return `state ${asString(record.state) ?? "?"}`;
  }
  if (tool === "preview_frame") {
    return `frame ${asNumber(record.width) ?? "?"}×${asNumber(record.height) ?? "?"}`;
  }
  const failed = failureState(data);
  if (failed) return failed;
  return "ok";
}
