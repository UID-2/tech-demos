import {
  FileTraceSink,
  agent,
  createOmega,
  defineCrew,
  tool,
  type ModelProvider,
  type TraceEvent,
} from "@future-agi/omega-core";
import { functionModel, lastToolOutputs } from "@future-agi/omega-core/testing";
import { randomUUID } from "node:crypto";
import { resolveRequestedMode, type DemoMode } from "./mode.ts";
import { loadOmega } from "./omega.ts";
import { ensureDataDir, tracePathFor } from "./paths.ts";
import { createLiveProvider } from "./providers/live.ts";
import { appendLog, saveRun, type DebuggerEvent } from "./run-store.ts";

const FACTS: Record<string, string> = {
  tides: "Tides are caused mainly by the Moon's gravity.",
};

function localCrewModel(): ModelProvider {
  return functionModel({
    id: "local",
    respond: (request) => {
      const text = request.messages
        .map((message) => (typeof message.content === "string" ? message.content : JSON.stringify(message.content)))
        .join("\n");
      const outputs = lastToolOutputs(request);
      if (text.includes("List two facts") && outputs.length === 0) {
        return {
          content: "",
          toolCalls: [{ id: "c1", name: "lookup_fact", arguments: { topic: "tides" } }],
        };
      }
      if (text.includes("List two facts")) {
        const fact = outputs.at(-1)?.output as { fact?: string } | undefined;
        return { content: `- ${fact?.fact ?? "unknown"}\n- Tides follow a roughly daily cycle.` };
      }
      return { content: "Tides rise and fall because the Moon pulls on Earth's oceans." };
    },
  });
}

function summarizeTrace(event: TraceEvent): string {
  switch (event.kind) {
    case "tool.started":
      return `tool started ${String((event as { name?: string }).name ?? "")}`.trim();
    case "tool.finished":
      return `tool finished ${String((event as { name?: string }).name ?? "")}`.trim();
    default:
      return event.kind;
  }
}

function toDebuggerEvents(events: TraceEvent[]): DebuggerEvent[] {
  return events.map((event, index) => ({
    sequence: index,
    timestamp: String((event as { timestamp?: string }).timestamp ?? new Date().toISOString()),
    kind: event.kind,
    source: "trace",
    metadata: event as unknown as Record<string, unknown>,
    summary: summarizeTrace(event),
  }));
}

export async function runCrew(mode: DemoMode) {
  await loadOmega();
  ensureDataDir();
  const resolved = resolveRequestedMode(mode);
  const modelId = resolved.mode === "live" && resolved.model ? resolved.model : "local";
  const provider = resolved.mode === "live" && resolved.model
    ? createLiveProvider(resolved.model)
    : localCrewModel();

  const calls: Array<{ topic: string; result: unknown }> = [];
  const lookupFact = tool({
    name: "lookup_fact",
    description: "Look up a short fact about a topic.",
    inputSchema: { topic: "string" },
    execute: ({ topic }: { topic: string }) => {
      const result = {
        topic,
        fact: FACTS[topic] ?? `No stored fact for ${topic}.`,
      };
      calls.push({ topic, result });
      return result;
    },
  });

  const runId = `crew_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const sink = new FileTraceSink(tracePathFor(runId));
  const app = createOmega({
    providers: [provider],
    trace: sink,
    agents: [
      agent({
        id: "researcher",
        name: "Researcher",
        instructions: "Find facts. Call lookup_fact with the topic, then list two short bullets.",
        model: modelId,
        tools: [lookupFact],
      }),
      agent({
        id: "writer",
        name: "Writer",
        instructions: "Write one plain sentence from the research.",
        model: modelId,
      }),
    ],
  });

  const crew = defineCrew({
    app,
    tasks: [
      {
        id: "research",
        agent: "researcher",
        description: "List two facts about {topic}.",
        expectedOutput: "Two short bullet points.",
      },
      {
        id: "summary",
        agent: "writer",
        description: "Write one sentence about {topic} for {audience}.",
        expectedOutput: "One sentence.",
        context: ["research"],
      },
    ],
  });

  const result = await crew.kickoff({ topic: "tides", audience: "children" });
  const trace = await sink.list();
  const toolStarted = trace.find((event) => event.kind === "tool.started");
  const toolFinished = trace.find((event) => event.kind === "tool.finished");

  const payload = {
    runId,
    mode: resolved.mode,
    badge: resolved.badge,
    output: result.output,
    tasks: result.tasks,
    toolCalls: calls,
    toolStarted: toolStarted ?? null,
    toolFinished: toolFinished ?? null,
    traceKinds: trace.map((event) => event.kind),
  };

  saveRun({
    id: runId,
    kind: "crew",
    mode: resolved.mode,
    badge: resolved.badge,
    createdAt: new Date().toISOString(),
    events: toDebuggerEvents(trace),
    payload,
  });
  appendLog(resolved.badge, `Crew lookup_fact ran ${calls.length} time(s) (${runId})`);
  return payload;
}
