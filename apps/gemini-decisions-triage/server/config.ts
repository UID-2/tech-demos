import type { AppMode, ServerConfig } from "../src/shared/types.ts";

export function readApiKey(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const key = env.GEMINI_API_KEY?.trim();
  return key ? key : undefined;
}

export function resolveConfig(
  env: Record<string, string | undefined> = process.env,
): ServerConfig {
  const hasKey = Boolean(readApiKey(env));
  const mockForced = env.MODE?.trim().toLowerCase() === "mock";
  const defaultMode: AppMode = mockForced || !hasKey ? "mock" : "live";
  return { hasKey, mockForced, defaultMode };
}

export function resolveRequestMode(
  requested: AppMode | undefined,
  env: Record<string, string | undefined> = process.env,
): { mode: AppMode } | { error: string; status: number } {
  const config = resolveConfig(env);
  const mode = requested ?? config.defaultMode;
  if (mode === "live") {
    if (config.mockForced) {
      return { error: "Live mode is disabled because MODE=mock.", status: 400 };
    }
    if (!config.hasKey) {
      return { error: "Live mode requires GEMINI_API_KEY on the server.", status: 400 };
    }
    return { mode: "live" };
  }
  if (mode === "mock") return { mode: "mock" };
  const unexpected: never = mode;
  return { error: `Unknown mode ${String(unexpected)}.`, status: 400 };
}

export function handleConfigRequest(
  env: Record<string, string | undefined> = process.env,
): Response {
  return Response.json(resolveConfig(env));
}
