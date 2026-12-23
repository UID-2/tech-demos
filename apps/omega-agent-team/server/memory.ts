import { FileMemoryStore, FileTraceSink, agent, runAgent, type ModelProvider } from "@future-agi/omega-core";
import { randomUUID } from "node:crypto";
import { resolveRequestedMode, type DemoMode } from "./mode.ts";
import { loadOmega } from "./omega.ts";
import { ensureDataDir, memoryPath, tracePathFor } from "./paths.ts";
import { createLiveProvider } from "./providers/live.ts";
import { appendLog, saveRun, type DebuggerEvent } from "./run-store.ts";
import { isUserId, RequestError } from "./validate.ts";

function store(): FileMemoryStore {
  ensureDataDir();
  return new FileMemoryStore(memoryPath());
}

function localMemoryModel(): ModelProvider {
  return {
    id: "local",
    supports: ["text"],
    generate: async () => ({ content: "Noted from memory." }),
  };
}

export async function putMemory(userId: string, content: string) {
  await loadOmega();
  if (!isUserId(userId)) throw new RequestError(400, "userId is invalid");
  const memory = store();
  const existing = (await memory.list("user")).find(
    (item) => item.ownerId === userId && item.content === content,
  );
  const record =
    existing ??
    (await memory.put({
      scope: "user",
      ownerId: userId,
      content,
      tags: [],
      importance: 0.8,
    }));
  appendLog("Local models · real Omega 1.8.3", `Stored memory for ${userId}`);
  return { record, ...(await readMemoryState()) };
}

export async function readMemoryState() {
  await loadOmega();
  const memory = store();
  const records = await memory.list("user");
  const operations = await memory.listOperations();
  return {
    records: records.map((record) => ({
      id: record.id,
      ownerId: record.ownerId,
      content: record.content,
      scope: record.scope,
    })),
    operations: operations.map((operation) => ({
      id: operation.id,
      kind: operation.kind,
      createdAt: operation.createdAt,
      memoryId: operation.memoryId,
      after: operation.after,
    })),
  };
}

export async function askMemory(userId: string, question: string, mode: DemoMode) {
  await loadOmega();
  if (!isUserId(userId)) throw new RequestError(400, "userId is invalid");
  const resolved = resolveRequestedMode(mode);
  const provider = resolved.mode === "live" && resolved.model
    ? createLiveProvider(resolved.model)
    : localMemoryModel();
  const modelId = resolved.mode === "live" && resolved.model ? resolved.model : "local";
  const runId = `memory_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const sink = new FileTraceSink(tracePathFor(runId));
  const concierge = agent({
    name: "Concierge",
    instructions: "Answer from memory.",
    model: modelId,
    memory: { enabled: true, scopes: ["user"] },
  });
  const result = await runAgent(concierge, question, {
    providers: [provider],
    memory: store(),
    trace: sink,
    run: { userId },
  });
  const recalled = result.memoriesRecalled?.map((record) => record.content) ?? [];
  const trace = await sink.list(result.traceId);
  const events: DebuggerEvent[] = trace.map((event, index) => ({
    sequence: index,
    timestamp: String((event as { timestamp?: string }).timestamp ?? new Date().toISOString()),
    kind: event.kind,
    source: "trace",
    metadata: event as unknown as Record<string, unknown>,
    summary: event.kind,
  }));
  const payload = {
    runId,
    mode: resolved.mode,
    badge: resolved.badge,
    userId,
    question,
    answer: typeof result.content === "string" ? result.content : JSON.stringify(result.content),
    memoriesRecalled: recalled,
    ...(await readMemoryState()),
  };
  saveRun({
    id: runId,
    kind: "memory",
    mode: resolved.mode,
    badge: resolved.badge,
    createdAt: new Date().toISOString(),
    events,
    payload,
  });
  appendLog(resolved.badge, `Asked memory as ${userId}: recalled ${recalled.length}`);
  return payload;
}
