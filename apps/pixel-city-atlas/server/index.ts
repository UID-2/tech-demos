import { join } from "node:path";
import { layoutScene } from "../src/scene/generate.ts";
import { SAMPLE_PLANS } from "../src/scene/samples.ts";
import {
  pixelSign,
  validateScene,
  type GeneratedScene,
  type LandmarkKind,
} from "../src/scene/schema.ts";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const MAX_BODY_BYTES = 8 * 1024;
export const LIVE_TIMEOUT_MS = 20_000;
const API_PORT = 4321;
const HOSTNAME = "127.0.0.1";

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

type CompactShop = {
  name: string;
  sign: string;
  description: string;
  floors: number;
  color: number;
};

type CompactModel = {
  title: string;
  theme: string;
  street: string;
  avenue: string;
  landmarkType: LandmarkKind;
  shops: CompactShop[];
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
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

const LANDMARKS = new Set<LandmarkKind>([
  "deco",
  "neon",
  "station",
  "lattice",
  "market",
]);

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
  return allowedPorts.includes(Number(portText));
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

function parseCompact(value: unknown): CompactModel | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.title !== "string" || !record.title.trim()) return null;
  if (typeof record.theme !== "string") return null;
  if (typeof record.street !== "string" || typeof record.avenue !== "string") return null;
  if (!LANDMARKS.has(record.landmarkType as LandmarkKind)) return null;
  if (!Array.isArray(record.shops) || record.shops.length < 4 || record.shops.length > 8) {
    return null;
  }
  const shops: CompactShop[] = [];
  for (const shop of record.shops) {
    if (!shop || typeof shop !== "object") return null;
    const item = shop as Record<string, unknown>;
    if (typeof item.name !== "string" || typeof item.sign !== "string") return null;
    if (typeof item.description !== "string") return null;
    const floors = typeof item.floors === "number" ? item.floors : 1;
    const color =
      typeof item.color === "number" && Number.isInteger(item.color) && item.color >= 0 && item.color <= 0xffffff
        ? item.color
        : 0xd8c4a0;
    shops.push({
      name: item.name,
      sign: item.sign,
      description: item.description,
      floors: Math.max(1, Math.min(3, Math.round(floors))),
      color,
    });
  }
  return {
    title: record.title.trim().slice(0, 80),
    theme: record.theme,
    street: record.street.toUpperCase().slice(0, 12) || "LANE",
    avenue: record.avenue.toUpperCase().slice(0, 12) || "ROW",
    landmarkType: record.landmarkType as LandmarkKind,
    shops,
  };
}

function sceneFromCompact(query: string, compact: CompactModel): GeneratedScene | null {
  const scene = layoutScene({
    title: compact.title,
    seed: Math.abs(
      Array.from(query).reduce((hash, char) => hash + char.charCodeAt(0) * 17, 11),
    ) % 2147483647,
    street: compact.street.replace(/[^A-Z0-9]/g, "").slice(0, 12) || "LANE",
    avenue: compact.avenue.replace(/[^A-Z0-9]/g, "").slice(0, 12) || "ROW",
    busLabel: "CITY",
    busLine: "1",
    landmark: {
      name: compact.title,
      sign: pixelSign(compact.title),
      signature: `An artistic interpretation inspired by ${query}`,
      kind: compact.landmarkType,
      wall: compact.shops[0]?.color ?? 0xd8c4a0,
      trim: 0x8a5a32,
      floors: 2,
    },
    plaza: {
      name: "Pocket Plaza",
      sign: "PLAZA",
      signature: "A fictional plaza",
    },
    shops: compact.shops.map((shop) => ({
      name: shop.name,
      sign: shop.sign,
      signature: shop.description,
    })),
    wallPalette: compact.shops.map((shop) => shop.color),
    trimPalette: [0x8a5a32, 0x3f6f62, 0x4a5d78],
    subject: {
      kind: "live",
      inspiredBy: query,
      source: "live",
    },
  });
  const checked = validateScene(scene, SAMPLE_PLANS);
  return checked.ok && checked.kind === "generated" ? (checked.scene as GeneratedScene) : null;
}

async function serveStatic(staticDir: string, pathname: string): Promise<Response> {
  const relative = pathname === "/" ? "/index.html" : pathname;
  if (relative.includes("..")) return new Response("Not found", { status: 404 });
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

export function createAtlasApp(options: AppOptions) {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? LIVE_TIMEOUT_MS;
  let busy = false;

  async function generateLive(query: string): Promise<GeneratedScene | null> {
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
                "Return JSON only.",
                "Describe a small fictionalized neighborhood or a public landmark.",
                "Do not locate private homes or people.",
                "Use only fictional or public landmark information.",
                "Fields: title, theme, street, avenue, landmarkType (deco|neon|station|lattice|market),",
                "shops: 4-8 items with name, sign, description, floors (1-3), color (RGB integer).",
              ].join(" "),
            },
            { role: "user", content: query },
          ],
        }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload: unknown = await response.json();
      const content = extractContent(payload);
      if (!content) return null;
      const parsed: unknown = JSON.parse(stripFence(content));
      const compact = parseCompact(parsed);
      if (!compact) return null;
      return sceneFromCompact(query, compact);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      if (!hostnameAllowed(request.headers.get("host"), options.allowedPorts)) {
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
        if (!body || typeof body !== "object") return json({ error: "invalid request" }, 400);
        const query = (body as { query?: unknown }).query;
        if (typeof query !== "string" || !query.trim()) {
          return json({ error: "invalid query" }, 400);
        }
        if (query.length > 100) return json({ error: "query too long" }, 400);
        if (!liveAvailable(options.apiKey, options.model)) {
          return json({ error: "live mode unavailable" }, 503);
        }
        if (busy) return json({ error: "busy" }, 429);
        busy = true;
        try {
          const scene = await generateLive(query.trim());
          if (!scene) return json({ error: "generation failed" }, 502);
          return json({ scene });
        } finally {
          busy = false;
        }
      }

      if (options.staticDir) return serveStatic(options.staticDir, url.pathname);
      return json({ error: "not found" }, 404);
    },
  };
}

export function startServer(
  port = API_PORT,
  env: Record<string, string | undefined> = process.env,
) {
  const app = createAtlasApp({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.PIXEL_CITY_MODEL,
    allowedPorts: [port],
    staticDir: join(import.meta.dir, "..", "dist"),
  });
  return Bun.serve({
    hostname: HOSTNAME,
    port,
    fetch: app.fetch,
  });
}

if (import.meta.main) {
  const server = startServer();
  console.log(`Pixel My Block: http://${server.hostname}:${server.port}`);
}
