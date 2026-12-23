import { describe, expect, test } from "bun:test";
import { handleRequest } from "../server/index.ts";
import { isRunId, readJsonObject, RequestError } from "../server/validate.ts";

describe("request validation", () => {
  test("accepts only safe run ids", () => {
    expect(isRunId("team_abc-123")).toBe(true);
    expect(isRunId("../etc/passwd")).toBe(false);
    expect(isRunId("")).toBe(false);
    expect(isRunId("a".repeat(81))).toBe(false);
  });

  test("bad run ids return 404 JSON", async () => {
    const response = await handleRequest(new Request("http://127.0.0.1/api/runs/bad%20id"));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });

  test("unknown run ids return 404 JSON", async () => {
    const response = await handleRequest(new Request("http://127.0.0.1/api/runs/missing_run"));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });

  test("rejects unknown body fields", async () => {
    const request = new Request("http://127.0.0.1/api/team/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "local", extra: true }),
    });
    await expect(readJsonObject(request, ["mode"])).rejects.toBeInstanceOf(RequestError);
  });
});
