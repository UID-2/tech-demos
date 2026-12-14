import { mockRunPath } from "./paths.ts";
import { createRealRunner } from "./runners/real.ts";
import { asRecord, asString } from "./json.ts";

export type Mode = "mock" | "real";

export type ResolvedConfig = {
  mode: Mode;
  concatBin: string | null;
  concatVersion: string | null;
  mcpMode: string | null;
  ffmpeg: boolean;
  fixtureSource: string;
  error: string | null;
};

export function selectMode(
  modeEnv: string,
  available: boolean,
): { mode: Mode } | { error: string } {
  if (modeEnv === "mock") return { mode: "mock" };
  if (modeEnv === "real") {
    if (!available) {
      return {
        error:
          "MODE=real but Concat is not available (missing binary, --version failed, or the MCP handshake failed)",
      };
    }
    return { mode: "real" };
  }
  if (modeEnv === "auto" || modeEnv === "") return { mode: available ? "real" : "mock" };
  return { error: `Unknown MODE "${modeEnv}"` };
}

async function readFixtureSource(): Promise<string> {
  const file = Bun.file(mockRunPath);
  if (!(await file.exists())) return "scripted (fixture missing)";
  const json = (await file.json()) as { source?: string };
  return json.source ?? "scripted (source field missing)";
}

export async function findConcatBin(): Promise<string | null> {
  const candidates = [process.env.CONCAT_BIN, "concat", "/usr/bin/concat"].filter(
    (value): value is string => Boolean(value),
  );
  for (const candidate of candidates) {
    if (candidate.includes("/")) {
      if (await Bun.file(candidate).exists()) return candidate;
      continue;
    }
    const resolved = Bun.which(candidate);
    if (resolved) return resolved;
  }
  return null;
}

async function readVersion(bin: string): Promise<string | null> {
  const proc = Bun.spawn([bin, "--version"], { stdout: "pipe", stderr: "pipe" });
  const finished = await Promise.race([
    proc.exited.then(async (code) => ({
      code,
      text: await new Response(proc.stdout).text(),
    })),
    Bun.sleep(15_000).then(() => ({ code: -1, text: "" })),
  ]);
  if (finished.code === -1) proc.kill();
  if (finished.code !== 0) return null;
  const line = finished.text.trim().split(/\r?\n/)[0] ?? "";
  return line.replace(/^concat\s+/i, "").trim() || line || null;
}

async function handshake(bin: string): Promise<{ ok: boolean; mcpMode: string | null; version: string | null }> {
  const runner = createRealRunner({
    bin,
    roots: process.env.WORK_ROOT ?? `${process.env.HOME ?? ""}/.concat-agent-cut`,
    onStderr: () => {},
  });
  try {
    const result = await runner.call("concat_version", {}, { timeoutMs: 20_000 });
    const record = asRecord(result.data);
    const mcp = asRecord(record.mcp);
    return {
      ok: result.ok && !result.isError && asString(mcp.mode) === "headless",
      mcpMode: asString(mcp.mode),
      version: asString(record.concat),
    };
  } catch {
    return { ok: false, mcpMode: null, version: null };
  } finally {
    await runner.close();
  }
}

export async function resolveConfig(): Promise<ResolvedConfig> {
  const modeEnv = process.env.MODE ?? "auto";
  const ffmpeg = Bun.which("ffmpeg") !== null;
  const fixtureSource = await readFixtureSource();
  const bin = await findConcatBin();
  let version: string | null = null;
  let mcpMode: string | null = null;
  let available = false;
  if (bin && modeEnv !== "mock") {
    version = await readVersion(bin);
    if (version) {
      const shook = await handshake(bin);
      mcpMode = shook.mcpMode;
      version = shook.version ?? version;
      available = shook.ok;
    }
  }
  const selected = selectMode(modeEnv, available);
  if ("error" in selected) {
    return {
      mode: "mock",
      concatBin: bin,
      concatVersion: version,
      mcpMode,
      ffmpeg,
      fixtureSource,
      error: selected.error,
    };
  }
  return {
    mode: selected.mode,
    concatBin: bin,
    concatVersion: version,
    mcpMode,
    ffmpeg,
    fixtureSource,
    error: null,
  };
}
