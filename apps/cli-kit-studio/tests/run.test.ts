import { describe, expect, test } from "bun:test";
import {
  defaultRunState,
  finishLine,
  locateStep,
  runReducer,
  totalDurationMs,
} from "../src/state/run";

describe("run reducer", () => {
  test("default run has about 7 verified steps and Done finish lines", () => {
    const state = defaultRunState();
    expect(state.steps.length).toBe(7);
    expect(state.steps[0]?.name).toBe("planning");
    expect(finishLine(state.steps[0]!)).toBe("✔  Planned the change");
    const blank = { ...state.steps[0]!, finishText: "" };
    expect(finishLine(blank)).toBe("✔  Done");
  });

  test("add, remove, reorder, and edit steps", () => {
    let state = defaultRunState();
    state = runReducer(state, { type: "add", kind: "bar" });
    expect(state.steps).toHaveLength(8);
    const added = state.steps[7]!;
    state = runReducer(state, {
      type: "edit",
      id: added.id,
      patch: { name: "hearts", label: "upload", duration: 3 },
    });
    expect(state.steps[7]).toMatchObject({ name: "hearts", label: "upload", duration: 3 });
    state = runReducer(state, { type: "move", id: added.id, direction: "up" });
    expect(state.steps[6]?.id).toBe(added.id);
    state = runReducer(state, { type: "remove", id: added.id });
    expect(state.steps).toHaveLength(7);
  });

  test("playback picks the right step for elapsed time and speed, then reset", () => {
    let state = defaultRunState();
    const first = state.steps[0]!;
    state = runReducer(state, { type: "run" });
    state = runReducer(state, { type: "tick", dtMs: 500 });
    const atHalf = locateStep(state.steps, state.elapsedMs);
    expect(atHalf?.step.id).toBe(first.id);

    state = runReducer(state, { type: "speed", speed: 2 });
    const before = state.elapsedMs;
    state = runReducer(state, { type: "tick", dtMs: 250 });
    expect(state.elapsedMs).toBe(before + 500);

    const later = locateStep(state.steps, first.duration * 1000 + 10);
    expect(later?.index).toBe(1);

    state = runReducer(state, { type: "reset" });
    expect(state.elapsedMs).toBe(0);
    expect(state.status).toBe("idle");
    expect(totalDurationMs(state.steps)).toBeGreaterThan(0);
  });
});
