import { isIpAddress, parsePingLatencyMs } from "../../src/lib/ping-parse.ts";
import { normalizeCliStatus } from "../../src/lib/normalize.ts";
import type {
  DashboardSnapshot,
  Machine,
  PingSample,
  TailscaleStatusJson,
} from "../../src/lib/types.ts";

export const STATUS_ARGS = ["tailscale", "status", "--json"] as const;
export const PING_TIMEOUT_MS = 5000;
export const MAX_CONCURRENT_PINGS = 4;
export const MAX_PING_SAMPLES = 30;

export type CommandResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
};

export type CommandRunner = (
  args: string[],
  timeoutMs: number,
) => Promise<CommandResult>;

export function pingArgs(ip: string): string[] {
  return ["tailscale", "ping", "-c", "1", "--timeout=2s", ip];
}

export async function defaultCommandRunner(
  args: string[],
  timeoutMs: number,
): Promise<CommandResult> {
  const proc = Bun.spawn(args, {
    stdout: "pipe",
    stderr: "pipe",
    stdin: "ignore",
  });
  const timer = setTimeout(() => {
    proc.kill();
  }, timeoutMs);
  try {
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    return { stdout, stderr, exitCode };
  } finally {
    clearTimeout(timer);
  }
}

function trimHistory(samples: PingSample[]): PingSample[] {
  if (samples.length <= MAX_PING_SAMPLES) return samples;
  return samples.slice(samples.length - MAX_PING_SAMPLES);
}

async function mapPool<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      if (current !== undefined) await worker(current);
    }
  });
  await Promise.all(runners);
}

export type CliSource = {
  refreshStatus: () => Promise<void>;
  refreshPings: () => Promise<void>;
  snapshot: () => DashboardSnapshot;
  lastError: () => string | null;
};

export function createCliSource(runCommand: CommandRunner = defaultCommandRunner): CliSource {
  let nodesSnapshot: Omit<DashboardSnapshot, "pings"> | null = null;
  let error: string | null = null;
  const pings: Record<string, PingSample[]> = {};

  const snapshot = (): DashboardSnapshot => {
    if (!nodesSnapshot) {
      throw new Error(error ?? "CLI status is not available yet");
    }
    return {
      ...nodesSnapshot,
      pings,
      generatedAt: new Date().toISOString(),
    };
  };

  const refreshStatus = async (): Promise<void> => {
    try {
      const result = await runCommand([...STATUS_ARGS], PING_TIMEOUT_MS);
      if (result.exitCode !== 0) {
        throw new Error(result.stderr.trim() || "tailscale status failed");
      }
      const parsed = JSON.parse(result.stdout) as TailscaleStatusJson;
      nodesSnapshot = normalizeCliStatus(parsed, "cli");
      error = null;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : "tailscale status failed";
      throw cause;
    }
  };

  const refreshPings = async (): Promise<void> => {
    if (!nodesSnapshot) return;
    const onlinePeers = nodesSnapshot.nodes.filter(
      (node) => node.online && node.connection !== "self",
    );
    await mapPool(onlinePeers, MAX_CONCURRENT_PINGS, async (node: Machine) => {
      const ip = node.tailscaleIps.find((value) => isIpAddress(value));
      const at = new Date().toISOString();
      let latencyMs: number | null = null;
      if (ip) {
        try {
          const result = await runCommand(pingArgs(ip), PING_TIMEOUT_MS);
          const output = `${result.stdout}\n${result.stderr}`;
          latencyMs = result.exitCode === 0 ? parsePingLatencyMs(output) : null;
        } catch {
          latencyMs = null;
        }
      }
      const previous = pings[node.id] ?? [];
      pings[node.id] = trimHistory([...previous, { at, latencyMs }]);
    });
  };

  return {
    refreshStatus,
    refreshPings,
    snapshot,
    lastError: () => error,
  };
}
