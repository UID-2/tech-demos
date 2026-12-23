import "./env.ts";
import { crashDurableWorker, durableStatus, recoverDurable, startDurableWorker, submitDurable } from "./durable.ts";
import { runCrew } from "./crew.ts";
import { askMemory, putMemory, readMemoryState } from "./memory.ts";
import { LiveModeError, readModeStatus, resolveRequestedMode } from "./mode.ts";
import { loadOmega, omegaLoadError } from "./omega.ts";
import { ensureDataDir } from "./paths.ts";
import { getRun, readLog } from "./run-store.ts";
import { runIncidentTeam } from "./team.ts";
import {
  isRunId,
  isUserId,
  MAX_MEMORY_CHARS,
  MAX_QUESTION_CHARS,
  readJsonObject,
  readModeField,
  readRequiredString,
  RequestError,
} from "./validate.ts";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function notFound(): Response {
  return json({ error: "Not found" }, 404);
}

async function withErrors(work: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RequestError) return json({ error: error.message }, error.status);
    if (error instanceof LiveModeError) {
      return json({ error: error.message, missing: error.missing }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return json({ error: message }, 500);
  }
}

export async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  if (request.method === "GET" && pathname === "/api/mode") {
    return json(readModeStatus(process.env, omegaLoadError()));
  }
  if (request.method === "GET" && pathname === "/api/log") {
    return json({ entries: readLog() });
  }
  if (request.method === "GET" && pathname === "/api/memory") {
    return withErrors(async () => json(await readMemoryState()));
  }
  if (request.method === "GET" && pathname === "/api/durable") {
    return withErrors(async () => json(await durableStatus()));
  }

  const runMatch = /^\/api\/runs\/([^/]+)$/.exec(pathname);
  if (request.method === "GET" && runMatch) {
    const id = decodeURIComponent(runMatch[1] ?? "");
    if (!isRunId(id)) return notFound();
    const run = getRun(id);
    if (!run) return notFound();
    return json(run);
  }

  if (request.method === "POST" && pathname === "/api/team/run") {
    return withErrors(async () => {
      const body = await readJsonObject(request, ["mode"]);
      const mode = readModeField(body);
      resolveRequestedMode(mode);
      return json(await runIncidentTeam(mode));
    });
  }
  if (request.method === "POST" && pathname === "/api/crew/run") {
    return withErrors(async () => {
      const body = await readJsonObject(request, ["mode"]);
      const mode = readModeField(body);
      resolveRequestedMode(mode);
      return json(await runCrew(mode));
    });
  }
  if (request.method === "POST" && pathname === "/api/memory") {
    return withErrors(async () => {
      const body = await readJsonObject(request, ["userId", "content"]);
      const userId = readRequiredString(body, "userId", 40);
      if (!isUserId(userId)) throw new RequestError(400, "userId is invalid");
      const content = readRequiredString(body, "content", MAX_MEMORY_CHARS);
      return json(await putMemory(userId, content));
    });
  }
  if (request.method === "POST" && pathname === "/api/memory/ask") {
    return withErrors(async () => {
      const body = await readJsonObject(request, ["userId", "question", "mode"]);
      const mode = readModeField(body);
      resolveRequestedMode(mode);
      const userId = readRequiredString(body, "userId", 40);
      if (!isUserId(userId)) throw new RequestError(400, "userId is invalid");
      const question = readRequiredString(body, "question", MAX_QUESTION_CHARS);
      return json(await askMemory(userId, question, mode));
    });
  }
  if (request.method === "POST" && pathname === "/api/durable/submit") {
    return withErrors(async () => {
      const body = await readJsonObject(request, ["mode"]);
      const mode = readModeField(body);
      resolveRequestedMode(mode);
      return json(await submitDurable(mode));
    });
  }
  if (request.method === "POST" && pathname === "/api/durable/start") {
    return withErrors(async () => {
      await readJsonObject(request, []);
      return json(await startDurableWorker());
    });
  }
  if (request.method === "POST" && pathname === "/api/durable/crash") {
    return withErrors(async () => {
      await readJsonObject(request, []);
      return json(await crashDurableWorker());
    });
  }
  if (request.method === "POST" && pathname === "/api/durable/recover") {
    return withErrors(async () => {
      await readJsonObject(request, []);
      return json(await recoverDurable());
    });
  }

  if (pathname.startsWith("/api/")) return notFound();
  return notFound();
}

export function startServer(port = Number(process.env.PORT ?? 3001)) {
  ensureDataDir();
  void loadOmega().catch((error) => {
    console.error(`[omega-agent-team] Omega failed to load: ${error instanceof Error ? error.message : String(error)}`);
  });
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch: handleRequest,
  });
}

if (import.meta.main) {
  const server = startServer();
  console.log(`[omega-agent-team] API http://${server.hostname}:${server.port}`);
}
