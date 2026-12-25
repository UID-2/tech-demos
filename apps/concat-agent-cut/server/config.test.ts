import { describe, expect, test } from "bun:test";
import { selectMode } from "./config.ts";

describe("selectMode", () => {
  test("MODE=mock stays mock even when Concat is available", () => {
    expect(selectMode("mock", true)).toEqual({ mode: "mock" });
  });

  test("a missing Concat falls back to mock", () => {
    expect(selectMode("auto", false)).toEqual({ mode: "mock" });
    expect(selectMode("", false)).toEqual({ mode: "mock" });
  });

  test("auto uses real when the handshake succeeded", () => {
    expect(selectMode("auto", true)).toEqual({ mode: "real" });
  });

  test("MODE=real with Concat missing is an error", () => {
    const result = selectMode("real", false);
    expect("error" in result).toBe(true);
  });
});
