import { expect, test } from "bun:test";
import { decideMode, parseModeRequest } from "../server/mode.ts";

test("MODE=inprocess forces In-process", () => {
  expect(parseModeRequest("inprocess")).toBe("inprocess");
  expect(decideMode("inprocess")).toEqual({
    mode: "inprocess",
    reason: "MODE=inprocess forces the simulated scheduler",
  });
});

test("MODE=real never falls back silently", () => {
  expect(decideMode("real", "download failed")).toEqual({
    mode: "error",
    reason: "download failed",
  });
  expect(decideMode("real")).toEqual({ mode: "real" });
});

test("default falls back with a reason", () => {
  expect(parseModeRequest(undefined)).toBe("auto");
  expect(decideMode("auto", "GHCR unreachable")).toEqual({
    mode: "inprocess",
    reason: "GHCR unreachable",
  });
  expect(decideMode("auto")).toEqual({ mode: "real" });
});
