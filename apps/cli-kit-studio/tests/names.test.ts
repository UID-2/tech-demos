import { describe, expect, test } from "bun:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BAR_NAMES, SPINNER_NAMES } from "../src/cli-kit/names";

const require = createRequire(import.meta.url);
const ROOT = join(import.meta.dir, "..", "public", "cli-kit");

describe("CLI kit names", () => {
  test("bars.js exposes the 24 loading states in upstream order", () => {
    const loaded = require(join(ROOT, "bars.js")) as { BARS: Record<string, unknown> };
    expect(Object.keys(loaded.BARS)).toEqual([...BAR_NAMES]);
    expect(BAR_NAMES).toHaveLength(24);
  });

  test("spinners.json has the 23 agent spinners with verbs and intervals", () => {
    const spinners = JSON.parse(readFileSync(join(ROOT, "spinners.json"), "utf8")) as Record<
      string,
      { verb: string; interval: number; frames: string[] }
    >;
    expect(Object.keys(spinners)).toEqual([...SPINNER_NAMES]);
    expect(SPINNER_NAMES).toHaveLength(23);
    expect(spinners.thinking).toMatchObject({ verb: "Thinking", interval: 200 });
    expect(spinners.searching).toMatchObject({ verb: "Searching", interval: 100 });
    expect(spinners.reading).toMatchObject({ verb: "Reading", interval: 200 });
    expect(spinners.writing).toMatchObject({ verb: "Writing", interval: 100 });
    expect(spinners.installing).toMatchObject({ verb: "Installing", interval: 100 });
    expect(spinners.compiling).toMatchObject({ verb: "Compiling", interval: 100 });
    expect(spinners.runningTests).toMatchObject({ verb: "Running tests", interval: 200 });
    expect(spinners.retrying).toMatchObject({ verb: "Retrying", interval: 100 });
    expect(spinners.thinkingDeeper).toMatchObject({ verb: "Thinking deeper", interval: 400 });
    expect(spinners.waitingForYou).toMatchObject({ verb: "Waiting for you", interval: 500 });
    expect(spinners.deploying).toMatchObject({ verb: "Deploying", interval: 100 });
    expect(spinners.planning).toMatchObject({ verb: "Planning", interval: 100 });
    expect(spinners.randomSelection).toMatchObject({ verb: "Random selection", interval: 100 });
    expect(spinners.streaming).toMatchObject({ verb: "Streaming", interval: 100 });
    expect(spinners.spinningUp).toMatchObject({ verb: "Spinning up", interval: 100 });
    expect(spinners.undoing).toMatchObject({ verb: "Undoing", interval: 100 });
    expect(spinners.handingOff).toMatchObject({ verb: "Handing off", interval: 100 });
    expect(spinners.compacting).toMatchObject({ verb: "Compacting", interval: 100 });
    expect(spinners.reviewing).toMatchObject({ verb: "Reviewing", interval: 200 });
    expect(spinners.connecting).toMatchObject({ verb: "Connecting", interval: 100 });
    expect(spinners.findingTheBug).toMatchObject({ verb: "Finding the bug", interval: 100 });
    expect(spinners.rateLimited).toMatchObject({ verb: "Rate limited", interval: 500 });
    expect(spinners.done).toMatchObject({ verb: "Done", interval: 1000, frames: ["✔"] });
    expect(spinners.planning.frames).toHaveLength(10);
    expect(spinners.randomSelection.frames).toHaveLength(80);
  });
});
