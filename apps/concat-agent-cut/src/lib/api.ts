import type { Envelope, RunEvent } from "./events.ts";

export type AppConfig = {
  mode: "mock" | "real";
  concatBin: string | null;
  concatVersion: string | null;
  mcpMode: string | null;
  ffmpeg: boolean;
  fixtureSource: string;
  error: string | null;
};

export async function getConfig(): Promise<AppConfig> {
  const response = await fetch("/api/config");
  if (!response.ok) throw new Error("Could not read server config");
  return (await response.json()) as AppConfig;
}

export async function uploadClip(clip: File, srt: File | null): Promise<{ uploadId: string; name: string }> {
  const body = new FormData();
  body.set("clip", clip);
  if (srt) body.set("srt", srt);
  const response = await fetch("/api/upload", { method: "POST", body });
  const payload = (await response.json()) as { uploadId?: string; name?: string; error?: string };
  if (!response.ok || !payload.uploadId) throw new Error(payload.error ?? "Upload failed");
  return { uploadId: payload.uploadId, name: payload.name ?? clip.name };
}

export async function startRun(clip: string, request: string): Promise<string> {
  const response = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clip, request }),
  });
  const payload = (await response.json()) as { runId?: string; error?: string };
  if (!response.ok || !payload.runId) throw new Error(payload.error ?? "Could not start the run");
  return payload.runId;
}

export function openRun(runId: string, onEvent: (event: RunEvent) => void): () => void {
  const source = new EventSource(`/api/runs/${runId}/events`);
  const seen = new Set<number>();
  source.onmessage = (message) => {
    const envelope = JSON.parse(message.data) as Envelope;
    if (seen.has(envelope.seq)) return;
    seen.add(envelope.seq);
    onEvent(envelope.event);
    if (envelope.event.type === "done" || envelope.event.type === "error") source.close();
  };
  return () => source.close();
}
