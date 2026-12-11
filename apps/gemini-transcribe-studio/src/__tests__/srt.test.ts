import { describe, expect, test } from "bun:test";
import { formatSrtClock, toSrtFromLive, toSrtFromWords } from "../export/srt.ts";
import type { TranscriptWord } from "../file/types.ts";

describe("srt export", () => {
  test("formats SRT timestamps", () => {
    expect(formatSrtClock(1.2)).toBe("00:00:01,200");
    expect(formatSrtClock(3661.25)).toBe("01:01:01,250");
  });

  test("numbers cues, prefixes speakers, and splits long lines", () => {
    const words: TranscriptWord[] = Array.from({ length: 12 }, (_, index) => ({
      text: "alpha",
      start: index * 0.2,
      end: index * 0.2 + 0.15,
      speaker: "Speaker 1",
    }));
    const srt = toSrtFromWords(words);
    expect(srt.startsWith("1\n")).toBe(true);
    expect(srt).toContain("00:00:00,000 --> 00:00:01,350");
    expect(srt).toContain("[Speaker 1] alpha");
    expect(srt).toContain("\n2\n");
  });

  test("splits cues on gaps longer than a second", () => {
    const srt = toSrtFromWords([
      { text: "Hello", start: 0, end: 0.4, speaker: "Speaker 1" },
      { text: "again", start: 2, end: 2.4, speaker: "Speaker 1" },
    ]);
    expect(srt).toContain("\n2\n");
    expect(srt).toContain("00:00:02,000 --> 00:00:02,400");
  });

  test("notes skipped words that have no timestamps", () => {
    const srt = toSrtFromWords([
      { text: "Hi", start: 0, end: 0.3, speaker: "Speaker 1" },
      { text: "???", start: null, end: null, speaker: "Speaker 1" },
    ]);
    expect(srt).toContain("NOTE 1 word without timestamps skipped");
    expect(srt).not.toContain("???");
  });

  test("falls back to one cue when nothing is timed", () => {
    const srt = toSrtFromWords([
      { text: "Hello", start: null, end: null, speaker: "Speaker 1" },
      { text: "there", start: null, end: null, speaker: "Speaker 1" },
    ]);
    expect(srt).toContain("single cue");
    expect(srt).toContain("[Speaker 1] Hello there");
  });

  test("uses approximate arrival times for live segments", () => {
    const srt = toSrtFromLive(
      [
        { text: "Hello", arrivedAt: 1000 },
        { text: "World", arrivedAt: 3500 },
      ],
      1000,
    );
    expect(srt.toLowerCase()).toContain("approximate");
    expect(srt).toContain("00:00:00,000 --> 00:00:02,500");
    expect(srt).toContain("00:00:02,500 --> 00:00:04,500");
    expect(srt).toContain("Hello");
    expect(srt).toContain("World");
  });
});
