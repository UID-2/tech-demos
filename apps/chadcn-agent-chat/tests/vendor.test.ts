import { describe, expect, test } from "bun:test";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { checkVendor } from "../scripts/check-vendor.ts";
import {
  MAX_FILE_BYTES,
  MAX_TOTAL_BYTES,
  REQUIRED_LICENSE_FILES,
  WASM_MAGIC,
} from "../src/lib/vendor-manifest.ts";

const root = join(import.meta.dir, "..");

describe("vendored chadcn runtime", () => {
  test("matches the manifest, size limits, and wasm magic", async () => {
    const manifest = await checkVendor(root);
    expect(manifest.source === "vendored" || manifest.source === "rebuilt").toBe(
      true,
    );
    expect(manifest.files.length).toBeGreaterThan(0);

    let total = 0;
    for (const file of manifest.files) {
      const path = join(root, file.path);
      const info = await stat(path);
      expect(info.size).toBe(file.bytes);
      expect(info.size).toBeLessThanOrEqual(MAX_FILE_BYTES);
      total += info.size;
    }
    expect(total).toBe(manifest.totalBytes);
    expect(total).toBeLessThan(MAX_TOTAL_BYTES);

    const wasm = await readFile(
      join(root, "public/chadcn/dist/qt/shadcn_gallery.wasm"),
    );
    expect([...wasm.subarray(0, 4)]).toEqual([...WASM_MAGIC]);
  });

  test("does not vendor the C++ Studio compiler", async () => {
    const dist = join(root, "public/chadcn/dist");
    const names = await readdir(dist, { recursive: true });
    expect(names.some((name) => String(name).endsWith("ftlc.wasm"))).toBe(false);
  });

  test("keeps chadcn license notices", async () => {
    for (const license of REQUIRED_LICENSE_FILES) {
      const info = await stat(join(root, license));
      expect(info.isFile()).toBe(true);
      expect(info.size).toBeGreaterThan(0);
    }
  });
});
