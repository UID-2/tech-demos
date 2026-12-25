import {
  DurableRunController,
  FileDurableRunStore,
  FileTraceSink,
  createOmega,
  type DurableRunRecord,
} from "@future-agi/omega-core";
import { functionModel } from "@future-agi/omega-core/testing";
import { randomUUID } from "node:crypto";
import { badgeFor, resolveRequestedMode, type DemoMode } from "./mode.ts";
import { loadOmega } from "./omega.ts";
import { APP_ROOT, durableStorePath, ensureDataDir, tracePathFor } from "./paths.ts";
import { createLiveProvider } from "./providers/live.ts";
import { appendLog, saveRun, type DebuggerEvent } from "./run-store.ts";
import { RequestError } from "./validate.ts";

export const RECOVER_STALE_AFTER_MS = 2000;

const AGENT = {
  id: "digest",
  name: "Digest",
  instructions: "Summarize last night's checkout alerts in one sentence.",
  model: "local",
};

type ChildHandle = {
  proc: ReturnType<typeof Bun.spawn>;
  startedByThisServer: true;
};

let child: ChildHandle | null = null;
let currentRunId: string | null = null;
let currentMode: DemoMode = "local";

function snapshot(record: DurableRunRecord | undefined) {
  if (!record) return null;
  return {
    id: record.id,
    status: record.status,
    assignedWorkerId: record.metadata?.assignedWorkerId ?? null,
    recoveredAt: record.metadata?.recoveredAt ?? null,
    previousStatus: record.metadata?.previousStatus ?? null,
    recoveredByWorkerId: record.metadata?.recoveredByWorkerId ?? null,
    output: record.output?.content ?? null,
    error: record.error ?? null,
    updatedAt: record.updatedAt,
    startedAt: record.startedAt ?? null,
    metadata: record.metadata ?? {},
  };
}

function answeringProvider(mode: DemoMode) {
  const resolved = resolveRequestedMode(mode);
  if (resolved.mode === "live" && resolved.model) {
    return { provider: createLiveProvider(resolved.model), model: resolved.model, badge: resolved.badge };
  }
  return {
    provider: functionModel({
      id: "local",
      respond: () => ({ content: "Recovered run: checkout 500s came from deploy d-4812." }),
    }),
    model: "local",
    badge: resolved.badge,
  };
}

function controllerFor(mode: DemoMode, traceFile?: string) {
  const { provider } = answeringProvider(mode);
  const app = createOmega({
    providers: [provider],
    trace: traceFile ? new FileTraceSink(traceFile) : undefined,
  });
  return new DurableRunController({
    runtime: app.runtime,
    store: new FileDurableRunStore(durableStorePath()),
  });
}

async function currentRecord(): Promise<DurableRunRecord | undefined> {
  if (!currentRunId) return undefined;
  return new FileDurableRunStore(durableStorePath()).get(currentRunId);
}

export async function durableStatus() {
  await loadOmega();
  ensureDataDir();
  return {
    run: snapshot(await currentRecord()),
    workerAlive: child !== null && child.proc.exitCode === null,
    recoverStaleAfterMs: RECOVER_STALE_AFTER_MS,
    note: "Stale recovery re-sends the in-flight model turn.",
  };
}

export async function submitDurable(mode: DemoMode) {
  await loadOmega();
  ensureDataDir();
  if (child && child.proc.exitCode === null) {
    throw new RequestError(409, "A worker child is still running");
  }
  const resolved = resolveRequestedMode(mode);
  currentMode = mode;
  const controller = controllerFor(mode);
  const queued = await controller.submit(
    { ...AGENT, model: resolved.mode === "live" && resolved.model ? resolved.model : "local" },
    { input: "Summarize last night's checkout alerts." },
  );
  currentRunId = queued.id;
  appendLog(resolved.badge, `Durable job submitted ${queued.id}`);
  return durableStatus();
}

