import { mkdirSync } from "node:fs";
import { join } from "node:path";

export const APP_ROOT = join(import.meta.dir, "..");
export const RESTATE_DIR = join(APP_ROOT, ".restate");
export const CRASH_DIR = join(RESTATE_DIR, "crash");
export const PROGRESS_DIR = join(RESTATE_DIR, "progress");

export function ensureRuntimeDirs(): void {
  mkdirSync(CRASH_DIR, { recursive: true });
  mkdirSync(PROGRESS_DIR, { recursive: true });
}

export function crashMarkerPath(key: string): string {
  return join(CRASH_DIR, key);
}

export function progressPath(key: string): string {
  return join(PROGRESS_DIR, `${key}.json`);
}
