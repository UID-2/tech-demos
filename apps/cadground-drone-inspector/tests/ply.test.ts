import { describe, expect, test } from "bun:test";
import { encodeAsciiPly, readPly } from "../src/shared/ply.ts";

describe("PLY reader", () => {
  test("reads the binary sample", async () => {
    const bytes = await Bun.file(new URL("../public/samples/roof-sample.ply", import.meta.url)).bytes();
    const cloud = readPly(bytes);
    expect(cloud.format).toBe("binary_little_endian");
    expect(cloud.points.length).toBeGreaterThan(1000);
    expect(cloud.points[0]?.x).toBeNumber();
  });

  test("reads a small ASCII fixture", () => {
    const text = encodeAsciiPly([
      { x: 1, y: 2, z: 3, r: 10, g: 20, b: 30 },
      { x: 4, y: 5, z: 6, r: 40, g: 50, b: 60 },
    ]);
    const cloud = readPly(new TextEncoder().encode(text));
    expect(cloud.format).toBe("ascii");
    expect(cloud.points).toHaveLength(2);
    expect(cloud.points[1]?.z).toBe(6);
    expect(cloud.points[1]?.r).toBe(40);
  });
});
