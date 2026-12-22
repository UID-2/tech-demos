import { describe, expect, test } from "bun:test";
import { runScriptedInspection } from "../server/scripted/engine.ts";
import type { InspectEvent } from "../src/shared/types.ts";

async function run(task: string): Promise<InspectEvent[]> {
  const plyBytes = await Bun.file(new URL("../public/samples/roof-sample.ply", import.meta.url)).bytes();
  const events: InspectEvent[] = [];
  await runScriptedInspection({
    plyBytes,
    task,
    delayMs: 0,
    onEvent: (event) => {
      events.push(event);
    },
  });
  return events;
}

describe("scripted engine", () => {
  test("is deterministic and emits poses, markers, and a simulated report", async () => {
    const task = "measure the roof and count the antennas";
    const a = await run(task);
    const b = await run(task);
    const strip = (events: InspectEvent[]) =>
      events.map((event) => {
        if (event.type === "log") {
          return { ...event, entry: { ...event.entry, durationMs: 0 } };
        }
        return event;
      });
    expect(strip(a)).toEqual(strip(b));
    expect(a.some((event) => event.type === "drone")).toBe(true);
    expect(a.some((event) => event.type === "marker")).toBe(true);
    const report = a.find((event) => event.type === "report");
    expect(report?.type).toBe("report");
    if (report?.type === "report") {
      expect(report.report.simulated).toBe(true);
      expect(report.report.modeBadge).toBe("Scripted · simulated");
      expect(report.report.structureCount).toBe(2);
    }
    for (const event of a) {
      if (event.type === "log") expect(event.entry.source).toBe("simulated");
      if (event.type === "status") expect(event.simulated).toBe(true);
    }
  });
});
