import { dashboardApiUrl } from "./api-url.ts";
import { createDemoRuntime, type DemoRuntime } from "./demo-runtime.ts";
import type { DashboardErrorBody, DashboardSnapshot } from "./types.ts";

export type LoadResult =
  | { ok: true; snapshot: DashboardSnapshot; source: "server" | "static-demo" }
  | { ok: false; error: string };

let browserDemo: DemoRuntime | null = null;
let browserTimer: ReturnType<typeof setInterval> | null = null;

function ensureBrowserDemo(): DemoRuntime {
  if (!browserDemo) {
    browserDemo = createDemoRuntime();
    browserTimer = setInterval(() => {
      browserDemo?.tick();
    }, 2000);
  }
  return browserDemo;
}

export function stopBrowserDemo(): void {
  if (browserTimer) clearInterval(browserTimer);
  browserTimer = null;
  browserDemo = null;
}

function looksLikeHtml(response: Response, body: string): boolean {
  const type = response.headers.get("content-type") ?? "";
  return type.includes("text/html") || body.trimStart().startsWith("<");
}

export async function loadDashboard(): Promise<LoadResult> {
  const url = dashboardApiUrl(import.meta.env.DEV, window.location.pathname);
  const response = await fetch(url, { cache: "no-store" });
  const body = await response.text();
  if (response.status === 503) {
    const parsed = JSON.parse(body) as DashboardErrorBody;
    return { ok: false, error: parsed.error || "Live source failed" };
  }
  if (
    import.meta.env.PROD &&
    (response.status === 404 || looksLikeHtml(response, body))
  ) {
    return {
      ok: true,
      snapshot: ensureBrowserDemo().snapshot(),
      source: "static-demo",
    };
  }
  if (!response.ok) {
    return { ok: false, error: `Dashboard request failed (${response.status})` };
  }
  const snapshot = JSON.parse(body) as DashboardSnapshot;
  return { ok: true, snapshot, source: "server" };
}
