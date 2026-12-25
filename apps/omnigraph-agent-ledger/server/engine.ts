import { existsSync } from "node:fs";
import { join } from "node:path";
import { isSupportedVersion, parseVersionNumber } from "./cli-args.ts";
import { MockEngine } from "./mock.ts";
import { OmnigraphEngine } from "./omnigraph.ts";
import type { ModeConfig } from "./types.ts";

export type LedgerEngine = OmnigraphEngine | MockEngine;

const appRoot = new URL("..", import.meta.url).pathname;

export function appPath(...parts: string[]): string {
  return join(appRoot, ...parts);
}

async function readVersion(bin: string): Promise<string | null> {
  try {
    const proc = Bun.spawn({
      cmd: [bin, "version"],
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    if (code !== 0) return null;
    return `${stdout}\n${stderr}`;
  } catch {
    return null;
  }
}

export async function findOmnigraphBinary(): Promise<string | null> {
  const candidates = [
    process.env.OMNIGRAPH_BIN,
    appPath(".omnigraph", "bin", "omnigraph"),
    "omnigraph",
  ].filter((value): value is string => Boolean(value && value.trim()));

  for (const candidate of candidates) {
    if (candidate !== "omnigraph" && !existsSync(candidate)) continue;
    const versionText = await readVersion(candidate);
    if (versionText && isSupportedVersion(versionText)) {
      return candidate;
    }
  }
  return null;
}

export async function createEngine(): Promise<{ engine: LedgerEngine; config: ModeConfig }> {
  const forcedMock = (process.env.MODE ?? "").trim().toLowerCase() === "mock";
  if (forcedMock) {
    const engine = new MockEngine("MODE=mock");
    await engine.reset();
    return { engine, config: engine.config() };
  }

  const bin = await findOmnigraphBinary();
  if (!bin) {
    const engine = new MockEngine(
      "Omnigraph CLI 0.18.x was not found or could not run; using the in-memory simulation.",
    );
    await engine.reset();
    return { engine, config: engine.config() };
  }

  const versionText = (await readVersion(bin)) ?? "";
  const version = parseVersionNumber(versionText);
  if (!version) {
    const engine = new MockEngine(`Omnigraph CLI at ${bin} did not report a 0.18.x version.`);
    await engine.reset();
    return { engine, config: engine.config() };
  }

  const engine = new OmnigraphEngine(bin, version);
  await engine.reset();
  return { engine, config: engine.config() };
}
