import type { AppMode, DecideItem, DecideSuccess, RubricQuestion, ServerConfig } from "@/shared/types";

const MOCK_CONFIG: ServerConfig = {
  hasKey: false,
  mockForced: false,
  defaultMode: "mock",
};

export async function fetchServerConfig(): Promise<ServerConfig> {
  try {
    const response = await fetch("/api/config");
    if (!response.ok) return MOCK_CONFIG;
    const body = (await response.json()) as Partial<ServerConfig>;
    const defaultMode: AppMode = body.defaultMode === "live" ? "live" : "mock";
    return {
      hasKey: Boolean(body.hasKey),
      mockForced: Boolean(body.mockForced),
      defaultMode,
    };
  } catch {
    return MOCK_CONFIG;
  }
}

export async function runTriage(body: {
  mode: AppMode;
  item: DecideItem;
  questions: RubricQuestion[];
}): Promise<DecideSuccess> {
  const response = await fetch("/api/decide", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as Partial<DecideSuccess> & { error?: string };
  if (!response.ok || !payload.response || (payload.mode !== "mock" && payload.mode !== "live")) {
    throw new Error(payload.error || "The triage request failed.");
  }
  return {
    response: payload.response,
    mode: payload.mode,
    latencyMs: payload.latencyMs ?? 0,
  };
}
