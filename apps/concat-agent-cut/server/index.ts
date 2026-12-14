import { copyFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { RunEvent } from "../src/lib/events.ts";
import { resolveConfig, type ResolvedConfig } from "./config.ts";
import { executePlan } from "./executor.ts";
import { detectIntents } from "./keywords.ts";
import type { Caption, ProbeInfo } from "./model.ts";
import { sampleCaptionsPath, sampleClipPath, workRoot } from "./paths.ts";
import { planRequest } from "./planner.ts";
import { probeFile } from "./probe.ts";
import { loadMockRun, createMockRunner, type MockRun } from "./runners/mock.ts";
import { createRealRunner } from "./runners/real.ts";
import type { ToolRunner } from "./runners/types.ts";
import { detectSilence } from "./silence.ts";
import { parseSrt } from "./srt.ts";

type RunRecord = {
  id: string;
  dir: string;
  events: { seq: number; event: RunEvent }[];
  listeners: Set<(envelope: { seq: number; event: RunEvent }) => void>;
  closed: boolean;
};

const runs = new Map<string, RunRecord>();
let busy = false;
let activeRunner: ToolRunner | null = null;
let seq = 0;

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function emit(run: RunRecord, event: RunEvent): void {
  const envelope = { seq: seq++, event };
  run.events.push(envelope);
  if (event.type === "done" || event.type === "error") run.closed = true;
  for (const listener of run.listeners) listener(envelope);
}

async function readCaptions(sample: boolean, uploadDir: string | null): Promise<Caption[]> {
  if (sample) {
    const file = Bun.file(sampleCaptionsPath);
    if (!(await file.exists())) return [];
    return (await file.json()) as Caption[];
  }
  if (!uploadDir) return [];
  const srtPath = join(uploadDir, "captions.srt");
  const srt = Bun.file(srtPath);
  if (await srt.exists()) return parseSrt(await srt.text());
  return [];
}

function videoResponse(filePath: string, request: Request): Response {
  const file = Bun.file(filePath);
  const size = file.size;
  const common = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
  };
  const range = request.headers.get("range");
  if (!range) {
    return new Response(file, { headers: { ...common, "Content-Length": String(size) } });
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  let start = match[1] ? Number(match[1]) : 0;
  let end = match[2] ? Number(match[2]) : size - 1;
  if (!match[1] && match[2]) {
    const suffix = Number(match[2]);
    start = Math.max(0, size - suffix);
    end = size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  end = Math.min(end, size - 1);
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: {
      ...common,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}

async function startRun(
  config: ResolvedConfig,
  body: { clip?: unknown; request?: unknown },
): Promise<Response> {
  if (config.error) return json({ error: config.error }, 503);
  if (busy) return json({ error: "A run is already in progress" }, 409);
  const requestText = typeof body.request === "string" ? body.request.trim() : "";
  if (!requestText) return json({ error: "Request text is required" }, 400);
  const clip = body.clip;
  if (clip !== "sample" && (typeof clip !== "string" || !/^upload-[a-z0-9]+$/i.test(clip))) {
    return json({ error: "Choose the sample clip or upload one first" }, 400);
  }

  const id = makeId("run");
  const dir = join(workRoot(), "runs", id);
  const run: RunRecord = { id, dir, events: [], listeners: new Set(), closed: false };
  runs.set(id, run);
  busy = true;

  void performRun(config, run, clip, requestText).finally(() => {
    busy = false;
  });
  return json({ runId: id });
}

async function performRun(
  config: ResolvedConfig,
  run: RunRecord,
  clip: "sample" | string,
  requestText: string,
): Promise<void> {
  let runner: ToolRunner | null = null;
  try {
    await mkdir(join(run.dir, "frames"), { recursive: true });
    const inputPath = join(run.dir, "input.mp4");
    const sample = clip === "sample";
    const uploadDir = sample ? null : join(workRoot(), "uploads", clip);
    if (sample) {
      if (!(await Bun.file(sampleClipPath).exists())) {
        throw new Error("Sample clip is missing. Run bun run sample.");
      }
      await copyFile(sampleClipPath, inputPath);
    } else {
      const uploaded = join(uploadDir ?? "", "clip.mp4");
      if (!(await Bun.file(uploaded).exists())) throw new Error("That upload is no longer available");
      await copyFile(uploaded, inputPath);
    }

    let probe: ProbeInfo;
    let silences: { start: number; end: number }[] = [];
    let captions = await readCaptions(sample, uploadDir);
    let mockRun: MockRun | null = null;
    const notes: string[] = [];

    if (config.mode === "mock") {
      mockRun = await loadMockRun();
      probe = mockRun.probe;
      silences = mockRun.silences;
      if (sample) captions = mockRun.captions;
      notes.push("Simulated replay.");
      emit(run, { type: "engine", line: "Simulated replay. Concat is not running." });
      runner = createMockRunner({ run: mockRun, delayMs: 220 });
    } else {
      if (!config.concatBin) throw new Error("Concat is not installed");
      probe = await probeFile(inputPath);
      const intents = detectIntents(requestText);
      if (intents.trim) {
        if (!config.ffmpeg) {
          notes.push("ffmpeg is not installed, so silence could not be detected");
        } else {
          try {
            silences = await detectSilence(inputPath);
          } catch (error) {
            const message = error instanceof Error ? error.message : "silence detection failed";
            notes.push(message);
          }
        }
      }
      const roots = workRoot();
      runner = createRealRunner({
        bin: config.concatBin,
        roots,
        onStderr: (line) => emit(run, { type: "engine", line }),
      });
    }
    activeRunner = runner;

    const projectName = "edit";
    const plan = planRequest({
      request: requestText,
      location: run.dir,
      projectName,
      projectPath: join(run.dir, projectName),
      clipPath: inputPath,
      runDir: run.dir,
      probe,
      silences,
      captions,
    });
    plan.notes.unshift(...notes);

    await executePlan({
      plan,
      runner,
      silences,
      requireHeadless: config.mode === "real",
      originalDuration: config.mode === "mock" && mockRun ? mockRun.originalDuration : probe.duration,
      outputPath: join(run.dir, "output.mp4"),
      frameUrl: (index) => `/api/runs/${run.id}/frames/${index}.png`,
      measureOutput: async (path) => {
        if (config.mode === "mock" && mockRun) return mockRun.outputDuration;
        return (await probeFile(path)).duration;
      },
      onEvent: (event) => {
        if (event.type === "done") {
          emit(run, { ...event, outputUrl: `/api/runs/${run.id}/output.mp4` });
          return;
        }
        emit(run, event);
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "run failed";
    emit(run, { type: "error", message });
  } finally {
    await runner?.close();
    if (activeRunner === runner) activeRunner = null;
  }
}

async function handleUpload(request: Request): Promise<Response> {
  const form = await request.formData();
  const clip = form.get("clip");
  if (!(clip instanceof File)) return json({ error: "Attach a clip file" }, 400);
  if (clip.size > 100 * 1024 * 1024) return json({ error: "Clip must be 100 MB or smaller" }, 413);
  if (!/\.(mp4|mov|webm)$/i.test(clip.name)) {
    return json({ error: "Clip must be an MP4, MOV, or WEBM file" }, 400);
  }
  const id = makeId("upload");
  const dir = join(workRoot(), "uploads", id);
  await mkdir(dir, { recursive: true });
  await Bun.write(join(dir, "clip.mp4"), clip);
  const srt = form.get("srt");
  if (srt instanceof File && srt.size > 0) {
    if (srt.size > 2 * 1024 * 1024) return json({ error: "Caption file must be 2 MB or smaller" }, 413);
    await Bun.write(join(dir, "captions.srt"), srt);
  }
  return json({ uploadId: id, name: clip.name });
}

function eventsResponse(run: RunRecord): Response {
  const encoder = new TextEncoder();
  let listener: ((envelope: { seq: number; event: RunEvent }) => void) | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (envelope: { seq: number; event: RunEvent }) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(envelope)}\n\n`));
        if (envelope.event.type === "done" || envelope.event.type === "error") {
          run.listeners.delete(send);
          controller.close();
        }
      };
      listener = send;
      for (const envelope of run.events) send(envelope);
      if (!run.closed) run.listeners.add(send);
    },
    cancel() {
      if (listener) run.listeners.delete(listener);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

const configPromise = resolveConfig();

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT ?? 3001),
  async fetch(request) {
    const url = new URL(request.url);
    const config = await configPromise;
    if (request.method === "GET" && url.pathname === "/api/config") return json(config);
    if (request.method === "POST" && url.pathname === "/api/upload") return handleUpload(request);
    if (request.method === "POST" && url.pathname === "/api/run") {
      const body = (await request.json().catch(() => null)) as { clip?: unknown; request?: unknown } | null;
      if (!body) return json({ error: "Expected JSON" }, 400);
      return startRun(config, body);
    }
    const events = /^\/api\/runs\/([a-z0-9-]+)\/events$/.exec(url.pathname);
    if (request.method === "GET" && events) {
      const run = runs.get(events[1] ?? "");
      if (!run) return json({ error: "Unknown run" }, 404);
      return eventsResponse(run);
    }
    const frame = /^\/api\/runs\/([a-z0-9-]+)\/frames\/(\d+)\.png$/.exec(url.pathname);
    if (request.method === "GET" && frame) {
      const run = runs.get(frame[1] ?? "");
      const file = run ? Bun.file(join(run.dir, "frames", `${frame[2]}.png`)) : null;
      if (!file || !(await file.exists())) return json({ error: "Frame not found" }, 404);
      return new Response(file, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
    }
    const output = /^\/api\/runs\/([a-z0-9-]+)\/output\.mp4$/.exec(url.pathname);
    if (request.method === "GET" && output) {
      const run = runs.get(output[1] ?? "");
      const filePath = run ? join(run.dir, "output.mp4") : "";
      if (!filePath || !(await Bun.file(filePath).exists())) return json({ error: "Export not found" }, 404);
      return videoResponse(filePath, request);
    }
    return json({ error: "Not found" }, 404);
  },
});

console.log(`[concat-agent-cut] api http://127.0.0.1:${server.port}`);
const ready = await configPromise;
console.log(
  `[concat-agent-cut] mode ${ready.mode}${ready.concatVersion ? ` concat ${ready.concatVersion}` : ""}${ready.error ? ` error: ${ready.error}` : ""}`,
);

async function shutdown(): Promise<void> {
  await activeRunner?.close();
  await rm(join(workRoot(), "runs"), { recursive: true, force: true }).catch(() => {});
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
