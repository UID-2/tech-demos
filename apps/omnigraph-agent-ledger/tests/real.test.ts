import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { findOmnigraphBinary } from "../server/engine.ts";
import { OmnigraphEngine } from "../server/omnigraph.ts";

const appRoot = new URL("..", import.meta.url).pathname;
const localBin = join(appRoot, ".omnigraph", "bin", "omnigraph");

async function realEngine(): Promise<OmnigraphEngine | null> {
  const bin = (await findOmnigraphBinary()) ?? (existsSync(localBin) ? localBin : null);
  if (!bin) return null;
  const proc = Bun.spawn({ cmd: [bin, "version"], stdout: "pipe", stderr: "pipe" });
  const stdout = await new Response(proc.stdout).text();
  if ((await proc.exited) !== 0 || !stdout.includes("0.18.")) return null;
  const version = stdout.match(/omnigraph\s+(\d+\.\d+\.\d+)/)?.[1] ?? "0.18.1";
  return new OmnigraphEngine(bin, version, join(appRoot, ".data", "ledger-test.omni"));
}

const engine = await realEngine();
const describeReal = engine ? describe : describe.skip;

describeReal("real Omnigraph engine", () => {
  test("seeds main, isolates parallel branches, searches, merges, and refuses a conflict", async () => {
    if (!engine) return;
    await engine.reset();
    const seeded = await engine.exportGraph("main");
    expect(seeded.nodes.filter((node) => node.type === "Ticket")).toHaveLength(8);

    await engine.startAgents();
    await engine.runParallel();

    const triage = await engine.exportGraph("agent/triage");
    const fixer = await engine.exportGraph("agent/fixer");
    const docs = await engine.exportGraph("agent/docs");
    const main = await engine.exportGraph("main");
    expect(triage.nodes.find((node) => node.id === "T-101")?.data.status).toBe("triaged");
    expect(fixer.nodes.find((node) => node.id === "T-105")?.data.status).toBe("fixed");
    expect(docs.nodes.find((node) => node.id === "T-103")?.data.status).toBe("in_review");
    expect(main.nodes.find((node) => node.id === "T-101")?.data.status).toBe("open");
    expect(triage.nodes.find((node) => node.id === "T-105")?.data.status).toBe("open");

    const diff = await engine.diff("agent/triage");
    expect(diff.some((row) => row.id === "T-101" && row.op === "update")).toBe(true);

    const hits = await engine.search({
      branch: "agent/triage",
      q: "timeout",
      scope: "spec",
      onlyMatches: true,
    });
    expect(hits.some((hit) => hit.ticket === "T-101")).toBe(true);

    expect((await engine.merge("agent/triage")).outcome).toBe("fast_forward");
    expect((await engine.merge("agent/fixer")).outcome).toBe("merged");
    expect((await engine.merge("agent/docs")).outcome).toBe("merged");
    const mergedMain = await engine.exportGraph("main");
    expect(mergedMain.nodes.find((node) => node.id === "T-101")?.data.status).toBe("triaged");
    expect(mergedMain.nodes.find((node) => node.id === "T-105")?.data.status).toBe("fixed");
    expect(mergedMain.nodes.some((node) => node.id === "S-4")).toBe(true);

    await engine.stageConflict();
    expect((await engine.merge("agent/fixer")).outcome).toBe("fast_forward");
    const conflict = await engine.merge("agent/docs");
    expect(conflict.code).toBe("conflict");
    expect(conflict.merge_conflicts?.[0]?.kind).toBe("divergent_update");
    expect(conflict.merge_conflicts?.[0]?.entity_id).toBe("T-107");
  }, 60_000);
});
