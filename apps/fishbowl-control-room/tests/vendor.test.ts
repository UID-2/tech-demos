import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dir, "../public/fishbowl-ui");
const files = [
  "switch.js",
  "stepper.js",
  "slider.js",
  "search.js",
  "tabs.js",
  "checkbox.js",
  "button.js",
  "progress.js",
  "delete.js",
] as const;

function sha256(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

describe("vendored Fishbowl UI", () => {
  test("LICENSE, SOUND-CREDITS.md and VENDOR.md are present", () => {
    expect(existsSync(join(dir, "LICENSE"))).toBe(true);
    expect(existsSync(join(dir, "SOUND-CREDITS.md"))).toBe(true);
    expect(existsSync(join(dir, "VENDOR.md"))).toBe(true);
    const vendor = readFileSync(join(dir, "VENDOR.md"), "utf8");
    expect(vendor).toContain("291f92eb39772772f7fc56a7cd3cb651861ddbf9");
  });

  test("all nine files exist and sha256 matches VENDOR.md", () => {
    const vendor = readFileSync(join(dir, "VENDOR.md"), "utf8");
    for (const file of files) {
      const path = join(dir, file);
      expect(existsSync(path)).toBe(true);
      const hash = sha256(path);
      expect(vendor).toContain(hash);
    }
  });
});
