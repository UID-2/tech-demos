import { afterEach, expect, test } from "bun:test";
import { invoke } from "@restatedev/actors/internal";
import { rmSync } from "node:fs";
import { worker, requestCrash } from "../server/actor.ts";
import { attemptHost } from "../server/host.ts";
import { CRASH_DIR, PROGRESS_DIR } from "../server/paths.ts";
import type { InspectResult, StepRow } from "../src/shared/types.ts";

afterEach(() => {
  rmSync(CRASH_DIR, { recursive: true, force: true });
  rmSync(PROGRESS_DIR, { recursive: true, force: true });
});

test("a crash mid-step resumes by skipping committed steps", async () => {
  const state = new Map<string, Uint8Array>();
  const key = "a01";
  const id = "inv_resume_1";

  const firstAttempt = invoke(worker, "run", attemptHost({ state, id, key, handler: "run", attempt: 1 }), {
    job: "job-1",
    steps: 5,
    stepMs: 250,
  });

  const started = Date.now();
  while (Date.now() - started < 4000) {
    const snapshot = (await invoke(
      worker,
      "inspect",
      attemptHost({ state, id: `inspect-wait-${Date.now()}`, key, handler: "inspect", attempt: 1 }),
    )) as InspectResult;
    if (snapshot.steps.length >= 1) break;
    await Bun.sleep(40);
  }
  requestCrash(key);
  await expect(firstAttempt).rejects.toThrow(/simulated crash/);

  const afterCrash = (await invoke(
    worker,
    "inspect",
    attemptHost({ state, id: "inspect-1", key, handler: "inspect", attempt: 1 }),
  )) as InspectResult;

  expect(afterCrash.steps.length).toBeGreaterThan(0);
  expect(afterCrash.steps.length).toBeLessThan(5);

  const resumed = (await invoke(
    worker,
    "run",
    attemptHost({ state, id, key, handler: "run", attempt: 2 }),
    { job: "job-1", steps: 5, stepMs: 40 },
  )) as StepRow[];

  expect(resumed).toHaveLength(5);
  const keys = resumed.map((row) => `${row.job}:${row.idx}`);
  expect(new Set(keys).size).toBe(5);

  const inspected = (await invoke(
    worker,
    "inspect",
    attemptHost({ state, id: "inspect-2", key, handler: "inspect", attempt: 1 }),
  )) as InspectResult;

  expect(inspected.steps).toHaveLength(5);
  expect(inspected.events.some((event) => event.kind === "skip")).toBe(true);
  expect(inspected.events.some((event) => event.kind === "resume" && event.attempt === 2)).toBe(true);
  expect(inspected.attempts.map((row) => row.attempt)).toEqual([1, 2]);
});
