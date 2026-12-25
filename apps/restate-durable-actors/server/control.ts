import { actorKey } from "../src/shared/steps.ts";
import { tileFromInspect } from "./derive.ts";
import type {
  ActorTile,
  InspectResult,
  LogEvent,
  QueueEntry,
  RuntimeMode,
  StartRequest,
  SwarmConfig,
  SwarmState,
} from "../src/shared/types.ts";
import { InProcessEngine } from "./inprocess-engine.ts";
import { requireKnownActorKey, UnknownActorKeyError } from "./keys.ts";
import { decideMode, parseModeRequest } from "./mode.ts";
import { ensureRuntimeDirs } from "./paths.ts";
import { RealEngine } from "./real-engine.ts";

const PORT = Number(process.env.CONTROL_PORT ?? "3001");
const ACTORS_VERSION = "0.19.0";

type Engine = RealEngine | InProcessEngine;

const events: LogEvent[] = [];
let eventSeq = 0;
let selectedKey: string | null = "a01";
let engine: Engine | undefined;
let config: SwarmConfig = {
  mode: "inprocess",
  reason: "starting",
  actorsVersion: ACTORS_VERSION,
  realAvailable: false,
};
let bootError: string | undefined;
let crashCounts = new Map<string, number>();

function pushEvent(mode: RuntimeMode, event: { key?: string; attempt?: number; kind: string; message: string }): void {
  eventSeq += 1;
  events.unshift({
    id: `evt-${eventSeq}`,
    at: Date.now(),
    mode,
    key: event.key,
    attempt: event.attempt,
    kind: event.kind,
    message: event.message,
  });
  if (events.length > 200) events.length = 200;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function readBody<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

async function boot(): Promise<void> {
  ensureRuntimeDirs();
  const request = parseModeRequest(process.env.MODE);
  let realError: string | undefined;
  let real: RealEngine | undefined;

  if (request !== "inprocess") {
    real = new RealEngine((event) => pushEvent("real", event));
    try {
      await real.boot();
    } catch (error) {
      realError = error instanceof Error ? error.message : String(error);
      await real.shutdown().catch(() => undefined);
      real = undefined;
    }
  }

  const decision = decideMode(request, realError);
  if (decision.mode === "error") {
    bootError = decision.reason;
    config = {
      mode: "real",
      reason: decision.reason,
      actorsVersion: ACTORS_VERSION,
      realAvailable: false,
    };
    pushEvent("real", { kind: "error", message: decision.reason });
    return;
  }

  if (decision.mode === "real" && real) {
    engine = real;
    config = {
      mode: "real",
      actorsVersion: ACTORS_VERSION,
      realAvailable: true,
    };
    pushEvent("real", { kind: "mode", message: "Real mode: actors run on Restate 1.8.2-actors" });
    return;
  }

  engine = new InProcessEngine((event) => pushEvent("inprocess", event));
  config = {
    mode: "inprocess",
    reason: decision.mode === "inprocess" ? decision.reason : realError,
    actorsVersion: ACTORS_VERSION,
    realAvailable: false,
  };
  pushEvent("inprocess", {
    kind: "mode",
    message: `In-process · simulated scheduler${config.reason ? `: ${config.reason}` : ""}`,
  });
}

async function buildState(): Promise<SwarmState> {
  const meta = engine?.snapshotMeta() ?? {
    started: false,
    gridSize: 12,
    jobsPerActor: 1,
    stepMs: 1000,
  };
  const keys = engine ? engine.keysInPlay() : [];

  const actors: ActorTile[] = [];
  for (const key of keys) {
    const inspect = engine ? await engine.inspect(key) : null;
    const queue = engine ? await engine.queueFor(key) : [];
    observeInspect(key, inspect);
    const running = queue.some((entry) => entry.stage === "running" || entry.status === "running");
    const queued = queue.some((entry) => entry.stage === "inbox" || entry.status === "queued" || entry.status === "new");
    const crashCount = engine ? engine.crashCount(key) : 0;
    actors.push(
      tileFromInspect({
        key,
        inspect,
        queueDepth: queue.filter((entry) => entry.stage !== "finished").length,
        crashCount,
        running,
        queued,
        started: meta.started,
      }),
    );
  }

  const selected = selectedKey && keys.includes(selectedKey) ? selectedKey : (keys[0] ?? null);
  selectedKey = selected;
  const inspect = selected && engine ? await engine.inspect(selected) : null;
  const queue = selected && engine ? await engine.queueFor(selected) : [];

  return {
    config,
    started: meta.started,
    gridSize: meta.gridSize,
    jobsPerActor: meta.jobsPerActor,
    stepMs: meta.stepMs,
    selectedKey: selected,
    actors,
    inspect,
    queue,
    events,
    error: bootError,
  };
}

const seenCommits = new Set<string>();
const seenSkips = new Set<string>();

function observeInspect(key: string, inspect: InspectResult | null): void {
  if (!inspect || !engine) return;
  for (const step of inspect.steps) {
    const id = `${key}:${step.job}:${step.idx}`;
    if (seenCommits.has(id)) continue;
    seenCommits.add(id);
    pushEvent(engine.mode, {
      key,
      attempt: step.attempt,
      kind: "commit",
      message: `${key} committed ${step.job} step ${step.idx} (${step.name}) on attempt ${step.attempt}`,
    });
  }
  for (const event of inspect.events) {
    if (event.kind !== "skip") continue;
    const id = `${key}:${event.job}:${event.idx}:${event.attempt}`;
    if (seenSkips.has(id)) continue;
    seenSkips.add(id);
    pushEvent(engine.mode, {
      key,
      attempt: event.attempt,
      kind: "skip",
      message: `${key} skipped ${event.job} step ${event.idx} on attempt ${event.attempt}`,
    });
  }
}

await boot();

const server = Bun.serve({
  port: PORT,
  async fetch(request) {
    const url = new URL(request.url);
    try {
      if (request.method === "GET" && url.pathname === "/api/config") {
        return json(config);
      }
      if (request.method === "GET" && url.pathname === "/api/state") {
        return json(await buildState());
      }
      if (request.method === "POST" && url.pathname === "/api/select") {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        const body = await readBody<{ key: string }>(request);
        selectedKey = requireKnownActorKey(body.key, engine.keysInPlay());
        return json({ ok: true, selectedKey });
      }
      if (request.method === "POST" && url.pathname === "/api/start") {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        const body = await readBody<StartRequest>(request);
        crashCounts = new Map();
        await engine.start(body);
        selectedKey = actorKey(0);
        return json({ ok: true });
      }
      if (request.method === "POST" && url.pathname.startsWith("/api/crash/")) {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        const key = requireKnownActorKey(
          decodeURIComponent(url.pathname.slice("/api/crash/".length)),
          engine.keysInPlay(),
        );
        await engine.crashOne(key);
        crashCounts.set(key, (crashCounts.get(key) ?? 0) + 1);
        selectedKey = key;
        return json({ ok: true });
      }
      if (request.method === "POST" && url.pathname === "/api/crash-wave") {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        const keys = await engine.crashWave();
        return json({ ok: true, keys });
      }
      if (request.method === "POST" && url.pathname === "/api/reset") {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        await engine.reset();
        events.length = 0;
        seenCommits.clear();
        seenSkips.clear();
        selectedKey = "a01";
        return json({ ok: true });
      }
      if (request.method === "GET" && url.pathname.startsWith("/api/inspect/")) {
        if (!engine) return json({ error: bootError ?? "engine is not ready" }, 503);
        const key = requireKnownActorKey(
          decodeURIComponent(url.pathname.slice("/api/inspect/".length)),
          engine.keysInPlay(),
        );
        const inspect: InspectResult = await engine.inspect(key);
        const queue: QueueEntry[] = await engine.queueFor(key);
        return json({ inspect, queue });
      }
      return json({ error: "not found" }, 404);
    } catch (error) {
      if (error instanceof UnknownActorKeyError) {
        return json({ error: error.message }, error.status);
      }
      return json({ error: error instanceof Error ? error.message : String(error) }, 400);
    }
  },
});

console.log(`[control] listening on ${server.port} in ${config.mode} mode`);

async function shutdown(): Promise<void> {
  if (engine instanceof RealEngine) await engine.shutdown();
  server.stop();
  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
