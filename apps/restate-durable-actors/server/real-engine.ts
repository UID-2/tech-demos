import { rmSync } from "node:fs";
import { join } from "node:path";
import { actorKey, jobId, STEP_COUNT } from "../src/shared/steps.ts";
import type { InspectResult, QueueEntry, RuntimeMode, StartRequest } from "../src/shared/types.ts";
import { requestCrash } from "./actor.ts";
import { fetchRestateServer, RESTATE_DIR } from "../scripts/fetch-restate-server.ts";
import { requireKnownActorKey } from "./keys.ts";
import { APP_ROOT, ensureRuntimeDirs } from "./paths.ts";
import { WorkerSupervisor } from "./supervisor.ts";

const INGRESS = "http://127.0.0.1:8080";
const ADMIN = "http://127.0.0.1:9070";

type QueryResponse = {
  rows?: Array<Record<string, unknown>>;
};

async function waitForHttp(url: string, timeoutMs: number): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok || response.status < 500) return;
    } catch {
      // still starting
    }
    await Bun.sleep(150);
  }
  throw new Error(`timed out waiting for ${url}`);
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return fallback;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export class RealEngine {
  readonly mode: RuntimeMode = "real";
  private server: ReturnType<typeof Bun.spawn> | undefined;
  private supervisor: WorkerSupervisor | undefined;
  private started = false;
  private gridSize = 12;
  private jobsPerActor = 1;
  private stepMs = 1000;
  private keys: string[] = [];
  private crashCounts = new Map<string, number>();
  private dataDir = join(RESTATE_DIR, "data");
  private onEvent: (event: { key?: string; attempt?: number; kind: string; message: string }) => void;

  constructor(onEvent: RealEngine["onEvent"]) {
    this.onEvent = onEvent;
  }

  snapshotMeta() {
    return {
      started: this.started,
      gridSize: this.gridSize,
      jobsPerActor: this.jobsPerActor,
      stepMs: this.stepMs,
    };
  }

  keysInPlay(): string[] {
    return this.keys;
  }

  crashCount(key: string): number {
    return this.crashCounts.get(key) ?? 0;
  }

  async boot(): Promise<void> {
    ensureRuntimeDirs();
    const binary = await fetchRestateServer();
    rmSync(this.dataDir, { recursive: true, force: true });
    this.server = Bun.spawn({
      cmd: [binary, "--base-dir", this.dataDir],
      cwd: APP_ROOT,
      stdout: "inherit",
      stderr: "inherit",
    });
    await waitForHttp(`${ADMIN}/health`, 20_000).catch(async () => {
      await waitForHttp(ADMIN, 20_000);
    });

    this.supervisor = new WorkerSupervisor(9080, {
      onRestart: () => {
        this.onEvent({
          kind: "restart",
          message: "worker process killed; running actors interrupted and will resume from committed steps",
        });
      },
      onLog: (line) => {
        this.onEvent({ kind: "worker", message: line });
      },
    });
    await this.supervisor.start();
    await this.register();
  }

  async shutdown(): Promise<void> {
    await this.supervisor?.stop();
    this.supervisor = undefined;
    if (this.server) {
      this.server.kill();
      await this.server.exited;
      this.server = undefined;
    }
  }

  async start(request: StartRequest): Promise<void> {
    this.started = true;
    this.gridSize = request.gridSize;
    this.jobsPerActor = request.jobsPerActor;
    this.stepMs = request.stepMs;
    this.keys = Array.from({ length: request.gridSize }, (_, i) => actorKey(i));
    this.crashCounts = new Map(this.keys.map((key) => [key, 0]));

    for (let jobIndex = 0; jobIndex < request.jobsPerActor; jobIndex += 1) {
      for (const key of this.keys) {
        await this.sendRun(key, jobId(jobIndex), request.stepMs);
      }
    }
    this.onEvent({
      kind: "start",
      message: `started ${request.gridSize} actors on Restate 1.8.2-actors`,
    });
  }

  async reset(): Promise<void> {
    this.started = false;
    this.keys = [];
    await this.shutdown();
    await this.boot();
  }

  async crashOne(key: string): Promise<void> {
    requireKnownActorKey(key, this.keys);
    const interrupted = await this.runningKeys();
    requestCrash(key);
    for (const runningKey of interrupted.length > 0 ? interrupted : [key]) {
      this.crashCounts.set(runningKey, (this.crashCounts.get(runningKey) ?? 0) + 1);
    }
    this.onEvent({
      key,
      kind: "crash",
      message: `${key} crash requested mid-step; the worker process will exit and Restate will retry interrupted invocations`,
    });
  }

  async crashWave(): Promise<string[]> {
    const running = await this.runningKeys();
    if (running.length === 0) throw new Error("no running actors to crash");
    const count = Math.max(1, Math.floor(running.length / 2));
    const picked = [...running].sort(() => Math.random() - 0.5).slice(0, count);
    for (const key of running) {
      this.crashCounts.set(key, (this.crashCounts.get(key) ?? 0) + 1);
    }
    this.supervisor?.killNow();
    this.onEvent({
      kind: "crash-wave",
      message: `crash wave killed the worker process; targeted ${picked.join(", ")}. Every attempt running in that process dies together.`,
    });
    return picked;
  }

  async inspect(key: string): Promise<InspectResult> {
    requireKnownActorKey(key, this.keys);
    try {
      const response = await fetch(`${INGRESS}/worker/${encodeURIComponent(key)}/inspect`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "null",
      });
      if (!response.ok) {
        return { tables: ["steps", "attempts", "events"], steps: [], attempts: [], events: [] };
      }
      return (await response.json()) as InspectResult;
    } catch {
      return { tables: ["steps", "attempts", "events"], steps: [], attempts: [], events: [] };
    }
  }

  async queueFor(key: string): Promise<QueueEntry[]> {
    requireKnownActorKey(key, this.keys);
    const query = `SELECT entry_id, target_handler_name, stage, status, sequence_number, num_attempts FROM sys_vqueues WHERE target_service_name = 'worker' AND target_service_key = '${key}' AND target_handler_name = 'run' ORDER BY sequence_number`;
    let response: Response;
    try {
      response = await fetch(`${ADMIN}/query`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ query }),
      });
    } catch {
      return [];
    }
    if (!response.ok) return [];
    const body = (await response.json()) as QueryResponse | Array<Record<string, unknown>>;
    const rows = Array.isArray(body) ? body : (body.rows ?? []);
    return rows
      .filter((row) => asString(row.target_handler_name, "run") === "run")
      .map((row, index) => ({
        id: asString(row.entry_id, `entry-${index}`),
        handler: asString(row.target_handler_name, "run"),
        stage: asString(row.stage, "unknown"),
        status: asString(row.status, "unknown"),
        sequence: asNumber(row.sequence_number, index + 1),
        attempts: asNumber(row.num_attempts, 1),
      }));
  }

  async runningKeys(): Promise<string[]> {
    const running: string[] = [];
    for (const key of this.keys) {
      const queue = await this.queueFor(key);
      if (queue.some((entry) => entry.stage === "running" || entry.status === "running")) {
        running.push(key);
      }
    }
    return running;
  }

  private async register(): Promise<void> {
    const response = await fetch(`${ADMIN}/deployments`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ uri: "http://127.0.0.1:9080" }),
    });
    if (!response.ok) {
      throw new Error(`deployment registration failed: ${response.status} ${await response.text()}`);
    }
  }

  private async sendRun(key: string, job: string, stepMs: number): Promise<void> {
    requireKnownActorKey(key, this.keys);
    const response = await fetch(`${INGRESS}/worker/${encodeURIComponent(key)}/run/send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ job, steps: STEP_COUNT, stepMs }),
    });
    if (!response.ok) {
      throw new Error(`failed to send run to ${key}: ${response.status} ${await response.text()}`);
    }
  }
}
