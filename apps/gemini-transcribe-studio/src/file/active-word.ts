import type { TranscriptWord } from "./types.ts";

/** Last word whose start is at or before `time` and whose end has not passed. */
export function findActiveWordIndex(words: readonly TranscriptWord[], time: number): number {
  let low = 0;
  let high = words.length - 1;
  let candidate = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const start = words[mid]?.start;
    if (start === null || start === undefined) {
      high = mid - 1;
      continue;
    }
    if (start <= time) {
      candidate = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (candidate < 0) return -1;
  const word = words[candidate];
  if (!word || word.start === null) return -1;
  if (word.end !== null && time > word.end) return -1;
  return candidate;
}
