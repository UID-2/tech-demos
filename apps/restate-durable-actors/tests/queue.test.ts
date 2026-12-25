import { expect, test } from "bun:test";
import { InProcessEngine } from "../server/inprocess-engine.ts";

test("per-key FIFO runs one invocation at a time and keys run independently", async () => {
  const engine = new InProcessEngine(() => {});
  await engine.start({ gridSize: 6, jobsPerActor: 2, stepMs: 80 });

  const first = engine.queueFor("a01");
  expect(first.length).toBe(2);
  expect(first.some((entry) => entry.stage === "running")).toBe(true);
  expect(first.some((entry) => entry.stage === "inbox")).toBe(true);

  const other = engine.queueFor("a02");
  expect(other.some((entry) => entry.stage === "running")).toBe(true);

  await Bun.sleep(2200);
  const done = await engine.inspect("a01");
  expect(done.steps.filter((row) => row.job === "job-1")).toHaveLength(5);
  expect(done.steps.filter((row) => row.job === "job-2").length).toBeGreaterThan(0);
  await engine.reset();
});
