export type DebuggerEvent = {
  sequence: number;
  timestamp: string;
  kind: string;
  nodeId?: string;
  source: "society" | "trace";
  metadata?: Record<string, unknown>;
  summary: string;
};

export type StoredRun = {
  id: string;
  kind: "team" | "crew" | "memory" | "durable";
  mode: "local" | "live";
  badge: string;
  createdAt: string;
  events: DebuggerEvent[];
  payload: unknown;
};

const runs = new Map<string, StoredRun>();
const log: Array<{ at: string; mode: string; message: string }> = [];

export function saveRun(run: StoredRun): void {
  runs.set(run.id, run);
}

export function getRun(id: string): StoredRun | undefined {
  return runs.get(id);
}

export function appendLog(mode: string, message: string): void {
  log.push({ at: new Date().toISOString(), mode, message });
  if (log.length > 200) log.shift();
}

export function readLog(): Array<{ at: string; mode: string; message: string }> {
  return [...log];
}

export function resetRunsForTests(): void {
  runs.clear();
  log.length = 0;
}
