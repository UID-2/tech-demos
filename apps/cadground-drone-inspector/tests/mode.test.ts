import { describe, expect, test } from "bun:test";
import { selectMode } from "../server/mode.ts";

describe("mode selection", () => {
  test("MODE=scripted forces Scripted", () => {
    const decision = selectMode({ envMode: "scripted", realAvailable: true });
    expect(decision.mode).toBe("scripted");
    expect(decision.forcedScripted).toBe(true);
  });

  test("unavailable Real falls back to Scripted with a reason", () => {
    const decision = selectMode({
      envMode: "",
      realAvailable: false,
      realReason: "Renderer browser did not connect.",
    });
    expect(decision.mode).toBe("scripted");
    expect(decision.reason).toContain("Renderer browser");
  });

  test("healthy Real is selected when not forced", () => {
    const decision = selectMode({ realAvailable: true });
    expect(decision.mode).toBe("real");
    expect(decision.reason).toBeNull();
  });
});
