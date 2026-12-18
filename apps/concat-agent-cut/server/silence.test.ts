import { describe, expect, test } from "bun:test";
import { parseSilenceLog, shrinkIntervals } from "./silence.ts";

const SAMPLE = `
[silencedetect @ 0x1] silence_start: 0
[silencedetect @ 0x1] silence_end: 0.4 | silence_duration: 0.4
[silencedetect @ 0x1] silence_start: 2.6
[silencedetect @ 0x1] silence_end: 4.6 | silence_duration: 2
[silencedetect @ 0x1] silence_start: 6.8
[silencedetect @ 0x1] silence_end: 9.0 | silence_duration: 2.2
[silencedetect @ 0x1] silence_start: 11.6
`;

describe("silence", () => {
  test("parses start and end pairs and closes a trailing open interval", () => {
    expect(parseSilenceLog(SAMPLE, 12)).toEqual([
      { start: 0, end: 0.4 },
      { start: 2.6, end: 4.6 },
      { start: 6.8, end: 9 },
      { start: 11.6, end: 12 },
    ]);
  });

  test("shrinks each side by 0.15s and drops intervals under 0.4s", () => {
    expect(shrinkIntervals(parseSilenceLog(SAMPLE, 12))).toEqual([
      { start: 2.75, end: 4.45 },
      { start: 6.95, end: 8.85 },
    ]);
  });
});
