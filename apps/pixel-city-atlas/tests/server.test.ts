import { describe, expect, test } from "bun:test";
import { createAtlasApp, OPENROUTER_URL } from "../server/index.ts";

const FAKE_KEY = "sk-or-fake-test-key-not-real";

function request(path: string, init: RequestInit = {}, port = 4321) {
  return new Request(`http://127.0.0.1:${port}${path}`, {
    ...init,
    headers: {
      Host: `127.0.0.1:${port}`,
      ...(init.headers ?? {}),
    },
  });
}

const compact = {
  title: "Harbor Lanterns",
  theme: "fictional waterfront shops",
  street: "LANE",
  avenue: "ROW",
  landmarkType: "market",
  shops: [
    { name: "Lantern Café", sign: "CAFE", description: "A fictional café", floors: 2, color: 0xd8c4a0 },
    { name: "Paper Books", sign: "BOOKS", description: "A fictional bookshop", floors: 1, color: 0xc46a4a },
    { name: "Night Bakery", sign: "BAKERY", description: "A fictional bakery", floors: 2, color: 0xe7b7c8 },
    { name: "Pine Goods", sign: "GOODS", description: "A fictional general store", floors: 1, color: 0x3d4a6b },
  ],
};

describe("atlas server", () => {
  test("no key means live mode is unavailable and no external request occurs", async () => {
    let fetches = 0;
    const app = createAtlasApp({
      apiKey: "",
      model: "",
      allowedPorts: [4321],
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
        body: JSON.stringify({ query: "harbor" }),
      }),
    );
    expect(generate.status).toBe(503);
    expect(fetches).toBe(0);
    expect(JSON.stringify(await generate.json()).includes(FAKE_KEY)).toBe(false);
  });

  test("valid mocked output becomes a valid scene and never leaks the fake key", async () => {
    const app = createAtlasApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4321],
      fetchFn: async (input, init) => {
        expect(String(input)).toBe(OPENROUTER_URL);
        const headers = new Headers(init?.headers);
        expect(headers.get("Authorization")).toBe(`Bearer ${FAKE_KEY}`);
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "```json\n" + JSON.stringify(compact) + "\n```" } }],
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
        body: JSON.stringify({ query: "Harbor Lanterns" }),
      }),
    );
    const body = (await generate.json()) as { scene: { title: string; pixelMyBlock: unknown } };
    expect(generate.status).toBe(200);
    expect(body.scene.title).toBe("Harbor Lanterns");
    expect(body.scene.pixelMyBlock).toBeTruthy();
    expect(JSON.stringify(body).includes(FAKE_KEY)).toBe(false);
  });

  test("invalid output, timeout, oversized requests, and cross-origin fail safely", async () => {
    const invalid = createAtlasApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4321],
      fetchFn: async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: "{\"nope\":true}" } }] }), {
          status: 200,
        }),
    });
    const invalidResponse = await invalid.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "harbor" }),
      }),
    );
    expect(invalidResponse.status).toBe(502);
    expect(JSON.stringify(await invalidResponse.json()).includes(FAKE_KEY)).toBe(false);

    const timeout = createAtlasApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4321],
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
        body: JSON.stringify({ query: "harbor" }),
      }),
    );
    expect(timeoutResponse.status).toBe(502);

    const app = createAtlasApp({
      apiKey: FAKE_KEY,
      model: "fake/model",
      allowedPorts: [4321],
      fetchFn: async () => {
        throw new Error("should not fetch");
      },
    });
    const oversized = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "x".repeat(9000) }),
      }),
    );
    expect(oversized.status).toBe(413);

    const cors = await app.fetch(
      request("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://evil.example",
        },
        body: JSON.stringify({ query: "harbor" }),
      }),
    );
    expect(cors.status).toBe(403);
    expect(cors.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
