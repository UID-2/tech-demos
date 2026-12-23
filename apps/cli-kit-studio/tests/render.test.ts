import { describe, expect, test } from "bun:test";
import { createRequire } from "node:module";
import { join } from "node:path";
import { percentText, spinnerLine, toneClass } from "../src/cli-kit/render";

const require = createRequire(import.meta.url);
require(join(import.meta.dir, "..", "public", "cli-kit", "bars.js"));
const barAt = (globalThis as typeof globalThis & {
  barAt: (name: string, t: number) => { p: number; h: number };
}).barAt;

describe("render helpers", () => {
  test("tones map to bright, dim, and red classes", () => {
    expect(toneClass(1)).toBe("tone-bright");
    expect(toneClass(0)).toBe("tone-dim");
    expect(toneClass("red")).toBe("tone-red");
  });

  test("percent text matches track padding", () => {
    expect(percentText(0)).toBe("  0%");
    expect(percentText(0.045)).toBe("  4%");
    expect(percentText(0.5)).toBe(" 50%");
    expect(percentText(1)).toBe("100%");
  });

  test("spinner line is frame, two spaces, verb, and dim detail", () => {
    expect(spinnerLine("●···", "Searching", "the docs")).toEqual({
      frame: "●···",
      verb: "Searching",
      detail: "the docs",
      text: "●···  Searching the docs",
    });
  });

  test("barAt keeps p in 0..1 and h at 0 until 86% of the loop", () => {
    for (const t of [0, 0.5, 1, 2, 4, 8]) {
      const { p, h } = barAt("smooth", t);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(1);
    }
    const [secs, off] = [12, 0.5];
    const tHoldStart = ((0.86 - off + 1) % 1) * secs;
    const before = barAt("smooth", tHoldStart - 0.05);
    expect(before.h).toBe(0);
    const after = barAt("smooth", tHoldStart + 0.2);
    expect(after.p).toBe(1);
    expect(after.h).toBeGreaterThan(0);
  });
});
