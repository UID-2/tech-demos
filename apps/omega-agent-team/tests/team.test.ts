import { describe, expect, test } from "bun:test";
import { handleRequest } from "../server/index.ts";
import { runCrew } from "../server/crew.ts";
import { runIncidentTeam } from "../server/team.ts";
import { getRun } from "../server/run-store.ts";

describe("incident team", () => {
  test("local run rejects the first answer, grows a helper team, and accepts deploy d-4812", async () => {
    const result = await runIncidentTeam("local");
    expect(result.succeeded).toBe(true);
    expect(result.rejection?.reason).toContain("after the first 500");
    expect(result.helperTeam?.toldWhy).toBe(true);
    expect(result.accepted?.cause).toContain("d-4812");
    const stored = getRun(result.runId);
    expect(stored?.events.some((event) => event.kind === "agent.society.expanded")).toBe(true);
    expect(
      stored?.events.some(
        (event) =>
          event.kind === "agent.negotiation.updated" &&
          event.metadata?.kind === "verify" &&
          event.metadata?.phase === "node-output" &&
          event.metadata?.verifiedOk !== true,
      ),
    ).toBe(true);
  });

  test("live team run without a key returns an error and does not run local models", async () => {
    const previousModel = process.env.OMEGA_MODEL;
    const previousKey = process.env.OPENAI_API_KEY;
    delete process.env.OMEGA_MODEL;
    delete process.env.OPENAI_API_KEY;
    try {
      const response = await handleRequest(
        new Request("http://127.0.0.1/api/team/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mode: "live" }),
        }),
      );
      expect(response.status).toBe(400);
      const body = (await response.json()) as { error: string };
      expect(body.error).toContain("OMEGA_MODEL");
    } finally {
      if (previousModel === undefined) delete process.env.OMEGA_MODEL;
      else process.env.OMEGA_MODEL = previousModel;
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
    }
  });
});

describe("crew tool", () => {
  test("lookup_fact executes once and the trace records tool.started and tool.finished", async () => {
    const result = await runCrew("local");
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0]?.topic).toBe("tides");
    expect(result.traceKinds).toContain("tool.started");
    expect(result.traceKinds).toContain("tool.finished");
  });
});
