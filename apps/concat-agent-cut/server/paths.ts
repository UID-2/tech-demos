import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const appRoot = fileURLToPath(new URL("..", import.meta.url));
export const sampleClipPath = join(appRoot, "public", "sample", "sample.mp4");
export const sampleCaptionsPath = join(appRoot, "public", "sample", "sample.captions.json");
export const fixturesDir = join(appRoot, "fixtures");
export const mockRunPath = join(fixturesDir, "mock-run.json");
export const mockDir = join(fixturesDir, "mock");
export const toolsPath = join(fixturesDir, "concat-tools.json");

export function workRoot(): string {
  return process.env.WORK_ROOT ?? join(homedir(), ".concat-agent-cut");
}
