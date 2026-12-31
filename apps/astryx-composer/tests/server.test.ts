import { describe, expect, test } from "bun:test";
import { createComposerApp, OPENROUTER_URL } from "../server/app.ts";
import { getPreset } from "../src/lib/presets.ts";

const FAKE_KEY = "sk-or-fake-test-key-not-real";

function request(path: string, init: RequestInit = {}, port = 4320) {
  return new Request(`http://127.0.0.1:${port}${path}`, {
    ...init,
    headers: {
      Host: `127.0.0.1:${port}`,
      ...(init.headers ?? {}),
    },
  });
}

describe("composer server", () => {
  test("no key means live mode is unavailable and makes no external request", async () => {
    let fetches = 0;
    const app = createComposerApp({
      apiKey: "",
      model: "",
      allowedPorts: [4320],
      fetchFn: async () => {
        fetches += 1;
        throw new Error("fetch should not run");
      },
    });
    const status = await app.fetch(request("/api/status"));
    expect(await status.json()).toEqual({ liveAvailable: false });
    const generate = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "settings", locale: "en" }),
      }),
    );
    expect(generate.status).toBe(503);
    expect(fetches).toBe(0);
    expect(JSON.stringify(await generate.json()).includes(FAKE_KEY)).toBe(false);
  });

  test("returns valid mocked output and never leaks the fake key", async () => {
    const spec = getPreset("contact");
    const app = createComposerApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4320],
      fetchFn: async (input, init) => {
        expect(String(input)).toBe(OPENROUTER_URL);
        const headers = new Headers(init?.headers);
        expect(headers.get("Authorization")).toBe(`Bearer ${FAKE_KEY}`);
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "```json\n" + JSON.stringify(spec) + "\n```" } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    });
    const status = await app.fetch(request("/api/status"));
    expect(await status.json()).toEqual({ liveAvailable: true });
    const generate = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "contact form", locale: "en" }),
      }),
    );
    const body = await generate.json();
    expect(generate.status).toBe(200);
    expect(body.spec.root.component).toBe("VStack");
    expect(JSON.stringify(body).includes(FAKE_KEY)).toBe(false);
  });

  test("invalid model output, timeout, bad requests, and cross-origin fail safely", async () => {
    const invalid = createComposerApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4320],
      fetchFn: async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: "{\"nope\":true}" } }] }), {
          status: 200,
        }),
    });
    const invalidResponse = await invalid.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "settings", locale: "en" }),
      }),
    );
    expect(invalidResponse.status).toBe(502);
    expect(JSON.stringify(await invalidResponse.json()).includes(FAKE_KEY)).toBe(false);

    const timeout = createComposerApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4320],
      timeoutMs: 20,
      fetchFn: async (_input, init) => {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(resolve, 100);
          init?.signal?.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("aborted", "AbortError"));
          });
        });
        return new Response("{}", { status: 200 });
      },
    });
    const timeoutResponse = await timeout.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "settings", locale: "en" }),
      }),
    );
    expect(timeoutResponse.status).toBe(502);

    const app = createComposerApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4320],
      fetchFn: async () => {
        throw new Error("should not fetch");
      },
    });
    const bad = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "", locale: "en" }),
      }),
    );
    expect(bad.status).toBe(400);

    const cors = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://evil.example",
        },
        body: JSON.stringify({ description: "settings", locale: "en" }),
      }),
    );
    expect(cors.status).toBe(403);
    expect(cors.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
