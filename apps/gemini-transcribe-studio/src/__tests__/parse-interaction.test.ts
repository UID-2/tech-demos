import { describe, expect, test } from "bun:test";
import { parseInteraction } from "../file/parse-interaction.ts";

describe("parseInteraction", () => {
  test("reads ordered word_info annotations", () => {
    const words = parseInteraction({
      output_text: "Hello Gemini fans",
      steps: [
        {
          content: [
            {
              text: "Hello Gemini fans",
              annotations: [
                {
                  type: "word_info",
                  text: "Hello",
                  start_offset: "0s",
                  end_offset: "0.4s",
                  speaker: "spk_1",
                },
                {
                  type: "word_info",
                  text: "Gemini",
                  start_offset: "0.5s",
                  end_offset: "1.1s",
                  speaker: "spk_1",
                },
                {
                  type: "word_info",
                  text: "fans",
                  start_offset: "1.2s",
                  end_offset: "1.6s",
                  speaker: "spk:2",
                },
              ],
            },
          ],
        },
      ],
    });

    expect(words.map((word) => word.text)).toEqual(["Hello", "Gemini", "fans"]);
    expect(words.map((word) => word.start)).toEqual([0, 0.5, 1.2]);
    expect(words.map((word) => word.speaker)).toEqual(["Speaker 1", "Speaker 1", "Speaker 2"]);
  });

  test("splits a segment-level word_info that has no offsets", () => {
    const words = parseInteraction({
      output_text: "good morning team",
      steps: [
        {
          content: [
            {
              annotations: [{ type: "word_info", text: "good morning team", speaker: "spk_1" }],
            },
          ],
        },
      ],
    });

    expect(words).toEqual([
      { text: "good", start: null, end: null, speaker: "Speaker 1" },
      { text: "morning", start: null, end: null, speaker: "Speaker 1" },
      { text: "team", start: null, end: null, speaker: "Speaker 1" },
    ]);
  });

  test("falls back to output_text when annotations are missing", () => {
    const words = parseInteraction({ output_text: "just text here" });
    expect(words).toEqual([
      { text: "just", start: null, end: null, speaker: "Unknown" },
      { text: "text", start: null, end: null, speaker: "Unknown" },
      { text: "here", start: null, end: null, speaker: "Unknown" },
    ]);
  });
});
