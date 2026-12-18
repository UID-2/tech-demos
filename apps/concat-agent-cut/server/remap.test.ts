import { describe, expect, test } from "bun:test";
import { remapCaptions } from "./remap.ts";

const oneGap = [{ start: 2.75, end: 4.45 }];
const twoGaps = [
  { start: 2.75, end: 4.45 },
  { start: 6.95, end: 8.85 },
];

describe("remapCaptions", () => {
  test("keeps a caption that sits before the first removed gap", () => {
    expect(remapCaptions([{ start: 0.4, end: 2.6, text: "first" }], twoGaps)).toEqual([
      { start: 0.4, end: 2.6, text: "first" },
    ]);
  });

  test("subtracts one removed gap from a later caption", () => {
    expect(remapCaptions([{ start: 4.6, end: 6.8, text: "second" }], oneGap)).toEqual([
      { start: 2.9, end: 5.1, text: "second" },
    ]);
  });

  test("subtracts both removed gaps from a caption after the second gap", () => {
    expect(
      remapCaptions(
        [
          { start: 4.6, end: 6.8, text: "second" },
          { start: 9, end: 11.6, text: "third" },
        ],
        twoGaps,
      ),
    ).toEqual([
      { start: 2.9, end: 5.1, text: "second" },
      { start: 5.4, end: 8, text: "third" },
    ]);
  });

  test("drops a caption that sits fully inside a removed gap", () => {
    expect(remapCaptions([{ start: 3, end: 4, text: "gone" }], twoGaps)).toEqual([]);
  });
});
