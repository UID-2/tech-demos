import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPreset } from "../src/lib/presets.ts";
import { isLocale, type LayoutSpec, type Locale } from "../src/lib/types.ts";
import { parseAndValidate, validateSpec } from "../src/lib/validate.ts";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const MAX_BODY_BYTES = 8 * 1024;
export const LIVE_TIMEOUT_MS = 20_000;

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export type AppOptions = {
  apiKey?: string;
  model?: string;
  allowedPorts: number[];
  fetchFn?: FetchLike;
  timeoutMs?: number;
  staticDir?: string;
};

export type ComposerApp = {
  fetch: (request: Request) => Promise<Response>;
};

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webm": "video/webm",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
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

function liveAvailable(apiKey: string | undefined, model: string | undefined): boolean {
  return Boolean(apiKey && apiKey.trim() && model && model.trim());
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1]?.trim() ?? trimmed;
}

function extractContent(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: { content?: unknown } }).message;
  return typeof message?.content === "string" ? message.content : null;
}

async function serveStatic(staticDir: string, pathname: string): Promise<Response> {
  const relative = pathname === "/" ? "/index.html" : pathname;
  if (relative.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const file = Bun.file(`${staticDir}${relative}`);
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

function layoutSchemaText(): string {
  const schemaPath = join(import.meta.dir, "..", "src/lib/layout.schema.json");
  return readFileSync(schemaPath, "utf8");
}

export function createComposerApp(options: AppOptions): ComposerApp {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? LIVE_TIMEOUT_MS;
  const schemaText = layoutSchemaText();
  const examplePreset = JSON.stringify(getPreset("settings"));

  async function generateLive(description: string, locale: Locale): Promise<LayoutSpec | null> {
    const apiKey = options.apiKey?.trim() ?? "";
    const model = options.model?.trim() ?? "";
    if (!apiKey || !model) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: [
                "Return only a JSON layout spec for Astryx Composer.",
                "Visible text must be in the selected locale.",
                "Do not include markdown unless wrapping the JSON in a single code fence.",
                "Schema:",
                schemaText,
                "Example preset:",
                examplePreset,
              ].join("\n"),
            },
            {
              role: "user",
              content: JSON.stringify({ description, locale }),
            },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload: unknown = await response.json();
      const content = extractContent(payload);
      if (!content) return null;
      const parsed = parseAndValidate(stripFence(content));
      return parsed.ok ? parsed.spec : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      const host = request.headers.get("host");
      if (!hostnameAllowed(host, options.allowedPorts)) {
        return json({ error: "invalid host" }, 400);
      }
      if (!originAllowed(request.headers.get("origin"), options.allowedPorts)) {
        return json({ error: "invalid origin" }, 403);
      }

      if (url.pathname === "/api/status") {
        if (request.method !== "GET") return json({ error: "method not allowed" }, 405);
        return json({ liveAvailable: liveAvailable(options.apiKey, options.model) });
      }

      if (url.pathname === "/api/generate") {
        if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
        const contentType = request.headers.get("content-type") ?? "";
        if (!contentType.toLowerCase().includes("application/json")) {
          return json({ error: "expected application/json" }, 415);
        }
        const raw = await request.arrayBuffer();
        if (raw.byteLength > MAX_BODY_BYTES) {
          return json({ error: "request too large" }, 413);
        }
        let body: unknown;
        try {
          body = JSON.parse(new TextDecoder().decode(raw));
        } catch {
          return json({ error: "invalid json" }, 400);
        }
        if (!body || typeof body !== "object") {
          return json({ error: "invalid request" }, 400);
        }
        const description = (body as { description?: unknown }).description;
        const locale = (body as { locale?: unknown }).locale;
        if (typeof description !== "string" || description.trim() === "") {
          return json({ error: "invalid description" }, 400);
        }
        if (description.length > 1000) {
          return json({ error: "invalid description" }, 400);
        }
        if (typeof locale !== "string" || !isLocale(locale)) {
          return json({ error: "invalid locale" }, 400);
        }
        if (!liveAvailable(options.apiKey, options.model)) {
          return json({ error: "live mode unavailable" }, 503);
        }
        const spec = await generateLive(description.trim(), locale);
        if (!spec) return json({ error: "generation failed" }, 502);
        const checked = validateSpec(spec);
        if (!checked.ok) return json({ error: "generation failed" }, 502);
        return json({ spec: checked.spec });
      }

      if (options.staticDir) {
        return serveStatic(options.staticDir, url.pathname);
      }
      return json({ error: "not found" }, 404);
    },
  };
}
