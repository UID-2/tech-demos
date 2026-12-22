import { describe, expect, test } from "bun:test";
import { MockEngine } from "../server/mock.ts";

describe("mock engine", () => {
  test("keeps agent branch writes isolated and diffs against the merge base", async () => {
    const engine = new MockEngine("test");
    await engine.reset();
    await engine.startAgents();
    await engine.runAgentAll("triage");
    await engine.runAgentAll("fixer");

    const triage = await engine.exportGraph("agent/triage");
    const fixer = await engine.exportGraph("agent/fixer");
    const main = await engine.exportGraph("main");

    expect(triage.nodes.find((node) => node.id === "T-101")?.data.status).toBe("triaged");
    expect(fixer.nodes.find((node) => node.id === "T-101")?.data.status).toBe("open");
    expect(main.nodes.find((node) => node.id === "T-101")?.data.status).toBe("open");
    expect(fixer.nodes.find((node) => node.id === "T-105")?.data.status).toBe("fixed");
    expect(triage.nodes.find((node) => node.id === "T-105")?.data.status).toBe("open");

    const diff = await engine.diff("agent/triage");
    expect(diff.some((row) => row.id === "T-101" && row.op === "update")).toBe(true);
    expect(diff.some((row) => row.id === "run-triage-1" && row.op === "insert")).toBe(true);
  });

  test("merges a branch into main and detects a divergent update", async () => {
    const engine = new MockEngine("test");
    await engine.reset();
    await engine.startAgents();
    await engine.runAgentAll("triage");
    const merged = await engine.merge("agent/triage");
    expect(merged.outcome).toBe("fast_forward");
    const main = await engine.exportGraph("main");
    expect(main.nodes.find((node) => node.id === "T-101")?.data.status).toBe("triaged");

    await engine.stageConflict();
    const first = await engine.merge("agent/fixer");
    expect(first.outcome).toBe("fast_forward");
    const preview = await engine.previewMerge("agent/docs");
    expect(preview.code).toBe("conflict");
    expect(preview.merge_conflicts?.[0]?.kind).toBe("divergent_update");
    expect(preview.merge_conflicts?.[0]?.entity_id).toBe("T-107");
    const refused = await engine.merge("agent/docs");
    expect(refused.code).toBe("conflict");
    const after = await engine.exportGraph("main");
    expect(after.nodes.find((node) => node.id === "T-107")?.data.status).toBe("fixed");
  });

  test("search scopes restrict hits through graph links", async () => {
    const engine = new MockEngine("test");
    await engine.reset();
    const specHits = await engine.search({
      branch: "main",
      q: "timeout",
      scope: "spec",
      onlyMatches: true,
    });
    expect(specHits.every((hit) => hit.spec)).toBe(true);
    expect(specHits.some((hit) => hit.ticket === "T-101")).toBe(true);

    await engine.startAgents();
    await engine.runAgentAll("triage");
    const runHits = await engine.search({
      branch: "agent/triage",
      q: "timeout",
      scope: "run",
      onlyMatches: true,
    });
    expect(runHits.some((hit) => hit.run === "run-triage-1" && hit.ticket === "T-101")).toBe(true);
  });
});
