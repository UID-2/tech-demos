import { describe, expect, test } from "bun:test";
import { CATALOG_METADATA, CATALOG_SAMPLES, catalogSampleSpec, filterCatalog } from "../src/lib/catalog.ts";
import { COMPONENT_NAMES } from "../src/lib/types.ts";
import { validateSpec } from "../src/lib/validate.ts";

describe("catalog metadata", () => {
  test("covers all 16 supported components", () => {
    expect(CATALOG_METADATA.map((entry) => entry.name).sort()).toEqual([...COMPONENT_NAMES].sort());
    for (const name of COMPONENT_NAMES) {
      expect(CATALOG_SAMPLES[name].component).toBe(name);
      expect(validateSpec(catalogSampleSpec(name)).ok).toBe(true);
    }
  });

  test("filters by name, keyword, and category", () => {
    expect(filterCatalog("button", "All").some((entry) => entry.name === "Button")).toBe(true);
    expect(filterCatalog("", "Forms").every((entry) => entry.category === "Forms")).toBe(true);
    expect(filterCatalog("zzzz-no-match", "All")).toEqual([]);
  });
});
