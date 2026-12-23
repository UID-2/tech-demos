import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..", "public", "cli-kit");

const EXPECTED = {
  "bars.js": {
    bytes: 11699,
    sha256: "d72d5d62d28ab1644de5a26de28625ad17b9a8a6a68f9e580b588aad4195f8b7",
  },
  "spinners.js": {
    bytes: 2822,
    sha256: "676ace9e925f4d3ab4cc9c5718237f5401bb3619304598be0c934ad4ba46f28e",
  },
  "spinners.json": {
    bytes: 5671,
    sha256: "a04a4287a467d95a94179d067f888afa2c55bc2128b984cc9af8542e6c3b4714",
  },
  LICENSE: {
    bytes: 1067,
    sha256: "c7eb04dc4bcf3f6a09bddc38b45a70091ba136be22a0f4e335e585c9e24c4e30",
  },
} as const;

function sha256(path: string): { bytes: number; hash: string } {
  const buf = readFileSync(path);
  return {
    bytes: buf.byteLength,
    hash: createHash("sha256").update(buf).digest("hex"),
  };
}

describe("vendored CLI kit", () => {
  test("files match the pinned commit hashes and VENDOR.md", () => {
    const vendor = readFileSync(join(ROOT, "VENDOR.md"), "utf8");
    expect(vendor).toContain("af424c59ac1aa477bceca888d74da52eae301af9");
    for (const [name, expected] of Object.entries(EXPECTED)) {
      const got = sha256(join(ROOT, name));
      expect(got.bytes).toBe(expected.bytes);
      expect(got.hash).toBe(expected.sha256);
      expect(vendor).toContain(expected.sha256);
    }
  });
});
