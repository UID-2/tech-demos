import { describe, expect, test } from "bun:test";
import { createDemoRuntime } from "../src/lib/demo-runtime.ts";
import {
  DEFAULT_PING_SEED,
  MAX_PING_SAMPLES,
  baselineLatencyMs,
  createPingEngine,
  recordPingRound,
} from "../src/lib/mock-pings.ts";
import { dashboardApiUrl } from "../src/lib/api-url.ts";
import { parsePingLatencyMs } from "../src/lib/ping-parse.ts";
import type { Machine } from "../src/lib/types.ts";

function peer(partial: Partial<Machine> & Pick<Machine, "id" | "name" | "connection">): Machine {
  return {
    os: "linux",
    online: partial.connection !== "offline",
    tailscaleIps: ["192.0.2.11"],
    lastSeen: null,
    relay: partial.connection === "derp" ? "nyc" : null,
    active: true,
    ...partial,
  };
}

describe("mock pings", () => {
  test("same seed gives the same sequence", () => {
    const nodes = [
      peer({ id: "demo-node-2", name: "demo-nas", connection: "direct" }),
      peer({ id: "demo-node-6", name: "demo-phone", connection: "derp" }),
    ];
    const a = createPingEngine(DEFAULT_PING_SEED);
    const b = createPingEngine(DEFAULT_PING_SEED);
    for (let i = 0; i < 8; i += 1) {
      recordPingRound(a, nodes, `t${i}`);
      recordPingRound(b, nodes, `t${i}`);
    }
    expect(a.history).toEqual(b.history);
  });

  test("history never exceeds 30 samples", () => {
    const nodes = [peer({ id: "demo-node-2", name: "demo-nas", connection: "direct" })];
    const engine = createPingEngine(DEFAULT_PING_SEED);
    for (let i = 0; i < 40; i += 1) {
      recordPingRound(engine, nodes, `t${i}`);
    }
    expect(engine.history["demo-node-2"]?.length).toBe(MAX_PING_SAMPLES);
  });

  test("offline nodes get no new pings", () => {
    const online = peer({ id: "demo-node-2", name: "demo-nas", connection: "direct" });
    const offline = peer({
      id: "demo-node-9",
      name: "demo-backup",
      connection: "offline",
      online: false,
    });
    const engine = createPingEngine(DEFAULT_PING_SEED);
    recordPingRound(engine, [online, offline], "t0");
    expect(engine.history["demo-node-2"]?.length).toBe(1);
    expect(engine.history["demo-node-9"]).toBeUndefined();
  });

  test("relayed baselines are higher than direct ones", () => {
    const direct = baselineLatencyMs(
      peer({ id: "demo-node-2", name: "demo-nas", connection: "direct" }),
    );
    const relayed = baselineLatencyMs(
      peer({ id: "demo-node-6", name: "demo-phone", connection: "derp" }),
    );
    expect(relayed).toBeGreaterThan(direct);
    expect(direct).toBeGreaterThanOrEqual(8);
    expect(direct).toBeLessThanOrEqual(35);
    expect(relayed).toBeGreaterThanOrEqual(65);
    expect(relayed).toBeLessThanOrEqual(160);
  });

  test("demo runtime starts with 20 samples and 10 nodes", () => {
    const runtime = createDemoRuntime(Date.parse("2026-12-29T12:00:00Z"));
    const snapshot = runtime.snapshot();
    expect(snapshot.mode).toBe("demo");
    expect(snapshot.nodes).toHaveLength(10);
    const nas = snapshot.nodes.find((node) => node.name === "demo-nas");
    expect(nas).toBeDefined();
    expect(snapshot.pings[nas!.id]?.length).toBe(20);
  });
});

describe("dashboard API URL", () => {
  test("resolves production URLs from the page directory", () => {
    expect(dashboardApiUrl(true, "/index.html")).toBe("/api/dashboard");
    expect(dashboardApiUrl(false, "/")).toBe("/api/dashboard");
    expect(dashboardApiUrl(false, "/index.html")).toBe("/api/dashboard");
    expect(dashboardApiUrl(false, "/preview")).toBe("/preview/api/dashboard");
    expect(dashboardApiUrl(false, "/preview/")).toBe("/preview/api/dashboard");
    expect(dashboardApiUrl(false, "/preview/index.html")).toBe("/preview/api/dashboard");
  });
});

describe("ping parsing", () => {
  test("parses ms, µs, s, and timeout output", () => {
    expect(parsePingLatencyMs("pong from demo-nas (192.0.2.11) via 198.51.100.11:41641 in 12.4ms")).toBe(
      12.4,
    );
    expect(parsePingLatencyMs("pong from demo-pi (192.0.2.13) via direct in 800µs")).toBe(0.8);
    expect(parsePingLatencyMs("pong from demo-phone (192.0.2.15) via DERP(nyc) in 1.5s")).toBe(1500);
    expect(parsePingLatencyMs("timeout waiting for ping")).toBeNull();
  });
});
