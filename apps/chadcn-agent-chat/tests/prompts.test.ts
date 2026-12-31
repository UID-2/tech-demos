import { describe, expect, test } from "bun:test";
import { SUGGESTED_PROMPTS } from "../src/lib/prompts.ts";

describe("suggested prompts", () => {
  test("lists chadcn's three Agent Chat prompts", () => {
    expect(SUGGESTED_PROMPTS).toHaveLength(3);
    for (const prompt of SUGGESTED_PROMPTS) {
      expect(prompt.trim().length).toBeGreaterThan(0);
    }
    expect(SUGGESTED_PROMPTS).toEqual([
      "Plan it as steps first, then write hello.cpp that prints a multiplication table, and run it.",
      "Make a single-file HTML page called clock.html with an animated analogue clock.",
      "What is in this folder? Answer with a table.",
    ]);
  });
});
