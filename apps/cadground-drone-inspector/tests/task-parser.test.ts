import { describe, expect, test } from "bun:test";
import { parseTask } from "../src/shared/task-parser.ts";

describe("task parser", () => {
  test("sample task yields roof measurement and antenna count", () => {
    const plan = parseTask("measure the roof and count the antennas");
    expect(plan.intents).toContain("measure-roof");
    expect(plan.intents).toContain("measure-ridge");
    expect(plan.intents).toContain("count-structures");
    expect(plan.fullInspection).toBe(false);
  });

  test("presets map to their intents", () => {
    const ridge = parseTask("measure the roof ridge and width");
    expect(ridge.intents).toContain("measure-ridge");
    expect(ridge.intents).toContain("measure-width");

    const antennas = parseTask("count the antennas and measure their heights");
    expect(antennas.intents).toContain("count-structures");
    expect(antennas.intents).toContain("measure-height");

    const full = parseTask("full roof inspection report");
    expect(full.intents).toContain("inspect");
    expect(full.intents).toContain("report");
  });

  test("unknown text falls back to full inspection", () => {
    const plan = parseTask("please look around a bit");
    expect(plan.fullInspection).toBe(true);
    expect(plan.intents).toContain("measure-footprint");
    expect(plan.intents).toContain("count-structures");
  });
});
