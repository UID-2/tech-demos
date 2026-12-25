import { describe, expect, test } from "bun:test";
import { CATALOG, filterCatalog } from "../src/state/presets";

describe("preset and note filter", () => {
  test("empty query returns all", () => {
    expect(filterCatalog("")).toEqual(CATALOG);
    expect(filterCatalog("   ")).toHaveLength(CATALOG.length);
  });

  test("matches name and text case-insensitively", () => {
    const byName = filterCatalog("KELP");
    expect(byName.some((item) => item.id === "kelp-night")).toBe(true);

    const byText = filterCatalog("sponge");
    expect(byText).toHaveLength(1);
    expect(byText[0]?.id).toBe("note-filter");
  });

  test("no match returns an empty list", () => {
    expect(filterCatalog("zzzz-no-such-tank")).toEqual([]);
  });
});
