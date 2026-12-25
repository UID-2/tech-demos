import type { Interval } from "./model.ts";
import { round3 } from "./model.ts";
import { probeFile } from "./probe.ts";

export const SILENCE_PAD_SECONDS = 0.15;
export const SILENCE_MIN_SECONDS = 0.4;

export function parseSilenceLog(log: string, duration?: number): Interval[] {
  const intervals: Interval[] = [];
  let open: number | null = null;
  for (const line of log.split(/\r?\n/)) {
    const start = /silence_start:\s*([0-9.]+)/.exec(line);
    if (start) {
      if (open !== null && duration !== undefined) {
        intervals.push({ start: open, end: duration });
      }
      open = Number(start[1]);
      continue;
    }
    const end = /silence_end:\s*([0-9.]+)/.exec(line);
    if (end && open !== null) {
      intervals.push({ start: open, end: Number(end[1]) });
      open = null;
    }
  }
  if (open !== null && duration !== undefined) {
    intervals.push({ start: open, end: duration });
  }
  return intervals;
}

export function shrinkIntervals(
  intervals: Interval[],
  pad = SILENCE_PAD_SECONDS,
  minDuration = SILENCE_MIN_SECONDS,
): Interval[] {
  const shrunk: Interval[] = [];
  for (const interval of intervals) {
    const start = round3(interval.start + pad);
    const end = round3(interval.end - pad);
    if (end - start >= minDuration - 1e-6) {
      shrunk.push({ start, end });
    }
  }
  return shrunk;
}

export async function detectSilence(file: string): Promise<Interval[]> {
  const proc = Bun.spawn(
    ["ffmpeg", "-hide_banner", "-i", file, "-af", "silencedetect=noise=-35dB:d=0.5", "-f", "null", "-"],
    { stdout: "ignore", stderr: "pipe" },
  );
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  if (code !== 0 && !/silence_start:/.test(stderr)) {
    throw new Error(`ffmpeg silencedetect failed (${code})`);
  }
  const probe = await probeFile(file);
  return shrinkIntervals(parseSilenceLog(stderr, probe.duration));
}
