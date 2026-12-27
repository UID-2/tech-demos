export const OMEGA_CORE_VERSION = "1.8.3";

export type DemoMode = "local" | "live";

export type ModeStatus = {
  defaultMode: "local";
  badge: string;
  note: string;
  liveAvailable: boolean;
  liveModel: string | null;
  liveDisabledReason: string | null;
  omegaVersion: string;
  omegaLoadError: string | null;
};

const LOCAL_BADGE = "Local models · real Omega 1.8.3";
const LOCAL_NOTE =
  "model replies come from deterministic local stand-ins; orchestration, verification, memory, traces and recovery are the real Omega runtime";

const VENDOR_KEYS: Record<string, readonly string[]> = {
  openai: ["OPENAI_API_KEY"],
  anthropic: ["ANTHROPIC_API_KEY"],
  claude: ["ANTHROPIC_API_KEY"],
  google: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  groq: ["GROQ_API_KEY"],
  openrouter: ["OPENROUTER_API_KEY"],
  xai: ["XAI_API_KEY"],
  grok: ["XAI_API_KEY"],
  deepseek: ["DEEPSEEK_API_KEY"],
  mistral: ["MISTRAL_API_KEY"],
};

export class LiveModeError extends Error {
  readonly missing: string;

  constructor(missing: string, message: string) {
    super(message);
    this.missing = missing;
  }
}

function envValue(env: NodeJS.ProcessEnv, name: string): string {
  return env[name]?.trim() ?? "";
}

export function parseOmegaModel(spec: string): { vendor: string; model: string } | null {
  const trimmed = spec.trim();
  const colon = trimmed.indexOf(":");
  if (colon <= 0 || colon === trimmed.length - 1) return null;
  return { vendor: trimmed.slice(0, colon), model: trimmed.slice(colon + 1) };
}

export function missingLiveVariable(env: NodeJS.ProcessEnv = process.env): string | null {
  const spec = envValue(env, "OMEGA_MODEL");
  if (!spec) return "OMEGA_MODEL";
  const parsed = parseOmegaModel(spec);
  if (!parsed) return "OMEGA_MODEL";
  const keys = VENDOR_KEYS[parsed.vendor] ?? [`${parsed.vendor.toUpperCase()}_API_KEY`];
  if (keys.some((name) => envValue(env, name))) return null;
  return keys[0] ?? "OMEGA_MODEL";
}

export function liveDisabledReason(env: NodeJS.ProcessEnv = process.env): string | null {
  const missing = missingLiveVariable(env);
  if (!missing) return null;
  if (missing === "OMEGA_MODEL") {
    return "Live mode requires OMEGA_MODEL and that vendor's API key on the server";
  }
  return `Live mode requires ${missing}`;
}

export function readModeStatus(
  env: NodeJS.ProcessEnv = process.env,
  omegaLoadError: string | null = null,
): ModeStatus {
  const liveModel = envValue(env, "OMEGA_MODEL") || null;
  const reason = liveDisabledReason(env);
  return {
    defaultMode: "local",
    badge: LOCAL_BADGE,
    note: LOCAL_NOTE,
    liveAvailable: reason === null,
    liveModel,
    liveDisabledReason: reason,
    omegaVersion: OMEGA_CORE_VERSION,
    omegaLoadError,
  };
}

export function resolveRequestedMode(
  requested: DemoMode,
  env: NodeJS.ProcessEnv = process.env,
): { mode: DemoMode; badge: string; model: string | null } {
  if (requested === "local") {
    return { mode: "local", badge: LOCAL_BADGE, model: null };
  }
  const missing = missingLiveVariable(env);
  if (missing) {
    throw new LiveModeError(missing, `Live mode requires ${missing}`);
  }
  const spec = envValue(env, "OMEGA_MODEL");
  return { mode: "live", badge: `Live · ${spec}`, model: spec };
}

export function badgeFor(mode: DemoMode, env: NodeJS.ProcessEnv = process.env): string {
  return resolveRequestedMode(mode, env).badge;
}
