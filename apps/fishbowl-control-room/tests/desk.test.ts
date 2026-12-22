import { describe, expect, test } from "bun:test";
import {
  LOG_LIMIT,
  careCount,
  createDeskState,
  deskReducer,
  DEFAULT_SNAPSHOT,
} from "../src/state/desk";

describe("desk reducer", () => {
  test("each control event updates the matching field", () => {
    let state = createDeskState();
    state = deskReducer(state, { type: "lights", checked: false });
    expect(state.lightsOn).toBe(false);

    state = deskReducer(state, { type: "population", value: 5 });
    expect(state.population).toBe(5);

    state = deskReducer(state, { type: "clarity", value: 80, event: "change" });
    expect(state.clarity).toBe(80);

    state = deskReducer(state, { type: "scene", value: 2, label: "Lagoon" });
    expect(state.scene).toBe(2);

    state = deskReducer(state, { type: "query", value: "kelp" });
    expect(state.query).toBe("kelp");

    state = deskReducer(state, { type: "care", id: "water", checked: true });
    expect(state.care.water).toBe(true);
    expect(careCount(state.care)).toBe(1);
  });

  test("checklist count drives progress 0 to 3", () => {
    let state = createDeskState();
    expect(careCount(state.care)).toBe(0);
    state = deskReducer(state, { type: "care", id: "feed", checked: true });
    state = deskReducer(state, { type: "care", id: "water", checked: true });
    state = deskReducer(state, { type: "care", id: "filter", checked: true });
    expect(careCount(state.care)).toBe(3);
  });

  test("feed done ticks Feed the fish", () => {
    let state = createDeskState();
    state = deskReducer(state, { type: "feed-start" });
    expect(state.feeding).toBe(true);
    state = deskReducer(state, { type: "feed-done" });
    expect(state.feeding).toBe(false);
    expect(state.care.feed).toBe(true);
    expect(state.log[0]?.event).toBe("done");
  });

  test("reset snapshots and restores defaults; undo restores the snapshot", () => {
    let state = createDeskState();
    state = deskReducer(state, { type: "population", value: 6 });
    state = deskReducer(state, { type: "clarity", value: 90, event: "change" });
    state = deskReducer(state, { type: "scene", value: 1, label: "Kelp" });
    state = deskReducer(state, { type: "lights", checked: false });
    state = deskReducer(state, { type: "care", id: "filter", checked: true });

    state = deskReducer(state, { type: "reset" });
    expect(state.population).toBe(DEFAULT_SNAPSHOT.population);
    expect(state.clarity).toBe(DEFAULT_SNAPSHOT.clarity);
    expect(state.scene).toBe(DEFAULT_SNAPSHOT.scene);
    expect(state.lightsOn).toBe(true);
    expect(state.care.filter).toBe(false);
    expect(state.snapshot?.population).toBe(6);
    expect(state.snapshot?.scene).toBe(1);

    state = deskReducer(state, { type: "undo" });
    expect(state.population).toBe(6);
    expect(state.clarity).toBe(90);
    expect(state.scene).toBe(1);
    expect(state.lightsOn).toBe(false);
    expect(state.care.filter).toBe(true);
  });

  test("applying a preset sets scene, population, clarity and lights", () => {
    let state = createDeskState();
    state = deskReducer(state, {
      type: "preset",
      name: "Kelp night watch",
      apply: { scene: 1, population: 2, clarity: 40, lightsOn: false },
    });
    expect(state.scene).toBe(1);
    expect(state.population).toBe(2);
    expect(state.clarity).toBe(40);
    expect(state.lightsOn).toBe(false);
  });

  test("log keeps only the last 12 entries, newest first", () => {
    let state = createDeskState();
    for (let i = 0; i < 15; i += 1) {
      state = deskReducer(state, { type: "population", value: i % 7 });
    }
    expect(state.log).toHaveLength(LOG_LIMIT);
    expect(state.log[0]?.value).toBe(String(14 % 7));
    expect(state.log.at(-1)?.value).toBe(String(3 % 7));
  });
});
