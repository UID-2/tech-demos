import type { Mode } from "../src/shared/types.ts";

export type ModeDecision = {
  mode: Mode;
  forcedScripted: boolean;
  reason: string | null;
};

export function selectMode(input: {
  envMode?: string;
  realAvailable: boolean;
  realReason?: string | null;
}): ModeDecision {
  const forced = (input.envMode ?? "").trim().toLowerCase() === "scripted";
  if (forced) {
    return {
      mode: "scripted",
      forcedScripted: true,
      reason: "MODE=scripted forces Scripted mode.",
    };
  }
  if (input.realAvailable) {
    return { mode: "real", forcedScripted: false, reason: null };
  }
  return {
    mode: "scripted",
    forcedScripted: false,
    reason: input.realReason ?? "Real CADground runtime is unavailable.",
  };
}
