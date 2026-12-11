import { describe, expect, test } from "bun:test";
import { parseOffset } from "../file/offsets.ts";

describe("parseOffset", () => {
  test("parses seconds with an s suffix", () => {
    expect(parseOffset("1.5s")).toBe(1.5);
    expect(parseOffset("0s")).toBe(0);
  });

  test("parses a numeric string", () => {
    expect(parseOffset("2.25")).toBe(2.25);
    expect(parseOffset(" 3 ")).toBe(3);
  });

  test("parses seconds and nanos objects", () => {
    expect(parseOffset({ seconds: 1, nanos: 500_000_000 })).toBe(1.5);
    expect(parseOffset({ seconds: 0, nanos: 0 })).toBe(0);
  });

  test("returns null for garbage", () => {
    expect(parseOffset("nope")).toBeNull();
    expect(parseOffset("1.5sec")).toBeNull();
    expect(parseOffset({ foo: 1 })).toBeNull();
    expect(parseOffset(null)).toBeNull();
    expect(parseOffset(undefined)).toBeNull();
  });
});
