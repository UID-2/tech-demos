import { describe, expect, test } from "bun:test";
import { displaySpeaker, groupTurns } from "../file/speakers.ts";
import type { TranscriptWord } from "../file/types.ts";

describe("speakers", () => {
  test("assigns display names in first-appearance order", () => {
    const order = new Map<string, string>();
    expect(displaySpeaker("spk_a", order)).toBe("Speaker 1");
    expect(displaySpeaker("spk_b", order)).toBe("Speaker 2");
    expect(displaySpeaker("spk_a", order)).toBe("Speaker 1");
  });

  test("maps missing labels to Unknown", () => {
    const order = new Map<string, string>();
    expect(displaySpeaker("", order)).toBe("Unknown");
    expect(displaySpeaker("   ", order)).toBe("Unknown");
    expect(displaySpeaker(undefined, order)).toBe("Unknown");
    expect(order.size).toBe(0);
  });

  test("groups consecutive words from the same speaker", () => {
    const words: TranscriptWord[] = [
      { text: "a", start: 0, end: 1, speaker: "Speaker 1" },
      { text: "b", start: 1, end: 2, speaker: "Speaker 1" },
      { text: "c", start: 2, end: 3, speaker: "Speaker 2" },
      { text: "d", start: 3, end: 4, speaker: "Speaker 1" },
    ];
    const turns = groupTurns(words);
    expect(turns.map((turn) => turn.speaker)).toEqual(["Speaker 1", "Speaker 2", "Speaker 1"]);
    expect(turns[0]?.words.map((word) => word.text)).toEqual(["a", "b"]);
    expect(turns[1]?.words).toHaveLength(1);
  });
});
