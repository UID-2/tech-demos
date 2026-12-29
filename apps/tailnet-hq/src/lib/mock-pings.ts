import type { Machine, PingSample } from "./types.ts";

export const DEFAULT_PING_SEED = 20261229;
export const MAX_PING_SAMPLES = 30;
export const INITIAL_PING_SAMPLES = 20;
export const SPIKE_PEER_NAME = "demo-phone";
export const LOST_PEER_NAME = "demo-media";

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashUnit(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function baselineLatencyMs(node: Machine): number {
  const unit = hashUnit(node.id);
  switch (node.connection) {
    case "direct":
      return 8 + unit * 27;
    case "derp":
    case "peer-relay":
      return 65 + unit * 95;
    case "self":
    case "offline":
    case "unknown":
      return 0;
    default: {
      const exhaustive: never = node.connection;
      return exhaustive;
    }
  }
}

export type PingEngine = {
  seed: number;
  nextRandom: () => number;
  sampleIndex: number;
  history: Record<string, PingSample[]>;
};

export function createPingEngine(seed = DEFAULT_PING_SEED): PingEngine {
  return {
    seed,
    nextRandom: mulberry32(seed),
    sampleIndex: 0,
    history: {},
  };
}

function trimHistory(samples: PingSample[]): PingSample[] {
  if (samples.length <= MAX_PING_SAMPLES) return samples;
  return samples.slice(samples.length - MAX_PING_SAMPLES);
}

function nextLatency(engine: PingEngine, node: Machine): number | null {
  const sampleNumber = engine.sampleIndex;
  if (node.name === LOST_PEER_NAME && sampleNumber % 17 === 0) {
    engine.nextRandom();
    return null;
  }

  const baseline = baselineLatencyMs(node);
  const jitterSpan = 0.15 + engine.nextRandom() * 0.1;
  const jitter = (engine.nextRandom() * 2 - 1) * jitterSpan;
  let latency = baseline * (1 + jitter);

  if (node.name === SPIKE_PEER_NAME && sampleNumber % 12 === 0) {
    latency *= 2;
  }

  return Math.round(latency * 10) / 10;
}

export function recordPingRound(
  engine: PingEngine,
  nodes: Machine[],
  at: string,
): Record<string, PingSample[]> {
  engine.sampleIndex += 1;
  for (const node of nodes) {
    if (node.connection === "self" || !node.online) continue;
    const sample: PingSample = {
      at,
      latencyMs: nextLatency(engine, node),
    };
    const previous = engine.history[node.id] ?? [];
    engine.history[node.id] = trimHistory([...previous, sample]);
  }
  return engine.history;
}

export function pregeneratePings(
  engine: PingEngine,
  nodes: Machine[],
  now: number,
  count = INITIAL_PING_SAMPLES,
): Record<string, PingSample[]> {
  for (let i = 0; i < count; i += 1) {
    const at = new Date(now - (count - i) * 2000).toISOString();
    recordPingRound(engine, nodes, at);
  }
  return engine.history;
}

export function latestLatency(samples: PingSample[] | undefined): number | null {
  if (!samples || samples.length === 0) return null;
  for (let i = samples.length - 1; i >= 0; i -= 1) {
    const value = samples[i]?.latencyMs;
    if (value !== null && value !== undefined) return value;
  }
  return null;
}
