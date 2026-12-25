import { describe, expect, test } from "bun:test";
import { buildReport } from "../src/shared/report.ts";

describe("report builder", () => {
  test("Markdown contains the task, mode badge, measurements with units, and the count", () => {
    const report = buildReport({
      task: "measure the roof and count the antennas",
      scanName: "Procedural gabled roof",
      mode: "scripted",
      measurements: [
        { label: "Ridge length", value: 19.84, unit: "m", source: "simulated sample geometry" },
        { label: "Antenna/chimney count", value: 2, unit: "count", source: "simulated" },
      ],
      structures: [
        {
          id: "structure-1",
          label: "Antenna/chimney 1",
          center: [0, 0, 6],
          top: [0, 0, 7],
          roofZ: 5.5,
          heightM: 1.5,
          pointCount: 20,
        },
      ],
      pictures: [{ id: "p1", label: "Overview", url: "/api/picture/p1" }],
      notes: ["Scripted mode uses a deterministic local engine."],
    });
    expect(report.markdown).toContain("measure the roof and count the antennas");
    expect(report.markdown).toContain("Scripted · simulated");
    expect(report.markdown).toContain("Ridge length");
    expect(report.markdown).toContain("| m |");
    expect(report.markdown).toContain("Detected **1** raised structures.");
  });
});