export async function startDurableWorker() {
  await loadOmega();
  if (!currentRunId) throw new RequestError(409, "Submit a durable job first");
  if (child && child.proc.exitCode === null) {
    throw new RequestError(409, "A worker child is already running");
  }
  const record = await currentRecord();
  if (!record || record.status !== "queued") {
    throw new RequestError(409, "The durable job is not queued");
  }
  const liveModel = currentMode === "live" ? (resolveRequestedMode("live").model ?? "") : "";
  const proc = Bun.spawn(
    ["bun", "server/durable-worker.ts", durableStorePath(), "hang", "child", liveModel],
    {
      cwd: APP_ROOT,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ...process.env,
        OMEGA_TELEMETRY: "0",
        DO_NOT_TRACK: "1",
        OMEGA_FI_TRACING: "off",
      },
    },
  );
  child = { proc, startedByThisServer: true };

  const started = Date.now();
  let latest = await currentRecord();
  while (latest?.status !== "running" && Date.now() - started < 10_000) {
    if (proc.exitCode !== null) {
      throw new RequestError(500, "Worker child exited before claiming the run");
    }
    await Bun.sleep(40);
    latest = await currentRecord();
  }
  if (latest?.status !== "running") {
    throw new RequestError(500, "Worker child did not claim the run");
  }
  appendLog(badgeFor(currentMode), `Durable worker claimed ${currentRunId}`);
  return durableStatus();
}

export async function crashDurableWorker() {
  await loadOmega();
  if (!child || !child.startedByThisServer) {
    throw new RequestError(409, "No worker child started by this server");
  }
  if (child.proc.exitCode !== null) {
    throw new RequestError(409, "The worker child has already exited");
  }
  child.proc.kill("SIGKILL");
  await child.proc.exited;
  child = null;
  const record = await currentRecord();
  appendLog(badgeFor(currentMode), `Durable worker crashed; run stayed ${record?.status ?? "missing"}`);
  return durableStatus();
}

export async function recoverDurable() {
  await loadOmega();
  if (!currentRunId) throw new RequestError(409, "Submit a durable job first");
  if (child && child.proc.exitCode === null) {
    throw new RequestError(409, "Crash the worker before recovering");
  }
  const record = await currentRecord();
  if (!record) throw new RequestError(404, "Durable run not found");
  const stamp = Date.parse(record.updatedAt || record.startedAt || record.createdAt);
  const waitMs = Math.max(0, RECOVER_STALE_AFTER_MS - (Date.now() - stamp) + 50);
  if (waitMs > 0) await Bun.sleep(waitMs);

  const runId = `durable_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const replacement = controllerFor(currentMode, tracePathFor(runId));
  const recovered = await replacement.dispatchNext({
    recoverStaleAfterMs: RECOVER_STALE_AFTER_MS,
    workerId: "recovery",
  });
  const final = await currentRecord();
  const resolved = resolveRequestedMode(currentMode);
  const payload = {
    runId,
    durableId: currentRunId,
    mode: resolved.mode,
    badge: resolved.badge,
    recovered: snapshot(final),
    dispatchStatus: recovered?.status ?? null,
    note: "Stale recovery re-sends the in-flight model turn.",
  };
  const events: DebuggerEvent[] = [
    {
      sequence: 0,
      timestamp: new Date().toISOString(),
      kind: "durable.recovered",
      source: "trace",
      summary: `recovered ${final?.status ?? "unknown"} at ${String(final?.metadata?.recoveredAt ?? "")}`,
      metadata: (final?.metadata ?? {}) as Record<string, unknown>,
    },
  ];
  saveRun({
    id: runId,
    kind: "durable",
    mode: resolved.mode,
    badge: resolved.badge,
    createdAt: new Date().toISOString(),
    events,
    payload,
  });
  appendLog(resolved.badge, `Durable run recovered ${final?.status ?? "missing"}`);
  return { ...payload, ...(await durableStatus()) };
}

export function resetDurableForTests(): void {
  if (child && child.startedByThisServer && child.proc.exitCode === null) {
    child.proc.kill("SIGKILL");
  }
  child = null;
  currentRunId = null;
}
