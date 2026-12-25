import { describe, expect, test } from "bun:test";
import { AGENTS, conflictWrites } from "../server/agents.ts";

describe("agent scenarios", () => {
  test("each agent writes only to its own branch", () => {
    expect(AGENTS.map((agent) => agent.branch)).toEqual([
      "agent/triage",
      "agent/fixer",
      "agent/docs",
    ]);
    for (const agent of AGENTS) {
      expect(agent.steps.length).toBeGreaterThan(0);
      expect(agent.branch.startsWith("agent/")).toBe(true);
    }
  });

  test("triage, fixer, and docs steps match the planned tickets", () => {
    const triage = AGENTS.find((agent) => agent.id === "triage");
    const fixer = AGENTS.find((agent) => agent.id === "fixer");
    const docs = AGENTS.find((agent) => agent.id === "docs");
    expect(triage?.ticket).toBe("T-101");
    expect(fixer?.ticket).toBe("T-105");
    expect(docs?.ticket).toBe("T-103");
    expect(JSON.stringify(docs?.steps)).toContain("S-4");
  });

  test("conflict staging writes two statuses for the same ticket", () => {
    const writes = conflictWrites();
    expect(writes).toHaveLength(2);
    expect(new Set(writes.map((write) => write.ticket))).toEqual(new Set(["T-107"]));
    expect(writes[0]?.status).not.toBe(writes[1]?.status);
  });
});
