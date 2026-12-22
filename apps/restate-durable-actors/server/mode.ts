export type ModeRequest = "auto" | "real" | "inprocess";

export type ModeDecision =
  | { mode: "real"; reason?: string }
  | { mode: "inprocess"; reason: string }
  | { mode: "error"; reason: string };

export function parseModeRequest(value: string | undefined): ModeRequest {
  const normalized = (value ?? "auto").trim().toLowerCase();
  if (normalized === "" || normalized === "auto") return "auto";
  if (normalized === "real") return "real";
  if (normalized === "inprocess") return "inprocess";
  throw new Error(`MODE must be auto, real, or inprocess (got ${value})`);
}

export function decideMode(request: ModeRequest, realError?: string): ModeDecision {
  switch (request) {
    case "inprocess":
      return {
        mode: "inprocess",
        reason: "MODE=inprocess forces the simulated scheduler",
      };
    case "real":
      if (realError) {
        return { mode: "error", reason: realError };
      }
      return { mode: "real" };
    case "auto":
      if (realError) {
        return {
          mode: "inprocess",
          reason: realError,
        };
      }
      return { mode: "real" };
    default: {
      const exhaustive: never = request;
      throw new Error(`unhandled mode request: ${exhaustive}`);
    }
  }
}
