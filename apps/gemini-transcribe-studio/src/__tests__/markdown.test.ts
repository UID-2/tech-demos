import { describe, expect, test } from "bun:test";
import { toMarkdownFromLive, toMarkdownFromWords } from "../export/markdown.ts";
import type { TranscriptWord } from "../file/types.ts";

const words: TranscriptWord[] = [
  { text: "Hello", start: 1.2, end: 1.5, speaker: "Speaker 1" },
  { text: "Gemini.", start: 1.5, end: 2, speaker: "Speaker 1" },
  { text: "Next", start: 3, end: 3.4, speaker: "Speaker 2" },
];

describe("markdown export", () => {
  test("writes speaker turns, clocks, and vocabulary emphasis", () => {
    const markdown = toMarkdownFromWords(words, ["Gemini"]);
    expect(markdown).toContain("**Speaker 1** [00:00:01.200] Hello **Gemini**.");
    expect(markdown).toContain("**Speaker 2** [00:00:03.000] Next");
  });

  test("labels live captions as approximate", () => {
    const markdown = toMarkdownFromLive([
      { text: "Hello there", arrivedAt: 10 },
    ]);
    expect(markdown.toLowerCase()).toContain("approximate");
    expect(markdown).toContain("Hello there");
  });
});
