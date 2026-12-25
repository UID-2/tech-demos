import { describe, expect, test } from "bun:test";
import { detectRaisedStructures } from "../src/shared/detect.ts";
import { readPly } from "../src/shared/ply.ts";

describe("raised-structure detection", () => {
  test("finds exactly two stacks on the procedural sample", async () => {
    const bytes = await Bun.file(new URL("../public/samples/roof-sample.ply", import.meta.url)).bytes();
    const cloud = readPly(bytes);
    const structures = detectRaisedStructures(cloud.points);
    expect(structures).toHaveLength(2);
    expect(structures[0]?.heightM).toBeGreaterThan(0.8);
    expect(structures[1]?.heightM).toBeGreaterThan(0.8);
  });
});
