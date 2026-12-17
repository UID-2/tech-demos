import { parseDecisionsResponse } from "../src/shared/parse.ts";
import { coerceRubric, prepareDecision } from "../src/shared/rubric.ts";
import type { AppMode, DecideItem } from "../src/shared/types.ts";
import { handleConfigRequest, readApiKey, resolveRequestMode } from "./config.ts";
import { liveDecide, mapDecisionError } from "./decisions.ts";
import { mockDecide } from "./mock.ts";

type LiveDecide = typeof liveDecide;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMode(value: unknown): value is AppMode {
  return value === "mock" || value === "live";
}

export async function handleDecideRequest(
  request: Request,
  env: Record<string, string | undefined> = process.env,
  deps: { liveDecide: LiveDecide } = { liveDecide },
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const rubric = isRecord(body) ? coerceRubric(body.questions) : null;
  if (!isRecord(body) || !isRecord(body.item) || !rubric) {
    return Response.json({ error: "Expected an item and a rubric." }, { status: 400 });
  }
  if (body.mode !== undefined && !isMode(body.mode)) {
    return Response.json({ error: "Mode must be mock or live." }, { status: 400 });
  }
  const item: DecideItem = {
    name: typeof body.item.name === "string" ? body.item.name : "item",
    mimeType: typeof body.item.mimeType === "string" ? body.item.mimeType : "",
    ...(typeof body.item.text === "string" ? { text: body.item.text } : {}),
    ...(typeof body.item.base64 === "string" ? { base64: body.item.base64 } : {}),
    ...(typeof body.item.sampleId === "string" ? { sampleId: body.item.sampleId } : {}),
  };
  const modeResult = resolveRequestMode(body.mode, env);
  if ("error" in modeResult) {
    return Response.json({ error: modeResult.error }, { status: modeResult.status });
  }
  const prepared = prepareDecision(item, rubric);
  if (!prepared.ok) {
    return Response.json({ error: prepared.errors.join(" ") }, { status: 400 });
  }
  const started = performance.now();
  try {
    const raw =
      modeResult.mode === "live"
        ? await deps.liveDecide(prepared.input, prepared.questions, readApiKey(env) ?? "")
        : mockDecide(item, prepared.questions);
    const parsed = parseDecisionsResponse(raw);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 502 });
    }
    return Response.json({
      response: parsed.response,
      mode: modeResult.mode,
      latencyMs: Math.round(performance.now() - started),
    });
  } catch (error) {
    const message = mapDecisionError(error, [readApiKey(env) ?? ""]);
    console.error(`[gemini-decisions-triage] ${message}`);
    return Response.json({ error: message }, { status: 502 });
  }
}

export function startServer(port = Number(process.env.PORT ?? 3001)) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    maxRequestBodySize: 32 * 1024 * 1024,
    fetch(request) {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/api/config") {
        return handleConfigRequest();
      }
      if (request.method === "POST" && url.pathname === "/api/decide") {
        return handleDecideRequest(request);
      }
      return new Response("Not found", { status: 404 });
    },
  });
}

if (import.meta.main) {
  const server = startServer();
  console.log(
    `[gemini-decisions-triage] API http://${server.hostname}:${server.port} hasKey=${Boolean(readApiKey())}`,
  );
}
