import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ProbeInfo } from "../model.ts";
import { mockDir, mockRunPath } from "../paths.ts";
import { summarize } from "../summary.ts";
import type { CallContext, ToolCallResult, ToolRunner } from "./types.ts";

export type MockCall = {
  tool: string;
  ok: boolean;
  summary: string;
  data: unknown;
};

export type MockRun = {
  source: string;
  originalDuration: number;
  outputDuration: number;
  request: string;
  silences: { start: number; end: number }[];
  captions: { start: number; end: number; text: string }[];
  probe: ProbeInfo;
  calls: MockCall[];
};

export async function loadMockRun(path = mockRunPath): Promise<MockRun> {
  return (await Bun.file(path).json()) as MockRun;
}

function synthetic(name: string): ToolCallResult {
  const data =
    name === "concat_version"
      ? { concat: "0.2.14", apiVersion: "0.2", mcp: { mode: "headless" }, capabilities: ["mcp"] }
      : name === "media_import"
        ? { createdId: "m1" }
        : name === "clip_add"
          ? { createdId: "c1" }
          : name === "timeline_read"
            ? { timeline: { tracks: [{ id: "t1", index: 0 }], clips: [], duration: 0 } }
            : name === "export_start"
              ? { job: "j1" }
              : name === "export_wait"
                ? { job: "j1", state: "done" }
                : { note: "simulated" };
  return {
    ok: true,
    isError: false,
    summary: `${summarize(name, data)} (simulated, no recorded result)`,
    data,
  };
}

async function copyIfPresent(from: string, to: string | undefined): Promise<void> {
  if (!to) return;
  if (!(await Bun.file(from).exists())) return;
  await mkdir(dirname(to), { recursive: true });
  await copyFile(from, to);
}

export function createMockRunner(options: {
  run: MockRun;
  framesDir?: string;
  delayMs?: number;
  failAt?: number;
}): ToolRunner & { invocations: { name: string; args: Record<string, unknown> }[] } {
  const framesDir = options.framesDir ?? mockDir;
  const delayMs = options.delayMs ?? 90;
  let cursor = 0;
  let previews = 0;
  let exportOutput: string | undefined;
  const invocations: { name: string; args: Record<string, unknown> }[] = [];

  return {
    invocations,
    async call(name, args, _ctx?: CallContext): Promise<ToolCallResult> {
      invocations.push({ name, args });
      if (delayMs > 0) await Bun.sleep(delayMs);
      if (options.failAt !== undefined && invocations.length - 1 === options.failAt) {
        return {
          ok: false,
          isError: true,
          summary: "injected failure",
          data: { error: { message: "injected failure" } },
        };
      }
      if (name === "export_start" && typeof args.output === "string") exportOutput = args.output;
      if (name === "preview_frame") {
        previews += 1;
        const target = typeof args.output === "string" ? args.output : undefined;
        await copyIfPresent(join(framesDir, `frame-${previews}.png`), target);
      }
      if (name === "export_wait") {
        await copyIfPresent(join(framesDir, "output.mp4"), exportOutput);
      }

      const next = options.run.calls[cursor];
      if (!next || next.tool !== name) return synthetic(name);
      cursor += 1;
      return { ok: next.ok, isError: !next.ok, summary: next.summary, data: next.data };
    },
    async close() {},
  };
}
