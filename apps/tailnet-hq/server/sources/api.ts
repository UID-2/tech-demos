import { normalizeApiDevices, snapshotContainsSecret } from "../../src/lib/normalize.ts";
import type {
  DashboardSnapshot,
  TailscaleApiDevicesResponse,
} from "../../src/lib/types.ts";

export const DEVICES_URL = "https://api.tailscale.com/api/v2/tailnet/-/devices";
export const API_TIMEOUT_MS = 10_000;

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

export function basicAuthHeader(apiKey: string): string {
  return `Basic ${btoa(`${apiKey}:`)}`;
}

export type ApiSource = {
  refresh: () => Promise<void>;
  snapshot: () => DashboardSnapshot;
  lastError: () => string | null;
};

export function createApiSource(
  apiKey: string,
  fetchFn: FetchLike = fetch,
): ApiSource {
  let current: Omit<DashboardSnapshot, "pings"> | null = null;
  let error: string | null = apiKey ? null : "TAILSCALE_API_KEY is required for API mode";

  const snapshot = (): DashboardSnapshot => {
    if (!current) {
      throw new Error(error ?? "Tailscale API data is not available yet");
    }
    const body: DashboardSnapshot = {
      ...current,
      pings: {},
      generatedAt: new Date().toISOString(),
    };
    if (snapshotContainsSecret(body, apiKey)) {
      throw new Error("Refusing to return a snapshot that contains credentials");
    }
    return body;
  };

  const refresh = async (): Promise<void> => {
    if (!apiKey) {
      error = "TAILSCALE_API_KEY is required for API mode";
      throw new Error(error);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const response = await fetchFn(DEVICES_URL, {
        method: "GET",
        headers: {
          Authorization: basicAuthHeader(apiKey),
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Tailscale API request failed (${response.status})`);
      }
      const payload = (await response.json()) as TailscaleApiDevicesResponse;
      current = normalizeApiDevices(payload);
      error = null;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : "Tailscale API request failed";
      throw cause;
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    refresh,
    snapshot,
    lastError: () => error,
  };
}
