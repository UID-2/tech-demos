import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { downsample, encodeBinaryPly, readPly, type PlyPoint } from "../src/shared/ply.ts";
import type { AppConfig, InspectEvent, Mode } from "../src/shared/types.ts";
import { selectMode } from "./mode.ts";
import { getPicture } from "./pictures.ts";
import { runRealInspection } from "./real/engine.ts";
import { getRuntime } from "./real/runtime.ts";
import { runScriptedInspection } from "./scripted/engine.ts";

const appRoot = resolve(import.meta.dir, "..");
const samplePath = resolve(appRoot, "public/samples/roof-sample.ply");
const port = Number(process.env.PORT ?? 3001);

let realScanPoints: PlyPoint[] | null = null;
let inspectLock = false;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function loadSampleBytes(): Promise<Uint8Array> {
  return new Uint8Array(await readFile(samplePath));
}

function currentConfig(): AppConfig {
  const runtime = getRuntime(appRoot);
  const forced = (process.env.MODE ?? "").trim().toLowerCase() === "scripted";
  const decision = selectMode({
    envMode: process.env.MODE,
    realAvailable: runtime.status.available,
    realReason: runtime.status.starting
      ? "CADground runtime is still starting."
      : runtime.status.reason,
  });
  return {
    realAvailable: runtime.status.available,
    realStarting: runtime.status.starting,
    reason: decision.reason,
    cadgroundVersion: runtime.status.version,
    defaultMode: decision.mode,
    forcedScripted: forced,
    scanName: runtime.status.available ? "CADground Roof inspection" : "Procedural gabled roof",
  };
}

async function handleInspect(request: Request): Promise<Response> {
  if (inspectLock) return json({ error: "An inspection is already running." }, 409);
  const body = (await request.json().catch(() => ({}))) as { task?: string; mode?: Mode };
  const task = (body.task ?? "").trim() || "measure the roof and count the antennas";
  const config = currentConfig();
  const requested: Mode = body.mode ?? config.defaultMode;
  const mode: Mode =
    requested === "real" && config.realAvailable && !config.forcedScripted ? "real" : "scripted";

  inspectLock = true;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: InspectEvent) => {
        controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      try {
        if (requested === "real" && mode !== "real") {
          send({
            type: "error",
            message: config.reason ?? "Real mode is unavailable.",
            offerScripted: true,
          });
          send({ type: "done", ok: false });
          return;
        }
        if (mode === "real") {
          await runRealInspection({
            runtime: getRuntime(appRoot),
            task,
            onEvent: send,
            onScanPly: (points) => {
              realScanPoints = points;
            },
          });
        } else {
          const plyBytes = await loadSampleBytes();
          await runScriptedInspection({
            plyBytes,
            task,
            delayMs: 320,
            onEvent: send,
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        send({
          type: "status",
          message,
          mode,
          simulated: mode === "scripted",
        });
        send({
          type: "error",
          message,
          offerScripted: mode === "real",
        });
        send({ type: "done", ok: false });
      } finally {
        inspectLock = false;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
    },
  });
}

async function handleScan(): Promise<Response> {
  const runtime = getRuntime(appRoot);
  if (runtime.status.available && runtime.scanPlyPath) {
    const bytes = await readFile(runtime.scanPlyPath);
    const cloud = readPly(bytes);
    const points = realScanPoints ?? downsample(cloud.points, 25000);
    return new Response(encodeBinaryPly(points), {
      headers: { "content-type": "application/octet-stream" },
    });
  }
  if (runtime.status.available && realScanPoints) {
    return new Response(encodeBinaryPly(realScanPoints), {
      headers: { "content-type": "application/octet-stream" },
    });
  }
  const sample = await loadSampleBytes();
  return new Response(sample, {
    headers: { "content-type": "application/octet-stream" },
  });
}

export function startServer(listenPort = port) {
  if ((process.env.MODE ?? "").trim().toLowerCase() !== "scripted") {
    void getRuntime(appRoot).ensureStarted();
  } else {
    getRuntime(appRoot).status.reason = "MODE=scripted forces Scripted mode.";
  }

  return Bun.serve({
    hostname: "127.0.0.1",
    port: listenPort,
    idleTimeout: 255,
    async fetch(request) {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/api/config") {
        return json(currentConfig());
      }
      if (request.method === "POST" && url.pathname === "/api/inspect") {
        return handleInspect(request);
      }
      if (request.method === "GET" && url.pathname === "/api/scan") {
        return handleScan();
      }
      const pictureMatch = url.pathname.match(/^\/api\/picture\/([^/]+)$/);
      if (request.method === "GET" && pictureMatch) {
        const picture = getPicture(decodeURIComponent(pictureMatch[1] ?? ""));
        if (!picture) return new Response("Not found", { status: 404 });
        return new Response(picture.bytes, { headers: { "content-type": picture.mime } });
      }
      return new Response("Not found", { status: 404 });
    },
  });
}

if (import.meta.main) {
  const server = startServer();
  const shutdown = () => {
    void getRuntime(appRoot).stop();
    server.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  console.log(`[cadground-drone-inspector] API http://${server.hostname}:${server.port}`);
}
