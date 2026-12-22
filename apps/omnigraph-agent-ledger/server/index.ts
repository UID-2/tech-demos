import { createEngine, type LedgerEngine } from "./engine.ts";
import type { AgentId, SearchScope } from "./types.ts";

const engineState: { engine: LedgerEngine | null } = { engine: null };

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

function errorResponse(error: unknown, status = 500): Response {
  const message = error instanceof Error ? error.message : String(error);
  return json({ error: message }, status);
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text.trim()) return {};
  const parsed = JSON.parse(text) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected a JSON object body");
  }
  return parsed as Record<string, unknown>;
}

function requireEngine(): LedgerEngine {
  if (!engineState.engine) throw new Error("Engine is not ready");
  return engineState.engine;
}

function asAgentId(value: string): AgentId {
  if (value === "triage" || value === "fixer" || value === "docs") return value;
  throw new Error(`Unknown agent ${value}`);
}

function asScope(value: unknown): SearchScope {
  if (value === "tickets" || value === "spec" || value === "run") return value;
  throw new Error("Search scope must be tickets, spec, or run");
}

export async function startServer(port = Number(process.env.PORT ?? 3001)) {
  const created = await createEngine();
  engineState.engine = created.engine;
  console.log(`[omnigraph-agent-ledger] ${created.config.badge}${created.config.reason ? ` (${created.config.reason})` : ""}`);

  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    async fetch(request) {
      const url = new URL(request.url);
      try {
        const engine = requireEngine();
        if (request.method === "GET" && url.pathname === "/api/config") {
          return json(engine.config());
        }
        if (request.method === "GET" && url.pathname === "/api/state") {
          const branch = url.searchParams.get("branch") ?? "main";
          return json(await engine.state(branch));
        }
        if (request.method === "POST" && url.pathname === "/api/reset") {
          await engine.reset();
          return json(await engine.state("main"));
        }
        if (request.method === "POST" && url.pathname === "/api/agents/start") {
          await engine.startAgents();
          return json(await engine.state("main"));
        }
        if (request.method === "POST" && url.pathname === "/api/agents/run-parallel") {
          const logs = await engine.runParallel();
          return json({ logs, state: await engine.state(url.searchParams.get("branch") ?? "main") });
        }
        const stepMatch = url.pathname.match(/^\/api\/agents\/([^/]+)\/step$/);
        if (request.method === "POST" && stepMatch) {
          const log = await engine.runAgentStep(asAgentId(stepMatch[1]!));
          return json({ log, state: await engine.state(log.branch) });
        }
        const allMatch = url.pathname.match(/^\/api\/agents\/([^/]+)\/run-all$/);
        if (request.method === "POST" && allMatch) {
          const id = asAgentId(allMatch[1]!);
          const logs = await engine.runAgentAll(id);
          return json({ logs, state: await engine.state(engine.laneStates().find((lane) => lane.id === id)?.branch ?? "main") });
        }
        if (request.method === "POST" && url.pathname === "/api/search") {
          const body = await readBody(request);
          const hits = await engine.search({
            branch: String(body.branch ?? "main"),
            q: String(body.q ?? ""),
            scope: asScope(body.scope ?? "tickets"),
            onlyMatches: Boolean(body.onlyMatches),
          });
          return json({ hits });
        }
        if (request.method === "POST" && url.pathname === "/api/merge/preview") {
          const body = await readBody(request);
          const result = await engine.previewMerge(String(body.branch ?? ""));
          return json({ result, state: await engine.state(String(body.branch ?? "main")) });
        }
        if (request.method === "POST" && url.pathname === "/api/merge") {
          const body = await readBody(request);
          const result = await engine.merge(String(body.branch ?? ""));
          return json({ result, state: await engine.state("main") });
        }
        if (request.method === "POST" && url.pathname === "/api/conflict/stage") {
          await engine.stageConflict();
          return json(await engine.state("agent/fixer"));
        }
        return new Response("Not found", { status: 404 });
      } catch (error) {
        return errorResponse(error);
      }
    },
  });
}

if (import.meta.main) {
  const server = await startServer();
  console.log(`[omnigraph-agent-ledger] API http://${server.hostname}:${server.port}`);
}
