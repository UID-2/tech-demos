import { expect, test } from "bun:test";
import {
  PINNED_INDEX_DIGEST,
  PINNED_LAYER_DIGESTS,
  PINNED_MANIFEST_DIGESTS,
  assertSha256,
  sha256Digest,
} from "../scripts/digest.ts";

test("digest verification accepts a matching SHA-256 and fails loudly on mismatch", () => {
  const bytes = new TextEncoder().encode("restate-server-fixture");
  const digest = sha256Digest(bytes);
  expect(() => assertSha256(bytes, digest, "fixture")).not.toThrow();
  expect(() => assertSha256(bytes, PINNED_INDEX_DIGEST, "fixture")).toThrow(/SHA-256 mismatch/);
});

test("pinned Restate image digests are sha256 values", () => {
  expect(PINNED_INDEX_DIGEST).toMatch(/^sha256:[0-9a-f]{64}$/);
  expect(PINNED_MANIFEST_DIGESTS.amd64).toMatch(/^sha256:[0-9a-f]{64}$/);
  expect(PINNED_MANIFEST_DIGESTS.arm64).toMatch(/^sha256:[0-9a-f]{64}$/);
  expect(PINNED_LAYER_DIGESTS.amd64).toHaveLength(9);
  expect(PINNED_LAYER_DIGESTS.arm64).toHaveLength(9);
  for (const digest of [...PINNED_LAYER_DIGESTS.amd64, ...PINNED_LAYER_DIGESTS.arm64]) {
    expect(digest).toMatch(/^sha256:[0-9a-f]{64}$/);
  }
});
