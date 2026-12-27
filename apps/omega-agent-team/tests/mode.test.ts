import { describe, expect, test } from "bun:test";
import { LiveModeError, readModeStatus, resolveRequestedMode } from "../server/mode.ts";

describe("mode selection", () => {
  test("defaults to local models with the real Omega badge", () => {
    const status = readModeStatus({});
    expect(status.defaultMode).toBe("local");
    expect(status.badge).toBe("Local models · real Omega 1.8.3");
    expect(status.note).toContain("deterministic local stand-ins");
    expect(resolveRequestedMode("local", {}).mode).toBe("local");
  });

  test("live requested without OMEGA_MODEL names the missing variable", () => {
    expect(() => resolveRequestedMode("live", {})).toThrow(LiveModeError);
    try {
      resolveRequestedMode("live", {});
    } catch (error) {
      expect(error).toBeInstanceOf(LiveModeError);
      expect((error as LiveModeError).message).toContain("OMEGA_MODEL");
    }
  });

  test("live requested without the vendor key names that key and does not select local", () => {
    const env = { OMEGA_MODEL: "openai:gpt-6.3-astra" };
    expect(readModeStatus(env).liveAvailable).toBe(false);
    expect(readModeStatus(env).liveDisabledReason).toContain("OPENAI_API_KEY");
    try {
      resolveRequestedMode("live", env);
      throw new Error("expected live mode to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(LiveModeError);
      expect((error as LiveModeError).missing).toBe("OPENAI_API_KEY");
      expect((error as LiveModeError).message).toContain("OPENAI_API_KEY");
    }
  });

  test("live is available only when model and key are both set", () => {
    const env = { OMEGA_MODEL: "openai:gpt-6.3-astra", OPENAI_API_KEY: "sk-test" };
    const resolved = resolveRequestedMode("live", env);
    expect(resolved.mode).toBe("live");
    expect(resolved.badge).toBe("Live · openai:gpt-6.3-astra");
  });
});
