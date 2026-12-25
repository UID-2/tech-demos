import { describe, expect, test } from "bun:test";
import { createDefaultRubric } from "../src/rubric-defaults.ts";
import { handleConfigRequest, resolveConfig, resolveRequestMode } from "../server/config.ts";
import { mapDecisionError } from "../server/decisions.ts";
import { handleDecideRequest } from "../server/index.ts";

const secret = "super-secret-gemini-key";

function decideRequest(body: unknown): Request {
  return new Request("http://127.0.0.1/api/decide", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const payload = {
  item: { name: "note.txt", mimeType: "text/plain", text: "Add dark mode.", sampleId: "feature-request" },
  questions: createDefaultRubric(),
};

describe("mode selection", () => {
  test("forces mock when MODE=mock, and otherwise follows the key", () => {
    expect(resolveConfig({})).toEqual({ hasKey: false, mockForced: false, defaultMode: "mock" });
    expect(resolveConfig({ GEMINI_API_KEY: "   " }).defaultMode).toBe("mock");
    expect(resolveConfig({ GEMINI_API_KEY: secret })).toEqual({
      hasKey: true,
      mockForced: false,
      defaultMode: "live",
    });
    expect(resolveConfig({ GEMINI_API_KEY: secret, MODE: "mock" })).toEqual({
      hasKey: true,
      mockForced: true,
      defaultMode: "mock",
    });
    expect(resolveRequestMode("live", { MODE: "mock", GEMINI_API_KEY: secret })).toEqual({
      error: "Live mode is disabled because MODE=mock.",
      status: 400,
    });
    expect(resolveRequestMode("live", {})).toMatchObject({ status: 400 });
    expect(resolveRequestMode("mock", { GEMINI_API_KEY: secret })).toEqual({ mode: "mock" });
    expect(resolveRequestMode(undefined, { GEMINI_API_KEY: secret })).toEqual({ mode: "live" });
  });

  test("config never returns the key", async () => {
    const response = handleConfigRequest({ GEMINI_API_KEY: secret, MODE: "mock" });
    const text = await response.text();
    expect(text).not.toContain(secret);
    expect(JSON.parse(text)).toEqual({ hasKey: true, mockForced: true, defaultMode: "mock" });
  });

  test("mock mode does not call the live client, and live failures are not replaced with mock", async () => {
    let calls = 0;
    const liveDecide = async () => {
      calls += 1;
      throw new Error(`upstream failed for ${secret}`);
    };
    const mocked = await handleDecideRequest(decideRequest({ ...payload, mode: "mock" }), { GEMINI_API_KEY: secret }, {
      liveDecide,
    });
    const mockedBody = await mocked.json();
    expect(mocked.status).toBe(200);
    expect(mockedBody.mode).toBe("mock");
    expect(mockedBody.response.usage.total_output_tokens).toBe(0);
    expect(calls).toBe(0);

    const forced = await handleDecideRequest(
      decideRequest({ ...payload, mode: "live" }),
      { GEMINI_API_KEY: secret, MODE: "mock" },
      { liveDecide },
    );
    expect(forced.status).toBe(400);
    expect(calls).toBe(0);

    const missingKey = await handleDecideRequest(decideRequest({ ...payload, mode: "live" }), {}, { liveDecide });
    expect(missingKey.status).toBe(400);
    expect(calls).toBe(0);

    const failed = await handleDecideRequest(decideRequest({ ...payload, mode: "live" }), { GEMINI_API_KEY: secret }, {
      liveDecide,
    });
    const failedText = await failed.text();
    expect(failed.status).toBe(502);
    expect(failedText).not.toContain(secret);
    expect(failedText).not.toContain("\"mode\":\"mock\"");
    expect(calls).toBe(1);
    expect(mapDecisionError(new Error(`key ${secret}`), [secret])).not.toContain(secret);
  });

  test("a live response that is not a Decisions payload is an error", async () => {
    const response = await handleDecideRequest(
      decideRequest({ ...payload, mode: "live" }),
      { GEMINI_API_KEY: secret },
      { liveDecide: async () => ({ nope: true }) },
    );
    const body = await response.json();
    expect(response.status).toBe(502);
    expect(body.response).toBeUndefined();
    expect(body.mode).toBeUndefined();
  });
});
