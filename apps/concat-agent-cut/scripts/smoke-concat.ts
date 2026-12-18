import { copyFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { executePlan } from "../server/executor.ts";
import type { Caption, ProbeInfo } from "../server/model.ts";
import { fixturesDir, mockDir, sampleCaptionsPath, sampleClipPath, toolsPath, workRoot } from "../server/paths.ts";
import { planRequest } from "../server/planner.ts";
import { probeFile } from "../server/probe.ts";
import { createRealRunner } from "../server/runners/real.ts";
import type { ToolCallResult, ToolRunner } from "../server/runners/types.ts";
import { detectSilence } from "../server/silence.ts";

const bin = process.env.CONCAT_BIN ?? "concat";

function header(title: string): void {
  console.log(`\n== ${title}`);
}

const versionProc = Bun.spawn([bin, "--version"], { stdout: "pipe", stderr: "pipe" });
const versionText = (await new Response(versionProc.stdout).text()).trim();
const versionCode = await versionProc.exited;
header("$CONCAT_BIN --version");
console.log(versionText || `(exit ${versionCode})`);
if (versionCode !== 0) process.exit(1);

const schemaProc = Bun.spawn([bin, "--schema"], { stdout: "pipe", stderr: "pipe" });
const schemaText = await new Response(schemaProc.stdout).text();
await schemaProc.exited;
header("$CONCAT_BIN --schema | head");
console.log(schemaText.slice(0, 400));

const roots = workRoot();
await mkdir(roots, { recursive: true });
const env: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) env[key] = value;
}
env.CONCAT_MCP_MODE = "headless";
env.CONCAT_MCP_ROOTS = roots;

const transport = new StdioClientTransport({
  command: bin,
  args: ["--mcp", "headless"],
  env,
  stderr: "pipe",
});
const client = new Client({ name: "concat-agent-cut-smoke", version: "0.1.0" });
await client.connect(transport);
const listed = await client.listTools();
const versionResult = (await client.callTool({ name: "concat_version", arguments: {} })) as {
  structuredContent?: { concat?: string; mcp?: { mode?: string } };
  isError?: boolean;
};
await client.close();

const mode = versionResult.structuredContent?.mcp?.mode;
header("concat_version");
console.log(JSON.stringify(versionResult.structuredContent, null, 2));
if (versionResult.isError || mode !== "headless") {
  console.error(`expected mcp.mode headless, got ${mode ?? "missing"}`);
  process.exit(1);
}

await mkdir(fixturesDir, { recursive: true });
await Bun.write(
  toolsPath,
  `${JSON.stringify(
    {
      source: "recorded from Concat 0.2.14 tools/list",
      concat: versionResult.structuredContent?.concat ?? versionText,
      result: { tools: listed.tools },
    },
    null,
    2,
  )}\n`,
);
console.log(`wrote ${toolsPath} (${listed.tools.length} tools)`);

header("real edit");
const runDir = join(roots, "smoke");
await rm(runDir, { recursive: true, force: true });
await mkdir(join(runDir, "frames"), { recursive: true });
const clipPath = join(runDir, "input.mp4");
await copyFile(sampleClipPath, clipPath);
const probe: ProbeInfo = await probeFile(clipPath);
const silences = await detectSilence(clipPath);
const captions = (await Bun.file(sampleCaptionsPath).json()) as Caption[];
console.log("probe", probe);
console.log("silences", silences);

const plan = planRequest({
  request: "trim the dead air, add captions and a title card",
  location: runDir,
  projectName: "edit",
  projectPath: join(runDir, "edit"),
  clipPath,
  runDir,
  probe,
  silences,
  captions,
});

const calls: { tool: string; ok: boolean; summary: string; data: unknown }[] = [];
const real = createRealRunner({
  bin,
  roots,
  onStderr: (line) => console.log("engine:", line),
});
const recording: ToolRunner = {
  async call(name, args, ctx): Promise<ToolCallResult> {
    const result = await real.call(name, args, ctx);
    calls.push({ tool: name, ok: result.ok && !result.isError, summary: result.summary, data: result.data });
    console.log(result.ok ? "ok" : "ERR", name, result.summary);
    return result;
  },
  close: () => real.close(),
};

let failed = "";
await executePlan({
  plan,
  runner: recording,
  silences,
  requireHeadless: true,
  originalDuration: probe.duration,
  outputPath: join(runDir, "output.mp4"),
  frameUrl: (index) => `/frames/${index}.png`,
  measureOutput: async (path) => (await probeFile(path)).duration,
  onEvent: (event) => {
    if (event.type === "error") failed = event.message;
    if (event.type === "done") console.log("done", event);
    if (event.type === "progress") console.log("progress", event.message, event.progress, "/", event.total);
  },
});
await recording.close();

if (failed) {
  console.error("real edit failed:", failed);
  process.exit(1);
}

const outputPath = join(runDir, "output.mp4");
const outputSize = Bun.file(outputPath).size;
console.log("export bytes", outputSize);
await mkdir(mockDir, { recursive: true });
let fixtureOutput = join(mockDir, "output.mp4");
if (outputSize > 1_000_000) {
  const shrink = Bun.spawn(
    [
      "ffmpeg",
      "-y",
      "-i",
      outputPath,
      "-c:v",
      "libx264",
      "-crf",
      "36",
      "-preset",
      "veryfast",
      "-c:a",
      "aac",
      "-b:a",
      "32k",
      "-movflags",
      "+faststart",
      fixtureOutput,
    ],
    { stdout: "ignore", stderr: "pipe" },
  );
  const shrinkErr = await new Response(shrink.stderr).text();
  if ((await shrink.exited) !== 0) throw new Error(shrinkErr.slice(-400));
} else {
  await copyFile(outputPath, fixtureOutput);
}
const frameCount = plan.steps.filter((step) => step.frame).length;
for (let index = 1; index <= frameCount; index += 1) {
  await copyFile(join(runDir, "frames", `${index}.png`), join(mockDir, `frame-${index}.png`));
}
const outputDuration = (await probeFile(fixtureOutput)).duration;
await Bun.write(
  join(fixturesDir, "mock-run.json"),
  `${JSON.stringify(
    {
      source: "recorded from Concat 0.2.14",
      originalDuration: probe.duration,
      outputDuration,
      request: "trim the dead air, add captions and a title card",
      silences,
      captions,
      probe,
      calls,
    },
    null,
    2,
  )}\n`,
);
console.log(`fixture output ${Bun.file(fixtureOutput).size} bytes, duration ${outputDuration}`);
console.log("smoke ok");
