import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { summarize } from "../summary.ts";
import type { CallContext, ToolCallResult, ToolRunner } from "./types.ts";

type ToolPayload = {
  structuredContent?: unknown;
  isError?: boolean;
  content?: { type: string; text?: string }[];
};

function childEnv(roots: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) env[key] = value;
  }
  env.CONCAT_MCP_MODE = "headless";
  env.CONCAT_MCP_ROOTS = roots;
  return env;
}

function payloadOf(result: ToolPayload): unknown {
  if (result.structuredContent && typeof result.structuredContent === "object") {
    return result.structuredContent;
  }
  const text = (result.content ?? [])
    .filter((item) => item.type === "text")
    .map((item) => item.text ?? "")
    .join("\n")
    .trim();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { text };
  }
}

export function createRealRunner(options: {
  bin: string;
  roots: string;
  onStderr: (line: string) => void;
}): ToolRunner {
  let pending: Promise<void> | null = null;
  let client: Client | null = null;
  let transport: StdioClientTransport | null = null;
  let stderr = "";

  const connect = () => {
    if (!pending) {
      pending = (async () => {
        transport = new StdioClientTransport({
          command: options.bin,
          args: ["--mcp", "headless"],
          env: childEnv(options.roots),
          stderr: "pipe",
        });
        transport.stderr?.on("data", (chunk: Buffer | string) => {
          stderr += typeof chunk === "string" ? chunk : chunk.toString("utf8");
          let newline = stderr.indexOf("\n");
          while (newline >= 0) {
            const line = stderr.slice(0, newline).trimEnd();
            stderr = stderr.slice(newline + 1);
            if (line.trim()) options.onStderr(line);
            newline = stderr.indexOf("\n");
          }
        });
        client = new Client({ name: "concat-agent-cut", version: "0.1.0" });
        await client.connect(transport);
      })();
    }
    return pending;
  };

  return {
    async call(name, args, ctx?: CallContext): Promise<ToolCallResult> {
      try {
        await connect();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Concat failed to start";
        return { ok: false, isError: true, summary: message, data: { message } };
      }
      if (!client) {
        return { ok: false, isError: true, summary: "Concat is not connected", data: { message: "not connected" } };
      }
      try {
        const result = (await client.callTool({ name, arguments: args }, undefined, {
          timeout: ctx?.timeoutMs ?? 30_000,
          resetTimeoutOnProgress: true,
          maxTotalTimeout: (ctx?.timeoutMs ?? 30_000) + 30_000,
          onprogress: (progress) => {
            ctx?.onProgress?.({
              progress: progress.progress,
              total: progress.total ?? 100,
              message: progress.message ?? "",
            });
          },
        })) as ToolPayload;
        const data = payloadOf(result);
        const isError = result.isError === true;
        return { ok: !isError, isError, summary: summarize(name, data), data };
      } catch (error) {
        const message = error instanceof Error ? error.message : "tool call failed";
        return { ok: false, isError: true, summary: message, data: { message } };
      }
    },
    async close() {
      try {
        await client?.close();
      } catch {
        transport?.close();
      }
      client = null;
      transport = null;
      pending = null;
    },
  };
}
