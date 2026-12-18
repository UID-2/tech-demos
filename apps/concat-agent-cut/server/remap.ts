import type { Caption, Interval } from "./model.ts";
import { round3 } from "./model.ts";

function silenceBefore(time: number, removed: Interval[]): number {
  let total = 0;
  for (const gap of removed) {
    if (gap.end <= time + 1e-6) {
      total += gap.end - gap.start;
    }
  }
  return total;
}

function fullyInside(caption: Caption, removed: Interval[]): boolean {
  return removed.some(
    (gap) => caption.start >= gap.start - 1e-6 && caption.end <= gap.end + 1e-6,
  );
}

/** Map source-timeline captions onto the timeline left after the removed gaps. */
export function remapCaptions(captions: Caption[], removed: Interval[]): Caption[] {
  const mapped: Caption[] = [];
  for (const caption of captions) {
    if (fullyInside(caption, removed)) continue;
    const start = round3(caption.start - silenceBefore(caption.start, removed));
    const end = round3(caption.end - silenceBefore(caption.end, removed));
    if (end - start < 0.05) continue;
    mapped.push({ start: Math.max(0, start), end, text: caption.text });
  }
  mapped.sort((a, b) => a.start - b.start);
  return mapped;
}
