import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import type { RunEvent } from "../src/lib/events.ts";
import { executePlan } from "./executor.ts";
import { planRequest } from "./planner.ts";
import { createMockRunner, loadMockRun } from "./runners/mock.ts";

describe("executor", () => {
  test("replays the fixture, threads createdId, and finishes with frames", async () => {
    const fixture = await loadMockRun();
    const runDir = await mkdtemp(join(tmpdir(), "concat-agent-cut-"));
    const plan = planRequest({
      request: fixture.request,
      location: runDir,
      projectName: "edit",
      projectPath: join(runDir, "edit"),
      clipPath: join(runDir, "input.mp4"),
      runDir,
      probe: fixture.probe,
      silences: fixture.silences,
      captions: fixture.captions,
    });
    expect(plan.steps.map((step) => step.tool)).toEqual(fixture.calls.map((call) => call.tool));

    const runner = createMockRunner({ run: fixture, delayMs: 0 });
    const events: RunEvent[] = [];
    await executePlan({
      plan,
      runner,
      silences: fixture.silences,
      requireHeadless: true,
      originalDuration: fixture.originalDuration,
      outputPath: join(runDir, "output.mp4"),
      frameUrl: (index) => `/frames/${index}.png`,
      measureOutput: async () => fixture.outputDuration,
      onEvent: (event) => events.push(event),
    });

    expect(events[0]?.type).toBe("plan");
    expect(events.at(-1)?.type).toBe("done");
    const starts = events.filter((event) => event.type === "step-start");
    const ends = events.filter((event) => event.type === "step-end");
    expect(starts).toHaveLength(fixture.calls.length);
    expect(ends).toHaveLength(fixture.calls.length);
    expect(events.filter((event) => event.type === "frame")).toHaveLength(3);
    for (const end of ends) {
      if (end.type === "step-end") expect(end.ok).toBe(true);
    }

    const imported = fixture.calls.find((call) => call.tool === "media_import");
    const createdId = (imported?.data as { createdId?: string } | undefined)?.createdId;
    const clipAdd = runner.invocations.find((call) => call.name === "clip_add");
    expect(clipAdd?.args?.mediaId).toBe(createdId);

    const done = events.at(-1);
    if (done?.type === "done") {
      expect(done.outputDuration).toBeLessThan(done.originalDuration);
    }
  });

  test("stops on an injected tool error", async () => {
    const fixture = await loadMockRun();
    const runDir = await mkdtemp(join(tmpdir(), "concat-agent-cut-"));
    const plan = planRequest({
      request: fixture.request,
      location: runDir,
      projectName: "edit",
      projectPath: join(runDir, "edit"),
      clipPath: join(runDir, "input.mp4"),
      runDir,
      probe: fixture.probe,
      silences: fixture.silences,
      captions: fixture.captions,
    });
    const runner = createMockRunner({ run: fixture, delayMs: 0, failAt: 1 });
    const events: RunEvent[] = [];
    await executePlan({
      plan,
      runner,
      silences: fixture.silences,
      requireHeadless: false,
      originalDuration: fixture.originalDuration,
      outputPath: join(runDir, "output.mp4"),
      frameUrl: (index) => `/frames/${index}.png`,
      measureOutput: async () => fixture.outputDuration,
      onEvent: (event) => events.push(event),
    });
    expect(events.some((event) => event.type === "done")).toBe(false);
    const error = events.find((event) => event.type === "error");
    expect(error?.type === "error" ? error.message : "").toBe("injected failure");
    expect(runner.invocations).toHaveLength(2);
  });
});
