import { describe, expect, test } from "bun:test";
import { buildDemoStatus } from "../src/lib/demo-status.ts";
import {
  classifyConnection,
  normalizeApiDevices,
  normalizeCliStatus,
  normalizeLastSeen,
} from "../src/lib/normalize.ts";
import type { TailscaleStatusJson } from "../src/lib/types.ts";

describe("normalize fixture", () => {
  test("normalizes all 10 demo nodes and drops public keys", () => {
    const startedAt = Date.parse("2026-12-29T12:00:00Z");
    const snapshot = normalizeCliStatus(buildDemoStatus(startedAt), "demo");
    expect(snapshot.nodes).toHaveLength(10);
    expect(snapshot.selfId).toBe("demo-node-1");
    expect(snapshot.nodes.map((node) => node.name).sort()).toEqual(
      [
        "demo-backup",
        "demo-build",
        "demo-desktop",
        "demo-laptop",
        "demo-media",
        "demo-nas",
        "demo-old-pc",
        "demo-phone",
        "demo-pi",
        "demo-tablet",
      ].sort(),
    );
    const encoded = JSON.stringify(snapshot);
    expect(encoded.includes("nodekey:")).toBe(false);
    expect(encoded.includes("PublicKey")).toBe(false);
    expect(snapshot.nodes.find((node) => node.name === "demo-laptop")?.tailscaleIps).toEqual([
      "192.0.2.10",
      "2001:db8::10",
    ]);
  });

  test("direct CurAddr wins over a present Relay value", () => {
    const snapshot = normalizeCliStatus(buildDemoStatus(Date.now()), "demo");
    const nas = snapshot.nodes.find((node) => node.name === "demo-nas");
    expect(nas?.connection).toBe("direct");
    expect(nas?.relay).toBeNull();
  });

  test("classifies DERP, peer relay, and offline peers", () => {
    const snapshot = normalizeCliStatus(buildDemoStatus(Date.now()), "demo");
    expect(snapshot.nodes.find((node) => node.name === "demo-phone")?.connection).toBe("derp");
    expect(snapshot.nodes.find((node) => node.name === "demo-phone")?.relay).toBe("nyc");
    expect(snapshot.nodes.find((node) => node.name === "demo-backup")?.connection).toBe("offline");

    expect(
      classifyConnection(
        {
          Online: true,
          CurAddr: "",
          PeerRelay: "demo-peer-relay",
          Relay: "nyc",
        },
        false,
      ),
    ).toBe("peer-relay");
  });

  test("treats a null Peer map as empty and missing IPs as an empty list", () => {
    const status: TailscaleStatusJson = {
      BackendState: "Running",
      Self: {
        ID: "demo-node-1",
        HostName: "demo-laptop",
        OS: "macOS",
        Online: true,
        TailscaleIPs: null,
      },
      Peer: null,
    };
    const snapshot = normalizeCliStatus(status, "demo");
    expect(snapshot.nodes).toHaveLength(1);
    expect(snapshot.nodes[0]?.tailscaleIps).toEqual([]);
  });

  test("zero-time last-seen becomes null", () => {
    expect(normalizeLastSeen("0001-01-01T00:00:00Z")).toBeNull();
    const startedAt = Date.parse("2026-12-29T12:00:00Z");
    const snapshot = normalizeCliStatus(buildDemoStatus(startedAt), "demo");
    const oldPc = snapshot.nodes.find((node) => node.name === "demo-old-pc");
    expect(oldPc?.online).toBe(false);
    expect(oldPc?.lastSeen).toBeNull();
    const backup = snapshot.nodes.find((node) => node.name === "demo-backup");
    expect(backup?.lastSeen).toBe(new Date(startedAt - 3 * 60 * 60 * 1000).toISOString());
  });

  test("API devices map connectedToControl and omit connection paths", () => {
    const snapshot = normalizeApiDevices({
      devices: [
        {
          nodeId: "demo-node-api-1",
          hostname: "demo-api-laptop",
          addresses: ["192.0.2.10", "2001:db8::10"],
          os: "linux",
          connectedToControl: true,
          lastSeen: null,
        },
      ],
    });
    expect(snapshot.mode).toBe("api");
    expect(snapshot.nodes[0]?.connection).toBe("unknown");
    expect(snapshot.nodes[0]?.online).toBe(true);
    expect(snapshot.links).toEqual([]);
  });
});
