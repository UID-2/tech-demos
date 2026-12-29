import { createApiSource, type FetchLike } from "./sources/api.ts";
import { createCliSource, type CommandRunner } from "./sources/cli.ts";
import { createDemoSource } from "./sources/demo.ts";
import type { DashboardMode, DashboardSnapshot } from "../src/lib/types.ts";

export type ResolvedMode = DashboardMode | "invalid";

export type AppOptions = {
  modeValue?: string;
  apiKey?: string;
  allowedPorts: number[];
  runCommand?: CommandRunner;
  fetchFn?: FetchLike;
  staticDir?: string;
  now?: () => number;
};

export type DashboardApp = {
  fetch: (request: Request) => Promise<Response>;
  start: () => Promise<void>;
  stop: () => void;
  resolvedMode: ResolvedMode;
  usedRunner: () => boolean;
  usedFetch: () => boolean;
};

export function resolveMode(modeValue: string | undefined): ResolvedMode {
  const value = (modeValue ?? "").trim();
  if (value === "" || value === "demo") return "demo";
  if (value === "cli") return "cli";
  if (value === "api") return "api";
  return "invalid";
}

function hostnameAllowed(hostHeader: string | null, allowedPorts: number[]): boolean {
  if (!hostHeader) return false;
  const trimmed = hostHeader.trim().toLowerCase();
  const [hostname, portText] = trimmed.split(":");
  if (hostname !== "127.0.0.1" && hostname !== "localhost") return false;
  if (!portText) return allowedPorts.includes(80);
  const port = Number(portText);
  return allowedPorts.includes(port);
}

function originAllowed(origin: string | null, allowedPorts: number[]): boolean {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:") return false;
    if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return false;
    const port = url.port === "" ? 80 : Number(url.port);
    return allowedPorts.includes(port);
  } catch {
    return false;
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

async function serveStatic(staticDir: string, pathname: string): Promise<Response> {
  const relative = pathname === "/" ? "/index.html" : pathname;
  const filePath = `${staticDir}${relative}`;
  const file = Bun.file(filePath);
  if (await file.exists()) {
    const ext = relative.slice(relative.lastIndexOf("."));
    return new Response(file, {
      headers: { "Content-Type": MIME[ext] ?? "application/octet-stream" },
    });
  }
  const index = Bun.file(`${staticDir}/index.html`);
  if (await index.exists()) {
    return new Response(index, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new Response("Not found", { status: 404 });
}

export function createDashboardApp(options: AppOptions): DashboardApp {
  const resolvedMode = resolveMode(options.modeValue);
  const now = options.now ?? Date.now;
  let runnerCalls = 0;
  let fetchCalls = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let refreshing = false;
  let lastError: string | null = null;
  let latest: DashboardSnapshot | null = null;

  const runCommand: CommandRunner | undefined = options.runCommand
    ? async (args, timeoutMs) => {
        runnerCalls += 1;
        return options.runCommand!(args, timeoutMs);
      }
    : undefined;

  const fetchFn: FetchLike | undefined = options.fetchFn
    ? async (input, init) => {
        fetchCalls += 1;
        return options.fetchFn!(input, init);
      }
    : undefined;

  const demo = resolvedMode === "demo" ? createDemoSource(now()) : null;
  const cli = resolvedMode === "cli" ? createCliSource(runCommand) : null;
  const api =
    resolvedMode === "api"
      ? createApiSource(options.apiKey ?? "", fetchFn ?? fetch)
      : null;

  if (resolvedMode === "invalid") {
    lastError = `Unknown TAILNET_HQ_MODE "${options.modeValue ?? ""}"`;
  }
  if (resolvedMode === "api" && !(options.apiKey ?? "").trim()) {
    lastError = "TAILSCALE_API_KEY is required for API mode";
  }

  const readSnapshot = (): DashboardSnapshot => {
    if (resolvedMode === "demo" && demo) return demo.snapshot();
    if (latest) return latest;
    throw new Error(lastError ?? "Dashboard data is not available");
  };

  const refreshLive = async (): Promise<void> => {
    if (refreshing) return;
    refreshing = true;
    try {
      if (cli) {
        await cli.refreshStatus();
        await cli.refreshPings();
        latest = cli.snapshot();
        lastError = null;
      } else if (api) {
        await api.refresh();
        latest = api.snapshot();
        lastError = null;
      }
    } catch (cause) {
      lastError = cause instanceof Error ? cause.message : "Live source failed";
    } finally {
      refreshing = false;
    }
  };

  const start = async (): Promise<void> => {
    if (resolvedMode === "demo" && demo) {
      latest = demo.snapshot();
      timer = setInterval(() => {
        demo.tick(now());
        latest = demo.snapshot();
      }, 2000);
      return;
    }
    if (resolvedMode === "cli" && cli) {
      await refreshLive();
      timer = setInterval(() => {
        void refreshLive();
      }, 5000);
      pingTimer = setInterval(() => {
        if (refreshing) return;
        refreshing = true;
        void cli
          .refreshPings()
          .then(() => {
            latest = cli.snapshot();
          })
          .catch((cause: unknown) => {
            lastError = cause instanceof Error ? cause.message : "Ping refresh failed";
          })
          .finally(() => {
            refreshing = false;
          });
      }, 2000);
      return;
    }
    if (resolvedMode === "api" && api && !lastError) {
      await refreshLive();
      timer = setInterval(() => {
        void refreshLive();
      }, 15000);
    }
  };

  const stop = (): void => {
    if (timer) clearInterval(timer);
    if (pingTimer) clearInterval(pingTimer);
    timer = null;
    pingTimer = null;
  };

  const fetchHandler = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (!hostnameAllowed(request.headers.get("host"), options.allowedPorts)) {
      return json({ error: "Unexpected Host header" }, 400);
    }
    if (!originAllowed(request.headers.get("origin"), options.allowedPorts)) {
      return json({ error: "Cross-origin requests are not allowed" }, 403);
    }
    if (request.method !== "GET") {
      return json({ error: "Only GET is allowed" }, 405);
    }

    if (url.pathname === "/api/dashboard") {
      if (lastError && (resolvedMode !== "demo" || !demo)) {
        return json({ error: lastError }, 503);
      }
      try {
        return json(readSnapshot());
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "Dashboard unavailable";
        return json({ error: message }, 503);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "Not found" }, 404);
    }

    if (options.staticDir) {
      return serveStatic(options.staticDir, url.pathname);
    }

    return json({ error: "Not found" }, 404);
  };

  return {
    fetch: fetchHandler,
    start,
    stop,
    resolvedMode,
    usedRunner: () => runnerCalls > 0,
    usedFetch: () => fetchCalls > 0,
  };
}
