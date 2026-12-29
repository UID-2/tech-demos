import { describe, expect, test } from "bun:test";
import { createDashboardApp, resolveMode } from "../server/app.ts";
import { DEVICES_URL, createApiSource } from "../server/sources/api.ts";
import { STATUS_ARGS, createCliSource, pingArgs } from "../server/sources/cli.ts";
import { buildDemoStatus } from "../src/lib/demo-status.ts";

function throwingRunner() {
  return async () => {
    throw new Error("command runner should not be called");
  };
}

function throwingFetch() {
  return async () => {
    throw new Error("fetch should not be called");
  };
}

async function getDashboard(app: ReturnType<typeof createDashboardApp>, init?: RequestInit) {
  return app.fetch(
    new Request("http://127.0.0.1:4318/api/dashboard", {
      headers: { Host: "127.0.0.1:4318", ...(init?.headers ?? {}) },
      ...init,
    }),
  );
}

describe("mode and safety", () => {
  test("unset or demo stays in demo even with a fake API key", async () => {
    expect(resolveMode(undefined)).toBe("demo");
    expect(resolveMode("")).toBe("demo");
    expect(resolveMode("demo")).toBe("demo");

    const app = createDashboardApp({
      modeValue: undefined,
      apiKey: "tskey-demo-fake-not-real",
      allowedPorts: [4318],
      runCommand: throwingRunner(),
      fetchFn: throwingFetch(),
    });
    await app.start();
    const response = await getDashboard(app);
    const body = await response.json();
    app.stop();
    expect(response.status).toBe(200);
    expect(body.mode).toBe("demo");
    expect(app.usedRunner()).toBe(false);
    expect(app.usedFetch()).toBe(false);
    expect(JSON.stringify(body).includes("tskey-demo-fake-not-real")).toBe(false);
  });

  test("CLI mode requires explicit selection", () => {
    expect(resolveMode("cli")).toBe("cli");
    expect(resolveMode("CLI")).toBe("invalid");
  });

  test("API mode missing a key fails", async () => {
    const app = createDashboardApp({
      modeValue: "api",
      apiKey: "",
      allowedPorts: [4318],
      fetchFn: throwingFetch(),
    });
    await app.start();
    const response = await getDashboard(app);
    const body = await response.json();
    app.stop();
    expect(response.status).toBe(503);
    expect(body.error).toContain("TAILSCALE_API_KEY");
    expect(app.usedFetch()).toBe(false);
  });

  test("unknown mode fails", async () => {
    const app = createDashboardApp({
      modeValue: "scan",
      allowedPorts: [4318],
      runCommand: throwingRunner(),
      fetchFn: throwingFetch(),
    });
    await app.start();
    const response = await getDashboard(app);
    app.stop();
    expect(response.status).toBe(503);
    expect(app.usedRunner()).toBe(false);
    expect(app.usedFetch()).toBe(false);
  });

  test("non-GET requests are rejected", async () => {
    const app = createDashboardApp({
      allowedPorts: [4318],
    });
    await app.start();
    const response = await getDashboard(app, { method: "POST" });
    app.stop();
    expect(response.status).toBe(405);
  });

  test("unknown API paths return JSON 404 instead of HTML", async () => {
    const app = createDashboardApp({
      allowedPorts: [4318],
      staticDir: "/tmp",
    });
    await app.start();
    const response = await app.fetch(
      new Request("http://127.0.0.1:4318/api/missing", {
        headers: { Host: "127.0.0.1:4318" },
      }),
    );
    const body = await response.json();
    app.stop();
    expect(response.status).toBe(404);
    expect(body.error).toBe("Not found");
  });
});

describe("live adapters with fakes", () => {
  test("CLI uses exact argument arrays", async () => {
    const calls: string[][] = [];
    const source = createCliSource(async (args) => {
      calls.push(args);
      if (args[1] === "status") {
        return {
          stdout: JSON.stringify(buildDemoStatus(Date.now())),
          stderr: "",
          exitCode: 0,
        };
      }
      return {
        stdout: `pong from demo (${args.at(-1)}) via direct in 11ms`,
        stderr: "",
        exitCode: 0,
      };
    });
    await source.refreshStatus();
    await source.refreshPings();
    expect(calls[0]).toEqual([...STATUS_ARGS]);
    const pingCalls = calls.slice(1);
    expect(pingCalls.length).toBeGreaterThan(0);
    for (const args of pingCalls) {
      expect(args.slice(0, 4)).toEqual(["tailscale", "ping", "-c", "1"]);
      expect(args[4]).toBe("--timeout=2s");
      expect(args).toEqual(pingArgs(args[5] ?? ""));
    }
    const snapshot = source.snapshot();
    expect(snapshot.mode).toBe("cli");
    expect(JSON.stringify(snapshot).includes("nodekey:")).toBe(false);
  });

  test("API issues only a GET to the fixed endpoint and hides the key", async () => {
    const calls: { url: string; method: string; authorization: string | null }[] = [];
    const fakeKey = "tskey-fake-test-key";
    const source = createApiSource(fakeKey, async (input, init) => {
      const headers = new Headers(init?.headers);
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        authorization: headers.get("Authorization"),
      });
      return new Response(
        JSON.stringify({
          devices: [
            {
              nodeId: "demo-node-api-1",
              hostname: "demo-api-host",
              addresses: ["192.0.2.10"],
              os: "linux",
              connectedToControl: true,
              lastSeen: null,
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    await source.refresh();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(DEVICES_URL);
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.authorization?.startsWith("Basic ")).toBe(true);
    const snapshot = source.snapshot();
    const encoded = JSON.stringify(snapshot);
    expect(encoded.includes(fakeKey)).toBe(false);
    expect(encoded.includes("Basic ")).toBe(false);
    expect(snapshot.nodes[0]?.name).toBe("demo-api-host");
  });
});
