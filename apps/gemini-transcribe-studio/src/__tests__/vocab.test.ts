import { describe, expect, test } from "bun:test";
import { parseVocabList, wordMatchesVocab } from "../file/vocab.ts";

describe("vocab", () => {
  test("splits commas and newlines, trims, and drops empties", () => {
    expect(parseVocabList(" Kubernetes, Gemini\n\nBigQuery, ")).toEqual([
      "Kubernetes",
      "Gemini",
      "BigQuery",
    ]);
    expect(parseVocabList(",,\n")).toEqual([]);
  });

  test("caps the list at 1,000 terms", () => {
    const raw = Array.from({ length: 1001 }, (_, index) => `term${index}`).join(",");
    const terms = parseVocabList(raw);
    expect(terms).toHaveLength(1000);
    expect(terms[0]).toBe("term0");
    expect(terms[999]).toBe("term999");
  });

  test("matches case-insensitively and ignores surrounding punctuation", () => {
    expect(wordMatchesVocab("kubernetes!", ["Kubernetes"])).toBe(true);
    expect(wordMatchesVocab("BigQuery,", ["bigquery"])).toBe(true);
    expect(wordMatchesVocab("Gemini.", ["gemini"])).toBe(true);
    expect(wordMatchesVocab("plain", ["Gemini"])).toBe(false);
    expect(wordMatchesVocab("Kubernetes", ["Kube"])).toBe(false);
  });
});
