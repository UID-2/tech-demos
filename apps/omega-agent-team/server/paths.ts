import { mkdirSync } from "node:fs";
import { join } from "node:path";

export const APP_ROOT = join(import.meta.dir, "..");
export const DATA_DIR = join(APP_ROOT, ".data");

export function ensureDataDir(): string {
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(join(DATA_DIR, "traces"), { recursive: true });
  mkdirSync(join(DATA_DIR, "durable"), { recursive: true });
  return DATA_DIR;
}

export function tracePathFor(runId: string): string {
  return join(DATA_DIR, "traces", `${runId}.json`);
}

export function memoryPath(): string {
  return join(DATA_DIR, "memory.json");
}

export function durableStorePath(): string {
  return join(DATA_DIR, "durable", "runs.json");
}
